/**
 * js/app.js — Main Application Controller, Ambient Waterfall & Hydro-Glow Engine
 */
window.MonsoonShield = window.MonsoonShield || {};

(function (MS) {
  const STATE_KEY = 'monsoon_shield_app_state_v1';
  const THEME_KEY = 'monsoon_shield_theme_v1';

  function loadAppState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STATE_KEY) || 'null');
      return {
        activeView: saved?.activeView || 'theatre',
        rainMm: saved?.rainMm ?? 42,
        durationHrs: saved?.durationHrs ?? 3,
        bargiGates: saved?.bargiGates ?? 4,
        reducedMotion: Boolean(saved?.reducedMotion),
        originId: saved?.originId || 'shakti_nagar',
        destId: saved?.destId || 'civil_lines',
        routeMode: saved?.routeMode || 'two_wheeler',
        theme: localStorage.getItem(THEME_KEY) || 'liquid-glass'
      };
    } catch {
      return {
        activeView: 'theatre',
        rainMm: 42,
        durationHrs: 3,
        bargiGates: 4,
        reducedMotion: false,
        originId: 'shakti_nagar',
        destId: 'civil_lines',
        routeMode: 'two_wheeler',
        theme: 'liquid-glass'
      };
    }
  }

  function persistAppState(state) {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage error
    }
  }

  MS.showToast = function (message) {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3400);
  };

  /* ========================================================================
     AMBIENT WATERFALL RENDERER (VIDEO + TRANQUIL PROCEDURAL FALLBACK)
     ======================================================================== */
  function initWaterfallBackdrop(isReducedMotion) {
    const canvas = document.getElementById('waterfallCanvas');
    const video = document.getElementById('waterfallVideo');
    const ctx = canvas.getContext('2d');

    video.addEventListener('canplay', () => {
      video.classList.add('is-ready');
      if (isReducedMotion()) video.pause();
    });

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resize);
    resize();

    // Cascading water ribbons & mist particles
    const streams = Array.from({ length: 58 }, (_, i) => ({
      xRatio: 0.14 + (i / 58) * 0.72 + (Math.random() - 0.5) * 0.015,
      y: Math.random() * window.innerHeight,
      len: 70 + Math.random() * 140,
      speed: 2.4 + Math.random() * 3.8,
      width: 2 + Math.random() * 7,
      alpha: 0.08 + Math.random() * 0.16
    }));

    const mists = Array.from({ length: 28 }, () => ({
      x: Math.random() * window.innerWidth,
      y: window.innerHeight * (0.65 + Math.random() * 0.35),
      r: 35 + Math.random() * 90,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -0.25 - Math.random() * 0.35,
      alpha: 0.04 + Math.random() * 0.08
    }));

    function drawWaterfallFrame() {
      const W = canvas.width;
      const H = canvas.height;

      // Cliffside emerald-slate backdrop gradient
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#071b28');
      bg.addColorStop(0.55, '#0a293a');
      bg.addColorStop(1, '#04121d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Soft central luminous water veil
      const veil = ctx.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.5, W * 0.52);
      veil.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
      veil.addColorStop(0.6, 'rgba(14, 116, 144, 0.09)');
      veil.addColorStop(1, 'rgba(4, 15, 25, 0)');
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, W, H);

      const paused = isReducedMotion();

      streams.forEach((s) => {
        if (!paused) {
          s.y += s.speed;
          if (s.y - s.len > H) s.y = -s.len;
        }
        const x = s.xRatio * W;
        const grad = ctx.createLinearGradient(x, s.y - s.len, x, s.y);
        grad.addColorStop(0, 'rgba(186, 230, 253, 0)');
        grad.addColorStop(0.5, `rgba(186, 230, 253, ${s.alpha})`);
        grad.addColorStop(1, 'rgba(224, 247, 255, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = s.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, s.y - s.len);
        ctx.lineTo(x, s.y);
        ctx.stroke();
      });

      mists.forEach((m) => {
        if (!paused) {
          m.x += m.vx;
          m.y += m.vy;
          if (m.y < H * 0.45) {
            m.y = H + m.r;
            m.x = Math.random() * W;
          }
        }
        const mg = ctx.createRadialGradient(m.x, m.y, 4, m.x, m.y, m.r);
        mg.addColorStop(0, `rgba(186, 230, 253, ${m.alpha})`);
        mg.addColorStop(1, 'rgba(186, 230, 253, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      });

      requestAnimationFrame(drawWaterfallFrame);
    }

    drawWaterfallFrame();

    return {
      syncMotion(reduced) {
        if (reduced) video.pause();
        else video.play().catch(() => {});
      }
    };
  }

  /* ========================================================================
     CURSOR-TRACKING HYDRO-GLOW (--x, --y) VIA requestAnimationFrame
     ======================================================================== */
  function initHydroGlow() {
    let pending = false;
    let lastEvent = null;

    document.addEventListener('pointermove', (e) => {
      lastEvent = e;
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        if (!lastEvent) return;
        const btn = lastEvent.target.closest('.hydro-btn');
        if (!btn) return;
        const rect = btn.getBoundingClientRect();
        btn.style.setProperty('--x', `${Math.round(lastEvent.clientX - rect.left)}px`);
        btn.style.setProperty('--y', `${Math.round(lastEvent.clientY - rect.top)}px`);
      });
    }, { passive: true });
  }

  /* ========================================================================
     CHOREOGRAPHED GSAP STAGGER ENTRANCE (GRACEFUL FALLBACK)
     ======================================================================== */
  MS.animateStaggeredCards = function (selector) {
    if (document.body.classList.contains('reduced-motion')) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const nodes = document.querySelectorAll(selector);
    if (!nodes.length || typeof window.gsap === 'undefined') return;
    window.gsap.fromTo(
      nodes,
      { opacity: 0, y: 12, filter: 'blur(4px)' },
      {
        opacity: 1,
        y: 0,
        filter: 'blur(0px)',
        duration: 0.3,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,filter'
      }
    );
  };

  /* ========================================================================
     BOOTSTRAP APPLICATION
     ======================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    const state = loadAppState();
    let feedItems = MS.Modules.loadFeed();
    let activeFeedFilter = 'all';

    // Apply saved reduced motion state (top Glass Pill toggle)
    function applyReducedMotion(enabled) {
      state.reducedMotion = enabled;
      document.body.classList.toggle('reduced-motion', enabled);
      const pillBtn = document.getElementById('motionPillBtn');
      const pillIcon = document.getElementById('motionPillIcon');
      const pillLabel = document.getElementById('motionPillLabel');
      if (pillBtn) pillBtn.setAttribute('aria-pressed', String(enabled));
      if (pillIcon) pillIcon.textContent = enabled ? '▶' : '⏸';
      if (pillLabel) pillLabel.textContent = enabled ? 'Play Motion' : 'Pause Motion';
      persistAppState(state);
    }

    const waterfall = initWaterfallBackdrop(() => state.reducedMotion);
    applyReducedMotion(state.reducedMotion);
    waterfall.syncMotion(state.reducedMotion);

    document.getElementById('motionPillBtn').addEventListener('click', () => {
      applyReducedMotion(!state.reducedMotion);
      waterfall.syncMotion(state.reducedMotion);
      MS.showToast(state.reducedMotion ? 'Motion paused for high-focus readability.' : 'Live waterfall and spatial motion resumed.');
    });

    initHydroGlow();

    // Sidebar Expand / Mobile Drawer
    const sidebar = document.getElementById('leftSidebar');
    const pinBtn = document.getElementById('sidebarPinBtn');
    pinBtn.addEventListener('click', () => {
      const expanded = sidebar.classList.toggle('is-expanded');
      pinBtn.setAttribute('aria-expanded', String(expanded));
    });
    document.getElementById('mobileMenuBtn').addEventListener('click', () => {
      sidebar.classList.toggle('mobile-open');
    });

    // View Switching with persistence
    MS.switchView = function (viewId) {
      state.activeView = viewId;
      persistAppState(state);

      document.querySelectorAll('.module-view').forEach((v) => {
        v.classList.toggle('active', v.id === `view-${viewId}`);
      });
      document.querySelectorAll('.nav-item').forEach((btn) => {
        const isActive = btn.dataset.view === viewId;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });
      sidebar.classList.remove('mobile-open');

      if (viewId === 'theatre' && mapCtrl) {
        setTimeout(() => mapCtrl.resize(), 40);
      }
      if (viewId === 'hotspots') {
        MS.animateStaggeredCards('#view-hotspots .summary-kpi, #view-hotspots .hotspot-card');
      }
      if (viewId === 'emergency') {
        MS.animateStaggeredCards('#view-emergency .emergency-card');
      }
      if (viewId === 'simulator') {
        MS.Modules.renderSimulator(state);
      }
    };

    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => MS.switchView(btn.dataset.view));
    });

    // Populate origin/destination selects
    function populateRouteSelects() {
      const selects = [
        document.getElementById('theatreOriginSelect'),
        document.getElementById('theatreDestSelect'),
        document.getElementById('routeOrigin'),
        document.getElementById('routeDest')
      ];
      const optionsHtml = MS.DATA.routeNodes
        .map((n) => `<option value="${n.id}">${n.name} (${n.elevM}m)</option>`)
        .join('');
      selects.forEach((s) => { s.innerHTML = optionsHtml; });

      document.getElementById('theatreOriginSelect').value = state.originId;
      document.getElementById('theatreDestSelect').value = state.destId;
      document.getElementById('routeOrigin').value = state.originId;
      document.getElementById('routeDest').value = state.destId;
      document.getElementById('routeMode').value = state.routeMode;
    }
    populateRouteSelects();

    // Community Feed Rendering
    function renderFeed() {
      const list = document.getElementById('communityFeedList');
      const filtered = activeFeedFilter === 'all'
        ? feedItems
        : feedItems.filter((item) => item.type === activeFeedFilter);

      list.innerHTML = filtered.map((item) => `
        <article class="feed-card">
          <div class="feed-card-top">
            <span class="ward-tag">${item.ward}</span>
            <span class="verified-badge">${item.verified ? '✓ Community Verified' : 'Pending Review'}</span>
          </div>
          <div class="feed-card-title">${item.title}</div>
          <div class="feed-card-meta">
            <span>By ${item.author} • ${item.time}</span>
            <button type="button" class="hydro-btn btn-xs verify-feed-btn" data-id="${item.id}">▲ ${item.verifications} Verify</button>
          </div>
        </article>
      `).join('');

      list.querySelectorAll('.verify-feed-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = feedItems.find((f) => f.id === btn.dataset.id);
          if (!target) return;
          target.verifications += 1;
          target.verified = true;
          MS.Modules.saveFeed(feedItems);
          renderFeed();
          MS.showToast('Hazard verification recorded.');
        });
      });
    }

    document.querySelectorAll('.feed-filter').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFeedFilter = btn.dataset.filter;
        document.querySelectorAll('.feed-filter').forEach((b) => b.classList.toggle('active', b === btn));
        renderFeed();
      });
    });

    function addFeedItem(entry) {
      feedItems.unshift(entry);
      MS.Modules.saveFeed(feedItems);
      renderFeed();
    }

    // Initialize Auth, Letter, EWS, Map
    MS.Auth.init();
    let mapCtrl = null;
    const letterCtrl = MS.Modules.initLetterModule((entry) => {
      addFeedItem(entry);
      if (mapCtrl && entry.landmark) {
        mapCtrl.dropPinFromReport({
          ward: entry.ward,
          landmark: entry.landmark,
          category: entry.category || 'Uncovered Drainage Chamber',
          details: entry.details
        });
        updateHeaderTelemetry();
      }
    });
    const ewsCtrl = MS.Modules.initEWS(() => state);

    mapCtrl = MS.MapEngine.create(
      () => state,
      (prefillData) => letterCtrl.prefill(prefillData),
      (newPin) => {
        addFeedItem({
          id: newPin.id,
          type: 'manhole',
          ward: newPin.ward,
          title: newPin.title,
          author: newPin.reporter,
          time: 'Just now',
          verifications: 1,
          verified: true
        });
        updateHeaderTelemetry();
      }
    );

    // 6-Style UI/UX Theme Engine Switcher (Persisted in localStorage)
    const themeSwitcher = document.getElementById('themeSwitcher');
    function applyTheme(themeName, syncMapTile = true) {
      document.body.classList.add('theme-switching');
      document.documentElement.setAttribute('data-theme', themeName);
      state.theme = themeName;
      if (themeSwitcher) themeSwitcher.value = themeName;
      try {
        localStorage.setItem(THEME_KEY, themeName);
      } catch {
        // Ignore quota errors
      }
      if (syncMapTile && mapCtrl) {
        if (themeName === 'cyber-radar') mapCtrl.setBasemap('radar');
        else if (themeName === 'swiss-daylight' || themeName === 'neo-brutal') mapCtrl.setBasemap('street');
      }
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.body.classList.remove('theme-switching');
        });
      });
    }
    applyTheme(state.theme, false);

    if (themeSwitcher) {
      themeSwitcher.addEventListener('change', (e) => {
        const chosen = e.target.value;
        applyTheme(chosen, true);
        MS.showToast(`Switched UI/UX style to ${e.target.options[e.target.selectedIndex].text.replace('Style: ', '')}`);
      });
    }

    function updateHeaderTelemetry() {
      document.getElementById('headerRainStat').textContent = `${state.rainMm} mm/hr`;
      document.getElementById('headerBargiStat').textContent = `${(state.bargiGates * 355).toLocaleString()} m³/s`;
      const openManholes = mapCtrl.getManholeCount();
      const flooded = MS.DATA.hotspots.filter((h) => MS.MapEngine.getSimulatedHotspotDepth(h, state) >= 35).length;
      document.getElementById('headerHazardCount').textContent = `${openManholes + flooded} Active`;
    }

    function syncSimulationOutputs() {
      document.getElementById('simRainVal').textContent = `${state.rainMm} mm/hr`;
      document.getElementById('simDurationVal').textContent = `${state.durationHrs} hrs`;
      document.getElementById('simBargiVal').textContent = `${state.bargiGates} Gates`;

      ewsCtrl.refreshBanner();
      updateHeaderTelemetry();
      if (mapCtrl) mapCtrl.refreshOverlays();
      MS.Modules.renderHotspots(
        () => state,
        (hotspotId) => {
          MS.switchView('theatre');
          mapCtrl.focusHotspot(hotspotId);
        },
        (prefillData) => letterCtrl.prefill(prefillData)
      );
      MS.Modules.renderSimulator(state);
      const res = mapCtrl.refreshRoute(state.originId, state.destId, state.routeMode);
      MS.Modules.renderSafeRouteDetails(res, state.originId, state.destId, state.routeMode);
      persistAppState(state);
    }

    // Wire Simulator Sliders
    const rainSlider = document.getElementById('simRainSlider');
    const durSlider = document.getElementById('simDurationSlider');
    const bargiSlider = document.getElementById('simBargiSlider');

    rainSlider.value = state.rainMm;
    durSlider.value = state.durationHrs;
    bargiSlider.value = state.bargiGates;

    rainSlider.addEventListener('input', (e) => { state.rainMm = Number(e.target.value); syncSimulationOutputs(); });
    durSlider.addEventListener('input', (e) => { state.durationHrs = Number(e.target.value); syncSimulationOutputs(); });
    bargiSlider.addEventListener('input', (e) => { state.bargiGates = Number(e.target.value); syncSimulationOutputs(); });

    document.querySelectorAll('.sim-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.rainMm = Number(btn.dataset.rain);
        state.durationHrs = Number(btn.dataset.dur);
        state.bargiGates = Number(btn.dataset.gates);
        rainSlider.value = state.rainMm;
        durSlider.value = state.durationHrs;
        bargiSlider.value = state.bargiGates;
        syncSimulationOutputs();
        MS.showToast(`Applied preset: ${btn.textContent}`);
      });
    });

    // Wire Safe Route controls (both Theatre mini HUD & Safe Routes view)
    function runSafeRoute(originId, destId, mode) {
      state.originId = originId;
      state.destId = destId;
      state.routeMode = mode;
      document.getElementById('theatreOriginSelect').value = originId;
      document.getElementById('theatreDestSelect').value = destId;
      document.getElementById('routeOrigin').value = originId;
      document.getElementById('routeDest').value = destId;
      document.getElementById('routeMode').value = mode;

      const res = mapCtrl.setRoute(originId, destId, mode);
      MS.Modules.renderSafeRouteDetails(res, originId, destId, mode);
      persistAppState(state);
    }

    document.getElementById('theatreCalcRouteBtn').addEventListener('click', () => {
      runSafeRoute(
        document.getElementById('theatreOriginSelect').value,
        document.getElementById('theatreDestSelect').value,
        state.routeMode
      );
      MS.showToast('Elevated dry route updated on Theatre Map.');
    });

    document.getElementById('safeRouteForm').addEventListener('submit', (e) => {
      e.preventDefault();
      runSafeRoute(
        document.getElementById('routeOrigin').value,
        document.getElementById('routeDest').value,
        document.getElementById('routeMode').value
      );
      MS.showToast('Peace-of-mind corridor calculated.');
    });

    document.getElementById('viewRouteOnMapBtn').addEventListener('click', () => {
      runSafeRoute(
        document.getElementById('routeOrigin').value,
        document.getElementById('routeDest').value,
        document.getElementById('routeMode').value
      );
      MS.switchView('theatre');
    });

    document.getElementById('hotspotSort').addEventListener('change', () => {
      syncSimulationOutputs();
    });

    // Initialize Garbage Geo, Emergency Directory, Feed, Chatbot
    MS.Modules.initGarbageGeoModule((prefillData) => letterCtrl.prefill(prefillData));
    MS.Modules.renderEmergencyDirectory();
    MS.Modules.initChatbot(() => state);
    renderFeed();
    syncSimulationOutputs();

    // Restore last active view
    MS.switchView(state.activeView);
  });
})(window.MonsoonShield);
