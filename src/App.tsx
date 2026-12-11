import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { Moon, Sun, Database, Box } from 'lucide-react';
import { db } from './firebase';
import { useFirebase } from './context/FirebaseContext';
import { handleFirestoreError, OperationType } from './utils/firestoreErrors';
import {
  BASELINE_HOTSPOTS,
  BASELINE_REPORTS,
  BASELINE_SAMPLES,
  BASELINE_STATIONS,
} from './data/narmadaBaseline';
import { GlassHero } from './components/GlassHero';
import { NarmadaMap } from './components/NarmadaMap';
import { WaterQualityCharts } from './components/WaterQualityCharts';
import { HotspotsView } from './components/HotspotsView';
import { ReportsView } from './components/ReportsView';
import { EcoAssistantView } from './components/EcoAssistantView';
import { PolicyPagesView } from './components/PolicyPagesView';
import {
  getPathForTab,
  getTitleForTab,
  isPolicyTab,
  resolveInitialRoute,
  type ActiveTab,
} from './utils/policyNavigation';
import type {
  HotspotStatus,
  MonitoringStation,
  PollutionHotspot,
  PollutionReport,
  StretchFilter,
  WaterQualitySample,
} from './types';

const THEME_KEY = 'narmada_theme_mode';

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'dashboard', label: 'River Health' },
  { id: 'hotspots', label: 'Hotspots' },
  { id: 'quality', label: 'Water Quality' },
  { id: 'report', label: 'Report Pollution' },
  { id: 'assistant', label: 'Eco Assistant' },
];

const STRETCH_OPTIONS: StretchFilter[] = [
  'All Stretches',
  'Upper Basin (Amarkantak–Mandla)',
  'Jabalpur Urban Stretch',
  'Middle Basin (Narmadapuram–Maheshwar)',
];

