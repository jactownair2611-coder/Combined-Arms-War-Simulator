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
  'Rescue winch': { weight: 190, drag: 0.08, label: 'Rescue hoist and cable assembly' },
  'Survey pod': { weight: 240, drag: 0.10, label: 'Fictional mapping and survey equipment' },
  'Decoy canister': { weight: 130, drag: 0.05, label: 'Fictional defensive visual-effect module' },
  'Training store': { weight: 160, drag: 0.04, label: 'Inert nonfunctional training shape' },
  'Cargo sling': { weight: 210, drag: 0.09, label: 'Utility cargo attachment' },
  'Utility pod': { weight: 140, drag: 0.06, label: 'Utility equipment' },
  'Prism Dart': { weight: 115, drag: 0.025, label: 'Fictional seeker orb payload' },
  'Comet Capsule': { weight: 175, drag: 0.045, label: 'Fictional arcing energy capsule' },
  'Arc Repeater': { weight: 205, drag: 0.06, label: 'Fictional rapid-pulse emitter' },
  'Nova Fan': { weight: 190, drag: 0.055, label: 'Fictional multi-pulse burst pod' },
  'Bastion Turret': { weight: 310, drag: 0.09, label: 'Fictional remote pulse turret' },
  'Aegis Projector': { weight: 165, drag: 0.035, label: 'Fictional short-duration shield projector' },
  'Tidal Pulse': { weight: 225, drag: 0.07, label: 'Fictional maritime pulse charge' },
  'Echo Beacon': { weight: 120, drag: 0.025, label: 'Fictional contact-reveal beacon' }
};

const weaponSpecs = {
  'Prism Dart': { family: 'SEEKER ORB', role: 'Single-target arcade pulse', damage: 36, range: 360, velocity: 220, cooldown: 1.25, ammo: 8, color: 0x70d9ff, branches: ['air','sea','ground'] },
  'Comet Capsule': { family: 'ARC CAPSULE', role: 'Arcing area-effect pulse', damage: 48, range: 230, velocity: 115, cooldown: 2.9, ammo: 5, color: 0xffc46b, branches: ['air','sea','ground'], radius: 24, arc: 15 },
  'Arc Repeater': { family: 'PULSE EMITTER', role: 'Fast single pulse', damage: 12, range: 255, velocity: 390, cooldown: 0.24, ammo: 80, color: 0x9dffc8, branches: ['air','sea','ground'] },
  'Nova Fan': { family: 'BURST POD', role: 'Three-pulse arcade spread', damage: 13, range: 225, velocity: 300, cooldown: 1.15, ammo: 24, color: 0xe6a6ff, branches: ['air','sea','ground'], burst: 3, spread: 0.12 },
  'Bastion Turret': { family: 'REMOTE PULSE TURRET', role: 'Slower heavy pulse', damage: 25, range: 205, velocity: 250, cooldown: 1.5, ammo: 24, color: 0xff927e, branches: ['sea','ground'], radius: 3 },
  'Aegis Projector': { family: 'DEFENSE FIELD', role: 'Briefly blocks environmental wear', damage: 0, range: 0, velocity: 0, cooldown: 8, ammo: 4, color: 0x8ee9ff, branches: ['air','sea','ground'], utility: 'shield' },
  'Tidal Pulse': { family: 'MARITIME PULSE', role: 'Water-only contact pulse', damage: 31, range: 285, velocity: 185, cooldown: 2.1, ammo: 7, color: 0x69baff, branches: ['sea'], radius: 12 },
  'Echo Beacon': { family: 'REVEAL PULSE', role: 'Temporarily highlights game contacts', damage: 0, range: 0, velocity: 0, cooldown: 6, ammo: 5, color: 0x7be4d0, branches: ['sea','air'], utility: 'reveal' }
};
const branchDefaultStores = { air: ['Prism Dart','Arc Repeater'], sea: ['Tidal Pulse','Bastion Turret'], ground: ['Arc Repeater','Bastion Turret'] };
function compatibleHangarItems(vehicle) {
  const support = ['Clean','Fuel module','Sensor module','Rescue winch','Survey pod','Decoy canister','Training store','Cargo sling','Utility pod'];
  return [...support, ...Object.keys(weaponSpecs).filter(n => weaponSpecs[n].branches.includes(vehicle.branch))];
}
function getEquippedGameWeapons(vehicle) {
  const selected = (state.loadout[vehicle.id] || []).filter(n => weaponSpecs[n] && weaponSpecs[n].branches.includes(vehicle.branch));
  return selected.length ? [...new Set(selected)] : [...(branchDefaultStores[vehicle.branch] || ['Prism Dart'])];
}
function gameStorePosition(vehicle, index) {
  if (vehicle.kind === 'carrier' || vehicle.kind === 'ship') return new THREE.Vector3((index % 2 ? 1 : -1) * (vehicle.kind === 'carrier' ? 7.8 : 3.8), 2.1, -8 + index * 4.8);
  if (vehicle.kind === 'sub') return new THREE.Vector3((index % 2 ? 1 : -1) * 1.15, 1.25, -5 + index * 3.2);
  if (vehicle.branch === 'ground') return new THREE.Vector3((index % 2 ? 1 : -1) * 1.45, 1.55, -1.1 + index * 0.8);
  if (vehicle.kind === 'helo') return new THREE.Vector3((index % 2 ? 1 : -1) * 1.2, -0.68, 0.55 + index * 0.25);
  const side = index % 2 === 0 ? -1 : 1;
  const station = Math.floor(index / 2);
  return new THREE.Vector3(side * (2.2 + station * 1.25), -0.38, 0.85 + station * 0.65);
}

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
  // Vehicle-specific silhouette and service-detail pass. These are original,
  // illustrative game assets rather than replicas of real technical drawings.
  const detailMat = material(0x27343c, 0.48, 0.62);
  const panelMat = material(friendly ? 0x8798a2 : 0x9a8067, 0.32, 0.7);
  if (kind === 'jet') {
    // Twin-tail carrier fighter: canted fins, separate stabilators and intake lips.
    for (const x of [-0.82, 0.82]) {
      const fin = addBox(group, [0.12, 1.18, 1.42], [x, 0.72, 2.48], bodyMat, [0.12, 0, x < 0 ? -0.12 : 0.12]);
      fin.rotation.z = x < 0 ? -0.17 : 0.17;
      addBox(group, [0.16, 0.16, 0.38], [x * 1.08, 0.28, 2.0], darkMat);
      const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.27, 0.12, 16), detailMat);
      intake.rotation.x = Math.PI / 2; intake.position.set(x * 0.62, -0.08, 1.25); group.add(intake);
    }
    for (const x of [-1, 1]) {
      const stabilator = addBox(group, [2.2, 0.1, 0.72], [x * 1.25, 0.12, 2.7], panelMat, [0, 0, x * -0.12]);
      stabilator.userData.surface = true;
    }
    addBox(group, [0.18, 0.08, 0.55], [0, 0.22, -2.2], detailMat);
  } else if (kind === 'attack') {
    // Close-support aircraft: broad straight wing, twin booms and high tailplane.
    for (const x of [-1, 1]) {
      addBox(group, [0.22, 0.2, 4.6], [x * 1.75, -0.05, 0.65], bodyMat);
      addBox(group, [0.2, 1.05, 0.24], [x * 1.75, 0.48, 2.5], bodyMat);
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.35, 14), detailMat);
      exhaust.rotation.x = Math.PI / 2; exhaust.position.set(x * 1.75, 0.02, 3.05); group.add(exhaust);
    }
    addBox(group, [4.8, 0.12, 0.72], [0, 0.45, 2.7], panelMat);
    for (const x of [-2.8, 2.8]) addBox(group, [0.22, 0.18, 1.2], [x, -0.03, 1.2], darkMat);
  } else if (kind === 'helo') {
    // Utility helicopter cabin, sliding-door frames, tail boom and landing skids.
    addBox(group, [1.55, 1.35, 2.7], [0, -0.02, 1.15], bodyMat);
    for (const x of [-0.79, 0.79]) {
      addBox(group, [0.035, 0.78, 1.55], [x, 0.15, 1.1], glassMat);
      addBox(group, [0.12, 0.08, 2.7], [x * 1.04, -0.72, 1.1], detailMat);
      addBox(group, [0.12, 0.08, 2.7], [x * 1.04, -0.72, 1.1], detailMat);
      addBox(group, [0.12, 0.12, 5.2], [x * 1.28, -0.95, 0.1], darkMat);
    }
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 3.8, 12), bodyMat);
    boom.rotation.x = -Math.PI / 2; boom.position.set(0, 0.08, 3.85); group.add(boom);
    addBox(group, [1.65, 0.1, 0.72], [0, 0.3, 5.25], bodyMat);
    addBox(group, [0.12, 0.65, 0.75], [0, 0.55, 5.15], accentMat);
  } else if (kind === 'ship') {
    // Escort vessel: raised forecastle, stepped bridge, funnel and deck details.
    addBox(group, [7.8, 0.55, 10.5], [0, 1.25, -7.2], panelMat);
    addBox(group, [3.6, 2.0, 3.8], [0, 3.35, 3.6], bodyMat);
    addBox(group, [2.6, 1.25, 2.5], [0, 4.85, 3.9], panelMat);
    addBox(group, [1.5, 2.1, 1.6], [-1.5, 4.1, -1.5], detailMat);
    for (const x of [-3.2, 3.2]) {
      addBox(group, [0.55, 0.18, 6.2], [x, 1.95, -5], darkMat);
      for (let i = 0; i < 5; i++) addBox(group, [0.16, 0.16, 0.16], [x, 2.2 + i * 0.22, -4.2 + i * 0.8], accentMat);
    }
    for (let i = 0; i < 4; i++) addBox(group, [0.12, 0.12, 0.12], [-0.9 + i * 0.6, 6.0, 3.9], glassMat);
  } else if (kind === 'sub') {
    // Submarine: tapered bow/stern fairings, sail windows and diving-plane tips.
    const bow = new THREE.Mesh(new THREE.SphereGeometry(1.18, 16, 12), bodyMat);
    bow.scale.set(1, 1, 1.9); bow.position.z = -9.3; group.add(bow);
    const stern = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.6, 16), bodyMat);
    stern.rotation.x = Math.PI / 2; stern.position.z = 10.5; group.add(stern);
    addBox(group, [0.16, 0.16, 2.8], [0, 2.35, -1], panelMat);
    for (const x of [-0.55, 0.55]) {
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.2, 8), detailMat);
      scope.position.set(x, 2.75, -1.2); group.add(scope);
      addBox(group, [0.12, 0.1, 2.4], [x * 2.8, 0.1, 7.8], panelMat);
    }
    for (const x of [-1, 1]) addBox(group, [2.6, 0.12, 0.3], [x * 1.4, -0.1, -8.5], darkMat);
  } else if (kind === 'tank') {
    // Heavy tracked silhouette: angled glacis, layered skirts and commander hatch.
    addBox(group, [4.0, 0.35, 2.0], [0, 0.98, -2.35], panelMat, [-0.18, 0, 0]);
    for (const x of [-1, 1]) {
      addBox(group, [0.18, 0.8, 5.7], [x * 2.28, 0.05, 0.1], panelMat);
      for (let i = 0; i < 8; i++) {
        const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), darkMat);
        bolt.position.set(x * 2.39, 0.35, -2.3 + i * 0.66); group.add(bolt);
      }
    }
    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 16), darkMat);
    hatch.position.set(0.65, 1.92, 0.45); group.add(hatch);
    addBox(group, [0.18, 0.2, 0.55], [0, 1.8, -1.7], detailMat);
  } else if (kind === 'ifv') {
    // Infantry carrier: raised troop compartment, rear access door and vision blocks.
    addBox(group, [3.4, 0.9, 3.4], [0, 1.25, 1.1], panelMat);
    addBox(group, [2.3, 1.3, 0.12], [0, 1.15, 3.28], detailMat);
    for (const x of [-1.35, -0.45, 0.45, 1.35]) addBox(group, [0.32, 0.12, 0.12], [x, 1.78, -1.0], glassMat);
    for (const x of [-1, 1]) addBox(group, [0.16, 0.55, 4.7], [x * 2.0, 0.35, 0.5], bodyMat);
  } else if (kind === 'mobile') {
    // Mobile support chassis: cab, equipment shelter and nonfunctional antenna array.
    addBox(group, [2.7, 2.0, 2.4], [0, 1.4, -1.5], glassMat);
    addBox(group, [3.2, 1.6, 3.5], [0, 1.45, 1.55], panelMat);
    addBox(group, [0.14, 3.1, 0.14], [0, 3.7, 1.5], detailMat);
    for (const x of [-0.8, 0, 0.8]) {
      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 1.4, 8), darkMat);
      antenna.position.set(x, 3.8, 1.5); group.add(antenna);
    }
    addBox(group, [2.4, 0.12, 1.4], [0, 2.55, 1.55], bodyMat);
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

