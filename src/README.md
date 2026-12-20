# Source Code Skeleton

This directory is reserved for the full engine implementation.

## Recommended Structure (Unreal Engine 5 or Unity)

```
src/
├── Core/                 # Game mode, player controller, vehicle switching
├── Vehicles/
│   ├── Aircraft/         # Flight model, systems, cockpit
│   ├── Naval/            # Ship physics, buoyancy, weapons
│   ├── Ground/           # Suspension, armor, turrets
│   └── Subsurface/       # Depth, sonar, ballast
├── Systems/
│   ├── Sensors/          # Radar, RWR, IRST, TGP
│   ├── Weapons/          # Ballistics, missile kinematics, guidance
│   ├── Damage/           # Component hierarchy, fire, flooding
│   ├── EW/               # RCS, jamming, notching, chaff/flare
│   └── DataLink/         # Link-16 style track sharing
├── AI/                   # BFM, naval layered defense, ground tactics
├── Campaign/             # Persistent theater, logistics, attrition
├── MissionEditor/        # Unit placement, triggers, ROE
├── UI/                   # Menus, HUD, tactical map, radio
└── Audio/                # Spatial layers, brevity, procedural
```

See `/docs/MASTER_DESIGN_DOCUMENT.md` for the full specification of every system.

## Prototype

A working browser-based prototype demonstrating the PLAY → Mission → Hangar → Combat flow lives in `/prototype`.
