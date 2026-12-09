import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Legend,
} from 'recharts';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useFirebase } from '../context/FirebaseContext';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrors';
import { CPCB_STANDARDS } from '../data/narmadaBaseline';
import type { MonitoringStation, WaterQualitySample } from '../types';

interface WaterQualityChartsProps {
  stations: MonitoringStation[];
  samples: WaterQualitySample[];
  isDark: boolean;
  onSampleAdded: (sample: WaterQualitySample) => void;
}

export function WaterQualityCharts({
  stations,
  samples,
  isDark,
  onSampleAdded,
}: WaterQualityChartsProps) {
  const { user, signInWithGoogle } = useFirebase();
  const [selectedStationId, setSelectedStationId] = useState<string>(
    stations[3]?.id || stations[0]?.id || 'st-gwarighat'
  );
  const [seasonFilter, setSeasonFilter] = useState<'All' | 'Pre-Monsoon' | 'Monsoon' | 'Post-Monsoon'>('All');

  // Field sample logging form state
  const [formStationId, setFormStationId] = useState<string>(stations[0]?.id || 'st-gwarighat');
  const [monthLabel, setMonthLabel] = useState('Dec');
  const [season, setSeason] = useState<'Pre-Monsoon' | 'Monsoon' | 'Post-Monsoon'>('Post-Monsoon');
  const [ph, setPh] = useState('7.6');
  const [doVal, setDoVal] = useState('6.2');
  const [bodVal, setBodVal] = useState('3.2');
  const [fecalVal, setFecalVal] = useState('640');
  const [turbidityVal, setTurbidityVal] = useState('14.0');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const axisColor = isDark ? '#94a3b8' : '#475569';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    borderColor: isDark ? '#334155' : '#cbd5e1',
    color: isDark ? '#f1f5f9' : '#0f172a',
    fontSize: '12px',
    borderRadius: '8px',
  };

  const stationComparisonData = useMemo(
    () =>
      stations.map((s) => ({
        name: s.name.replace(' Intake & Terrace', '').replace(' Sanctuary Stretch', '').replace(' Origin Kund', ''),
        doMgL: s.dissolvedOxygenMgL,
        bodMgL: s.bodMgL,
        sewerGapPct: s.sewerGapPct,
        divertedPct: Math.max(0, 100 - s.sewerGapPct),
      })),
    [stations]
  );

  const trendData = useMemo(() => {
    return samples
      .filter((smp) => smp.stationId === selectedStationId)
      .filter((smp) => seasonFilter === 'All' || smp.season === seasonFilter)
      .map((smp) => ({
        month: `${smp.monthLabel} (${smp.season.replace('-Monsoon', '')})`,
        doMgL: smp.dissolvedOxygenMgL,
        bodMgL: smp.bodMgL,
        fecalColiform: smp.fecalColiformMpn,
        turbidity: smp.turbidityNtu,
      }));
  }, [samples, selectedStationId, seasonFilter]);

  async function handleLogSample(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setFeedback(null);

    const targetStation = stations.find((s) => s.id === formStationId);
    if (!targetStation) {
      setFeedback('Please choose a valid monitoring station.');
      return;
    }

    const parsedPh = Number(ph);
    const parsedDo = Number(doVal);
    const parsedBod = Number(bodVal);
    const parsedFecal = Number(fecalVal);
    const parsedTurb = Number(turbidityVal);

    if (
      Number.isNaN(parsedPh) ||
      Number.isNaN(parsedDo) ||
      Number.isNaN(parsedBod) ||
      Number.isNaN(parsedFecal) ||
      Number.isNaN(parsedTurb)
    ) {
      setFeedback('All water quality measurements must be valid numbers.');
      return;
    }

    setSubmitting(true);
    const path = 'waterQualitySamples';
    try {
      const payload = {
        stationId: targetStation.id,
        stationName: targetStation.name.slice(0, 120),
        monthLabel: monthLabel.trim().slice(0, 32) || 'Dec',
        season,
        ph: Math.min(14, Math.max(0, parsedPh)),
        dissolvedOxygenMgL: Math.min(25, Math.max(0, parsedDo)),
        bodMgL: Math.min(500, Math.max(0, parsedBod)),
        fecalColiformMpn: Math.max(0, parsedFecal),
        turbidityNtu: Math.max(0, parsedTurb),
        recordedByUid: user.uid,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, path), payload);
      onSampleAdded({
        id: docRef.id,
        stationId: payload.stationId,
        stationName: payload.stationName,
        monthLabel: payload.monthLabel,
        season: payload.season,
        ph: payload.ph,
        dissolvedOxygenMgL: payload.dissolvedOxygenMgL,
        bodMgL: payload.bodMgL,
        fecalColiformMpn: payload.fecalColiformMpn,
        turbidityNtu: payload.turbidityNtu,
        recordedByUid: payload.recordedByUid,
      });
      setSelectedStationId(targetStation.id);
      setFeedback('Field water quality reading saved to Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Water Quality Visualization &amp; CPCB Compliance
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Comparing Dissolved Oxygen (DO), Biochemical Oxygen Demand (BOD), Fecal Coliform, and STP drain-diversion coverage against CPCB Class-B bathing standards (DO &ge; 5.0 mg/L, BOD &le; 3.0 mg/L).
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
          CPCB Limits · DO &ge; {CPCB_STANDARDS.doMinMgL} mg/L · BOD &le; {CPCB_STANDARDS.bodMaxMgL} mg/L · FC &le; {CPCB_STANDARDS.fecalMaxMpn} MPN
        </div>
      </div>

      {/* Row 1: Longitudinal Station Profile + Sewer Diversion Gap */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Longitudinal DO vs. BOD Profile (Upstream to Downstream)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Low DO and elevated BOD downstream of urban drains signal untreated organic sewage load.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height={288} minWidth={0}>
              <BarChart data={stationComparisonData} margin={{ top: 10, right: 16, left: -12, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} angle={-18} textAnchor="end" height={54} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <ReferenceLine y={CPCB_STANDARDS.doMinMgL} stroke="#0d9488" strokeDasharray="4 4" />
                <ReferenceLine y={CPCB_STANDARDS.bodMaxMgL} stroke="#dc2626" strokeDasharray="4 4" />
                <Bar dataKey="doMgL" name="Dissolved O₂ (mg/L)" fill="#0d9488" radius={[4, 4, 0, 0]} />
                <Bar dataKey="bodMgL" name="BOD (mg/L)" fill="#d97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              NGT Drain Diversion Coverage vs. Untreated Sewer Gap (%)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Share of ward drains intercepted to STPs compared against un-diverted discharge gaps.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height={288} minWidth={0}>
              <BarChart data={stationComparisonData} margin={{ top: 10, right: 16, left: -12, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} angle={-18} textAnchor="end" height={54} />
                <YAxis domain={[0, 100]} tick={{ fill: axisColor, fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="divertedPct" name="Intercepted to STP (%)" stackId="a" fill="#16a34a" />
                <Bar dataKey="sewerGapPct" name="Untreated Sewer Gap (%)" stackId="a" fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Station Time-Series Trend */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Seasonal Sample Trajectory (Fecal Coliform &amp; Turbidity)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select a monitoring station and season to inspect sample datasets stored in Firestore.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedStationId}
              onChange={(e) => setSelectedStationId(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              aria-label="Filter trend by station"
            >
              {stations.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/70">
              {(['All', 'Pre-Monsoon', 'Monsoon', 'Post-Monsoon'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSeasonFilter(s)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    seasonFilter === s
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {trendData.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
            No time-series readings logged yet for this station and season filter. Log a field reading below to populate this trajectory.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height={288} minWidth={0}>
              <LineChart data={trendData} margin={{ top: 10, right: 20, left: -8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 11 }} />
                <YAxis yAxisId="left" tick={{ fill: axisColor, fontSize: 11 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill: axisColor, fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <ReferenceLine yAxisId="left" y={CPCB_STANDARDS.fecalMaxMpn} stroke="#dc2626" strokeDasharray="4 4" />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="fecalColiform"
                  name="Fecal Coliform (MPN/100mL)"
                  stroke="#dc2626"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="turbidity"
                  name="Turbidity (NTU)"
                  stroke="#0d9488"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Row 3: Log Field Sample to Firestore */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Log Field Water-Quality Sample (Firestore)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Submit verified field test-kit readings linked directly to an active Narmada monitoring station.
            </p>
          </div>
          {!user && (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              Sign in with Google to Log Sample
            </button>
          )}
        </div>

        <form onSubmit={handleLogSample} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Station
            </label>
            <select
              value={formStationId}
              onChange={(e) => setFormStationId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              {stations.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Month &amp; Season
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={monthLabel}
                onChange={(e) => setMonthLabel(e.target.value)}
                maxLength={24}
                required
                placeholder="Dec"
                className="w-20 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <select
                value={season}
                onChange={(e) => setSeason(e.target.value as typeof season)}
                className="flex-1 px-2.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                <option value="Pre-Monsoon">Pre-Monsoon</option>
                <option value="Monsoon">Monsoon</option>
                <option value="Post-Monsoon">Post-Monsoon</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              pH &amp; Dissolved O₂ (mg/L)
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.1"
                min="0"
                max="14"
                value={ph}
                onChange={(e) => setPh(e.target.value)}
                required
                aria-label="pH"
                className="w-1/2 px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <input
                type="number"
                step="0.1"
                min="0"
                max="25"
                value={doVal}
                onChange={(e) => setDoVal(e.target.value)}
                required
                aria-label="Dissolved Oxygen mg/L"
                className="w-1/2 px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              BOD (mg/L) &amp; Fecal Coliform
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.1"
                min="0"
                max="500"
                value={bodVal}
                onChange={(e) => setBodVal(e.target.value)}
                required
                aria-label="BOD mg/L"
                className="w-1/2 px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <input
                type="number"
                step="10"
                min="0"
                value={fecalVal}
                onChange={(e) => setFecalVal(e.target.value)}
                required
                aria-label="Fecal Coliform MPN"
                className="w-1/2 px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Turbidity (NTU)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={turbidityVal}
              onChange={(e) => setTurbidityVal(e.target.value)}
              required
              className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex items-end justify-between gap-4">
            <div className="text-xs text-teal-700 dark:text-teal-400">
              {feedback || 'Readings validate against existing stations before saving to Firestore.'}
            </div>
            <button
              type="submit"
              disabled={!user || submitting}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              {submitting ? 'Saving Sample...' : 'Save Reading'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
