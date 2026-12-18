let map;
let userMarker;
let radiusCircle;
let garageMarkers = [];

const darkMapStyle = [
    {elementType: 'geometry', stylers: [{color: '#1e293b'}]},
    {elementType: 'labels.text.stroke', stylers: [{color: '#1e293b'}]},
    {elementType: 'labels.text.fill', stylers: [{color: '#94a3b8'}]},
    {featureType: 'road', elementType: 'geometry', stylers: [{color: '#334155'}]},
    {featureType: 'road', elementType: 'geometry.stroke', stylers: [{color: '#475569'}]},
    {featureType: 'water', elementType: 'geometry', stylers: [{color: '#0f172a'}]},
    {featureType: 'poi', elementType: 'geometry', stylers: [{color: '#283548'}]},
    {featureType: 'transit', elementType: 'geometry', stylers: [{color: '#283548'}]}
];

function initMap() {
    map = new google.maps.Map(document.getElementById('sos-map'), {
        center: {lat: 20.5937, lng: 78.9629},
        zoom: 5,
        styles: darkMapStyle,
        disableDefaultUI: true,
        zoomControl: true,
    });
}

function updateStatus(text, type = '') {
    const statusText = document.querySelector('.sos-status-text');
    statusText.textContent = text;
    statusText.className = 'sos-status-text ' + type;
}

function locateUser() {
    const locateBtn = document.getElementById('locate-btn');
    locateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Locating...';
    
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const userLat = position.coords.latitude;
                const userLng = position.coords.longitude;
                window.userLat = userLat;
                window.userLng = userLng;

                if (map) {
                    map.setCenter({lat: userLat, lng: userLng});
                    map.setZoom(13);

                    if (userMarker) {
                        userMarker.setMap(null);
                    }

                    // Add custom pulsing marker for user
                    const userIcon = {
                        path: google.maps.SymbolPath.CIRCLE,
                        scale: 10,
                        fillColor: '#ef4444',
                        fillOpacity: 1,
                        strokeColor: '#ffffff',
                        strokeWeight: 3,
                    };

                    userMarker = new google.maps.Marker({
                        position: {lat: userLat, lng: userLng},
                        map: map,
                        icon: userIcon,
                        title: 'Your Location'
                    });
                }

                locateBtn.innerHTML = '<i class="fas fa-crosshairs"></i> Update Location';
                updateStatus('Found your location!', 'found');
                
                const radius = document.getElementById('radius-select').value;
                fetchNearbyGarages(userLat, userLng, radius);
            },
            (error) => {
                locateBtn.innerHTML = '<i class="fas fa-crosshairs"></i> Share My Location';
                updateStatus('Error getting location. Please enable location services.', 'error');
            }
        );
    } else {
        updateStatus('Geolocation is not supported by this browser.', 'error');
    }
}

