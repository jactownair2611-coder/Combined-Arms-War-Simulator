import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/*
 * Combined-Arms War Simulator — playable web prototype.
 * Simulation systems are deliberately game-scale abstractions, not real-world
 * weapon, sensor, targeting, or operational training systems.
 */

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const fmt = (v) => Math.round(v).toLocaleString();

const missions = [
  {
    id: 'carrier', title: 'Carrier Strike Group Defense', theater: 'NORTH ATLANTIC • MARITIME',
    description: 'Protect the task group while allied aircraft and escorts hold the surrounding operating area.',
    objectives: ['Keep the carrier operational', 'Protect at least two friendly support units', 'Resolve the hostile contact waves'],
    win: 'Complete three contact waves with the carrier still operational.',
    loss: 'Your vehicle is disabled or the task group loses its operational status.',
    branch: 'air', required: 5
  },
  {
    id: 'strait', title: 'Air Superiority Over the Strait', theater: 'EASTERN STRAIT • AIR',
    description: 'Maintain control of the airspace while a friendly transport group crosses the theater.',
    objectives: ['Clear the marked airspace', 'Keep the transport group intact', 'Return to a friendly operating area'],
    win: 'Clear the airspace and preserve the friendly group.',
    loss: 'The friendly group is lost or your vehicle is disabled.',
    branch: 'air', required: 5
  },
  {
    id: 'amphibious', title: 'Coastal Amphibious Assault', theater: 'SOUTHERN COAST • JOINT',
    description: 'Coordinate ships, aircraft, and ground vehicles as a landing force establishes a beachhead.',
    objectives: ['Keep the landing group supplied', 'Secure the coastal objective area', 'Protect the support ships'],
    win: 'Secure the objective and retain at least one support ship.',
    loss: 'The landing group or all support ships are disabled.',
    branch: 'sea', required: 4
  },
  {
    id: 'armored', title: 'Armored Valley Push', theater: 'INLAND VALLEY • GROUND',
    description: 'Lead a combined convoy through a contested valley and secure the forward objective.',
    objectives: ['Move the convoy through the valley', 'Secure the marked objective', 'Keep two friendly vehicles operational'],
    win: 'Secure the forward objective and retain two friendly units.',
    loss: 'Your vehicle is disabled or the convoy is lost.',
    branch: 'ground', required: 4
  },
  {
    id: 'undersea', title: 'Undersea Search & Rescue', theater: 'NORTHERN SHELF • SUBSURFACE',
    description: 'Search a wide ocean sector for an emergency locator, then transfer to a rescue aircraft to recover the marked crew.',
    objectives: ['Sweep the search area with abstract locator pulses', 'Confirm the emergency beacon', 'Reach the rescue marker with a utility helicopter'],
    win: 'Locate the beacon and complete the rescue transfer.',
    loss: 'Your vehicle is disabled or the search operation is abandoned.',
    branch: 'sea', required: 2, vehicle: 'sub'
  }
];

const vehicles = [
  { id: 'multirole', name: 'Carrier Multirole Fighter', branch: 'air', kind: 'jet', role: 'AIR DEFENSE / MULTIROLE', speed: 270, empty: 14500, thrust: 98000, slots: 7, description: 'Twin-engine carrier aircraft with swept wings, twin tails, folding-wing detailing, and articulated control surfaces.' },
  { id: 'strike', name: 'Close-Support Aircraft', branch: 'air', kind: 'attack', role: 'GROUND SUPPORT', speed: 190, empty: 12000, thrust: 70000, slots: 5, description: 'Durable straight-wing aircraft with prominent engines, reinforced landing gear, and broad control surfaces.' },
  { id: 'lift', name: 'Utility Helicopter', branch: 'air', kind: 'helo', role: 'AIRLIFT / RESCUE', speed: 75, empty: 8500, thrust: 55000, slots: 4, description: 'Twin-engine rotorcraft with animated main and tail rotors and a detailed cabin.' },
  { id: 'carrier', name: 'Fleet Aircraft Carrier', branch: 'sea', kind: 'carrier', role: 'FLEET FLAGSHIP', speed: 32, empty: 95000000, thrust: 1, slots: 6, description: 'Large flight deck, island superstructure, deck markings, elevators, and defensive escort stations.' },
  { id: 'escort', name: 'Guided-Missile Escort', branch: 'sea', kind: 'ship', role: 'FLEET ESCORT', speed: 31, empty: 9000000, thrust: 1, slots: 5, description: 'Modern surface combatant silhouette with bridge, sensor masts, deck equipment, and wake.' },
  { id: 'sub', name: 'Attack Submarine', branch: 'sea', kind: 'sub', role: 'UNDERSEA PATROL', speed: 22, empty: 8000000, thrust: 1, slots: 3, description: 'Submerged patrol vessel with sail, periscope details, diving planes, and depth control.' },
  { id: 'tank', name: 'Main Battle Tank', branch: 'ground', kind: 'tank', role: 'ARMORED ASSAULT', speed: 18, empty: 62000, thrust: 1100, slots: 4, description: 'Tracked armored vehicle with a rotating turret, suspension wheels, and articulated track detail.' },
  { id: 'ifv', name: 'Infantry Fighting Vehicle', branch: 'ground', kind: 'ifv', role: 'MECHANIZED SUPPORT', speed: 20, empty: 34000, thrust: 600, slots: 4, description: 'Tracked troop carrier with compact turret, access hatches, and visible running gear.' },
  { id: 'mobile', name: 'Mobile Defense Vehicle', branch: 'ground', kind: 'mobile', role: 'AREA DEFENSE', speed: 22, empty: 28000, thrust: 500, slots: 3, description: 'Mobile support vehicle with a raised equipment array and articulated chassis.' }
];

const modules = {
  'Clean': { weight: 0, drag: 0, label: 'No external module' },
  'Fuel module': { weight: 480, drag: 0.08, label: 'Extended endurance' },
  'Sensor module': { weight: 220, drag: 0.12, label: 'Additional observation equipment' },
  'Support stores': { weight: 360, drag: 0.15, label: 'Abstract mission payload' },
  'Training mass': { weight: 180, drag: 0.04, label: 'Inert training mass' },
  'Utility pod': { weight: 140, drag: 0.06, label: 'Utility equipment' }
};

const defaults = {
  selectedMission: 'carrier',
  selectedVehicle: 'multirole',
  loadout: {},
  weather: 'Clear',
  timeOfDay: 'Day',
  campaign: { credits: 1200, territory: 1, completed: [], losses: 0, supplies: 4 },
  editorMarkers: [],
  audio: true,
  quality: 'Balanced'
};

function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem('casim-save') || '{}');
    return { ...defaults, ...saved, campaign: { ...defaults.campaign, ...(saved.campaign || {}) } };
  } catch {
    return structuredClone(defaults);
  }
}

const state = {
  ...loadSaved(),
  screen: 'main-menu',
  mission: missions[0],
  vehicle: vehicles[0],
  keys: {},
  combat: null,
  hangar: null,
  selectedEditorTool: 'hostile',
  editorMarkers: [],
  replay: [],
  eventLog: [],
  completedMission: false
};

function save() {
  localStorage.setItem('casim-save', JSON.stringify({
    selectedMission: state.selectedMission,
    selectedVehicle: state.selectedVehicle,
    loadout: state.loadout,
    weather: state.weather,
    timeOfDay: state.timeOfDay,
    campaign: state.campaign,
    editorMarkers: state.editorMarkers,
    audio: state.audio,
    quality: state.quality
  }));
}