function buildGameStoreVisual(name, index, vehicle) {
  const pod = new THREE.Group();
  const colors = { 'Prism Dart':0x55c8ef,'Comet Capsule':0xffb55e,'Arc Repeater':0x83e1a8,'Nova Fan':0xc99be9,'Bastion Turret':0xe58a78,'Aegis Projector':0x79d6ef,'Tidal Pulse':0x5d9fea,'Echo Beacon':0x69d2bf,'Rescue winch':0xb7a77b,'Cargo sling':0x8b785d,'Sensor module':0x4d8296,'Survey pod':0x6f9a9c };
  const mat = material(colors[name] || 0x72818a, 0.45, 0.55);
  const dark = material(0x202b34, 0.65, 0.4);
  if (name === 'Bastion Turret') {
    pod.add(new THREE.Mesh(new THREE.CylinderGeometry(0.48,0.58,0.24,16),dark));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42,14,10),mat); dome.position.y=0.28; pod.add(dome);
    addBox(pod,[0.22,0.2,0.9],[0,0.34,-0.58],mat);
  } else if (name === 'Arc Repeater') {
    addBox(pod,[0.55,0.35,1.05],[0,0,0],mat);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(0.2,0.055,7,12),mat); ring.position.z=-0.55; pod.add(ring);
  } else if (name === 'Aegis Projector') {
    const ring=new THREE.Mesh(new THREE.TorusGeometry(0.42,0.11,8,20),mat); ring.rotation.x=Math.PI/2; pod.add(ring);
    const core=new THREE.Mesh(new THREE.SphereGeometry(0.2,12,10),mat); core.position.y=0.2; pod.add(core);
  } else if (name === 'Nova Fan') {
    for(let k=-1;k<=1;k++){const orb=new THREE.Mesh(new THREE.SphereGeometry(0.18,10,8),mat);orb.position.set(k*0.32,0.1,-0.1);pod.add(orb);}
    addBox(pod,[1.05,0.14,0.42],[0,-0.08,0.2],dark);
  } else if (name === 'Sensor module' || name === 'Survey pod' || name === 'Echo Beacon') {
    const shell=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.3,1.45,12),mat);shell.rotation.x=Math.PI/2;pod.add(shell);
    const lens=new THREE.Mesh(new THREE.SphereGeometry(0.17,10,8),mat);lens.position.z=-0.72;pod.add(lens);
  } else {
    const radius=name==='Comet Capsule'?0.34:0.22;
    const shell=new THREE.Mesh(new THREE.CapsuleGeometry(radius,name==='Comet Capsule'?0.9:0.7,4,9),mat);shell.rotation.x=Math.PI/2;pod.add(shell);
    addBox(pod,[0.42,0.08,0.24],[0,0.16,0.12],dark);
  }
  pod.position.copy(gameStorePosition(vehicle,index));
  pod.userData.storeName=name;
  pod.userData.rotatingEmitter=name==='Bastion Turret';
  return pod;
}
function addHangarMissionModules(model, vehicle) {
  (state.loadout[vehicle.id] || []).forEach((name,index) => { if(name && name!=='Clean') model.add(buildGameStoreVisual(name,index,vehicle)); });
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
  addHangarMissionModules(hangarModel, state.vehicle);
  hangarScene.add(hangarModel);
  const camDistance = state.vehicle.kind === 'carrier' ? 58 : state.vehicle.kind === 'ship' || state.vehicle.kind === 'sub' ? 34 : state.vehicle.branch === 'ground' ? 17 : 13;
  hangarCamera.position.set(camDistance * 0.7, camDistance * 0.42, camDistance * 0.85);
  hangarControls.target.set(0, state.vehicle.kind === 'carrier' ? 1 : 0.3, 0);
  hangarControls.update();
  const box = $('hangar-modules');
  box.innerHTML = '';
  hangarModuleValues = [];
  const current = state.loadout[state.vehicle.id] || [];
  const choices = compatibleHangarItems(state.vehicle);
  const fallback = branchDefaultStores[state.vehicle.branch]?.[0] || 'Prism Dart';
  for (let i = 0; i < state.vehicle.slots; i++) {
    const row = document.createElement('label');
    row.className = 'module-row';
    const selected = choices.includes(current[i]) ? current[i] : (i === 0 ? fallback : 'Clean');
    row.innerHTML = '<span>STATION ' + String(i + 1).padStart(2, '0') + '</span><select aria-label="Fictional game attachment station ' + (i + 1) + '">' +
      choices.map(name => '<option value="' + name + '"' + (selected === name ? ' selected' : '') + '>' + name + '</option>').join('') + '</select>';
    const select = row.querySelector('select');
    select.addEventListener('change', () => {
      const values = Array.from(box.querySelectorAll('select')).map(s => s.value);
      state.loadout[state.vehicle.id] = values;
      updateHangar();
      save();
    });
    box.appendChild(row);
  }
  const guide = $('hangar-weapon-guide');
  if (guide) guide.innerHTML = '<b>FICTIONAL FITTING & USE GUIDE</b><p>1. Choose a numbered station and select a store or support item compatible with the current vehicle branch. 2. The preview socket is a fictional game attachment point; each slot holds one item. 3. Deploy and choose one of your equipped stores from the combat HUD (or press X to cycle). 4. Press C to cycle valid game contacts; the game assists by selecting the nearest eligible contact in the forward play area. 5. Press F or SPACE to activate the selected store. Ammo, cooldown, impact and range values are invented gameplay stats only.</p>';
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
  const weaponList = values.filter(name => weaponSpecs[name]).map(name => {
    const w = weaponSpecs[name];
    return '<div class="weapon-spec-row"><b>' + name + '</b><span>' + w.family + ' • IMPACT ' + w.damage + ' • RANGE ' + (w.range || 'UTILITY') + ' G.U. • SPEED ' + (w.velocity || '—') + ' G.U./S • AMMO ' + w.ammo + '</span><small>' + w.role + ' • cooldown ' + w.cooldown.toFixed(2) + 's • game mass ' + modules[name].weight + ' kg' + (w.radius ? ' • effect radius ' + w.radius + ' G.U.' : '') + '</small></div>';
  }).join('');
  const panel = $('hangar-weapon-specs');
  if (panel) panel.innerHTML = weaponList || '<p class="muted">No fictional payload selected. Choose a game item above to see its invented stats.</p>';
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
  const home = mesh.position.clone();
  const entity = { id: 'unit-' + c.entities.length, mesh, vehicle, side, label: label || vehicle.name, hp: 100, maxHp: 100, speed: vehicle.speed * 0.35, phase: rand(0, 6), disabled: false, home,
    route: [new THREE.Vector3(x + rand(-55, 55), y, z + rand(-70, 70)), new THREE.Vector3(x + rand(-85, 85), y, z + rand(-110, 110))], routeIndex: 0, command: side === 'friendly' ? 'ESCORT' : 'PATROL' };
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
    actionCooldown: 0, weaponCooldown: 0, weaponAmmo: {}, activeWeapon: null, selectedTargetId: null, projectiles: [], shieldTimer: 0, revealTimer: 0, revealMarkers: [], command: 'ESCORT', weather: state.weather, timeOfDay: state.timeOfDay,
    health: 100, fuel: 100, depth: 0, targetDepth: 0, depthVelocity: 0, throttle: 0.55, heading: 0, pitch: 0, roll: 0, verticalSpeed: 0, yawRate: 0,
    speed: state.vehicle.speed * 0.62, altitude: state.vehicle.branch === 'air' ? 55 : 3,
    components: { propulsion: 100, controls: 100, structure: 100, power: 100 }, damageClock: 0, damageSmoke: null,
    entities: [], player: null, animId: 0, clock: new THREE.Clock(), lastSnapshot: 0, recovered: false,
    catapultState: 'idle', catapultTimer: 0, arrestorState: 'idle', sonarCooldown: 0, beaconFound: false, rescueComplete: false, sonarRings: [], replayTimer: 0, beaconPosition: null
  };
  state.combat = c;
  const posY = state.vehicle.branch === 'air' ? 55 : state.vehicle.branch === 'sea' ? 2 : 3;
  const playerMesh = createVehicle(state.vehicle.kind, 'friendly');
  getEquippedGameWeapons(state.vehicle).forEach((name, index) => playerMesh.add(buildGameStoreVisual(name, index, state.vehicle)));
  const carrierDeckStart = state.mission.id === 'carrier' && state.vehicle.branch === 'air';
  playerMesh.position.set(0, carrierDeckStart ? 7.7 : (state.mission.id === 'undersea' ? -2.5 : posY), carrierDeckStart ? -126 : 70);
  if (carrierDeckStart) { c.speed = 0; c.catapultState = 'ready'; }
  c.scene.add(playerMesh);
  c.player = playerMesh;
  c.playerEntity = { id: 'player', mesh: playerMesh, vehicle: state.vehicle, side: 'player', hp: 100, label: 'PLAYER' };
  if (state.mission.id === 'undersea') {
    c.beaconPosition = new THREE.Vector3(80, -2, -225);
    const beacon = new THREE.Group();
    const beaconRing = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.22, 8, 32), new THREE.MeshBasicMaterial({ color: 0x70e5d2 }));
    beaconRing.rotation.x = Math.PI / 2; beacon.add(beaconRing);
    const beaconLight = new THREE.PointLight(0x55ddcc, 3, 70); beaconLight.position.y = 4; beacon.add(beaconLight);
    beacon.position.copy(c.beaconPosition); beacon.visible = false; c.beaconMarker = beacon; c.scene.add(beacon);
  }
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
  const hostileKinds = state.mission.id === 'undersea' ? [] : ['jet', 'jet', 'ship', 'tank', 'helo', 'ifv'];
  for (let i = 0; i < (state.mission.id === 'undersea' ? 0 : 5); i++) {
    const kind = hostileKinds[i % hostileKinds.length];
    const v = vehicles.find(v => v.kind === kind) || (kind === 'ifv' ? vehicles[7] : vehicles[0]);
    const y = kind === 'jet' || kind === 'helo' ? rand(30, 90) : kind === 'ship' ? 1 : 3;
    addEntity(c, v, 'hostile', rand(-220, 220), y, rand(-520, -270), 'CONTACT ' + (i + 1));
  }
  setupWeaponControls();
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
  recordReplayFrame(c);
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

