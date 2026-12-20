import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ============================================================
// COMBINED-ARMS WAR SIMULATOR - ADVANCED WEB PROTOTYPE
// Working PLAY / DEPLOY flow + 3D combat scene
// ============================================================

// ---------- State ----------
const state = {
  screen: 'main-menu',
  selectedMission: null,
  loadout: {
    station1: 'AIM-120',
    station2: 'AIM-120',
    station3: 'AIM-9',
    station4: 'AIM-9',
    station5: 'Fuel Tank',
    station6: 'Fuel Tank',
    center: 'None'
  },
  combat: null, // will hold Three.js objects and sim state
  keys: {},
  mouse: { x: 0, y: 0, down: false }
};

// ---------- Mission Data ----------
const missions = [
  {
    id: 'csg-defense',
    title: 'Carrier Strike Group Defense',
    description: 'Defend the carrier against multi-axis air and missile attacks. Protect the CVN at all costs.',
    objectives: ['Survive timed attack waves', 'CVN must remain operational', 'Intercept inbound threats'],
    win: 'All waves defeated, CVN survives',
    loss: 'CVN sunk or mission-killed'
  },
  {
    id: 'air-superiority',
    title: 'Air Superiority Over the Strait',
    description: 'Establish air dominance and protect the strike package crossing the strait.',
    objectives: ['Achieve air superiority', 'Escort strike package', 'Neutralize enemy CAP'],
    win: 'Strike package reaches target area with <50% losses',
    loss: 'Strike package attrited beyond threshold'
  },
  {
    id: 'amphibious',
    title: 'Coastal Amphibious Assault',
    description: 'Suppress coastal IADS and support the amphibious landing force.',
    objectives: ['SEAD / DEAD key SAM sites', 'Provide close air support', 'Protect landing craft'],
    win: 'Beachhead secured and airfield seized',
    loss: 'Landing force destroyed or withdrawn'
  },
  {
    id: 'armored-push',
    title: 'Armored Valley Push',
    description: 'Support the armored breakthrough through the defended valley.',
    objectives: ['Destroy enemy armor concentrations', 'Suppress artillery', 'Maintain air cover'],
    win: 'Key terrain seized, enemy defense collapsed',
    loss: 'Attack stalled with critical friendly losses'
  }
];

// ---------- Weapon / Loadout Data ----------
const weapons = {
  'None': { weight: 0, rcs: 0 },
  'AIM-120': { weight: 152, rcs: 0.15 },
  'AIM-9': { weight: 85, rcs: 0.08 },
  'JDAM': { weight: 450, rcs: 0.25 },
  'Harpoon': { weight: 520, rcs: 0.3 },
  'Fuel Tank': { weight: 480, rcs: 0.35 },
  'ECM Pod': { weight: 200, rcs: 0.2 }
};

const stations = [
  { id: 'station1', label: 'Left Wingtip' },
  { id: 'station2', label: 'Right Wingtip' },
  { id: 'station3', label: 'Left Outer' },
  { id: 'station4', label: 'Right Outer' },
  { id: 'station5', label: 'Left Inner' },
  { id: 'station6', label: 'Right Inner' },
  { id: 'center', label: 'Centerline' }
];

// ---------- DOM Helpers ----------
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  state.screen = id;

  if (id === 'hangar') initHangar();
  if (id === 'combat') startCombat();
}

// ---------- Main Menu ----------
document.getElementById('btn-play').addEventListener('click', () => {
  // Quick deploy: default first mission
  state.selectedMission = missions[0];
  showBriefing();
});

document.getElementById('btn-missions').addEventListener('click', () => {
  populateMissions();
  showScreen('mission-select');
});

document.getElementById('btn-hangar').addEventListener('click', () => {
  showScreen('hangar');
});

document.getElementById('btn-options').addEventListener('click', () => {
  alert('Options (keybinds, graphics, realism) — placeholder in prototype.\nFull keybind system planned in design document.');
});

