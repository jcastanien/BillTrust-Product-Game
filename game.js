/**
 * AR Strategy — Billtrust
 * Simple Kaboom.js strategy/collection game about navigating A/R pain points.
 * Entry from index.html calls initGame(kaboom).
 */

export default function initGame(kaboomFactory) {
  const k = kaboomFactory({
    global: false,
    width: 1920,
    height: 1080,
    background: [14, 15, 23],
    gravity: 0,
    texFilter: "linear",
    pixelDensity: 3,
    stretch: true,
    letterbox: false,
    debug: false,
  });

  const TILE_SIZE = 64;
  const HALF_TILE = TILE_SIZE / 2;
  const PLAYER_SPEED = 220;
  const SPRINT_MULTIPLIER = 1.6;

  // Colors
  const COLOR_WALL = k.rgb(33, 37, 59);
  const COLOR_FLOOR = k.rgb(20, 22, 35);
  const COLOR_PLAYER = k.rgb(140, 209, 255);
  const COLOR_PRODUCT = k.rgb(126, 217, 87);
  const COLOR_HAZARD = k.rgb(248, 112, 96);
  const COLOR_MUTED = k.rgb(90, 94, 122);
  const COLOR_GOAL = k.rgb(255, 214, 102);

  // Pain points and product mapping
  const PainPoint = {
    INTEGRATION: "Integration & Data Flow",
    CASH_POSTING: "Payment App & Cash Posting Delays",
    DISPUTES: "Dispute & Deduction Management",
    CREDIT_RISK: "Credit Risk",
    COLLECTIONS: "Collections Inefficiency",
    REPORTING: "Reporting & Analytics Limitations",
    UX_ADOPTION: "User Experience & Adoption",
    COMPLIANCE: "Compliance & Security Risks",
  };

  const Product = {
    CASH_APP: "Cash Application",
    COLLECTIONS: "Collections",
    CREDIT: "Credit",
    ECOMMERCE: "eCommerce",
    INVOICING: "Invoicing",
    PAYMENTS: "Payments",
    SERVICES: "Services",
  };

  /** Map each product to the pain points it alleviates */
  const productToPain = {
    [Product.CASH_APP]: [PainPoint.CASH_POSTING],
    [Product.COLLECTIONS]: [PainPoint.COLLECTIONS],
    [Product.CREDIT]: [PainPoint.CREDIT_RISK],
    [Product.ECOMMERCE]: [PainPoint.INTEGRATION],
    [Product.INVOICING]: [PainPoint.REPORTING],
    [Product.PAYMENTS]: [PainPoint.UX_ADOPTION],
    [Product.SERVICES]: [PainPoint.COMPLIANCE, PainPoint.DISPUTES],
  };

  /** Short educational blurbs for each product */
  const productBlurbs = {
    [Product.CASH_APP]: "Automates matching of payments to invoices to eliminate cash posting delays.",
    [Product.COLLECTIONS]: "Streamlines collection workflows and prioritization to speed cash recovery.",
    [Product.CREDIT]: "Improves credit decisions with data-driven risk assessment.",
    [Product.ECOMMERCE]: "Modernizes order-to-cash with seamless digital experiences and integrations.",
    [Product.INVOICING]: "Delivers accurate, digital invoices with better tracking and reporting.",
    [Product.PAYMENTS]: "Enables secure, flexible payment options your customers adopt.",
    [Product.SERVICES]: "Experts that enhance compliance, security, and dispute resolution.",
  };

  // Short labels for tiles so text fits inside squares
  const shortPainLabel = {
    [PainPoint.INTEGRATION]: "Integration",
    [PainPoint.CASH_POSTING]: "Cash Posting",
    [PainPoint.DISPUTES]: "Disputes",
    [PainPoint.CREDIT_RISK]: "Credit Risk",
    [PainPoint.COLLECTIONS]: "Collections",
    [PainPoint.REPORTING]: "Reporting",
    [PainPoint.UX_ADOPTION]: "UX / Adoption",
    [PainPoint.COMPLIANCE]: "Compliance",
  };

  const shortProductLabel = {
    [Product.CASH_APP]: "Cash App",
    [Product.COLLECTIONS]: "Collections",
    [Product.CREDIT]: "Credit",
    [Product.ECOMMERCE]: "eComm",
    [Product.INVOICING]: "Invoicing",
    [Product.PAYMENTS]: "Payments",
    [Product.SERVICES]: "Services",
  };

  // Create text options to fit in one or two lines
  function getLabelTextOptions(label) {
    const isOneWord = !/\s/.test(label);
    let size;
    if (isOneWord) {
      const len = label.length;
      if (len <= 8) size = 16;
      else if (len <= 10) size = 14;
      else if (len <= 12) size = 12;
      else if (len <= 16) size = 10;
      else size = 9;
      return { size, align: "center" };
    } else {
      // Multi-word: allow wrapping to max two lines by constraining width and using smaller sizes for long phrases
      const len = label.length;
      if (len <= 12) size = 14;
      else if (len <= 18) size = 12;
      else size = 10;
      return { size, align: "center", width: TILE_SIZE - 18, lineSpacing: 2 };
    }
  }

  // Level definition (20 x 13 tiles). Legend in buildLevelFromPlan.
  const LEVEL_PLAN = [
    "####################",
    "#..i...R....S....H.#",
    "#.####..####..###..#",
    "#..l..U....e..I....#",
    "#..##..##..##..##..#",
    "#..P..##..D....##..#",
    "#..##..##..##..##..#",
    "#..a..K....c..L....#",
    "#..##..##..##..##..#",
    "#..y..##..v....##..#",
    "#..##..##..##..##..#",
    "#..T...............#",
    "####################",
  ];

  // UI State
  const unlockedProducts = {};
  const neutralizedPainPoints = {};
  let arHealthScore = 50; // 0-100

  function showToast(message, seconds = 2, color = k.rgb(255, 255, 255)) {
    const panel = k.add([
      k.rect(Math.min(800, message.length * 9 + 40), 48),
      k.pos(k.width() / 2, 54),
      k.anchor("center"),
      k.color(20, 22, 35),
      k.outline(2, COLOR_MUTED),
      k.z(1000),
      { life: seconds },
    ]);
    panel.add([
      k.text(message, { size: 20 }),
      k.color(color),
      k.pos(12, 12),
      k.anchor("topleft"),
    ]);
    k.wait(seconds, () => k.destroy(panel));
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function buildLevelFromPlan(plan) {
    const walls = [];
    const floors = [];
    const hazards = [];
    const products = [];
    const wallBoxes = [];
    let playerStart = k.vec2(0, 0);
    let goalPos = k.vec2(0, 0);

    const charToHandler = {
      // Layout basics
      "#": (x, y) => {
        const wall = k.add([
          k.pos(x * TILE_SIZE + HALF_TILE, y * TILE_SIZE + HALF_TILE),
          k.rect(TILE_SIZE, TILE_SIZE, { radius: 6 }),
          k.color(COLOR_WALL),
          k.area(),
          k.anchor("center"),
          k.z(2),
          "wall",
        ]);
        walls.push(wall);
        wallBoxes.push({ cx: wall.pos.x, cy: wall.pos.y });
      },
      ".": (x, y) => {
        const floor = k.add([
          k.pos(x * TILE_SIZE + HALF_TILE, y * TILE_SIZE + HALF_TILE),
          k.rect(TILE_SIZE, TILE_SIZE),
          k.color(COLOR_FLOOR),
          k.z(1),
        ]);
        floors.push(floor);
      },

      // Goal
      "H": (x, y) => {
        const goal = k.add([
          k.pos(x * TILE_SIZE + HALF_TILE, y * TILE_SIZE + HALF_TILE),
          k.rect(TILE_SIZE, TILE_SIZE, { radius: 6 }),
          k.color(COLOR_GOAL),
          k.area(),
          k.anchor("center"),
          k.z(3),
          "goal",
        ]);
        goal.add([
          k.text("HQ", { size: 16 }),
          k.color(k.rgb(20, 20, 28)),
          k.anchor("center"),
        ]);
        goalPos = goal.pos;
      },

      // Player start
      "T": (x, y) => {
        playerStart = k.vec2(x * TILE_SIZE + HALF_TILE, y * TILE_SIZE + HALF_TILE);
        // Also draw floor under player
        const floor = k.add([
          k.pos(playerStart),
          k.rect(TILE_SIZE, TILE_SIZE),
          k.color(COLOR_FLOOR),
          k.z(1),
        ]);
      },

      // Products
      "a": (x, y) => addProduct(x, y, Product.CASH_APP),
      "l": (x, y) => addProduct(x, y, Product.COLLECTIONS),
      "c": (x, y) => addProduct(x, y, Product.CREDIT),
      "e": (x, y) => addProduct(x, y, Product.ECOMMERCE),
      "i": (x, y) => addProduct(x, y, Product.INVOICING),
      "y": (x, y) => addProduct(x, y, Product.PAYMENTS),
      "v": (x, y) => addProduct(x, y, Product.SERVICES),

      // Hazards (pain points)
      "I": (x, y) => addHazard(x, y, PainPoint.INTEGRATION),
      "P": (x, y) => addHazard(x, y, PainPoint.CASH_POSTING),
      "D": (x, y) => addHazard(x, y, PainPoint.DISPUTES),
      "K": (x, y) => addHazard(x, y, PainPoint.CREDIT_RISK),
      "L": (x, y) => addHazard(x, y, PainPoint.COLLECTIONS),
      "R": (x, y) => addHazard(x, y, PainPoint.REPORTING),
      "U": (x, y) => addHazard(x, y, PainPoint.UX_ADOPTION),
      "S": (x, y) => addHazard(x, y, PainPoint.COMPLIANCE),
    };

    function addHazard(x, y, type) {
      const hazard = k.add([
        k.pos(x * TILE_SIZE + HALF_TILE, y * TILE_SIZE + HALF_TILE),
        k.rect(TILE_SIZE - 10, TILE_SIZE - 10, { radius: 6 }),
        k.color(COLOR_HAZARD),
        k.area(),
        k.anchor("center"),
        k.z(4),
        "hazard",
        { type, active: true },
      ]);
      {
        const lbl = shortPainLabel[type] || type;
        hazard.add([
          k.text(lbl, getLabelTextOptions(lbl)),
          k.color(k.rgb(20, 20, 28)),
          k.anchor("center"),
        ]);
      }
      hazards.push(hazard);
    }

    function addProduct(x, y, id) {
      const prod = k.add([
        k.pos(x * TILE_SIZE + HALF_TILE, y * TILE_SIZE + HALF_TILE),
        k.rect(TILE_SIZE - 8, TILE_SIZE - 8, { radius: 6 }),
        k.color(COLOR_PRODUCT),
        k.area(),
        k.anchor("center"),
        k.z(5),
        "product",
        { id },
      ]);
      {
        const lbl = shortProductLabel[id] || id;
        prod.add([
          k.text(lbl, getLabelTextOptions(lbl)),
          k.color(k.rgb(20, 20, 28)),
          k.anchor("center"),
        ]);
      }
      products.push(prod);
    }

    for (let y = 0; y < plan.length; y++) {
      for (let x = 0; x < plan[y].length; x++) {
        const ch = plan[y][x];
        const handler = charToHandler[ch];
        if (handler) handler(x, y);
      }
    }

    return { walls, wallBoxes, floors, hazards, products, playerStart, goalPos };
  }

  function sceneMenu() {
    k.scene("menu", () => {
      k.add([
        k.text("AR Strategy — Billtrust", { size: 36 }),
        k.pos(k.width() / 2, 80),
        k.anchor("center"),
        k.color(k.rgb(190, 220, 255)),
      ]);

      const intro = [
        "Navigate A/R pain points, collect Billtrust products,",
        "and improve your AR Health Score.",
        "",
        "Products neutralize related pain points:",
        "- Cash Application → Cash Posting Delays",
        "- Collections → Collections Inefficiency",
        "- Credit → Credit Risk",
        "- eCommerce → Integration & Data Flow",
        "- Invoicing → Reporting & Analytics",
        "- Payments → UX & Adoption",
        "- Services → Compliance & Disputes",
      ].join("\n");

      k.add([
        k.text(intro, { size: 18, width: 800 }),
        k.pos(k.width() / 2, 180),
        k.anchor("top"),
      ]);

      const startBtn = k.add([
        k.pos(k.width() / 2, k.height() - 140),
        k.rect(260, 58, { radius: 6 }),
        k.color(k.rgb(90, 140, 255)),
        k.anchor("center"),
        k.area(),
        "startBtn",
      ]);
      startBtn.add([k.text("Start", { size: 18 }), k.color(k.rgb(20, 20, 28)), k.anchor("center")] );
      startBtn.onClick(() => k.go("play"));

      k.onKeyPress("space", () => k.go("play"));
      k.onKeyPress("enter", () => k.go("play"));
    });
  }

  function sceneWin() {
    k.scene("win", (finalScore = 0) => {
      k.add([
        k.text("You modernized A/R!", { size: 38 }),
        k.pos(k.width() / 2, 120),
        k.anchor("center"),
        k.color(k.rgb(190, 255, 210)),
      ]);
      k.add([
        k.text(`Final AR Health Score: ${finalScore}`, { size: 26 }),
        k.pos(k.width() / 2, 200),
        k.anchor("center"),
      ]);
      const btn = k.add([
        k.pos(k.width() / 2, k.height() - 140),
        k.rect(260, 58, { radius: 6 }),
        k.color(k.rgb(90, 140, 255)),
        k.anchor("center"),
        k.area(),
      ]);
      btn.add([k.text("Play Again", { size: 16 }), k.color(k.rgb(20, 20, 28)), k.anchor("center")] );
      btn.onClick(() => k.go("menu"));
      k.onKeyPress(() => k.go("menu"));
    });
  }

  function scenePlay() {
    k.scene("play", () => {
      // Reset state
      for (const key of Object.keys(unlockedProducts)) delete unlockedProducts[key];
      for (const key of Object.keys(neutralizedPainPoints)) delete neutralizedPainPoints[key];
      arHealthScore = 50;

      const { hazards, products, playerStart, wallBoxes } = buildLevelFromPlan(LEVEL_PLAN);

      // Player entity
      const player = k.add([
        k.pos(playerStart),
        k.rect(TILE_SIZE * 0.8, TILE_SIZE * 0.8, { radius: 6 }),
        k.color(COLOR_PLAYER),
        k.area(),
        k.anchor("center"),
        k.z(10),
        "player",
        { speed: PLAYER_SPEED },
      ]);
      player.add([k.text("You", { size: 18 }), k.color(k.rgb(20, 20, 28)), k.anchor("center")] );

      // HUD (fixed to screen)
      const hud = k.add([
        k.pos(16, 16),
        k.anchor("topleft"),
        k.fixed(),
        k.z(100),
      ]);
      const scoreText = hud.add([k.text("AR Health: 50", { size: 20 })]);
      const collectedText = hud.add([k.pos(0, 26), k.text("Products: 0/7", { size: 16 }), k.color(k.rgb(176, 196, 222))]);
      const painsText = hud.add([k.pos(0, 46), k.text("Pain Points Active: 8", { size: 16 }), k.color(k.rgb(255, 182, 193))]);

      function refreshHud() {
        const collectedCount = Object.values(unlockedProducts).filter(Boolean).length;
        const activeHazards = hazards.filter((h) => h.active).length;
        scoreText.text = `AR Health: ${arHealthScore}`;
        collectedText.text = `Products: ${collectedCount}/7`;
        painsText.text = `Pain Points Active: ${activeHazards}`;
      }

      function applyProduct(productId) {
        if (unlockedProducts[productId]) return;
        unlockedProducts[productId] = true;

        // Improve score
        arHealthScore = clamp(arHealthScore + 7, 0, 100);

        // Neutralize related hazards
        const relieved = productToPain[productId] || [];
        for (const pain of relieved) {
          neutralizedPainPoints[pain] = true;
          for (const h of hazards) {
            if (h.type === pain && h.active) {
              h.active = false;
              h.color = COLOR_MUTED;
              k.tween(h.scale, k.vec2(0.8, 0.8), 0.2, (v) => (h.scale = v), k.easings.easeOutQuad);
            }
          }
        }

        showToast(`${productId} acquired — ${productBlurbs[productId]}`, 3, k.rgb(170, 235, 170));
        refreshHud();
      }

      function takeHazardHit(painType) {
        if (neutralizedPainPoints[painType]) return;
        arHealthScore = clamp(arHealthScore - 3, 0, 100);
        k.shake(4);
        showToast(`Impact: ${painType}`, 1.2, k.rgb(255, 160, 160));
        refreshHud();
      }

      // Player control
      let paused = false;
      k.onKeyPress("p", () => (paused = !paused));
      // Rules panel on the left docked outside game area
      const RULES_WIDTH = 420;
      const RULES_HEIGHT = 320;
      const rulesPanel = k.add([
        k.pos(16, 90),
        k.anchor("topleft"),
        k.fixed(),
        k.z(100),
      ]);
      rulesPanel.add([
        k.rect(RULES_WIDTH, RULES_HEIGHT, { radius: 8 }),
        k.color(k.rgb(28, 30, 45)),
        k.outline(2, COLOR_MUTED),
      ]);
      rulesPanel.add([
        k.pos(12, 10),
        k.text(
          [
            "Rules:",
            "- Use WASD/Arrows to move",
            "- Walls stop you (maze)",
            "- Avoid pain points until mitigated",
            "- Collect all 7 Billtrust products",
            "- Then reach HQ to win",
            "",
            "Help (H): Show mappings",
          ].join("\n"),
          { size: 16, width: RULES_WIDTH - 24 }
        ),
      ]);

      k.onKeyPress("h", () => {
        const lines = Object.entries(productToPain)
          .map(([p, pains]) => `${p} → ${pains.join(", ")}`)
          .join("\n");
        showToast(lines, 4, k.rgb(200, 220, 255));
      });

      // Movement with wall blocking using overlap tests
      k.onUpdate(() => {
        if (paused) return;
        const dir = k.vec2(0, 0);
        const sprint = k.isKeyDown("shift") ? SPRINT_MULTIPLIER : 1;
        if (k.isKeyDown("left") || k.isKeyDown("a")) dir.x -= 1;
        if (k.isKeyDown("right") || k.isKeyDown("d")) dir.x += 1;
        if (k.isKeyDown("up") || k.isKeyDown("w")) dir.y -= 1;
        if (k.isKeyDown("down") || k.isKeyDown("s")) dir.y += 1;

        const speed = player.speed * sprint;
        const half = (TILE_SIZE * 0.8) / 2;
        const step = (dx, dy) => {
          if (dx === 0 && dy === 0) return;
          const next = player.pos.add(k.vec2(dx, dy).unit().scale(speed * k.dt()));
          // AABB collision test manually against wall tiles for reliability across versions
          const minX = next.x - half;
          const maxX = next.x + half;
          const minY = next.y - half;
          const maxY = next.y + half;
          let blocked = false;
          for (const b of wallBoxes) {
            const wx1 = b.cx - TILE_SIZE / 2;
            const wx2 = b.cx + TILE_SIZE / 2;
            const wy1 = b.cy - TILE_SIZE / 2;
            const wy2 = b.cy + TILE_SIZE / 2;
            if (maxX > wx1 && minX < wx2 && maxY > wy1 && minY < wy2) {
              blocked = true;
              break;
            }
          }
          if (!blocked) player.pos = next;
        };
        // Axis-separated attempt, prevents corner clipping
        step(dir.x, 0);
        step(0, dir.y);
      });

      // Collisions
      player.onCollide("product", (p) => {
        if (!p || !p.id) return;
        k.destroy(p);
        applyProduct(p.id);

        // Win if all collected and near HQ tile (no explicit object here; using products count triggers guidance)
        const count = Object.values(unlockedProducts).filter(Boolean).length;
        if (count === 7) {
          showToast("All products acquired! Head to HQ to complete.", 3, k.rgb(255, 235, 170));
        }
      });

      player.onCollide("hazard", (h) => {
        if (!h || !h.active) return;
        takeHazardHit(h.type);
      });

      player.onCollide("goal", () => {
        const count = Object.values(unlockedProducts).filter(Boolean).length;
        if (count === 7) {
          arHealthScore = clamp(arHealthScore + 10, 0, 100);
          k.go("win", arHealthScore);
        } else {
          showToast("Acquire all products before completing at HQ!", 2);
        }
      });

      // Camera framing — dock rules on the left, playfield to the right; fit on screen
      const worldWidth = LEVEL_PLAN[0].length * TILE_SIZE;
      const worldHeight = LEVEL_PLAN.length * TILE_SIZE;
      const LEFT_MARGIN = 16;
      const GUTTER = 24;
      const availableWidth = k.width() - (LEFT_MARGIN + RULES_WIDTH + GUTTER);
      const fitScale = Math.min(availableWidth / worldWidth, k.height() / worldHeight);
      k.camScale(fitScale);
      const leftEdgeOfPlayfield = (LEFT_MARGIN + RULES_WIDTH + GUTTER) / fitScale;
      k.camPos(k.vec2(leftEdgeOfPlayfield + worldWidth / 2, worldHeight / 2));

      refreshHud();
      showToast("Collect all 7 Billtrust products. Avoid pain points until mitigated.", 3);
    });
  }

  sceneMenu();
  scenePlay();
  sceneWin();

  k.go("menu");
}