function moduleMass(vehicle) {
  const modulesForVehicle = state.loadout[vehicle.id] || [];
  return modulesForVehicle.reduce((sum, name) => sum + (modules[name]?.weight || 0), 0);
}

function updateAirframePhysics(c, dt, pitchInput, rollInput, turnInput) {
  const vehicle = c.playerEntity.vehicle;
  const massFactor = 1 + moduleMass(vehicle) / Math.max(vehicle.empty, 1) * 0.45;
  const controlAuthority = c.components.controls / 100;
  const propulsion = c.components.propulsion / 100;
  const throttleForce = (1.7 + c.throttle * 7.2) * propulsion / massFactor;
  const drag = 0.00010 * c.speed * c.speed + 0.4 + Math.abs(c.roll) * 1.7;
  c.speed = clamp(c.speed + (throttleForce - drag) * dt, 0, vehicle.speed * 1.25);
  c.pitch = clamp(c.pitch + pitchInput * dt * 0.62 * controlAuthority - c.pitch * dt * 0.58, -0.72, 0.72);
  c.roll = clamp(c.roll + rollInput * dt * 1.15 * controlAuthority - c.roll * dt * 0.42, -1.05, 1.05);
  c.heading += (turnInput * 0.48 + Math.sin(c.roll) * 0.36) * controlAuthority * dt;
  const relativeSpeed = c.speed / Math.max(vehicle.speed, 1);
  const liftFraction = clamp((relativeSpeed - 0.13) / 0.62, 0, 1.12);
  c.stall = relativeSpeed < 0.28;
  const liftAccel = liftFraction * 10.4 - 9.4 + Math.sin(c.pitch) * c.speed * 0.012;
  c.verticalSpeed += (liftAccel + pitchInput * 3.5 * controlAuthority) * dt;
  if (c.stall) c.verticalSpeed -= 3.2 * dt;
  c.verticalSpeed *= 1 - dt * 0.16;
  const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), c.heading);
  c.player.position.addScaledVector(forward, c.speed * dt * 0.15);
  c.player.position.y = clamp(c.player.position.y + c.verticalSpeed * dt, -8, 1100);
  c.altitude = c.player.position.y;
  c.player.rotation.order = 'YXZ';
  c.player.rotation.set(c.pitch, c.heading, -c.roll);
  if (c.player.userData.controlSurfaces) c.player.userData.controlSurfaces.forEach(surface => { surface.rotation.x = pitchInput * 0.14; });
  if (c.player.userData.rotors) c.player.userData.rotors.forEach(r => { r.rotation.y += dt * (c.throttle * 18 + 4); });
}