// ---------- Mission Select ----------
function populateMissions() {
  const list = document.getElementById('mission-list');
  list.innerHTML = '';
  missions.forEach(m => {
    const card = document.createElement('div');
    card.className = 'mission-card' + (state.selectedMission?.id === m.id ? ' selected' : '');
    card.innerHTML = `<h3>${m.title}</h3><p>${m.description}</p>`;
    card.addEventListener('click', () => {
      state.selectedMission = m;
      document.querySelectorAll('.mission-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      document.getElementById('btn-deploy-mission').disabled = false;
    });
    list.appendChild(card);
  });
}

document.getElementById('btn-back-missions').addEventListener('click', () => showScreen('main-menu'));
document.getElementById('btn-deploy-mission').addEventListener('click', () => {
  if (state.selectedMission) showBriefing();
});

// ---------- Briefing ----------
function showBriefing() {
  const m = state.selectedMission;
  document.getElementById('brief-title').textContent = m.title;
  document.getElementById('brief-content').innerHTML = `
    <p>${m.description}</p>
    <h4>Objectives</h4>
    <ul>${m.objectives.map(o => `<li>${o}</li>`).join('')}</ul>
    <p><strong>Win:</strong> ${m.win}</p>
    <p><strong>Loss:</strong> ${m.loss}</p>
    <p style="margin-top:1rem;color:#8ba3c7">Weather: Clear • Time: Day • Sea State: 2</p>
  `;
  showScreen('briefing');
}

document.getElementById('btn-back-brief').addEventListener('click', () => showScreen('mission-select'));
document.getElementById('btn-launch').addEventListener('click', () => {
  showScreen('combat');
});

// ---------- Hangar ----------
let hangarRenderer, hangarScene, hangarCamera, hangarControls, hangarAircraft;

function initHangar() {
  const canvas = document.getElementById('hangar-canvas');
  if (hangarRenderer) return; // already initialized

  hangarRenderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  hangarRenderer.setSize(canvas.clientWidth, canvas.clientHeight);
  hangarRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  hangarScene = new THREE.Scene();
  hangarScene.background = new THREE.Color(0x0d1520);

  hangarCamera = new THREE.PerspectiveCamera(45, canvas.clientWidth / canvas.clientHeight, 0.1, 1000);
  hangarCamera.position.set(8, 3, 10);

  hangarControls = new OrbitControls(hangarCamera, canvas);
  hangarControls.enableDamping = true;
  hangarControls.target.set(0, 0.5, 0);

  // Lights
  const amb = new THREE.AmbientLight(0x404060, 0.6);
  hangarScene.add(amb);
  const dir = new THREE.DirectionalLight(0xffffff, 1.2);
  dir.position.set(5, 10, 7);
  hangarScene.add(dir);
  const fill = new THREE.DirectionalLight(0x6688cc, 0.4);
  fill.position.set(-5, 3, -5);
  hangarScene.add(fill);

  // Simple hangar floor
  const floorGeo = new THREE.PlaneGeometry(30, 30);
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x1a2535, roughness: 0.8 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  hangarScene.add(floor);

  // Grid
  const grid = new THREE.GridHelper(30, 30, 0x2a4060, 0x1a2a40);
  hangarScene.add(grid);

  // Simplified F/A-18 style aircraft (procedural)
  hangarAircraft = createSimpleAircraft();
  hangarScene.add(hangarAircraft);

  // Populate hardpoint UI
  const hpContainer = document.getElementById('hardpoints');
  hpContainer.innerHTML = '';
  stations.forEach(s => {
    const div = document.createElement('div');
    div.className = 'hardpoint';
    div.innerHTML = `
      <label>${s.label}</label>
      <select data-station="${s.id}">
        ${Object.keys(weapons).map(w => `<option value="${w}" ${state.loadout[s.id]===w?'selected':''}>${w}</option>`).join('')}
      </select>
    `;
    div.querySelector('select').addEventListener('change', (e) => {
      state.loadout[s.id] = e.target.value;
      updatePerformance();
    });
    hpContainer.appendChild(div);
  });

  updatePerformance();
  animateHangar();
}

function createSimpleAircraft() {
  const group = new THREE.Group();

  // Fuselage
  const fuselage = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.25, 6.5, 12),
    new THREE.MeshStandardMaterial({ color: 0x6a7a8a, metalness: 0.6, roughness: 0.4 })
  );
  fuselage.rotation.z = Math.PI / 2;
  group.add(fuselage);

  // Nose
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.25, 1.2, 12),
    new THREE.MeshStandardMaterial({ color: 0x5a6a7a, metalness: 0.5, roughness: 0.4 })
  );
  nose.rotation.z = -Math.PI / 2;
  nose.position.x = 3.85;
  group.add(nose);

  // Wings
  const wingGeo = new THREE.BoxGeometry(5.5, 0.08, 1.4);
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x5a6a7a, metalness: 0.5, roughness: 0.45 });
  const wings = new THREE.Mesh(wingGeo, wingMat);
  wings.position.set(0.2, 0, 0);
  group.add(wings);

  // Twin tails
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x4a5a6a, metalness: 0.5, roughness: 0.4 });
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.7), tailMat);
  tailL.position.set(-2.6, 0.55, -0.45);
  tailL.rotation.x = 0.15;
  group.add(tailL);
  const tailR = tailL.clone();
  tailR.position.z = 0.45;
  group.add(tailR);

  // Engines
  const engMat = new THREE.MeshStandardMaterial({ color: 0x333340, metalness: 0.7, roughness: 0.3 });
  const engL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.8, 10), engMat);
  engL.rotation.z = Math.PI / 2;
  engL.position.set(-1.8, -0.15, -0.55);
  group.add(engL);
  const engR = engL.clone();
  engR.position.z = 0.55;
  group.add(engR);

  // Cockpit canopy
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x223344, metalness: 0.3, roughness: 0.1, transparent: true, opacity: 0.7 })
  );
  canopy.position.set(1.6, 0.35, 0);
  canopy.scale.set(1.3, 0.8, 0.9);
  group.add(canopy);

  group.position.y = 1.2;
  return group;
}

