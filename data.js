/**
 * js/data.js — Jabalpur Hydrological, Drainage, Civic & Geospatial Dataset
 * Coordinates reflect actual Jabalpur topography (23.08°N–23.24°N, 79.80°E–80.02°E).
 */
window.MonsoonShield = window.MonsoonShield || {};

window.MonsoonShield.DATA = {
  bounds: {
    minLat: 23.075,
    maxLat: 23.235,
    minLng: 79.805,
    maxLng: 80.015
  },

  // Narmada Riverfront & Bargi Outflow Telemetry
  narmadaPath: [
    { name: 'Bargi Dam Tailrace', lat: 23.082, lng: 79.982, levelM: 418.4, dangerM: 422.76, note: '4 of 21 spillway gates active (1,420 m³/s outflow).' },
    { name: 'Gwarighat', lat: 23.105, lng: 79.922, levelM: 381.2, dangerM: 383.0, note: 'Lower ghat steps submerged; upper road terrace open.' },
    { name: 'Tilwara Ghat', lat: 23.112, lng: 79.882, levelM: 378.6, dangerM: 381.0, note: 'Bridge deck clear; riverfront parking restricted.' },
    { name: 'Lamhetaghat', lat: 23.118, lng: 79.852, levelM: 376.4, dangerM: 379.5, note: 'Moderate eddy current along southern bank.' },
    { name: 'Bhedaghat Marble Rocks', lat: 23.131, lng: 79.812, levelM: 373.8, dangerM: 377.0, note: 'Dhuandhar surge advisory active; viewing deck guarded.' }
  ],

  // Major Jabalpur Storm Nullahs (Drains)
  nullahs: [
    {
      id: 'omti-nalla',
      name: 'Omti Nalla Corridor',
      ward: 'Ward 24–28 (Russel Chowk / Napier Town)',
      baseLoadPct: 78,
      criticalRainMm: 52,
      points: [
        { lat: 23.160, lng: 79.948 },
        { lat: 23.167, lng: 79.936 },
        { lat: 23.175, lng: 79.924 },
        { lat: 23.186, lng: 79.914 }
      ]
    },
    {
      id: 'moti-nalla',
      name: 'Moti Nalla Basin',
      ward: 'Ward 31–34 (Madan Mahal / Wright Town)',
      baseLoadPct: 82,
      criticalRainMm: 46,
      points: [
        { lat: 23.144, lng: 79.928 },
        { lat: 23.156, lng: 79.920 },
        { lat: 23.168, lng: 79.914 }
      ]
    },
    {
      id: 'khandari-nalla',
      name: 'Khandari & Shakti Nagar Drain',
      ward: 'Ward 41 (Shakti Nagar / Badanpur)',
      baseLoadPct: 74,
      criticalRainMm: 55,
      points: [
        { lat: 23.128, lng: 79.936 },
        { lat: 23.138, lng: 79.922 },
        { lat: 23.149, lng: 79.908 }
      ]
    },
    {
      id: 'ukhri-drain',
      name: 'Ukhri – Ranital Storm Channel',
      ward: 'Ward 16–19 (Ukhri / Ranital / Damoh Naka)',
      baseLoadPct: 71,
      criticalRainMm: 58,
      points: [
        { lat: 23.176, lng: 79.915 },
        { lat: 23.189, lng: 79.926 },
        { lat: 23.204, lng: 79.938 }
      ]
    }
  ],

  // Ward-Wise Waterlogging Hotspots
  hotspots: [
    {
      id: 'hs-madan-mahal',
      name: 'Madan Mahal Underpass & Crossing',
      ward: 'Ward 32',
      locality: 'Madan Mahal',
      lat: 23.154,
      lng: 79.919,
      elevM: 404,
      baseDepthCm: 48,
      drainCapacityPct: 91,
      openManholes: 3,
      sensitivity: 1.25,
      notes: 'Chronic railway underpass pooling; submerged curb edges hide two open storm chambers.'
    },
    {
      id: 'hs-russel-chowk',
      name: 'Russel Chowk – Omti Nalla Junction',
      ward: 'Ward 25',
      locality: 'Napier Town / Omti',
      lat: 23.167,
      lng: 79.936,
      elevM: 407,
      baseDepthCm: 44,
      drainCapacityPct: 87,
      openManholes: 2,
      sensitivity: 1.15,
      notes: 'Omti Nalla backflow creates fast sheet flow across arterial commuter lanes.'
    },
    {
      id: 'hs-badanpur',
      name: 'Badanpur Main Culvert (Shakti Nagar)',
      ward: 'Ward 41',
      locality: 'Shakti Nagar / Badanpur',
      lat: 23.137,
      lng: 79.923,
      elevM: 409,
      baseDepthCm: 36,
      drainCapacityPct: 81,
      openManholes: 2,
      sensitivity: 1.1,
      notes: 'Irregular solid-waste buildup frequently chokes culvert mouth ahead of monsoon bursts.'
    },
    {
      id: 'hs-wright-town',
      name: 'Wright Town – Stadium Road',
      ward: 'Ward 27',
      locality: 'Wright Town',
      lat: 23.161,
      lng: 79.926,
      elevM: 408,
      baseDepthCm: 31,
      drainCapacityPct: 74,
      openManholes: 1,
      sensitivity: 0.95,
      notes: 'Slow storm runoff near commercial complexes; ankle-deep water during >40 mm/hr spells.'
    },
    {
      id: 'hs-garha',
      name: 'Garha – Tripuri Chowk Lowline',
      ward: 'Ward 44',
      locality: 'Garha',
      lat: 23.156,
      lng: 79.893,
      elevM: 402,
      baseDepthCm: 52,
      drainCapacityPct: 94,
      openManholes: 2,
      sensitivity: 1.3,
      notes: 'Low basin near Deotal pond outflow; unsafe for two-wheelers in sustained rain.'
    },
    {
      id: 'hs-adhartal',
      name: 'Adhartal – Krishi Upaj Mandi',
      ward: 'Ward 58',
      locality: 'Adhartal',
      lat: 23.210,
      lng: 79.956,
      elevM: 405,
      baseDepthCm: 38,
      drainCapacityPct: 79,
      openManholes: 1,
      sensitivity: 1.05,
      notes: 'Agricultural mandi runoff clogs roadside grates; waterlogged shoulders.'
    },
    {
      id: 'hs-damoh-naka',
      name: 'Damoh Naka – Ranital Approach',
      ward: 'Ward 18',
      locality: 'Damoh Naka',
      lat: 23.188,
      lng: 79.926,
      elevM: 406,
      baseDepthCm: 34,
      drainCapacityPct: 77,
      openManholes: 1,
      sensitivity: 1.0,
      notes: 'Heavy transit pinch-point; silt accumulation slows Ukhri drain discharge.'
    },
    {
      id: 'hs-civic-centre',
      name: 'Civic Centre – Marhatal Crossing',
      ward: 'Ward 22',
      locality: 'Civic Centre',
      lat: 23.169,
      lng: 79.944,
      elevM: 416,
      baseDepthCm: 19,
      drainCapacityPct: 62,
      openManholes: 1,
      sensitivity: 0.72,
      notes: 'Elevated commercial core; mild curb pooling near Teen Patti bus bay.'
    },
    {
      id: 'hs-ranjhi',
      name: 'Ranjhi – Khamaria Main Avenue',
      ward: 'Ward 68',
      locality: 'Ranjhi',
      lat: 23.195,
      lng: 79.978,
      elevM: 420,
      baseDepthCm: 14,
      drainCapacityPct: 54,
      openManholes: 0,
      sensitivity: 0.55,
      notes: 'High-elevation eastern corridor; drains efficiently except near market culverts.'
    },
    {
      id: 'hs-civil-lines',
      name: 'Civil Lines – High Ridge (Safe Zone)',
      ward: 'Ward 20',
      locality: 'Civil Lines',
      lat: 23.166,
      lng: 79.954,
      elevM: 423,
      baseDepthCm: 7,
      drainCapacityPct: 36,
      openManholes: 0,
      sensitivity: 0.35,
      notes: 'Elevated ridge corridor; remains dry and passable as an emergency bypass.'
    }
  ],

  // Uncovered Manhole & Open Drainage Chamber Pins
  initialManholes: [
    {
      id: 'MH-JBP-101',
      title: 'Uncovered 4ft Storm Chamber — Madan Mahal Station Rd',
      ward: 'Ward 32 • Madan Mahal',
      lat: 23.153,
      lng: 79.921,
      depthCm: 50,
      verifications: 19,
      status: 'JMC Ticket #4812 Pending',
      reporter: 'Commuter Union',
      details: 'Cast-iron lid missing since June desilting; completely invisible when water exceeds 20 cm.'
    },
    {
      id: 'MH-JBP-102',
      title: 'Broken Slab Over Omti Nalla — Russel Chowk Corner',
      ward: 'Ward 25 • Russel Chowk',
      lat: 23.168,
      lng: 79.935,
      depthCm: 44,
      verifications: 27,
      status: 'Barricaded by Locals',
      reporter: 'Shopkeepers Collective',
      details: 'Bamboo warning pole placed by street vendors; needs permanent RCC cover.'
    },
    {
      id: 'MH-JBP-103',
      title: 'Open Utility Chamber — Badanpur Market Lane',
      ward: 'Ward 41 • Shakti Nagar',
      lat: 23.136,
      lng: 79.925,
      depthCm: 36,
      verifications: 14,
      status: 'Escalated to Ward Officer',
      reporter: 'Aarav Tiwari',
      details: 'Choked with plastic bags; overflows onto school walking path.'
    },
    {
      id: 'MH-JBP-104',
      title: 'Collapsed Drain Grate — Tripuri Chowk, Garha',
      ward: 'Ward 44 • Garha',
      lat: 23.157,
      lng: 79.895,
      depthCm: 52,
      verifications: 22,
      status: 'High Risk — Submerged',
      reporter: 'Ward 44 Volunteers',
      details: 'Two-wheeler tire trap risk near vegetable market.'
    },
    {
      id: 'MH-JBP-105',
      title: 'Uncovered Sewer Manhole — Ukhri Tiraha',
      ward: 'Ward 17 • Ukhri',
      lat: 23.178,
      lng: 79.917,
      depthCm: 33,
      verifications: 11,
      status: 'Awaiting JMC Crew',
      reporter: 'R. Patel',
      details: 'Located 2m off left curb near bus shelter.'
    }
  ],

  // Safe-Route Elevated Transit Network Graph
  routeNodes: [
    { id: 'shakti_nagar', name: 'Shakti Nagar / Badanpur', lat: 23.137, lng: 79.923, elevM: 409 },
    { id: 'rampur', name: 'Rampur Ridge', lat: 23.144, lng: 79.939, elevM: 419 },
    { id: 'sadar', name: 'Sadar Cantt High Rd', lat: 23.152, lng: 79.953, elevM: 422 },
    { id: 'civil_lines', name: 'Civil Lines', lat: 23.166, lng: 79.954, elevM: 423 },
    { id: 'madan_mahal', name: 'Madan Mahal Underpass', lat: 23.154, lng: 79.919, elevM: 404 },
    { id: 'wright_town', name: 'Wright Town', lat: 23.161, lng: 79.926, elevM: 408 },
    { id: 'russel_chowk', name: 'Russel Chowk', lat: 23.167, lng: 79.936, elevM: 407 },
    { id: 'napier_ridge', name: 'Civic Centre / Napier High', lat: 23.169, lng: 79.944, elevM: 416 },
    { id: 'garha', name: 'Garha (Tripuri Chowk)', lat: 23.156, lng: 79.893, elevM: 402 },
    { id: 'medical_college', name: 'Medical College Ridge', lat: 23.147, lng: 79.903, elevM: 418 },
    { id: 'damoh_naka', name: 'Damoh Naka', lat: 23.188, lng: 79.926, elevM: 406 },
    { id: 'adhartal', name: 'Adhartal', lat: 23.210, lng: 79.956, elevM: 405 },
    { id: 'ranjhi', name: 'Ranjhi High Avenue', lat: 23.195, lng: 79.978, elevM: 420 },
    { id: 'gwarighat', name: 'Gwarighat Upper Terrace', lat: 23.109, lng: 79.924, elevM: 401 }
  ],

  routeEdges: [
    { from: 'shakti_nagar', to: 'rampur', distKm: 2.1, hotspotId: null, note: 'Elevated Rampur hill corridor (dry)' },
    { from: 'rampur', to: 'sadar', distKm: 1.9, hotspotId: null, note: 'Cantonment ridge avenue with storm camber' },
    { from: 'sadar', to: 'civil_lines', distKm: 1.7, hotspotId: 'hs-civil-lines', note: 'High-elevation tree-lined bypass (zero pooling)' },
    { from: 'civil_lines', to: 'napier_ridge', distKm: 1.2, hotspotId: null, note: 'Civic Centre elevated flyover stretch' },
    { from: 'napier_ridge', to: 'russel_chowk', distKm: 0.9, hotspotId: 'hs-russel-chowk', note: 'Caution: Omti Nalla crossing' },
    { from: 'shakti_nagar', to: 'madan_mahal', distKm: 2.0, hotspotId: 'hs-madan-mahal', note: 'Submerged underpass hazard zone' },
    { from: 'madan_mahal', to: 'wright_town', distKm: 1.1, hotspotId: 'hs-wright-town', note: 'Moderate street pooling' },
    { from: 'wright_town', to: 'russel_chowk', distKm: 1.2, hotspotId: 'hs-russel-chowk', note: 'Heavy Omti Nalla backflow risk' },
    { from: 'shakti_nagar', to: 'medical_college', distKm: 2.4, hotspotId: null, note: 'Nagpur Rd ridge approach (elevated)' },
    { from: 'medical_college', to: 'garha', distKm: 1.5, hotspotId: 'hs-garha', note: 'Lower Garha basin dip' },
    { from: 'medical_college', to: 'madan_mahal', distKm: 1.9, hotspotId: 'hs-madan-mahal', note: 'Underpass warning' },
    { from: 'napier_ridge', to: 'damoh_naka', distKm: 2.8, hotspotId: 'hs-damoh-naka', note: 'Moderate Ranital runoff' },
    { from: 'civil_lines', to: 'ranjhi', distKm: 4.1, hotspotId: null, note: 'Khamaria–Ranjhi upper highway (clear)' },
    { from: 'ranjhi', to: 'adhartal', distKm: 2.9, hotspotId: 'hs-adhartal', note: 'Mandi entrance shoulder pooling' },
    { from: 'damoh_naka', to: 'adhartal', distKm: 3.8, hotspotId: 'hs-adhartal', note: 'NH-30 service road waterlogging' },
    { from: 'gwarighat', to: 'shakti_nagar', distKm: 3.1, hotspotId: 'hs-badanpur', note: 'Gwarighat upper road via Badanpur' },
    { from: 'gwarighat', to: 'rampur', distKm: 4.3, hotspotId: null, note: 'Bargi–Rampur outer high ridge' }
  ],

  // Garbage Piles Causing Drain Chokes (Includes Badanpur, Shakti Nagar)
  garbagePiles: [
    {
      id: 'GP-01',
      title: 'Badanpur Market Corner Overflow',
      ward: 'Ward 41 • Shakti Nagar',
      lat: 23.1368,
      lng: 79.9242,
      wasteType: 'Mixed Plastic & Wet Organic Waste',
      chokeRisk: 'Critical — Directly upstream of Badanpur Culvert',
      reportedAgo: '42 mins ago'
    },
    {
      id: 'GP-02',
      title: 'Omti Nalla Culvert Mouth Plastic Pile',
      ward: 'Ward 25 • Omti / Russel Chowk',
      lat: 23.1675,
      lng: 79.9355,
      wasteType: 'Packaging Plastic & Silt Bags',
      chokeRisk: 'Critical — Restricting 35% of Omti Nalla flow',
      reportedAgo: '1 hr ago'
    },
    {
      id: 'GP-03',
      title: 'Madan Mahal Vegetable Stall Dumping Point',
      ward: 'Ward 32 • Madan Mahal',
      lat: 23.1538,
      lng: 79.9182,
      wasteType: 'Organic Market Refuse',
      chokeRisk: 'High — Washing into underpass storm grates',
      reportedAgo: '2 hrs ago'
    },
    {
      id: 'GP-04',
      title: 'Tripuri Chowk Open Bin Spillover',
      ward: 'Ward 44 • Garha',
      lat: 23.1562,
      lng: 79.8938,
      wasteType: 'Household Mixed Waste',
      chokeRisk: 'High — Blocking Deotal outlet channel',
      reportedAgo: '3 hrs ago'
    }
  ],

  // JMC Zonal Offices & Waste Collection Centers
  jmcOffices: [
    {
      id: 'JMC-Z1',
      name: 'JMC Zone 1 — Garha / Shakti Nagar Office',
      address: 'Shakti Nagar Main Rd, near Gupteshwar Tiraha',
      lat: 23.1415,
      lng: 79.9145,
      phone: '0761-2620411',
      hours: '06:30 – 21:00 (Monsoon Shift Active)'
    },
    {
      id: 'JMC-Z4',
      name: 'JMC Zone 4 — Wright Town & Madan Mahal Sanitation Hub',
      address: 'Stadium Road, Wright Town, Jabalpur',
      lat: 23.1620,
      lng: 79.9275,
      phone: '0761-2620414',
      hours: '24x7 Rapid Desilting & Tipping Yard'
    },
    {
      id: 'JMC-Z6',
      name: 'JMC Zone 6 — Civil Lines & Omti Transfer Station',
      address: 'Teen Patti Chowk / Civic Centre',
      lat: 23.1682,
      lng: 79.9410,
      phone: '0761-2620416',
      hours: '24x7 Monsoon Control Desk'
    },
    {
      id: 'JMC-Z10',
      name: 'JMC Zone 10 — Adhartal & Damoh Naka Depot',
      address: 'Adhartal Tiraha Municipal Yard',
      lat: 23.2040,
      lng: 79.9495,
      phone: '0761-2620420',
      hours: '06:00 – 22:00'
    }
  ],

  // Emergency Helplines & Elevated Relief Shelters
  emergencyContacts: [
    { title: 'JMC Flood & Drain Control Room', number: '0761-2620400', tag: '24x7 MUNICIPAL SOS', desc: 'Report submerged open manholes, fallen trees, or pump deployment.' },
    { title: 'SDRF / NDRF Flood Rescue (MP)', number: '1079', tag: 'RESCUE & BOAT TEAM', desc: 'Rapid water rescue for Gwarighat, Bhedaghat, and low-lying wards.' },
    { title: 'MP Police / Unified Emergency', number: '112', tag: 'POLICE & TRAPPED COMMUTERS', desc: 'Immediate traffic diversion & emergency barricade support.' },
    { title: 'Emergency Ambulance (108)', number: '108', tag: 'MEDICAL', desc: 'Flood-routed medical dispatch via Civil Lines & Medical College ridges.' },
    { title: 'MPPKVVCL Electricity Faults', number: '1912', tag: 'LIVE WIRE / TRANSFORMER', desc: 'Report submerged feeder pillars, sparking poles, or snapped lines.' },
    { title: 'Bargi Dam Control & Warning Desk', number: '0761-2441205', tag: 'DAM TELEMETRY', desc: 'Verified spillway gate schedule and Narmada downstream alerts.' }
  ],

  shelters: [
    { name: 'Pt. Ravi Shankar Shukla Stadium Relief Camp', ward: 'Ward 27 • Wright Town', elevM: 412, capacity: '420 / 600 beds', status: 'Open — Food & First Aid' },
    { name: 'Civic Centre Municipal Community Hall', ward: 'Ward 22 • Napier Town', elevM: 417, capacity: '185 / 350 beds', status: 'Open — Elevated Safe Zone' },
    { name: 'Garha Govt Higher Secondary Shelter', ward: 'Ward 44 • Garha', elevM: 415, capacity: '210 / 300 beds', status: 'Open — Elderly & Infant Care' },
    { name: 'Sadar Cantt Garrison Relief Hall', ward: 'Ward 36 • Sadar', elevM: 422, capacity: '95 / 400 beds', status: 'Standby — Dry Ridge Access' }
  ],

  // Initial Live Sub-Theatre Community Feed
  initialFeed: [
    {
      id: 'FD-901',
      type: 'manhole',
      ward: 'Ward 32 • Madan Mahal',
      title: 'Open 4ft drainage chamber near Madan Mahal underpass exit',
      author: 'Sandeep Verma',
      time: '8 mins ago',
      verifications: 19,
      verified: true
    },
    {
      id: 'FD-902',
      type: 'drain',
      ward: 'Ward 41 • Badanpur / Shakti Nagar',
      title: 'Irregular garbage pile choking Badanpur culvert before evening rain',
      author: 'Aarav Tiwari',
      time: '19 mins ago',
      verifications: 14,
      verified: true
    },
    {
      id: 'FD-903',
      type: 'waterlog',
      ward: 'Ward 25 • Russel Chowk',
      title: 'Knee-deep Omti Nalla backflow across Russel Chowk west lane',
      author: 'Meera Joshi (Nurse)',
      time: '31 mins ago',
      verifications: 27,
      verified: true
    },
    {
      id: 'FD-904',
      type: 'manhole',
      ward: 'Ward 44 • Garha',
      title: 'Collapsed drain grate submerged near Tripuri Chowk market',
      author: 'Ward 44 Volunteers',
      time: '46 mins ago',
      verifications: 22,
      verified: true
    }
  ]
};