async function fetchNearbyGarages(lat, lng, radius, strict = true) {
    updateStatus(`Searching within ${radius} km...`);
    
    // Clear existing garage markers and radius circle
    garageMarkers.forEach(marker => marker.setMap(null));
    garageMarkers = [];
    if (radiusCircle) {
        radiusCircle.setMap(null);
        radiusCircle = null;
    }

    if (map && window.google && google.maps) {
        radiusCircle = new google.maps.Circle({
            strokeColor: '#f97316',
            strokeOpacity: 0.7,
            strokeWeight: 2,
            fillColor: '#f97316',
            fillOpacity: 0.1,
            map: map,
            center: {lat: parseFloat(lat), lng: parseFloat(lng)},
            radius: parseFloat(radius) * 1000
        });
    }
    
    try {
        const response = await fetch(`/api/sos/nearby?lat=${lat}&lng=${lng}&radius=${radius}&strict=${strict ? 1 : 0}`);
        const data = await response.json();
        const garages = data.garages || [];
        
        const listContainer = document.getElementById('garage-list');
        listContainer.innerHTML = ''; // Clear list
        
        if (!garages || garages.length === 0) {
            const nearestNote = data.nearest_km != null
                ? `<p>Nearest partner garage is <strong>${data.nearest_km} km</strong> away.</p>`
                : `<p>Try increasing the search radius above.</p>`;
            const expandBtn = data.nearest_km != null
                ? `<button type="button" class="btn-primary" style="margin-top:0.8rem; padding:8px 16px;" onclick="fetchNearbyGarages(${lat}, ${lng}, ${radius}, false)">📍 Show Nearest Partner Garages (${data.nearest_km} km)</button>`
                : '';
            listContainer.innerHTML = `
                <div class="sos-empty-state">
                    <div style="font-size: 4rem; margin-bottom: 1rem;">📭</div>
                    <h4>0 garages within ${radius} km</h4>
                    ${nearestNote}
                    ${expandBtn}
                </div>
            `;
            if (map && radiusCircle) {
                map.fitBounds(radiusCircle.getBounds());
            }
            updateStatus(data.note || `0 garages found within ${radius} km`, 'error');
            return;
        }

        const bounds = (map && window.google && google.maps) ? new google.maps.LatLngBounds() : null;
        if (bounds) bounds.extend({lat: lat, lng: lng});

        garages.forEach(garage => {
            const gLat = garage.location.coordinates[1];
            const gLng = garage.location.coordinates[0];
            
            const rawKm = garage.distance_km ?? (garage.distance_meters != null ? (garage.distance_meters / 1000).toFixed(1) : (garage.distance != null ? (garage.distance / 1000).toFixed(1) : null));
            const distKm = rawKm !== null && rawKm !== undefined ? rawKm : 'Unknown';
            const dirUrl = `https://www.google.com/maps/dir/?api=1&origin=${lat},${lng}&destination=${gLat},${gLng}`;

            if (map && window.google && google.maps) {
                const marker = new google.maps.Marker({
                    position: {lat: gLat, lng: gLng},
                    map: map,
                    icon: 'http://maps.google.com/mapfiles/ms/icons/orange-dot.png',
                    title: garage.name
                });
                garageMarkers.push(marker);
                bounds.extend({lat: gLat, lng: gLng});
                
                const infoWindow = new google.maps.InfoWindow({
                    content: `
                        <div class="sos-info-window">
                            <h4>${garage.name}</h4>
                            <div class="distance">${distKm} km away</div>
                            <div class="rating">⭐ ${garage.rating || 0}</div>
                            <div class="actions">
                                <a href="tel:${garage.phone}" class="sos-info-btn-call">📞 Call</a>
                                <a href="${dirUrl}" target="_blank" class="sos-info-btn-dir">🗺️ Dir</a>
                                <button onclick="openBookingModal('${garage._id}')" class="sos-info-btn-book">🚨 Book</button>
                            </div>
                        </div>
                    `
                });

                marker.addListener('click', () => {
                    infoWindow.open(map, marker);
                });
            }

            // Add to sidebar
            const card = document.createElement('div');
            card.className = 'sos-garage-card';
            card.innerHTML = `
                <div class="sos-garage-distance">${distKm} km</div>
                <h4>${garage.name}</h4>
                <div class="sos-garage-rating">⭐ ${garage.rating || 0} • ${garage.city || 'Unknown'}</div>
                <div class="sos-garage-services">${(garage.services || []).join(', ')}</div>
                <div class="sos-garage-hours">🕐 ${garage.operating_hours || 'Contact for hours'}</div>
                <div class="sos-garage-actions">
                    <a href="tel:${garage.phone}" class="sos-btn-call">📞 Call</a>
                    <a href="${dirUrl}" target="_blank" class="sos-btn-directions">🗺️ Directions</a>
                    <button onclick="openBookingModal('${garage._id}')" class="sos-btn-book">🚨 Book</button>
                </div>
            `;
            listContainer.appendChild(card);
        });

        if (map && bounds) {
            map.fitBounds(bounds);
        }
        const statusMsg = strict
            ? `${garages.length} garage${garages.length === 1 ? '' : 's'} found within ${radius} km`
            : `${garages.length} closest partner garages shown (${garages[0].distance_km ?? '?'} km away)`;
        updateStatus(statusMsg, 'found');
        
    } catch (error) {
        console.error('Error fetching garages:', error);
        updateStatus('Failed to fetch nearby garages.', 'error');
    }
}

function openBookingModal(garageId) {
    document.getElementById('modal-garage-id').value = garageId;
    if(window.userLat && window.userLng) {
        document.getElementById('modal-user-lat').value = window.userLat;
        document.getElementById('modal-user-lng').value = window.userLng;
    }
    
    document.getElementById('emergency-booking-form').style.display = 'block';
    document.getElementById('booking-success').style.display = 'none';
    document.getElementById('booking-modal').style.display = 'flex';
}

function closeBookingModal() {
    document.getElementById('booking-modal').style.display = 'none';
    document.getElementById('emergency-booking-form').reset();
}

async function submitEmergencyBooking(event) {
    event.preventDefault();
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
    submitBtn.disabled = true;

    const data = {
        garage_id: document.getElementById('modal-garage-id').value,
        lat: document.getElementById('modal-user-lat').value,
        lng: document.getElementById('modal-user-lng').value,
        phone: document.getElementById('modal-phone').value,
        vehicle: document.getElementById('modal-vehicle').value,
        problem: document.getElementById('modal-problem').value
    };

    try {
        const response = await fetch('/api/sos/emergency-book', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        if (response.ok) {
            document.getElementById('emergency-booking-form').style.display = 'none';
            document.getElementById('booking-success').style.display = 'block';
        } else {
            alert('Failed to send request. Please try calling instead.');
        }
    } catch (error) {
        console.error('Error booking:', error);
        alert('An error occurred. Please try calling instead.');
    } finally {
        submitBtn.innerHTML = '🚨 Send Emergency Request';
        submitBtn.disabled = false;
    }
}
