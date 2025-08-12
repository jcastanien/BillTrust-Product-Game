// Babylon.js 2.5D maze with 3D depth accents
// Minimal prototype: camera, lighting, solid floor/walls, 3D tiles for products/hazards, arrow player

const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true, { stencil: true, preserveDrawingBuffer: true });

// Colors
const COLORS = {
  bg: new BABYLON.Color3.FromHexString('#F3EFFF'),
  floor: new BABYLON.Color3.FromHexString('#e8eef8'),
  wall: new BABYLON.Color3.FromHexString('#4935ba'),
  product: new BABYLON.Color3.FromHexString('#95EBFF'),
  hazard: new BABYLON.Color3.FromHexString('#bf2049'),
  hq: new BABYLON.Color3.FromHexString('#fbb724'),
  neon: new BABYLON.Color3.FromHexString('#38e7c8'),
};

const TILE = 2; // world units per cell
let cameraTargetAlpha = null;
const LEVEL = [
  '####################',
  '#..i...R....S....H.#',
  '#.####..####..###..#',
  '#..l..U....e..I....#',
  '#..##..##..##..##..#',
  '#..P..##..D....##..#',
  '#..##..##..##..##..#',
  '#..a..K....c..L....#',
  '#..##..##..##..##..#',
  '#..y..##..v....##..#',
  '#..##..##..##..##..#',
    '#..T......x........#',
  '####################',
];

const PainPoint = {
  MANUAL_INVOICING: 'Manual Invoicing',
  RIGID_PAYMENT_OPTIONS: 'Rigid Payment Options',
  MANUAL_MATCHING: 'Manual Matching',
  MANUAL_COLLECTIONS: 'Manual Collections',
  MANUAL_CREDIT_REVIEWS: 'Manual Credit Reviews',
  NO_DIGITAL_ORDERING: 'No Digital Ordering',
  NO_REAL_TIME_INTELLIGENCE: 'No Real-Time Intelligence',
  DISJOINTED_SYSTEMS: 'Disjointed Systems',
};

const Product = {
  INVOICING: 'Invoicing',
  PAYMENTS: 'Payments',
  CASH_APPLICATION: 'Cash Application',
  COLLECTIONS: 'Collections',
  CREDIT: 'Credit',
  ECOMMERCE: 'eCommerce',
  AI_ANALYTICS: 'AI & Analytics',
  UNIFIED_PLATFORM: 'Unified AR Platform',
};

const productToPain = {
  [Product.INVOICING]: [PainPoint.MANUAL_INVOICING],
  [Product.PAYMENTS]: [PainPoint.RIGID_PAYMENT_OPTIONS],
  [Product.CASH_APPLICATION]: [PainPoint.MANUAL_MATCHING],
  [Product.COLLECTIONS]: [PainPoint.MANUAL_COLLECTIONS],
  [Product.CREDIT]: [PainPoint.MANUAL_CREDIT_REVIEWS],
  [Product.ECOMMERCE]: [PainPoint.NO_DIGITAL_ORDERING],
  [Product.AI_ANALYTICS]: [PainPoint.NO_REAL_TIME_INTELLIGENCE],
  [Product.UNIFIED_PLATFORM]: [PainPoint.DISJOINTED_SYSTEMS],
};

// Sales-focused pain point descriptions for intro UI
const painPointDescriptions = {
  [PainPoint.MANUAL_INVOICING]: 'Manual, error-prone invoice creation and limited delivery channels slow cash collection.',
  [PainPoint.RIGID_PAYMENT_OPTIONS]: 'Rigid acceptance policies and limited payment methods create friction and delay cash.',
  [PainPoint.MANUAL_MATCHING]: 'Hand-matching payments to invoices is slow, opaque, and expensive to scale.',
  [PainPoint.MANUAL_COLLECTIONS]: 'Unprioritized, manual dunning limits collector productivity and recovery results.',
  [PainPoint.MANUAL_CREDIT_REVIEWS]: 'Slow credit decisions and static monitoring increase risk and constrain growth.',
  [PainPoint.NO_DIGITAL_ORDERING]: 'Lack of modern B2B self‑service creates order friction and lost sales.',
  [PainPoint.NO_REAL_TIME_INTELLIGENCE]: 'Reactive AR management without predictive insight leads to missed opportunities.',
  [PainPoint.DISJOINTED_SYSTEMS]: 'Siloed O2C systems cause rework, poor visibility, and longer DSO.'
};
const painPointOrder = [
  PainPoint.MANUAL_INVOICING,
  PainPoint.RIGID_PAYMENT_OPTIONS,
  PainPoint.MANUAL_MATCHING,
  PainPoint.MANUAL_COLLECTIONS,
  PainPoint.MANUAL_CREDIT_REVIEWS,
  PainPoint.NO_DIGITAL_ORDERING,
  PainPoint.NO_REAL_TIME_INTELLIGENCE,
  PainPoint.DISJOINTED_SYSTEMS,
];

// Preferred product display order for intro UI
const productOrder = [
  Product.INVOICING,
  Product.PAYMENTS,
  Product.CASH_APPLICATION,
  Product.COLLECTIONS,
  Product.CREDIT,
  Product.ECOMMERCE,
  Product.AI_ANALYTICS,
  Product.UNIFIED_PLATFORM,
];