function vehicleById(id) {
  return vehicles.find(v => v.id === id) || vehicles[0];
}
function missionById(id) {
  return missions.find(m => m.id === id) || missions[0];
}
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
  state.screen = id;
  if (id === 'hangar') initHangar();
  if (id === 'combat') startCombat();
  if (id === 'editor') drawEditor();
  if (id === 'campaign') renderCampaign();
  if (id === 'briefing') renderBriefing();
}

function addEvent(message) {
  const stamp = state.combat ? fmt(state.combat.elapsed) + 's' : '00:00';
  state.eventLog.unshift({ stamp, message });
  if (state.eventLog.length > 80) state.eventLog.length = 80;
  const log = $('event-log');
  if (log) {
    log.innerHTML = '';
    state.eventLog.slice(0, 5).reverse().forEach(e => {
      const line = document.createElement('div');
      line.innerHTML = '<span>' + e.stamp + '</span> ' + e.message;
      log.appendChild(line);
    });
  }
}

function radio(who, message) {
  const log = $('radio-log');
  const item = document.createElement('div');
  item.innerHTML = '<b>' + who + '</b> // ' + message;
  log.appendChild(item);
  while (log.children.length > 5) log.removeChild(log.firstChild);
  if (state.audio) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 660;
      gain.gain.value = 0.025;
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.055);
      osc.onended = () => ctx.close();
    } catch {}
  }
}

function setSelectedVehicle(id) {
  state.vehicle = vehicleById(id);
  state.selectedVehicle = state.vehicle.id;
  save();
  updateHangar();
}

/* ---------------- Main menu and mission flow ---------------- */
$('btn-play').addEventListener('click', () => {
  state.mission = missionById(state.selectedMission);
  showScreen('briefing');
});
$('btn-missions').addEventListener('click', () => {
  renderMissions();
  showScreen('mission-select');
});
$('btn-hangar').addEventListener('click', () => showScreen('hangar'));
$('btn-campaign').addEventListener('click', () => showScreen('campaign'));
$('btn-editor').addEventListener('click', () => showScreen('editor'));
$('btn-options').addEventListener('click', () => $('options-modal').classList.remove('hidden'));
$('btn-close-options').addEventListener('click', () => $('options-modal').classList.add('hidden'));
$('btn-quality').addEventListener('click', () => {
  const values = ['Performance', 'Balanced', 'Visual'];
  state.quality = values[(values.indexOf(state.quality) + 1) % values.length];
  $('btn-quality').textContent = 'QUALITY: ' + state.quality;
  save();
});
$('btn-audio').addEventListener('click', () => {
  state.audio = !state.audio;
  $('btn-audio').textContent = 'AUDIO: ' + (state.audio ? 'ON' : 'OFF');
  save();
});
$('btn-back-missions').addEventListener('click', () => showScreen('main-menu'));
$('btn-deploy-mission').addEventListener('click', () => {
  state.mission = missionById(state.selectedMission);
  showScreen('briefing');
});

