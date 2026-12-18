"""
Backwards-compatible Diagnosis facade backed by the Self-Improving Hermes Agent Brain.
"""

from __future__ import annotations

from agent_brain import text_brain


def train_model(db=None, force_rebuild: bool = False):
    """Train/load the self-improving neural text diagnosis model."""
    return text_brain.train(db=db, force_rebuild=force_rebuild)


def diagnose(text: str, db=None):
    """Predict service category, confidence (0-1), urgency, and matched keywords."""
    return text_brain.predict(text, db=db)
