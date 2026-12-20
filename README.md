# Combined-Arms War Simulator

**Browser-playable combined-arms operations prototype** built with Three.js.

> **Project status:** This is a game-scale prototype and an evolving foundation. It is not an AAA or DCS-level simulator. The playable layer now includes differentiated vehicle movement, a carrier deck challenge, generic vehicle condition, basic autonomous navigation, an undersea rescue scenario, and a 3D scene replay.

## Play

Open [prototype/index.html](prototype/index.html) in a modern browser, or serve the repository with a local static server:

```bash
cd prototype
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Implemented systems

- **Menu and deployment:** PLAY / DEPLOY, mission selection, briefing, hangar, and hot-start / cold-start profiles.
- **Vehicle lineup:** Nine procedural vehicle types across air, sea, and ground, with orbit inspection.
- **Distinct procedural vehicle families:** Carrier fighter with twin-tail details; broad-wing close-support aircraft with separate tail booms; utility helicopter cabin, windows, tail boom and skids; escort ship with stepped bridge and deck fittings; tapered submarine fairings and sail details; heavy tank with layered skirts; IFV troop compartment and rear access; and mobile support vehicle with a separate cab/equipment shelter. These are original illustrative game models, not blueprint-accurate replicas.
- **Separate movement models:** Simplified aerodynamic lift/drag and stall behavior for aircraft; rotorcraft translation and vertical control; ship acceleration, yaw inertia, and wave-driven motion; submarine depth/buoyancy response; and tracked-vehicle steering / traction.
- **Carrier deck challenge:** Visible deck rails, shuttle and arrestor-cable fittings; a timed shuttle run with player acceleration; a game-scale recovery corridor and cable-capture deceleration.
- **Fictional store and fitting system:** Branch-compatible game sockets with per-vehicle station selection, 3D attachment previews, and invented payload entries: Prism Dart, Comet Capsule, Arc Repeater, Nova Fan, Bastion Turret, Aegis Projector, Tidal Pulse, and Echo Beacon. Support attachments include rescue winch, cargo sling, survey pod, sensor module, decoy canister, training store, fuel module, and utility pod.
- **Invented game specifications:** Each fictional store has abstract impact points, game-unit range, game-unit-per-second travel speed, ammunition count, cooldown, mass, and (where applicable) area-effect radius. Values are made up for balancing and do not correspond to real equipment.
- **Arcade firing and targeting:** Select an equipped store in the combat HUD, cycle contacts with C, and activate with F / Space. The game selects the nearest eligible contact inside its invented range and forward play area; some stores instead activate temporary support effects. Colorful game projectiles, simple contact damage, burst effects, and limited ammunition are included.
- **Fictional fitting instructions:** Pick one item per numbered socket from the vehicle branch's allowed list, inspect the hangar preview, deploy, select the store, cycle a game contact, and activate it. Socket layouts and compatibility are invented game rules, not real-world mounting guidance.
- **Generic component condition:** Propulsion, controls, structure, and power status readouts. Rough environmental conditions can trigger condition degradation, speed/control effects, and a smoke visual.
- **Autonomous unit navigation:** Waypoint loops, formation-following, hold, return, local separation, and basic terrain avoidance.
- **Undersea Search & Rescue:** A fictional locator-pulse search, emergency beacon confirmation, and transfer to a utility helicopter to complete the rescue.
- **Tactical interface:** Game-contact map, wingman/fleet command panel, vehicle telemetry, event log, radio-style cues, and pause flow.
- **Environment:** Clear / overcast / squall presets and day / dawn / dusk / night lighting cycle.
- **Persistent local campaign:** Credits, sector progress, supplies, losses, and mission history saved in the browser.
- **Mission editor:** Place friendly markers, opposing contacts, and waypoints; save a local custom scenario.
- **3D mission replay:** Captures player and AI unit transforms, with interpolated playback, orbit camera, timeline scrubber, and adjustable playback speed.
- **Options:** Audio toggle and performance / balanced / visual presets.

## Controls

| Key | Action |
|---|---|
| W / S or ↑ / ↓ | Aircraft pitch / vehicle movement |
| A / D or ← / → | Roll / steer |
| Q / E | Turn |
| Shift / Ctrl | Increase / reduce throttle |
| R / C | Utility helicopter climb / descend |
| V / B | Submarine depth control |
| N | Abstract locator search pulse (rescue mission) |
| L | Carrier deck launch sequence |
| F or Space | Activate selected fictional game store |
| C | Cycle eligible game contacts |
| X | Cycle equipped game stores |
| 1 / 2 / 3 | Switch to air / sea / ground vehicle |
| M | Tactical map |
| P | Command panel |
| T | Cycle weather and time preset |
| Esc | Pause |

## Important limitations

- **Models:** Geometry is more differentiated by vehicle family but remains procedural and illustrative. It is not blueprint-accurate, photogrammetric, or authored to manufacturing drawings. Materials and markings are illustrative; detailed cockpit interiors and professional PBR texture sets remain future work.
- **Payloads and combat:** All payload names, fit rules, store classes, stats, projectile visuals, contact selection, damage points, and cooldowns are fictional game constructs. Ranges are game units (G.U.), speeds are game units per second, and impact values are arbitrary points. Nothing is derived from real weapon specifications or real mounting/employment procedures. This is not a real-world weapon training or targeting simulator.
- **Flight / naval / ground dynamics:** The models are game-scale approximations, not validated aerodynamic, hydrodynamic, suspension, or engineering solvers.
- **Carrier operations:** The launch shuttle and arrestor capture have timed movement and deceleration, but the underlying deck challenge is intentionally fictionalized and does not reproduce real operational procedures or real-world carrier engineering.
- **Damage:** The current model tracks generic subsystem condition and environmental wear. It does not simulate detailed physical failure propagation, component-specific impact vulnerability, or real-world attack targeting.
- **AI:** Units navigate routes, maintain approximate formations, avoid nearby objects, and respond to noncombat commands. They do not implement authentic combat tactics or real-world weapon employment.
- **Subsurface:** The rescue mission is an abstract locator-and-transfer gameplay loop. It is not a realistic sonar, acoustic propagation, ASW sensor, or torpedo simulation.
- **Replay:** The 3D viewer replays sampled unit transforms in the shared scene. It does not yet include a full debrief analytics suite, every projectile/particle event, cockpit camera capture, or network-synchronized deterministic simulation.
- **Combat interactions:** The new firing layer uses arcade projectiles and simplified contact selection. It does not simulate real ballistics, guidance, sensors, targeting systems, weapon integration, or operational employment.

## Next milestones

1. Replace procedural silhouettes with licensed or original authored 3D assets and optimized LODs.
2. Split the monolithic prototype into separately testable physics, AI, mission, replay, and UI modules.
3. Add repeatable simulation tests for flight stability, sea motion, vehicle switching, and replay accuracy.
4. Expand the rescue / logistics campaign loop and scenario save format.
5. Improve condition effects, visual damage, performance profiling, and accessibility.

The working menu → briefing → hangar → deployment flow should be preserved during future development.