function renderMissions() {
  const list = $('mission-list');
  list.innerHTML = '';
  missions.forEach(m => {
    const card = document.createElement('button');
    card.className = 'mission-card' + (state.selectedMission === m.id ? ' selected' : '');
    card.innerHTML = '<span class="mission-theater">' + m.theater + '</span><strong>' + m.title + '</strong><p>' + m.description + '</p><small>' + m.objectives.length + ' OBJECTIVES • ' + m.branch.toUpperCase() + ' ENTRY</small>';
    card.addEventListener('click', () => {
      state.selectedMission = m.id;
      state.mission = m;
      if (m.vehicle) setSelectedVehicle(m.vehicle);
      else if (m.id === 'amphibious') setSelectedVehicle('escort');
      else if (m.id === 'armored') setSelectedVehicle('tank');
      else setSelectedVehicle('multirole');
      document.querySelectorAll('.mission-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      $('btn-deploy-mission').disabled = false;
    });
    list.appendChild(card);
  });
  $('btn-deploy-mission').disabled = !state.selectedMission;
}

function renderBriefing() {
  const m = state.mission;
  $('brief-title').textContent = m.title;
  $('brief-theater').textContent = m.theater;
  $('brief-vehicle').textContent = state.vehicle.name;
  $('brief-weather').textContent = state.weather + ' • ' + state.timeOfDay;
  $('brief-content').innerHTML =
    '<p>' + m.description + '</p><h3>MISSION TASKING</h3><ul>' +
    m.objectives.map(o => '<li>' + o + '</li>').join('') +
    '</ul><div class="win-loss"><div><b>SUCCESS</b><p>' + m.win + '</p></div><div><b>FAILURE</b><p>' + m.loss + '</p></div></div>' +
    '<p class="muted">Conditions: ' + state.weather + ' • ' + state.timeOfDay + ' • Start profile: ' + (document.querySelector('input[name="start"]:checked')?.value || 'hot').toUpperCase() + '</p>';
}
$('btn-back-brief').addEventListener('click', () => showScreen('mission-select'));
$('btn-open-hangar-from-brief').addEventListener('click', () => showScreen('hangar'));
$('btn-launch').addEventListener('click', () => showScreen('combat'));

/* ---------------- Procedural vehicle models ---------------- */
function material(color, metalness = 0.35, roughness = 0.55) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness });
}
function addBox(parent, size, pos, mat, rot) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function createVehicle(kind, side = 'friendly') {
  const group = new THREE.Group();
  const friendly = side === 'friendly';
  const bodyMat = material(friendly ? 0x657888 : 0x89745f, 0.5, 0.45);
  const darkMat = material(0x202b34, 0.65, 0.4);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x172f42, metalness: 0.35, roughness: 0.15, transparent: true, opacity: 0.86 });
  const accentMat = material(friendly ? 0x3c91b6 : 0xb85c48, 0.25, 0.65);

  if (kind === 'jet' || kind === 'attack' || kind === 'helo') {
    const isHelo = kind === 'helo';
    const fuselage = new THREE.Mesh(isHelo ? new THREE.CylinderGeometry(0.48, 0.55, 4.6, 18) : new THREE.LatheGeometry([
      new THREE.Vector2(0.08, -3.2), new THREE.Vector2(0.2, -2.9), new THREE.Vector2(0.32, -2.1),
      new THREE.Vector2(0.43, -1.1), new THREE.Vector2(0.46, 0.5), new THREE.Vector2(0.4, 1.8),
      new THREE.Vector2(0.29, 2.9), new THREE.Vector2(0.24, 3.2)
    ], 20), bodyMat);
    fuselage.rotation.x = Math.PI / 2;
    fuselage.position.y = 0.1;
    group.add(fuselage);
    if (!isHelo) {
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.7, 16), bodyMat);
      nose.rotation.x = -Math.PI / 2;
      nose.position.set(0, 0.1, -3.4);
      group.add(nose);
      const wingShape = new THREE.Shape();
      wingShape.moveTo(-0.72, -1.35); wingShape.lineTo(-5.0, -0.05); wingShape.lineTo(-4.45, 1.3);
      wingShape.lineTo(-0.8, 0.78); wingShape.lineTo(0.8, 0.78); wingShape.lineTo(4.45, 1.3);
      wingShape.lineTo(5.0, -0.05); wingShape.lineTo(0.72, -1.35); wingShape.closePath();
      const wing = new THREE.Mesh(new THREE.ExtrudeGeometry(wingShape, { depth: 0.13, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.035, bevelThickness: 0.025 }), bodyMat);
      wing.rotation.x = Math.PI / 2; wing.position.y = -0.04; group.add(wing);
      const flapL = new THREE.Group(), flapR = new THREE.Group();
      addBox(flapL, [1.55, 0.08, 0.34], [0, 0, 0], darkMat);
      addBox(flapR, [1.55, 0.08, 0.34], [0, 0, 0], darkMat);
      flapL.position.set(-2.55, -0.02, 0.78); flapR.position.set(2.55, -0.02, 0.78);
      group.add(flapL, flapR); group.userData.controlSurfaces = [flapL, flapR];
      for (const x of [-3.7, 3.7]) {
        const tipLight = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), new THREE.MeshBasicMaterial({ color: x < 0 ? 0x55aaff : 0xff5544 }));
        tipLight.position.set(x, 0.04, 0.4); group.add(tipLight);
      }
      const seamMat = new THREE.MeshStandardMaterial({ color: 0x354652, metalness: 0.25, roughness: 0.72 });
      for (const x of [-1.7, -0.85, 0.85, 1.7]) {
        const seam = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 1.1), seamMat);
        seam.position.set(x, 0.085, 0.05); group.add(seam);
      }
      addBox(group, [2.7, 0.12, 1.0], [0, 0.15, 2.25], bodyMat);
      addBox(group, [0.14, 0.85, 1.0], [0, 0.55, 2.3], accentMat, [0.15, 0, 0]);
      addBox(group, [1.9, 0.12, 0.7], [0, 0.05, 2.65], bodyMat);
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.47, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
      canopy.scale.set(1.0, 0.75, 1.8);
      canopy.position.set(0, 0.47, -1.25);
      group.add(canopy);
      for (const x of [-0.48, 0.48]) {
        const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.28, 1.7, 14), darkMat);
        engine.rotation.x = Math.PI / 2;
        engine.position.set(x, -0.12, 2.15);
        group.add(engine);
        const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.18, 14), accentMat);
        exhaust.rotation.x = Math.PI / 2;
        exhaust.position.set(x, -0.12, 3.05);
        group.add(exhaust);
      }
      for (const x of [-2.5, 2.5]) {
        const gear = new THREE.Group();
        addBox(gear, [0.08, 0.65, 0.08], [0, -0.35, 0], darkMat);
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 14), darkMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.y = -0.7;
        gear.add(wheel);
        gear.position.set(x, -0.05, 1.0);
        group.add(gear);
      }
    } else {
      addBox(group, [0.22, 0.18, 4.8], [0, 0.1, 2.7], bodyMat);
      const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.53, 16, 12), glassMat);
      cockpit.scale.set(1, 0.9, 1.4);
      cockpit.position.set(0, 0.35, -0.5);
      group.add(cockpit);
      const mast = new THREE.Group();
      addBox(mast, [0.2, 0.12, 8.0], [0, 0, 0], darkMat);
      addBox(mast, [8.0, 0.12, 0.2], [0, 0, 0], darkMat);
      mast.position.y = 1.4;
      group.add(mast);
      const tailRotor = new THREE.Group();
      addBox(tailRotor, [0.1, 1.4, 0.12], [0, 0, 0], darkMat);
      tailRotor.position.set(0, 0.55, 5.0);
      group.add(tailRotor);
      group.userData.rotors = [mast, tailRotor];
    }
    group.userData.kind = kind;
  } else if (kind === 'carrier' || kind === 'ship') {
    const carrier = kind === 'carrier';
    const hullShape = new THREE.Shape();
    const half = carrier ? 10.5 : 5.2;
    const length = carrier ? 28 : 14;
    hullShape.moveTo(-half * 0.62, -length);
    hullShape.lineTo(half * 0.62, -length);
    hullShape.lineTo(half, length * 0.62);
    hullShape.lineTo(half * 0.84, length);
    hullShape.lineTo(-half * 0.84, length);
    hullShape.lineTo(-half, length * 0.62);
    hullShape.closePath();
    const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(hullShape, { depth: carrier ? 2.6 : 1.8, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.35, bevelThickness: 0.25 }), bodyMat);
    hull.rotation.x = Math.PI / 2;
    hull.position.y = -1.3;
    group.add(hull);
    const deck = addBox(group, carrier ? [24, 0.45, 58] : [11, 0.35, 29], [0, 1.65, 0], material(0x343d46, 0.3, 0.82));
    const bridge = addBox(group, carrier ? [5.0, 7.5, 8] : [4.0, 4.0, 6], [carrier ? 7.2 : 1.5, carrier ? 5.6 : 4.5, 4], bodyMat);
    addBox(group, [0.12, 0.1, carrier ? 48 : 21], [0, 1.92, 0], material(0xd6d0bc, 0.05, 0.8));
    for (let i = 0; i < (carrier ? 4 : 2); i++) {
      const mast = new THREE.Group();
      addBox(mast, [0.18, 3.0, 0.18], [0, 1.4, 0], darkMat);
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 18), accentMat);
      dish.position.y = 2.3;
      mast.add(dish);
      mast.position.set((i % 2 ? 1 : -1) * (carrier ? 8 : 3), carrier ? 4.2 : 3.2, -6 + i * 7);
      group.add(mast);
    }
    for (const x of [-1, 1]) {
      const wake = addBox(group, [0.5, 0.07, carrier ? 38 : 18], [x * (carrier ? 10 : 5), -0.2, 0], material(0x6da2b1, 0, 0.9));
      wake.visible = false;
    }
    if (carrier) {
      for (let i = 0; i < 5; i++) {
        const cable = addBox(group, [21, 0.035, 0.07], [0, 1.91, 7 + i * 2.2], material(0xd6d0bc, 0.15, 0.8));
        cable.userData.arrestorVisual = true;
      }
      const launchRail = addBox(group, [1.1, 0.07, 48], [0, 1.94, -1], material(0x8998a1, 0.7, 0.35));
      const shuttle = addBox(group, [2.4, 0.18, 1.6], [0, 2.05, 18], material(0xc6a96b, 0.55, 0.4));
      group.userData.launchRail = launchRail; group.userData.deckShuttle = shuttle;
      const elevator = addBox(group, [6.5, 0.08, 7.5], [-7.6, 1.94, -11], material(0x7b8991, 0.45, 0.6));
      group.userData.elevator = elevator;
    }
    group.userData.kind = carrier ? 'carrier' : 'ship';
    group.userData.deck = deck;
    group.userData.bridge = bridge;
  } else if (kind === 'sub') {
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 20, 24), bodyMat);
    hull.rotation.x = Math.PI / 2;
    group.add(hull);
    addBox(group, [2.5, 2.3, 4.0], [0, 1.1, -1], bodyMat);
    addBox(group, [0.12, 0.8, 1.8], [0, 1.9, -1], darkMat);
    for (const x of [-1, 1]) addBox(group, [3.8, 0.15, 0.35], [x * 1.8, 0, 7.8], bodyMat);
    group.userData.kind = 'sub';
  } else {
    const isTank = kind === 'tank';
    const width = isTank ? 4.4 : 3.8;
    addBox(group, [width, 1.1, 6.5], [0, 0.4, 0], bodyMat);
    for (const x of [-1, 1]) {
      addBox(group, [0.55, 1.0, 6.9], [x * (width / 2), 0, 0], darkMat);
      for (let i = 0; i < 6; i++) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.19, 14), material(0x2c3237, 0.5, 0.7));
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x * (width / 2 + 0.1), -0.18, -2.45 + i * 0.95);
        group.add(wheel);
      }
    }
    const turret = new THREE.Group();
    addBox(turret, [isTank ? 2.6 : 2.1, 0.85, 2.7], [0, 1.1, 0.2], accentMat);
    addBox(turret, [0.24, 0.22, isTank ? 3.7 : 1.5], [0, 1.28, -2.0], darkMat);
    turret.position.y = 0.45;
    group.add(turret);
    group.userData.turret = turret;
    group.userData.kind = kind;
  }
  group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return group;
}

