(function () {
  'use strict';
  const MC = window.MC;
  const U = MC.U;
  const C = MC.CONST;

  MC.world = {
    w: C.WORLD_W,
    h: C.WORLD_H,
    trees: [],
    caves: [],
    ores: [],
    ground: null,
    village: null,
    clouds: [],
    fireflies: []
  };
  MC.view = { w: window.innerWidth, h: window.innerHeight, dpr: 1 };
  MC.cam = { x: 0, y: 0 };

  MC.getHouseBounds = function getHouseBounds() {
    return {
      x0: C.HOUSE_X - C.HOUSE_W / 2,
      y0: C.HOUSE_Y - C.HOUSE_H / 2,
      x1: C.HOUSE_X + C.HOUSE_W / 2,
      y1: C.HOUSE_Y + C.HOUSE_H / 2
    };
  };

  MC.isInsideHouse = function isInsideHouse(x, y, margin = 0) {
    const b = MC.getHouseBounds();
    return x > b.x0 + margin && x < b.x1 - margin
      && y > b.y0 + margin && y < b.y1 - margin;
  };

  /** 玩家所在的矿洞（天然岩坑），不在洞内时返回 null。 */
  MC.getCaveAt = function getCaveAt(x, y) {
    for (const cave of MC.world.caves) {
      if (U.dist(x, y, cave.x, cave.y) < cave.r - 8) return cave;
    }
    return null;
  };

  /* =========================================================
     Village: one fixed settlement in the north-east plains.
     ========================================================= */
  function makeVillage() {
    const x = C.VILLAGE_X;
    const y = C.VILLAGE_Y;
    const wall = 10;
    // 14 间民居：南北两排各 7 间，沿中央广场排开。
    const cols = [-450, -300, -150, 0, 150, 300, 450];
    const rows = [y - 320, y + 330];
    const huts = [];
    for (let r = 0; r < rows.length; r++) {
      cols.forEach((cx, i) => {
        huts.push({
          x: x + cx, y: rows[r],
          w: 112, h: 84, wall, doorW: 40,
          door: r === 0 ? 'south' : 'north',
          tone: (r * cols.length + i) % 4
        });
      });
    }
    const well = { x, y: y + 10, r: 29 };
    // 两块麦田由两位农民照料，播种后第 3 天成熟。
    const farms = [
      { x: x - 260, y: y - 140, w: 132, h: 60, rows: 4, growth: 0, plantedDay: 1 },
      { x: x + 260, y: y - 140, w: 132, h: 60, rows: 4, growth: 0, plantedDay: 1 }
    ];
    const lamps = [
      { x: x - 64, y: y - 66 },
      { x: x + 64, y: y - 66 },
      { x: x - 64, y: y + 68 },
      { x: x + 64, y: y + 68 }
    ];
    const sign = { x: x - 212, y: y + 198, w: 52, h: 24 };
    // 铁匠铺：村庄东侧的石砌工坊，铁匠在炉边等待交易。
    const shop = {
      x: C.SHOP_X, y: C.SHOP_Y, w: 184, h: 118,
      wall: 12, doorW: 54, door: 'south', shop: true, tone: 4
    };
    const anvil = { x: shop.x - 44, y: shop.y - 6, r: 15 };
    const solids = [
      { x: well.x, y: well.y, r: 30 },
      ...lamps.map(l => ({ x: l.x, y: l.y, r: 7 })),
      { x: sign.x, y: sign.y, r: 9 },
      { x: anvil.x, y: anvil.y, r: anvil.r }
    ];
    return { x, y, r: C.VILLAGE_R, huts, well, farms, lamps, sign, shop, anvil, solids };
  }

  let villageWalls = null;
  function buildHutWalls(h) {
    const x0 = h.x - h.w / 2;
    const y0 = h.y - h.h / 2;
    const x1 = h.x + h.w / 2;
    const y1 = h.y + h.h / 2;
    const t = h.wall;
    const doorL = h.x - h.doorW / 2;
    const doorR = h.x + h.doorW / 2;
    const walls = [
      { x0, y0, x1: x0 + t, y1 },
      { x0: x1 - t, y0, x1, y1 }
    ];
    if (h.door === 'north') {
      walls.push({ x0, y0, x1: doorL, y1: y0 + t });
      walls.push({ x0: doorR, y0, x1, y1: y0 + t });
    } else {
      walls.push({ x0, y0, x1, y1: y0 + t });
    }
    if (h.door === 'south') {
      walls.push({ x0, y0: y1 - t, x1: doorL, y1 });
      walls.push({ x0: doorR, y0: y1 - t, x1, y1 });
    } else {
      walls.push({ x0, y0: y1 - t, x1, y1 });
    }
    return walls;
  }

  MC.getVillageWalls = function getVillageWalls() {
    if (villageWalls) return villageWalls;
    villageWalls = [];
    const v = MC.world.village;
    if (!v) return villageWalls;
    for (const hut of v.huts) villageWalls.push(...buildHutWalls(hut));
    if (v.shop) villageWalls.push(...buildHutWalls(v.shop));
    return villageWalls;
  };

  MC.getVillageSolids = function getVillageSolids() {
    const v = MC.world.village;
    return v ? v.solids : [];
  };

  MC.isInsideVillageHut = function isInsideVillageHut(x, y, margin = 0) {
    const v = MC.world.village;
    if (!v) return false;
    for (const h of v.huts) {
      if (x > h.x - h.w / 2 + margin && x < h.x + h.w / 2 - margin
        && y > h.y - h.h / 2 + margin && y < h.y + h.h / 2 - margin) return true;
    }
    if (v.shop) {
      const h = v.shop;
      if (x > h.x - h.w / 2 + margin && x < h.x + h.w / 2 - margin
        && y > h.y - h.h / 2 + margin && y < h.y + h.h / 2 - margin) return true;
    }
    return false;
  };

  let houseWalls = null;
  MC.getHouseWalls = function getHouseWalls() {
    if (houseWalls) return houseWalls;
    const b = MC.getHouseBounds();
    const t = C.HOUSE_WALL;
    const doorHalf = C.HOUSE_DOOR_W / 2;
    const doorL = C.HOUSE_X - doorHalf;
    const doorR = C.HOUSE_X + doorHalf;
    houseWalls = [
      { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y0 + t },
      { x0: b.x0, y0: b.y0, x1: b.x0 + t, y1: b.y1 },
      { x0: b.x1 - t, y0: b.y0, x1: b.x1, y1: b.y1 },
      { x0: b.x0, y0: b.y1 - t, x1: doorL, y1: b.y1 },
      { x0: doorR, y0: b.y1 - t, x1: b.x1, y1: b.y1 }
    ];
    return houseWalls;
  };

  const makeTree = (x, y, rng) => ({
    x, y,
    hp: C.TREE_HP,
    maxHp: C.TREE_HP,
    alive: true,
    growth: 1,
    respawnAt: 0,
    shake: 0,
    seed: rng() * 100,
    sway: rng() * Math.PI * 2
  });

  function makeCave(cx, cy, rng) {
    const cave = { x: cx, y: cy, r: C.CAVE_R, ores: [], lava: [], phase: rng() * Math.PI * 2 };
    const takeSpot = (avoid, minDist) => {
      for (let i = 0; i < 70; i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * cave.r * 0.72;
        const x = cx + Math.cos(a) * d;
        const y = cy + Math.sin(a) * d;
        let ok = true;
        for (const p of avoid) {
          if (U.dist(x, y, p.x, p.y) < (p.r || 0) + minDist) { ok = false; break; }
        }
        if (ok) return { x, y };
      }
      return null;
    };

    for (let i = 0; i < 2; i++) {
      const spot = takeSpot(cave.lava, 62);
      if (spot) cave.lava.push({ x: spot.x, y: spot.y, r: 24 + rng() * 12, phase: rng() * 6.28 });
    }

    const types = ['coal', 'coal', 'coal', 'coal', 'coal', 'iron', 'iron', 'iron', 'diamond', 'diamond', 'diamond'];
    for (const type of types) {
      const spot = takeSpot([...cave.lava, ...cave.ores], 34);
      if (!spot) continue;
      const ore = {
        type, x: spot.x, y: spot.y, r: 17, hp: 3, maxHp: 3,
        alive: true, respawnAt: 0, shake: 0, phase: rng() * 6.28
      };
      cave.ores.push(ore);
      MC.world.ores.push(ore);
    }
    return cave;
  }

  MC.buildWorld = function buildWorld() {
    const world = MC.world;
    const rng = U.makeRng((Date.now() ^ (Math.random() * 0xffffffff)) >>> 0);
    world.trees = [];
    world.caves = [];
    world.ores = [];
    world.clouds = [];
    world.fireflies = [];
    world.ground = null;
    world.village = makeVillage();
    villageWalls = null;

    // 天然矿洞：离营地足够远的岩坑，内有矿石与岩浆。
    for (const anchor of [{ x: 640, y: 560 }, { x: 2600, y: 1650 }]) {
      const cave = makeCave(anchor.x + U.rand(-70, 70), anchor.y + U.rand(-70, 70), rng);
      world.caves.push(cave);
    }

    const cleared = (x, y) => {
      if (U.dist(x, y, C.SPAWN_X, C.SPAWN_Y) < 175) return false;
      if (U.dist(x, y, C.BENCH_X, C.BENCH_Y) < 88) return false;
      if (U.dist(x, y, C.FURNACE_X, C.FURNACE_Y) < 76) return false;
      if (Math.abs(x - C.HOUSE_X) < C.HOUSE_W / 2 + 46
        && Math.abs(y - C.HOUSE_Y) < C.HOUSE_H / 2 + 46) return false;
      if (world.village && U.dist(x, y, world.village.x, world.village.y) < world.village.r + 86) return false;
      for (const cave of world.caves) {
        if (U.dist(x, y, cave.x, cave.y) < cave.r + 26) return false;
      }
      for (const t of world.trees) {
        if (U.dist(x, y, t.x, t.y) < 65) return false;
      }
      return x > 90 && x < world.w - 90 && y > 110 && y < world.h - 90;
    };

    const addTree = (x, y) => {
      if (!cleared(x, y)) return false;
      world.trees.push(makeTree(x, y, rng));
      return true;
    };

    // Guaranteed trees close to the starting clearing.
    const angles = [0.15, 0.95, 1.85, 2.7, 3.55, 4.35, 5.2, 5.95];
    angles.forEach((a, i) => {
      const d = 205 + (i % 3) * 52 + rng() * 28;
      addTree(
        C.SPAWN_X + Math.cos(a) * d + U.rand(-20, 20),
        C.SPAWN_Y + Math.sin(a) * d + U.rand(-20, 20)
      );
    });

    // The rest of the plains.
    let attempts = 0;
    while (world.trees.length < 108 && attempts < 1800) {
      attempts++;
      const cluster = rng() < 0.35;
      let x, y;
      if (cluster && world.trees.length) {
        const base = world.trees[Math.floor(rng() * world.trees.length)];
        x = base.x + U.rand(-150, 150);
        y = base.y + U.rand(-150, 150);
      } else {
        x = U.rand(90, world.w - 90);
        y = U.rand(110, world.h - 90);
      }
      addTree(x, y);
    }

    for (let i = 0; i < 6; i++) {
      world.clouds.push({
        x: rng() * world.w,
        y: rng() * world.h,
        rx: 180 + rng() * 280,
        ry: 80 + rng() * 120,
        speed: 5 + rng() * 9,
        alpha: 0.028 + rng() * 0.032
      });
    }

    for (let i = 0; i < 95; i++) {
      world.fireflies.push({
        x: U.rand(80, world.w - 80),
        y: U.rand(100, world.h - 80),
        phase: rng() * Math.PI * 2,
        speed: 0.4 + rng() * 1.1,
        size: 1 + rng() * 1.6
      });
    }

    world.ground = document.createElement('canvas');
    world.ground.width = world.w;
    world.ground.height = world.h;
    drawGround(world.ground.getContext('2d'), rng);
    MC.updateCamera(0, true);
  };

  function drawGround(g, rng) {
    const W = MC.world.w;
    const H = MC.world.h;

    g.fillStyle = '#73a84b';
    g.fillRect(0, 0, W, H);

    // Soft organic patches keep the plains from looking flat.
    const patches = [
      [120, 166, 72, 0.18], [92, 142, 62, 0.22], [153, 180, 91, 0.16],
      [70, 117, 55, 0.2], [184, 178, 100, 0.1]
    ];
    for (let i = 0; i < 220; i++) {
      const p = patches[Math.floor(rng() * patches.length)];
      const x = rng() * W;
      const y = rng() * H;
      const rx = 55 + rng() * 180;
      const ry = 35 + rng() * 120;
      const grad = g.createRadialGradient(x, y, 0, x, y, rx);
      grad.addColorStop(0, `rgba(${p[0]},${p[1]},${p[2]},${p[3] * (0.6 + rng() * 0.6)})`);
      grad.addColorStop(1, `rgba(${p[0]},${p[1]},${p[2]},0)`);
      g.save();
      g.translate(x, y);
      g.scale(1, ry / rx);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(0, 0, rx, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // Very subtle block grid.
    g.save();
    g.strokeStyle = 'rgba(43,84,38,0.055)';
    g.lineWidth = 1;
    for (let x = 0; x < W; x += 64) {
      g.beginPath();
      g.moveTo(x + 0.5, 0);
      g.lineTo(x + 0.5, H);
      g.stroke();
    }
    for (let y = 0; y < H; y += 64) {
      g.beginPath();
      g.moveTo(0, y + 0.5);
      g.lineTo(W, y + 0.5);
      g.stroke();
    }
    g.restore();

    // Camp clearing.
    const camp = g.createRadialGradient(C.SPAWN_X, C.SPAWN_Y, 10, C.SPAWN_X, C.SPAWN_Y, 165);
    camp.addColorStop(0, 'rgba(156,122,72,0.17)');
    camp.addColorStop(0.55, 'rgba(156,122,72,0.1)');
    camp.addColorStop(1, 'rgba(156,122,72,0)');
    g.fillStyle = camp;
    g.fillRect(C.SPAWN_X - 180, C.SPAWN_Y - 180, 360, 360);

    // House yard: trodden earth and a short path leading back toward camp.
    const yard = g.createRadialGradient(C.HOUSE_X, C.HOUSE_Y + 14, 20, C.HOUSE_X, C.HOUSE_Y + 14, 168);
    yard.addColorStop(0, 'rgba(143,105,64,0.24)');
    yard.addColorStop(0.62, 'rgba(143,105,64,0.11)');
    yard.addColorStop(1, 'rgba(143,105,64,0)');
    g.fillStyle = yard;
    g.fillRect(C.HOUSE_X - 174, C.HOUSE_Y - 160, 348, 348);
    g.save();
    g.strokeStyle = 'rgba(154,118,74,0.28)';
    g.lineWidth = 34;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(C.HOUSE_X, C.HOUSE_Y + C.HOUSE_H / 2 + 6);
    g.quadraticCurveTo(C.HOUSE_X + 22, C.HOUSE_Y + C.HOUSE_H / 2 + 58, C.SPAWN_X, C.SPAWN_Y + 42);
    g.stroke();
    g.restore();
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      const px = C.HOUSE_X + (C.SPAWN_X - C.HOUSE_X) * t + Math.sin(t * 4) * 8;
      const py = (C.HOUSE_Y + C.HOUSE_H / 2 + 12)
        + (C.SPAWN_Y + 38 - (C.HOUSE_Y + C.HOUSE_H / 2 + 12)) * t;
      g.fillStyle = 'rgba(126,112,88,0.34)';
      g.beginPath();
      g.ellipse(px + (i % 2 ? 8 : -7), py, 5 + (i % 3), 3 + (i % 2), i * 0.4, 0, Math.PI * 2);
      g.fill();
    }

    // Mine clearing: bare soil, pebbles and a few cracks around the dig site.
    const mine = g.createRadialGradient(C.MINE_X, C.MINE_Y, 6, C.MINE_X, C.MINE_Y, 78);
    mine.addColorStop(0, 'rgba(91,70,48,0.32)');
    mine.addColorStop(0.6, 'rgba(111,86,55,0.16)');
    mine.addColorStop(1, 'rgba(111,86,55,0)');
    g.fillStyle = mine;
    g.fillRect(C.MINE_X - 84, C.MINE_Y - 84, 168, 168);
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2;
      const d = 20 + rng() * 58;
      const r = 2 + rng() * 5;
      g.fillStyle = i % 3 === 0 ? 'rgba(152,158,158,0.45)' : 'rgba(96,78,52,0.4)';
      g.beginPath();
      g.ellipse(C.MINE_X + Math.cos(a) * d, C.MINE_Y + Math.sin(a) * d, r, r * 0.62, rng(), 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = 'rgba(57,43,29,0.28)';
    g.lineWidth = 1;
    for (let i = 0; i < 7; i++) {
      const a = rng() * Math.PI * 2;
      const d = 18 + rng() * 42;
      const x = C.MINE_X + Math.cos(a) * d;
      const y = C.MINE_Y + Math.sin(a) * d;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + U.rand(-9, 9), y + U.rand(-7, 7));
      g.lineTo(x + U.rand(-13, 13), y + U.rand(-11, 11));
      g.stroke();
    }

    // Grass blades.
    const grassColors = ['rgba(49,106,45,0.44)', 'rgba(120,170,70,0.42)', 'rgba(175,193,104,0.28)', 'rgba(55,115,49,0.3)'];
    for (let i = 0; i < 620; i++) {
      const x = rng() * W;
      const y = rng() * H;
      g.strokeStyle = grassColors[Math.floor(rng() * grassColors.length)];
      g.lineWidth = 1 + (rng() < 0.25 ? 1 : 0);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + U.rand(-2, 2), y - (2 + rng() * 5));
      if (rng() < 0.55) {
        g.moveTo(x + 2, y);
        g.lineTo(x + 4 + rng() * 2, y - (2 + rng() * 3));
      }
      g.stroke();
    }

    // Little flowers and stones.
    const flowerColors = ['#f7e5a1', '#f6f2dc', '#e6a8a8', '#b9c8f6'];
    for (let i = 0; i < 105; i++) {
      const x = rng() * W;
      const y = rng() * H;
      g.strokeStyle = 'rgba(48,100,42,0.65)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y - 4);
      g.stroke();
      g.fillStyle = flowerColors[Math.floor(rng() * flowerColors.length)];
      g.beginPath();
      g.arc(x, y - 5, 1.4 + rng() * 1.1, 0, Math.PI * 2);
      g.fill();
      if (rng() < 0.4) {
        g.fillStyle = 'rgba(255,255,255,0.55)';
        g.fillRect(x - 1, y - 6, 1, 1);
      }
    }
    for (let i = 0; i < 38; i++) {
      const x = rng() * W;
      const y = rng() * H;
      const r = 2 + rng() * 5;
      g.fillStyle = 'rgba(94,103,85,0.42)';
      g.beginPath();
      g.ellipse(x, y, r, r * 0.65, rng(), 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(210,214,190,0.12)';
      g.beginPath();
      g.ellipse(x - r * 0.2, y - r * 0.25, r * 0.55, r * 0.28, rng(), 0, Math.PI * 2);
      g.fill();
    }

    // Some tiny wood chips around the future camp.
    for (let i = 0; i < 35; i++) {
      const a = rng() * Math.PI * 2;
      const d = 30 + rng() * 110;
      g.fillStyle = 'rgba(104,75,43,0.25)';
      g.fillRect(C.SPAWN_X + Math.cos(a) * d, C.SPAWN_Y + Math.sin(a) * d, 2 + rng() * 4, 1 + rng() * 2);
    }

    if (MC.world.village) drawVillageGround(g, rng, MC.world.village);
  }

  /** 村庄地面：土路、水井广场、农田与连接营地的乡间小径。 */
  function drawVillageGround(g, rng, v) {
    const dirt = 'rgba(151,115,71,0.34)';

    // A worn trail leads from camp to the village gate.
    g.save();
    g.strokeStyle = 'rgba(151,115,71,0.22)';
    g.lineWidth = 34;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(C.SPAWN_X + 55, C.SPAWN_Y + 8);
    g.quadraticCurveTo(1865, 1005, 2020, 992);
    g.lineTo(2018, 824);
    g.quadraticCurveTo(2070, 784, 2214, 790);
    g.stroke();
    g.restore();
    for (let i = 0; i < 28; i++) {
      const t = i / 27;
      const x = C.SPAWN_X + 55 + Math.sin(t * 5.1) * 8 + (v.sign.x - C.SPAWN_X) * t;
      const y = C.SPAWN_Y + 8 + (v.sign.y - C.SPAWN_Y) * t + Math.sin(t * 8) * 6;
      g.fillStyle = 'rgba(128,111,84,0.28)';
      g.beginPath();
      g.ellipse(x + (i % 2 ? 8 : -7), y, 4 + (i % 3), 2.4 + (i % 2), i * 0.3, 0, Math.PI * 2);
      g.fill();
    }

    // Broad, trodden clearing.
    const clearing = g.createRadialGradient(v.x, v.y, 28, v.x, v.y, v.r + 34);
    clearing.addColorStop(0, 'rgba(154,118,72,0.3)');
    clearing.addColorStop(0.45, 'rgba(143,118,70,0.2)');
    clearing.addColorStop(0.78, 'rgba(120,135,76,0.1)');
    clearing.addColorStop(1, 'rgba(120,135,76,0)');
    g.fillStyle = clearing;
    g.fillRect(v.x - v.r - 40, v.y - v.r - 40, (v.r + 40) * 2, (v.r + 40) * 2);

    // Lanes connecting the well to homes, farms and the outside road.
    const lanes = [
      [v.x, v.y, v.x - 150, v.y - 72],
      [v.x, v.y, v.x + 150, v.y - 72],
      [v.x, v.y, v.x - 150, v.y + 80],
      [v.x, v.y, v.x + 150, v.y + 80],
      [v.x, v.y, v.x, v.y - 300],
      [v.x, v.y, v.x, v.y + 310],
      [v.x, v.y, v.x - 440, v.y - 40],
      [v.x, v.y, v.x + 440, v.y - 40]
    ];
    g.save();
    g.strokeStyle = dirt;
    g.lineWidth = 25;
    g.lineCap = 'round';
    for (const [ax, ay, bx, by] of lanes) {
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(bx, by);
      g.stroke();
    }
    g.restore();

    // Cobbles around the central well.
    g.fillStyle = 'rgba(135,131,111,0.3)';
    g.beginPath();
    g.ellipse(v.well.x, v.well.y + 2, 96, 64, 0, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 44; i++) {
      const a = rng() * Math.PI * 2;
      const rr = Math.sqrt(rng());
      const x = v.well.x + Math.cos(a) * 92 * rr;
      const y = v.well.y + Math.sin(a) * 58 * rr;
      const r = 3 + rng() * 6;
      g.fillStyle = i % 3 === 0 ? 'rgba(166,162,143,0.48)' : 'rgba(113,111,98,0.4)';
      g.beginPath();
      g.ellipse(x, y, r, r * 0.62, rng(), 0, Math.PI * 2);
      g.fill();
    }

    // Tilled plots with wooden kerbs.
    for (const farm of v.farms) {
      const x0 = farm.x - farm.w / 2;
      const y0 = farm.y - farm.h / 2;
      g.fillStyle = '#63452d';
      U.roundRect(g, x0 - 5, y0 - 5, farm.w + 10, farm.h + 10, 6);
      g.fill();
      g.fillStyle = '#4f3623';
      U.roundRect(g, x0, y0, farm.w, farm.h, 3);
      g.fill();
      g.strokeStyle = 'rgba(37,24,15,0.44)';
      g.lineWidth = 1;
      for (let i = 1; i < farm.rows * 2; i++) {
        const yy = y0 + (farm.h / (farm.rows * 2)) * i;
        g.beginPath();
        g.moveTo(x0 + 4, yy);
        g.lineTo(x0 + farm.w - 4, yy);
        g.stroke();
      }
      g.fillStyle = 'rgba(92,133,67,0.32)';
      g.fillRect(x0 + 3, y0 + 3, farm.w - 6, 3);
    }

    // Scattered hay, stones and little flowers make the settlement feel lived in.
    for (let i = 0; i < 28; i++) {
      const a = rng() * Math.PI * 2;
      const d = 75 + rng() * (v.r - 95);
      const x = v.x + Math.cos(a) * d;
      const y = v.y + Math.sin(a) * d * 0.8;
      if (MC.isInsideVillageHut(x, y, 10)) continue;
      g.fillStyle = i % 4 === 0 ? 'rgba(210,177,90,0.42)' : 'rgba(99,80,51,0.26)';
      g.beginPath();
      g.ellipse(x, y, 2 + rng() * 4, 1.4 + rng() * 2, rng(), 0, Math.PI * 2);
      g.fill();
    }
  }

  /* =========================================================
     Camera + collisions
     ========================================================= */
  MC.updateCamera = function updateCamera(dt, snap) {
    const p = MC.state.player;
    const view = MC.view;
    const cam = MC.cam;
    const maxX = Math.max(0, MC.world.w - view.w);
    const maxY = Math.max(0, MC.world.h - view.h);
    const tx = view.w >= MC.world.w ? (MC.world.w - view.w) / 2 : U.clamp(p.x - view.w / 2, 0, maxX);
    const ty = view.h >= MC.world.h ? (MC.world.h - view.h) / 2 : U.clamp(p.y - view.h / 2, 0, maxY);
    if (snap) {
      cam.x = tx;
      cam.y = ty;
    } else {
      const k = 1 - Math.exp(-dt * 7);
      cam.x += (tx - cam.x) * k;
      cam.y += (ty - cam.y) * k;
    }
  };

  function circleHitsRect(x, y, radius, rect) {
    const nx = U.clamp(x, rect.x0, rect.x1);
    const ny = U.clamp(y, rect.y0, rect.y1);
    const dx = x - nx;
    const dy = y - ny;
    return dx * dx + dy * dy < radius * radius;
  }

  /** Liang-Barsky 线段裁剪：箭矢速度快，用线段检测避免一帧穿过薄墙。 */
  function segmentHitsRect(x0, y0, x1, y1, rect) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const p = [-dx, dx, -dy, dy];
    const q = [x0 - rect.x0, rect.x1 - x0, y0 - rect.y0, rect.y1 - y0];
    let t0 = 0;
    let t1 = 1;
    for (let i = 0; i < 4; i++) {
      if (Math.abs(p[i]) < 1e-9) {
        if (q[i] < 0) return false;
      } else {
        const t = q[i] / p[i];
        if (p[i] < 0) {
          if (t > t1) return false;
          if (t > t0) t0 = t;
        } else {
          if (t < t0) return false;
          if (t < t1) t1 = t;
        }
      }
    }
    return t0 <= t1;
  }

  /** 视线或箭矢是否被营地小屋、村庄民居的墙体挡住。 */
  MC.segmentHitsHouse = function segmentHitsHouse(x0, y0, x1, y1) {
    for (const rect of MC.getHouseWalls()) {
      if (segmentHitsRect(x0, y0, x1, y1, rect)) return true;
    }
    for (const rect of MC.getVillageWalls()) {
      if (segmentHitsRect(x0, y0, x1, y1, rect)) return true;
    }
    return false;
  };

  function pushOutOfRect(entity, radius, rect) {
    const nx = U.clamp(entity.x, rect.x0, rect.x1);
    const ny = U.clamp(entity.y, rect.y0, rect.y1);
    const dx = entity.x - nx;
    const dy = entity.y - ny;
    const d2 = dx * dx + dy * dy;
    if (d2 >= radius * radius) return;
    if (d2 > 0.0001) {
      const d = Math.sqrt(d2);
      entity.x = nx + (dx / d) * radius;
      entity.y = ny + (dy / d) * radius;
      return;
    }
    // Center is inside the wall: escape through the nearest edge.
    const left = entity.x - rect.x0;
    const right = rect.x1 - entity.x;
    const top = entity.y - rect.y0;
    const bottom = rect.y1 - entity.y;
    const min = Math.min(left, right, top, bottom);
    if (min === left) entity.x = rect.x0 - radius;
    else if (min === right) entity.x = rect.x1 + radius;
    else if (min === top) entity.y = rect.y0 - radius;
    else entity.y = rect.y1 + radius;
  }

  MC.isBlocked = function isBlocked(x, y, radius) {
    const state = MC.state;
    if (x < 32 + radius || y < 42 + radius || x > MC.world.w - 32 - radius || y > MC.world.h - 40 - radius) return true;
    for (const rect of MC.getHouseWalls()) {
      if (circleHitsRect(x, y, radius, rect)) return true;
    }
    for (const rect of MC.getVillageWalls()) {
      if (circleHitsRect(x, y, radius, rect)) return true;
    }
    for (const solid of MC.getVillageSolids()) {
      if (U.dist(x, y, solid.x, solid.y) < radius + solid.r) return true;
    }
    for (const t of MC.world.trees) {
      if (t.alive && t.growth > 0.55 && U.dist(x, y, t.x, t.y) < radius + 17) return true;
    }
    if (state.mine && U.dist(x, y, state.mine.x, state.mine.y) < radius + C.MINE_R) return true;
    if (state.hasWorkbench && U.dist(x, y, state.bench.x, state.bench.y) < radius + 23) return true;
    if (state.furnace && state.furnace.built
      && U.dist(x, y, state.furnace.x, state.furnace.y) < radius + 20) return true;
    for (const ore of MC.world.ores) {
      if (ore.alive && U.dist(x, y, ore.x, ore.y) < radius + 16) return true;
    }
    return false;
  };

  MC.resolveCollisions = function resolveCollisions(entity, radius) {
    const state = MC.state;
    for (let pass = 0; pass < 2; pass++) {
      for (const rect of MC.getHouseWalls()) {
        pushOutOfRect(entity, radius, rect);
      }
      for (const rect of MC.getVillageWalls()) {
        pushOutOfRect(entity, radius, rect);
      }
      for (const solid of MC.getVillageSolids()) {
        const dx = entity.x - solid.x;
        const dy = entity.y - solid.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const min = radius + solid.r;
        if (d < min) {
          const push = min - d;
          entity.x += (dx / d) * push;
          entity.y += (dy / d) * push;
        }
      }
      for (const t of MC.world.trees) {
        if (!t.alive || t.growth <= 0.55) continue;
        const dx = entity.x - t.x;
        const dy = entity.y - t.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const min = radius + 17;
        if (d < min) {
          const push = (min - d);
          entity.x += (dx / d) * push;
          entity.y += (dy / d) * push;
        }
      }
      if (state.mine) {
        const m = state.mine;
        const dx = entity.x - m.x;
        const dy = entity.y - m.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const min = radius + C.MINE_R;
        if (d < min) {
          const push = min - d;
          entity.x += (dx / d) * push;
          entity.y += (dy / d) * push;
        }
      }
      if (state.hasWorkbench) {
        const b = state.bench;
        const dx = entity.x - b.x;
        const dy = entity.y - b.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const min = radius + 23;
        if (d < min) {
          const push = min - d;
          entity.x += (dx / d) * push;
          entity.y += (dy / d) * push;
        }
      }
      if (state.furnace && state.furnace.built) {
        const f = state.furnace;
        const dx = entity.x - f.x;
        const dy = entity.y - f.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const min = radius + 20;
        if (d < min) {
          const push = min - d;
          entity.x += (dx / d) * push;
          entity.y += (dy / d) * push;
        }
      }
      for (const ore of MC.world.ores) {
        if (!ore.alive) continue;
        const dx = entity.x - ore.x;
        const dy = entity.y - ore.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const min = radius + 16;
        if (d < min) {
          const push = min - d;
          entity.x += (dx / d) * push;
          entity.y += (dy / d) * push;
        }
      }
    }
    entity.x = U.clamp(entity.x, 32 + radius, MC.world.w - 32 - radius);
    entity.y = U.clamp(entity.y, 42 + radius, MC.world.h - 40 - radius);
  };

  /* =========================================================
     Effects
     ========================================================= */
  MC.addParticle = function addParticle(opts) {
    const s = MC.state;
    if (s.particles.length > 320) return;
    s.particles.push({
      x: 0, y: 0, vx: 0, vy: 0,
      gravity: 0, drag: 0.98,
      life: 0.5, maxLife: 0.5,
      size: 3, color: '#fff', shape: 'square',
      ...opts
    });
  };

  MC.burst = function burst(x, y, count, colors, opts = {}) {
    for (let i = 0; i < count; i++) {
      const a = U.rand(0, Math.PI * 2);
      const sp = U.rand(20, opts.speed || 100);
      const life = U.rand(0.3, opts.life || 0.75);
      MC.addParticle({
        x: x + U.rand(-3, 3),
        y: y + U.rand(-4, 4),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - U.rand(10, 45),
        gravity: opts.gravity == null ? 160 : opts.gravity,
        drag: 0.97,
        life, maxLife: life,
        size: U.rand(opts.minSize || 1.8, opts.maxSize || 4.2),
        color: U.pick(colors),
        shape: opts.shape || 'square'
      });
    }
  };

  MC.addFloater = function addFloater(text, x, y, color, size = 13) {
    MC.state.floaters.push({
      text, x, y, color: color || '#fff',
      life: 0.9, maxLife: 0.9, size,
      vx: U.rand(-7, 7), vy: -34
    });
  };

  MC.updateEffects = function updateEffects(dt) {
    const s = MC.state;
    for (const p of s.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
    }
    s.particles = s.particles.filter(p => p.life > 0);
    for (const f of s.floaters) {
      f.life -= dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy *= 0.96;
    }
    s.floaters = s.floaters.filter(f => f.life > 0);
  };
})();
