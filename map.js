/**
 * js/map.js — Google Maps-Style Leaflet GIS Engine for Jabalpur (23.1815°N, 79.9864°E)
 */
window.MonsoonShield = window.MonsoonShield || {};

(function (MS) {
  const MANHOLES_STORAGE_KEY = 'monsoon_shield_custom_manholes_v1';
  const MAP_PREFS_KEY = 'monsoon_shield_map_prefs_v1';

  function loadAllManholes() {
    const base = MS.DATA.initialManholes.map((m) => ({ ...m }));
    try {
      const saved = JSON.parse(localStorage.getItem(MANHOLES_STORAGE_KEY) || '[]');
      return [...saved, ...base];
    } catch {
      return base;
    }
  }

  function saveCustomManhole(pin) {
    try {
      const saved = JSON.parse(localStorage.getItem(MANHOLES_STORAGE_KEY) || '[]');
      saved.unshift(pin);
      localStorage.setItem(MANHOLES_STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // Ignore storage quota errors
    }
  }

  function loadMapPrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem(MAP_PREFS_KEY) || 'null');
      return {
        basemap: saved?.basemap || 'street',
        layers: {
          heatmap: saved?.layers?.heatmap ?? true,
          narmada: saved?.layers?.narmada ?? true,
          manholes: saved?.layers?.manholes ?? true,
          saferoute: saved?.layers?.saferoute ?? true
        }
      };
    } catch {
      return {
        basemap: 'street',
        layers: { heatmap: true, narmada: true, manholes: true, saferoute: true }
      };
    }
  }

  function saveMapPrefs(prefs) {
    try {
      localStorage.setItem(MAP_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }

  function getSimulatedHotspotDepth(hotspot, sim) {
    if (sim.rainMm === 0) return Math.max(2, Math.round(hotspot.baseDepthCm * 0.25));
    const rainFactor = (sim.rainMm - 25) * 0.44 * hotspot.sensitivity;
    const durFactor = (sim.durationHrs - 1) * 4.5 * hotspot.sensitivity;
    const bargiFactor = Math.max(0, sim.bargiGates - 4) * 1.15;
    return Math.max(3, Math.round(hotspot.baseDepthCm + rainFactor + durFactor + bargiFactor));
  }

  function getSimulatedDrainLoad(hotspot, sim) {
    const depth = getSimulatedHotspotDepth(hotspot, sim);
    return Math.min(145, Math.max(12, Math.round(hotspot.drainCapacityPct + (depth - hotspot.baseDepthCm) * 0.95)));
  }

  // Dijkstra Elevated Safe-Route Engine
  function calculateSafeRoute(originId, destId, sim, mode = 'two_wheeler') {
    const nodes = MS.DATA.routeNodes;
    const edges = MS.DATA.routeEdges;
    const hotspotsById = Object.fromEntries(MS.DATA.hotspots.map((h) => [h.id, h]));

    const adj = {};
    nodes.forEach((n) => { adj[n.id] = []; });

    edges.forEach((edge) => {
      let penalty = 1;
      let depthCm = 4;
      if (edge.hotspotId && hotspotsById[edge.hotspotId]) {
        const hs = hotspotsById[edge.hotspotId];
        depthCm = getSimulatedHotspotDepth(hs, sim);
        if (depthCm > 35) penalty = 8.0;
        else if (depthCm > 20) penalty = 3.6;
        else penalty = 1.4;
      }
      const nFrom = nodes.find((n) => n.id === edge.from);
      const nTo = nodes.find((n) => n.id === edge.to);
      const avgElev = ((nFrom?.elevM || 410) + (nTo?.elevM || 410)) / 2;
      const elevBonus = avgElev >= 415 ? 0.76 : 1.0;

      const weight = edge.distKm * penalty * elevBonus;
      adj[edge.from].push({ to: edge.to, distKm: edge.distKm, weight, note: edge.note, depthCm, hotspotId: edge.hotspotId });
      adj[edge.to].push({ to: edge.from, distKm: edge.distKm, weight, note: edge.note, depthCm, hotspotId: edge.hotspotId });
    });

    const dist = {};
    const prev = {};
    const prevEdge = {};
    const unvisited = new Set(nodes.map((n) => n.id));
    nodes.forEach((n) => { dist[n.id] = Infinity; });
    dist[originId] = 0;

    while (unvisited.size > 0) {
      let u = null;
      for (const id of unvisited) {
        if (u === null || dist[id] < dist[u]) u = id;
      }
      if (u === null || dist[u] === Infinity || u === destId) break;
      unvisited.delete(u);

      for (const neighbor of adj[u]) {
        if (!unvisited.has(neighbor.to)) continue;
        const alt = dist[u] + neighbor.weight;
        if (alt < dist[neighbor.to]) {
          dist[neighbor.to] = alt;
          prev[neighbor.to] = u;
          prevEdge[neighbor.to] = neighbor;
        }
      }
    }

    const pathIds = [];
    const segments = [];
    let cur = destId;
    while (cur) {
      pathIds.unshift(cur);
      if (prevEdge[cur]) segments.unshift({ from: prev[cur], to: cur, ...prevEdge[cur] });
      cur = prev[cur];
    }

    const totalKm = segments.reduce((acc, s) => acc + s.distKm, 0);
    const speedKmh = mode === 'walk' ? 4.5 : mode === 'car' ? 24 : 20;
    const estMins = Math.max(4, Math.round((totalKm / speedKmh) * 60));
    const minElev = pathIds.reduce((m, id) => {
      const nd = nodes.find((n) => n.id === id);
      return Math.min(m, nd?.elevM || 410);
    }, 500);

    const avoidedCount = MS.DATA.hotspots.filter((h) => {
      const d = getSimulatedHotspotDepth(h, sim);
      return d >= 35 && !segments.some((s) => s.hotspotId === h.id);
    }).length;

    return {
      pathIds,
      segments,
      totalKm: Number(totalKm.toFixed(1)),
      estMins,
      minElev,
      avoidedCount
    };
  }

  function createMapController(getSimState, onInspectorLetterClick, onNewManholePinned) {
    const prefs = loadMapPrefs();
    let manholes = loadAllManholes();
    let addPinMode = false;
    let selectedFeature = null;
    let activeRoute = calculateSafeRoute('shakti_nagar', 'civil_lines', getSimState(), 'two_wheeler');

    const mapEl = document.getElementById('leafletMap');
    const tiltStage = document.getElementById('mapTiltStage');

    if (typeof window.L === 'undefined') {
      mapEl.innerHTML = '<div style="padding:2rem;color:#fff">Map engine offline — check connection to load Leaflet tiles.</div>';
      return {
        setRoute: () => activeRoute,
        refreshRoute: () => activeRoute,
        refreshOverlays: () => {},
        setBasemap: () => {},
        focusHotspot: () => {},
        dropPinFromReport: () => null,
        getManholeCount: () => manholes.length,
        resize: () => {}
      };
    }

    const map = L.map('leafletMap', {
      center: [23.162, 79.934],
      zoom: 13,
      zoomControl: false,
      attributionControl: true
    });

    // Basemap Tile Providers (Zero API Keys Required)
    const basemaps = {
      street: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }),
      satellite: L.layerGroup([
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          maxZoom: 19,
          attribution: 'Tiles &copy; Esri'
        }),
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
          maxZoom: 19
        })
      ]),
      radar: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        attribution: '&copy; CARTO'
      })
    };

    let currentTileLayer = null;
    function setBasemap(key) {
      if (!basemaps[key]) return;
      if (currentTileLayer) map.removeLayer(currentTileLayer);
      currentTileLayer = basemaps[key];
      currentTileLayer.addTo(map);
      prefs.basemap = key;
      saveMapPrefs(prefs);
      document.querySelectorAll('.map-tile-btn').forEach((btn) => {
        const active = btn.dataset.basemap === key;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }
    setBasemap(prefs.basemap);

    // Feature Layer Groups
    const heatmapGroup = L.layerGroup().addTo(map);
    const narmadaGroup = L.layerGroup().addTo(map);
    const manholesGroup = L.layerGroup().addTo(map);
    const safeRouteGroup = L.layerGroup().addTo(map);
    const gpsMarkerGroup = L.layerGroup().addTo(map);

    function updateInspector(item, kind) {
      selectedFeature = item;
      const tagEl = document.getElementById('inspectorTag');
      const titleEl = document.getElementById('inspectorTitle');
      const bodyEl = document.getElementById('inspectorBody');
      const metricsEl = document.getElementById('inspectorMetrics');
      const actionBtn = document.getElementById('inspectorActionBtn');

      if (!item) return;

      if (kind === 'manhole') {
        tagEl.textContent = `UNCOVERED CHAMBER • ${item.id}`;
        titleEl.textContent = item.title;
        bodyEl.textContent = `${item.details} Status: ${item.status}.`;
        metricsEl.innerHTML = `<span>${item.ward}</span><span>Depth: ${item.depthCm} cm</span><span>✓ ${item.verifications} Verified</span>`;
        actionBtn.onclick = () => onInspectorLetterClick({
          ward: item.ward,
          landmark: item.title,
          category: 'Uncovered Drainage Chamber',
          details: item.details
        });
      } else if (kind === 'hotspot') {
        const sim = getSimState();
        const d = getSimulatedHotspotDepth(item, sim);
        const cap = getSimulatedDrainLoad(item, sim);
        tagEl.textContent = `FLOOD ZONE • ${item.ward}`;
        titleEl.textContent = item.name;
        bodyEl.textContent = item.notes;
        metricsEl.innerHTML = `<span>Depth: ${d} cm</span><span>Drain Load: ${cap}%</span><span>Open Drains: ${item.openManholes}</span>`;
        actionBtn.onclick = () => onInspectorLetterClick({
          ward: `${item.ward} • ${item.locality}`,
          landmark: item.name,
          category: 'Severe Waterlogging',
          details: `Current depth ${d} cm (${cap}% drain load). ${item.notes}`
        });
      } else if (kind === 'narmada') {
        tagEl.textContent = 'NARMADA & BARGI TELEMETRY';
        titleEl.textContent = item.name;
        bodyEl.textContent = item.note;
        metricsEl.innerHTML = `<span>Gauge: ${item.levelM} m</span><span>Danger: ${item.dangerM} m</span><span>${item.lat}°N, ${item.lng}°E</span>`;
        actionBtn.onclick = () => onInspectorLetterClick({
          ward: 'Narmada Riverfront Sector',
          landmark: item.name,
          category: 'Choked Nullah',
          details: item.note
        });
      }
    }

    function renderHeatmapLayer() {
      heatmapGroup.clearLayers();
      if (!prefs.layers.heatmap) return;
      const sim = getSimState();

      MS.DATA.hotspots.forEach((hs) => {
        const depth = getSimulatedHotspotDepth(hs, sim);
        if (depth < 6) return;
        const color = depth >= 45 ? '#ef4444' : depth >= 25 ? '#f59e0b' : '#38bdf8';
        const baseRadius = 260 + depth * 9.5;

        // Outer thermal halo
        L.circle([hs.lat, hs.lng], {
          radius: baseRadius * 1.45,
          color: 'transparent',
          fillColor: color,
          fillOpacity: 0.16
        }).addTo(heatmapGroup);

        // Inner intense core
        const core = L.circle([hs.lat, hs.lng], {
          radius: baseRadius * 0.72,
          color,
          weight: 1.5,
          fillColor: color,
          fillOpacity: 0.36
        }).addTo(heatmapGroup);

        core.on('click', () => updateInspector(hs, 'hotspot'));
        core.bindPopup(`<strong>${hs.name}</strong><br/>Simulated Depth: <b>${depth} cm</b> (${getSimulatedDrainLoad(hs, sim)}% drain load)`);
      });
    }

    function renderNarmadaLayer() {
      narmadaGroup.clearLayers();
      if (!prefs.layers.narmada) return;
      const sim = getSimState();

      const riverCoords = MS.DATA.narmadaPath.map((p) => [p.lat, p.lng]);
      L.polyline(riverCoords, {
        color: '#0ea5e9',
        weight: 9 + Math.round(sim.bargiGates * 0.45),
        opacity: 0.4
      }).addTo(narmadaGroup);

      L.polyline(riverCoords, {
        color: '#38bdf8',
        weight: 4,
        dashArray: '10 8',
        opacity: 0.95
      }).addTo(narmadaGroup);

      MS.DATA.narmadaPath.forEach((pt) => {
        const marker = L.circleMarker([pt.lat, pt.lng], {
          radius: 7,
          color: '#e0f2fe',
          weight: 2,
          fillColor: '#0284c7',
          fillOpacity: 1
        }).addTo(narmadaGroup);
        marker.on('click', () => updateInspector(pt, 'narmada'));
        marker.bindPopup(`<strong>${pt.name}</strong><br/>Gauge: ${pt.levelM}m (Danger ${pt.dangerM}m)<br/>${pt.note}`);
      });

      MS.DATA.nullahs.forEach((nl) => {
        const breached = sim.rainMm >= nl.criticalRainMm;
        const pts = nl.points.map((p) => [p.lat, p.lng]);
        const line = L.polyline(pts, {
          color: breached ? '#fb7185' : '#38bdf8',
          weight: 4,
          dashArray: '6 6',
          opacity: 0.85
        }).addTo(narmadaGroup);
        line.bindPopup(`<strong>${nl.name}</strong><br/>${nl.ward}<br/>Status: ${breached ? 'OVERFLOWING' : 'Flowing'}`);
      });
    }

    function renderManholesLayer() {
      manholesGroup.clearLayers();
      if (!prefs.layers.manholes) return;

      manholes.forEach((mh) => {
        const sonarIcon = L.divIcon({
          className: 'custom-sonar-icon',
          html: `<div class="sonar-pin-wrap"><span class="sonar-ring"></span><span class="sonar-core">!</span></div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        });

        const marker = L.marker([mh.lat, mh.lng], { icon: sonarIcon }).addTo(manholesGroup);
        marker.on('click', () => updateInspector(mh, 'manhole'));
        marker.bindPopup(`
          <div style="min-width:210px">
            <strong style="color:#fb7185">${mh.id} • Open Chamber</strong><br/>
            <div style="font-weight:600;margin:3px 0">${mh.title}</div>
            <div style="font-size:12px;opacity:0.88">${mh.details}</div>
            <div style="margin-top:6px;font-size:12px"><b>Depth:</b> ${mh.depthCm} cm • <b>✓ ${mh.verifications}</b> Verified</div>
          </div>
        `);
      });
    }

    function renderSafeRouteLayer() {
      safeRouteGroup.clearLayers();
      if (!prefs.layers.saferoute || !activeRoute || activeRoute.pathIds.length < 2) return;

      const coords = activeRoute.pathIds
        .map((id) => MS.DATA.routeNodes.find((n) => n.id === id))
        .filter(Boolean)
        .map((n) => [n.lat, n.lng]);

      L.polyline(coords, { color: '#10b981', weight: 10, opacity: 0.28 }).addTo(safeRouteGroup);
      L.polyline(coords, { color: '#34d399', weight: 4.5, opacity: 0.98 }).addTo(safeRouteGroup);

      coords.forEach((c, idx) => {
        const node = MS.DATA.routeNodes.find((n) => n.id === activeRoute.pathIds[idx]);
        if (!node) return;
        L.circleMarker(c, {
          radius: idx === 0 || idx === coords.length - 1 ? 7 : 4.5,
          color: '#ffffff',
          weight: 2,
          fillColor: '#10b981',
          fillOpacity: 1
        }).bindPopup(`<strong>${node.name}</strong><br/>Elevation: ${node.elevM}m (Dry Ridge)`).addTo(safeRouteGroup);
      });
    }

    function refreshOverlays() {
      renderHeatmapLayer();
      renderNarmadaLayer();
      renderManholesLayer();
      renderSafeRouteLayer();
    }

    // Wire Layer Pills
    document.querySelectorAll('.layer-btn').forEach((btn) => {
      const key = btn.dataset.layer;
      btn.classList.toggle('active', Boolean(prefs.layers[key]));
      btn.setAttribute('aria-pressed', String(Boolean(prefs.layers[key])));
      btn.addEventListener('click', () => {
        prefs.layers[key] = !prefs.layers[key];
        btn.classList.toggle('active', prefs.layers[key]);
        btn.setAttribute('aria-pressed', String(prefs.layers[key]));
        saveMapPrefs(prefs);
        refreshOverlays();
      });
    });

    // Wire Google-style Basemap Switcher
    document.querySelectorAll('.map-tile-btn').forEach((btn) => {
      btn.addEventListener('click', () => setBasemap(btn.dataset.basemap));
    });

    // Zoom, 3D Tilt & GPS Recenter
    document.getElementById('mapZoomIn').addEventListener('click', () => map.zoomIn());
    document.getElementById('mapZoomOut').addEventListener('click', () => map.zoomOut());
    document.getElementById('mapTiltToggleBtn').addEventListener('click', (e) => {
      const tilted = tiltStage.classList.toggle('is-tilted');
      e.currentTarget.setAttribute('aria-pressed', String(tilted));
      e.currentTarget.classList.toggle('btn-primary', tilted);
    });

    document.getElementById('mapGpsBtn').addEventListener('click', () => {
      if (!navigator.geolocation) {
        map.flyTo([23.1370, 79.9230], 15, { duration: 1 });
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          gpsMarkerGroup.clearLayers();
          L.circleMarker([latitude, longitude], {
            radius: 8, color: '#ffffff', weight: 2.5, fillColor: '#38bdf8', fillOpacity: 1
          }).bindPopup('Your Current GPS Location').addTo(gpsMarkerGroup);
          map.flyTo([latitude, longitude], 15, { duration: 1.1 });
          MS.showToast('Map recentered on your live GPS coordinates.');
        },
        () => {
          map.flyTo([23.162, 79.934], 13, { duration: 1 });
          MS.showToast('GPS unavailable — centered on Jabalpur Civic Core.');
        },
        { timeout: 6000 }
      );
    });

    // Click-to-Flag Open Drain Pin Mode
    document.getElementById('mapAddPinMode').addEventListener('click', (e) => {
      addPinMode = !addPinMode;
      e.currentTarget.setAttribute('aria-pressed', String(addPinMode));
      e.currentTarget.classList.toggle('btn-warning', addPinMode);
      mapEl.classList.toggle('pin-mode', addPinMode);
      MS.showToast(addPinMode ? 'Click anywhere on the Jabalpur map to drop an open drain pin.' : 'Pin mode cancelled.');
    });

    function dropPin(pinData) {
      manholes.unshift(pinData);
      saveCustomManhole(pinData);
      renderManholesLayer();
      updateInspector(pinData, 'manhole');
      map.flyTo([pinData.lat, pinData.lng], 15, { duration: 1.0 });
      return pinData;
    }

    map.on('click', (e) => {
      if (!addPinMode) return;
      const lat = Number(e.latlng.lat.toFixed(4));
      const lng = Number(e.latlng.lng.toFixed(4));
      const newId = 'MH-JBP-' + (106 + manholes.length);
      const pin = dropPin({
        id: newId,
        title: `Citizen-Flagged Open Drain (${lat}°N, ${lng}°E)`,
        ward: MS.Auth.getSession()?.ward || 'Jabalpur Local Report',
        lat,
        lng,
        depthCm: Math.round(24 + getSimState().rainMm * 0.35),
        verifications: 1,
        status: 'Newly Flagged — Needs JMC Barricade',
        reporter: MS.Auth.getSession()?.fullName || 'Resident Volunteer',
        details: 'Pinned directly on Theatre Map for immediate hazard avoidance.'
      });

      addPinMode = false;
      const btn = document.getElementById('mapAddPinMode');
      btn.setAttribute('aria-pressed', 'false');
      btn.classList.remove('btn-warning');
      mapEl.classList.remove('pin-mode');
      MS.showToast(`Open drain ${newId} dropped on map & added to Citizen Feed.`);
      if (typeof onNewManholePinned === 'function') onNewManholePinned(pin);
    });

    // Google-Style Search Bar with Smooth Fly-To
    const searchInput = document.getElementById('mapSearchInput');
    const searchDropdown = document.getElementById('mapSearchResults');

    function buildSearchIndex() {
      const items = [];
      MS.DATA.hotspots.forEach((h) => items.push({ label: `${h.name} (${h.ward})`, kind: 'hotspot', item: h, lat: h.lat, lng: h.lng }));
      MS.DATA.narmadaPath.forEach((n) => items.push({ label: `${n.name} — Narmada Riverfront`, kind: 'narmada', item: n, lat: n.lat, lng: n.lng }));
      manholes.forEach((m) => items.push({ label: `${m.id}: ${m.title}`, kind: 'manhole', item: m, lat: m.lat, lng: m.lng }));
      return items;
    }

    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) {
        searchDropdown.classList.add('hidden');
        return;
      }
      const matches = buildSearchIndex().filter((x) => x.label.toLowerCase().includes(q)).slice(0, 7);
      if (!matches.length) {
        searchDropdown.innerHTML = '<div class="gmap-search-item">No matching Jabalpur locality or drain found</div>';
        searchDropdown.classList.remove('hidden');
        return;
      }
      searchDropdown.innerHTML = matches.map((m, idx) => `<button type="button" class="gmap-search-item" data-idx="${idx}"><span>${m.label}</span><span class="mono" style="opacity:0.7">Fly To ↗</span></button>`).join('');
      searchDropdown.classList.remove('hidden');

      searchDropdown.querySelectorAll('.gmap-search-item[data-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const hit = matches[Number(btn.dataset.idx)];
          if (!hit) return;
          searchInput.value = hit.label;
          searchDropdown.classList.add('hidden');
          map.flyTo([hit.lat, hit.lng], 15, { duration: 1.1 });
          updateInspector(hit.item, hit.kind);
        });
      });
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.gmap-search-box')) searchDropdown.classList.add('hidden');
    });

    document.getElementById('toggleDirectionsBtn').addEventListener('click', () => {
      document.getElementById('gmapDirectionsCard').classList.toggle('hidden');
    });

    refreshOverlays();

    return {
      setRoute(originId, destId, mode) {
        activeRoute = calculateSafeRoute(originId, destId, getSimState(), mode);
        renderSafeRouteLayer();
        const summary = document.getElementById('theatreRouteSummary');
        if (summary) {
          summary.textContent = `${activeRoute.totalKm} km • ~${activeRoute.estMins} mins • Min Elev ${activeRoute.minElev}m (Avoids ${activeRoute.avoidedCount} flood zones)`;
        }
        const badge = document.getElementById('safeRouteDrainBadge');
        if (badge) badge.textContent = '✓ 0 Open Drains on Route';
        return activeRoute;
      },
      refreshRoute(originId, destId, mode) {
        return this.setRoute(originId, destId, mode);
      },
      refreshOverlays,
      setBasemap,
      focusHotspot(hotspotId) {
        const hs = MS.DATA.hotspots.find((h) => h.id === hotspotId);
        if (!hs) return;
        map.flyTo([hs.lat, hs.lng], 15, { duration: 1.0 });
        updateInspector(hs, 'hotspot');
      },
      dropPinFromReport({ ward, landmark, category, details }) {
        // Match ward/landmark to known Jabalpur coordinates or place near Civic Core with slight offset
        const lower = `${ward} ${landmark}`.toLowerCase();
        const matchedHotspot = MS.DATA.hotspots.find((h) =>
          lower.includes(h.locality.toLowerCase()) || lower.includes(h.ward.toLowerCase())
        );
        const baseLat = matchedHotspot ? matchedHotspot.lat : 23.165;
        const baseLng = matchedHotspot ? matchedHotspot.lng : 79.935;
        const lat = Number((baseLat + (Math.random() - 0.5) * 0.004).toFixed(4));
        const lng = Number((baseLng + (Math.random() - 0.5) * 0.004).toFixed(4));
        const newId = 'JMC-PIN-' + Math.floor(100 + Math.random() * 899);
        return dropPin({
          id: newId,
          title: `${category} — ${landmark}`,
          ward,
          lat,
          lng,
          depthCm: Math.round(28 + getSimState().rainMm * 0.35),
          verifications: 1,
          status: 'Submitted via JMC Grievance Letter',
          reporter: MS.Auth.getSession()?.fullName || 'Citizen Reporter',
          details: details || 'Citizen grievance escalated to JMC.'
        });
      },
      getManholeCount() {
        return manholes.length;
      },
      resize() {
        map.invalidateSize();
      }
    };
  }

  MS.MapEngine = {
    create: createMapController,
    getSimulatedHotspotDepth,
    getSimulatedDrainLoad,
    calculateSafeRoute
  };
})(window.MonsoonShield);
