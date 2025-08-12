const TILE = 40;
const WORLD_COLS = 20;
const WORLD_ROWS = 13;
const WORLD_W = WORLD_COLS * TILE;
const WORLD_H = WORLD_ROWS * TILE;
const RULES_W = 360;
const GUTTER = 24;
const LEFT_MARGIN = 16;

const PainPoint = {
  INTEGRATION: "Integration",
  CASH_POSTING: "Cash Posting",
  DISPUTES: "Disputes",
  CREDIT_RISK: "Credit Risk",
  COLLECTIONS: "Collections",
  REPORTING: "Reporting",
  UX_ADOPTION: "UX / Adoption",
  COMPLIANCE: "Compliance",
};

const Product = {
  CASH_APP: "Cash App",
  COLLECTIONS: "Collections",
  CREDIT: "Credit",
  ECOMMERCE: "eComm",
  INVOICING: "Invoicing",
  PAYMENTS: "Payments",
  SERVICES: "Services",
};

const productToPain = {
  [Product.CASH_APP]: [PainPoint.CASH_POSTING],
  [Product.COLLECTIONS]: [PainPoint.COLLECTIONS],
  [Product.CREDIT]: [PainPoint.CREDIT_RISK],
  [Product.ECOMMERCE]: [PainPoint.INTEGRATION],
  [Product.INVOICING]: [PainPoint.REPORTING],
  [Product.PAYMENTS]: [PainPoint.UX_ADOPTION],
  [Product.SERVICES]: [PainPoint.COMPLIANCE, PainPoint.DISPUTES],
};

const productBlurbs = {
  [Product.CASH_APP]: "Automates matching of payments to invoices to eliminate cash posting delays.",
  [Product.COLLECTIONS]: "Streamlines collection workflows and prioritization to speed cash recovery.",
  [Product.CREDIT]: "Improves credit decisions with data-driven risk assessment.",
  [Product.ECOMMERCE]: "Modernizes order-to-cash with seamless digital experiences and integrations.",
  [Product.INVOICING]: "Delivers accurate, digital invoices with better tracking and reporting.",
  [Product.PAYMENTS]: "Enables secure, flexible payment options your customers adopt.",
  [Product.SERVICES]: "Experts that enhance compliance, security, and dispute resolution.",
};

const painBlurbs = {
  [PainPoint.INTEGRATION]: "Disconnected systems and manual handoffs slow cash flow.",
  [PainPoint.CASH_POSTING]: "Delayed payment application leads to poor visibility and errors.",
  [PainPoint.DISPUTES]: "Unresolved deductions and disputes extend DSO.",
  [PainPoint.CREDIT_RISK]: "Limited data leads to inconsistent credit decisions.",
  [PainPoint.COLLECTIONS]: "Unprioritized collections effort reduces effectiveness.",
  [PainPoint.REPORTING]: "Fragmented data limits insight and forecasting.",
  [PainPoint.UX_ADOPTION]: "Clunky experiences reduce customer payment adoption.",
  [PainPoint.COMPLIANCE]: "Manual processes increase compliance and security risk.",
};

const LEVEL = [
  "####################",
  "#..i#..R..#..S..H..#",
  "#.####.####.####.###",
  "#..l..U..#..e..I..#",
  "###.#.###.#.###.#.##",
  "#..P..##..D..##..#.#",
  "##.##.##.###.##.##.#",
  "#T.a#..K..##c..L.#.#",
  "##.##.##.###.##.##.#",
  "#..y..##..v..##..#.#",
  "###.#.###.#.###.#.##",
  "####################",
  "####################",
];

class PlayScene extends Phaser.Scene {
  constructor() { super('play'); }
  preload() {}
  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(0x092f35);

    // Left rules panel UI (fixed to screen)
    const rulesX = LEFT_MARGIN;
    const rulesY = 80;
    const gfx = this.add.graphics();
    gfx.fillStyle(0x1c1e2d, 1);
    gfx.fillRoundedRect(rulesX, rulesY, RULES_W, 300, 8);
    gfx.lineStyle(2, 0x5a5e7a, 1);
    gfx.strokeRoundedRect(rulesX, rulesY, RULES_W, 300, 8);
    const rulesText = [
      'Rules:',
      '- Use WASD/Arrows to move',
      '- Walls stop you (maze)',
      '- Avoid pain points until mitigated',
      '- Collect at least 2 products (max 7)',
      '- Then reach HQ to finish',
      '- Press R to reshuffle a new run',
    ].join('\n');
    this.add.text(rulesX + 12, rulesY + 10, rulesText, { fontFamily: 'monospace', fontSize: '16px', color: '#e8e8f0', wordWrap: { width: RULES_W - 24 } }).setScrollFactor(0);

