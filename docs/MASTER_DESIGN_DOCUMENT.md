# Combined-Arms War Simulator
## Master Design Document
### Maximum Realism Tier + True-to-Life Vehicle Modeling

**Version**: 1.0  
**Status**: Living Design Blueprint  
**Inspiration**: DCS World, Arma series, Cold Waters, Command: Modern Operations

---

## 1. Vision & Core Pillars

A full combat simulator (not a training-only experience) featuring seamless combined-arms warfare across air, surface naval, subsurface, and ground domains in a persistent theater. The player can freely switch between vehicles while maintaining tactical data-link awareness. Every system prioritizes authenticity: physics, sensors, damage, logistics, and command.

**Pillars**
- Authentic vehicle dynamics and sensor physics
- Component-based damage and survivability
- Living, reactive battlefield with logistics and attrition
- Diegetic interfaces and radio immersion
- Player agency across the full kill chain (from pilot to commander)

---

## 2. Main Menu, Play Flow & Mission Select

### Main Menu
- Prominent **PLAY / DEPLOY** button (primary call-to-action)
- Campaign status overview (territory control, force strength, logistics state)
- Mission Select
- Hangar / Drydock
- Mission Editor
- Replay Theater
- Options (keybinds, graphics, audio, realism toggles)

### Play Flow
1. PLAY / DEPLOY → Mission Select or Continue Campaign
2. Briefing (objectives, ROE, weather, time of day, OOB)
3. Optional Hangar / Drydock loadout
4. Cold-start or Hot-start choice
5. Deploy into world

### Mission Select Examples
| Mission | Type | Win Conditions | Loss Conditions |
|---------|------|----------------|-----------------|
| Carrier Strike Group Defense | Defensive naval/air | Survive timed multi-axis attack; CVN survives | CVN sunk or mission-killed |
| Air Superiority Over the Strait | Offensive air | Establish air dominance; protect strike package | Friendly strike package attrited >50% |
| Coastal Amphibious Assault | Combined arms | Seize beachhead + airfield; suppress IADS | Landing force destroyed or forced to withdraw |
| Armored Valley Push | Ground offensive | Breakthrough + seize key terrain | Attack stalled; critical losses |

All missions feature dynamic enemy waves, reinforcement triggers, allied AI units, and supply state influence.

---

## 3. Hangar & Drydock Loadout System

- Full 360° interactive inspection camera with zoom and hangar lighting
- Hardpoint / station visualization (aircraft pylons, ship VLS cells, tank ammo racks)
- Weapon selection: AIM-120, AIM-9, JDAM, LGB, Harpoon/LRASM, torpedoes, APFSDS, HEAT, MPAT, external tanks, ECM pods, etc.
- Real-time performance feedback:
  - Weight → Thrust-to-Weight, climb rate, sustained/instantaneous turn rate
  - Fuel consumption and combat radius
  - Stall speed / corner speed
  - Radar Cross Section impact (external stores vs internal bay)
  - Carrier catapult and recovery weight limits
- Save/load loadout presets per airframe / hull / vehicle

---

## 4. Expanded Vehicle Roster & Detailed 3D Models

### Air
- Carrier multirole: F/A-18E/F Super Hornet, F-14 (legacy)
- Stealth: F-22 Raptor, F-35C
- Attack: A-10C Thunderbolt II
- Support: E-3/E-2 AWACS, KC-135/KC-46 tankers, P-8 Poseidon, SH-60, AH-64, CH-47, UH-60

### Naval
- CVN (Nimitz / Ford class) with angled deck, catapults, arrestor wires, JBDs, elevators, Fresnel lens
- Guided-missile destroyers (Arleigh Burke) and cruisers with VLS, CIWS, 5-inch guns
- Fast attack craft, amphibious assault ships
- Attack submarines / SSGNs (Virginia-class style)

### Ground
- MBT: M1A2 Abrams (and peer adversaries)
- IFV: M2 Bradley
- Mobile SAM / SHORAD / MANPADS
- Self-propelled artillery and MLRS

**Modeling Standard (Section 20)**: Museum-grade, blueprint-accurate geometry, full PBR materials (panel lines, rivets, chipped paint, soot, corrosion, RAM coatings), authentic markings and stencils, fully articulated sub-parts (control surfaces, thrust-vectoring nozzles, landing gear with oleo compression, weapons bay doors, VLS hatches, CIWS rotation, individual track links, ERA blocks, gun recoil, etc.).

---

## 5. Carrier Operations

- Catapult launch: alignment, holdback, JBD raise, full afterburner spool, deck run, rotation
- Arrested landing: optical landing system (meatball / glideslope), tailhook physics, wire selection, bolter handling, wave-off
- Dynamic deck traffic (AI taxi, launch, recovery, parking, rearm/refuel)
- Sea-state influence on deck motion (pitch, heave, roll)

---

## 6. Advanced Physics & Vehicle Dynamics

### Aerodynamics
- Lift, drag, induced drag, thrust-to-weight, stall, AoA, energy bleed
- G-limits with progressive blackout / redout vignette and G-LOC audio
- Compressibility, wake turbulence from heavy aircraft

### Ballistics & Sensors
- Realistic projectile drop and time-of-flight
- Radar search / STT, RWR with authentic tones
- Missile kinematics (lead-pursuit, pure-pursuit, energy state)
- Chaff / flare effectiveness differentiated by threat type (RF vs IR)

### Ground & Naval
- Tank suspension, weight transfer, armor angling & penetration model
- Ship buoyancy, wave interaction, turn inertia, flooding / listing physics

---

## 7. Smarter Tactical AI

