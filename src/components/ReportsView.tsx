import { useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import { useFirebase } from '../context/FirebaseContext';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrors';
import { NarmadaMap } from './NarmadaMap';
import type {
  HotspotPriority,
  MonitoringStation,
  PollutionHotspot,
  PollutionReport,
  ReportCategory,
  ReportStatus,
} from '../types';

interface ReportsViewProps {
  stations: MonitoringStation[];
  hotspots: PollutionHotspot[];
  reports: PollutionReport[];
  onReportCreated: (report: PollutionReport) => void;
  onReportUpdated: (reportId: string, patch: Partial<PollutionReport>) => void;
  onReportDeleted: (reportId: string) => void;
}

const CATEGORIES: ReportCategory[] = [
  'Untreated Sewage Discharge',
  'Industrial Chemical / Foam',
  'Solid Waste / Plastic Dumping',
  'Broken Sewer Line',
  'Algal Bloom / Fish Mortality',
];

const STRETCHES = [
  'Jabalpur Urban Stretch',
  'Upper Basin (Amarkantak–Mandla)',
  'Middle Basin (Narmadapuram–Maheshwar)',
];

export function ReportsView({
  stations,
  hotspots,
  reports,
  onReportCreated,
  onReportUpdated,
  onReportDeleted,
}: ReportsViewProps) {
  const { user, profile, isAdmin, signInWithGoogle } = useFirebase();

  const [locationName, setLocationName] = useState('');
  const [stretch, setStretch] = useState(STRETCHES[0]);
  const [category, setCategory] = useState<ReportCategory>('Untreated Sewage Discharge');
  const [severity, setSeverity] = useState<HotspotPriority>('High');
  const [ngtDrainGap, setNgtDrainGap] = useState(true);
  const [description, setDescription] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({ lat: 23.108, lng: 79.921 });
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<'All' | ReportStatus>('All');
  const [votedIds, setVotedIds] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const visibleReports = reports.filter(
    (rep) => statusFilter === 'All' || rep.status === statusFilter
  );

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setFormMsg(null);

    const loc = locationName.trim();
    const desc = description.trim();
    if (loc.length < 2) {
      setFormMsg('Please enter a specific ghat, culvert, or drain location.');
      return;
    }
    if (desc.length < 10) {
      setFormMsg('Please provide at least 10 characters describing the discharge or pollution.');
      return;
    }

    setSubmitting(true);
    const path = 'pollutionReports';
    try {
      const reporterName = (profile?.displayName || user.displayName || 'Citizen Reporter').slice(0, 100);
      const payload = {
        reporterUid: user.uid,
        reporterName,
        locationName: loc.slice(0, 140),
        stretch: stretch.slice(0, 120),
        lat: Math.min(25, Math.max(20, coords.lat)),
        lng: Math.min(84, Math.max(72, coords.lng)),
        category,
        severity,
        ngtDrainGap,
        description: desc.slice(0, 800),
        status: 'Submitted' as const,
        upvotes: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const ref = await addDoc(collection(db, path), payload);
      onReportCreated({
        id: ref.id,
        ...payload,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      setLocationName('');
      setDescription('');
      setFormMsg('Pollution report submitted to Firestore and pinned on the Narmada map.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyUpvote(report: PollutionReport) {
    if (!user || report.isBaseline || report.status === 'Resolved') return;
    setBusyId(report.id);
    const votePath = `pollutionReports/${report.id}/votes/${user.uid}`;
    try {
      const voteRef = doc(db, 'pollutionReports', report.id, 'votes', user.uid);
      const existingVote = await getDoc(voteRef);
      if (existingVote.exists()) {
        setVotedIds((prev) => ({ ...prev, [report.id]: true }));
        return;
      }

      const batch = writeBatch(db);
      batch.set(voteRef, {
        voterUid: user.uid,
        reportId: report.id,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'pollutionReports', report.id), {
        upvotes: report.upvotes + 1,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      setVotedIds((prev) => ({ ...prev, [report.id]: true }));
      onReportUpdated(report.id, { upvotes: report.upvotes + 1 });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, votePath);
    } finally {
      setBusyId(null);
    }
  }

  async function handleAdminStatus(report: PollutionReport, nextStatus: ReportStatus) {
    if (!isAdmin || report.isBaseline) return;
    setBusyId(report.id);
    const path = `pollutionReports/${report.id}`;
    try {
      await updateDoc(doc(db, 'pollutionReports', report.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      onReportUpdated(report.id, { status: nextStatus });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteReport(report: PollutionReport) {
    if (!user || report.isBaseline) return;
    setBusyId(report.id);
    const path = `pollutionReports/${report.id}`;
    try {
      await deleteDoc(doc(db, 'pollutionReports', report.id));
      onReportDeleted(report.id);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Citizen River Pollution Reporting
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
          Flag untreated sewage outflows, broken sewer lines, industrial foam, or plastic dumping along the Narmada. All submissions persist in Firestore and help audit NGT drain-diversion compliance.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Submission Form + Map Picker */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Submit New Incident
            </h3>
            {!user && (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                Sign In to Submit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmitReport} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Location / Ghat / Drain Name
              </label>
              <input
                type="text"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                required
                maxLength={140}
                placeholder="e.g., Khandari Culvert near Gwarighat"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  River Stretch
                </label>
                <select
                  value={stretch}
                  onChange={(e) => setStretch(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                >
                  {STRETCHES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Severity
                </label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as HotspotPriority)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Moderate">Moderate</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Pollution Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ReportCategory)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={ngtDrainGap}
                onChange={(e) => setNgtDrainGap(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-600 text-teal-700"
              />
              <span>Suspected un-diverted drain or sewer connection gap (NGT priority)</span>
            </label>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Observation Details
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                minLength={10}
                maxLength={800}
                placeholder="Describe water color, odor, approximate drain discharge rate, or visible waste..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Coordinates: {coords.lat.toFixed(4)}°N, {coords.lng.toFixed(4)}°E (click map on right to adjust)
            </div>

            {formMsg && (
              <div className="text-xs text-teal-700 dark:text-teal-400 font-medium">{formMsg}</div>
            )}

            <button
              type="submit"
              disabled={!user || submitting}
              className="w-full px-4 py-2.5 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {submitting ? 'Submitting to Firestore...' : 'Submit Pollution Report'}
            </button>
          </form>
        </div>

        {/* Coordinate Picker Map + Community Feed */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
              Click anywhere on the Narmada Basin map to set exact report coordinates.
            </div>
            <NarmadaMap
              stations={stations}
              hotspots={hotspots}
              reports={reports}
              pickMode
              pickedCoords={coords}
              onPickCoords={(lat, lng) => setCoords({ lat, lng })}
              heightClass="h-[280px]"
            />
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Community Incident Log ({visibleReports.length})
              </h3>
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/70">
                {(['All', 'Submitted', 'Verified', 'Remediation Ordered', 'Resolved'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      statusFilter === st
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {visibleReports.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No pollution reports found for this status filter.
              </div>
            ) : (
              <div className="space-y-3">
                {visibleReports.map((rep) => {
                  const isOwner = Boolean(user && rep.reporterUid === user.uid);
                  const canDelete = !rep.isBaseline && (isAdmin || (isOwner && rep.status === 'Submitted'));
                  const hasVoted = Boolean(votedIds[rep.id]);

                  return (
                    <article
                      key={rep.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            <span>{rep.category}</span>
                            <span aria-hidden="true"> · </span>
                            <span
                              className={
                                rep.severity === 'Critical'
                                  ? 'font-semibold text-red-600 dark:text-red-400'
                                  : rep.severity === 'High'
                                    ? 'font-semibold text-amber-600 dark:text-amber-400'
                                    : 'font-semibold text-teal-700 dark:text-teal-400'
                              }
                            >
                              {rep.severity}
                            </span>
                            {rep.ngtDrainGap && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span>NGT Drain Gap</span>
                              </>
                            )}
                          </div>
                          <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                            {rep.locationName}
                          </h4>
                        </div>

                        <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          Status: <span className="font-semibold">{rep.status}</span>
                        </div>
                      </div>

                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {rep.description}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          <span>By {rep.reporterName}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{rep.lat.toFixed(3)}°N, {rep.lng.toFixed(3)}°E</span>
                          {rep.isBaseline && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>Sample Record</span>
                            </>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {!rep.isBaseline && user && rep.status !== 'Resolved' && (
                            <button
                              type="button"
                              disabled={busyId === rep.id || hasVoted}
                              onClick={() => handleVerifyUpvote(rep)}
                              className="px-3 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              {hasVoted ? `Verified (${rep.upvotes})` : `Verify Incident (${rep.upvotes})`}
                            </button>
                          )}

                          {rep.isBaseline && (
                            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                              Verifications: {rep.upvotes}
                            </span>
                          )}

                          {isAdmin && !rep.isBaseline && (
                            <select
                              value={rep.status}
                              disabled={busyId === rep.id}
                              onChange={(e) => handleAdminStatus(rep, e.target.value as ReportStatus)}
                              aria-label="Update report triage status"
                              className="px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                            >
                              <option value="Submitted">Submitted</option>
                              <option value="Verified">Verified</option>
                              <option value="Remediation Ordered">Remediation Ordered</option>
                              <option value="Resolved">Resolved</option>
                            </select>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              disabled={busyId === rep.id}
                              onClick={() => handleDeleteReport(rep)}
                              className="px-2.5 py-1 text-xs font-medium rounded-md border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