function updateHelicopterPhysics(c, dt, pitchInput, rollInput, turnInput) {
  const vehicle = c.playerEntity.vehicle;
  const propulsion = c.components.propulsion / 100;
  c.speed += ((vehicle.speed * c.throttle * propulsion) - c.speed) * dt * 0.16;
  c.speed = Math.max(0, c.speed - (0.0014 * c.speed * c.speed + 0.04) * dt);
  c.pitch = clamp(c.pitch + pitchInput * dt * 0.5 - c.pitch * dt * 0.6, -0.48, 0.48);
  c.roll = clamp(c.roll + rollInput * dt * 0.7 - c.roll * dt * 0.7, -0.55, 0.55);
  c.heading += turnInput * dt * 0.42;
  c.verticalSpeed += ((state.keys.KeyR ? 5.5 : 0) - (state.keys.KeyC ? 5.5 : 0) - c.verticalSpeed * 1.8) * dt;
  const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), c.heading);
  c.player.position.addScaledVector(forward, c.speed * dt * 0.13);
  c.player.position.x += Math.sin(c.roll) * c.speed * dt * 0.035;
  c.player.position.y = clamp(c.player.position.y + c.verticalSpeed * dt, 3, 300);
  c.altitude = c.player.position.y;
  c.player.rotation.set(c.pitch, c.heading, -c.roll);
  if (c.player.userData.rotors) c.player.userData.rotors.forEach(r => { r.rotation.y += dt * (15 + c.throttle * 9); });
}

function updateSurfaceShipPhysics(c, dt, turnInput) {
  const vehicle = c.playerEntity.vehicle;
  const propulsion = c.components.propulsion / 100;
  const throttleTarget = vehicle.speed * c.throttle * propulsion;
  c.speed += (throttleTarget - c.speed) * dt * 0.22;
  c.speed = Math.max(0, c.speed - (0.0018 * c.speed * c.speed + 0.1) * dt);
  const turnAccel = turnInput * (0.12 + c.speed / Math.max(vehicle.speed, 1) * 0.22) - c.yawRate * 0.75;
  c.yawRate += turnAccel * dt;
  c.heading += c.yawRate * dt;
  const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), c.heading);
  c.player.position.addScaledVector(forward, c.speed * dt * 0.12);
  const seaState = state.weather === 'Squall' ? 1.7 : state.weather === 'Overcast' ? 1.15 : 0.65;
  const wave = c.elapsed * (state.weather === 'Squall' ? 2.1 : 1.1);
  c.player.position.y = 1.5 + Math.sin(wave + c.player.position.z * 0.025) * 0.42 * seaState;
  c.player.rotation.set(Math.sin(wave * 0.7) * 0.025 * seaState, c.heading, Math.sin(wave + c.player.position.x * 0.02) * 0.055 * seaState);
}

function updateSubmarinePhysics(c, dt, turnInput) {
  const vehicle = c.playerEntity.vehicle;
  const throttleTarget = vehicle.speed * c.throttle * (c.components.propulsion / 100);
  c.speed += (throttleTarget - c.speed) * dt * 0.16;
  c.speed = Math.max(0, c.speed - (0.001 * c.speed * c.speed + 0.035) * dt);
  c.yawRate += (turnInput * 0.09 - c.yawRate * 0.65) * dt;
  c.heading += c.yawRate * dt;
  const diveInput = (state.keys.KeyV ? 1 : 0) - (state.keys.KeyB ? 1 : 0);
  c.targetDepth = clamp(c.targetDepth + diveInput * dt * 5.5, 0, 180);
  c.depthVelocity += ((c.targetDepth - c.depth) * 0.72 - c.depthVelocity * 1.35) * dt;
  c.depth = clamp(c.depth + c.depthVelocity * dt, 0, 180);
  const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), c.heading);
  c.player.position.addScaledVector(forward, c.speed * dt * 0.12);
  c.player.position.y = 1.4 - c.depth * 0.09;
  c.player.rotation.set(c.depthVelocity * 0.008, c.heading, Math.sin(c.elapsed * 0.5) * 0.018);
  c.altitude = c.depth;
}

function updateTrackedPhysics(c, dt, turnInput, pitchInput) {
  const vehicle = c.playerEntity.vehicle;
  const target = vehicle.speed * c.throttle * (c.components.propulsion / 100);
  c.speed += (target - c.speed) * dt * 0.48;
  c.speed = Math.max(0, c.speed - (0.0022 * c.speed * c.speed + 0.2) * dt);
  c.yawRate += (turnInput * 0.3 - c.yawRate * 1.5) * dt;
  c.heading += c.yawRate * dt;
  const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), c.heading);
  c.player.position.addScaledVector(forward, c.speed * dt * 0.11);
  c.player.position.y = 2.0 + Math.sin(c.elapsed * 5) * 0.08;
  c.player.rotation.set(pitchInput * 0.025, c.heading, -c.yawRate * 0.08);
  if (c.player.userData.turret) c.player.userData.turret.rotation.y += dt * 0.12;
}

function beginDeckLaunch() {
  const c = state.combat;
  if (!c || c.playerEntity.vehicle.branch !== 'air') {
    radio('DECK CONTROL', 'Select an aircraft before requesting deck operations.');
    return;
  }
  if (c.catapultState === 'ready' && Math.abs(c.player.position.z - c.carrier.position.z) < 34 && Math.abs(c.player.position.x) < 10) {
    c.catapultState = 'tension';
    c.catapultTimer = 0;
    c.speed = 0;
    radio('DECK CONTROL', 'Launch shuttle engaged. Game launch sequence armed.');
    addEvent('Carrier launch sequence started');
  } else if (c.catapultState === 'airborne') {
    radio('DECK CONTROL', 'Aircraft clear of the deck. Recovery is available in the marked deck zone.');
  } else {
    radio('DECK CONTROL', 'Move to the carrier deck launch marker to use deck operations.');
  }
}