function updatePerformance() {
  let totalWeight = 14500; // empty-ish F/A-18E approx
  let totalRcs = 1.0;
  Object.values(state.loadout).forEach(w => {
    totalWeight += weapons[w]?.weight || 0;
    totalRcs += weapons[w]?.rcs || 0;
  });

  const thrust = 98000; // N approx two engines
  const twr = (thrust / (totalWeight * 9.81)).toFixed(2);
  const climb = (twr * 45).toFixed(0);
  const turn = (18 - (totalWeight - 14500) / 800).toFixed(1);
  const fuelMult = (1 + (totalWeight - 14500) / 20000).toFixed(2);
  const rcsLabel = totalRcs < 1.5 ? 'Low' : totalRcs < 2.5 ? 'Medium' : 'High';

  document.getElementById('stat-weight').textContent = Math.round(totalWeight);
  document.getElementById('stat-twr').textContent = twr;
  document.getElementById('stat-climb').textContent = climb;
  document.getElementById('stat-turn').textContent = turn;
  document.getElementById('stat-fuel').textContent = fuelMult + 'x';
  document.getElementById('stat-rcs').textContent = rcsLabel;
}

function animateHangar() {
  if (state.screen !== 'hangar') return;
  requestAnimationFrame(animateHangar);
  hangarControls.update();
  if (hangarAircraft) hangarAircraft.rotation.y += 0.002;
  hangarRenderer.render(hangarScene, hangarCamera);
}

document.getElementById('btn-back-hangar').addEventListener('click', () => showScreen('main-menu'));
document.getElementById('btn-deploy-hangar').addEventListener('click', () => {
  if (!state.selectedMission) state.selectedMission = missions[0];
  showBriefing();
});

// ============================================================
// COMBAT SCENE
// ============================================================
let combat = null;

