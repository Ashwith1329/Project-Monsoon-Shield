/**
 * js/modules.js — Core Disaster Resilience, Civic Action, Geolocation & AI Assistant Modules
 */
window.MonsoonShield = window.MonsoonShield || {};

(function (MS) {
  const FEED_KEY = 'monsoon_shield_feed_v1';
  const LETTERS_KEY = 'monsoon_shield_letters_v1';

  function haversineKm(lat1, lng1, lat2, lng2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  /* ========================================================================
     1. SUB-THEATRE COMMUNITY FEED
     ======================================================================== */
  function loadFeed() {
    try {
      const saved = JSON.parse(localStorage.getItem(FEED_KEY) || 'null');
      return Array.isArray(saved) && saved.length ? saved : MS.DATA.initialFeed.map((x) => ({ ...x }));
    } catch {
      return MS.DATA.initialFeed.map((x) => ({ ...x }));
    }
  }

  function saveFeed(items) {
    try {
      localStorage.setItem(FEED_KEY, JSON.stringify(items.slice(0, 30)));
    } catch {
      // Ignore storage limit
    }
  }

  /* ========================================================================
     2. EARLY WARNING AUDIO-VISUAL SYSTEM
     ======================================================================== */
  function initEWS(getSimState) {
    let audioEnabled = true;
    let criticalDrillActive = false;

    const banner = document.getElementById('ewsBanner');
    const badgeLabel = document.getElementById('ewsBadgeLabel');
    const msgEl = document.getElementById('ewsMessage');
    const triggerBtn = document.getElementById('ewsTriggerBtn');
    const audioBtn = document.getElementById('ewsAudioToggle');

    function playWarningChime() {
      if (!audioEnabled) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        [660, 880, 660].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.18);
          gain.gain.setValueAtTime(0.001, now + idx * 0.18);
          gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.18 + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.18 + 0.16);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.18);
          osc.stop(now + idx * 0.18 + 0.17);
        });
      } catch {
        // Ignore audio policy block
      }
    }

    function refreshBanner() {
      const sim = getSimState();
      const outflow = Math.round(355 * sim.bargiGates);
      const isCrit = criticalDrillActive || sim.rainMm >= 75 || sim.bargiGates >= 8;
      banner.classList.toggle('is-critical', isCrit);

      if (criticalDrillActive) {
        badgeLabel.textContent = 'FLASH FLOOD & DAM DRILL';
        msgEl.innerHTML = `<strong>SIMULATED RED ALERT:</strong> Bargi Dam releasing ${outflow.toLocaleString()} m³/s (${sim.bargiGates} gates). Evacuate low Gwarighat banks &amp; avoid Madan Mahal / Russel Chowk submerged drains!`;
      } else if (isCrit) {
        badgeLabel.textContent = 'HIGH FLOOD WARNING';
        msgEl.innerHTML = `<strong>Simulated Surge (${sim.rainMm} mm/hr):</strong> Omti &amp; Moti Nallas exceeding capacity. ${sim.bargiGates} Bargi gates open (${outflow.toLocaleString()} m³/s). Use elevated Safe Routes.`;
      } else {
        badgeLabel.textContent = 'MONSOON WATCH';
        msgEl.innerHTML = `<strong>Bargi Dam Telemetry:</strong> ${sim.bargiGates} Spillway Gates active (${outflow.toLocaleString()} m³/s) — Narmada at Gwarighat +1.8m below danger mark. Avoid Omti Nalla &amp; Madan Mahal underpass during peak showers.`;
      }
    }

    triggerBtn.addEventListener('click', () => {
      criticalDrillActive = !criticalDrillActive;
      triggerBtn.querySelector('span:last-child').textContent = criticalDrillActive ? 'Reset Alert' : 'Trigger Flash-Flood Alert';
      if (criticalDrillActive) playWarningChime();
      refreshBanner();
      MS.showToast(criticalDrillActive ? 'Flash-Flood Emergency Alert activated.' : 'Early Warning returned to Monsoon Watch.');
    });

    audioBtn.addEventListener('click', () => {
      audioEnabled = !audioEnabled;
      audioBtn.setAttribute('aria-pressed', String(audioEnabled));
      document.getElementById('ewsAudioIcon').textContent = audioEnabled ? '🔊' : '🔇';
      audioBtn.querySelector('span:last-child').textContent = audioEnabled ? 'Sound On' : 'Muted';
    });

    return { refreshBanner };
  }

  /* ========================================================================
     3. WATERLOGGING HOTSPOT DASHBOARD (BENTO GRID)
     ======================================================================== */
  function renderHotspots(getSimState, onInspectMap, onFileLetter) {
    const sim = getSimState();
    const sortBy = document.getElementById('hotspotSort').value;
    const summaryRow = document.getElementById('hotspotSummaryRow');
    const grid = document.getElementById('hotspotBentoGrid');

    const computed = MS.DATA.hotspots.map((hs) => {
      const depth = MS.MapEngine.getSimulatedHotspotDepth(hs, sim);
      const load = MS.MapEngine.getSimulatedDrainLoad(hs, sim);
      return { ...hs, depth, load };
    });

    computed.sort((a, b) => {
      if (sortBy === 'capacity') return b.load - a.load;
      if (sortBy === 'hazards') return b.openManholes - a.openManholes;
      return b.depth - a.depth;
    });

    const criticalZones = computed.filter((h) => h.depth >= 45).length;
    const maxDepth = Math.max(...computed.map((h) => h.depth));
    const totalOpenDrains = computed.reduce((s, h) => s + h.openManholes, 0);

    summaryRow.innerHTML = `
      <div class="glass-panel summary-kpi">
        <div class="kpi-label">Critical Flood Wards</div>
        <div class="kpi-num tabular text-danger">${criticalZones} / ${computed.length}</div>
        <div class="muted-copy">Depth &ge; 45 cm</div>
      </div>
      <div class="glass-panel summary-kpi">
        <div class="kpi-label">Peak Water Depth</div>
        <div class="kpi-num text-amber mono tabular">${maxDepth} cm</div>
        <div class="muted-copy">At ${sim.rainMm} mm/hr rainfall</div>
      </div>
      <div class="glass-panel summary-kpi">
        <div class="kpi-label">Open Drain Hazards</div>
        <div class="kpi-num tabular">${totalOpenDrains} Chambers</div>
        <div class="muted-copy">Flagged across Jabalpur</div>
      </div>
      <div class="glass-panel summary-kpi">
        <div class="kpi-label">Bargi Dam Outflow</div>
        <div class="kpi-num mono tabular text-safe">${(sim.bargiGates * 355).toLocaleString()} m³/s</div>
        <div class="muted-copy">${sim.bargiGates} of 21 spillway gates</div>
      </div>
    `;

    grid.innerHTML = computed.map((hs) => {
      const riskClass = hs.depth >= 45 ? 'risk-critical' : hs.depth >= 25 ? 'risk-high' : 'risk-moderate';
      const riskLabel = hs.depth >= 45 ? 'CRITICAL' : hs.depth >= 25 ? 'HIGH' : 'CLEAR / LOW';
      const barColor = hs.load >= 90 ? '#ef4444' : hs.load >= 75 ? '#f59e0b' : '#2dd4bf';

      return `
        <article class="glass-panel hotspot-card">
          <div class="hotspot-head">
            <div>
              <span class="ward-tag">${hs.ward}</span>
              <h3>${hs.name}</h3>
            </div>
            <span class="risk-pill ${riskClass}">${riskLabel}</span>
          </div>
          <p class="muted-copy">${hs.notes}</p>
          <div>
            <div class="slider-head" style="font-size:0.78rem">
              <span>Drainage Load</span>
              <span class="mono">${hs.load}%</span>
            </div>
            <div class="capacity-bar">
              <div class="capacity-fill" style="width:${Math.min(100, hs.load)}%;background:${barColor}"></div>
            </div>
          </div>
          <div class="hotspot-metrics mono">
            <div><span class="pill-label">DEPTH</span><br/>${hs.depth} cm</div>
            <div><span class="pill-label">ELEV</span><br/>${hs.elevM} m</div>
            <div><span class="pill-label">OPEN DRAINS</span><br/>${hs.openManholes}</div>
          </div>
          <div class="hotspot-actions">
            <button type="button" class="hydro-btn btn-sm btn-accent inspect-hotspot-btn" data-id="${hs.id}">Inspect on Map</button>
            <button type="button" class="hydro-btn btn-sm letter-hotspot-btn" data-id="${hs.id}">File JMC Letter</button>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('.inspect-hotspot-btn').forEach((btn) => {
      btn.addEventListener('click', () => onInspectMap(btn.dataset.id));
    });
    grid.querySelectorAll('.letter-hotspot-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hs = MS.DATA.hotspots.find((h) => h.id === btn.dataset.id);
        if (hs) onFileLetter({
          ward: `${hs.ward} • ${hs.locality}`,
          landmark: hs.name,
          category: 'Severe Street Waterlogging',
          details: `Current depth ${MS.MapEngine.getSimulatedHotspotDepth(hs, getSimState())} cm. ${hs.notes}`
        });
      });
    });
  }

  /* ========================================================================
     4. FLOOD-RISK SIMULATOR & HYDROGRAPH
     ======================================================================== */
  function renderSimulator(sim) {
    const kpiStrip = document.getElementById('simKpiStrip');
    const breachList = document.getElementById('simBreachList');
    const canvas = document.getElementById('simHydrographCanvas');
    const ctx = canvas.getContext('2d');

    const totalRunoffMm = sim.rainMm * sim.durationHrs;
    const breachedNullahs = MS.DATA.nullahs.filter((n) => sim.rainMm >= n.criticalRainMm || sim.durationHrs >= 5 && sim.rainMm >= 42);
    const floodedStreets = MS.DATA.hotspots.filter((h) => MS.MapEngine.getSimulatedHotspotDepth(h, sim) >= 35);

    kpiStrip.innerHTML = `
      <div class="glass-surface summary-kpi">
        <div class="kpi-label">Cumulative Rainfall</div>
        <div class="kpi-num mono">${totalRunoffMm} mm</div>
      </div>
      <div class="glass-surface summary-kpi">
        <div class="kpi-label">Nullahs Breaching</div>
        <div class="kpi-num text-danger">${breachedNullahs.length} / ${MS.DATA.nullahs.length}</div>
      </div>
      <div class="glass-surface summary-kpi">
        <div class="kpi-label">Unsafe Arterial Roads</div>
        <div class="kpi-num text-amber">${floodedStreets.length} Zones</div>
      </div>
    `;

    // Draw 1-6 hour hydrograph curve
    const rect = canvas.parentElement.getBoundingClientRect();
    const W = Math.max(300, Math.floor(rect.width - 28));
    const H = 210;
    canvas.width = W;
    canvas.height = H;

    ctx.clearRect(0, 0, W, H);
    const padL = 44, padR = 18, padT = 20, padB = 30;
    const chartW = W - padL - padR;
    const chartH = H - padT - padB;

    // 100% Drain Capacity Threshold Line
    const threshY = padT + chartH * (1 - 100 / 150);
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.7)';
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, threshY);
    ctx.lineTo(W - padR, threshY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fda4af';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillText('100% Drain Breach Threshold', padL + 6, threshY - 6);

    // Plot curve across 1..6 hours
    ctx.beginPath();
    for (let hr = 1; hr <= 6; hr++) {
      const loadPct = Math.min(148, Math.round(45 + sim.rainMm * 0.52 + hr * 7.2 + sim.bargiGates * 1.1));
      const x = padL + ((hr - 1) / 5) * chartW;
      const y = padT + chartH * (1 - loadPct / 150);
      if (hr === 1) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Hour nodes & labels
    for (let hr = 1; hr <= 6; hr++) {
      const loadPct = Math.min(148, Math.round(45 + sim.rainMm * 0.52 + hr * 7.2 + sim.bargiGates * 1.1));
      const x = padL + ((hr - 1) / 5) * chartW;
      const y = padT + chartH * (1 - loadPct / 150);
      ctx.fillStyle = loadPct >= 100 ? '#ef4444' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(x, y, hr === sim.durationHrs ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`+${hr}h`, x - 10, H - 8);
      ctx.fillText(`${loadPct}%`, x - 12, y - 9);
    }

    breachList.innerHTML = MS.DATA.nullahs.map((nl) => {
      const hrsToBreach = Math.max(1, Math.round((nl.criticalRainMm / Math.max(15, sim.rainMm)) * 2.5));
      const isBreaching = sim.rainMm >= nl.criticalRainMm || hrsToBreach <= sim.durationHrs;
      return `
        <div class="breach-item">
          <div class="geo-card-head">
            <strong>${nl.name}</strong>
            <span class="risk-pill ${isBreaching ? 'risk-critical' : 'risk-moderate'}">${isBreaching ? `BREACH ~${hrsToBreach}h` : 'CONTAINED'}</span>
          </div>
          <div class="muted-copy" style="font-size:0.78rem">${nl.ward}</div>
          <div class="mono" style="font-size:0.75rem;color:#bae6fd">Critical Threshold: ${nl.criticalRainMm} mm/hr</div>
        </div>
      `;
    }).join('');
  }

  /* ========================================================================
     5. SAFE ROUTE DETAILS VIEW
     ======================================================================== */
  function renderSafeRouteDetails(routeResult, originId, destId, mode) {
    const container = document.getElementById('safeRouteDetails');
    const originNode = MS.DATA.routeNodes.find((n) => n.id === originId);
    const destNode = MS.DATA.routeNodes.find((n) => n.id === destId);
    const modeLabel = mode === 'walk' ? 'Pedestrian / Elderly Accessible' : mode === 'car' ? 'Four-Wheeler / Ambulance' : 'Two-Wheeler';

    const stepsHtml = routeResult.segments.map((seg, i) => {
      const fromN = MS.DATA.routeNodes.find((n) => n.id === seg.from);
      const toN = MS.DATA.routeNodes.find((n) => n.id === seg.to);
      return `
        <div class="route-step">
          <span class="step-index">${i + 1}</span>
          <div>
            <strong>${fromN?.name} → ${toN?.name}</strong>
            <div class="muted-copy" style="font-size:0.82rem">${seg.note} • ${seg.distKm} km • Max depth ~${seg.depthCm} cm</div>
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="hotspot-head">
        <div>
          <span class="badge-pill">ELEVATED CORRIDOR VERIFIED</span>
          <h3>${originNode?.name} → ${destNode?.name}</h3>
        </div>
        <span class="risk-pill risk-moderate">PEACE-OF-MIND ROUTE</span>
      </div>
      <div class="sim-kpi-strip" style="margin-top:0.85rem">
        <div class="glass-surface summary-kpi"><div class="kpi-label">Distance &amp; ETA</div><div class="kpi-num mono">${routeResult.totalKm} km / ${routeResult.estMins}m</div></div>
        <div class="glass-surface summary-kpi"><div class="kpi-label">Min Elevation</div><div class="kpi-num mono text-safe">${routeResult.minElev} m</div></div>
        <div class="glass-surface summary-kpi"><div class="kpi-label">Flooded Zones Avoided</div><div class="kpi-num text-amber">${routeResult.avoidedCount} Bypassed</div></div>
      </div>
      <p class="muted-copy">Mode: <strong>${modeLabel}</strong>. This path prioritizes ridge avenues (Rampur / Sadar / Civil Lines / Medical Ridge) to avoid submerged open manholes.</p>
      <div class="route-step-list">${stepsHtml || '<p class="muted-copy">Select distinct origin and destination localities.</p>'}</div>
    `;
  }

  /* ========================================================================
     6. FORMAL JMC CITIZEN GRIEVANCE LETTER MODULE
     ======================================================================== */
  function initLetterModule(onPostToFeed) {
    const form = document.getElementById('jmcLetterForm');
    const nameEl = document.getElementById('letterName');
    const phoneEl = document.getElementById('letterPhone');
    const wardEl = document.getElementById('letterWard');
    const landmarkEl = document.getElementById('letterLandmark');
    const catEl = document.getElementById('letterCategory');
    const urgEl = document.getElementById('letterUrgency');
    const detailsEl = document.getElementById('letterDetails');
    const photoInput = document.getElementById('letterPhotoInput');
    const photoPreview = document.getElementById('letterPhotoPreview');
    const photoStatus = document.getElementById('letterPhotoStatus');
    const previewDoc = document.getElementById('letterPreviewDocument');
    const refPreview = document.getElementById('letterRefPreview');
    const feedback = document.getElementById('letterSubmitFeedback');
    const listEl = document.getElementById('submittedLettersList');
    const countEl = document.getElementById('submittedLetterCount');

    let attachedPhotoName = 'None attached (Geotagged Civic Log available)';

    function loadLetters() {
      try {
        return JSON.parse(localStorage.getItem(LETTERS_KEY) || '[]');
      } catch {
        return [];
      }
    }

    function renderSubmittedList() {
      const items = loadLetters();
      countEl.textContent = items.length;
      listEl.innerHTML = items.length
        ? items.map((l) => `<div class="submitted-item"><span><strong>${l.refId}</strong> — ${l.category} (${l.ward})</span><span class="mono">${l.date}</span></div>`).join('')
        : '<div class="muted-copy" style="font-size:0.8rem">No formal petitions submitted from this browser yet.</div>';
    }

    function buildLetterText() {
      const dateStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
      const name = nameEl.value.trim() || '[Resident Full Name]';
      const phone = phoneEl.value.trim() || '[Contact Number]';
      const ward = wardEl.value.trim() || '[JMC Ward Number & Locality]';
      const landmark = landmarkEl.value.trim() || '[Specific Street / Landmark]';
      const category = catEl.value;
      const urgency = urgEl.value;
      const details = detailsEl.value.trim() || 'Water accumulation and open drainage infrastructure pose an immediate public safety risk to pedestrians, schoolchildren, street vendors, and two-wheeler commuters.';

      return `Date: ${dateStr}
To,
The Municipal Commissioner & Ward Sanitation / Drainage Officer,
Jabalpur Municipal Corporation (JMC),
Civic Centre, Marhatal, Jabalpur (M.P.) – 482002

Subject: URGENT CIVIC GRIEVANCE — ${category} at ${landmark} (${ward}) [${urgency}]

Respected Sir / Madam,

I am writing as a concerned resident of ${ward} to bring an urgent monsoon safety and civic sanitation hazard to your immediate notice under JMC’s public infrastructure accountability mandate.

1. Hazard Category: ${category}
2. Exact Location / Landmark: ${landmark}, ${ward}, Jabalpur
3. Urgency Classification: ${urgency}
4. Field Observations & Community Impact:
   ${details}
5. Attached Evidence: ${attachedPhotoName}

During intense monsoon rainfall, submerged open drainage chambers and garbage-choked nullahs become invisible traps beneath floodwaters, endangering human life and halting essential neighborhood transit.

Action Requested:
• Immediate deployment of reflective barricades / temporary warning markers if a chamber cover is missing.
• Urgent mechanical desilting, solid-waste clearance, and permanent RCC cover installation within 24 hours.
• Written confirmation of grievance redressal ticket number on the contact details below.

Submitted respectfully in the interest of a flood-safe Jabalpur,

${name}
Phone: ${phone}
Ward / Locality: ${ward}
Generated via Project Monsoon Shield — Jabalpur Civic Resilience Portal`;
    }

    function updatePreview() {
      previewDoc.textContent = buildLetterText();
    }

    [nameEl, phoneEl, wardEl, landmarkEl, catEl, urgEl, detailsEl].forEach((el) => {
      el.addEventListener('input', updatePreview);
      el.addEventListener('change', updatePreview);
    });

    photoInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      attachedPhotoName = `${file.name} (${Math.round(file.size / 1024)} KB)`;
      photoStatus.textContent = `Evidence attached: ${attachedPhotoName}`;
      const reader = new FileReader();
      reader.onload = (ev) => {
        photoPreview.innerHTML = `<img src="${ev.target.result}" alt="Attached hazard evidence" />`;
        photoPreview.classList.remove('hidden');
      };
      reader.readAsDataURL(file);
      updatePreview();
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const refId = 'JMC-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
      refPreview.textContent = `REF: ${refId}`;

      const letters = loadLetters();
      letters.unshift({
        refId,
        name: nameEl.value.trim(),
        ward: wardEl.value.trim(),
        landmark: landmarkEl.value.trim(),
        category: catEl.value,
        date: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
      });
      localStorage.setItem(LETTERS_KEY, JSON.stringify(letters));
      renderSubmittedList();

      feedback.textContent = `Petition ${refId} published to the Sub-Theatre Feed and pinned on the Jabalpur Map.`;
      MS.showToast(`Formal JMC Letter ${refId} submitted & pinned on map!`);

      if (typeof onPostToFeed === 'function') {
        const feedType = catEl.value.includes('Uncovered') ? 'manhole' : catEl.value.includes('Choked') ? 'drain' : 'waterlog';
        onPostToFeed({
          id: refId,
          type: feedType,
          ward: wardEl.value.trim(),
          title: `${catEl.value} reported at ${landmarkEl.value.trim()}`,
          author: nameEl.value.trim(),
          time: 'Just now',
          verifications: 1,
          verified: true,
          landmark: landmarkEl.value.trim(),
          category: catEl.value,
          details: detailsEl.value.trim()
        });
      }
    });

    document.getElementById('copyLetterBtn').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(buildLetterText());
        MS.showToast('Formal JMC letter copied to clipboard.');
      } catch {
        MS.showToast('Use Ctrl+C on the letter preview to copy.');
      }
    });

    document.getElementById('downloadLetterBtn').addEventListener('click', () => {
      const blob = new Blob([buildLetterText()], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `JMC_Grievance_${Date.now()}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      MS.showToast('Downloaded formal JMC petition (.txt).');
    });

    document.getElementById('printLetterBtn').addEventListener('click', () => {
      window.print();
    });

    updatePreview();
    renderSubmittedList();

    return {
      prefill(data) {
        if (data.ward) wardEl.value = data.ward;
        if (data.landmark) landmarkEl.value = data.landmark;
        if (data.category) catEl.value = data.category;
        if (data.details) detailsEl.value = data.details;
        updatePreview();
        MS.switchView('letter');
      }
    };
  }

  /* ========================================================================
     7. LOCAL GARBAGE NEAR ME (GEOLOCATION + DRAIN-CHOKE PREVENTION)
     ======================================================================== */
  function initGarbageGeoModule(onFileDrainChokeLetter) {
    const statusCard = document.getElementById('geoStatusCard');
    const jmcList = document.getElementById('nearestJmcList');
    const garbageList = document.getElementById('nearbyGarbageList');

    function renderByCoords(lat, lng, label) {
      statusCard.innerHTML = `Active Coordinates: <strong>${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E</strong> (${label}) — Ranked by shortest distance.`;

      const sortedOffices = MS.DATA.jmcOffices
        .map((o) => ({ ...o, distKm: haversineKm(lat, lng, o.lat, o.lng) }))
        .sort((a, b) => a.distKm - b.distKm);

      jmcList.innerHTML = sortedOffices.map((o, idx) => `
        <article class="geo-card">
          <div class="geo-card-head">
            <strong>${idx === 0 ? '⭐ NEAREST: ' : ''}${o.name}</strong>
            <span class="dist-badge">${o.distKm.toFixed(2)} km</span>
          </div>
          <p class="muted-copy" style="font-size:0.82rem">${o.address}</p>
          <div class="mono" style="font-size:0.76rem;color:#bae6fd">Tel: ${o.phone} • ${o.hours}</div>
          <div class="form-actions" style="margin-top:0.5rem">
            <a class="hydro-btn btn-xs btn-accent" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/?api=1&destination=${o.lat},${o.lng}">Directions ↗</a>
          </div>
        </article>
      `).join('');

      const sortedPiles = MS.DATA.garbagePiles
        .map((g) => ({ ...g, distKm: haversineKm(lat, lng, g.lat, g.lng) }))
        .sort((a, b) => a.distKm - b.distKm);

      garbageList.innerHTML = sortedPiles.map((g) => `
        <article class="geo-card">
          <div class="geo-card-head">
            <strong>${g.title}</strong>
            <span class="dist-badge">${g.distKm.toFixed(2)} km</span>
          </div>
          <div class="ward-tag" style="display:inline-block;margin-bottom:0.35rem">${g.ward}</div>
          <p class="muted-copy" style="font-size:0.82rem"><strong>Waste Class:</strong> ${g.wasteType}<br/><strong>Drain Impact:</strong> ${g.chokeRisk}</p>
          <div class="form-actions">
            <button type="button" class="hydro-btn btn-xs btn-warning choke-letter-btn" data-id="${g.id}">Escalate to JMC Letter</button>
          </div>
        </article>
      `).join('');

      garbageList.querySelectorAll('.choke-letter-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const g = MS.DATA.garbagePiles.find((x) => x.id === btn.dataset.id);
          if (g) onFileDrainChokeLetter({
            ward: g.ward,
            landmark: g.title,
            category: 'Choked Nullah / Garbage Overflow',
            details: `Uncollected ${g.wasteType} (${g.chokeRisk}). Immediate sanitation clearance needed to prevent monsoon drain backflow.`
          });
        });
      });
    }

    document.getElementById('requestGeoBtn').addEventListener('click', () => {
      if (!navigator.geolocation) {
        statusCard.textContent = 'Geolocation unsupported by browser. Showing Badanpur (Shakti Nagar) coordinates.';
        renderByCoords(23.1370, 79.9230, 'Badanpur Fallback');
        return;
      }
      statusCard.textContent = 'Requesting browser GPS permission to scan nearby drains and JMC sanitation hubs...';
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          renderByCoords(pos.coords.latitude, pos.coords.longitude, 'Live Device GPS');
          MS.showToast('GPS location locked — nearest JMC office & garbage choke points updated.');
        },
        (err) => {
          statusCard.textContent = `GPS permission declined (${err.message}). Showing Jabalpur Shakti Nagar / Badanpur locality baseline.`;
          renderByCoords(23.1370, 79.9230, 'Badanpur, Shakti Nagar Baseline');
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    });

    document.getElementById('demoGeoBtn').addEventListener('click', () => {
      renderByCoords(23.1370, 79.9230, 'Badanpur, Shakti Nagar (Ward 41)');
      MS.showToast('Loaded Badanpur, Shakti Nagar coordinates.');
    });

    // Initial baseline render
    renderByCoords(23.1370, 79.9230, 'Badanpur, Shakti Nagar (Default Baseline)');
  }

  /* ========================================================================
     8. EMERGENCY RESOURCE DIRECTORY
     ======================================================================== */
  function renderEmergencyDirectory() {
    const contactsGrid = document.getElementById('emergencyContactsGrid');
    const sheltersGrid = document.getElementById('emergencySheltersGrid');

    contactsGrid.innerHTML = MS.DATA.emergencyContacts.map((c) => `
      <article class="glass-panel emergency-card">
        <span class="badge-pill">${c.tag}</span>
        <h3>${c.title}</h3>
        <div class="emergency-phone">${c.number}</div>
        <p class="muted-copy" style="font-size:0.82rem">${c.desc}</p>
        <div class="form-actions">
          <a href="tel:${c.number.replace(/[^0-9+]/g, '')}" class="hydro-btn btn-sm btn-primary">Call Now</a>
          <button type="button" class="hydro-btn btn-sm copy-phone-btn" data-num="${c.number}">Copy Number</button>
        </div>
      </article>
    `).join('');

    contactsGrid.querySelectorAll('.copy-phone-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(btn.dataset.num);
          MS.showToast(`Copied helpline: ${btn.dataset.num}`);
        } catch {
          MS.showToast(`Helpline: ${btn.dataset.num}`);
        }
      });
    });

    sheltersGrid.innerHTML = MS.DATA.shelters.map((s) => `
      <article class="glass-surface hotspot-card">
        <span class="ward-tag">${s.ward}</span>
        <h4>${s.name}</h4>
        <div class="mono" style="font-size:0.8rem;color:#99f6e4">Elevation: ${s.elevM}m • Capacity: ${s.capacity}</div>
        <div class="muted-copy" style="font-size:0.8rem">${s.status}</div>
      </article>
    `).join('');
  }

  /* ========================================================================
     9. FLOATING WATER-DROP AI CHATBOT ("JAL-MITRA")
     ======================================================================== */
  function initChatbot(getSimState) {
    const orbBtn = document.getElementById('chatbotOrbBtn');
    const drawer = document.getElementById('chatbotDrawer');
    const closeBtn = document.getElementById('chatbotCloseBtn');
    const messagesEl = document.getElementById('chatbotMessages');
    const form = document.getElementById('chatbotForm');
    const input = document.getElementById('chatbotInput');

    function addBubble(text, sender) {
      const div = document.createElement('div');
      div.className = `chat-bubble ${sender}`;
      div.textContent = text;
      messagesEl.appendChild(div);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function generateReply(query) {
      const q = query.toLowerCase();
      const sim = getSimState();

      if (q.includes('madan mahal') || q.includes('russel') || q.includes('safe') && q.includes('is ')) {
        const mm = MS.DATA.hotspots.find((h) => h.id === 'hs-madan-mahal');
        const depth = MS.MapEngine.getSimulatedHotspotDepth(mm, sim);
        return `At ${sim.rainMm} mm/hr rainfall, Madan Mahal Underpass is at ~${depth} cm depth with ${mm.openManholes} flagged open storm chambers. Avoid the underpass—take the Rampur Ridge → Sadar → Civil Lines elevated corridor instead.`;
      }
      if (q.includes('route') || q.includes('shakti nagar') || q.includes('civil lines')) {
        const res = MS.MapEngine.calculateSafeRoute('shakti_nagar', 'civil_lines', sim, 'two_wheeler');
        return `Recommended Dry Corridor: Shakti Nagar → Rampur Ridge → Sadar Cantt High Rd → Civil Lines (${res.totalKm} km, ~${res.estMins} mins). Minimum elevation ${res.minElev}m; bypasses ${res.avoidedCount} flooded zones.`;
      }
      if (q.includes('shelter') || q.includes('sos') || q.includes('helpline') || q.includes('emergency')) {
        return `Immediate Helplines: JMC Flood Control (0761-2620400), SDRF Rescue (1079), Police (112), Ambulance (108). Nearest high-ground shelters: Shukla Stadium (Wright Town, 412m) and Civic Centre Hall (417m).`;
      }
      if (q.includes('bargi') || q.includes('narmada') || q.includes('dam') || q.includes('gwarighat')) {
        return `Bargi Dam currently has ${sim.bargiGates} spillway gates open (~${(sim.bargiGates * 355).toLocaleString()} m³/s). Lower steps at Gwarighat & Bhedaghat are cautioned; keep vehicles on upper terraces.`;
      }
      if (q.includes('manhole') || q.includes('drain') || q.includes('report') || q.includes('letter')) {
        return `You can click "+ Flag Open Drain" directly on the Theatre Map to mark an uncovered chamber, or open "Letter (File Complaint)" in the left sidebar to auto-generate a formal petition to the JMC Municipal Commissioner.`;
      }
      if (q.includes('garbage') || q.includes('badanpur') || q.includes('waste')) {
        return `Uncollected waste in Badanpur (Ward 41) is currently choking the local culvert. Open "Local Garbage Near Me" in the sidebar to see the nearest JMC Zone 1 Shakti Nagar hub (0761-2620411) and file a desilting request.`;
      }
      return `Jal-Mitra live briefing (${sim.rainMm} mm/hr): ${MS.DATA.initialManholes.length}+ open manholes tracked, Bargi Dam at ${sim.bargiGates} gates. Ask me about Madan Mahal safety, safe routes, Bargi outflow, shelters, or filing a JMC letter.`;
    }

    addBubble('Namaste! I am Jal-Mitra, your Jabalpur Monsoon Shield assistant. Ask me about flooded roads, elevated safe routes, Bargi Dam outflow, or filing a JMC complaint.', 'bot');

    function toggleDrawer(open) {
      const shouldOpen = typeof open === 'boolean' ? open : drawer.classList.contains('hidden');
      if (shouldOpen) {
        drawer.classList.remove('hidden', 'is-closing');
        orbBtn.setAttribute('aria-expanded', 'true');
        input.focus();
      } else {
        drawer.classList.add('is-closing');
        orbBtn.setAttribute('aria-expanded', 'false');
        setTimeout(() => {
          drawer.classList.add('hidden');
          drawer.classList.remove('is-closing');
        }, 150);
      }
    }

    // Living feTurbulence water-flow animation on Orb hover (60fps rAF, idle when not hovered)
    const turbNode = document.getElementById('orbTurbNode');
    const dispNode = document.getElementById('orbDispNode');
    let orbHovered = false;
    let orbRafId = null;
    let orbTime = 0;

    function animateOrbTurbulence() {
      if (!orbHovered || document.body.classList.contains('reduced-motion')) {
        if (dispNode) dispNode.setAttribute('scale', '0');
        orbRafId = null;
        return;
      }
      orbTime += 0.06;
      const bfX = (0.024 + Math.sin(orbTime) * 0.008).toFixed(4);
      const bfY = (0.048 + Math.cos(orbTime * 1.3) * 0.012).toFixed(4);
      if (turbNode) turbNode.setAttribute('baseFrequency', `${bfX} ${bfY}`);
      if (dispNode) dispNode.setAttribute('scale', '7');
      orbRafId = requestAnimationFrame(animateOrbTurbulence);
    }

    orbBtn.addEventListener('pointerenter', () => {
      orbHovered = true;
      if (!orbRafId) orbRafId = requestAnimationFrame(animateOrbTurbulence);
    });
    orbBtn.addEventListener('pointerleave', () => {
      orbHovered = false;
    });

    orbBtn.addEventListener('click', () => toggleDrawer());
    closeBtn.addEventListener('click', () => toggleDrawer(false));

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      addBubble(text, 'user');
      input.value = '';
      setTimeout(() => addBubble(generateReply(text), 'bot'), 220);
    });

    document.querySelectorAll('.chat-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const prompt = chip.dataset.prompt;
        addBubble(prompt, 'user');
        setTimeout(() => addBubble(generateReply(prompt), 'bot'), 180);
      });
    });
  }

  MS.Modules = {
    loadFeed,
    saveFeed,
    initEWS,
    renderHotspots,
    renderSimulator,
    renderSafeRouteDetails,
    initLetterModule,
    initGarbageGeoModule,
    renderEmergencyDirectory,
    initChatbot
  };
})(window.MonsoonShield);