function updateCarrierOperations(c, dt) {
  if (c.catapultState === 'tension') {
    c.catapultTimer += dt;
    c.player.position.set(0, 7.7, -126);
    c.speed = 0;
    if (c.catapultTimer > 1.0) {
      c.catapultState = 'run';
      c.catapultTimer = 0;
      radio('DECK CONTROL', 'Deck shuttle moving.');
    }
  } else if (c.catapultState === 'run') {
    c.catapultTimer += dt;
    c.speed = Math.min(c.playerEntity.vehicle.speed * 0.76, c.speed + dt * 105);
    c.player.position.z -= c.speed * dt * 0.15;
    c.player.position.y = 7.7;
    if (c.carrier.userData.deckShuttle) c.carrier.userData.deckShuttle.position.z = c.player.position.z - c.carrier.position.z;
    if (c.catapultTimer > 2.2 || c.player.position.z < -178) {
      c.catapultState = 'airborne';
      c.verticalSpeed = 2.8;
      c.player.position.y = 8.5;
      radio('DECK CONTROL', 'Launch complete. Aircraft clear of the deck.');
      addEvent('Aircraft launched from carrier');
    }
  }
  if (c.catapultState === 'airborne' && c.arrestorState !== 'engaged' && c.playerEntity.vehicle.branch === 'air') {
    const deckY = c.carrier.position.y + 3.7;
    const withinDeck = Math.abs(c.player.position.x) < 9 && c.player.position.z > c.carrier.position.z - 29 && c.player.position.z < c.carrier.position.z + 29;
    const gentleArrival = Math.abs(c.player.position.y - deckY) < 4.5 && c.speed < c.playerEntity.vehicle.speed * 0.72 && c.verticalSpeed < 1.5;
    if (withinDeck && gentleArrival) {
      c.arrestorState = 'engaged';
      c.verticalSpeed = 0;
      c.player.position.y = deckY;
      radio('DECK CONTROL', 'Recovery cable captured. Game arrestor system engaged.');
      addEvent('Carrier recovery cable engaged');
    }
  }
  if (c.arrestorState === 'engaged') {
    c.speed = Math.max(0, c.speed - dt * 110);
    c.player.position.y = c.carrier.position.y + 3.7;
    c.player.position.x += (0 - c.player.position.x) * dt * 1.5;
    if (c.speed < 2.5 && !c.recovered) {
      c.recovered = true;
      c.catapultState = 'recovered';
      radio('DECK CONTROL', 'Aircraft secured on deck. Recovery complete.');
      addEvent('Carrier recovery complete');
    }
  }
}

function ensureDamageVisual(c) {
  if (c.damageSmoke) return;
  const group = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.32 + i * 0.06, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x39434a, transparent: true, opacity: 0.18, roughness: 1 }));
    puff.position.set(rand(-0.45, 0.45), 0.3 + i * 0.33, 1.6 + rand(-0.3, 0.3));
    group.add(puff);
  }
  group.visible = false;
  c.player.add(group);
  c.damageSmoke = group;
}

function applySystemWear(c, amount, reason) {
  const keys = Object.keys(c.components).filter(key => c.components[key] > 8);
  if (!keys.length) return;
  const key = keys[Math.floor(Math.random() * keys.length)];
  c.components[key] = Math.max(0, c.components[key] - amount);
  c.health = (c.components.propulsion + c.components.controls + c.components.structure + c.components.power) / 4;
  ensureDamageVisual(c);
  c.damageSmoke.visible = true;
  addEvent('Environmental stress affected ' + key + ' subsystem');
  radio('SYSTEM', reason || 'A subsystem condition warning has been recorded.');
}

function updateCarrierMotion(c) {
  const amplitude = state.weather === 'Squall' ? 1.6 : state.weather === 'Overcast' ? 1.0 : 0.55;
  c.carrier.position.y = 4 + Math.sin(c.elapsed * 0.72) * 0.24 * amplitude;
  c.carrier.rotation.x = Math.sin(c.elapsed * 0.61) * 0.009 * amplitude;
  c.carrier.rotation.z = Math.sin(c.elapsed * 0.49) * 0.014 * amplitude;
}

function updateDamageSystem(c, dt) {
  if (c.shieldTimer > 0) { c.damageClock += dt; return; }
  c.damageClock += dt;
  const rough = state.weather === 'Squall' ? 1 : state.weather === 'Overcast' ? 0.35 : 0;
  if (rough && c.damageClock > 18 && Math.random() < dt * rough * 0.025) {
    c.damageClock = 0;
    applySystemWear(c, rand(5, 11), 'Rough environmental conditions. Review vehicle condition.');
  }
  if (c.damageSmoke) {
    c.damageSmoke.children.forEach((puff, i) => {
      puff.position.y = 0.3 + i * 0.33 + Math.sin(c.elapsed * 1.7 + i) * 0.12;
      puff.material.opacity = 0.12 + (Math.sin(c.elapsed + i) + 1) * 0.035;
    });
  }
}

function updateAutonomousUnits(c, dt) {
  c.entities.forEach((entity, index) => {
    if (entity.disabled) return;
    entity.phase += dt * 0.4;
    let target;
    if (entity.side === 'friendly' && c.command === 'ESCORT') {
      const offset = new THREE.Vector3(Math.sin(index * 2.1) * 52, entity.vehicle.branch === 'air' ? 18 : 0, Math.cos(index * 2.1) * 46);
      target = c.player.position.clone().add(offset);
    } else if (entity.side === 'friendly' && c.command === 'RETURN') {
      target = new THREE.Vector3(c.carrier.position.x, entity.vehicle.branch === 'air' ? 24 : 1.5, c.carrier.position.z + 45);
    } else if (entity.side === 'friendly' && c.command === 'HOLD') {
      target = entity.home.clone();
    } else {
      target = entity.route[entity.routeIndex].clone();
      if (entity.mesh.position.distanceTo(target) < 24) entity.routeIndex = (entity.routeIndex + 1) % entity.route.length;
    }
    const separation = new THREE.Vector3();
    c.entities.forEach(other => {
      if (other === entity || other.disabled) return;
      const delta = entity.mesh.position.clone().sub(other.mesh.position);
      const d = delta.length();
      if (d > 0.1 && d < 22) separation.add(delta.normalize().multiplyScalar((22 - d) / 22));
    });
    const islandAvoid = new THREE.Vector3(entity.mesh.position.x, 0, entity.mesh.position.z + 260);
    if (islandAvoid.length() < 285) separation.add(new THREE.Vector3(Math.sign(entity.mesh.position.x || 1), 0, 0).multiplyScalar(1.8));
    target.add(separation.multiplyScalar(30));
    const delta = target.sub(entity.mesh.position);
    const distance = delta.length();
    if (distance > 0.01) {
      const desiredSpeed = entity.speed * (entity.side === 'friendly' && c.command === 'HOLD' ? 0.15 : 0.48);
      entity.mesh.position.addScaledVector(delta.normalize(), Math.min(distance, desiredSpeed * dt));
      entity.mesh.lookAt(entity.mesh.position.clone().add(delta));
      if (entity.vehicle.branch === 'air') entity.mesh.rotation.z = Math.sin(entity.phase) * 0.035;
    }
    if (entity.mesh.userData.rotors) entity.mesh.userData.rotors.forEach(r => { r.rotation.y += dt * 12; });
    if (entity.mesh.userData.turret) entity.mesh.userData.turret.rotation.y = Math.sin(entity.phase) * 0.18;
  });
}