/* ---------------- Hangar / drydock ---------------- */
let hangarRenderer = null;
let hangarScene = null;
let hangarCamera = null;
let hangarControls = null;
let hangarModel = null;
let hangarAnimation = null;
let hangarModuleValues = [];

function initHangar() {
  if (hangarRenderer) {
    updateHangar();
    requestAnimationFrame(animateHangar);
    return;
  }
  const canvas = $('hangar-canvas');
  const rect = canvas.getBoundingClientRect();
  hangarRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  hangarRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  hangarRenderer.setSize(Math.max(320, rect.width), Math.max(240, rect.height), false);
  hangarScene = new THREE.Scene();
  hangarScene.background = new THREE.Color(0x101a27);
  hangarCamera = new THREE.PerspectiveCamera(42, rect.width / rect.height, 0.1, 1000);
  hangarCamera.position.set(10, 7, 12);
  hangarControls = new OrbitControls(hangarCamera, canvas);
  hangarControls.enableDamping = true;
  hangarControls.target.set(0, 0.5, 0);
  hangarScene.add(new THREE.HemisphereLight(0x9cc7ec, 0x202a35, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.0);
  key.position.set(6, 12, 8);
  key.castShadow = true;
  hangarScene.add(key);
  const fill = new THREE.PointLight(0x3b9ad1, 38, 45);
  fill.position.set(-7, 4, -5);
  hangarScene.add(fill);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), material(0x202c38, 0.25, 0.8));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.5;
  hangarScene.add(floor);
  hangarScene.add(new THREE.GridHelper(80, 40, 0x36516a, 0x24394d));
  updateHangar();
  animateHangar();
}

function updateHangar() {
  if (!hangarScene) return;
  state.vehicle = vehicleById(state.selectedVehicle);
  $('hangar-vehicle-name').textContent = state.vehicle.name;
  $('hangar-role').textContent = state.vehicle.role;
  $('hangar-description').textContent = state.vehicle.description;
  $('hangar-vehicle-select').value = state.vehicle.id;
  if (hangarModel) {
    hangarScene.remove(hangarModel);
    hangarModel.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  }
  hangarModel = createVehicle(state.vehicle.kind, 'friendly');
  hangarScene.add(hangarModel);
  const camDistance = state.vehicle.kind === 'carrier' ? 58 : state.vehicle.kind === 'ship' || state.vehicle.kind === 'sub' ? 34 : state.vehicle.branch === 'ground' ? 17 : 13;
  hangarCamera.position.set(camDistance * 0.7, camDistance * 0.42, camDistance * 0.85);
  hangarControls.target.set(0, state.vehicle.kind === 'carrier' ? 1 : 0.3, 0);
  hangarControls.update();
  const box = $('hangar-modules');
  box.innerHTML = '';
  hangarModuleValues = [];
  const current = state.loadout[state.vehicle.id] || [];
  for (let i = 0; i < state.vehicle.slots; i++) {
    const row = document.createElement('label');
    row.className = 'module-row';
    row.innerHTML = '<span>STATION ' + String(i + 1).padStart(2, '0') + '</span><select aria-label="Mission module station ' + (i + 1) + '">' +
      Object.keys(modules).map(name => '<option value="' + name + '"' + ((current[i] || (i === 0 ? 'Fuel module' : 'Clean')) === name ? ' selected' : '') + '>' + name + '</option>').join('') + '</select>';
    const select = row.querySelector('select');
    select.addEventListener('change', () => {
      const values = Array.from(box.querySelectorAll('select')).map(s => s.value);
      state.loadout[state.vehicle.id] = values;
      updateModuleStats();
      save();
    });
    box.appendChild(row);
  }
  updateModuleStats();
}

function updateModuleStats() {
  const values = Array.from($('hangar-modules').querySelectorAll('select')).map(s => s.value);
  const mass = values.reduce((sum, name) => sum + modules[name].weight, 0);
  const drag = values.reduce((sum, name) => sum + modules[name].drag, 0);
  const total = state.vehicle.empty + mass;
  const speed = state.vehicle.speed * (1 - drag * 0.10) * (1 - mass / Math.max(state.vehicle.empty, 1) * 0.06);
  $('module-weight').textContent = fmt(mass) + ' kg';
  $('module-speed').textContent = fmt(speed) + (state.vehicle.branch === 'air' ? ' m/s' : ' km/h');
  $('module-endurance').textContent = (1 + mass / Math.max(state.vehicle.empty, 1) * 0.4).toFixed(2) + 'x';
  $('module-count').textContent = values.filter(v => v !== 'Clean').length + ' / ' + values.length;
  const ratio = state.vehicle.branch === 'air' ? (state.vehicle.thrust / Math.max(total * 9.81, 1)).toFixed(2) : '—';
  $('module-ratio').textContent = ratio;
  state.loadout[state.vehicle.id] = values;
  save();
}

function animateHangar() {
  if (state.screen !== 'hangar' || !hangarRenderer) return;
  hangarAnimation = requestAnimationFrame(animateHangar);
  hangarControls.update();
  if (hangarModel) hangarModel.rotation.y += 0.0018;
  hangarRenderer.render(hangarScene, hangarCamera);
}
$('hangar-vehicle-select').addEventListener('change', e => setSelectedVehicle(e.target.value));
$('btn-back-hangar').addEventListener('click', () => showScreen('main-menu'));
$('btn-deploy-hangar').addEventListener('click', () => {
  state.mission = missionById(state.selectedMission);
  showScreen('briefing');
});
$('hangar-reset').addEventListener('click', () => {
  state.loadout[state.vehicle.id] = [];
  updateHangar();
  save();
});

/* ---------------- Campaign ---------------- */
function renderCampaign() {
  const c = state.campaign;
  $('campaign-credits').textContent = fmt(c.credits);
  $('campaign-territory').textContent = c.territory + ' / 8';
  $('campaign-supplies').textContent = c.supplies;
  $('campaign-losses').textContent = c.losses;
  const list = $('campaign-history');
  list.innerHTML = '';
  if (!c.completed.length) {
    list.innerHTML = '<p class="muted">No campaign operations recorded yet. Deploy a mission to begin.</p>';
  } else {
    c.completed.slice().reverse().forEach(item => {
      const line = document.createElement('div');
      line.className = 'history-item';
      line.textContent = item;
      list.appendChild(line);
    });
  }
}
$('btn-back-campaign').addEventListener('click', () => showScreen('main-menu'));

