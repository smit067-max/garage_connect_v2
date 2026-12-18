"""
End-to-end integration & ML tests for GarageBot (Hermes Auto-Mind),
Car Sound Diagnosis, Persistent Memory, Nearby Garages, and Bug Fixes.
Uses an isolated MongoDB test database and temp model paths so production data stays untouched.
"""

import io
import json
import os
import tempfile
import unittest
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np
from pymongo import MongoClient

import agent_brain
import app as app_module
import sound_diagnosis
from seed import seed_database


class TestGarageBotSystem(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp_dir = tempfile.TemporaryDirectory()
        cls.orig_text_path = agent_brain.TEXT_MODEL_PATH
        cls.orig_sound_path = sound_diagnosis.SOUND_MODEL_PATH
        agent_brain.TEXT_MODEL_PATH = os.path.join(cls.tmp_dir.name, "text_brain.joblib")
        sound_diagnosis.SOUND_MODEL_PATH = os.path.join(cls.tmp_dir.name, "sound_brain.joblib")

        cls.client_db = MongoClient("mongodb://localhost:27017")
        cls.test_db_name = "garage_connect_test_suite"
        cls.client_db.drop_database(cls.test_db_name)
        cls.test_db = cls.client_db[cls.test_db_name]
        seed_database(cls.test_db)

        cls.orig_mongo = app_module.mongo
        app_module.mongo = SimpleNamespace(db=cls.test_db)
        app_module.app.config["TESTING"] = True
        app_module.app.initialized = False

        # Reset singletons so they train fresh against test_db
        agent_brain.text_brain.pipeline = None
        sound_diagnosis.sound_engine.pipeline = None

        cls.client = app_module.app.test_client()

    @classmethod
    def tearDownClass(cls):
        app_module.mongo = cls.orig_mongo
        cls.client_db.drop_database(cls.test_db_name)
        cls.client_db.close()
        agent_brain.TEXT_MODEL_PATH = cls.orig_text_path
        sound_diagnosis.SOUND_MODEL_PATH = cls.orig_sound_path
        cls.tmp_dir.cleanup()

    def test_01_text_brain_accuracy_and_offline_resilience(self):
        """Chatbot works reliably without Mistral subscription and achieves solid CV accuracy."""
        agent_brain.initialize_agent(self.test_db)
        stats = agent_brain.text_brain.get_stats()
        self.assertGreaterEqual(stats["accuracy"], 75.0)

        resp = self.client.post(
            "/api/chatbot",
            json={
                "session_id": "test_sess_1",
                "message": "My 2021 Maruti Swift brakes are squeaking loudly and I am stuck near Pusad",
                "location": {"lat": 19.9104, "lng": 77.5686},
            },
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertIn("response", data)
        self.assertNotIn("subscription", data["response"].lower())
        self.assertEqual(data["diagnosis"]["service"], "Brake Repair")
        self.assertGreater(len(data["garages"]), 0)
        self.assertGreater(len(data["tools_trace"]), 0)

    def test_02_persistent_memory_recall_across_requests(self):
        """Agent remembers vehicle details across separate HTTP calls in the same session."""
        resp1 = self.client.post(
            "/api/chatbot",
            json={
                "session_id": "test_mem_sess",
                "message": "I own a 2022 Hyundai Creta diesel MH30AB4321 in Pusad",
            },
        )
        self.assertEqual(resp1.status_code, 200)

        resp2 = self.client.get("/api/chatbot/memory?session_id=test_mem_sess")
        self.assertEqual(resp2.status_code, 200)
        mem_data = resp2.get_json()
        vehicle = mem_data["memory"]["vehicle"]
        self.assertEqual(vehicle.get("make"), "Hyundai")
        self.assertEqual(vehicle.get("model"), "Creta")
        self.assertEqual(vehicle.get("year"), "2022")
        self.assertEqual(vehicle.get("fuel_type"), "Diesel")
        self.assertGreaterEqual(len(mem_data["messages"]), 2)

        # Follow-up question asking what agent remembers
        resp3 = self.client.post(
            "/api/chatbot",
            json={"session_id": "test_mem_sess", "message": "What do you remember about my car?"},
        )
        self.assertIn("Creta", resp3.get_json()["response"])

    def test_03_acoustic_sound_fault_diagnosis(self):
        """Sound engine classifies real synthesized car fault waveforms via WAV upload."""
        for fault_slug, expected_service in [
            ("brake_squeal", "Brake Repair"),
            ("engine_knock", "Engine Repair"),
            ("starter_click", "Battery Replacement"),
            ("coolant_hiss", "Radiator Repair"),
        ]:
            demo_resp = self.client.get(f"/api/chatbot/demo-sound/{fault_slug}")
            self.assertEqual(demo_resp.status_code, 200)
            wav_bytes = demo_resp.data

            up_resp = self.client.post(
                "/api/chatbot/analyze-sound",
                data={
                    "session_id": "test_sound_sess",
                    "audio": (io.BytesIO(wav_bytes), f"{fault_slug}.wav"),
                    "lat": "19.9104",
                    "lng": "77.5686",
                },
                content_type="multipart/form-data",
            )
            self.assertEqual(up_resp.status_code, 200)
            payload = up_resp.get_json()
            self.assertEqual(payload["sound_result"]["predicted_service"], expected_service)
            self.assertIn("dominant_freq_hz", payload["sound_result"]["telemetry"])
            self.assertEqual(len(payload["sound_result"]["features"]), 20)

    def test_04_self_improving_feedback_and_skill_crystallization(self):
        """Submitting feedback teaches both text neural model & crystallizes reusable Hermes skills."""
        before_ver = agent_brain.text_brain.version
        novel_symptom = "weird metallic whirring chime under dashboard whenever turning indicator on"

        fb_resp = self.client.post(
            "/api/chatbot/feedback",
            json={
                "session_id": "test_fb_sess",
                "problem_text": novel_symptom,
                "predicted_service": "Engine Repair",
                "actual_service": "Electrical Repair",
                "was_accurate": False,
            },
        )
        self.assertEqual(fb_resp.status_code, 200)
        fb_data = fb_resp.get_json()
        self.assertTrue(fb_data["success"])
        self.assertGreater(fb_data["text_stats"]["version"], before_ver)
        self.assertGreaterEqual(fb_data["text_stats"]["learned_samples"], 1)

        # Agent must now predict Electrical Repair for that newly learned pattern
        pred_after = agent_brain.text_brain.predict(novel_symptom, db=self.test_db)
        self.assertEqual(pred_after["predicted_service"], "Electrical Repair")

        # Skill should be crystallized in db.agent_skills
        learned_skill = self.test_db.agent_skills.find_one({"origin": "crystallized_feedback"})
        self.assertIsNotNone(learned_skill)

    def test_05_sos_nearby_and_emergency_book_bugfixes(self):
        """Verify SOS strict radius filtering (1km vs 5km vs 50km), distance sorting, and booking payload fixes."""
        # Inside Pusad: 1 km filter must return fewer garages than 5 km, sorted nearest-first
        r1 = self.client.get("/api/sos/nearby?lat=19.910&lng=77.575&radius=1").get_json()
        r5 = self.client.get("/api/sos/nearby?lat=19.910&lng=77.575&radius=5").get_json()
        self.assertGreater(r1["count"], 0)
        self.assertLess(r1["count"], r5["count"])
        self.assertTrue(all(g["distance_km"] <= 1.0 for g in r1["garages"]))
        dists_1km = [g["distance_km"] for g in r1["garages"]]
        self.assertEqual(dists_1km, sorted(dists_1km))

        # 10 km outside Pusad: 5 km must strictly return 0 + nearest_km, while 50 km returns all 12
        out_5 = self.client.get("/api/sos/nearby?lat=20.000&lng=77.575&radius=5").get_json()
        out_50 = self.client.get("/api/sos/nearby?lat=20.000&lng=77.575&radius=50").get_json()
        self.assertEqual(out_5["count"], 0)
        self.assertEqual(out_5["garages"], [])
        self.assertIsNotNone(out_5["nearest_km"])
        self.assertGreater(out_5["nearest_km"], 5.0)
        self.assertGreater(out_50["count"], 0)

        near_resp = self.client.get("/api/sos/nearby?lat=19.9104&lng=77.5686&radius=25")
        self.assertEqual(near_resp.status_code, 200)
        near_data = near_resp.get_json()
        self.assertGreater(near_data["count"], 0)
        first_garage = near_data["garages"][0]
        self.assertIn("distance_km", first_garage)
        self.assertIn("distance", first_garage)

        # Test sos.js payload shape (vehicle string + scalar lat/lng)
        book_resp = self.client.post(
            "/api/sos/emergency-book",
            json={
                "garage_id": first_garage["_id"],
                "phone": "9876543210",
                "vehicle": "Maruti Swift",
                "problem": "Brakes failed on highway",
                "lat": "19.9104",
                "lng": "77.5686",
            },
        )
        self.assertEqual(book_resp.status_code, 200)
        book_data = book_resp.get_json()
        self.assertTrue(book_data["success"])

        saved = self.test_db.bookings.find_one({"emergency_phone": "9876543210"})
        self.assertIsNotNone(saved)
        self.assertEqual(saved["vehicle_info"]["make"], "Maruti")
        self.assertEqual(saved["vehicle_info"]["model"], "Swift")
        self.assertEqual(saved["user_location"]["lat"], "19.9104")

    def test_06_public_garages_and_diagnose_endpoint(self):
        """Verify /garages loads for visitors and /api/diagnose works cleanly."""
        g_resp = self.client.get("/garages")
        self.assertEqual(g_resp.status_code, 200)

        d_resp = self.client.post("/api/diagnose", json={"text": "radiator leaking green coolant overheating"})
        self.assertEqual(d_resp.status_code, 200)
        self.assertEqual(d_resp.get_json()["predicted_service"], "Radiator Repair")


if __name__ == "__main__":
    unittest.main(verbosity=2)