function sonarSearch() {
  const c = state.combat;
  if (!c || c.mission.id !== 'undersea' || c.sonarCooldown > 0) {
    if (c) radio('SYSTEM', 'No search locator tasking is active.');
    return;
  }
  c.sonarCooldown = 2.5;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 8, 48), new THREE.MeshBasicMaterial({ color: 0x75daca, transparent: true, opacity: 0.72 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.copy(c.player.position);
  c.scene.add(ring);
  c.sonarRings.push({ mesh: ring, age: 0 });
  radio('SEARCH', 'Broadband game locator pulse transmitted.');
  const distance = c.beaconPosition ? c.player.position.distanceTo(c.beaconPosition) : Infinity;
  if (!c.beaconFound && distance < 360) {
    c.beaconFound = true;
    c.beaconMarker.visible = true;
    c.score = 1;
    radio('SEARCH', 'Emergency locator confirmed. Rescue marker added to the theater picture.');
    addEvent('Emergency beacon located');
  } else if (c.beaconFound && c.playerEntity.vehicle.id === 'lift' && distance < 105) {
    c.rescueComplete = true;
    c.score = 2;
    radio('RESCUE', 'Crew transfer complete. Search-and-rescue objective secured.');
    addEvent('Rescue transfer completed');
    finishMission(true);
  } else if (c.beaconFound) {
    radio('SEARCH', 'Beacon location retained. Transfer to the utility helicopter and approach the marker.');
  } else {
    radio('SEARCH', 'No locator match in this search sector. Continue the broad-area sweep.');
  }
}

function recordReplayFrame(c) {
  const units = [{ id: 'player', position: c.player.position.toArray(), quaternion: c.player.quaternion.toArray(), visible: true }];
  c.entities.forEach(entity => units.push({ id: entity.id, position: entity.mesh.position.toArray(), quaternion: entity.mesh.quaternion.toArray(), visible: entity.mesh.visible && !entity.disabled }));
  state.replay.push({ t: c.elapsed, score: c.score, units });
  if (state.replay.length > 900) state.replay.shift();
}

function updateCombat(dt) {
  const c = state.combat;
  if (!c || state.completedMission) return;
  const keys = state.keys;
  const vehicle = c.playerEntity.vehicle;
  const branch = vehicle.branch;
  const pitchInput = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  const rollInput = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  const turnInput = (keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0);
  const throttleTarget = keys.ShiftLeft || keys.ShiftRight ? 1 : keys.ControlLeft || keys.ControlRight ? 0.22 : 0.58;
  c.throttle += (throttleTarget - c.throttle) * dt * 0.65;
  c.sonarCooldown = Math.max(0, c.sonarCooldown - dt);
  c.actionCooldown = Math.max(0, c.actionCooldown - dt);
  c.weaponCooldown = Math.max(0, c.weaponCooldown - dt);
  c.shieldTimer = Math.max(0, c.shieldTimer - dt);
  c.revealTimer = Math.max(0, c.revealTimer - dt);
  if (c.revealTimer > 0) {
    (c.revealMarkers || []).forEach(marker => {
      const entity = c.entities.find(e => e.id === marker.entityId);
      if (entity && !entity.disabled) { marker.mesh.position.copy(entity.mesh.position); marker.mesh.position.y += 3; marker.mesh.visible = true; }
      else marker.mesh.visible = false;
    });
  } else clearRevealMarkers(c);
  c.player.children.forEach(mount => {
    if (!mount.userData?.rotatingEmitter) return;
    const target = c.entities.find(e => e.id === c.selectedTargetId && !e.disabled);
    if (target) {
      const d = target.mesh.position.clone().sub(c.player.position);
      mount.rotation.y = Math.atan2(d.x, -d.z) - c.player.rotation.y;
    } else mount.rotation.y += dt * 0.55;
  });
  updateArcadeProjectiles(c, dt);
  if (c.shieldVisual) {
    c.shieldVisual.position.copy(c.player.position);
    c.shieldVisual.visible = c.shieldTimer > 0;
    if (c.shieldTimer <= 0) { c.scene.remove(c.shieldVisual); c.shieldVisual.geometry.dispose(); c.shieldVisual.material.dispose(); c.shieldVisual = null; }
  }

  const deckSequence = c.catapultState === 'tension' || c.catapultState === 'run';
  if (branch === 'air' && vehicle.kind === 'helo') {
    updateHelicopterPhysics(c, dt, pitchInput, rollInput, turnInput);
  } else if (branch === 'air' && !deckSequence && !(c.catapultState === 'ready' && c.mission.id === 'carrier' && !c.recovered)) {
    updateAirframePhysics(c, dt, pitchInput, rollInput, turnInput);
  } else if (branch === 'sea' && vehicle.kind === 'sub') {
    updateSubmarinePhysics(c, dt, turnInput);
  } else if (branch === 'sea') {
    updateSurfaceShipPhysics(c, dt, turnInput);
  } else if (branch === 'ground') {
    updateTrackedPhysics(c, dt, turnInput, pitchInput);
  }

  updateCarrierMotion(c);
  updateCarrierOperations(c, dt);
  updateAutonomousUnits(c, dt);
  updateDamageSystem(c, dt);
  c.fuel = Math.max(0, c.fuel - dt * (0.004 + c.throttle * 0.015 + (branch === 'air' ? 0.007 : 0)));
  c.waveTimer += dt;
  if (c.waveTimer > 28 && c.entities.filter(e => e.side === 'hostile' && !e.disabled).length < 5 && c.wave < 4 && c.mission.id !== 'undersea') {
    c.waveTimer = 0;
    c.wave++;
    const vEnemy = vehicles[c.wave % 2 === 0 ? 0 : 7];
    addEntity(c, vEnemy, 'hostile', rand(-230, 230), vEnemy.branch === 'air' ? rand(40, 100) : 3, rand(-560, -430), 'CONTACT W' + c.wave);
    radio('CONTROL', 'Additional game contact group entered the theater.');
    addEvent('Contact wave ' + c.wave + ' entered the area');
  }
  c.sonarRings.forEach(pulse => {
    pulse.age += dt;
    pulse.mesh.scale.setScalar(1 + pulse.age * 15);
    pulse.mesh.material.opacity = Math.max(0, 0.72 - pulse.age * 0.38);
  });
  c.sonarRings = c.sonarRings.filter(pulse => {
    if (pulse.age > 1.8) { c.scene.remove(pulse.mesh); pulse.mesh.geometry.dispose(); pulse.mesh.material.dispose(); return false; }
    return true;
  });

  const air = branch === 'air';
  const sea = branch === 'sea';
  const offset = air ? new THREE.Vector3(0, 8, 26) : sea ? new THREE.Vector3(0, 16, 38) : new THREE.Vector3(0, 8, 21);
  offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), c.heading);
  c.camera.position.lerp(c.player.position.clone().add(offset), 1 - Math.pow(0.002, dt));
  c.camera.lookAt(c.player.position.clone().add(new THREE.Vector3(0, air ? 3 : 2, -18)));
  c.ocean.position.x = c.player.position.x;
  c.ocean.position.z = c.player.position.z;
  updateHud();

  c.replayTimer += dt;
  if (c.replayTimer >= 0.2) {
    c.replayTimer = 0;
    recordReplayFrame(c);
  }
  if (c.health <= 0) finishMission(false);
  if (c.score >= c.mission.required) finishMission(true);
}

function updateHud() {
  const c = state.combat;
  if (!c) return;
  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(c.player.quaternion);
  const heading = (Math.atan2(forward.x, -forward.z) * 180 / Math.PI + 360) % 360;
  $('hud-speed').textContent = fmt(c.speed * (c.playerEntity.vehicle.branch === 'air' ? 1.94 : 1.94));
  $('hud-altitude').textContent = c.playerEntity.vehicle.kind === 'sub' ? fmt(c.depth) : c.playerEntity.vehicle.branch === 'sea' ? 'SURFACE' : c.playerEntity.vehicle.branch === 'ground' ? 'GROUND' : fmt(c.altitude * 3.28);
  $('hud-depth').textContent = c.playerEntity.vehicle.kind === 'sub' ? 'DEPTH ' + Math.round(c.depth) + ' m' : 'SURFACE / ALTITUDE';
  $('hud-heading').textContent = String(Math.round(heading)).padStart(3, '0');
  $('hud-g').textContent = (1 + Math.abs(c.pitch) * 1.4 + Math.abs(c.roll) * 1.1).toFixed(1);
  $('hud-health').textContent = Math.round(c.health) + '%';
  const componentBox = $('component-status');
  if (componentBox) componentBox.innerHTML = Object.entries(c.components).map(([name, value]) => '<div><span>' + name.toUpperCase() + '</span><b>' + Math.round(value) + '%</b><i><em style="width:' + value + '%"></em></i></div>').join('');
  $('hud-fuel').textContent = Math.round(c.fuel) + '%';
  $('hud-score').parentElement.querySelector('.progress-track i').style.width = (clamp(c.score / c.mission.required, 0, 1) * 100) + '%';
  $('hud-score').textContent = c.score + ' / ' + c.mission.required;
  $('hud-unit').textContent = c.playerEntity.vehicle.name.toUpperCase();
  $('hud-command').textContent = c.command;
  $('wave-label').textContent = 'WAVE ' + c.wave;
  updateWeaponHud();
}