function startCombat() {
  const canvas = document.getElementById('combat-canvas');

  // Cleanup previous
  if (combat) {
    cancelAnimationFrame(combat.animId);
    combat.renderer.dispose();
  }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87b8e0);
  scene.fog = new THREE.Fog(0x87b8e0, 800, 4000);

  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.5, 8000);
  camera.position.set(0, 15, 30);

  // Lighting
  const sun = new THREE.DirectionalLight(0xfff5e0, 1.4);
  sun.position.set(200, 300, 100);
  sun.castShadow = true;
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0x6688aa, 0.45));
  scene.add(new THREE.HemisphereLight(0x87b8e0, 0x334455, 0.4));

  // Ocean
  const oceanGeo = new THREE.PlaneGeometry(8000, 8000, 64, 64);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x0a4a6a,
    roughness: 0.7,
    metalness: 0.2
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.receiveShadow = true;
  scene.add(ocean);

  // Simple carrier
  const carrier = createCarrier();
  carrier.position.set(0, 0, -80);
  scene.add(carrier);

  // Player aircraft
  const player = createSimpleAircraft();
  player.scale.set(1.2, 1.2, 1.2);
  player.position.set(0, 25, 40);
  scene.add(player);

  // Enemy placeholders
  const enemies = [];
  for (let i = 0; i < 4; i++) {
    const e = createSimpleAircraft();
    e.scale.set(1.1, 1.1, 1.1);
    e.position.set((i - 1.5) * 80, 40 + Math.random() * 20, -400 - Math.random() * 200);
    e.rotation.y = Math.PI;
    // Red-ish tint for enemy
    e.traverse(c => {
      if (c.isMesh && c.material) c.material = c.material.clone();
      if (c.material && c.material.color) c.material.color.offsetHSL(0, 0.3, -0.1);
    });
    scene.add(e);
    enemies.push({ mesh: e, hp: 100, speed: 180 + Math.random() * 40 });
  }

  // Sim state
  const sim = {
    speed: 220, // m/s roughly
    throttle: 0.7,
    afterburner: false,
    pitch: 0,
    roll: 0,
    yaw: 0,
    heading: 0,
    altitude: 25,
    g: 1.0,
    fuel: 100,
    flares: 30,
    chaff: 30,
    weapons: 'AIM-120 ×4',
    alive: true,
    score: 0
  };

  combat = {
    renderer, scene, camera, player, carrier, enemies, ocean, sim,
    animId: null,
    clock: new THREE.Clock()
  };

  // Input
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('resize', onResize);

  // Radio chatter
  addRadio('Warrior 1-1', 'On station, CAP established.');
  setTimeout(() => addRadio('Magic', 'Picture clean for now. Remain alert.'), 3000);
  setTimeout(() => addRadio('Warrior 1-1', 'Copy. Weapons tight.'), 5500);

  animateCombat();
}

function createCarrier() {
  const group = new THREE.Group();

  // Hull
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(40, 8, 120),
    new THREE.MeshStandardMaterial({ color: 0x4a5560, metalness: 0.4, roughness: 0.6 })
  );
  hull.position.y = 2;
  group.add(hull);

  // Flight deck
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(42, 0.6, 122),
    new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.8 })
  );
  deck.position.y = 6.3;
  group.add(deck);

  // Island
  const island = new THREE.Mesh(
    new THREE.BoxGeometry(8, 14, 18),
    new THREE.MeshStandardMaterial({ color: 0x5a6570 })
  );
  island.position.set(12, 13, -20);
  group.add(island);

  // Deck markings (simple lines)
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = -50; i < 50; i += 12) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 8), lineMat);
    line.position.set(0, 6.65, i);
    group.add(line);
  }

  return group;
}

function onKeyDown(e) {
  state.keys[e.code] = true;
  if (e.code === 'Escape') togglePause();
  if (e.code === 'KeyM') toggleMap();
  if (e.code === 'Space') fireWeapon();
  if (e.code === 'KeyC') deployCountermeasures();
}

function onKeyUp(e) {
  state.keys[e.code] = false;
}