    // Playfield origin (top-left) in world coordinates — center the maze on screen
    const originX = Math.round((width - WORLD_W) / 2);
    const originY = Math.round((height - WORLD_H) / 2);

    // Maze layers
    this.physics.world.setBounds(originX, originY, WORLD_W, WORLD_H);
    const walls = [];
    const hazards = this.add.group();
    const products = [];
    const floors = [];
    let playerStart = { x: originX + TILE / 2, y: originY + TILE / 2 };
    let goalTile = null;

    const wallColor = 0x001f24;     // darker walls
    let floorColor = 0x143a3f;      // base path color
    const strokeColorDark = 0x09171a; // dark contrasting stroke
    const strokeAlpha = 0.5;         // thin, subtle stroke
    const cornerRadius = 10;
    const hazardColor = 0xbf2049;   // accent red for pain points
    const productColor = 0x54ba66;  // primary green for products
    const goalColor = 0xfbb724;     // accent yellow for HQ

    const drawRoundedBox = (x, y, w, h, color) => {
      const g = this.add.graphics();
      // manual drop shadow for depth
      g.fillStyle(0x000000, 0.25);
      g.fillRoundedRect(x - w / 2 + 2, y - h / 2 + 3, w, h, cornerRadius);
      // base fill and stroke
      g.lineStyle(1, strokeColorDark, strokeAlpha);
      g.fillStyle(color, 1);
      g.fillRoundedRect(x - w / 2, y - h / 2, w, h, cornerRadius);
      g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, cornerRadius);
      // neon edge accent
      const neonEdge = (base) => {
        g.lineStyle(4, base, 0.2);
        g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, cornerRadius);
        g.lineStyle(8, base, 0.08);
        g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, cornerRadius);
      };
      if (color === productColor) neonEdge(0x38e7c8);
      if (color === hazardColor) neonEdge(0xff6b8a);
      if (color === goalColor) neonEdge(0xffd98a);
      return g;
    };

    const walkableSet = new Set();
    const wallCells = [];
    const floorCanvas = this.add.graphics().setDepth(0);
    const wallCanvas = this.add.graphics().setDepth(1);
    const redrawFloors = () => {
      floorCanvas.clear();
      const shadowOffset = 3;
      // soft shadow pass for depth
      floorCanvas.fillStyle(0x0a1e22, 0.35);
      for (const f of floors) {
        floorCanvas.fillRect(
          f.cx - TILE / 2 + shadowOffset,
          f.cy - TILE / 2 + shadowOffset,
          TILE,
          TILE
        );
      }
      // main fill
      floorCanvas.fillStyle(floorColor, 1);
      for (const f of floors) {
        floorCanvas.fillRect(f.cx - TILE / 2, f.cy - TILE / 2, TILE, TILE);
      }
    };
    const redrawWalls = () => {
      wallCanvas.clear();
      const shadowOffset = 2;
      // soft shadow under walls
      wallCanvas.fillStyle(0x00080a, 0.45);
      for (const w of wallCells) {
        wallCanvas.fillRect(
          w.cx - TILE / 2 + shadowOffset,
          w.cy - TILE / 2 + shadowOffset,
          TILE,
          TILE
        );
      }
      // main wall mass
      wallCanvas.fillStyle(wallColor, 1);
      for (const w of wallCells) {
        wallCanvas.fillRect(w.cx - TILE / 2, w.cy - TILE / 2, TILE, TILE);
      }
    };

    const addSheen = (x, y, w, h, delay = 0) => {
      const sheen = this.add.rectangle(x - w / 2, y, Math.max(10, Math.floor(w * 0.2)), Math.floor(h * 1.2), 0xffffff, 0.08)
        .setOrigin(0, 0.5);
      sheen.angle = 25;
      sheen.setDepth(100);
      this.tweens.add({ targets: sheen, x: x + w / 2, duration: 1200, ease: 'Sine.easeInOut', delay, onComplete: () => sheen.destroy() });
    };

    const drawArrowIcon = (x, y, size) => {
      const g = this.add.graphics();
      g.setDepth(60);
      g.lineStyle(1, strokeColorDark, strokeAlpha);
      g.fillStyle(0xf4f4f4, 1);
      const half = size / 2;
      const h = Math.max(6, Math.floor(size * 0.35));
      g.beginPath();
      g.moveTo(half, 0);                 // tip (pointing right by default)
      g.lineTo(-half, -h);
      g.lineTo(-half, h);
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.x = x; g.y = y;
      return g;
    };

    const addOneLineFitted = (x, y, label, maxWidth, color = '#14141c') => {
      // Smaller uniform size with padding on all sides and safe scaling to fit
      const uniformSize =7;
      const pad = 1; // only a couple of pixels of padding
      const wrapWidth = Math.max(4, maxWidth - pad * 1);
      const allowedHeight = Math.max(4, TILE - pad * 1);
      const t = this.add.text(x, y, label, {
        fontFamily: 'Inter',
        fontSize: `${uniformSize}px`,
        color,
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: wrapWidth, useAdvancedWrap: true },
        lineSpacing: 0,
      }).setOrigin(0.5);
      // Scale uniformly to keep within padded bounds
      const sx = Math.min(1, wrapWidth / t.width);
      const sy = Math.min(1, allowedHeight / t.height);
      const s = Math.min(sx, sy);
      if (s < 1) t.setScale(s);
      return t;
    };

    // Build level
    for (let r = 0; r < LEVEL.length; r++) {
      for (let c = 0; c < LEVEL[r].length; c++) {
        const ch = LEVEL[r][c];
        const cx = originX + c * TILE + TILE / 2;
        const cy = originY + r * TILE + TILE / 2;
        if (ch === '#') {
          // Invisible body for collisions + rounded visual
          const body = this.add.rectangle(cx, cy, TILE, TILE, 0x000000, 0).setOrigin(0.5);
          this.physics.add.existing(body, true); // static collider
          // Walls drawn via wallCanvas for a solid mass look
          wallCells.push({ cx, cy });
          walls.push(body);
        } else if (ch === '.') {
          // Defer drawing floors to pipeline pass
          floors.push({ cx, cy, col: c, row: r });
          walkableSet.add(`${c},${r}`);
        } else if (ch === 'H') {
          const body = this.add.rectangle(cx, cy, TILE, TILE, 0x000000, 0).setOrigin(0.5);
          this.physics.add.existing(body, true);
          drawRoundedBox(cx, cy, TILE, TILE, goalColor);
          this.add.text(cx, cy, 'HQ', { color: '#14141c', fontSize: '16px', fontFamily: 'Inter', fontStyle: 'bold' }).setOrigin(0.5);
          goalTile = body;
          walkableSet.add(`${c},${r}`);
        } else if (ch === 'T') {
          playerStart = { x: cx, y: cy };
          floors.push({ cx, cy, col: c, row: r });
          walkableSet.add(`${c},${r}`);
        } else {
          // treat any other as floor for robustness
          floors.push({ cx, cy, col: c, row: r });
          walkableSet.add(`${c},${r}`);
        }
      }
    }

    // Draw solid floors and walls after collecting cells
    redrawFloors();
    redrawWalls();

    // Progressive path brightening as user progresses (by products collected)
    const brightenPath = () => {
      const progress = Math.min(1, unlocked.size / Object.values(Product).length);
      // Interpolate from base path (0x143a3f) to lighter teal (0x1d5860)
      const from = { r: 0x14, g: 0x3a, b: 0x3f };
      const to = { r: 0x1d, g: 0x58, b: 0x60 };
      const mix = (a, b) => Math.round(a + (b - a) * progress);
      const r = mix(from.r, to.r), g = mix(from.g, to.g), b = mix(from.b, to.b);
      floorColor = (r << 16) | (g << 8) | b;
      // Redraw solid floor layer
      redrawFloors();
    };

    // Random placement of products (left side) and hazards (right side)
    function shuffle(array) { for (let i = array.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [array[i], array[j]] = [array[j], array[i]]; } return array; }
    const midCol = Math.floor(WORLD_COLS / 2);
    const leftFloors = floors.filter(f => f.col < midCol);
    const rightFloors = floors.filter(f => f.col >= midCol);
    shuffle(leftFloors);
    shuffle(rightFloors);

    // Place all products ensuring no two are adjacent (including diagonals)
    const productIds = Object.values(Product);
    const placedProductCells = new Set();
    let lfIndex = 0;
    const placeProductAt = (spot, id) => {
      const p = this.add.rectangle(spot.cx, spot.cy, TILE, TILE, 0x000000, 0).setOrigin(0.5);
      this.physics.add.existing(p, true);
      products.push(p);
      const gfx = drawRoundedBox(spot.cx, spot.cy, TILE, TILE, productColor);
      const txt = addOneLineFitted(spot.cx, spot.cy, id, TILE - 10, '#14141c');
      p.setData('productId', id);
      p.setData('gfx', gfx);
      p.setData('text', txt);
      placedProductCells.add(`${spot.col},${spot.row}`);
    };
    productIds.forEach((id) => {
      let placed = false;
      while (lfIndex < leftFloors.length && !placed) {
        const spot = leftFloors[lfIndex++];
        let adjacent = false;
        for (const key of placedProductCells) {
          const [c, r] = key.split(',').map(Number);
          if (Math.abs(c - spot.col) <= 1 && Math.abs(r - spot.row) <= 1) { adjacent = true; break; }
        }
        if (adjacent) continue;
        // Invisible body + rounded visual
        const body = this.add.rectangle(spot.cx, spot.cy, TILE, TILE, 0x000000, 0).setOrigin(0.5);
        this.physics.add.existing(body, true);
        const gfx = drawRoundedBox(spot.cx, spot.cy, TILE, TILE, productColor); gfx.setDepth(55);
        products.push(body);
        const txt = addOneLineFitted(spot.cx, spot.cy, id, TILE - 10, '#14141c'); txt.setDepth(56);
        body.setData('productId', id);
        body.setData('gfx', gfx);
        body.setData('text', txt);
        placed = true;
        placedProductCells.add(`${spot.col},${spot.row}`);
      }
      // Fallback in rare case we ran out of non-adjacent spots
      if (!placed && leftFloors.length) {
        const spot = leftFloors[Math.floor(Math.random() * leftFloors.length)];
        const body = this.add.rectangle(spot.cx, spot.cy, TILE, TILE, 0x000000, 0).setOrigin(0.5);
        this.physics.add.existing(body, true);
        const gfx = drawRoundedBox(spot.cx, spot.cy, TILE, TILE, productColor); gfx.setDepth(55);
        products.push(body);
        const txt = addOneLineFitted(spot.cx, spot.cy, id, TILE - 10, '#14141c'); txt.setDepth(56);
        body.setData('productId', id);
        body.setData('gfx', gfx);
        body.setData('text', txt);
        placedProductCells.add(`${spot.col},${spot.row}`);
      }
    });

    // Place hazards, bias to right and nearer to HQ (higher col)
    const painLabels = [
      PainPoint.INTEGRATION,
      PainPoint.CASH_POSTING,
      PainPoint.DISPUTES,
      PainPoint.CREDIT_RISK,
      PainPoint.COLLECTIONS,
      PainPoint.REPORTING,
      PainPoint.UX_ADOPTION,
      PainPoint.COMPLIANCE,
    ];
    shuffle(painLabels);
    rightFloors.sort((a, b) => a.col - b.col); // increasing cols (bias to HQ side later)
    const placedHazardCells = new Set();
    const usedRightCells = new Set();
    const isAdjacentToPlacedHazard = (spot) => {
      for (const key of placedHazardCells) {
        const [c, r] = key.split(',').map(Number);
        if (Math.abs(c - spot.col) <= 1 && Math.abs(r - spot.row) <= 1) return true;
      }
      return false;
    };
    const findNonAdjacentRightSpot = () => {
      for (const spot of rightFloors) {
        const key = `${spot.col},${spot.row}`;
        if (usedRightCells.has(key)) continue;
        if (!isAdjacentToPlacedHazard(spot)) return spot;
      }
      return null;
    };
    painLabels.forEach((label) => {
      let spot = findNonAdjacentRightSpot();
      if (!spot) {
        // Fallback: pick any unused spot (should be rare)
        spot = rightFloors.find(s => !usedRightCells.has(`${s.col},${s.row}`)) || rightFloors[0];
      }
      const body = this.add.rectangle(spot.cx, spot.cy, TILE, TILE, 0x000000, 0).setOrigin(0.5);
      this.physics.add.existing(body, true);
      hazards.add(body);
      const gfx = drawRoundedBox(spot.cx, spot.cy, TILE, TILE, hazardColor); gfx.setDepth(52);
      const txt = addOneLineFitted(spot.cx, spot.cy, label, TILE - 10, '#14141c'); txt.setDepth(53);
      body.setData('label', label);
      body.setData('gfx', gfx);
      body.setData('text', txt);
      placedHazardCells.add(`${spot.col},${spot.row}`);
      usedRightCells.add(`${spot.col},${spot.row}`);
    });

    // Player
    const player = this.add.rectangle(playerStart.x, playerStart.y, TILE * 0.8, TILE * 0.8, 0x000000, 0);
    this.physics.add.existing(player);
    const playerBody = /** @type {Phaser.Physics.Arcade.Body} */ (player.body);
    playerBody.setCollideWorldBounds(true);
    // Make navigation easier in tight corridors
    playerBody.setSize(TILE * 0.5, TILE * 0.5, true);
    playerBody.setBounce(0, 0);
    playerBody.setMaxVelocity(285, 285);
    walls.forEach(w => this.physics.add.collider(player, w));
    // Arrow icon that follows and points to movement direction
    let lastAngle = 0;
    let arrowIcon = drawArrowIcon(player.x, player.y, TILE * 0.6);
    // Hazards block player unless neutralized
    hazards.getChildren().forEach(h => {
      this.physics.add.collider(player, /** @type {any} */(h), undefined, () => {
        const lbl = h.getData('label');
        return !neutralized.has(lbl);
      });
    });

    // Input
    const cursors = this.input.keyboard.createCursorKeys();
    const wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      shift: Phaser.Input.Keyboard.KeyCodes.SHIFT,
    });

    // HUD
    let arHealth = 50;
    const hudText = this.add.text(LEFT_MARGIN, 16, `AR Health: ${arHealth}\nProducts: 0/7\nPain Points Active: 8`, { fontFamily: 'Inter', fontSize: '18px', color: '#f4f4f4' }).setScrollFactor(0);
    // remove text shadow for clarity

    const unlocked = new Set();
    const neutralized = new Set();

    const refreshHud = () => {
      const productsCount = unlocked.size;
      // hazards size that are still on screen (not neutralized)
      const activeHazards = hazards.getChildren().filter(h => !neutralized.has(h.getData('label'))).length;
      hudText.setText(`AR Health: ${arHealth}\nProducts: ${productsCount}/7\nPain Points Active: ${activeHazards}`);
    };

    const toast = (msg, color = '#f4f4f4') => {
      const t = this.add.text(this.scale.width / 2, 60, msg, { fontFamily: 'Inter', fontSize: '18px', color })
        .setOrigin(0.5).setScrollFactor(0);
      // no toast shadow
      this.time.delayedCall(2200, () => t.destroy());
    };

    products.forEach(p => {
      this.physics.add.overlap(player, p, (pl, prod) => {
        const id = prod.getData('productId');
        if (!unlocked.has(id)) {
          unlocked.add(id);
          arHealth = Math.min(100, arHealth + 7);
          // Neutralize related hazards
          const relieves = productToPain[id] || [];
          relieves.forEach(pp => neutralized.add(pp));
          hazards.getChildren().forEach(h => {
            const lbl = h.getData('label');
            if (neutralized.has(lbl)) {
              const hg = h.getData('gfx');
              const ht = h.getData('text');
              if (hg) hg.destroy();
              const newG = drawRoundedBox(h.x, h.y, TILE, TILE, 0x143a3f);
              h.setData('gfx', newG);
              if (ht) ht.setStyle({ color: '#f4f4f4' });
              if (h.body) {
                h.body.enable = false; // fully pass-through
              }
            }
          });
          // If all products collected, hard-clear any remaining hazards as a safety net
          if (unlocked.size === Object.values(Product).length) {
            hazards.getChildren().forEach(h => {
              const hg = h.getData('gfx');
              const ht = h.getData('text');
              if (hg) hg.destroy();
              const newG = drawRoundedBox(h.x, h.y, TILE, TILE, 0x143a3f);
              h.setData('gfx', newG);
              if (ht) ht.setStyle({ color: '#f4f4f4' });
              if (h.body) h.body.enable = false;
              const lbl = h.getData('label');
              if (lbl) neutralized.add(lbl);
            });
          }
          toast(`${id} acquired — ${productBlurbs[id]}`, '#54ba66');
          refreshHud();
          brightenPath();
        }
        // Convert product tile into path segment and prevent future triggers
        const pgPrev = prod.getData('gfx');
        if (pgPrev) pgPrev.destroy();
        const pg = drawRoundedBox(prod.x, prod.y, TILE, TILE, 0x143a3f);
        prod.setData('gfx', pg);
        const pt = prod.getData('text');
        if (pt) pt.setStyle({ color: '#f4f4f4' });
        if (prod.body) {
          prod.body.enable = false;
        }
        prod.setData('cleared', true);
      });
    });

    // Camera fit: center entire playfield; rules panel overlays on top-left
    const scale = Math.min(width / WORLD_W, height / WORLD_H);
    this.cameras.main.setZoom(scale);
    this.cameras.main.centerOn(originX + WORLD_W / 2, originY + WORLD_H / 2);

    // Update loop
    this.events.on('update', () => {
      const speed = 225 * (wasd.shift.isDown ? 1.6 : 1);
      const vx = (cursors.left.isDown || wasd.left.isDown ? -1 : 0) + (cursors.right.isDown || wasd.right.isDown ? 1 : 0);
      const vy = (cursors.up.isDown || wasd.up.isDown ? -1 : 0) + (cursors.down.isDown || wasd.down.isDown ? 1 : 0);
      const dir = new Phaser.Math.Vector2(vx, vy).normalize();
      // Smooth acceleration to reduce clunkiness
      const lerp = Phaser.Math.Linear;
      const curVx = playerBody.velocity.x;
      const curVy = playerBody.velocity.y;
      const targetVx = dir.x * speed;
      const targetVy = dir.y * speed;
      const smoothing = 0.18;
      playerBody.setVelocity(
        lerp(curVx, targetVx, smoothing),
        lerp(curVy, targetVy, smoothing)
      );
      if (dir.lengthSq() > 0) {
        lastAngle = Math.atan2(dir.y, dir.x);
      }
      if (arrowIcon) {
        arrowIcon.x = player.x;
        arrowIcon.y = player.y;
        arrowIcon.rotation = lastAngle;
      }
    });

    // Reshuffle controls
    this.input.keyboard.on('keydown-R', () => this.scene.restart());
    const shuffleBtn = this.add.rectangle(width - 16, 16, 160, 36, 0x4bb36f)
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true })
      .setScrollFactor(0);
    this.add.text(shuffleBtn.x - 80, shuffleBtn.y + 18, 'Reshuffle', { fontFamily: 'Inter', fontSize: '16px', color: '#0b101a' })
      .setOrigin(0.5)
      .setScrollFactor(0);
    shuffleBtn.on('pointerup', () => this.scene.restart());

    // Win logic
    this.physics.add.overlap(player, goalTile, () => {
      const collected = Array.from(unlocked.values());
      const allProducts = Object.values(Product);
      const missed = allProducts.filter(p => !unlocked.has(p));
      if (collected.length < 2) {
        toast('Collect at least 2 products to finish at HQ', '#ffd6a6');
        return;
      }
      if (missed.length === 0) {
        arHealth = Math.min(100, arHealth + 10);
        this.scene.start('win', { score: arHealth, collectedCount: collected.length, mitigatedCount: neutralized.size });
      } else {
        // Finish the game and show summary of collected vs missed
        this.scene.start('summary', { collected, missed });
      }
    });
  }
}

