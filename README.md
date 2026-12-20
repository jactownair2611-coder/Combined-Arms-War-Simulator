# Combined-Arms War Simulator

**A browser-playable combined-arms operations prototype** built with Three.js.

> **Project status:** This is an evolving game prototype, not an AAA or DCS-level simulator. The browser build now contains a playable air/sea/ground loop and working operations UI. The larger simulation ambitions remain a staged roadmap.

## Play

Open [prototype/index.html](prototype/index.html) in a modern browser, or serve the repository with a local static server:

```bash
cd prototype
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Implemented in prototype 0.2

- **Main menu and deployment:** PLAY / DEPLOY, four selectable missions, mission briefing, and hot-start / cold-start profile selection.
- **Hangar / drydock:** Nine selectable procedural vehicle types across air, sea, and ground; 360-degree orbit inspection; mission-module stations; estimated mass, speed, endurance, and air power-ratio effects.
- **Three playable vehicle classes:** simplified airframe flight controls, surface-vessel handling, and tracked-vehicle movement. Switch branch during a mission with 1 / 2 / 3.
- **Combined theater:** procedural aircraft, helicopter, carrier, escort, submarine, tank, and IFV silhouettes; ocean, island terrain, runway, structures, allied units, and hostile game contacts.
- **Mission loop:** abstract engagement action, contact waves, simplified AI patrol/escort movement, objective progress, event log, and after-action report.
- **Carrier environment:** carrier deck geometry, escort vessel, launch-assist game action, and a basic recovery condition. This is not physical catapult or arresting-wire simulation.
- **Tactical interface:** live game-contact map (M), wingman/fleet command panel (P), vehicle telemetry, radio-style messages, and pause / return-to-command flow.
- **Environment:** selectable clear / overcast / squall presets and day / dawn / dusk / night lighting cycle (T).
- **Campaign:** locally saved credits, sector progress, supplies, losses, and mission history.
- **Mission editor:** click to place friendly markers, hostile markers, and waypoints; save the scenario locally and deploy a simplified custom operation.
- **Replay review:** recorded player path and event timeline with a review slider. This is a 2D tactical track, not a full 3D replay viewer.
- **Options and performance:** audio toggle and performance / balanced / visual presets, responsive UI, and bounded renderer pixel ratio.

## Controls

| Key | Action |
|---|---|
| W / S or ↑ / ↓ | Pitch / move |
| A / D or ← / → | Roll / steer |
| Q / E | Turn |
| Shift / Ctrl | Increase / reduce throttle |
| F or Space | Abstract game engagement action |
| 1 / 2 / 3 | Switch to air / sea / ground vehicle |
| M | Tactical map |
| P | Command panel |
| T | Cycle weather and time preset |
| Esc | Pause |

A submarine can adjust its simulated depth with V / B.

## Important limitations

The prototype uses procedural placeholder geometry and game-scale physics. Vehicle silhouettes are not blueprint-accurate models. Flight, ship, and ground dynamics are simplified; carrier launch and recovery are not physically simulated. Engagements use an abstract game action rather than realistic weapon, sensor, targeting, electronic-warfare, or ballistic systems. AI is basic patrol / escort movement, not authentic combat tactics. Damage is represented primarily by simplified unit condition. Submarine and undersea gameplay, ASW, logistics interdiction, artillery, advanced air-defense networks, multiplayer, server-persistent campaigns, detailed cockpits, full subsystem failures, professional audio, and photoreal assets remain future work.

These limitations are intentional: the current goal is a stable and expandable browser game foundation before attempting expensive specialist simulation systems.

## Repository structure

```
├── README.md
├── docs/
│   └── MASTER_DESIGN_DOCUMENT.md
├── prototype/
│   ├── index.html
│   ├── css/style.css
│   └── js/main.js
├── src/
├── assets/
└── tools/
```

## Next development milestones

1. Replace procedural silhouettes with authored, optimized 3D assets and LOD variants.
2. Separate flight, ship, and ground simulation into tested modules.
3. Build carrier deck traffic, physical launch/recovery mechanics, and more complete vehicle interaction.
4. Add component-level damage, weather coupling, and richer mission-state logic.
5. Expand editor/replay into saveable scenario files and a 3D review mode.
6. Profile the browser build and keep large scenes performant.

Contributions should preserve the working menu → briefing → hangar → deploy flow and avoid presenting planned systems as already complete.