function clearRevealMarkers(c) {
  if (!c.revealMarkers) return;
  c.revealMarkers.forEach(marker => {
    c.scene.remove(marker.mesh); marker.mesh.geometry.dispose(); marker.mesh.material.dispose();
  });
  c.revealMarkers = [];
}
function setupWeaponControls() {
  const c = state.combat;
  if (!c) return;
  const names = getEquippedGameWeapons(c.playerEntity.vehicle);
  names.forEach(name => { if (c.weaponAmmo[name] === undefined) c.weaponAmmo[name] = weaponSpecs[name].ammo; });
  c.activeWeapon = names.includes(c.activeWeapon) ? c.activeWeapon : (names[0] || 'Prism Dart');
  const select = $('weapon-select');
  if (select) {
    select.innerHTML = names.map(name => '<option value="' + name + '">' + name.toUpperCase() + '</option>').join('');
    select.value = c.activeWeapon;
    select.onchange = () => { c.activeWeapon = select.value; updateWeaponHud(); };
  }
  updateWeaponHud();
}
function updateWeaponHud() {
  const c = state.combat;
  if (!c) return;
  const spec = weaponSpecs[c.activeWeapon] || weaponSpecs['Prism Dart'];
  const ammo = c.weaponAmmo[c.activeWeapon] ?? spec.ammo;
  const status = $('weapon-status');
  if (status) status.textContent = ammo + ' / ' + spec.ammo + ' • ' + spec.family;
  const target = c.entities.find(entity => entity.id === c.selectedTargetId && !entity.disabled);
  const targetStatus = $('target-status');
  if (targetStatus) targetStatus.textContent = target ? 'CONTACT: ' + target.label : 'CONTACT: AUTO SELECT';
}
function getValidGameTargets(c, spec) {
  const origin = c.player.position;
  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(c.player.quaternion).normalize();
  return c.entities.filter(entity => {
    if (entity.side !== 'hostile' || entity.disabled || !entity.mesh.visible) return false;
    const delta = entity.mesh.position.clone().sub(origin);
    const distance = delta.length();
    if (distance > spec.range || distance < 4) return false;
    return delta.normalize().dot(forward) > -0.05;
  }).sort((a, b) => origin.distanceTo(a.mesh.position) - origin.distanceTo(b.mesh.position));
}
function cycleGameTarget() {
  const c = state.combat;
  if (!c) return;
  const spec = weaponSpecs[c.activeWeapon] || weaponSpecs['Prism Dart'];
  const targets = getValidGameTargets(c, { ...spec, range: Math.max(spec.range, 520) });
  if (!targets.length) {
    c.selectedTargetId = null;
    radio('SYSTEM', 'No game contacts in the current selection area.');
  } else {
    const index = targets.findIndex(target => target.id === c.selectedTargetId);
    const next = targets[(index + 1) % targets.length];
    c.selectedTargetId = next.id;
    radio('SYSTEM', 'Game contact selected: ' + next.label + '.');
  }
  updateWeaponHud();
}
function damageGameContact(c, target, damage, radius) {
  const hits = radius > 0
    ? c.entities.filter(entity => entity.side === 'hostile' && !entity.disabled && entity.mesh.position.distanceTo(target.mesh.position) <= radius)
    : [target];
  hits.forEach(entity => {
    entity.hp -= damage;
    addEvent('Fictional game effect registered on ' + entity.label);
    if (entity.hp <= 0) {
      entity.disabled = true;
      entity.mesh.visible = false;
      c.score++;
      radio('CONTROL', 'Game contact cleared.');
    }
  });
}
function launchArcadePulse(c, spec, target, spread = 0) {
  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(c.player.quaternion).normalize();
  const start = c.player.position.clone().add(forward.clone().multiplyScalar(4)).add(new THREE.Vector3(0, 0.35, 0));
  const targetPosition = target ? target.mesh.position.clone() : start.clone().add(forward.clone().multiplyScalar(spec.range));
  const direction = targetPosition.clone().sub(start).normalize();
  direction.x += spread; direction.z -= Math.abs(spread) * 0.2; direction.normalize();
  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(spec.family === 'ARC CAPSULE' ? 0.48 : 0.24, 1),
    new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.94 }));
  orb.position.copy(start); c.scene.add(orb);
  c.projectiles.push({
    mesh: orb, targetId: target?.id || null, direction, age: 0,
    speed: spec.velocity, damage: spec.damage, radius: spec.radius || 0, arc: spec.arc || 0,
    maxLife: Math.max(0.55, spec.range / Math.max(spec.velocity, 1)), family: spec.family
  });
}
function updateArcadeProjectiles(c, dt) {
  c.projectiles = c.projectiles.filter(projectile => {
    projectile.age += dt;
    const target = c.entities.find(entity => entity.id === projectile.targetId && !entity.disabled);
    const delta = target ? target.mesh.position.clone().sub(projectile.mesh.position) : null;
    const distance = delta ? delta.length() : Infinity;
    const step = projectile.speed * dt;
    if (target && projectile.family !== 'ARC CAPSULE' && distance > 0.01) {
      projectile.direction.copy(delta.normalize());
    }
    projectile.mesh.position.addScaledVector(projectile.direction, step);
    if (projectile.arc) projectile.mesh.position.y += Math.sin(Math.min(1, projectile.age / projectile.maxLife) * Math.PI) * projectile.arc * dt * 1.25;
    const impact = target && distance <= step + 5;
    const expired = projectile.age >= projectile.maxLife;
    if (impact || expired) {
      if (target && projectile.damage > 0 && (impact || projectile.family === 'ARC CAPSULE')) damageGameContact(c, target, projectile.damage, projectile.radius);
      c.scene.remove(projectile.mesh); projectile.mesh.geometry.dispose(); projectile.mesh.material.dispose();
      return false;
    }
    return true;
  });
}
function fireAction() {
  const c = state.combat;
  if (!c || c.weaponCooldown > 0 || state.completedMission) return;
  const spec = weaponSpecs[c.activeWeapon] || weaponSpecs['Prism Dart'];
  const ammo = c.weaponAmmo[c.activeWeapon] ?? spec.ammo;
  if (ammo <= 0) { radio('SYSTEM', 'That fictional game store is empty.'); return; }
  if (spec.utility === 'shield') {
    c.shieldTimer = 3.5; c.weaponAmmo[c.activeWeapon] = ammo - 1; c.weaponCooldown = spec.cooldown;
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(3.8, 16, 12),
      new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.12, wireframe: true }));
    bubble.position.copy(c.player.position); c.scene.add(bubble); c.shieldVisual = bubble;
    addEvent('Aegis game field activated'); radio('SYSTEM', 'Temporary game protection field active.');
    updateWeaponHud(); return;
  }
  if (spec.utility === 'reveal') {
    clearRevealMarkers(c);
    c.revealTimer = 5; c.weaponAmmo[c.activeWeapon] = ammo - 1; c.weaponCooldown = spec.cooldown;
    c.entities.filter(entity => entity.side === 'hostile' && !entity.disabled).forEach(entity => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.13, 7, 24),
        new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.9 }));
      ring.rotation.x = Math.PI / 2; ring.position.copy(entity.mesh.position); ring.position.y += 3;
      c.scene.add(ring); c.revealMarkers.push({ mesh: ring, entityId: entity.id });
    });
    addEvent('Echo contact highlight pulse emitted'); radio('SYSTEM', 'Game contacts highlighted for a short duration.');
    updateWeaponHud(); return;
  }
  const candidates = getValidGameTargets(c, spec);
  const target = candidates.find(entity => entity.id === c.selectedTargetId) || candidates[0] || null;
  if (!target) { radio('SYSTEM', 'No game contact available inside this fictional store range.'); return; }
  c.weaponAmmo[c.activeWeapon] = ammo - 1;
  c.weaponCooldown = spec.cooldown;
  if (spec.burst) {
    for (let i = 0; i < spec.burst; i++) launchArcadePulse(c, spec, target, (i - 1) * (spec.spread || 0));
  } else launchArcadePulse(c, spec, target);
  addEvent(c.activeWeapon + ' game effect launched toward ' + target.label);
  radio('CONTROL', c.activeWeapon + ' selected. Game effect in progress.');
  updateWeaponHud();
}

function setCommand(command) {
  if (!state.combat) return;
  const normalized = command.startsWith('RETURN') ? 'RETURN' : command.startsWith('HOLD') ? 'HOLD' : command;
  state.combat.command = normalized;
  state.combat.entities.filter(e => e.side === 'friendly').forEach(e => { e.command = normalized; });
  $('hud-command').textContent = command;
  $('command-panel').classList.add('hidden');
  radio('WINGMAN', 'Command acknowledged: ' + command + '.');
  addEvent('Wingman command: ' + command);
}
document.querySelectorAll('[data-command]').forEach(button => button.addEventListener('click', () => setCommand(button.dataset.command)));