const DPR = Math.min(4, window.devicePixelRatio || 1);

class IntroScene extends Phaser.Scene {
  constructor() { super('intro'); }
  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(0x002f35);

    this.add.text(width / 2, 60, 'AR Strategy — Billtrust', { fontFamily: 'Inter', fontSize: '36px', color: '#e8e8f0' }).setOrigin(0.5);

    // Neon UI palette inspired by reference
    const panelBg = 0x0b1c20;
    const neon = 0x38e7c8;
    const neonWeak = 0x1d8f7e;
    const warn = 0xbf2049;
    const accent = 0xfbb724;

    // Main mission panel frame
    const frame = this.add.graphics();
    frame.lineStyle(2, neonWeak, 0.8);
    frame.fillStyle(panelBg, 0.95);
    const frameX = 60;
    const frameY = 100;
    const frameW = width - 120;
    // Make mission container taller so long text fits comfortably
    const frameH = Math.min(Math.max(820, Math.floor(height * 0.7)), height - 140);
    frame.fillRoundedRect(frameX, frameY, frameW, frameH, 18);
    frame.strokeRoundedRect(frameX, frameY, frameW, frameH, 18);
    // Removed shadow to avoid Graphics API errors in some renderers

    // MISSION label
    this.add.text(frameX + 20, frameY - 28, 'MISSION', { fontFamily: 'Inter', fontSize: '18px', color: '#a2bdc4' });