/* ---------------- Mission editor ---------------- */
function drawEditor() {
  const canvas = $('editor-canvas');
  const rect = canvas.getBoundingClientRect();
  const ctx = canvas.getContext('2d');
  canvas.width = Math.max(600, Math.floor(rect.width * devicePixelRatio));
  canvas.height = Math.max(360, Math.floor(rect.height * devicePixelRatio));
  ctx.scale(devicePixelRatio, devicePixelRatio);
  const w = canvas.width / devicePixelRatio;
  const h = canvas.height / devicePixelRatio;
  ctx.fillStyle = '#0a1724';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#24445b';
  for (let x = 0; x < w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  ctx.fillStyle = 'rgba(39,92,108,.34)';
  ctx.beginPath(); ctx.ellipse(w * 0.56, h * 0.52, w * 0.34, h * 0.31, -0.2, 0, Math.PI * 2); ctx.fill();
  state.editorMarkers.forEach((m, i) => {
    const x = m.x * w, y = m.y * h;
    ctx.fillStyle = m.type === 'hostile' ? '#ef6c61' : m.type === 'friendly' ? '#55b6ec' : '#e9c46a';
    ctx.beginPath();
    if (m.type === 'waypoint') {
      ctx.moveTo(x, y - 8); ctx.lineTo(x + 8, y); ctx.lineTo(x, y + 8); ctx.lineTo(x - 8, y); ctx.closePath();
    } else ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9e9f4';
    ctx.font = '10px monospace';
    ctx.fillText(String(i + 1), x + 10, y - 8);
  });
  ctx.fillStyle = '#9ac7df';
  ctx.font = '11px monospace';
  ctx.fillText('THEATER EDITOR // CLICK TO PLACE A UNIT OR WAYPOINT', 16, 20);
}
$('editor-canvas').addEventListener('click', e => {
  const rect = e.currentTarget.getBoundingClientRect();
  state.editorMarkers.push({ x: clamp((e.clientX - rect.left) / rect.width, 0, 1), y: clamp((e.clientY - rect.top) / rect.height, 0, 1), type: state.selectedEditorTool });
  drawEditor();
});
document.querySelectorAll('[data-editor-tool]').forEach(button => {
  button.addEventListener('click', () => {
    state.selectedEditorTool = button.dataset.editorTool;
    document.querySelectorAll('[data-editor-tool]').forEach(b => b.classList.toggle('selected', b === button));
  });
});
$('btn-editor-clear').addEventListener('click', () => { state.editorMarkers = []; drawEditor(); save(); });
$('btn-editor-save').addEventListener('click', () => {
  save();
  $('editor-status').textContent = 'Scenario saved locally • ' + state.editorMarkers.length + ' markers';
});
$('btn-editor-deploy').addEventListener('click', () => {
  state.mission = { ...missionById(state.selectedMission), title: 'Custom Theater Operation', description: 'Custom scenario generated from the mission editor.', objectives: ['Resolve the placed contacts', 'Protect friendly units'], win: 'Complete the custom objective set.', loss: 'Your vehicle is disabled.', required: Math.max(2, state.editorMarkers.filter(m => m.type === 'hostile').length), branch: 'air' };
  showScreen('combat');
});
$('btn-back-editor').addEventListener('click', () => showScreen('main-menu'));

/* ---------------- World and combat simulation ---------------- */
let combatRenderer = null;
function createCombatWorld() {
  const renderer = new THREE.WebGLRenderer({ canvas: $('combat-canvas'), antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, state.quality === 'Performance' ? 1 : 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = state.quality === 'Visual';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x84b4d4);
  scene.fog = new THREE.Fog(0x84b4d4, 700, 3200);
  const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.2, 7000);
  camera.position.set(0, 14, 36);
  scene.add(new THREE.HemisphereLight(0xb8d8ef, 0x283746, 1.1));
  const sun = new THREE.DirectionalLight(0xfff2d8, 1.6);
  sun.position.set(180, 260, 100);
  sun.castShadow = state.quality === 'Visual';
  scene.add(sun);
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(7000, 7000), material(0x124e68, 0.25, 0.7));
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -2;
  scene.add(ocean);
  const island = new THREE.Mesh(new THREE.CylinderGeometry(260, 295, 20, 56), material(0x52614d, 0, 1));
  island.position.set(0, -8, -260);
  scene.add(island);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(170, 185, 8, 56), material(0x65745a, 0, 1));
  inner.position.set(0, 1, -260);
  scene.add(inner);
  const runway = new THREE.Mesh(new THREE.BoxGeometry(28, 0.25, 260), material(0x343b40, 0, 0.95));
  runway.position.set(-36, 5.2, -260);
  scene.add(runway);
  for (let i = 0; i < 15; i++) {
    const building = new THREE.Mesh(new THREE.BoxGeometry(rand(5, 15), rand(5, 22), rand(5, 15)), material(0x66716a, 0, 0.9));
    building.position.set(rand(-140, 140), 5 + building.geometry.parameters.height / 2, rand(-360, -180));
    scene.add(building);
  }
  const carrier = createVehicle('carrier', 'friendly');
  carrier.scale.setScalar(1);
  carrier.position.set(0, 4, -150);
  scene.add(carrier);
  const escort = createVehicle('ship', 'friendly');
  escort.scale.setScalar(1.3);
  escort.position.set(110, 1, -220);
  scene.add(escort);
  return { renderer, scene, camera, ocean, carrier, escort, sun };
}

function addEntity(c, vehicle, side, x, y, z, label) {
  const mesh = createVehicle(vehicle.kind, side);
  mesh.position.set(x, y, z);
  const scale = vehicle.kind === 'carrier' ? 0.45 : vehicle.kind === 'ship' ? 0.9 : vehicle.kind === 'sub' ? 0.9 : vehicle.branch === 'ground' ? 0.85 : 1.0;
  mesh.scale.multiplyScalar(scale);
  c.scene.add(mesh);
  const entity = { mesh, vehicle, side, label: label || vehicle.name, hp: 100, maxHp: 100, speed: vehicle.speed * 0.35, phase: rand(0, 6), disabled: false };
  c.entities.push(entity);
  return entity;
}

function startCombat() {
  if (state.combat) {
    cancelAnimationFrame(state.combat.animId);
    state.combat.renderer.dispose();
  }
  if (hangarAnimation) cancelAnimationFrame(hangarAnimation);
  state.mission = state.mission || missionById(state.selectedMission);
  state.vehicle = vehicleById(state.selectedVehicle);
  state.keys = {};
  state.eventLog = [];
  state.replay = [];
  state.completedMission = false;
  $('pause-menu').classList.add('hidden');
  $('tactical-map').classList.add('hidden');
  $('command-panel').classList.add('hidden');
  $('radio-log').innerHTML = '';
  $('event-log').innerHTML = '';
  $('hud-status').textContent = 'INITIALIZING';
  const world = createCombatWorld();
  const c = {
    ...world, mission: state.mission, elapsed: 0, waveTimer: 0, wave: 1, score: 0,
    actionCooldown: 0, command: 'ESCORT', weather: state.weather, timeOfDay: state.timeOfDay,
    health: 100, fuel: 100, depth: 0, throttle: 0.55, heading: 0, pitch: 0, roll: 0,
    speed: state.vehicle.speed * 0.62, altitude: state.vehicle.branch === 'air' ? 55 : 3,
    entities: [], player: null, animId: 0, clock: new THREE.Clock(), lastSnapshot: 0, recovered: false
  };
  state.combat = c;
  const posY = state.vehicle.branch === 'air' ? 55 : state.vehicle.branch === 'sea' ? 2 : 3;
  const playerMesh = createVehicle(state.vehicle.kind, 'friendly');
  playerMesh.position.set(0, posY, 70);
  c.scene.add(playerMesh);
  c.player = playerMesh;
  c.playerEntity = { mesh: playerMesh, vehicle: state.vehicle, side: 'player', hp: 100, label: 'PLAYER' };
  if (state.vehicle.branch !== 'air') c.camera.position.set(0, 18, 42);
  const support = [
    ['jet', vehicles[0], -65, 60, 25],
    ['ship', vehicles[4], 115, 1, -180],
    ['tank', vehicles[6], -55, 3, -30],
    ['helo', vehicles[2], 55, 48, 10]
  ];
  support.forEach((s, i) => {
    const v = s[1];
    const clone = { ...v, kind: s[0] };
    addEntity(c, clone, 'friendly', s[2], s[3], s[4], 'ALLY ' + (i + 1));
  });
  const hostileKinds = ['jet', 'jet', 'ship', 'tank', 'helo', 'ifv'];
  for (let i = 0; i < 5; i++) {
    const kind = hostileKinds[i % hostileKinds.length];
    const v = vehicles.find(v => v.kind === kind) || (kind === 'ifv' ? vehicles[7] : vehicles[0]);
    const y = kind === 'jet' || kind === 'helo' ? rand(30, 90) : kind === 'ship' ? 1 : 3;
    addEntity(c, v, 'hostile', rand(-220, 220), y, rand(-520, -270), 'CONTACT ' + (i + 1));
  }
  applyEnvironment();
  const coldStart = document.querySelector('input[name="start"]:checked')?.value === 'cold';
  if (coldStart) {
    radio('SYSTEM', 'Cold-start checklist initiated.');
    setTimeout(() => { if (state.combat && state.screen === 'combat') radio('SYSTEM', 'Power and flight-control checks complete.'); }, 700);
    setTimeout(() => { if (state.combat && state.screen === 'combat') radio('SYSTEM', 'Engine and navigation checks complete.'); }, 1400);
  }
  radio('CONTROL', 'Operations area established. Friendly data link active.');
  radio('WINGMAN', 'Formation joined. Awaiting your command.');
  addEvent('Mission deployed: ' + c.mission.title);
  $('hud-unit').textContent = state.vehicle.name.toUpperCase();
  $('hud-status').textContent = 'ON STATION';
  updateCombat(0);
  animateCombat();
}

