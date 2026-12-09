export type StretchFilter =
  | 'All Stretches'
  | 'Upper Basin (Amarkantak–Mandla)'
  | 'Jabalpur Urban Stretch'
  | 'Middle Basin (Narmadapuram–Maheshwar)';

export type DiversionStatus = 'Diverted' | 'Partial Gap' | 'Untreated Discharge';
export type HealthStatus = 'Healthy' | 'Moderate' | 'Critical';

export interface MonitoringStation {
  id: string;
  name: string;
  stretch: string;
  lat: number;
  lng: number;
  ph: number;
  dissolvedOxygenMgL: number;
  bodMgL: number;
  codMgL: number;
  fecalColiformMpn: number;
  turbidityNtu: number;
  tdsMgL: number;
  sewerGapPct: number;
  unconnectedDrains: number;
  diversionStatus: DiversionStatus;
  healthScore: number;
  status: HealthStatus;
  sampledAt: string;
  updatedBy: string;
  updatedAt?: unknown;
}

export type DrainType =
  | 'Untreated Sewer'
  | 'Industrial Effluent'
  | 'Solid Waste Chokepoint'
  | 'Agricultural Runoff';

export type HotspotPriority = 'Critical' | 'High' | 'Moderate';
export type HotspotStatus = 'Open Gap' | 'Diversion In Progress' | 'Mitigated';

export interface PollutionHotspot {
  id: string;
  name: string;
  location: string;
  stretch: string;
  lat: number;
  lng: number;
  drainType: DrainType;
  estimatedFlowMld: number;
  stpDivertedPct: number;
  ngtPriority: HotspotPriority;
  status: HotspotStatus;
  description: string;
  recommendedAction: string;
  verifiedCount: number;
  updatedAt?: unknown;
}

export type ReportCategory =
  | 'Untreated Sewage Discharge'
  | 'Industrial Chemical / Foam'
  | 'Solid Waste / Plastic Dumping'
  | 'Broken Sewer Line'
  | 'Algal Bloom / Fish Mortality';

export type ReportStatus = 'Submitted' | 'Verified' | 'Remediation Ordered' | 'Resolved';

export interface PollutionReport {
  id: string;
  reporterUid: string;
  reporterName: string;
  locationName: string;
  stretch: string;
  lat: number;
  lng: number;
  category: ReportCategory;
  severity: HotspotPriority;
  ngtDrainGap: boolean;
  description: string;
  status: ReportStatus;
  upvotes: number;
  createdAt?: unknown;
  updatedAt?: unknown;
  isBaseline?: boolean;
}

export interface WaterQualitySample {
  id: string;
  stationId: string;
  stationName: string;
  monthLabel: string;
  season: 'Pre-Monsoon' | 'Monsoon' | 'Post-Monsoon';
  ph: number;
  dissolvedOxygenMgL: number;
  bodMgL: number;
  fecalColiformMpn: number;
  turbidityNtu: number;
  recordedByUid: string;
  createdAt?: unknown;
}

export interface AssistantLog {
  id: string;
  uid: string;
  question: string;
  answer: string;
  topic: string;
  createdAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  locality: string;
  role: 'citizen' | 'officer';
  createdAt?: unknown;
  updatedAt?: unknown;
}
