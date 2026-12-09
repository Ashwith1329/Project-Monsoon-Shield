import { useMemo, useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useFirebase } from '../context/FirebaseContext';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrors';
import type { HotspotPriority, HotspotStatus, PollutionHotspot } from '../types';

interface HotspotsViewProps {
  hotspots: PollutionHotspot[];
  isSeededInFirestore: boolean;
  onHotspotUpdated: (hotspotId: string, nextStatus: HotspotStatus) => void;
}

export function HotspotsView({
  hotspots,
  isSeededInFirestore,
  onHotspotUpdated,
}: HotspotsViewProps) {
  const { isAdmin } = useFirebase();
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'All' | HotspotPriority>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | HotspotStatus>('All');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hotspots.filter((hs) => {
      if (priorityFilter !== 'All' && hs.ngtPriority !== priorityFilter) return false;
      if (statusFilter !== 'All' && hs.status !== statusFilter) return false;
      if (!q) return true;
      return (
        hs.name.toLowerCase().includes(q) ||
        hs.location.toLowerCase().includes(q) ||
        hs.stretch.toLowerCase().includes(q) ||
        hs.drainType.toLowerCase().includes(q)
      );
    });
  }, [hotspots, search, priorityFilter, statusFilter]);

  const totalUntreatedMld = useMemo(() => {
    return hotspots
      .reduce((sum, hs) => sum + hs.estimatedFlowMld * ((100 - hs.stpDivertedPct) / 100), 0)
      .toFixed(1);
  }, [hotspots]);

  async function handleStatusChange(hotspot: PollutionHotspot, nextStatus: HotspotStatus) {
    if (!isAdmin || !isSeededInFirestore) return;
    setUpdatingId(hotspot.id);
    const path = `hotspots/${hotspot.id}`;
    try {
      await updateDoc(doc(db, 'hotspots', hotspot.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      onHotspotUpdated(hotspot.id, nextStatus);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Pollution Hotspot Identification &amp; NGT Drain Diversion Audit
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
            Tracking un-diverted nullahs, household sewer-connection gaps, and untreated discharge points highlighted in the National Green Tribunal joint committee review.
          </p>
        </div>

        <div className="text-sm font-mono tabular-nums text-slate-700 dark:text-slate-300">
          Est. Untreated Discharge: <span className="font-semibold text-red-600 dark:text-red-400">{totalUntreatedMld} MLD</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by nullah name, ghat, stretch, or discharge type..."
          className="w-full md:w-80 px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] text-slate-900 dark:text-slate-100"
        />

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/70">
            {(['All', 'Critical', 'High', 'Moderate'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriorityFilter(p)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  priorityFilter === p
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {p === 'All' ? 'All Priorities' : p}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] text-slate-900 dark:text-slate-100"
            aria-label="Filter by diversion status"
          >
            <option value="All">All Diversion Statuses</option>
            <option value="Open Gap">Open Gap</option>
            <option value="Diversion In Progress">Diversion In Progress</option>
            <option value="Mitigated">Mitigated</option>
          </select>
        </div>
      </div>

      {/* Hotspot Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No hotspots match your current search or priority filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((hs) => {
            const untreatedPct = Math.max(0, 100 - hs.stpDivertedPct);
            const priorityClass =
              hs.ngtPriority === 'Critical'
                ? 'text-red-700 dark:text-red-400'
                : hs.ngtPriority === 'High'
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-teal-700 dark:text-teal-400';

            return (
              <article
                key={hs.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        <span>{hs.stretch}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{hs.drainType}</span>
                        <span aria-hidden="true"> · </span>
                        <span className={`font-semibold ${priorityClass}`}>{hs.ngtPriority} Priority</span>
                      </div>
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1">
                        {hs.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{hs.location}</p>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                        {hs.status}
                      </div>
                      <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                        {hs.estimatedFlowMld} MLD
                      </div>
                    </div>
                  </div>

                  {/* STP Diversion Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-slate-600 dark:text-slate-300">
                        STP Diverted: {hs.stpDivertedPct}%
                      </span>
                      <span className="text-red-600 dark:text-red-400">
                        Untreated Gap: {untreatedPct}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-red-100 dark:bg-red-950/50 overflow-hidden">
                      <div
                        className="h-full bg-teal-600 dark:bg-teal-500 transition-all"
                        style={{ width: `${hs.stpDivertedPct}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {hs.description}
                  </p>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Recommended Mitigation: </span>
                    {hs.recommendedAction}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {hs.lat.toFixed(3)}°N, {hs.lng.toFixed(3)}°E · Verified {hs.verifiedCount}x
                  </span>

                  {isAdmin && isSeededInFirestore && (
                    <div className="flex items-center gap-2">
                      {(['Open Gap', 'Diversion In Progress', 'Mitigated'] as const).map((nextStatus) => (
                        <button
                          key={nextStatus}
                          type="button"
                          disabled={updatingId === hs.id || hs.status === nextStatus}
                          onClick={() => handleStatusChange(hs, nextStatus)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            hs.status === nextStatus
                              ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                          }`}
                        >
                          {nextStatus}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
