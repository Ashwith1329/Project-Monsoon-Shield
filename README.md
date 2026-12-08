# 🛡️ Project Monsoon Shield — Jabalpur Urban Resilience & Flood Command Center

> **Anticipate urban flooding, expose submerged open drains, and empower Jabalpur citizens with real-time spatial intelligence.**

![Status](https://img.shields.io/badge/Status-Active%20Prototype-00d2ff?style=for-the-badge)
![Location](https://img.shields.io/badge/Target%20City-Jabalpur%2C%20MP-10b981?style=for-the-badge)
![Design](https://img.shields.io/badge/UI%2FUX-2026%20Liquid%20Glass%20%26%20Multi--Theme-6366f1?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-f59e0b?style=for-the-badge)

---

## 📖 Overview

Every monsoon, intense downpours and Bargi Dam outflows trigger severe waterlogging across Jabalpur’s low-lying wards and major *nullahs* (Omti Nala, Khandari Nala). Beyond visible flooding, municipal audits and local reports highlight a critical life-safety hazard: **uncovered drainage chambers and open manholes** submerged beneath murky rainwater.

**Project Monsoon Shield** bridges the gap between municipal infrastructure data and everyday commuters. Built with a **2026 Liquid Glass spatial interface** and a **Google Maps-style Theatre Mode**, it gives residents calm situational awareness, anxiety-free safe routing, predictive rainfall simulations, and direct civic reporting tools to hold municipal authorities accountable.

---

## ✨ Key Features

### 1. 🗺️ Google Maps-Style Theatre Interface (Centerpiece)
* **Multi-View Cartography:** Instant switching between **Street Map**, **Satellite Hybrid**, and **Dark Tactical Radar** centered on Jabalpur (`23.1815° N, 79.9864° E`).
* **Smart Ward Search & Controls:** Floating search bar with smooth fly-to transitions across Wright Town, Madan Mahal, Gwarighat, Bhedaghat, Civic Centre, Adhartal, and Ranjhi.
* **Interactive Hazard & Telemetry Layers:**
  * **Waterlogging Heatmap:** Real-time thermal risk overlays across vulnerable wards.
  * **Narmada River & Bargi Dam Tracking:** Live water-level monitoring along Gwarighat, Tilwara Ghat, and Bhedaghat.
  * **Uncovered Drainage Chamber Pins:** Pulsing crimson markers flagging citizen-reported open manholes with community verification counts.
  * **Peace-of-Mind Safe Routing:** Calculates elevated, flood-free transit corridors with a *"0 Open Drains on Route"* safety guarantee.

### 2. 🎨 Adaptive 6-Theme UI/UX Engine & 60fps Motion Graphics
Switch seamlessly between **6 distinct 2026 design systems** from the top navigation bar:
1. **2026 Liquid Glass:** Frosted translucent panels over a serene live waterfall backdrop with cursor-tracking hydro-glow buttons.
2. **Spatial Bento Dark:** Deep obsidian telemetry surfaces with razor-sharp hairline borders.
3. **Neo-Brutalism Civic Alert:** High-contrast bold borders and hazard accents for rapid emergency scanning.
4. **Cyber-Tactical GIS Radar:** Monospace HUD telemetry with dark satellite styling.
5. **Minimalist Swiss Daylight:** High-contrast outdoor mode engineered for sunlight readability during field rescues.
6. **Neumorphic Soft Tactile:** Soft extruded surfaces and tactile controls.

### 3. 📊 Disaster Intelligence & Simulation Suite
* **Waterlogging Hotspot Dashboard:** Live Bento-grid metrics tracking active flooded zones, open drain alerts, and ward drainage load.
* **Rainfall-Based Flood Simulator:** Interactive `0–150 mm/hr` rainfall slider that dynamically forecasts drain overflow timelines and expands map risk zones.
* **Simulated Early Warning System:** One-click flash-flood alert banner and audio-visual warning simulation.
* **Emergency Resource Directory:** Quick-dial access to Jabalpur Municipal Corporation (JMC) Flood Control, NDRF/SDRF, Police (`112`), Ambulance (`108`), and relief shelters.

### 4. 🏛️ Civic Accountability & AI Co-Pilot
* **`Letter` (Official JMC Grievance Generator):** Dynamically drafts a legally structured municipal complaint letter from citizen inputs (Name, Ward, Landmark, Hazard Type, Urgency) with one-tap **Live Feed Broadcast** (adds a live pin to the map) and **Download/Copy**.
* **`Local Garbage Near Me`:** Opt-in browser Geolocation tool that identifies uncollected garbage bottlenecks threatening drains and locates the nearest JMC Zonal Waste Office.
* **Sub-Theatre Community Feed:** Real-time ticker below the map displaying verified local hazard reports.
* **Fluid Water-Orb AI Chatbot:** Interactive bottom-right assistant with liquid-ripple hover physics for instant flood safety and shelter queries.
* **Persistent Session & Credentials:** Saves user Name, Ward, active theme, and map preferences via `localStorage`.

---

## 🛠️ Tech Stack

* **Frontend Architecture:** HTML5, CSS3 (Custom Properties & Glassmorphism 2.0), Modern ES6+ JavaScript / React + Tailwind CSS
* **Mapping & GIS Engine:** Leaflet.js with Street, Esri Satellite Hybrid, and Heatmap overlays
* **Motion & Micro-Interactions:** Hardware-accelerated CSS Spring Physics, `requestAnimationFrame` Hydro-Glow Cursor Tracking, and SVG `feTurbulence` Liquid Filters
* **Typography:** *Space Grotesk*, *Plus Jakarta Sans*, and *JetBrains Mono*

---

## 🚀 Getting Started

### Prerequisites
A modern web browser (Chrome, Edge, Firefox, or Brave) with internet access to load map tiles and fonts.

### Quick Start (Static / Vanilla Build)
1. **Clone the repository:**
   ```bash
   git clone [https://github.com/your-username/project-monsoon-shield.git](https://github.com/your-username/project-monsoon-shield.git)
   cd project-monsoon-shield