function switchBranch(branch) {
  const c = state.combat;
  if (!c) return;
  let v;
  if (c.mission.id === 'undersea' && branch === 'air') v = vehicleById('lift');
  else if (c.mission.id === 'undersea' && branch === 'sea') v = vehicleById('sub');
  else v = vehicles.find(x => x.branch === branch);
  if (!v) return;
  const pos = c.player.position.clone();
  c.scene.remove(c.player);
  const mesh = createVehicle(v.kind, 'friendly');
  mesh.position.copy(pos);
  mesh.rotation.y = c.heading;
  if (v.kind === 'helo') mesh.position.y = Math.max(pos.y, 18);
  if (v.kind === 'sub') mesh.position.y = Math.min(pos.y, 1.4);
  c.scene.add(mesh);
  c.player = mesh;
  c.playerEntity = { id: 'player', mesh, vehicle: v, side: 'player', hp: c.health, label: 'PLAYER' };
  state.vehicle = v;
  state.selectedVehicle = v.id;
  c.speed = v.speed * (branch === 'air' ? 0.44 : 0.32);
  c.altitude = branch === 'air' ? mesh.position.y : (v.kind === 'sub' ? c.depth : 2);
  c.verticalSpeed = 0;
  c.depthVelocity = 0;
  getEquippedGameWeapons(v).forEach((name, index) => mesh.add(buildGameStoreVisual(name, index, v)));
  setupWeaponControls();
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
  if (c.beaconFound && c.beaconPosition) dot(c.beaconPosition.x, c.beaconPosition.z, '#e0bd72', 'RESCUE');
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
let replayRenderer = null;
let replayCamera = null;
let replayControls = null;
let replayProgress = 1;
let replayPlaying = false;
let replayFrameHandle = 0;
let replayLastStamp = 0;

function replayObjectMap() {
  const c = state.combat;
  const map = new Map();
  if (!c) return map;
  map.set('player', c.player);
  c.entities.forEach(entity => map.set(entity.id, entity.mesh));
  return map;
}

function applyReplayProgress(progress) {
  const c = state.combat;
  if (!c || !state.replay.length) return;
  replayProgress = clamp(progress, 0, 1);
  const last = state.replay.length - 1;
  const scaled = replayProgress * last;
  const firstIndex = Math.floor(scaled);
  const secondIndex = Math.min(last, firstIndex + 1);
  const alpha = scaled - firstIndex;
  const a = state.replay[firstIndex], b = state.replay[secondIndex];
  const objects = replayObjectMap();
  const aUnits = new Map(a.units.map(unit => [unit.id, unit]));
  const bUnits = new Map(b.units.map(unit => [unit.id, unit]));
  objects.forEach((object, id) => {
    const unitA = aUnits.get(id), unitB = bUnits.get(id);
    if (!unitA && !unitB) { object.visible = false; return; }
    const from = unitA || unitB, to = unitB || unitA;
    object.visible = alpha < 0.5 ? from.visible : to.visible;
    object.position.lerpVectors(new THREE.Vector3(...from.position), new THREE.Vector3(...to.position), alpha);
    const qa = new THREE.Quaternion(...from.quaternion);
    const qb = new THREE.Quaternion(...to.quaternion);
    object.quaternion.copy(qa.slerp(qb, alpha));
  });
  if (replayPlaying && replayControls) replayControls.target.lerp(c.player.position, 0.12);
  $('replay-slider').value = String(Math.round(replayProgress * 100));
  $('replay-time').textContent = 'T+' + fmt(a.t + (b.t - a.t) * alpha) + ' SEC • CONTACTS ' + a.score;
  if (replayControls) replayControls.update();
  if (replayRenderer) replayRenderer.render(c.scene, replayCamera);
}

function replayLoop(stamp) {
  if (!replayPlaying || $('replay-overlay').classList.contains('hidden')) return;
  if (!replayLastStamp) replayLastStamp = stamp;
  const dt = Math.min(0.06, (stamp - replayLastStamp) / 1000);
  replayLastStamp = stamp;
  const duration = Math.max(1, state.replay[state.replay.length - 1].t - state.replay[0].t);
  const rate = Number($('replay-speed').value) || 1;
  replayProgress = Math.min(1, replayProgress + dt * rate / duration);
  applyReplayProgress(replayProgress);
  if (replayProgress >= 1) {
    replayPlaying = false;
    $('btn-replay-play').textContent = 'PLAY';
    return;
  }
  replayFrameHandle = requestAnimationFrame(replayLoop);
}

function open3DReplay() {
  const c = state.combat;
  if (!c || !state.replay.length) {
    $('replay-time').textContent = 'No replay frames were captured for this sortie.';
    return;
  }
  replayPlaying = false;
  cancelAnimationFrame(replayFrameHandle);
  if (replayControls) replayControls.dispose();
  if (replayRenderer) replayRenderer.dispose();
  const canvas = $('replay-canvas');
  const rect = canvas.getBoundingClientRect();
  replayRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  replayRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  replayRenderer.setSize(Math.max(320, rect.width), Math.max(180, rect.height), false);
  replayCamera = new THREE.PerspectiveCamera(55, rect.width / Math.max(rect.height, 1), 0.1, 7000);
  replayCamera.position.copy(c.player.position.clone().add(new THREE.Vector3(30, 28, 48)));
  replayControls = new OrbitControls(replayCamera, canvas);
  replayControls.enableDamping = true;
  replayControls.target.copy(c.player.position);
  replayProgress = 1;
  $('btn-replay-play').textContent = 'PLAY';
  applyReplayProgress(1);
}

function restoreLiveSceneAfterReplay() {
  const c = state.combat;
  if (!c || !state.replay.length) return;
  const objects = replayObjectMap();
  const finalFrame = state.replay[state.replay.length - 1];
  finalFrame.units.forEach(unit => {
    const object = objects.get(unit.id);
    if (!object) return;
    object.position.fromArray(unit.position);
    object.quaternion.fromArray(unit.quaternion);
    object.visible = unit.visible;
  });
}

$('btn-open-replay').addEventListener('click', () => {
  $('debrief').classList.add('hidden');
  $('replay-overlay').classList.remove('hidden');
  open3DReplay();
});
$('btn-replay-play').addEventListener('click', () => {
  if (!state.replay.length) return;
  if (replayPlaying) {
    replayPlaying = false;
    cancelAnimationFrame(replayFrameHandle);
    $('btn-replay-play').textContent = 'PLAY';
  } else {
    if (replayProgress >= 1) replayProgress = 0;
    replayPlaying = true;
    replayLastStamp = 0;
    $('btn-replay-play').textContent = 'PAUSE';
    replayFrameHandle = requestAnimationFrame(replayLoop);
  }
});
$('replay-slider').addEventListener('input', e => {
  replayPlaying = false;
  cancelAnimationFrame(replayFrameHandle);
  $('btn-replay-play').textContent = 'PLAY';
  applyReplayProgress(Number(e.target.value) / 100);
});

$('btn-close-replay').addEventListener('click', () => {
  replayPlaying = false;
  cancelAnimationFrame(replayFrameHandle);
  $('replay-overlay').classList.add('hidden');
  restoreLiveSceneAfterReplay();
  if (replayControls) { replayControls.dispose(); replayControls = null; }
  if (replayRenderer) { replayRenderer.dispose(); replayRenderer = null; }
});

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
  if (e.code === 'KeyN') sonarSearch();
  if (e.code === 'KeyC') cycleGameTarget();
  if (e.code === 'KeyX') cycleGameWeapon();
  if (e.code === 'KeyL') beginDeckLaunch();
  if (e.code === 'Digit1') switchBranch('air');
  if (e.code === 'Digit2') switchBranch('sea');
  if (e.code === 'Digit3') switchBranch('ground');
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
$('btn-scan').addEventListener('click', sonarSearch);
$('btn-deck').addEventListener('click', beginDeckLaunch);
$('btn-cycle-target').addEventListener('click', cycleGameTarget);
$('btn-cycle-weapon').addEventListener('click', cycleGameWeapon);
function cycleGameWeapon() {
  const select = $('weapon-select');
  if (!select || !select.options.length) return;
  select.selectedIndex = (select.selectedIndex + 1) % select.options.length;
  select.dispatchEvent(new Event('change'));
}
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