    // Rules panel
    const rules = [
      'Rules:',
      '- Navigate with WASD or arrow keys.',
      '- Watch out! Maze walls will block your path.',
      '- Steer clear of pain points until you\'ve neutralized them.',
      '- Grab at least 2 products (up to 7 for bonus points!).',
      '- Once stocked up, make your way to HQ to win the run.',
      '- Hit R anytime to reshuffle and start a fresh challenge.',
    ].join('\n');
    const rulesBox = this.add.graphics();
    const rbx = frameX + 20;
    const rby = frameY + 16;
    const rbw = frameW - 40;
    // Give Rules box more breathing room
    const rbh = 210;
    rulesBox.lineStyle(1, neonWeak, 0.6);
    rulesBox.fillStyle(0x0f1220, 1);
    rulesBox.fillRoundedRect(rbx, rby, rbw, rbh, 12);
    rulesBox.strokeRoundedRect(rbx, rby, rbw, rbh, 12);
    this.add.text(rbx + 16, rby + 12, rules, { fontFamily: 'Inter', fontSize: '18px', color: '#e8e8f0', wordWrap: { width: rbw - 32 } });

    // Mapping section
    const mapY = rby + rbh + 14;
    const mapBox = this.add.graphics();
    const mbx = frameX + 20;
    const mby = mapY;
    const mbw = frameW - 40;
    const mbh = frameY + frameH - 20 - mapY;
    mapBox.lineStyle(1, neonWeak, 0.6);
    mapBox.fillStyle(0x0f1220, 1);
    mapBox.fillRoundedRect(mbx, mby, mbw, mbh, 12);
    mapBox.strokeRoundedRect(mbx, mby, mbw, mbh, 12);
    this.add.text(
      mbx + 16,
      mby + 12,
      'BillTrust Products (available to purchase) — and the real customer pain points they resolve',
      { fontFamily: 'Inter', fontSize: '20px', color: '#e8e8f0', wordWrap: { width: mbw - 32 } }
    );

