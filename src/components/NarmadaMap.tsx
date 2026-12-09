import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import type { MonitoringStation, PollutionHotspot, PollutionReport } from '../types';

interface NarmadaMapProps {
  stations: MonitoringStation[];
  hotspots: PollutionHotspot[];
  reports: PollutionReport[];
  selectedStationId?: string | null;
  onSelectStation?: (station: MonitoringStation) => void;
  onSelectHotspot?: (hotspot: PollutionHotspot) => void;
  pickMode?: boolean;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickCoords?: (lat: number, lng: number) => void;
  heightClass?: string;
}

export function NarmadaMap({
  stations,
  hotspots,
  reports,
  selectedStationId,
  onSelectStation,
  onSelectHotspot,
  pickMode = false,
  pickedCoords,
  onPickCoords,
  heightClass = 'h-[420px]',
}: NarmadaMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const pickMarkerRef = useRef<L.CircleMarker | null>(null);

  const [showStations, setShowStations] = useState(true);
  const [showHotspots, setShowHotspots] = useState(true);
  const [showReports, setShowReports] = useState(true);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [23.02, 79.45],
      zoom: 7,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      if (pickMode && onPickCoords) {
        onPickCoords(Number(e.latlng.lat.toFixed(4)), Number(e.latlng.lng.toFixed(4)));
      }
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickMode, onPickCoords]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (pickMarkerRef.current) {
      pickMarkerRef.current.remove();
      pickMarkerRef.current = null;
    }
    if (pickMode && pickedCoords) {
      pickMarkerRef.current = L.circleMarker([pickedCoords.lat, pickedCoords.lng], {
        radius: 9,
        color: '#0f766e',
        weight: 3,
        fillColor: '#14b8a6',
        fillOpacity: 0.7,
      })
        .bindTooltip(`Selected Pin: ${pickedCoords.lat.toFixed(4)}, ${pickedCoords.lng.toFixed(4)}`)
        .addTo(map);
    }
  }, [pickMode, pickedCoords]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // River path connecting stations east-to-west
    if (stations.length >= 2) {
      const sorted = [...stations].sort((a, b) => b.lng - a.lng);
      L.polyline(
        sorted.map((s) => [s.lat, s.lng] as [number, number]),
        {
          color: '#0d9488',
          weight: 3,
          opacity: 0.55,
          dashArray: '6 6',
        }
      ).addTo(group);
    }

    if (showStations) {
      stations.forEach((st) => {
        const color =
          st.status === 'Critical'
            ? '#dc2626'
            : st.status === 'Moderate'
              ? '#d97706'
              : '#16a34a';
        const isSelected = st.id === selectedStationId;

        const marker = L.circleMarker([st.lat, st.lng], {
          radius: isSelected ? 10 : 8,
          color: isSelected ? '#0f172a' : '#ffffff',
          weight: isSelected ? 3 : 2,
          fillColor: color,
          fillOpacity: 0.92,
        });

        marker.bindPopup(
          `<div style="min-width:210px;font-family:Plus Jakarta Sans,sans-serif;">
            <div style="font-weight:700;font-size:13px;margin-bottom:4px;">${st.name}</div>
            <div style="font-size:12px;color:#475569;margin-bottom:6px;">Status: <strong>${st.status}</strong> · Health ${st.healthScore}/100</div>
            <div style="font-size:11px;line-height:1.5;">
              DO: <strong>${st.dissolvedOxygenMgL} mg/L</strong> | BOD: <strong>${st.bodMgL} mg/L</strong><br/>
              Fecal Coliform: <strong>${st.fecalColiformMpn} MPN/100mL</strong><br/>
              NGT Sewer Gap: <strong>${st.sewerGapPct}%</strong> (${st.diversionStatus})
            </div>
          </div>`
        );

        marker.on('click', () => {
          onSelectStation?.(st);
        });

        marker.addTo(group);
      });
    }

    if (showHotspots) {
      hotspots.forEach((hs) => {
        const color =
          hs.status === 'Mitigated'
            ? '#0d9488'
            : hs.ngtPriority === 'Critical'
              ? '#dc2626'
              : '#d97706';

        const marker = L.circleMarker([hs.lat, hs.lng], {
          radius: 7,
          color,
          weight: 2,
          fillColor: color,
          fillOpacity: 0.35,
        });

        marker.bindPopup(
          `<div style="min-width:220px;font-family:Plus Jakarta Sans,sans-serif;">
            <div style="font-weight:700;font-size:13px;margin-bottom:4px;">${hs.name}</div>
            <div style="font-size:12px;color:#475569;margin-bottom:6px;">${hs.drainType} · ${hs.status}</div>
            <div style="font-size:11px;line-height:1.5;">
              Est. Flow: <strong>${hs.estimatedFlowMld} MLD</strong><br/>
              STP Diverted: <strong>${hs.stpDivertedPct}%</strong><br/>
              Priority: <strong>${hs.ngtPriority}</strong>
            </div>
          </div>`
        );

        marker.on('click', () => {
          onSelectHotspot?.(hs);
        });

        marker.addTo(group);
      });
    }

    if (showReports) {
      reports.forEach((rep) => {
        const marker = L.circleMarker([rep.lat, rep.lng], {
          radius: 6,
          color: '#7c3aed',
          weight: 2,
          fillColor: '#a855f7',
          fillOpacity: 0.75,
        });
        marker.bindPopup(
          `<div style="min-width:200px;font-family:Plus Jakarta Sans,sans-serif;">
            <div style="font-weight:700;font-size:13px;margin-bottom:4px;">${rep.locationName}</div>
            <div style="font-size:12px;color:#475569;margin-bottom:4px;">${rep.category} · ${rep.severity}</div>
            <div style="font-size:11px;">Status: <strong>${rep.status}</strong> · Verifications: ${rep.upvotes}</div>
          </div>`
        );
        marker.addTo(group);
      });
    }
  }, [
    stations,
    hotspots,
    reports,
    showStations,
    showHotspots,
    showReports,
    selectedStationId,
    onSelectStation,
    onSelectHotspot,
  ]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/70">
          <button
            type="button"
            onClick={() => setShowStations((v) => !v)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              showStations
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Stations ({stations.length})
          </button>
          <button
            type="button"
            onClick={() => setShowHotspots((v) => !v)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              showHotspots
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            NGT Hotspots ({hotspots.length})
          </button>
          <button
            type="button"
            onClick={() => setShowReports((v) => !v)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              showReports
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Citizen Reports ({reports.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
          <span>Green: Healthy</span>
          <span aria-hidden="true">·</span>
          <span>Amber: Moderate / Partial Gap</span>
          <span aria-hidden="true">·</span>
          <span>Red: Critical / Open Gap</span>
        </div>
      </div>

      <div
        ref={containerRef}
        className={`w-full ${heightClass} rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-100 dark:bg-slate-900`}
        aria-label="Interactive Narmada River Basin monitoring and pollution hotspot map"
      />
    </div>
  );
}