function onResize() {
  if (!combat) return;
  combat.camera.aspect = window.innerWidth / window.innerHeight;
  combat.camera.updateProjectionMatrix();
  combat.renderer.setSize(window.innerWidth, window.innerHeight);
}

function togglePause() {
  const menu = document.getElementById('pause-menu');
  menu.classList.toggle('hidden');
}

function toggleMap() {
  const map = document.getElementById('tactical-map');
  map.classList.toggle('hidden');
  if (!map.classList.contains('hidden')) drawTacticalMap();
}

function drawTacticalMap() {
  const canvas = document.getElementById('map-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 600;
  canvas.height = 450;
  ctx.fillStyle = '#0a1525';
  ctx.fillRect(0, 0, 600, 450);

  // Grid
  ctx.strokeStyle = '#1a3050';
  ctx.lineWidth = 1;
  for (let i = 0; i < 600; i += 30) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 450); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(600, i); ctx.stroke();
  }

  // Friendly (blue)
  ctx.fillStyle = '#3388ff';
  ctx.beginPath(); ctx.arc(300, 350, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillText('YOU', 310, 355);

  // Carrier
  ctx.fillStyle = '#2266cc';
  ctx.fillRect(280, 380, 40, 12);
  ctx.fillText('CVN', 325, 390);

  // Enemies (red)
  ctx.fillStyle = '#ff3333';
  combat.enemies.forEach((e, i) => {
    const x = 300 + (e.mesh.position.x - combat.player.position.x) * 0.3;
    const y = 225 - (e.mesh.position.z - combat.player.position.z) * 0.15;
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
  });

  ctx.fillStyle = '#8ec8ff';
  ctx.font = '12px monospace';
  ctx.fillText('TACTICAL DATA LINK — LIVE', 20, 20);
  ctx.fillText('Blue: Friendly  |  Red: Hostile', 20, 430);
}

document.getElementById('btn-close-map').addEventListener('click', () => {
  document.getElementById('tactical-map').classList.add('hidden');
});
document.getElementById('btn-resume').addEventListener('click', () => {
  document.getElementById('pause-menu').classList.add('hidden');
});
document.getElementById('btn-rtb').addEventListener('click', () => {
  document.getElementById('pause-menu').classList.add('hidden');
  if (combat) {
    cancelAnimationFrame(combat.animId);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('resize', onResize);
  }
  showScreen('main-menu');
});

function fireWeapon() {
  if (!combat || !combat.sim.alive) return;
  addRadio('Warrior 1-1', 'Fox 3!');
  // Simple hit chance on nearest enemy
  let nearest = null, dist = Infinity;
  combat.enemies.forEach(e => {
    if (e.hp <= 0) return;
    const d = combat.player.position.distanceTo(e.mesh.position);
    if (d < dist) { dist = d; nearest = e; }
  });
  if (nearest && dist < 800) {
    nearest.hp -= 40;
    if (nearest.hp <= 0) {
      nearest.mesh.visible = false;
      combat.sim.score++;
      addRadio('Warrior 1-1', 'Splash one!');
      document.getElementById('hud-status').textContent = 'KILL';
      setTimeout(() => { document.getElementById('hud-status').textContent = 'READY'; }, 2000);
    }
  }
}

function deployCountermeasures() {
  if (!combat) return;
  if (combat.sim.flares > 0) {
    combat.sim.flares--;
    document.getElementById('hud-flares').textContent = combat.sim.flares;
    addRadio('System', 'Flares deployed');
  }
}

function addRadio(who, msg) {
  const log = document.getElementById('radio-log');
  const div = document.createElement('div');
  div.innerHTML = `<strong>${who}:</strong> ${msg}`;
  log.appendChild(div);
  while (log.children.length > 6) log.removeChild(log.firstChild);
}