// Detailed descriptions, pain points, and benefits for popup
const productDetails = {
  [Product.INVOICING]: {
    description: 'A flexible, AI-powered invoicing solution that automates invoice generation and multichannel delivery—email, self-service portals, ERP/AP integrations, and even print/mail.',
    painPoints: [
      'Manual invoicing is time-consuming, error-prone, and delays payments.',
      'Limited delivery options frustrate customers and increase DSO.',
    ],
    benefits: [
      'Speeds up invoice delivery and frees staff for higher-priority work.',
      'Offers customer-preferred channels for faster payment.',
    ],
  },
  [Product.PAYMENTS]: {
    description: 'An AI-enhanced engine enabling flexible, multi-method payment acceptance and policy customization for smoother collections.',
    painPoints: [
      'Rigid payment options limit customer satisfaction and slow cash flow.',
    ],
    benefits: [
      'Tailors payment policies for optimal cash inflow.',
      'Supports multiple payment channels to match customer preferences.',
    ],
  },
  [Product.CASH_APPLICATION]: {
    description: 'A machine-learning-driven, confidence-based matching system that automates invoice-to-payment reconciliation with high accuracy.',
    painPoints: [
      'Manual matching is inefficient, error-prone, and opaque.',
    ],
    benefits: [
      'Automatically processes all payment types using OCR and AI to improve match rates over time.',
      'Exception handling is streamlined; system learns and adapts to unique payment patterns.',
      'Provides rich analytics and audit trail reports.',
    ],
  },
  [Product.COLLECTIONS]: {
    description: 'AI-powered collections automation that replaces manual dunning, prioritizes based on behavior data, and integrates across AR processes.',
    painPoints: [
      'Collection follow-ups are manual, inconsistent, and inefficient.',
      'Lack of insight into customer payment behavior and delinquency risk.',
    ],
    benefits: [
      'Sends automated reminders based on predictive behavior.',
      'Prioritizes collection efforts and enhances cash forecasting.',
      'Integrates with invoicing, payments, and cash application for full-cycle visibility.',
    ],
  },
  [Product.CREDIT]: {
    description: 'AI-driven credit decision management with predictive analytics and automated workflows to speed underwriting and reduce risk.',
    painPoints: [
      'Manual credit reviews are slow and prone to misjudging risk.',
    ],
    benefits: [
      'Accelerates approvals, dynamically adjusts risk, and flags opportunities for sales expansion.',
    ],
  },
  [Product.ECOMMERCE]: {
    description: 'A modern, AI-powered sales platform that integrates with ERP systems, enabling real-time inventory, customer-specific pricing, and self-service ordering.',
    painPoints: [
      'Traditional B2B lacks convenient digital ordering, causing friction and missed sales.',
    ],
    benefits: [
      'Empowers customers to self-order 24/7 with personalized experiences.',
      'Synchronizes inventory and catalog data with backend systems.',
    ],
  },
  [Product.AI_ANALYTICS]: {
    description: 'Embedded intelligence across the AR lifecycle—delivering predictive insights, anomaly detection, dashboards, trend spotting, and action prompts.',
    painPoints: [
      'Lack of real-time intelligence leads to reactive rather than proactive AR management.',
    ],
    benefits: [
      'Identifies trends, predicts customer behavior, automates decision support, and provides benchmarks and dashboards.',
    ],
  },
  [Product.UNIFIED_PLATFORM]: {
    description: 'An integrated, end-to-end Order-to-Cash automation hub combining invoicing, payments, cash application, collections, credit, eCommerce, AI, and analytics.',
    painPoints: [
      'Disjointed systems lack visibility, cost time, and hinder cash flow.',
    ],
    benefits: [
      'Eliminates silos, streamlines AR workflows, reduces manual tasks, improves customer experience, and accelerates cash-to-order cycles.',
    ],
  },
};

// Billtrust product URLs (fallback to products root if specific page is unavailable)
const productUrls = {
  [Product.INVOICING]: 'https://www.billtrust.com/products/automated-invoicing-software',
  [Product.PAYMENTS]: 'https://www.billtrust.com/products/b2b-payment-processing',
  [Product.CASH_APPLICATION]: 'https://www.billtrust.com/products/cash-application-automation-software',
  [Product.COLLECTIONS]: 'https://www.billtrust.com/products/accounts-receivable-collections-software',
  [Product.CREDIT]: 'https://www.billtrust.com/products/credit-management-software',
  [Product.ECOMMERCE]: 'https://www.billtrust.com/products/b2b-ecommerce-platform',
  [Product.AI_ANALYTICS]: 'https://www.billtrust.com/products/',
  [Product.UNIFIED_PLATFORM]: 'https://www.billtrust.com/products/',
};

let scene;
let player;
let camera;
let hudEl = document.getElementById('hud');
let guiTex; // fullscreen GUI
let hqMesh = null; // finish tile
let gameOver = false;
let allowZoom = false; // gate startup zoom until intro popup is closed