function applyEnvironment() {
  if (!state.combat) return;
  const c = state.combat;
  const settings = {
    Clear: { sky: 0x84b4d4, fog: 0x84b4d4, ocean: 0x124e68, far: 3200 },
    Overcast: { sky: 0x667d91, fog: 0x667d91, ocean: 0x194455, far: 2100 },
    Squall: { sky: 0x293947, fog: 0x344653, ocean: 0x0b2c42, far: 1150 }
  };
  const s = settings[state.weather] || settings.Clear;
  c.scene.background.setHex(s.sky);
  c.scene.fog.color.setHex(s.fog);
  c.scene.fog.far = s.far;
  c.ocean.material.color.setHex(s.ocean);
  const night = state.timeOfDay === 'Night';
  const dawn = state.timeOfDay === 'Dawn';
  c.sun.intensity = night ? 0.2 : dawn ? 0.85 : 1.6;
  c.scene.background.multiplyScalar(night ? 0.42 : 1);
  $('weather-label').textContent = state.weather.toUpperCase() + ' / ' + state.timeOfDay.toUpperCase();
}

function cycleEnvironment() {
  const weathers = ['Clear', 'Overcast', 'Squall'];
  const times = ['Day', 'Dawn', 'Dusk', 'Night'];
  if (state.combat) {
    const next = (weathers.indexOf(state.weather) + 1) % weathers.length;
    state.weather = weathers[next];
    const t = (times.indexOf(state.timeOfDay) + 1) % times.length;
    state.timeOfDay = times[t];
    applyEnvironment();
    radio('CONTROL', 'Environmental conditions updated.');
    save();
  }
}

function animateCombat() {
  const c = state.combat;
  if (!c || state.screen !== 'combat') return;
  c.animId = requestAnimationFrame(animateCombat);
  const dt = Math.min(c.clock.getDelta(), 0.04);
  c.elapsed += dt;
  if (state.completedMission || !$('pause-menu').classList.contains('hidden')) {
    c.renderer.render(c.scene, c.camera);
    return;
  }
  updateCombat(dt);
  c.renderer.render(c.scene, c.camera);
}

function updateCombat(dt) {
  const c = state.combat;
  if (!c) return;
  const keys = state.keys;
  const v = c.playerEntity.vehicle;
  const air = v.branch === 'air';
  const sea = v.branch === 'sea';
  const ground = v.branch === 'ground';
  const pitchInput = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  const rollInput = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  const turnInput = (keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0);
  const targetThrottle = keys.ShiftLeft || keys.ShiftRight ? 1 : keys.ControlLeft ? 0.25 : 0.64;
  c.throttle += (targetThrottle - c.throttle) * dt * 0.7;
  const baseSpeed = v.speed;
  const speedGoal = baseSpeed * (0.28 + c.throttle * (air ? 1.2 : 0.7));
  c.speed += (speedGoal - c.speed) * dt * (air ? 0.7 : 0.35);

  if (air) {
    c.pitch += pitchInput * dt * 0.8;
    c.roll += rollInput * dt * 1.1;
    c.pitch *= 1 - dt * 0.8;
    c.roll *= 1 - dt * 0.55;
    c.heading += turnInput * dt * 0.7 + Math.sin(c.roll) * dt * 0.85;
    c.player.rotation.order = 'YXZ';
    c.player.rotation.set(c.pitch, c.heading, -c.roll);
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(c.player.quaternion);
    c.player.position.addScaledVector(forward, c.speed * dt * 0.16);
    const lift = clamp((c.speed - baseSpeed * 0.26) / Math.max(baseSpeed * 0.65, 1), 0, 1) * 7;
    c.player.position.y += (Math.sin(c.pitch) * c.speed * 0.12 + (lift - 3.2) * 0.7 + pitchInput * 2.3) * dt;
    c.player.position.y = clamp(c.player.position.y, 5, 600);
    c.altitude = c.player.position.y;
  } else {
    c.heading += turnInput * dt * (ground ? 0.52 : 0.28);
    c.player.rotation.y = c.heading;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(c.player.quaternion);
    c.player.position.addScaledVector(forward, c.speed * dt * 0.12);
    if (sea) {
      c.player.position.y = 1.6 + Math.sin(c.elapsed * 1.6) * 0.32;
      c.player.rotation.x = Math.sin(c.elapsed * 0.9) * 0.025;
      c.player.rotation.z = Math.sin(c.elapsed * 0.7) * 0.035;
      if (v.kind === 'sub') {
        c.depth += ((keys.KeyV ? 1 : keys.KeyB ? -1 : 0) * 8) * dt;
        c.depth = clamp(c.depth, -100, 0);
        c.player.position.y = 1.6 + c.depth * 0.09;
        $('hud-depth').textContent = Math.abs(Math.round(c.depth)) + ' m';
      }
    } else {
      c.player.position.y = 2.2;
      c.player.rotation.x = pitchInput * 0.015;
      c.player.rotation.z = -turnInput * 0.04;
    }
    c.altitude = sea ? Math.abs(c.depth) : 0;
  }

  if (c.player.position.distanceTo(c.carrier.position) < 58 && air && c.player.position.y < 26 && c.speed < baseSpeed * 0.55 && !c.recovered) {
    c.recovered = true;
    radio('DECK CONTROL', 'Recovery complete. Aircraft secured.');
    addEvent('Carrier recovery completed');
    c.score += 1;
  }

  c.fuel = Math.max(0, c.fuel - dt * (0.012 + c.throttle * 0.025 + (air ? 0.008 : 0)));
  c.actionCooldown = Math.max(0, c.actionCooldown - dt);
  c.waveTimer += dt;
  if (c.waveTimer > 22 && c.entities.filter(e => e.side === 'hostile' && !e.disabled).length < 5 && c.wave < 4) {
    c.waveTimer = 0;
    c.wave++;
    const vEnemy = vehicles[c.wave % 2 === 0 ? 0 : 7];
    addEntity(c, vEnemy, 'hostile', rand(-230, 230), vEnemy.branch === 'air' ? rand(40, 100) : 3, -560, 'CONTACT W' + c.wave);
    radio('CONTROL', 'Additional contact group detected.');
    addEvent('Contact wave ' + c.wave + ' entered the area');
  }

  // AI units follow simple patrol/escort paths, with bounded object counts.
  c.entities.forEach((entity, i) => {
    if (entity.disabled) return;
    entity.phase += dt * 0.5;
    if (entity.side === 'hostile') {
      const offset = new THREE.Vector3(Math.sin(entity.phase) * 16, 0, Math.cos(entity.phase * 0.7) * 14);
      const desired = c.player.position.clone().add(offset);
      desired.y = entity.vehicle.branch === 'air' ? clamp(c.player.position.y + Math.sin(entity.phase) * 20 + 24, 20, 180) : entity.vehicle.branch === 'sea' ? 2 : 2.4;
      const dir = desired.sub(entity.mesh.position).normalize();
      entity.mesh.position.addScaledVector(dir, entity.speed * dt * 0.15);
      entity.mesh.lookAt(c.player.position.x, entity.mesh.position.y, c.player.position.z);
    } else {
      const orbit = new THREE.Vector3(Math.sin(entity.phase + i) * 0.9, 0, Math.cos(entity.phase + i) * 0.9);
      entity.mesh.position.addScaledVector(orbit, dt * (entity.vehicle.branch === 'air' ? 6 : 2));
    }
    if (entity.mesh.userData.rotors) entity.mesh.userData.rotors.forEach(r => { r.rotation.y += dt * 14; });
    if (entity.mesh.userData.turret) entity.mesh.userData.turret.rotation.y = Math.sin(entity.phase) * 0.3;
  });

  // Camera chase with a softer follow response.
  const offset = air ? new THREE.Vector3(0, 8, 26) : sea ? new THREE.Vector3(0, 16, 38) : new THREE.Vector3(0, 8, 21);
  offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), c.heading);
  const desiredCamera = c.player.position.clone().add(offset);
  c.camera.position.lerp(desiredCamera, 1 - Math.pow(0.002, dt));
  c.camera.lookAt(c.player.position.clone().add(new THREE.Vector3(0, air ? 3 : 2, -18)));

  c.ocean.position.x = c.player.position.x;
  c.ocean.position.z = c.player.position.z;
  updateHud();
  if (Math.floor(c.elapsed) > c.lastSnapshot) {
    c.lastSnapshot = Math.floor(c.elapsed);
    state.replay.push({ t: c.elapsed, x: c.player.position.x, y: c.player.position.y, z: c.player.position.z, heading: c.heading, score: c.score });
    if (state.replay.length > 600) state.replay.shift();
  }
  if (c.health <= 0 && !state.completedMission) finishMission(false);
  if (c.score >= c.mission.required && !state.completedMission) finishMission(true);
}