function animateCombat() {
  if (!combat || state.screen !== 'combat') return;
  combat.animId = requestAnimationFrame(animateCombat);

  const dt = Math.min(combat.clock.getDelta(), 0.05);
  const sim = combat.sim;
  const player = combat.player;
  const keys = state.keys;

  if (document.getElementById('pause-menu').classList.contains('hidden') === false) {
    combat.renderer.render(combat.scene, combat.camera);
    return;
  }

  // Controls
  const pitchInput = (keys['KeyS'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyW'] || keys['ArrowDown'] ? 1 : 0);
  const rollInput = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
  const yawInput = (keys['KeyE'] ? 1 : 0) - (keys['KeyQ'] ? 1 : 0);

  sim.afterburner = !!keys['ShiftLeft'] || !!keys['ShiftRight'];
  const targetThrottle = sim.afterburner ? 1.0 : 0.75;
  sim.throttle += (targetThrottle - sim.throttle) * 2 * dt;

  // Simple flight model
  const maxPitchRate = 1.2;
  const maxRollRate = 2.0;
  sim.pitch += pitchInput * maxPitchRate * dt;
  sim.roll += rollInput * maxRollRate * dt;
  sim.yaw += yawInput * 0.8 * dt;

  // Damping
  sim.pitch *= (1 - 0.4 * dt);
  sim.roll *= (1 - 0.5 * dt);
  sim.yaw *= (1 - 0.6 * dt);

  // Apply rotation
  player.rotation.x += sim.pitch * dt;
  player.rotation.z += -sim.roll * dt;
  player.rotation.y += sim.yaw * dt;

  // Speed from throttle + afterburner
  const targetSpeed = 80 + sim.throttle * 280 + (sim.afterburner ? 80 : 0);
  sim.speed += (targetSpeed - sim.speed) * 1.5 * dt;

  // Forward movement
  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(player.quaternion);
  player.position.addScaledVector(forward, sim.speed * dt);

  // Simple lift / altitude hold influence
  sim.altitude = player.position.y;
  if (sim.altitude < 5) {
    player.position.y = 5;
    sim.altitude = 5;
  }

  // G approximation
  sim.g = 1 + Math.abs(sim.pitch) * 3 + Math.abs(sim.roll) * 1.5;

  // Fuel
  sim.fuel -= (0.3 + sim.throttle * 0.5 + (sim.afterburner ? 1.2 : 0)) * dt * 0.4;
  if (sim.fuel < 0) sim.fuel = 0;

  // Camera chase
  const camOffset = new THREE.Vector3(0, 6, 22).applyQuaternion(player.quaternion);
  combat.camera.position.lerp(player.position.clone().add(camOffset), 4 * dt);
  combat.camera.lookAt(player.position.clone().add(forward.clone().multiplyScalar(30)));

  // Simple enemy AI - fly toward player area
  combat.enemies.forEach(e => {
    if (e.hp <= 0) return;
    const dir = player.position.clone().sub(e.mesh.position).normalize();
    e.mesh.position.addScaledVector(dir, e.speed * dt * 0.3);
    e.mesh.lookAt(player.position);
  });

  // Update HUD
  document.getElementById('hud-spd').textContent = Math.round(sim.speed * 1.94); // rough knots
  document.getElementById('hud-alt').textContent = Math.round(sim.altitude * 3.28); // feet
  const hdg = ((Math.atan2(forward.x, -forward.z) * 180 / Math.PI) + 360) % 360;
  document.getElementById('hud-hdg').textContent = String(Math.round(hdg)).padStart(3, '0');
  document.getElementById('hud-g').textContent = sim.g.toFixed(1);
  document.getElementById('hud-fuel').textContent = Math.round(sim.fuel) + '%';
  document.getElementById('hud-flares').textContent = sim.flares;
  document.getElementById('hud-chaff').textContent = sim.chaff;

  // Ocean subtle animation
  combat.ocean.position.x = player.position.x;
  combat.ocean.position.z = player.position.z;

  combat.renderer.render(combat.scene, combat.camera);
}

// ---------- Boot ----------
console.log('Combined-Arms War Simulator Prototype loaded. Press PLAY / DEPLOY to begin.');