function createScene() {
  scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(COLORS.bg.r, COLORS.bg.g, COLORS.bg.b, 1);

  // Camera
  camera = new BABYLON.ArcRotateCamera('cam', Math.PI / 2, Math.PI / 3, 60, new BABYLON.Vector3(0, 0, 0), scene);
  camera.attachControl(canvas, true);
  camera.lowerBetaLimit = 0.6; camera.upperBetaLimit = 1.2; camera.panningSensibility = 0;
  camera.wheelPrecision = 50; camera.radius = 42; // start fully zoomed out

  // Lights
  const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
  hemi.intensity = 0.75;
  const dir = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-0.5, -1, -0.3), scene);
  dir.intensity = 0.4;

  // Ground plate
  const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: LEVEL[0].length * TILE, height: LEVEL.length * TILE }, scene);
  const groundMat = new BABYLON.StandardMaterial('gmat', scene);
  groundMat.diffuseColor = COLORS.wall; // out-of-bounds solid
  ground.material = groundMat;

  const floorParent = new BABYLON.TransformNode('floors', scene);
  const wallParent = new BABYLON.TransformNode('walls', scene);
  const overlayParent = new BABYLON.TransformNode('over', scene);
  const wallMeshes = [];

  // Materials
  const floorMat = new BABYLON.StandardMaterial('fmat', scene); floorMat.diffuseColor = COLORS.floor; floorMat.specularColor = new BABYLON.Color3(0,0,0);
  const wallMat = new BABYLON.StandardMaterial('wmat', scene); wallMat.diffuseColor = COLORS.wall; wallMat.specularColor = new BABYLON.Color3(0,0,0);
  const prodMat = new BABYLON.StandardMaterial('pmat', scene); prodMat.diffuseColor = COLORS.product; prodMat.emissiveColor = COLORS.product.scale(0.25);
  const hazMat = new BABYLON.StandardMaterial('hmat', scene); hazMat.diffuseColor = new BABYLON.Color3.FromHexString('#ef5350'); hazMat.emissiveColor = new BABYLON.Color3(0.25,0.05,0.05);
  const hqMat = new BABYLON.StandardMaterial('hqmat', scene); hqMat.diffuseColor = new BABYLON.Color3.FromHexString('#ffd54f'); hqMat.emissiveColor = new BABYLON.Color3(0.25,0.2,0.05);

  // Build maze with extruded boxes for depth
  const depth = 0.6;
  let startPos = new BABYLON.Vector3(0, 0, 0);
  LEVEL.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      const x = (c - LEVEL[0].length / 2) * TILE + TILE / 2;
      const z = (r - LEVEL.length / 2) * TILE + TILE / 2;
      if (ch === '#') {
        const wall = BABYLON.MeshBuilder.CreateBox(`w-${r}-${c}`, { width: TILE, height: depth, depth: TILE }, scene);
        wall.position.set(x, depth / 2, z);
        wall.material = wallMat; wall.parent = wallParent; wallMeshes.push(wall);
      } else {
        // floor tile
        const floor = BABYLON.MeshBuilder.CreateBox(`f-${r}-${c}`, { width: TILE, height: 0.1, depth: TILE }, scene);
        floor.position.set(x, 0.05, z);
        floor.material = floorMat; floor.parent = floorParent;
      }
      if (ch === 'T') {
        startPos = new BABYLON.Vector3(x, 0.2, z);
      }
      if (ch === 'H') {
        const hq = BABYLON.MeshBuilder.CreateBox(`hq-${r}-${c}`, { width: TILE, height: depth, depth: TILE }, scene);
        hq.position.set(x, depth / 2, z);
        hq.material = hqMat; hq.parent = overlayParent;
        hqMesh = hq;
        // Label the finish tile
        labelTile(hq, 'Finish', '#0b101a');
      }
    });
  });

  // Player: improved stick figure using nodes and cylinders
  const leftoverTip = scene.getMeshByName('tip');
  if (leftoverTip) leftoverTip.dispose();
  const person = new BABYLON.TransformNode('player', scene);
  person.position.copyFrom(startPos);
  person.position.y = 0.2;
  // Materials
  const skin = new BABYLON.StandardMaterial('skin', scene); skin.diffuseColor = new BABYLON.Color3(1, 0.93, 0.86); skin.specularColor = new BABYLON.Color3(0,0,0);
  const shirt = new BABYLON.StandardMaterial('shirt', scene); shirt.diffuseColor = new BABYLON.Color3.FromHexString('#a2bdc4'); shirt.specularColor = new BABYLON.Color3(0,0,0);
  const pants = new BABYLON.StandardMaterial('pants', scene); pants.diffuseColor = new BABYLON.Color3.FromHexString('#164b8d'); pants.specularColor = new BABYLON.Color3(0,0,0);
  // Torso node + capsule
  const torsoNode = new BABYLON.TransformNode('torsoNode', scene); torsoNode.parent = person; torsoNode.position = new BABYLON.Vector3(0, TILE*0.36/2, 0);
  const torso = BABYLON.MeshBuilder.CreateCapsule('torso', { height: TILE*0.42, radius: TILE*0.10 }, scene);
  torso.material = shirt; torso.parent = torsoNode; torso.position = new BABYLON.Vector3(0, 0, 0);
  // Head
  const head = BABYLON.MeshBuilder.CreateSphere('head', { diameter: TILE*0.18 }, scene);
  head.material = skin; head.parent = person; head.position = new BABYLON.Vector3(0, TILE*0.42 + TILE*0.13, 0);
  // Arms as nodes (pivot at shoulders)
  const armLength = TILE*0.30;
  const armRadius = TILE*0.035;
  const armLNode = new BABYLON.TransformNode('armLNode', scene); armLNode.parent = person; armLNode.position = new BABYLON.Vector3(-TILE*0.15, TILE*0.36, 0);
  const armL = BABYLON.MeshBuilder.CreateCylinder('armL', { height: armLength, diameter: armRadius*2 }, scene);
  armL.material = skin; armL.parent = armLNode; armL.position = new BABYLON.Vector3(0, -armLength/2, 0);
  const armRNode = new BABYLON.TransformNode('armRNode', scene); armRNode.parent = person; armRNode.position = new BABYLON.Vector3(TILE*0.15, TILE*0.36, 0);
  const armR = armL.clone('armR'); armR.parent = armRNode; armR.position = new BABYLON.Vector3(0, -armLength/2, 0);
  // Legs as nodes (pivot at hips)
  const legLength = TILE*0.34;
  const legRadius = TILE*0.045;
  const legLNode = new BABYLON.TransformNode('legLNode', scene); legLNode.parent = person; legLNode.position = new BABYLON.Vector3(-TILE*0.07, TILE*0.18, 0);
  const legL = BABYLON.MeshBuilder.CreateCylinder('legL', { height: legLength, diameter: legRadius*2 }, scene);
  legL.material = pants; legL.parent = legLNode; legL.position = new BABYLON.Vector3(0, -legLength/2, 0);
  const legRNode = new BABYLON.TransformNode('legRNode', scene); legRNode.parent = person; legRNode.position = new BABYLON.Vector3(TILE*0.07, TILE*0.18, 0);
  const legR = legL.clone('legR'); legR.parent = legRNode; legR.position = new BABYLON.Vector3(0, -legLength/2, 0);
  player = person;
  // Default orientation facing up
  player.rotation.y = Math.PI;
  // Store parts for animation (use nodes for proper joint rotation)
  player.metadata = { parts: { armL: armLNode, armR: armRNode, legL: legLNode, legR: legRNode, torsoNode } };

  // Products and hazards as glowing boxes
  const products = [];
  const hazards = [];
  const shards = [];

  // helper: label a tile with GUI text (single crisp layer)
  function labelTile(mesh, text, color = '#0b101a') {
    const plane = BABYLON.MeshBuilder.CreatePlane(`${mesh.name}-label`, { size: TILE * 0.95 }, scene);
    plane.parent = mesh;
    plane.position = new BABYLON.Vector3(0, depth / 2 + 0.01, 0);
    plane.rotation.x = Math.PI / 2;
    plane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_Y; // rotate with camera yaw
    const tex = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(plane, 1024, 512, false);
    const rect = new BABYLON.GUI.Rectangle(); rect.thickness = 0; rect.background = '#00000000';
    const lbl = new BABYLON.GUI.TextBlock();
    lbl.text = text; lbl.color = color; lbl.fontFamily = 'Inter';
    lbl.fontSize = 112; // doubled again per request
    lbl.textWrapping = true; lbl.paddingLeft = '8px'; lbl.paddingRight = '8px';
    lbl.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER;
    lbl.textVerticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_CENTER;
    rect.addControl(lbl); tex.addControl(rect);
    return plane;
  }
  LEVEL.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      const x = (c - LEVEL[0].length / 2) * TILE + TILE / 2;
      const z = (r - LEVEL.length / 2) * TILE + TILE / 2;
      const makeTile = (mat, tag) => {
        const box = BABYLON.MeshBuilder.CreateBox(`${tag}-${r}-${c}`, { width: TILE * 0.9, height: depth, depth: TILE * 0.9 }, scene);
        box.position.set(x, depth / 2, z);
        box.material = mat; box.parent = overlayParent; return box;
      };
      switch (ch) {
        case 'a': {
          const m = makeTile(prodMat, 'prod'); products.push({ mesh: m, id: Product.CASH_APPLICATION, captured: false }); labelTile(m, Product.CASH_APPLICATION); break; }
        case 'l': { const m = makeTile(prodMat, 'prod'); products.push({ mesh: m, id: Product.COLLECTIONS, captured: false }); labelTile(m, Product.COLLECTIONS); break; }
        case 'c': { const m = makeTile(prodMat, 'prod'); products.push({ mesh: m, id: Product.CREDIT, captured: false }); labelTile(m, Product.CREDIT); break; }
        case 'e': { const m = makeTile(prodMat, 'prod'); products.push({ mesh: m, id: Product.ECOMMERCE, captured: false }); labelTile(m, Product.ECOMMERCE); break; }
        case 'i': { const m = makeTile(prodMat, 'prod'); products.push({ mesh: m, id: Product.INVOICING, captured: false }); labelTile(m, Product.INVOICING); break; }
        case 'y': { const m = makeTile(prodMat, 'prod'); products.push({ mesh: m, id: Product.PAYMENTS, captured: false }); labelTile(m, Product.PAYMENTS); break; }
        case 'v': { const m = makeTile(prodMat, 'prod'); products.push({ mesh: m, id: Product.UNIFIED_PLATFORM, captured: false }); labelTile(m, Product.UNIFIED_PLATFORM); break; }
        case 'x': { const m = makeTile(prodMat, 'prod'); products.push({ mesh: m, id: Product.AI_ANALYTICS, captured: false }); labelTile(m, Product.AI_ANALYTICS); break; }
        case 'I': { const m = makeTile(hazMat, 'haz'); hazards.push({ mesh: m, type: PainPoint.MANUAL_INVOICING, active: true }); labelTile(m, PainPoint.MANUAL_INVOICING, '#000'); break; }
        case 'P': { const m = makeTile(hazMat, 'haz'); hazards.push({ mesh: m, type: PainPoint.RIGID_PAYMENT_OPTIONS, active: true }); labelTile(m, PainPoint.RIGID_PAYMENT_OPTIONS, '#000'); break; }
        case 'D': { const m = makeTile(hazMat, 'haz'); hazards.push({ mesh: m, type: PainPoint.MANUAL_MATCHING, active: true }); labelTile(m, PainPoint.MANUAL_MATCHING, '#000'); break; }
        case 'K': { const m = makeTile(hazMat, 'haz'); hazards.push({ mesh: m, type: PainPoint.MANUAL_CREDIT_REVIEWS, active: true }); labelTile(m, PainPoint.MANUAL_CREDIT_REVIEWS, '#000'); break; }
        case 'L': { const m = makeTile(hazMat, 'haz'); hazards.push({ mesh: m, type: PainPoint.MANUAL_COLLECTIONS, active: true }); labelTile(m, PainPoint.MANUAL_COLLECTIONS, '#000'); break; }
        case 'R': { const m = makeTile(hazMat, 'haz'); hazards.push({ mesh: m, type: PainPoint.NO_REAL_TIME_INTELLIGENCE, active: true }); labelTile(m, PainPoint.NO_REAL_TIME_INTELLIGENCE, '#000'); break; }
        case 'U': { const m = makeTile(hazMat, 'haz'); hazards.push({ mesh: m, type: PainPoint.NO_DIGITAL_ORDERING, active: true }); labelTile(m, PainPoint.NO_DIGITAL_ORDERING, '#000'); break; }
        case 'S': { const m = makeTile(hazMat, 'haz'); hazards.push({ mesh: m, type: PainPoint.DISJOINTED_SYSTEMS, active: true }); labelTile(m, PainPoint.DISJOINTED_SYSTEMS, '#000'); break; }
      }
    });
  });

  // Simple movement
  const keys = { up: false, down: false, left: false, right: false, run: false };
  window.addEventListener('keydown', (e) => { set(e.key, true); });
  window.addEventListener('keyup', (e) => { set(e.key, false); });
  function set(k, v){
    if (k === 'ArrowUp' || k === 'w' || k === 'W') keys.up = v;
    if (k === 'ArrowDown' || k === 's' || k === 'S') keys.down = v;
    // Fix inverted controls: A = left, D = right
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = v;
    if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = v;
    if (k === 'Shift') keys.run = v;
  }

  scene.onBeforeRenderObservable.add(() => {
    const dt = engine.getDeltaTime() / 1000;
    // Smooth startup zoom only after intro popup is dismissed
    if (allowZoom) {
      if (scene._startZoomTime === undefined) {
        scene._startZoomTime = 0;
        scene._startZoomFrom = camera.radius;
        scene._startZoomTo = camera.radius * 0.7; // zoom in 30%
      }
      if (scene._startZoomTime < 3) {
        scene._startZoomTime += dt;
        const t = Math.min(1, scene._startZoomTime / 3);
        camera.radius = BABYLON.Scalar.Lerp(scene._startZoomFrom, scene._startZoomTo, t);
      }
    }
    const spd = (keys.run ? 7 : 4);
    // Rotation with A/D only (inverted per request)
    const turnInput = (keys.right?1:0) - (keys.left?1:0);
    if (turnInput !== 0) {
      const turnRate = 1.8;
      player.rotation.y += turnInput * turnRate * dt;
    }
    // Movement with W/S relative to arrow orientation
    const forward = new BABYLON.Vector3(Math.sin(player.rotation.y), 0, Math.cos(player.rotation.y));
    let move = new BABYLON.Vector3(0,0,0);
    // Invert W/S directions: W = backward, S = forward
    if (keys.up) move.addInPlace(forward.scale(-1));
    if (keys.down) move.addInPlace(forward);
    if (move.length() > 0) {
      move = move.normalize().scale(spd * dt);
      const next = player.position.add(move);
      const half = TILE * 0.45;
      const aabbHit = (pos, boxPos) => Math.abs(pos.x - boxPos.x) < half && Math.abs(pos.z - boxPos.z) < half;
      let blocked = wallMeshes.some(w => aabbHit(next, w.position)) || hazards.some(h => h.active && aabbHit(next, h.mesh.position));
      if (!blocked) player.position.copyFrom(next);
    }
    // Finish detection
    if (!gameOver && hqMesh && BABYLON.Vector3.Distance(player.position, hqMesh.position) < TILE * 0.6) {
      gameOver = true;
      showFinishPopup();
    }
    camera.setTarget(player.position);
    // Lock camera to arrow heading with no latency
    const desiredAlpha = Math.PI/2 - player.rotation.y;
    camera.alpha = desiredAlpha;

    // Simple running animation when W is pressed (reverse swing direction)
    const parts = player.metadata && player.metadata.parts;
    if (parts) {
      const speed = 6; // swing speed
      const amp = 0.5; // swing amplitude in radians
      const t = performance.now() / 1000 * speed;
      const active = keys.up; // run when W pressed
      const swing = active ? Math.sin(t) * amp : 0;
      // reverse pattern: left arm back when left leg forward
      parts.armL.rotation.x = -swing;
      parts.armR.rotation.x = swing;
      parts.legL.rotation.x = swing * 0.9;
      parts.legR.rotation.x = -swing * 0.9;
    }

    // update debris shards
    for (let i = shards.length - 1; i >= 0; i--) {
      const s = shards[i];
      s.m.position.addInPlace(s.v.scale(dt));
      s.m.visibility = Math.max(0, s.m.visibility - dt * 1.5);
      s.life -= dt; if (s.life <= 0) { s.m.dispose(); shards.splice(i, 1); }
    }
  });

  // Capture logic: overlap with products; animate lightning to hazards, shatter, and show popup
  const unlockSet = new Set();
  function shatter(mesh, mat) {
    const count = 18;
    for (let i = 0; i < count; i++) {
      const piece = BABYLON.MeshBuilder.CreateBox('shard', { size: TILE * 0.15 }, scene);
      piece.position = mesh.position.clone();
      piece.material = mat;
      const dir = new BABYLON.Vector3((Math.random()-0.5), Math.random()*0.8, (Math.random()-0.5)).normalize().scale(3 + Math.random()*2);
      shards.push({ m: piece, v: dir, life: 0.6 });
    }
    mesh.setEnabled(false);
  }
  function showPopup(productId, pains) {
    if (guiTex) guiTex.dispose();
    guiTex = BABYLON.GUI.AdvancedDynamicTexture.CreateFullscreenUI('popup');
    const panel = new BABYLON.GUI.Rectangle();
    panel.width = '44%'; 
    panel.adaptHeightToChildren = true;
    panel.thickness = 1.5;
    panel.color = '#e0e6f0'; 
    panel.background = '#ffffffee'; 
    panel.cornerRadius = 12;
    panel.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER;
    panel.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_BOTTOM;
    panel.paddingTop = '20px';
    panel.paddingBottom = '20px';
    panel.paddingLeft = '20px';
    panel.paddingRight = '20px';
    guiTex.addControl(panel);

    const stack = new BABYLON.GUI.StackPanel(); 
    stack.width = '100%'; 
    stack.adaptHeightToChildren = true;
    stack.spacing = 15; 
    panel.addControl(stack);

    const detail = productDetails[productId] || { description: '', painPoints: [], benefits: [] };

    // Product Name (Header)
    const title = new BABYLON.GUI.TextBlock(); 
    title.text = `${productId}`; 
    title.color = '#0b1a27'; 
    title.fontSize = 20; 
    title.fontStyle = 'bold'; 
    title.height = '28px';
    title.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER; 
    title.paddingBottom = '8px';
    stack.addControl(title);

    // Product Description
    const desc = new BABYLON.GUI.TextBlock(); 
    desc.text = detail.description; 
    desc.color = '#26323e'; 
    desc.fontSize = 14; 
    desc.fontStyle = 'bold'; 
    desc.textWrapping = true; 
    desc.resizeToFit = true;
    desc.paddingBottom = '12px';
    stack.addControl(desc);

    // Benefits Container
    const benefitsContainer = new BABYLON.GUI.Rectangle();
    benefitsContainer.width = '100%'; 
    benefitsContainer.adaptHeightToChildren = true;
    benefitsContainer.thickness = 1.5; 
    benefitsContainer.color = '#1F8F6C'; 
    benefitsContainer.background = '#9FFFCE'; 
    benefitsContainer.cornerRadius = 8;
    benefitsContainer.paddingTop = '12px'; 
    benefitsContainer.paddingBottom = '12px';
    benefitsContainer.paddingLeft = '12px';
    benefitsContainer.paddingRight = '12px';
    
    const benefitsStack = new BABYLON.GUI.StackPanel(); 
    benefitsStack.width = '100%'; 
    benefitsStack.adaptHeightToChildren = true;
    benefitsStack.spacing = 6; 
    benefitsContainer.addControl(benefitsStack);
    
    const benefitsHeader = new BABYLON.GUI.TextBlock(); 
    benefitsHeader.text = 'Benefits:'; 
    benefitsHeader.color = '#0b1a27'; 
    benefitsHeader.fontSize = 15; 
    benefitsHeader.height = '20px';
    benefitsHeader.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
    benefitsStack.addControl(benefitsHeader);
    
    const benefitsText = new BABYLON.GUI.TextBlock(); 
    benefitsText.text = `${detail.benefits.map(b => '• ' + b).join('\n')}`; 
    benefitsText.color = '#26323e'; 
    benefitsText.fontSize = 12; 
    benefitsText.textWrapping = true; 
    benefitsText.resizeToFit = true; 
    benefitsText.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT; 
    benefitsText.lineSpacing = 4;
    benefitsText.paddingLeft = '8px';
    benefitsText.paddingRight = '8px';
    benefitsText.paddingTop = '4px';
    benefitsText.paddingBottom = '4px';
    benefitsStack.addControl(benefitsText);
    
    stack.addControl(benefitsContainer);

    // Pain Points Container
    const painsContainer = new BABYLON.GUI.Rectangle();
    painsContainer.width = '100%'; 
    painsContainer.adaptHeightToChildren = true;
    painsContainer.thickness = 1.5; 
    painsContainer.color = '#8E7FD6'; 
    painsContainer.background = '#D2C7FF'; 
    painsContainer.cornerRadius = 8;
    painsContainer.paddingTop = '12px'; 
    painsContainer.paddingBottom = '12px';
    painsContainer.paddingLeft = '12px';
    painsContainer.paddingRight = '12px';
    
    const painsStack = new BABYLON.GUI.StackPanel(); 
    painsStack.width = '100%'; 
    painsStack.adaptHeightToChildren = true;
    painsStack.spacing = 6; 
    painsContainer.addControl(painsStack);
    
    const painsHeader = new BABYLON.GUI.TextBlock(); 
    painsHeader.text = 'Pain Points Resolved:'; 
    painsHeader.color = '#0b1a27'; 
    painsHeader.fontSize = 15; 
    painsHeader.height = '20px';
    painsHeader.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
    painsStack.addControl(painsHeader);
    
    const painsText = new BABYLON.GUI.TextBlock(); 
    painsText.text = `${detail.painPoints.map(p => '• ' + p).join('\n')}`; 
    painsText.color = '#26323e'; 
    painsText.fontSize = 12; 
    painsText.textWrapping = true; 
    painsText.resizeToFit = true; 
    painsText.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT; 
    painsText.lineSpacing = 4;
    painsText.paddingLeft = '8px';
    painsText.paddingRight = '8px';
    painsText.paddingTop = '4px';
    painsText.paddingBottom = '4px';
    painsStack.addControl(painsText);
    
    stack.addControl(painsContainer);

    // Buttons Row
    const btnGrid = new BABYLON.GUI.Grid(); 
    btnGrid.width = '100%'; 
    btnGrid.height = '52px';
    btnGrid.addColumnDefinition(0.5, false); 
    btnGrid.addColumnDefinition(0.5, false);
    
    const btnContinue = BABYLON.GUI.Button.CreateSimpleButton('ok', 'Continue'); 
    btnContinue.width = '160px'; 
    btnContinue.height = '44px'; 
    btnContinue.color = '#ffffff'; 
    btnContinue.background = '#1976d2'; 
    btnContinue.thickness = 0; 
    btnContinue.cornerRadius = 8; 
    btnContinue.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT; 
    btnContinue.onPointerUpObservable.add(() => { 
      guiTex.dispose(); 
      guiTex = null; 
    });
    
    const btnLearn = BABYLON.GUI.Button.CreateSimpleButton('learn', 'More Information'); 
    btnLearn.width = '220px'; 
    btnLearn.height = '44px'; 
    btnLearn.color = '#1976d2'; 
    btnLearn.background = '#ffffff'; 
    btnLearn.alpha = 1; 
    btnLearn.thickness = 1.5; 
    btnLearn.color = '#1976d2'; 
    btnLearn.cornerRadius = 8; 
    btnLearn.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_RIGHT; 
    btnLearn.onPointerUpObservable.add(() => {
      const url = productUrls[productId] || 'https://www.billtrust.com/products/'; 
      window.open(url, '_blank');
    });
    
    btnGrid.addControl(btnContinue, 0, 0); 
    btnGrid.addControl(btnLearn, 0, 1);
    stack.addControl(btnGrid);
  }
  function showFinishPopup() {
    if (guiTex) guiTex.dispose();
    guiTex = BABYLON.GUI.AdvancedDynamicTexture.CreateFullscreenUI('finish');
    const panel = new BABYLON.GUI.Rectangle();
    panel.width = '44%'; 
    panel.adaptHeightToChildren = true;
    panel.thickness = 1.5; 
    panel.color = '#e0e6f0'; 
    panel.background = '#ffffffee'; 
    panel.cornerRadius = 12;
    panel.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER;
    panel.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_CENTER;
    panel.paddingTop = '20px';
    panel.paddingBottom = '20px';
    panel.paddingLeft = '20px';
    panel.paddingRight = '20px';
    guiTex.addControl(panel);

    const stack = new BABYLON.GUI.StackPanel(); 
    stack.width = '100%'; 
    stack.adaptHeightToChildren = true;
    stack.spacing = 15; 
    panel.addControl(stack);
    
    const title = new BABYLON.GUI.TextBlock(); 
    title.text = 'Congratulations!'; 
    title.color = '#0b1a27'; 
    title.fontSize = 24; 
    title.height = '30px'; 
    title.fontStyle = 'bold';
    title.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER; 
    stack.addControl(title);
    
    const msg = new BABYLON.GUI.TextBlock(); 
    msg.text = 'You have completed the run and hopefully learned more about Billtrust\'s products.'; 
    msg.color = '#26323e'; 
    msg.fontSize = 16; 
    msg.textWrapping = true; 
    msg.resizeToFit = true;
    msg.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER;
    msg.paddingBottom = '10px';
    stack.addControl(msg);
    
    const btnRow = new BABYLON.GUI.StackPanel(); 
    btnRow.isHorizontal = true; 
    btnRow.height = '50px'; 
    btnRow.spacing = 16; 
    btnRow.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER; 
    stack.addControl(btnRow);
    
    const btnHome = BABYLON.GUI.Button.CreateSimpleButton('home', 'Back to Main Page'); 
    btnHome.width = '200px'; 
    btnHome.height = '44px'; 
    btnHome.color = '#ffffff'; 
    btnHome.background = '#4935ba'; 
    btnHome.thickness = 0; 
    btnHome.cornerRadius = 8; 
    btnHome.onPointerUpObservable.add(() => { window.location.href = 'index.html'; }); 
    btnRow.addControl(btnHome);
    
    const btnLearn = BABYLON.GUI.Button.CreateSimpleButton('visit', 'Visit Billtrust'); 
    btnLearn.width = '180px'; 
    btnLearn.height = '44px'; 
    btnLearn.color = '#4935ba'; 
    btnLearn.background = '#ffffff'; 
    btnLearn.thickness = 1.5; 
    btnLearn.color = '#4935ba';
    btnLearn.cornerRadius = 8; 
    btnLearn.onPointerUpObservable.add(() => { window.open('https://www.billtrust.com', '_blank'); }); 
    btnRow.addControl(btnLearn);
  }
  function drawLightningPath(from, to) {
    const points = [];
    const segs = 14;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = BABYLON.Vector3.Lerp(from, to, t);
      const off = new BABYLON.Vector3((Math.random()-0.5) * 0.2, 0, (Math.random()-0.5) * 0.2);
      points.push(p.add(off));
    }
    const tube = BABYLON.MeshBuilder.CreateTube('bolt', { path: points, radius: 0.05, tessellation: 6, updatable: false }, scene);
    const mat = new BABYLON.StandardMaterial('boltMat', scene); mat.emissiveColor = COLORS.neon; mat.diffuseColor = COLORS.neon; tube.material = mat;
    return tube;
  }
  function animateLightning(fromMesh, toMesh, onDone) {
    const bolt = drawLightningPath(fromMesh.position.add(new BABYLON.Vector3(0, 0.4, 0)), toMesh.position.add(new BABYLON.Vector3(0, 0.4, 0)));
    let t = 0;
    const sub = scene.onBeforeRenderObservable.add(() => {
      const dt = engine.getDeltaTime() / 1000;
      t += dt;
      bolt.visibility = 1 - Math.min(1, t / 0.25);
      if (t >= 0.25) {
        bolt.dispose();
        scene.onBeforeRenderObservable.remove(sub);
        onDone && onDone();
      }
    });
  }
  scene.onBeforeRenderObservable.add(() => {
    products.forEach(p => {
      if (p.captured) return;
      if (BABYLON.Vector3.Distance(player.position, p.mesh.position) < TILE * 0.6) {
        p.captured = true; unlockSet.add(p.id);
        // Visual change for captured
        p.mesh.material = floorMat; p.mesh.visibility = 0.8;
        // Neutralize hazards for this product via lightning and shatter
        const resolves = productToPain[p.id] || [];
        const targets = hazards.filter(h => resolves.includes(h.type) && h.active);
        let doneCount = 0;
        if (targets.length === 0) {
          setTimeout(() => showPopup(p.id, resolves), 1000);
        } else {
          targets.forEach(h => {
            animateLightning(p.mesh, h.mesh, () => {
              if (h.active) { h.active = false; shatter(h.mesh, hazMat); }
              doneCount++;
              if (doneCount === targets.length) setTimeout(() => showPopup(p.id, resolves), 1000);
            });
          });
        }
      }
    });
    hudEl.textContent = `Products: ${unlockSet.size}/8 • Pain Points Active: ${hazards.filter(h=>h.active).length}`;
  });

  // Build Intro UI overlay
  createIntroUI(scene, () => {
    // onStart
    if (guiTex) { guiTex.dispose(); guiTex = null; }
  });

  return scene;
}

