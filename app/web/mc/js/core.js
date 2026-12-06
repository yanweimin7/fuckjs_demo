(function () {
  'use strict';
  const MC = window.MC = window.MC || {};
  const $ = (id) => document.getElementById(id);

  MC.DOM = {
    canvas: $('game'),
    startScreen: $('startScreen'), startBtn: $('startBtn'),
    hud: $('hud'), healthText: $('healthText'), hearts: $('hearts'),
    equipChip: $('equipChip'), equipName: $('equipName'),
    phaseIcon: $('phaseIcon'), phaseName: $('phaseName'),
    dayName: $('dayName'), phaseSmall: $('phaseSmall'),
    timerText: $('timerText'), timerBar: $('timerBar'),
    zombiePill: $('zombiePill'), zombieCount: $('zombieCount'),
    announcement: $('announcement'), announceKicker: $('announceKicker'),
    announceTitle: $('announceTitle'), announceSub: $('announceSub'),
    toastRoot: $('toastRoot'),
    joystick: $('joystick'), joystickKnob: $('joystickKnob'),
    actionBtn: $('actionBtn'), actionIcon: $('actionIcon'),
    actionLabel: $('actionLabel'), actionCooldown: $('actionCooldown'),
    contextCopy: $('contextCopy'),
    bagBtn: $('bagBtn'), bagBadge: $('bagBadge'),
    craftBtn: $('craftBtn'), craftDot: $('craftDot'),
    soundBtn: $('soundBtn'), pauseBtn: $('pauseBtn'), helpBtn: $('helpBtn'),
    damageFlash: $('damageFlash'),
    inventoryModal: $('inventoryModal'), inventoryCount: $('inventoryCount'),
    inventoryGrid: $('inventoryGrid'), itemDetail: $('itemDetail'),
    craftModal: $('craftModal'), craftContent: $('craftContent'),
    workbenchStatus: $('workbenchStatus'),
    furnaceModal: $('furnaceModal'), furnaceBody: $('furnaceBody'),
    tradeModal: $('tradeModal'), tradeBody: $('tradeBody'),
    helpModal: $('helpModal'),
    pauseScreen: $('pauseScreen'), resumeBtn: $('resumeBtn'),
    pauseRestartBtn: $('pauseRestartBtn'),
    deathScreen: $('deathScreen'), deathSummary: $('deathSummary'),
    deathDays: $('deathDays'), deathKills: $('deathKills'), deathCrafts: $('deathCrafts'),
    deathDropNote: $('deathDropNote'),
    respawnBtn: $('respawnBtn'), restartBtn: $('restartBtn')
  };

  MC.CONST = {
    WORLD_W: 3200,
    WORLD_H: 2200,
    SPAWN_X: 1600,
    SPAWN_Y: 1100,
    DAY_DURATION: 300,
    NIGHT_DURATION: 180,
    INVENTORY_SIZE: 32,
    PLAYER_MAX_HP: 20,
    PLAYER_SPEED: 218,
    PLAYER_RADIUS: 15,
    TREE_RANGE: 98,
    ZOMBIE_RANGE: 90,
    // 敌对生物仇恨范围：15 格，按 1 格 32 像素换算为 480 像素。
    AGGRO_RANGE: 15 * 32,
    BENCH_RANGE: 88,
    MINE_RANGE: 94,
    ORE_RANGE: 92,
    MINE_R: 27,
    MINE_X: 1710,
    MINE_Y: 1035,
    MINE_STONE_DEPTH: 5,
    // 每棵树需要 4 次命中。空手 5 秒、木镐 3 秒、木斧 2 秒伐倒，
    // 因此命中间隔 = 总时长 / (命中次数 - 1)。
    TREE_HP: 4,
    TREE_RESPAWN: 48,
    BENCH_X: 1524,
    BENCH_Y: 1128,
    FURNACE_X: 1640,
    FURNACE_Y: 1230,
    FURNACE_RANGE: 76,
    FURNACE_CAPACITY: 8,
    SMELT_TIME: 6,
    COAL_USES: 7,
    // 天然矿洞：黑暗的岩坑，内有煤矿、铁矿与岩浆，僵尸密集。
    CAVE_R: 190,
    CAVE_LAVA_DAMAGE: 1,
    CAVE_ZOMBIE_CAP: 5,
    CAVE_SPAWN_MIN: 4.2,
    CAVE_SPAWN_MAX: 7.2,
    // 营地小屋：外墙会阻挡玩家与僵尸，南侧留门。
    HOUSE_X: 1480,
    HOUSE_Y: 1110,
    HOUSE_W: 200,
    HOUSE_H: 148,
    HOUSE_WALL: 14,
    HOUSE_DOOR_W: 56,
    HOUSE_SLEEP_RANGE: 92,
    HOUSE_RESPAWN_X: 1480,
    HOUSE_RESPAWN_Y: 1130,
    // 村庄：地图东北方的固定地标，包含民居、农田、水井、村民与最多 5 名铁傀儡。
    VILLAGE_X: 2260,
    VILLAGE_Y: 760,
    VILLAGE_R: 520,
    VILLAGE_DISCOVER_R: 590,
    // 与敌对生物的仇恨范围一致，保证被远程攻击时能还手。
    GOLEM_DETECT_R: 15 * 32,
    GOLEM_ATTACK_R: 44,
    GOLEM_DAMAGE: 18,
    GOLEM_ATTACK_CD: 1.3,
    // 攻击村民会激怒守卫：铁傀儡放下巡逻，追杀玩家一段时间。
    GOLEM_PLAYER_DAMAGE: 8,
    GOLEM_CHASE_R: 760,
    GOLEM_CHASE_SPEED: 101,
    GOLEM_ANGER_TIME: 24,
    GOLEM_ANGER_KILL_TIME: 40,
    // 铁傀儡 100 点生命、村民 20 点生命；攻击铁傀儡同样会招来反击。
    GOLEM_HP: 100,
    GOLEM_RANGE: 96,
    // 村庄守卫每分钟检查一次，最多补充到 5 只。
    GOLEM_MAX: 5,
    GOLEM_RESPAWN: 60,
    VILLAGER_COUNT: 3,
    VILLAGER_RANGE: 88,
    VILLAGER_HP: 20,
    VILLAGER_FLEE_TIME: 6,
    VILLAGER_MAX: 14,
    // 农田：两位农民照料，播种后经过 3 个白天成熟，收割一次得 3 个小麦。
    FARM_GROW_DAYS: 3,
    FARM_HARVEST_WHEAT: 3,
    FARM_RANGE: 110,
    // 农民交易：1 颗钻石换 6 个面包。
    FARMER_BREAD_PRICE: 1,
    FARMER_BREAD_YIELD: 6,
    // 村民生育：两位村民各吃一个面包，靠近 3 秒后出生幼年村民，3 分钟后成年。
    WEDDING_TIME: 3,
    BABY_GROW_TIME: 180,
    // 铁匠铺：村庄东侧的交易点，5 颗钻石换一把火焰附加铁剑。
    SHOP_X: 2530,
    SHOP_Y: 830,
    SHOP_RANGE: 96,
    SHOP_PRICE: 5,
    // 火焰附加：命中后持续 5 秒，每秒造成 1 点灼烧伤害。
    FIRE_BURN_TIME: 5,
    FIRE_BURN_DMG: 1,
    // 苦力怕：夜间少量混入敌群，靠近后停下点燃引信，爆炸前有短暂逃跑窗口。
    CREEPER_CHANCE: 0.24,
    CREEPER_FUSE: 1.15,
    CREEPER_TRIGGER: 52,
    CREEPER_BLAST_R: 108,
    CREEPER_DAMAGE: 8,
    // 末影人：从第 2 天起昼夜出现，可同时存在多只，天亮不会消散。
    ENDERMAN_MIN_DAY: 2,
    ENDERMAN_CHANCE: 0.14,
    ENDERMAN_CAP: 3,
    ENDERMAN_SPAWN_MIN: 30,
    ENDERMAN_SPAWN_MAX: 48,
    ENDERMAN_HP: 30,
    ENDERMAN_DAMAGE: 4,
    ENDERMAN_TP_CD: 5.2,
    ENDERMAN_BLINK_CD: 5.8,
    // 弓箭手僵尸：保持距离拉弓，箭矢伤害高，但会被小屋墙体挡住。
    ARCHER_CHANCE: 0.38,
    ARCHER_RANGE: 400,
    ARCHER_MIN_DIST: 155,
    ARCHER_MAX_DIST: 300,
    ARCHER_AIM_TIME: 0.55,
    ARROW_SPEED: 430,
    ARROW_DAMAGE: 6,
    ARROW_RANGE: 480
  };

  const clamp = (v, min, max) => v < min ? min : v > max ? max : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (min, max) => min + Math.random() * (max - min);
  const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutBack = (t) => {
    const c = 1.70158;
    return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
  };
  const formatTime = (seconds) => {
    const s = Math.max(0, Math.ceil(seconds));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };
  const roundRect = (c, x, y, w, h, r) => {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  };
  const makeRng = (seed) => {
    let t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  };
  const itemSvg = (type, cls = '') => {
    const def = MC.ITEMS[type];
    return `<svg class="item-svg ${cls}" aria-hidden="true"><use href="#sym-${def.icon}"></use></svg>`;
  };
  const iconSvg = (name, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#sym-${name}"></use></svg>`;
  const setUse = (svgEl, name) => {
    const use = svgEl.querySelector('use');
    if (use) use.setAttribute('href', `#sym-${name}`);
  };

  MC.U = {
    clamp, lerp, rand, dist, easeOut, easeOutBack, formatTime,
    roundRect, makeRng, itemSvg, iconSvg, setUse,
    randInt: (min, max) => Math.floor(min + Math.random() * (max - min + 1)),
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
    angleTo: (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax)
  };

  MC.ITEMS = {
    log: {
      name: '木头', icon: 'log', tag: '基础材料',
      desc: '从树上砍下的原木。制作木板的基础材料。'
    },
    plank: {
      name: '木板', icon: 'plank', tag: '基础材料',
      desc: '平整结实的木板。木棍与木制工具都要用到它。'
    },
    stick: {
      name: '木棍', icon: 'stick', tag: '基础材料',
      desc: '细长结实的木棍。木制、石制与铁制武器的必要握柄。'
    },
    stone: {
      name: '石头', icon: 'stone', tag: '基础材料',
      desc: '从矿坑深处挖出的石块。制作石制武器与熔炉的主要材料。'
    },
    coal: {
      name: '煤炭', icon: 'coal', tag: '燃料',
      desc: '从矿洞的煤矿石中挖出。放进熔炉后可以烧炼 7 次。'
    },
    raw_iron: {
      name: '粗铁', icon: 'raw-iron', tag: '矿石',
      desc: '从铁矿中挖出的粗糙矿石。需要放进熔炉烧成铁锭。'
    },
    iron_ingot: {
      name: '铁锭', icon: 'iron-ingot', tag: '材料',
      desc: '熔炉烧炼粗铁得到的铁锭。可以打造铁制武器与工具。'
    },
    sword: {
      name: '木剑', icon: 'sword', tag: '武器', tool: true, kind: 'sword', material: 'wood',
      attack: 4, canChop: false, canMine: false, speed: 0.4,
      desc: '轻巧的木剑。攻击造成 4 点伤害，但不能砍树或挖掘。'
    },
    pickaxe: {
      name: '木镐', icon: 'pickaxe', tag: '工具', tool: true, kind: 'pickaxe', material: 'wood',
      attack: 3, canChop: true, canMine: true, chopTime: 3, mineTime: 3, speed: 0.44,
      desc: '攻击造成 3 点伤害。约 3 秒砍倒一棵树，也能在矿坑向下挖掘。'
    },
    axe: {
      name: '木斧', icon: 'axe', tag: '工具', tool: true, kind: 'axe', material: 'wood',
      attack: 3, canChop: true, canMine: false, chopTime: 2, speed: 0.46,
      desc: '攻击造成 3 点伤害。约 2 秒砍倒一棵树，但不能挖掘石头。'
    },
    stone_sword: {
      name: '石剑', icon: 'stone-sword', tag: '武器', tool: true, kind: 'sword', material: 'stone',
      attack: 5, canChop: false, canMine: false, speed: 0.38,
      desc: '更锋利的石剑。攻击造成 5 点伤害，但不能砍树或挖掘。'
    },
    stone_pickaxe: {
      name: '石镐', icon: 'stone-pickaxe', tag: '工具', tool: true, kind: 'pickaxe', material: 'stone',
      attack: 4, canChop: true, canMine: true, chopTime: 2.4, mineTime: 2.4, speed: 0.42,
      desc: '攻击造成 4 点伤害。比木镐更快，能继续深入矿坑挖掘石头。'
    },
    stone_axe: {
      name: '石斧', icon: 'stone-axe', tag: '工具', tool: true, kind: 'axe', material: 'stone',
      attack: 4, canChop: true, canMine: false, chopTime: 1.6, speed: 0.44,
      desc: '攻击造成 4 点伤害。比木斧更快砍倒树木，仍不能挖掘石头。'
    },
    iron_sword: {
      name: '铁剑', icon: 'iron-sword', tag: '武器', tool: true, kind: 'sword', material: 'iron',
      attack: 6, canChop: false, canMine: false, speed: 0.36,
      desc: '锋利的铁剑。攻击造成 6 点伤害，但不能砍树或挖掘。'
    },
    iron_pickaxe: {
      name: '铁镐', icon: 'iron-pickaxe', tag: '工具', tool: true, kind: 'pickaxe', material: 'iron',
      attack: 5, canChop: true, canMine: true, chopTime: 1.4, mineTime: 1.4, speed: 0.4,
      desc: '攻击造成 5 点伤害。挖矿与砍树都很快，也能开采铁矿。'
    },
    iron_axe: {
      name: '铁斧', icon: 'iron-axe', tag: '工具', tool: true, kind: 'axe', material: 'iron',
      attack: 5, canChop: true, canMine: false, chopTime: 1.1, speed: 0.42,
      desc: '攻击造成 5 点伤害。砍树最快的工具，但不能挖掘。'
    },
    diamond: {
      name: '钻石', icon: 'diamond', tag: '材料',
      desc: '矿洞深处的蓝色晶体。可以锻造钻石装备、向铁匠换取火焰附加铁剑，也能向农民换面包。'
    },
    wheat: {
      name: '小麦', icon: 'wheat', tag: '农作物',
      desc: '村庄农田成熟后收割得到。2 个小麦可以合成 1 个面包。'
    },
    bread: {
      name: '面包', icon: 'bread', tag: '食物',
      desc: '2 个小麦合成，也能用 1 颗钻石向农民换 6 个。带着面包靠近村民就能请他吃，两位吃过面包的村民会组成家庭。'
    },
    diamond_sword: {
      name: '钻石剑', icon: 'diamond-sword', tag: '武器', tool: true, kind: 'sword', material: 'diamond',
      attack: 7, canChop: false, canMine: false, speed: 0.34,
      desc: '攻击造成 7 点伤害，是平原上最锋利的剑，但不能砍树或挖掘。'
    },
    diamond_pickaxe: {
      name: '钻石镐', icon: 'diamond-pickaxe', tag: '工具', tool: true, kind: 'pickaxe', material: 'diamond',
      attack: 6, canChop: true, canMine: true, chopTime: 1, mineTime: 1, speed: 0.38,
      desc: '攻击造成 6 点伤害。约 1 秒砍倒一棵树，挖矿也只需 1 秒。'
    },
    diamond_axe: {
      name: '钻石斧', icon: 'diamond-axe', tag: '工具', tool: true, kind: 'axe', material: 'diamond',
      attack: 6, canChop: true, canMine: false, chopTime: 0.8, speed: 0.4,
      desc: '攻击造成 6 点伤害。砍树最快的工具，但不能挖掘。'
    },
    flame_sword: {
      name: '火焰附加铁剑', icon: 'flame-sword', tag: '武器', tool: true, kind: 'sword', material: 'iron',
      attack: 6, fire: 5, canChop: false, canMine: false, speed: 0.36,
      desc: '攻击造成 6 点伤害，并点燃目标 5 秒，每秒额外造成 1 点灼烧伤害。'
    }
  };

  MC.RECIPES = [
    { id: 'plank', section: 'basic', name: '木板', icon: 'plank', cost: { log: 1 }, output: { type: 'plank', count: 1 }, blurb: '把原木劈成一块木板。' },
    { id: 'stick', section: 'basic', name: '木棍', icon: 'stick', cost: { plank: 4 }, output: { type: 'stick', count: 8 }, blurb: '4 块木板可以削成 8 根木棍。' },
    { id: 'furnace', section: 'basic', name: '熔炉', icon: 'furnace', cost: { stone: 4 }, special: 'furnace', blurb: '4 块石头砌成。放进粗铁与煤炭，烧炼出铁锭。' },
    { id: 'bread', section: 'basic', name: '面包', icon: 'bread', cost: { wheat: 2 }, output: { type: 'bread', count: 1 }, blurb: '2 个小麦烤成 1 个面包。带着面包靠近村民，就能请他吃。' },
    { id: 'pickaxe', section: 'tools', tier: 'wood', name: '木镐', icon: 'pickaxe', cost: { plank: 3, stick: 1 }, output: { type: 'pickaxe', count: 1 }, blurb: '3 块木板 + 1 根木棍。攻击 3 点，可挖矿。' },
    { id: 'sword', section: 'tools', tier: 'wood', name: '木剑', icon: 'sword', cost: { plank: 3, stick: 1 }, output: { type: 'sword', count: 1 }, blurb: '3 块木板 + 1 根木棍。攻击 4 点，不能砍树。' },
    { id: 'axe', section: 'tools', tier: 'wood', name: '木斧', icon: 'axe', cost: { plank: 3, stick: 1 }, output: { type: 'axe', count: 1 }, blurb: '3 块木板 + 1 根木棍。攻击 3 点，砍树最快。' },
    { id: 'stone_pickaxe', section: 'tools', tier: 'stone', name: '石镐', icon: 'stone_pickaxe', cost: { stone: 2, stick: 1 }, output: { type: 'stone_pickaxe', count: 1 }, blurb: '2 块石头 + 1 根木棍。攻击 4 点，挖矿更快。' },
    { id: 'stone_sword', section: 'tools', tier: 'stone', name: '石剑', icon: 'stone_sword', cost: { stone: 2, stick: 1 }, output: { type: 'stone_sword', count: 1 }, blurb: '2 块石头 + 1 根木棍。攻击 5 点，但不能砍树或挖掘。' },
    { id: 'stone_axe', section: 'tools', tier: 'stone', name: '石斧', icon: 'stone_axe', cost: { stone: 2, stick: 1 }, output: { type: 'stone_axe', count: 1 }, blurb: '2 块石头 + 1 根木棍。攻击 4 点，砍树极快。' },
    { id: 'iron_pickaxe', section: 'tools', tier: 'iron', name: '铁镐', icon: 'iron_pickaxe', cost: { iron_ingot: 2, stick: 1 }, output: { type: 'iron_pickaxe', count: 1 }, blurb: '2 块铁锭 + 1 根木棍。攻击 5 点，挖矿最快。' },
    { id: 'iron_sword', section: 'tools', tier: 'iron', name: '铁剑', icon: 'iron_sword', cost: { iron_ingot: 2, stick: 1 }, output: { type: 'iron_sword', count: 1 }, blurb: '2 块铁锭 + 1 根木棍。攻击 6 点，伤害最高。' },
    { id: 'iron_axe', section: 'tools', tier: 'iron', name: '铁斧', icon: 'iron_axe', cost: { iron_ingot: 2, stick: 1 }, output: { type: 'iron_axe', count: 1 }, blurb: '2 块铁锭 + 1 根木棍。攻击 5 点，砍树最快。' },
    { id: 'diamond_sword', section: 'tools', tier: 'diamond', name: '钻石剑', icon: 'diamond_sword', cost: { diamond: 2, stick: 1 }, output: { type: 'diamond_sword', count: 1 }, blurb: '2 颗钻石 + 1 根木棍。攻击 7 点，伤害最高。' },
    { id: 'diamond_pickaxe', section: 'tools', tier: 'diamond', name: '钻石镐', icon: 'diamond_pickaxe', cost: { diamond: 2, stick: 1 }, output: { type: 'diamond_pickaxe', count: 1 }, blurb: '2 颗钻石 + 1 根木棍。攻击 6 点，挖矿与砍树都最快。' },
    { id: 'diamond_axe', section: 'tools', tier: 'diamond', name: '钻石斧', icon: 'diamond_axe', cost: { diamond: 2, stick: 1 }, output: { type: 'diamond_axe', count: 1 }, blurb: '2 颗钻石 + 1 根木棍。攻击 6 点，砍树最快。' }
  ];

  MC.RECIPE_MAP = Object.fromEntries(MC.RECIPES.map(r => [r.id, r]));

  /** 伐倒一棵树的总时长（秒）。剑不能砍树，返回 null。 */
  MC.getChopTime = function getChopTime(def) {
    if (!def) return 5;
    if (def.canChop === false || def.kind === 'sword') return null;
    return def.chopTime || 5;
  };

  /** 两次伐木命中之间的间隔：4 次命中，首次立即命中，第 4 次正好伐倒。 */
  MC.getChopCooldown = function getChopCooldown(def) {
    const total = MC.getChopTime(def);
    if (total == null) return 0.45;
    return total / Math.max(1, MC.CONST.TREE_HP - 1);
  };

  MC.isNearBench = function isNearBench() {
    const s = MC.state;
    if (!s || !s.hasWorkbench) return false;
    if (!MC.isInsideHouse(s.player.x, s.player.y)) return false;
    return MC.U.dist(s.player.x, s.player.y, s.bench.x, s.bench.y) <= MC.CONST.BENCH_RANGE;
  };

  MC.isNearFurnace = function isNearFurnace() {
    const s = MC.state;
    if (!s || !s.furnace || !s.furnace.built) return false;
    return MC.U.dist(s.player.x, s.player.y, s.furnace.x, s.furnace.y) <= MC.CONST.FURNACE_RANGE;
  };

  MC.isNearMine = function isNearMine() {
    const s = MC.state;
    if (!s || !s.mine) return false;
    return MC.U.dist(s.player.x, s.player.y, s.mine.x, s.mine.y) <= MC.CONST.MINE_RANGE;
  };

  /* =========================================================
     Tiny procedural sound engine
     ========================================================= */
  MC.sound = {
    ctx: null,
    master: null,
    muted: false,
    noiseBuf: null,

    init() {
      if (this.ctx) {
        this.resume();
        return;
      }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.23;
        this.master.connect(this.ctx.destination);
      } catch (_) { /* audio is optional */ }
    },

    resume() {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    },

    setMuted(muted) {
      this.muted = muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(muted ? 0 : 0.23, this.ctx.currentTime, 0.02);
      }
    },

    tone(freq, dur = 0.1, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    },

    noise(dur = 0.08, vol = 0.12, freq = 900, delay = 0) {
      if (!this.ctx || this.muted) return;
      if (!this.noiseBuf) {
        const len = Math.floor(this.ctx.sampleRate * 0.4);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      const t = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      src.buffer = this.noiseBuf;
      filter.type = 'bandpass';
      filter.frequency.value = freq;
      filter.Q.value = 0.7;
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t);
      src.stop(t + dur + 0.02);
    },

    ui() { this.tone(540, 0.045, 'triangle', 0.045, 640); },
    swing() { this.noise(0.07, 0.09, 1700); },
    chop() { this.noise(0.09, 0.24, 620); this.tone(135, 0.08, 'triangle', 0.08, 90); },
    mine() { this.noise(0.12, 0.2, 480); this.tone(96, 0.1, 'square', 0.06, 58); },
    stoneFound() { this.tone(392, 0.1, 'triangle', 0.08); this.tone(587, 0.16, 'triangle', 0.08, null, 0.08); },
    treeFall() { this.noise(0.4, 0.16, 320); this.tone(110, 0.35, 'triangle', 0.1, 55); },
    hit() { this.noise(0.1, 0.25, 1500); this.tone(95, 0.12, 'square', 0.1, 55); },
    zombieDie() { this.tone(180, 0.25, 'sawtooth', 0.08, 60); this.noise(0.16, 0.12, 400); },
    hurt() { this.tone(175, 0.18, 'sawtooth', 0.11, 80); this.noise(0.1, 0.14, 500); },
    craft() { this.tone(620, 0.08, 'triangle', 0.1); this.tone(840, 0.1, 'triangle', 0.1, null, 0.09); },
    build() { this.tone(392, 0.11, 'triangle', 0.1); this.tone(523, 0.12, 'triangle', 0.1, null, 0.1); this.tone(659, 0.18, 'triangle', 0.1, null, 0.21); },
    equip() { this.tone(330, 0.06, 'square', 0.06); this.tone(440, 0.08, 'square', 0.05, null, 0.06); },
    drop() { this.tone(260, 0.1, 'triangle', 0.06, 120); },
    pickup() { this.tone(660, 0.05, 'sine', 0.05); this.tone(880, 0.07, 'sine', 0.04, null, 0.04); },
    spawn() { this.tone(110, 0.6, 'sawtooth', 0.06, 70); this.tone(146, 0.55, 'sine', 0.05, 90); },
    bow() { this.tone(520, 0.1, 'triangle', 0.05, 300); this.noise(0.05, 0.05, 2100); },
    hiss() { this.noise(0.55, 0.13, 2600); this.tone(940, 0.5, 'sawtooth', 0.03, 1280); },
    teleport() {
      this.tone(620, 0.18, 'sine', 0.05, 105);
      this.tone(190, 0.24, 'triangle', 0.04, 68, 0.04);
      this.noise(0.16, 0.07, 1900);
    },
    endermanDie() {
      this.tone(420, 0.5, 'sine', 0.09, 65);
      this.tone(260, 0.65, 'triangle', 0.06, 48, 0.08);
      this.noise(0.35, 0.08, 900);
    },
    explode() {
      this.noise(0.7, 0.42, 150); this.noise(0.45, 0.24, 620);
      this.tone(64, 0.65, 'sawtooth', 0.22, 26);
      this.tone(118, 0.4, 'square', 0.08, 44);
    },
    arrowThud() { this.noise(0.09, 0.14, 800); this.tone(150, 0.07, 'square', 0.04, 90); },
    golemHit() {
      this.noise(0.2, 0.22, 230);
      this.tone(74, 0.22, 'square', 0.13, 42);
      this.tone(146, 0.12, 'triangle', 0.06, 78);
    },
    night() { this.tone(220, 0.8, 'sine', 0.09, 110); this.tone(164, 1.1, 'triangle', 0.07, 82, 0.18); this.noise(0.7, 0.07, 260); },
    dawn() { this.tone(523, 0.18, 'sine', 0.09); this.tone(659, 0.2, 'sine', 0.08, null, 0.14); this.tone(784, 0.32, 'sine', 0.08, null, 0.3); },
    death() { this.tone(260, 0.8, 'sawtooth', 0.11, 55); this.tone(196, 1.2, 'triangle', 0.09, 49, 0.25); this.noise(0.5, 0.15, 300); },
    sleep() { this.tone(392, 0.45, 'sine', 0.06, 196); this.tone(261, 0.7, 'triangle', 0.05, 130, 0.16); this.noise(0.4, 0.03, 240); },
    start() { this.tone(392, 0.12, 'triangle', 0.09); this.tone(523, 0.12, 'triangle', 0.09, null, 0.12); this.tone(659, 0.24, 'triangle', 0.1, null, 0.24); },
    warning() { this.tone(440, 0.14, 'square', 0.08); this.tone(349, 0.2, 'square', 0.08, null, 0.18); }
  };

  /* =========================================================
     Initial state
     ========================================================= */
  MC.createState = function createState() {
    const C = MC.CONST;
    return {
      started: false,
      running: false,
      dead: false,
      deathShown: false,
      manualPaused: false,
      ui: null,
      elapsed: 0,
      day: 1,
      phase: 'day',
      phaseTime: 0,
      darkness: 0,
      health: C.PLAYER_MAX_HP,
      maxHealth: C.PLAYER_MAX_HP,
      regenTimer: 0,
      lastHurtAt: -999,
      invuln: 0,
      shake: 0,
      player: {
        x: C.SPAWN_X,
        y: C.SPAWN_Y,
        r: C.PLAYER_RADIUS,
        facing: Math.PI / 2,
        moving: false,
        walk: 0,
        swing: 0,
        stepTimer: 0
      },
      inventory: new Array(C.INVENTORY_SIZE).fill(null),
      selectedSlot: null,
      equipped: -1,
      dropArmedSlot: null,
      // 工作台随小屋一起生成，武器仍须靠近它制作。
      hasWorkbench: true,
      craftAtBench: false,
      bench: {
        x: C.BENCH_X,
        y: C.BENCH_Y,
        r: 26,
        anim: 1
      },
      furnace: {
        built: false,
        x: C.FURNACE_X,
        y: C.FURNACE_Y,
        r: 24,
        input: 0,
        coalUses: 0,
        output: 0,
        progress: 0,
        active: false,
        anim: 0
      },
      mine: {
        x: C.MINE_X,
        y: C.MINE_Y,
        depth: 0,
        shake: 0,
        foundStone: false
      },
      house: {
        x: C.HOUSE_X,
        y: C.HOUSE_Y,
        bedX: C.HOUSE_X - 48,
        bedY: C.HOUSE_Y - 32,
        spawnX: C.HOUSE_RESPAWN_X,
        spawnY: C.HOUSE_RESPAWN_Y
      },
      // 村庄守卫初始 2 只，每分钟检查一次并补充到最多 5 只。
      golemTimer: C.GOLEM_RESPAWN,
      weddings: [],
      nextVillagerId: 5,
      golems: [
        {
          x: C.VILLAGE_X - 86,
          y: C.VILLAGE_Y + 62,
          facing: Math.PI * 0.15,
          walk: 0,
          attackCd: 0,
          attackAnim: 0,
          waypointX: C.VILLAGE_X - 138,
          waypointY: C.VILLAGE_Y + 58,
          wait: 0,
          hp: C.GOLEM_HP,
          maxHp: C.GOLEM_HP,
          flash: 0,
          dying: false,
          dyingT: 0,
          burnT: 0,
          burnAcc: 0
        },
        {
          x: C.VILLAGE_X + 92,
          y: C.VILLAGE_Y + 48,
          facing: Math.PI * 0.85,
          walk: 0,
          attackCd: 0,
          attackAnim: 0,
          waypointX: C.VILLAGE_X + 144,
          waypointY: C.VILLAGE_Y + 56,
          wait: 0,
          hp: C.GOLEM_HP,
          maxHp: C.GOLEM_HP,
          flash: 0,
          dying: false,
          dyingT: 0,
          burnT: 0,
          burnAcc: 0
        }
      ],
      villagers: [
        {
          x: C.VILLAGE_X - 42,
          y: C.VILLAGE_Y + 94,
          facing: -Math.PI / 2,
          walk: 0,
          wait: 0.4,
          targetX: C.VILLAGE_X - 110,
          targetY: C.VILLAGE_Y + 36,
          robe: '#7b8f57',
          id: 1,
          home: 3,
          farmer: true,
          farmIndex: 0,
          fed: false,
          courting: false,
          sleeping: false,
          leaving: false,
          baby: false,
          age: 0,
          hp: C.VILLAGER_HP,
          maxHp: C.VILLAGER_HP,
          flash: 0,
          fleePlayer: 0,
          dying: false,
          dyingT: 0,
          burnT: 0,
          burnAcc: 0
        },
        {
          x: C.VILLAGE_X + 58,
          y: C.VILLAGE_Y - 46,
          facing: Math.PI,
          walk: 0,
          wait: 1.3,
          targetX: C.VILLAGE_X + 118,
          targetY: C.VILLAGE_Y + 16,
          robe: '#9a6549',
          id: 2,
          home: 2,
          farmer: true,
          farmIndex: 1,
          fed: false,
          courting: false,
          sleeping: false,
          leaving: false,
          baby: false,
          age: 0,
          hp: C.VILLAGER_HP,
          maxHp: C.VILLAGER_HP,
          flash: 0,
          fleePlayer: 0,
          dying: false,
          dyingT: 0,
          burnT: 0,
          burnAcc: 0
        },
        {
          x: C.VILLAGE_X + 24,
          y: C.VILLAGE_Y + 118,
          facing: -Math.PI / 2,
          walk: 0,
          wait: 2.1,
          targetX: C.VILLAGE_X - 30,
          targetY: C.VILLAGE_Y + 42,
          robe: '#5d728f',
          id: 3,
          home: 4,
          farmer: false,
          fed: false,
          courting: false,
          sleeping: false,
          leaving: false,
          baby: false,
          age: 0,
          hp: C.VILLAGER_HP,
          maxHp: C.VILLAGER_HP,
          flash: 0,
          fleePlayer: 0,
          dying: false,
          dyingT: 0,
          burnT: 0,
          burnAcc: 0
        },
        {
          x: C.SHOP_X - 44,
          y: C.SHOP_Y + 26,
          facing: -Math.PI / 2,
          walk: 0,
          wait: 1,
          targetX: C.SHOP_X - 30,
          targetY: C.SHOP_Y + 22,
          robe: '#7a5b3a',
          shopkeeper: true,
          id: 4,
          home: 'shop',
          farmer: false,
          fed: false,
          courting: false,
          sleeping: false,
          leaving: false,
          baby: false,
          age: 0,
          hp: C.VILLAGER_HP,
          maxHp: C.VILLAGER_HP,
          flash: 0,
          fleePlayer: 0,
          dying: false,
          dyingT: 0,
          burnT: 0,
          burnAcc: 0
        }
      ],
      villageHintShown: false,
      villageAnger: 0,
      drops: [],
      deathDropCount: 0,
      houseHintShown: false,
      zombies: [],
      arrows: [],
      particles: [],
      floaters: [],
      actionCd: 0,
      actionMax: 0.4,
      actionHeld: false,
      warned30: false,
      warnedNight30: false,
      spawnTimer: 22,
      caveSpawnTimer: 2,
      zombiesSpawned: 0,
      kills: 0,
      crafts: 0,
      tipToolsShown: false,
      archerHintShown: false,
      creeperHintShown: false,
      endermanHintShown: false,
      endermanTimer: 20,
      corpseTimer: 0
    };
  };
})();
