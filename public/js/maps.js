/* ===== Offline Maps Module ===== */
const maps = (() => {
  let map = null;
  let currentLayer = null;
  let initialized = false;

  const layers = {
    osm: {
      url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a> contributors',
      maxZoom: 19
    },
    topo: {
      url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
      attribution: '© OpenTopoMap contributors',
      maxZoom: 17
    },
    satellite: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: '© Esri, Maxar, GeoEye contributors',
      maxZoom: 19
    }
  };

  function init() {
    if (initialized) return;
    const container = document.getElementById('map-container');
    if (!container) return;

    // Load saved location from config
    const cfg = JSON.parse(localStorage.getItem('nomad-config') || '{}');
    const lat = cfg.location?.lat || 39.8283;
    const lon = cfg.location?.lon || -98.5795;
    const zoom = cfg.location?.zoom || 4;

    map = L.map('map-container', {
      center: [lat, lon],
      zoom,
      zoomControl: true
    });

    // Add default OSM layer
    currentLayer = L.tileLayer(layers.osm.url, {
      attribution: layers.osm.attribution,
      maxZoom: layers.osm.maxZoom
    }).addTo(map);

    // Update coords display
    map.on('mousemove', e => {
      const coords = document.getElementById('map-coords');
      if (coords) {
        coords.textContent = `Lat: ${e.latlng.lat.toFixed(5)} | Lon: ${e.latlng.lng.toFixed(5)}`;
      }
    });

    map.on('zoomend', () => {
      const zoomEl = document.getElementById('map-zoom');
      if (zoomEl) zoomEl.textContent = `Zoom: ${map.getZoom()}`;
    });

    // Right-click to add marker
    map.on('contextmenu', e => {
      L.popup()
        .setLatLng(e.latlng)
        .setContent(`
          <div>
            <strong>📍 Location</strong><br>
            Lat: ${e.latlng.lat.toFixed(5)}<br>
            Lon: ${e.latlng.lng.toFixed(5)}<br>
            <button onclick="maps.addMarker(${e.latlng.lat}, ${e.latlng.lng})"
                    style="margin-top:6px; padding:3px 8px; cursor:pointer;">
              Add Marker
            </button>
          </div>
        `)
        .openOn(map);
    });

    initialized = true;
    setTimeout(() => map.invalidateSize(), 100);
  }

  function changeLayer(type) {
    if (!map || !layers[type]) return;
    if (currentLayer) map.removeLayer(currentLayer);
    currentLayer = L.tileLayer(layers[type].url, {
      attribution: layers[type].attribution,
      maxZoom: layers[type].maxZoom
    }).addTo(map);
  }

  async function search() {
    const input = document.getElementById('map-search-input');
    const query = input?.value?.trim();
    if (!query || !map) return;

    try {
      // Use Nominatim (requires internet) with fallback message
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`,
        { headers: { 'Accept-Language': 'en' } }
      );
      const results = await resp.json();

      if (results.length === 0) {
        app.showToast('Location not found', 'error');
        return;
      }

      const { lat, lon, display_name } = results[0];
      const latNum = parseFloat(lat);
      const lonNum = parseFloat(lon);

      map.setView([latNum, lonNum], 13);
      L.marker([latNum, lonNum])
        .addTo(map)
        .bindPopup(`<strong>📍 ${display_name.split(',').slice(0, 2).join(',')}</strong>`)
        .openPopup();

    } catch {
      app.showToast('Search requires internet (Nominatim). Map tiles cache offline.', 'info', 4000);
    }
  }

  function locate() {
    if (!map) return;
    if (!navigator.geolocation) {
      app.showToast('Geolocation not supported by your browser', 'error');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude, longitude } = pos.coords;
        map.setView([latitude, longitude], 14);
        L.marker([latitude, longitude])
          .addTo(map)
          .bindPopup('<strong>📍 Your Location</strong>')
          .openPopup();
        app.showToast('Located!', 'success');
      },
      err => {
        app.showToast(`Location error: ${err.message}`, 'error');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function resetView() {
    if (!map) return;
    const cfg = JSON.parse(localStorage.getItem('nomad-config') || '{}');
    const lat = cfg.location?.lat || 39.8283;
    const lon = cfg.location?.lon || -98.5795;
    const zoom = cfg.location?.zoom || 4;
    map.setView([lat, lon], zoom);
  }

  function addMarker(lat, lon) {
    if (!map) return;
    map.closePopup();
    L.marker([lat, lon]).addTo(map).bindPopup(`📍 ${lat.toFixed(4)}, ${lon.toFixed(4)}`).openPopup();
    app.showToast('Marker added', 'success');
  }

  // Handle Enter in search input
  document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('map-search-input');
    if (input) {
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') search();
      });
    }
  });

  window.maps = { init, changeLayer, search, locate, resetView, addMarker };
})();