function updateHud() {
  const c = state.combat;
  if (!c) return;
  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(c.player.quaternion);
  const heading = (Math.atan2(forward.x, -forward.z) * 180 / Math.PI + 360) % 360;
  $('hud-speed').textContent = fmt(c.speed * (c.playerEntity.vehicle.branch === 'air' ? 1.94 : 1.94));
  $('hud-altitude').textContent = c.playerEntity.vehicle.branch === 'sea' ? fmt(c.depth * -1) : c.playerEntity.vehicle.branch === 'ground' ? 'GROUND' : fmt(c.altitude * 3.28);
  $('hud-heading').textContent = String(Math.round(heading)).padStart(3, '0');
  $('hud-g').textContent = (1 + Math.abs(c.pitch) * 1.4 + Math.abs(c.roll) * 1.1).toFixed(1);
  $('hud-health').textContent = Math.round(c.health) + '%';
  $('hud-fuel').textContent = Math.round(c.fuel) + '%';
  $('hud-score').parentElement.querySelector('.progress-track i').style.width = (clamp(c.score / c.mission.required, 0, 1) * 100) + '%';
  $('hud-score').textContent = c.score + ' / ' + c.mission.required;
  $('hud-unit').textContent = c.playerEntity.vehicle.name.toUpperCase();
  $('hud-command').textContent = c.command;
  $('wave-label').textContent = 'WAVE ' + c.wave;
}

function fireAction() {
  const c = state.combat;
  if (!c || c.actionCooldown > 0 || state.completedMission) return;
  c.actionCooldown = 1.35;
  let nearest = null;
  let distance = Infinity;
  c.entities.forEach(e => {
    if (e.side !== 'hostile' || e.disabled) return;
    const d = c.player.position.distanceTo(e.mesh.position);
    if (d < distance) { distance = d; nearest = e; }
  });
  if (nearest && distance < 460) {
    nearest.hp -= 34;
    addEvent('Engagement action registered against ' + nearest.label);
    if (nearest.hp <= 0) {
      nearest.disabled = true;
      nearest.mesh.visible = false;
      c.score++;
      radio('WINGMAN', 'Contact neutralized. Good effect.');
      $('hud-status').textContent = 'CONTACT CLEARED';
      setTimeout(() => { if (state.combat) $('hud-status').textContent = 'ON STATION'; }, 1600);
    } else {
      radio('CONTROL', 'Contact status updated.');
    }
  } else {
    radio('SYSTEM', 'No game contact in the current engagement area.');
  }
}

function setCommand(command) {
  if (!state.combat) return;
  state.combat.command = command;
  $('hud-command').textContent = command;
  $('command-panel').classList.add('hidden');
  radio('WINGMAN', 'Command acknowledged: ' + command + '.');
  addEvent('Wingman command: ' + command);
}
document.querySelectorAll('[data-command]').forEach(button => button.addEventListener('click', () => setCommand(button.dataset.command)));

function switchBranch(branch) {
  const c = state.combat;
  if (!c) return;
  const v = vehicles.find(x => x.branch === branch);
  if (!v) return;
  const pos = c.player.position.clone();
  const old = c.player;
  c.scene.remove(old);
  const mesh = createVehicle(v.kind, 'friendly');
  mesh.position.copy(pos);
  mesh.rotation.y = c.heading;
  c.scene.add(mesh);
  c.player = mesh;
  c.playerEntity = { mesh, vehicle: v, side: 'player', hp: c.health, label: 'PLAYER' };
  c.speed = v.speed * (branch === 'air' ? 0.62 : 0.35);
  c.altitude = branch === 'air' ? Math.max(pos.y, 40) : 2;
  if (branch !== 'air') mesh.position.y = 2.5;
  $('hud-unit').textContent = v.name.toUpperCase();
  addEvent('Player switched to ' + v.name);
  radio('CONTROL', 'Vehicle control transferred.');
  updateHud();
}

function drawMap() {
  const canvas = $('map-canvas');
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  canvas.width = 700;
  canvas.height = 500;
  ctx.fillStyle = '#081522';
  ctx.fillRect(0, 0, 700, 500);
  ctx.strokeStyle = '#19344a';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 700; x += 35) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 500); ctx.stroke(); }
  for (let y = 0; y <= 500; y += 35) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(700, y); ctx.stroke(); }
  const c = state.combat;
  const centerX = 350, centerY = 260, scale = 0.5;
  function dot(x, y, color, label) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(centerX + x * scale, centerY + y * scale, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cde4f1';
    ctx.font = '10px monospace';
    ctx.fillText(label, centerX + x * scale + 9, centerY + y * scale - 7);
  }
  dot(c.player.position.x, c.player.position.z, '#62c7ff', 'YOU');
  dot(0, -150, '#6ca6d7', 'CVN');
  c.entities.forEach((e, i) => {
    if (e.disabled || !e.mesh.visible) return;
    dot(e.mesh.position.x, e.mesh.position.z, e.side === 'hostile' ? '#f07167' : '#58a6d5', e.side === 'hostile' ? 'C' + (i + 1) : 'A' + (i + 1));
  });
  ctx.fillStyle = '#8dbbd1';
  ctx.font = '11px monospace';
  ctx.fillText('THEATER PICTURE // GAME CONTACTS', 18, 22);
  ctx.fillText('BLUE: FRIENDLY     RED: HOSTILE     GOLD: OBJECTIVE', 18, 482);
}
function toggleMap() {
  $('tactical-map').classList.toggle('hidden');
  if (!$('tactical-map').classList.contains('hidden')) drawMap();
}
function cycleWeather() { cycleEnvironment(); }