scene = createScene();
engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => engine.resize());

// Intro UI with rules and mapping
function createIntroUI(scene, onStart) {
  guiTex = BABYLON.GUI.AdvancedDynamicTexture.CreateFullscreenUI('ui');

  // Use Rectangle with adaptHeightToChildren for content-based sizing
  const panel = new BABYLON.GUI.Rectangle();
  panel.width = '85%';
  panel.adaptHeightToChildren = true;
  panel.thickness = 1.5;
  panel.color = '#e0e6f0';
  panel.background = '#ffffffee';
  panel.cornerRadius = 12;
  panel.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER;
  panel.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_CENTER;
  panel.paddingTop = '30px';
  panel.paddingBottom = '30px';
  panel.paddingLeft = '30px';
  panel.paddingRight = '30px';
  guiTex.addControl(panel);

  const stack = new BABYLON.GUI.StackPanel(); 
  stack.width = '100%'; 
  stack.adaptHeightToChildren = true;
  stack.spacing = 20; 
  panel.addControl(stack);

  // Title
  const title = new BABYLON.GUI.TextBlock(); 
  title.text = 'Billtrust Product Game Rules'; 
  title.color = '#0b1a27'; 
  title.fontSize = 28; 
  title.height = '40px'; 
  title.fontStyle = 'bold';
  title.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER;
  stack.addControl(title);
  
  // Purple divider bar
  const bar = new BABYLON.GUI.Rectangle(); 
  bar.width = '100%'; 
  bar.height = '4px'; 
  bar.thickness = 0; 
  bar.background = '#4935ba'; 
  stack.addControl(bar);

  // Rules Section
  const rulesBox = new BABYLON.GUI.Rectangle(); 
  rulesBox.width = '100%'; 
  rulesBox.adaptHeightToChildren = true;
  rulesBox.thickness = 2; 
  rulesBox.color = '#4935ba'; 
  rulesBox.background = '#95ebff'; 
  rulesBox.cornerRadius = 12;
  rulesBox.paddingTop = '15px';
  rulesBox.paddingBottom = '15px';
  rulesBox.paddingLeft = '15px';
  rulesBox.paddingRight = '15px';
  stack.addControl(rulesBox);
  
  const rulesWrap = new BABYLON.GUI.StackPanel(); 
  rulesWrap.width = '100%'; 
  rulesWrap.adaptHeightToChildren = true;
  rulesWrap.spacing = 10;
  rulesBox.addControl(rulesWrap);
  
  const rulesHdr = new BABYLON.GUI.TextBlock(); 
  rulesHdr.text = 'How to play'; 
  rulesHdr.color = '#0b1a27'; 
  rulesHdr.fontSize = 18; 
  rulesHdr.height = '25px';
  rulesHdr.fontStyle = 'bold';
  rulesHdr.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT; 
  rulesWrap.addControl(rulesHdr);
  
  const rules = new BABYLON.GUI.TextBlock(); 
  rules.text = [
    '• Navigate with WASD or arrow keys. Hold Shift to run.',
    '• Maze walls block movement.',
    '• Avoid red pain points until the matching green product is captured.',
    '• Capture at least 2 products (up to all 8) to boost your score.',
    '• Reach the Finish tile to complete the run.',
    '• Press R to reshuffle for a fresh layout.'
  ].join('\n'); 
  rules.color = '#26323e'; 
  rules.fontSize = 14; 
  rules.resizeToFit = true;
  rules.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT; 
  rules.textWrapping = true; 
  rules.lineSpacing = 6; 
  rules.paddingLeft = '8px';
  rules.paddingRight = '8px';
  rules.paddingTop = '4px';
  rules.paddingBottom = '8px';
  rulesWrap.addControl(rules);

  // Products & Pain Points Section
  const mappingBox = new BABYLON.GUI.Rectangle(); 
  mappingBox.width = '100%'; 
  mappingBox.adaptHeightToChildren = true;
  mappingBox.thickness = 2; 
  mappingBox.color = '#4935ba'; 
  mappingBox.background = '#d2c7ff'; 
  mappingBox.cornerRadius = 12;
  mappingBox.paddingTop = '15px';
  mappingBox.paddingBottom = '15px';
  mappingBox.paddingLeft = '15px';
  mappingBox.paddingRight = '15px';
  stack.addControl(mappingBox);
  
  const mapWrap = new BABYLON.GUI.StackPanel(); 
  mapWrap.width = '100%'; 
  mapWrap.adaptHeightToChildren = true;
  mapWrap.spacing = 10;
  mappingBox.addControl(mapWrap);
  
  const mappingHeader = new BABYLON.GUI.TextBlock(); 
  mappingHeader.text = 'How Billtrust products resolve common Accounts Receivable pain points'; 
  mappingHeader.color = '#0b1a27'; 
  mappingHeader.fontSize = 18; 
  mappingHeader.height = '25px';
  mappingHeader.fontStyle = 'bold';
  mappingHeader.textWrapping = true; 
  mappingHeader.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT; 
  mapWrap.addControl(mappingHeader);

  // Product mapping text
  const mapText = new BABYLON.GUI.TextBlock();
  mapText.text = productOrder.map((prod, idx) => {
    const pains = (productToPain[prod] || []).map(p => painPointDescriptions[p]).join('; ');
    return `${idx + 1}. Billtrust ${prod} helps customers overcome: ${pains}`;
  }).join('\n\n');
  mapText.color = '#26323e'; 
  mapText.fontSize = 12;
  mapText.resizeToFit = true;
  mapText.textWrapping = true; 
  mapText.lineSpacing = 2;
  mapText.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT; 
  mapText.paddingLeft = '8px';
  mapText.paddingRight = '8px';
  mapText.paddingTop = '4px';
  mapText.paddingBottom = '8px';
  mapWrap.addControl(mapText);

  // Start Game Button
  const startBtn = BABYLON.GUI.Button.CreateSimpleButton('start', 'Start Game');
  startBtn.width = '220px'; 
  startBtn.height = '50px'; 
  startBtn.color = '#ffffff'; 
  startBtn.background = '#4935ba'; 
  startBtn.thickness = 0; 
  startBtn.cornerRadius = 10;
  startBtn.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER;
  startBtn.onPointerUpObservable.add(() => { 
    allowZoom = true; 
    onStart(); 
  });
  stack.addControl(startBtn);
}