- **Air**: Real BFM (breaks, yo-yos, energy management), BVR employment, defensive reactions, wingman coordination
- **Naval**: Layered defense (CIWS → medium → long-range), formation keeping, coordinated salvos
- **Ground**: Cover usage, flanking, threat prioritization (aircraft first for SAMs), tactical radio brevity
- Shared data-link awareness and ROE adherence

---

## 8. Diegetic HUD & Immersion

- Authentic cockpit / gunner HUD: pitch ladder, velocity vector, altitude/airspeed tapes, radar scope, RWR circle, weapon status, countermeasure counts, fuel state
- Dynamic audio: afterburner, RWR lock/launch, G-breathing, cannon, explosions, missile whoosh, radio static/squelch
- NATO brevity callouts ("Fox 3", "Splash one", "Vampire", "Rifle", "Winchester", "Bingo fuel")

---

## 9. Combined-Arms C2 & Tactical Data Link (Link-16 style)

- Tactical Map (M-key) showing real-time shared tracks from AWACS, ship radars, fighters, ground radars
- Seamless vehicle switching (F/A-18 → Destroyer → Abrams) while preserving SA
- Wingman / Fleet radio menu (F1–F12 or radial): Engage My Target, Cover Me, RTB, Hold Formation, Weapons Free/Tight, Request AAR

---

## 10. Subsystem Damage Modeling & Survivability

- **Aircraft**: Engines, fuel tanks (leak + fire), radar, hydraulics, control surfaces; ejection seat + parachute; single-engine landings possible
- **Ships**: Watertight compartments, engineering, sensors, weapons; progressive flooding, fire spread, list, mission-kill vs hard-kill
- **Ground**: Mobility kills (track/wheel), optics, ammo rack cook-off (turret toss), ERA depletion
- CSAR loop for downed aircrew

---

## 11. Electronic Warfare, Stealth & Sensor Physics

- RCS modeling (internal bays vs external stores, bay-door state)
- Terrain masking
- Notching Doppler radars
- Active ECM, chaff, flares
- IR vs RF missile differences
- Targeting pod (TGP) with laser / GPS guided munitions
- Networked IADS (search radar cues engagement radars)

---

## 12. Living Battlefield, Dynamic Weather & Day/Night

- Selectable / dynamic time of day and weather
- NVG and FLIR
- Weather effects on visibility, IR, carrier landings, sea state
- Ambient life: AWACS orbits, tankers, deck crew, smoke columns, tracers, sonic booms, vapor cones

---

## 13. Authentic Cockpit, Startup & Controls

- Cold-and-Dark sequence (battery → APU → engines → systems → canopy) and Hot Start option
- Full keybind & sensitivity system (keyboard + mouse virtual stick, freelook, zoom; gamepad / HOTAS support)

---

## 14. Visual Fidelity & Performance

- Volumetric clouds, ocean foam & wakes, heat haze, afterburner shock diamonds, flare trails, dynamic shadows, bloom/vignette
- LOD system and object pooling for large battles

---

## 15. Dynamic Persistent War Campaign & Logistics

- Theater map with shifting control of airfields, ports, supply nodes
- Persistent losses and attrition until replaced via production or convoys
- Logistics: cargo aircraft / ships, fuel/ammo/parts consumption
- Destroying logistics nodes degrades enemy combat power over time
- Dynamic carrier deck and airfield traffic

---

## 16. Subsurface Warfare (Submarines & ASW)

- Attack subs / SSGNs: depth control, ballast, periscope depth, cavitation, acoustic stealth
- ASW: P-8, SH-60, sonobuoys, active/passive sonar, thermal layers, wire-guided torpedoes, decoys

---

## 17. Artillery, IADS & Amphibious Assaults

- Networked IADS (S-400 class, medium, SHORAD, MANPADS)
- SEAD/DEAD with anti-radiation missiles (AGM-88 HARM)
- Indirect fire + counter-battery radar
- Amphibious landings: LCAC, landing craft, assault helicopters under naval gunfire support

---

## 18. Full Mission Editor & Replay System

- Place any unit, draw routes/waypoints, set ROE, weather, time
- TacView-style 3D replay: flight paths, missile tracks, kill logs, G-load graphs, fuel usage, multi-angle review

---

## 19. Extreme Physical & Environmental Micro-Details

- Wingtip vortices / wake turbulence
- Contrails, fuel dumping, transonic shock cones, delayed sonic boom
- CSAR for ejected pilots
- Persistent tank tracks, explosion craters, naval gunfire water plumes and shock rings

---

## 20. Museum-Grade True-to-Life 3D Vehicle Models

- Blueprint-accurate proportions and geometry for every vehicle
- Full PBR material set (metallic, roughness, normal, AO) with panel lines, rivets, weld seams, chipped paint, soot, salt corrosion, hydraulic staining, RAM coatings
- Authentic liveries, tail numbers, national insignia, stencil warnings, tactical camouflage
- Fully articulated sub-assemblies:
  - Aircraft: control surfaces, thrust-vectoring nozzles, retractable gear with oleo compression, canopy, ejection seat, weapons bay doors, spinning GAU-8, navigation/strobe lights
  - Ships: spinning radars, rotating CIWS, opening VLS hatches with launch smoke, elevating guns, elevators, JBDs, visible props/rudders, dynamic wakes
  - Ground: individual road wheels and articulated tracks with realistic sag and terrain conformity, independent sights, ERA blocks, gun recoil and casing ejection, swaying antennas
- Live Hangar/Drydock inspection camera with close-up zoom under dynamic lighting

---

## Implementation Notes

This document is the authoritative high-level specification. Detailed subsystem design docs (flight model equations, damage component graphs, data-link message sets, mission editor schemas, etc.) should be developed iteratively from this foundation.

**Prototype Status**: A functional web-based PLAY flow and 3D combat scene exists in `/prototype` to demonstrate menu-to-combat transition and core interaction patterns.

---

*End of Master Design Document*