function finishMission(won) {
  state.completedMission = true;
  const c = state.combat;
  if (won) {
    state.campaign.credits += 450;
    state.campaign.territory = Math.min(8, state.campaign.territory + 1);
    state.campaign.supplies = Math.max(0, state.campaign.supplies - 1);
    state.campaign.completed.push(c.mission.title + ' — SUCCESS');
  } else {
    state.campaign.losses++;
    state.campaign.supplies = Math.max(0, state.campaign.supplies - 1);
    state.campaign.completed.push(c.mission.title + ' — ABORTED');
  }
  save();
  $('debrief-title').textContent = won ? 'OPERATION COMPLETE' : 'OPERATION ABORTED';
  $('debrief-result').textContent = won ? c.mission.win : c.mission.loss;
  $('debrief-stats').innerHTML = '<div><span>CONTACTS CLEARED</span><b>' + c.score + '</b></div><div><span>MISSION TIME</span><b>' + fmt(c.elapsed) + ' sec</b></div><div><span>VEHICLE HEALTH</span><b>' + Math.round(c.health) + '%</b></div><div><span>CAMPAIGN CREDITS</span><b>+' + (won ? '450' : '0') + '</b></div>';
  $('debrief-log').innerHTML = state.eventLog.slice(0, 12).map(e => '<div><span>' + e.stamp + '</span> ' + e.message + '</div>').join('');
  $('debrief').classList.remove('hidden');
  radio('CONTROL', won ? 'Mission objectives met. RTB when ready.' : 'Mission terminated. Return to operations.');
}
$('btn-close-debrief').addEventListener('click', () => {
  $('debrief').classList.add('hidden');
  showScreen('main-menu');
});
$('btn-open-replay').addEventListener('click', () => {
  $('debrief').classList.add('hidden');
  $('replay-overlay').classList.remove('hidden');
  drawReplay(1);
});

function drawReplay(progress) {
  const canvas = $('replay-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 720; canvas.height = 360;
  ctx.fillStyle = '#091522'; ctx.fillRect(0, 0, 720, 360);
  ctx.strokeStyle = '#1e3a50';
  for (let x = 0; x < 720; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 360); ctx.stroke(); }
  for (let y = 0; y < 360; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(720, y); ctx.stroke(); }
  if (!state.replay.length) return;
  const max = Math.max(1, Math.floor((state.replay.length - 1) * progress));
  const points = state.replay.slice(0, max + 1);
  const minX = Math.min(...state.replay.map(p => p.x)), maxX = Math.max(...state.replay.map(p => p.x));
  const minZ = Math.min(...state.replay.map(p => p.z)), maxZ = Math.max(...state.replay.map(p => p.z));
  const sx = x => 40 + (x - minX) / Math.max(1, maxX - minX) * 640;
  const sy = z => 35 + (z - minZ) / Math.max(1, maxZ - minZ) * 290;
  ctx.strokeStyle = '#71cfff'; ctx.lineWidth = 2; ctx.beginPath();
  points.forEach((p, i) => { if (i === 0) ctx.moveTo(sx(p.x), sy(p.z)); else ctx.lineTo(sx(p.x), sy(p.z)); });
  ctx.stroke();
  if (points.length) {
    const p = points[points.length - 1];
    ctx.fillStyle = '#f4d06f'; ctx.beginPath(); ctx.arc(sx(p.x), sy(p.z), 6, 0, Math.PI * 2); ctx.fill();
    $('replay-time').textContent = 'T+' + fmt(p.t) + ' SEC • CONTACTS ' + p.score;
  }
}
$('replay-slider').addEventListener('input', e => drawReplay(Number(e.target.value) / 100));
$('btn-close-replay').addEventListener('click', () => $('replay-overlay').classList.add('hidden'));

/* ---------------- Input, pause, resize ---------------- */
function onKeyDown(e) {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  state.keys[e.code] = true;
  if (e.repeat) return;
  if (e.code === 'Escape') {
    $('pause-menu').classList.toggle('hidden');
    $('tactical-map').classList.add('hidden');
    $('command-panel').classList.add('hidden');
  }
  if (e.code === 'KeyM') toggleMap();
  if (e.code === 'KeyP') $('command-panel').classList.toggle('hidden');
  if (e.code === 'KeyF' || e.code === 'Space') fireAction();
  if (e.code === 'KeyT') cycleWeather();
  if (e.code === 'Digit1') switchBranch('air');
  if (e.code === 'Digit2') switchBranch('sea');
  if (e.code === 'Digit3') switchBranch('ground');
  if (e.code === 'KeyL') {
    if (state.combat && state.combat.playerEntity.vehicle.branch === 'air') {
      state.combat.speed *= 1.25;
      radio('DECK CONTROL', 'Launch assist sequence completed.');
      addEvent('Carrier launch assist used');
    }
  }
}
function onKeyUp(e) { state.keys[e.code] = false; }
function onResize() {
  if (hangarRenderer && hangarCamera && state.screen === 'hangar') {
    const rect = $('hangar-canvas').getBoundingClientRect();
    hangarCamera.aspect = rect.width / Math.max(rect.height, 1);
    hangarCamera.updateProjectionMatrix();
    hangarRenderer.setSize(rect.width, rect.height, false);
  }
  const c = state.combat;
  if (c) {
    c.camera.aspect = window.innerWidth / window.innerHeight;
    c.camera.updateProjectionMatrix();
    c.renderer.setSize(window.innerWidth, window.innerHeight);
  }
  if (state.screen === 'editor') drawEditor();
}
window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);
window.addEventListener('resize', onResize);

$('btn-map').addEventListener('click', toggleMap);
$('btn-commands').addEventListener('click', () => $('command-panel').classList.toggle('hidden'));
$('btn-weather').addEventListener('click', cycleWeather);
$('btn-engage').addEventListener('click', fireAction);
$('btn-close-map').addEventListener('click', () => $('tactical-map').classList.add('hidden'));
$('btn-command-close').addEventListener('click', () => $('command-panel').classList.add('hidden'));
$('btn-resume').addEventListener('click', () => $('pause-menu').classList.add('hidden'));
$('btn-rtb').addEventListener('click', () => {
  $('pause-menu').classList.add('hidden');
  if (state.combat) {
    cancelAnimationFrame(state.combat.animId);
    state.combat.renderer.dispose();
    state.combat = null;
  }
  showScreen('main-menu');
});

/* ---------------- Boot ---------------- */
$('btn-quality').textContent = 'QUALITY: ' + state.quality;
$('btn-audio').textContent = 'AUDIO: ' + (state.audio ? 'ON' : 'OFF');
state.vehicle = vehicleById(state.selectedVehicle);
state.mission = missionById(state.selectedMission);
$('hangar-vehicle-select').value = state.vehicle.id;
$('weather-label').textContent = state.weather.toUpperCase() + ' / ' + state.timeOfDay.toUpperCase();
$('btn-deploy-mission').disabled = !state.selectedMission;
console.log('Combined-Arms War Simulator initialized. Select PLAY / DEPLOY to begin.');