    const colGap = 28;
    let y = mby + 44;
    const colWidth = (mbw - 32);
    const lineHeight = 36;
    const entries = Object.values(Product).map(p => ({
      product: p,
      pains: productToPain[p] || [],
    }));
    entries.forEach(({ product, pains }) => {
      this.add.text(mbx + 16, y, product, { fontFamily: 'Inter', fontSize: '17px', color: '#aee6ae' });
      y += 20;
      // Product description (BillTrust offering)
      this.add.text(
        mbx + 32,
        y,
        `Product (BillTrust): ${productBlurbs[product] || ''}`,
        { fontFamily: 'Inter', fontSize: '15px', color: '#c9f7c9', wordWrap: { width: colWidth - 32 } }
      );
      y += 22;
      // Real customer pain points resolved (list all mapped pain points with definitions)
      pains.forEach(pp => {
        const line = `Resolves customer pain point: ${pp} — ${painBlurbs[pp]}`;
        this.add.text(mbx + 32, y, line, { fontFamily: 'Inter', fontSize: '15px', color: '#f4f4f4', wordWrap: { width: colWidth - 32 } });
        y += lineHeight;
      });
      y += 10;
    });

    // Start button (click only)
    const createNeonBtn = (x, y, w, h, label, handler) => {
      const grp = this.add.container(x, y);
      const glow = this.add.graphics();
      const bg = this.add.graphics();
      const drawGlow = () => {
        glow.clear();
        glow.lineStyle(10, neon, 0.35);
        glow.strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
        glow.lineStyle(16, neon, 0.16);
        glow.strokeRoundedRect(-w / 2, -h / 2, w, h, 18);
        glow.alpha = 0.7;
      };
      const drawNormal = () => {
        glow.clear();
        bg.clear();
        bg.fillStyle(0x103238, 1);
        bg.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
        bg.lineStyle(2, neon, 0.9);
        bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
      };
      const drawHover = () => {
        drawGlow();
        bg.clear();
        bg.fillStyle(0x1a5a62, 1);
        bg.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
        bg.lineStyle(4, neon, 1.0);
        bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
      };
      drawNormal();
      // Removed shadow to avoid Graphics API errors in some renderers
      const txt = this.add.text(0, 0, label, { fontFamily: 'Inter', fontSize: '22px', color: '#dffef7' }).setOrigin(0.5);
      grp.add([glow, bg, txt]);
      grp.setSize(w, h);
      grp.setScrollFactor(0);
      bg.setScrollFactor(0);
      txt.setScrollFactor(0);
      const hit = new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h);
      let glowTween = null;
      bg.setInteractive(hit, Phaser.Geom.Rectangle.Contains)
        .on('pointerup', handler)
        .on('pointerover', () => {
          drawHover();
          if (!glowTween) {
            glowTween = this.tweens.add({ targets: glow, alpha: { from: 0.4, to: 0.9 }, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
          }
          this.input.setDefaultCursor('pointer');
        })
        .on('pointerout', () => {
          if (glowTween) { glowTween.stop(); glowTween = null; }
          drawNormal();
          this.input.setDefaultCursor('default');
        })
        .on('pointerdown', () => { bg.alpha = 0.95; })
        .on('pointerup', () => { bg.alpha = 1.0; });
      return grp;
    };

    const btnBaseY = frameY + frameH + 40;
    createNeonBtn(frameX + 160, btnBaseY, 260, 58, 'START RUN', () => this.scene.start('play'));
    createNeonBtn(frameX + 460, btnBaseY, 220, 48, 'Levels', () => {})
      .setAlpha(0.9);
    createNeonBtn(frameX + 720, btnBaseY, 220, 48, 'Help', () => {})
      .setAlpha(0.9);
  }
}