export function App() {
  const { user, profile, authReady, isAdmin, signingIn, authError, signInWithGoogle, logOut } =
    useFirebase();

  const [initialRoute] = useState(() =>
    typeof window !== 'undefined'
      ? resolveInitialRoute(window.location.pathname, window.location.search)
      : { showHero: true, activeTab: 'dashboard' as ActiveTab }
  );

  const [showHero, setShowHero] = useState(initialRoute.showHero);
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialRoute.activeTab);
  const [stretchFilter, setStretchFilter] = useState<StretchFilter>('All Stretches');
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  const [stations, setStations] = useState<MonitoringStation[]>(BASELINE_STATIONS);
  const [hotspots, setHotspots] = useState<PollutionHotspot[]>(BASELINE_HOTSPOTS);
  const [samples, setSamples] = useState<WaterQualitySample[]>(BASELINE_SAMPLES);
  const [reports, setReports] = useState<PollutionReport[]>(BASELINE_REPORTS);
  const [selectedStationId, setSelectedStationId] = useState<string | null>(
    BASELINE_STATIONS[3]?.id || null
  );

  const [isSeededInFirestore, setIsSeededInFirestore] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    document.title = showHero
      ? 'Narmada River Conservation & Environmental Intelligence'
      : getTitleForTab(activeTab);
  }, [showHero, activeTab]);

  useEffect(() => {
    function handlePopState() {
      const next = resolveInitialRoute(window.location.pathname, window.location.search);
      setShowHero(next.showHero);
      setActiveTab(next.activeTab);
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  function navigateToTab(tab: ActiveTab) {
    setActiveTab(tab);
    setShowHero(false);
    const targetPath = getPathForTab(tab);
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function returnToHero() {
    setShowHero(true);
    if (window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
  }

  // Bounded one-time reads on startup from Firestore
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    async function loadFirestoreData() {
      setLoadingData(true);
      try {
        const [stSnap, hsSnap, smpSnap, repSnap] = await Promise.all([
          getDocs(query(collection(db, 'monitoringStations'), limit(30))).catch((err) =>
            handleFirestoreError(err, OperationType.LIST, 'monitoringStations')
          ),
          getDocs(query(collection(db, 'hotspots'), limit(40))).catch((err) =>
            handleFirestoreError(err, OperationType.LIST, 'hotspots')
          ),
          getDocs(query(collection(db, 'waterQualitySamples'), limit(60))).catch((err) =>
            handleFirestoreError(err, OperationType.LIST, 'waterQualitySamples')
          ),
          getDocs(
            query(collection(db, 'pollutionReports'), orderBy('createdAt', 'desc'), limit(40))
          ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'pollutionReports')),
        ]);

        if (cancelled) return;

        if (!stSnap.empty) {
          setStations(stSnap.docs.map((d) => d.data() as MonitoringStation));
        }
        if (!hsSnap.empty) {
          setHotspots(hsSnap.docs.map((d) => d.data() as PollutionHotspot));
          setIsSeededInFirestore(true);
        }
        if (!smpSnap.empty) {
          const dbSamples = smpSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<WaterQualitySample, 'id'>),
          }));
          setSamples([...BASELINE_SAMPLES, ...dbSamples]);
        }
        if (!repSnap.empty) {
          const dbReports = repSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<PollutionReport, 'id'>),
          }));
          setReports([...dbReports, ...BASELINE_REPORTS]);
        }
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    }

    void loadFirestoreData();
    return () => {
      cancelled = true;
    };
  }, [authReady]);

  async function handleSeedFirestore() {
    if (!user || !isAdmin || seeding) return;
    setSeeding(true);
    setSyncMessage(null);
    try {
      const batch = writeBatch(db);
      for (const st of BASELINE_STATIONS) {
        batch.set(doc(db, 'monitoringStations', st.id), {
          ...st,
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
      }
      for (const hs of BASELINE_HOTSPOTS) {
        batch.set(doc(db, 'hotspots', hs.id), {
          ...hs,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      setIsSeededInFirestore(true);
      setSyncMessage('Stations and NGT hotspot records synced to Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'monitoringStations');
    } finally {
      setSeeding(false);
    }
  }

  const filteredStations = useMemo(() => {
    if (stretchFilter === 'All Stretches') return stations;
    return stations.filter((s) => s.stretch === stretchFilter);
  }, [stations, stretchFilter]);

  const filteredHotspots = useMemo(() => {
    if (stretchFilter === 'All Stretches') return hotspots;
    return hotspots.filter((h) => h.stretch === stretchFilter);
  }, [hotspots, stretchFilter]);

  const filteredReports = useMemo(() => {
    if (stretchFilter === 'All Stretches') return reports;
    return reports.filter((r) => r.stretch === stretchFilter);
  }, [reports, stretchFilter]);

  const selectedStation = useMemo(() => {
    return (
      filteredStations.find((s) => s.id === selectedStationId) ||
      filteredStations[0] ||
      stations[0]
    );
  }, [filteredStations, selectedStationId, stations]);

  const kpis = useMemo(() => {
    const list = filteredStations.length ? filteredStations : stations;
    const avgHealth = Math.round(
      list.reduce((sum, s) => sum + s.healthScore, 0) / Math.max(1, list.length)
    );
    const avgDo = (
      list.reduce((sum, s) => sum + s.dissolvedOxygenMgL, 0) / Math.max(1, list.length)
    ).toFixed(1);
    const avgSewerGap = Math.round(
      list.reduce((sum, s) => sum + s.sewerGapPct, 0) / Math.max(1, list.length)
    );
    const criticalHotspots = filteredHotspots.filter((h) => h.ngtPriority === 'Critical').length;
    const openGapCount = filteredHotspots.filter((h) => h.status === 'Open Gap').length;
    const totalUntreatedMld = Number(
      filteredHotspots
        .reduce((sum, h) => sum + h.estimatedFlowMld * ((100 - h.stpDivertedPct) / 100), 0)
        .toFixed(1)
    );

    return {
      avgHealth,
      avgDo,
      avgSewerGap,
      criticalHotspots,
      openGapCount,
      totalUntreatedMld,
      activeReports: filteredReports.filter((r) => r.status !== 'Resolved').length,
    };
  }, [filteredStations, stations, filteredHotspots, filteredReports]);

  function handleHotspotUpdated(hotspotId: string, nextStatus: HotspotStatus) {
    setHotspots((prev) =>
      prev.map((h) => (h.id === hotspotId ? { ...h, status: nextStatus } : h))
    );
  }

  if (showHero) {
    return (
      <GlassHero
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onEnterPlatform={(tab) => {
          navigateToTab(tab || 'dashboard');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B1117] text-slate-900 dark:text-slate-100 transition-colors">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0B1117]/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              returnToHero();
            }}
            title="Return to 3D Glass Hero"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
          >
            Narmada Watch
          </a>

          {/* Zone 2: 5 Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Primary modules">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToTab(item.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'border-teal-700 dark:border-teal-400 text-slate-900 dark:text-slate-100'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={logOut}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title={`Signed in as ${profile?.displayName || user.displayName || user.email}`}
              >
                {(profile?.displayName || user.displayName || 'Account').split(' ')[0]} · Sign Out
              </button>
            ) : (
              <button
                type="button"
                disabled={signingIn}
                onClick={signInWithGoogle}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {signingIn ? 'Signing In...' : 'Sign In'}
              </button>
            )}
          </div>
        </div>

        {/* Mobile Tab Navigation */}
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 overflow-x-auto">
          <div className="flex items-center gap-4 px-4 py-2">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToTab(item.id)}
                  className={`text-xs font-medium whitespace-nowrap shrink-0 pb-1 border-b-2 cursor-pointer ${
                    active
                      ? 'border-teal-700 dark:border-teal-400 text-slate-900 dark:text-slate-100'
                      : 'border-transparent text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Workspace Toolbar (Filters + Theme Toggle + Firestore Sync) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            {!isPolicyTab(activeTab) ? (
              <>
                <label htmlFor="stretchFilter" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Basin Stretch
                </label>
                <select
                  id="stretchFilter"
                  value={stretchFilter}
                  onChange={(e) => setStretchFilter(e.target.value as StretchFilter)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-slate-900 dark:text-slate-100"
                >
                  {STRETCH_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Governance, Transparency &amp; Compliance
              </span>
            )}
            {syncMessage && (
              <span className="text-xs text-teal-700 dark:text-teal-400 font-medium">
                {syncMessage}
              </span>
            )}
            {authError && (
              <span className="text-xs text-red-600 dark:text-red-400 font-medium">
                {authError}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={returnToHero}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D Intro</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedFirestore}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5" />
                <span>{seeding ? 'Syncing...' : isSeededInFirestore ? 'Re-sync Baseline to Firestore' : 'Seed Baseline to Firestore'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
          </div>
        </div>

        {/* Active View */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            {/* Hero Context Strip */}
            <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="max-w-3xl space-y-2">
                <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                  NGT Joint Committee Compliance · Sewer Connection &amp; Drain Diversion Monitoring
                </p>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
                  Narmada River Conservation &amp; Environmental Intelligence
                </h1>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  Addressing un-diverted drains and sewer connection gaps raised before the National Green Tribunal—combining hydrological monitoring, hotspot detection, citizen pollution reporting, and an AI conservation advisor.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('report')}
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Report Pollution Incident
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('hotspots')}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Inspect Drain Gaps
                </button>
              </div>
            </section>

            {/* 4-Column KPI Strip */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Virtual River Health Indicators">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-5">
                <div className="text-xs text-slate-500 dark:text-slate-400">Virtual River Health Index</div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {loadingData ? '—' : kpis.avgHealth}
                  </span>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">/ 100</span>
                </div>
                <div className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                  {kpis.avgHealth >= 75 ? 'Healthy · Within CPCB norms' : kpis.avgHealth >= 55 ? 'Moderate · Drain stress observed' : 'Critical · Immediate diversion required'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-5">
                <div className="text-xs text-slate-500 dark:text-slate-400">Avg. Dissolved Oxygen (DO)</div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-bold font-mono tabular-nums text-teal-700 dark:text-teal-400">
                    {loadingData ? '—' : kpis.avgDo}
                  </span>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">mg/L</span>
                </div>
                <div className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                  CPCB Class-B bathing target &ge; 5.0 mg/L
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-5">
                <div className="text-xs text-slate-500 dark:text-slate-400">NGT Untreated Drain Gap</div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-bold font-mono tabular-nums text-red-600 dark:text-red-400">
                    {loadingData ? '—' : `${kpis.avgSewerGap}%`}
                  </span>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    ({kpis.totalUntreatedMld} MLD)
                  </span>
                </div>
                <div className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                  {kpis.openGapCount} open un-diverted hotspots
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-5">
                <div className="text-xs text-slate-500 dark:text-slate-400">Active Citizen Reports</div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {loadingData ? '—' : kpis.activeReports}
                  </span>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">incidents</span>
                </div>
                <div className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                  Persisted in Cloud Firestore
                </div>
              </div>
            </section>

            {/* Basin Map + Selected Station Telemetry */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-5">
                <div className="mb-3">
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Narmada Basin Spatial Monitoring &amp; Drain Outfalls
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Click any monitoring station or NGT hotspot marker to inspect live water quality and sewer diversion metrics.
                  </p>
                </div>
                <NarmadaMap
                  stations={filteredStations}
                  hotspots={filteredHotspots}
                  reports={filteredReports}
                  selectedStationId={selectedStation?.id}
                  onSelectStation={(st) => setSelectedStationId(st.id)}
                />
              </div>

              <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-5 flex flex-col justify-between gap-4">
                {selectedStation ? (
                  <>
                    <div className="space-y-3">
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {selectedStation.stretch} · Sampled {selectedStation.sampledAt}
                        </div>
                        <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                          {selectedStation.name}
                        </h3>
                        <div className="mt-1 text-xs font-medium">
                          Station Status:{' '}
                          <span
                            className={
                              selectedStation.status === 'Critical'
                                ? 'text-red-600 dark:text-red-400'
                                : selectedStation.status === 'Moderate'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-green-600 dark:text-green-400'
                            }
                          >
                            {selectedStation.status} ({selectedStation.healthScore}/100)
                          </span>
                        </div>
                      </div>

                      <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                        <div className="py-2 flex justify-between">
                          <dt className="text-slate-500 dark:text-slate-400">pH</dt>
                          <dd className="font-mono tabular-nums font-medium">{selectedStation.ph}</dd>
                        </div>
                        <div className="py-2 flex justify-between">
                          <dt className="text-slate-500 dark:text-slate-400">Dissolved Oxygen</dt>
                          <dd className="font-mono tabular-nums font-medium">{selectedStation.dissolvedOxygenMgL} mg/L</dd>
                        </div>
                        <div className="py-2 flex justify-between">
                          <dt className="text-slate-500 dark:text-slate-400">BOD (3-day, 27°C)</dt>
                          <dd className="font-mono tabular-nums font-medium">{selectedStation.bodMgL} mg/L</dd>
                        </div>
                        <div className="py-2 flex justify-between">
                          <dt className="text-slate-500 dark:text-slate-400">Fecal Coliform</dt>
                          <dd className="font-mono tabular-nums font-medium">{selectedStation.fecalColiformMpn} MPN/100mL</dd>
                        </div>
                        <div className="py-2 flex justify-between">
                          <dt className="text-slate-500 dark:text-slate-400">Turbidity / TDS</dt>
                          <dd className="font-mono tabular-nums font-medium">
                            {selectedStation.turbidityNtu} NTU / {selectedStation.tdsMgL} mg/L
                          </dd>
                        </div>
                        <div className="py-2 flex justify-between">
                          <dt className="text-slate-500 dark:text-slate-400">Sewer Connection Gap</dt>
                          <dd className="font-mono tabular-nums font-semibold text-red-600 dark:text-red-400">
                            {selectedStation.sewerGapPct}% ({selectedStation.unconnectedDrains} drains)
                          </dd>
                        </div>
                        <div className="py-2 flex justify-between">
                          <dt className="text-slate-500 dark:text-slate-400">Diversion Status</dt>
                          <dd className="font-medium">{selectedStation.diversionStatus}</dd>
                        </div>
                      </dl>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('quality')}
                        className="flex-1 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        View Charts
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('assistant')}
                        className="flex-1 px-3 py-2 text-xs font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors cursor-pointer"
                      >
                        Ask Eco Assistant
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            </section>

            {/* Station Telemetry Table */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Monitoring Stations &amp; Sewer Diversion Matrix
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Click any row to highlight the station on the Narmada Basin map above.
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-4 font-medium">Station</th>
                      <th className="py-3 px-4 font-medium text-right">DO (mg/L)</th>
                      <th className="py-3 px-4 font-medium text-right">BOD (mg/L)</th>
                      <th className="py-3 px-4 font-medium text-right">Fecal Coliform</th>
                      <th className="py-3 px-4 font-medium text-right">Sewer Gap</th>
                      <th className="py-3 px-4 font-medium">Diversion Status</th>
                      <th className="py-3 px-4 font-medium text-right">Health Index</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {filteredStations.map((st) => {
                      const active = st.id === selectedStation?.id;
                      return (
                        <tr
                          key={st.id}
                          onClick={() => setSelectedStationId(st.id)}
                          className={`cursor-pointer transition-colors ${
                            active
                              ? 'bg-teal-50/70 dark:bg-teal-950/30'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-900 dark:text-slate-100">{st.name}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">{st.stretch}</div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">{st.dissolvedOxygenMgL.toFixed(1)}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">{st.bodMgL.toFixed(1)}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">{st.fecalColiformMpn}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">{st.sewerGapPct}%</td>
                          <td className="py-3 px-4 text-xs font-medium">{st.diversionStatus}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                            <span
                              className={
                                st.status === 'Critical'
                                  ? 'text-red-600 dark:text-red-400'
                                  : st.status === 'Moderate'
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-green-600 dark:text-green-400'
                              }
                            >
                              {st.healthScore}/100 ({st.status})
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'hotspots' && (
          <HotspotsView
            hotspots={filteredHotspots}
            isSeededInFirestore={isSeededInFirestore}
            onHotspotUpdated={handleHotspotUpdated}
          />
        )}

        {activeTab === 'quality' && (
          <WaterQualityCharts
            stations={filteredStations.length ? filteredStations : stations}
            samples={samples}
            isDark={isDark}
            onSampleAdded={(newSample) => setSamples((prev) => [...prev, newSample])}
          />
        )}

        {activeTab === 'report' && (
          <ReportsView
            stations={stations}
            hotspots={hotspots}
            reports={filteredReports}
            onReportCreated={(rep) => setReports((prev) => [rep, ...prev])}
            onReportUpdated={(id, patch) =>
              setReports((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
            }
            onReportDeleted={(id) => setReports((prev) => prev.filter((r) => r.id !== id))}
          />
        )}

        {activeTab === 'assistant' && (
          <EcoAssistantView
            contextSummary={{
              avgHealthScore: kpis.avgHealth,
              criticalHotspots: kpis.criticalHotspots,
              openGapCount: kpis.openGapCount,
              totalUntreatedMld: kpis.totalUntreatedMld,
              activeReports: kpis.activeReports,
              selectedStretch: stretchFilter,
            }}
          />
        )}
        {isPolicyTab(activeTab) && (
          <PolicyPagesView
            activePolicy={activeTab}
            onSelectPolicy={(tab) => navigateToTab(tab)}
            onBackToDashboard={() => navigateToTab('dashboard')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-5 px-4 sm:px-6 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>Project Narmada River Conservation &amp; Environmental Intelligence</span>
          <nav className="flex flex-wrap items-center gap-4" aria-label="Footer Policy Links">
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                navigateToTab('about');
              }}
              className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors whitespace-nowrap"
            >
              About Us
            </a>
            <a
              href="/privacy-policy"
              onClick={(e) => {
                e.preventDefault();
                navigateToTab('privacy');
              }}
              className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors whitespace-nowrap"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                navigateToTab('terms');
              }}
              className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors whitespace-nowrap"
            >
              Terms &amp; Conditions
            </a>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                navigateToTab('contact');
              }}
              className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors whitespace-nowrap"
            >
              Contact Us
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export default App;