const config = {
  type: Phaser.AUTO,
  width: 2560,
  height: 1440,
  resolution: DPR,
  pixelArt: false,
  render: { antialias: true, roundPixels: false },
  backgroundColor: '#0e0f17',
  physics: { default: 'arcade', arcade: { debug: false } },
  scene: [IntroScene, PlayScene, new (class WinScene extends Phaser.Scene {
    constructor() { super('win'); }
    create(data) {
      this.cameras.main.setBackgroundColor(0x002f35);
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const score = data?.score ?? 0;
      const collectedCount = data?.collectedCount ?? 0;
      const mitigatedCount = data?.mitigatedCount ?? 0;
      const totalProducts = Object.values(Product).length; // 7
      const totalPainPoints = Object.values(PainPoint).length; // 8
      const productPoints = collectedCount * 100;
      const painPoints = mitigatedCount * 50;
      const scoreboard = productPoints + painPoints;
      this.add.text(cx, cy - 40, 'You modernized Account Receivable!', { fontFamily: 'Inter', fontSize: '36px', color: '#c0ffd2' }).setOrigin(0.5);
      this.add.text(cx, cy + 10, `Final AR Health Score: ${score}`, { fontFamily: 'Inter', fontSize: '22px', color: '#e8e8f0' }).setOrigin(0.5);
      this.add.text(cx, cy + 40, `Scoreboard: ${scoreboard} (BillTrust: ${collectedCount} × 100 = ${productPoints}, Pain Points Cleared: ${mitigatedCount} × 50 = ${painPoints})`, { fontFamily: 'Inter', fontSize: '18px', color: '#f4f4f4' }).setOrigin(0.5);

      let nextY = cy + 80;
      if (score >= 100) {
        this.add.text(cx, nextY, 'Benefits gained with Billtrust', { fontFamily: 'Inter', fontSize: '22px', color: '#aee6ae' }).setOrigin(0.5);
        nextY += 28;
        const left = 140;
        const wrapWidth = window.innerWidth - left * 2;
        Object.values(Product).forEach((p) => {
          this.add.text(left, nextY, `${p}`, { fontFamily: 'Inter', fontSize: '18px', color: '#f4f4f4' });
          nextY += 20;
          this.add.text(left + 16, nextY, productBlurbs[p] || '', { fontFamily: 'Inter', fontSize: '16px', color: '#c9f7c9', wordWrap: { width: wrapWidth - 16 } });
          nextY += 36;
        });
      }

      const btnY = Math.max(nextY + 30, cy + 90);
      const btn = this.add.rectangle(cx, btnY, 240, 56, 0x4bb36f).setInteractive({ useHandCursor: true });
      this.add.text(btn.x, btn.y, 'Play Again', { fontFamily: 'Inter', fontSize: '18px', color: '#0b101a' }).setOrigin(0.5);
      btn.on('pointerup', () => this.scene.start('play'));
    }
  }), new (class SummaryScene extends Phaser.Scene {
    constructor() { super('summary'); }
    create(data) {
      const { collected = [], missed = [] } = data || {};
      this.cameras.main.setBackgroundColor(0x002f35);

      // Title centered
      this.add.text(window.innerWidth / 2, 60, 'Summary', { fontFamily: 'Inter', fontSize: '32px', color: '#e8e8f0' }).setOrigin(0.5);

      const leftX = 120;
      const rightX = window.innerWidth / 2 + 40;
      const topY = 120;

      // Left: BillTrust Products collected with benefits
      this.add.text(leftX, topY, 'BillTrust Products', { fontFamily: 'Inter', fontSize: '20px', color: '#aee6ae' });
      let y = topY + 30;
      if (collected.length === 0) {
        this.add.text(leftX, y, '- None', { fontFamily: 'Inter', fontSize: '16px', color: '#c9c9d3' });
        y += 22;
      } else {
        collected.forEach(p => {
          this.add.text(leftX, y, p, { fontFamily: 'Inter', fontSize: '17px', color: '#f4f4f4' });
          y += 22;
          this.add.text(leftX + 16, y, productBlurbs[p] || '', { fontFamily: 'Inter', fontSize: '15px', color: '#c9f7c9', wordWrap: { width: (window.innerWidth / 2) - 160 } });
          y += 40;
        });
      }

      // Right: Pain Points with definitions; indicate mitigated vs remaining
      this.add.text(rightX, topY, 'Pain Points', { fontFamily: 'Inter', fontSize: '20px', color: '#fbb724' });
      const mitigated = new Set();
      collected.forEach(p => (productToPain[p] || []).forEach(pp => mitigated.add(pp)));
      let my = topY + 30;
      Object.values(PainPoint).forEach(pp => {
        const mitigatedFlag = mitigated.has(pp);
        this.add.text(rightX, my, `${pp}${mitigatedFlag ? ' (cleared)' : ''}`, { fontFamily: 'Inter', fontSize: '17px', color: mitigatedFlag ? '#aee6ae' : '#ffd6a6' });
        my += 22;
        this.add.text(rightX + 16, my, painBlurbs[pp] || '', { fontFamily: 'Inter', fontSize: '15px', color: '#f4f4f4', wordWrap: { width: (window.innerWidth / 2) - 160 } });
        my += 40;
      });

      const btn = this.add.rectangle(window.innerWidth / 2, Math.max(y, my) + 40, 240, 56, 0x4bb36f).setInteractive({ useHandCursor: true });
      this.add.text(btn.x, btn.y, 'Play Again', { fontFamily: 'Inter', fontSize: '18px', color: '#0b101a' }).setOrigin(0.5);
      btn.on('pointerup', () => this.scene.start('play'));
    }
  })()],
};

window.addEventListener('load', () => {
  new Phaser.Game(config);
});


