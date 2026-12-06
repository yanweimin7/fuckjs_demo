(function () {
  'use strict';
  const MC = window.MC;
  const U = MC.U;
  const C = MC.CONST;
  let lastFullWarning = 0;
  let lastToolWarning = 0;
  let lastToolText = '';

  function warnTool(text, icon) {
    const now = performance.now();
    if (text === lastToolText && now - lastToolWarning < 1500) return;
    lastToolWarning = now;
    lastToolText = text;
    MC.showToast(text, 'warn', icon);
  }

  /** 村民受袭后，所有铁傀儡都会放下巡逻追杀玩家。 */
  function enrageGolems(seconds, killed, cause) {
    const s = MC.state;
    const p = s.player;
    const wasCalm = s.villageAnger <= 0.001;
    s.villageAnger = Math.max(s.villageAnger, seconds);
    if (wasCalm) {
      s.shake = Math.max(s.shake, 7);
      MC.sound.warning();
      for (const g of s.golems) {
        g.attackCd = Math.min(g.attackCd, 0.4);
        g.facing = U.angleTo(g.x, g.y, p.x, p.y);
        MC.addFloater('激怒！', g.x, g.y - 112, '#ff9a86', 13);
      }
    }
    if (wasCalm || killed) {
      MC.showToast(
        cause === 'golem'
          ? '你攻击了铁傀儡，它们开始反击！'
          : killed ? '村民倒下了，铁傀儡开始追杀你！' : '你攻击了村民，铁傀儡被激怒了！',
        'bad',
        'skull'
      );
    }
  }

  /** 点燃目标：火焰附加铁剑的 5 秒灼烧。 */
  function ignite(target, x, y) {
    target.burnT = C.FIRE_BURN_TIME;
    target.burnAcc = 0;
    MC.burst(x, y - 34, 10, ['#ffb347', '#ff7a2f', '#ffe0a3'], {
      speed: 95, life: 0.55, gravity: -60, shape: 'circle'
    });
  }

  /** 玩家是否站在铁匠身边，可以开始交易。 */
  MC.isNearShop = function isNearShop() {
    const s = MC.state;
    if (!s || !s.villagers) return false;
    const keeper = s.villagers.find(person => person.shopkeeper && !person.dying);
    if (!keeper) return false;
    return U.dist(s.player.x, s.player.y, keeper.x, keeper.y) <= C.SHOP_RANGE;
  };

  /** 点到线段的最短距离，用于高速箭矢的命中判定。 */
  function distToSegment(px, py, x0, y0, x1, y1) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len2 = dx * dx + dy * dy;
    let t = len2 > 0 ? ((px - x0) * dx + (py - y0) * dy) / len2 : 0;
    t = U.clamp(t, 0, 1);
    return Math.hypot(px - (x0 + dx * t), py - (y0 + dy * t));
  }

  MC.isGameActive = function isGameActive() {
    const s = MC.state;
    return !!(s && s.started && s.running && !s.dead && !s.manualPaused && !s.ui && !s.deathShown);
  };

  MC.getInteraction = function getInteraction() {
    const s = MC.state;
    const p = s.player;
    if (!s || !p) return null;
    let nearZombie = null;
    let zDist = Infinity;
    for (const z of s.zombies) {
      if (z.dying || z.fading) continue;
      const d = U.dist(p.x, p.y, z.x, z.y);
      if (d < C.ZOMBIE_RANGE && d < zDist) {
        zDist = d;
        nearZombie = z;
      }
    }

    let nearShop = null;
    if (MC.isNearShop()) {
      nearShop = s.villagers.find(person => person.shopkeeper && !person.dying) || null;
    }

    let nearFarm = null;
    let farmDist = Infinity;
    if (MC.world.village) {
      for (const farm of MC.world.village.farms) {
        const d = U.dist(p.x, p.y, farm.x, farm.y);
        if (d < C.FARM_RANGE && d < farmDist) {
          farmDist = d;
          nearFarm = farm;
        }
      }
    }

    let nearGolem = null;
    let golemDist = Infinity;
    for (const g of s.golems) {
      if (g.dying) continue;
      const d = U.dist(p.x, p.y, g.x, g.y);
      if (d < C.GOLEM_RANGE && d < golemDist) {
        golemDist = d;
        nearGolem = g;
      }
    }

    let nearVillager = null;
    let villagerDist = Infinity;
    for (const person of s.villagers) {
      if (person.dying || person.shopkeeper || person.baby) continue;
      const d = U.dist(p.x, p.y, person.x, person.y);
      if (d < C.VILLAGER_RANGE && d < villagerDist) {
        villagerDist = d;
        nearVillager = person;
      }
    }

    // 屋内床边优先于墙外的僵尸：小屋是安全区，被围住也能睡觉。
    if (s.house && MC.isInsideHouse(p.x, p.y, 0)) {
      const bedD = U.dist(p.x, p.y, s.house.bedX, s.house.bedY);
      const zombieInside = nearZombie && MC.isInsideHouse(nearZombie.x, nearZombie.y, 0);
      if (bedD < C.HOUSE_SLEEP_RANGE && !zombieInside) {
        // 熔炉与工作台离床很近时，以更近的那一个为准。
        const benchD = U.dist(p.x, p.y, s.bench.x, s.bench.y);
        const furnaceD = s.furnace.built ? U.dist(p.x, p.y, s.furnace.x, s.furnace.y) : Infinity;
        if (benchD >= bedD && furnaceD >= bedD) {
          return { kind: 'bed', target: { x: s.house.bedX, y: s.house.bedY }, distance: bedD };
        }
      }
    }
    if (nearZombie) return { kind: 'zombie', target: nearZombie, distance: zDist };
    if (nearGolem) return { kind: 'golem', target: nearGolem, distance: golemDist };
    if (nearShop) return { kind: 'shop', target: nearShop, distance: U.dist(p.x, p.y, nearShop.x, nearShop.y) };
    // 成熟的麦田优先收割；未成熟时不要把在田里干活的农民挡住，方便喂面包。
    if (nearFarm && ((nearFarm.growth || 0) >= C.FARM_GROW_DAYS || !nearVillager)) {
      return { kind: 'farm', target: nearFarm, distance: farmDist };
    }
    if (nearVillager) return { kind: 'villager', target: nearVillager, distance: villagerDist };
    if (nearFarm) return { kind: 'farm', target: nearFarm, distance: farmDist };

    // 树木、矿坑与工作台按最近距离竞争，避免站在矿坑边却只能砍树。
    let best = null;
    for (const t of MC.world.trees) {
      if (!t.alive || t.growth < 0.7) continue;
      const d = U.dist(p.x, p.y, t.x, t.y);
      if (d < C.TREE_RANGE && (!best || d < best.distance)) {
        best = { kind: 'tree', target: t, distance: d };
      }
    }
    if (s.mine) {
      const d = U.dist(p.x, p.y, s.mine.x, s.mine.y);
      if (d < C.MINE_RANGE && (!best || d < best.distance)) {
        best = { kind: 'mine', target: s.mine, distance: d };
      }
    }
    if (MC.isNearBench()) {
      const d = U.dist(p.x, p.y, s.bench.x, s.bench.y);
      if (d < C.BENCH_RANGE && (!best || d < best.distance)) {
        best = { kind: 'workbench', target: s.bench, distance: d };
      }
    }
    if (s.furnace && s.furnace.built) {
      const d = U.dist(p.x, p.y, s.furnace.x, s.furnace.y);
      if (d < C.FURNACE_RANGE && (!best || d < best.distance)) {
        best = { kind: 'furnace', target: s.furnace, distance: d };
      }
    }
    for (const ore of MC.world.ores) {
      if (!ore.alive) continue;
      const d = U.dist(p.x, p.y, ore.x, ore.y);
      if (d < C.ORE_RANGE && (!best || d < best.distance)) {
        best = { kind: 'ore', target: ore, distance: d };
      }
    }
    return best;
  };

  /**
   * 把面包分给一位成年村民。两位吃过面包的村民会自动走到一起，
   * 3 秒后出现爱心并出生幼年村民。
   */
  MC.feedVillager = function feedVillager(person) {
    const s = MC.state;
    if (!s || s.dead || !person || person.dying) return false;
    if (person.baby) {
      MC.showToast('幼年村民还吃不了面包', '', 'heart');
      return false;
    }
    if (person.sleeping || s.phase === 'night') {
      MC.showToast('村民已经回屋睡觉了，白天再来', 'warn', 'moon');
      return false;
    }
    if (person.courting) {
      MC.showToast('这位村民正忙着组建家庭', '', 'heart');
      return false;
    }
    if (person.fed) {
      // 站得近时自动换一位还没吃过面包的村民，免得玩家来回找角度。
      const other = s.villagers.find(v => v !== person && !v.dying && !v.baby
        && !v.shopkeeper && !v.sleeping && !v.courting && !v.fed
        && U.dist(v.x, v.y, person.x, person.y) < C.VILLAGER_RANGE + 30);
      if (other) {
        person = other;
      } else {
        MC.showToast('这位村民已经吃过面包了，去喂另一位', 'warn', 'bread');
        return false;
      }
    }
    if (MC.countItem('bread') < 1) {
      MC.showToast('背包里没有面包', 'warn', 'bread');
      return false;
    }
    const living = s.villagers.filter(v => !v.dying).length;
    if (living >= C.VILLAGER_MAX) {
      MC.showToast(`村庄的 ${C.VILLAGER_MAX} 间房屋已经住满`, 'warn', 'house');
      return false;
    }

    const partner = s.villagers.find(v => v !== person && !v.dying && !v.baby
      && !v.shopkeeper && v.fed && !v.courting);
    MC.removeByType('bread', 1);
    MC.addFloater('♥', person.x, person.y - 58, '#ff9ab8', 13);
    for (let i = 0; i < 5; i++) {
      MC.addParticle({
        x: person.x + U.rand(-12, 12),
        y: person.y - 34 + U.rand(-8, 4),
        vx: U.rand(-18, 18),
        vy: U.rand(-46, -24),
        gravity: -14,
        drag: 0.99,
        life: U.rand(0.7, 1.0),
        maxLife: 1.0,
        size: U.rand(4, 6),
        color: i % 2 ? '#ff9ab8' : '#ff6f91',
        shape: 'heart'
      });
    }

    if (partner) {
      partner.fed = false;
      person.fed = false;
      partner.courting = true;
      person.courting = true;
      partner.partner = person;
      person.partner = partner;
      s.weddings.push({ a: partner, b: person, t: C.WEDDING_TIME, heartT: 0 });
      MC.addFloater('♥', partner.x, partner.y - 58, '#ff9ab8', 13);
      MC.showToast('两位村民走到了一起，3 秒后会迎来小宝宝', 'good', 'heart');
      MC.sound.craft();
    } else {
      person.fed = true;
      MC.showToast('村民收下了面包 · 再喂另一位村民就能组成家庭', 'good', 'bread');
      MC.sound.pickup();
    }
    MC.refreshInventoryUI();
    if (MC.updateCraftDot) MC.updateCraftDot();
    if (MC.updateEquipUI) MC.updateEquipUI();
    return true;
  };

  MC.attemptAction = function attemptAction() {
    const s = MC.state;
    if (!MC.isGameActive() || s.actionCd > 0) return;
    const target = MC.getInteraction();
    const equipped = MC.getEquipped();
    const def = equipped ? equipped.def : null;
    const p = s.player;

    if (target && target.kind === 'workbench') {
      if (MC.openCraft) MC.openCraft(true);
      return;
    }

    if (target && target.kind === 'furnace') {
      if (MC.openFurnace) MC.openFurnace();
      return;
    }

    if (target && target.kind === 'bed') {
      MC.sleepUntilDawn();
      s.actionCd = 0.5;
      s.actionMax = 0.5;
      return;
    }

    if (target && target.kind === 'farm') {
      const farm = target.target;
      s.actionCd = 0.5;
      s.actionMax = 0.5;
      if ((farm.growth || 0) < C.FARM_GROW_DAYS) {
        MC.showToast(`小麦还在生长（第 ${farm.growth || 0}/${C.FARM_GROW_DAYS} 天）`, '', 'wheat');
        return;
      }
      if (MC.freeSlots() < C.FARM_HARVEST_WHEAT) {
        MC.showToast(`背包至少需要 ${C.FARM_HARVEST_WHEAT} 个空格`, 'warn', 'bag');
        return;
      }
      for (let i = 0; i < C.FARM_HARVEST_WHEAT; i++) MC.addItem('wheat');
      farm.growth = 0;
      farm.plantedDay = s.day;
      MC.sound.pickup();
      MC.burst(farm.x, farm.y - 16, 16, ['#e4c268', '#f0d98a', '#b99a4e', '#8fae5c'], {
        speed: 70, life: 0.75, gravity: 80
      });
      MC.addFloater(`小麦 ×${C.FARM_HARVEST_WHEAT}`, farm.x, farm.y - 40, '#ffe08a', 13);
      MC.showToast(`收获小麦 ×${C.FARM_HARVEST_WHEAT} · 2 个小麦可以烤 1 个面包`, 'good', 'wheat');
      MC.refreshInventoryUI();
      if (MC.updateCraftDot) MC.updateCraftDot();
      return;
    }

    if (target && target.kind === 'zombie') {
      const z = target.target;
      const cd = def ? def.speed : 0.44;
      s.actionCd = cd;
      s.actionMax = cd;
      p.swing = 1;
      p.facing = U.angleTo(p.x, p.y, z.x, z.y);
      const damage = def ? def.attack : 2;
      z.hp -= damage;
      z.flash = 0.14;
      z.attackAnim = 0;
      const a = U.angleTo(p.x, p.y, z.x, z.y);
      z.kx += Math.cos(a) * 230;
      z.ky += Math.sin(a) * 230;
      MC.sound.hit();
      s.shake = Math.max(s.shake, 4);
      if (def && def.fire) ignite(z, z.x, z.y);
      const hx = z.x;
      const hy = z.y - 45;
      MC.addFloater(`-${damage}`, hx, hy, '#ffb06a', 14);
      MC.burst(z.x, z.y - 26, 9, z.enderman
        ? ['#a97dff', '#7b52bd', '#d8c6ff']
        : ['#8bc45f', '#5b8c44', '#c9d6a5'], { speed: 100, life: 0.55, gravity: 120 });
      if (z.hp <= 0 && !z.dying) {
        z.hp = 0;
        z.dying = true;
        z.dyingT = 0;
        s.kills++;
        s.shake = Math.max(s.shake, 5);
        if (z.enderman) {
          MC.sound.endermanDie();
          MC.burst(z.x, z.y - 38, 26, ['#a97dff', '#7048b2', '#d8c6ff', '#2b203c'], { speed: 150, life: 1.0 });
          MC.addFloater('末影人消散！', z.x, z.y - 84, '#d8c6ff', 12);
        } else {
          MC.sound.zombieDie();
          MC.burst(z.x, z.y - 30, 22, ['#83b45b', '#5a8143', '#a7c47c', '#3f5e36'], { speed: 140, life: 0.9 });
          MC.addFloater('击倒！', z.x, z.y - 60, '#ffe08a', 12);
        }
        if (MC.updateHUD) MC.updateHUD(0);
      } else if (z.enderman && z.tpCd <= 0) {
        // 受击后瞬移拉开距离，但中间有较长冷却，抓住空档可以连续输出。
        MC.teleportEnderman(z, true);
      }
      return;
    }

    if (target && target.kind === 'shop') {
      if (MC.openTrade) MC.openTrade();
      s.actionCd = 0.3;
      s.actionMax = 0.3;
      return;
    }

    if (target && target.kind === 'golem') {
      const golem = target.target;
      const cd = def ? def.speed : 0.44;
      s.actionCd = cd;
      s.actionMax = cd;
      p.swing = 1;
      p.facing = U.angleTo(p.x, p.y, golem.x, golem.y);
      const damage = def ? def.attack : 2;
      golem.hp = Math.max(0, golem.hp - damage);
      golem.flash = 0.16;
      MC.sound.golemHit();
      s.shake = Math.max(s.shake, 5);
      MC.addFloater(`-${damage}`, golem.x, golem.y - 112, '#ffb06a', 14);
      MC.burst(golem.x, golem.y - 46, 11, ['#d8d9ca', '#9da39a', '#f0e1b0', '#767e77'], {
        speed: 110, life: 0.55, gravity: 120
      });
      if (def && def.fire) ignite(golem, golem.x, golem.y);
      enrageGolems(C.GOLEM_ANGER_TIME, false, 'golem');
      if (golem.hp <= 0 && !golem.dying) {
        golem.dying = true;
        golem.dyingT = 0;
        s.kills++;
        s.shake = Math.max(s.shake, 9);
        MC.burst(golem.x, golem.y - 40, 26, ['#d8d9ca', '#9da39a', '#f0e1b0', '#767e77'], {
          speed: 150, life: 0.95, gravity: 90
        });
        MC.addFloater('铁傀儡倒下了！', golem.x, golem.y - 104, '#ffe08a', 13);
        if (MC.updateHUD) MC.updateHUD(0);
      }
      return;
    }

    if (target && target.kind === 'villager') {
      const person = target.target;
      // 已经吃过面包的农民不再重复喂食，此时把动作让给面包交易。
      const wantsFeed = MC.countItem('bread') > 0 && (!person.farmer || !person.fed);
      if (wantsFeed) {
        s.actionCd = 0.5;
        s.actionMax = 0.5;
        p.facing = U.angleTo(p.x, p.y, person.x, person.y);
        MC.feedVillager(person);
        return;
      }
      if (person.farmer) {
        s.actionCd = 0.5;
        s.actionMax = 0.5;
        p.facing = U.angleTo(p.x, p.y, person.x, person.y);
        if (MC.tradeFarmerBread) MC.tradeFarmerBread(person);
        return;
      }
      const cd = def ? def.speed : 0.44;
      s.actionCd = cd;
      s.actionMax = cd;
      p.swing = 1;
      p.facing = U.angleTo(p.x, p.y, person.x, person.y);
      const damage = def ? def.attack : 2;
      person.hp = Math.max(0, person.hp - damage);
      person.flash = 0.16;
      person.fleePlayer = C.VILLAGER_FLEE_TIME;
      const a = U.angleTo(p.x, p.y, person.x, person.y);
      person.x += Math.cos(a) * 20;
      person.y += Math.sin(a) * 20;
      MC.resolveCollisions(person, 11);
      MC.sound.hit();
      s.shake = Math.max(s.shake, 4);
      MC.addFloater(`-${damage}`, person.x, person.y - 58, '#ffb06a', 14);
      MC.burst(person.x, person.y - 28, 9, ['#d9c39a', '#b07c55', '#f1e2c3'], {
        speed: 95, life: 0.5, gravity: 130
      });
      if (def && def.fire) ignite(person, person.x, person.y);
      const killed = person.hp <= 0;
      enrageGolems(killed ? C.GOLEM_ANGER_KILL_TIME : C.GOLEM_ANGER_TIME, killed);
      if (killed && !person.dying) {
        person.dying = true;
        person.dyingT = 0;
        MC.burst(person.x, person.y - 26, 20, ['#d9c39a', '#b07c55', '#7b8f57', '#f1e2c3'], {
          speed: 130, life: 0.85, gravity: 90
        });
        MC.addFloater('村民倒下了！', person.x, person.y - 82, '#ff9a86', 13);
      }
      return;
    }

    if (target && target.kind === 'tree') {
      const tree = target.target;
      if (MC.getChopTime(def) == null) {
        p.swing = 1;
        p.facing = U.angleTo(p.x, p.y, tree.x, tree.y);
        MC.sound.swing();
        warnTool('剑不能砍树，换用斧头、镐或空手', 'sword');
        s.actionCd = 0.45;
        s.actionMax = 0.45;
        return;
      }
      if (MC.freeSlots() <= 0) {
        const now = performance.now();
        if (now - lastFullWarning > 1600) {
          lastFullWarning = now;
          MC.showToast('背包已满，无法装入木头', 'warn', 'bag');
        }
        s.actionCd = 0.3;
        s.actionMax = 0.3;
        return;
      }
      const cd = MC.getChopCooldown(def);
      s.actionCd = cd;
      s.actionMax = cd;
      p.swing = 1;
      p.facing = U.angleTo(p.x, p.y, tree.x, tree.y);
      MC.addItem('log');
      tree.hp -= 1;
      tree.shake = 0.3;
      MC.addFloater('+1 木头', tree.x, tree.y - 92, '#ffe1a0', 12);
      MC.burst(tree.x, tree.y - 62, 12, ['#4f8f3c', '#76b84f', '#2f6b32', '#a87048'], { speed: 100, life: 0.7 });
      if (tree.hp <= 0) {
        tree.alive = false;
        tree.hp = 0;
        tree.growth = 0;
        tree.respawnAt = s.elapsed + C.TREE_RESPAWN;
        MC.sound.treeFall();
        MC.burst(tree.x, tree.y - 55, 26, ['#4f8f3c', '#76b84f', '#2f6b32', '#a87048'], { speed: 160, life: 1.0 });
        s.shake = Math.max(s.shake, 2.5);
      } else {
        MC.sound.chop();
      }
      MC.refreshInventoryUI();
      if (s.ui === 'inventory') MC.renderInventory();
      return;
    }

    if (target && target.kind === 'mine') {
      const mine = target.target;
      if (!def || def.kind !== 'pickaxe' || def.canMine === false) {
        p.swing = 1;
        p.facing = U.angleTo(p.x, p.y, mine.x, mine.y);
        MC.sound.swing();
        warnTool(
          def ? `${def.name}不能挖掘，需要装备镐子` : '空手无法挖掘，需要装备镐子',
          def ? def.icon : 'fist'
        );
        s.actionCd = 0.45;
        s.actionMax = 0.45;
        return;
      }
      const willReachStone = mine.depth + 1 >= C.MINE_STONE_DEPTH;
      if (willReachStone && MC.freeSlots() <= 0) {
        const now = performance.now();
        if (now - lastFullWarning > 1600) {
          lastFullWarning = now;
          MC.showToast('背包已满，无法装入石头', 'warn', 'bag');
        }
        s.actionCd = 0.3;
        s.actionMax = 0.3;
        return;
      }
      const cd = def.mineTime || 3;
      s.actionCd = cd;
      s.actionMax = cd;
      p.swing = 1;
      p.facing = U.angleTo(p.x, p.y, mine.x, mine.y);
      mine.depth++;
      mine.shake = 0.35;
      if (mine.depth >= C.MINE_STONE_DEPTH) {
        MC.addItem('stone');
        if (!mine.foundStone) {
          mine.foundStone = true;
          MC.sound.stoneFound();
          MC.showToast('挖到石头层！之后每次挖掘获得 1 块石头', 'good', 'stone');
          MC.addFloater('石头层！', mine.x, mine.y - 84, '#e8edf3', 14);
        } else {
          MC.sound.mine();
          MC.addFloater('+1 石头', mine.x, mine.y - 72, '#dfe4ea', 12);
        }
        MC.burst(mine.x, mine.y - 18, 14, ['#aeb6bd', '#7c848b', '#d7dde2', '#8b7352'], { speed: 105, life: 0.65 });
        MC.refreshInventoryUI();
        if (s.ui === 'inventory') MC.renderInventory();
      } else {
        MC.sound.mine();
        MC.addFloater(`深度 ${mine.depth}/${C.MINE_STONE_DEPTH}`, mine.x, mine.y - 72, '#d9c39a', 11);
        MC.burst(mine.x, mine.y - 16, 10, ['#8b6b44', '#6c5032', '#a9895f', '#5a4834'], { speed: 80, life: 0.55 });
      }
      return;
    }

    if (target && target.kind === 'ore') {
      const ore = target.target;
      if (!def || def.kind !== 'pickaxe' || def.canMine === false) {
        p.swing = 1;
        p.facing = U.angleTo(p.x, p.y, ore.x, ore.y);
        MC.sound.swing();
        warnTool(
          def ? `${def.name}不能开采矿石，需要装备镐子` : '空手无法开采矿石，需要装备镐子',
          def ? def.icon : 'fist'
        );
        s.actionCd = 0.45;
        s.actionMax = 0.45;
        return;
      }
      if (MC.freeSlots() <= 0) {
        const now = performance.now();
        if (now - lastFullWarning > 1600) {
          lastFullWarning = now;
          MC.showToast('背包已满，无法装入矿石', 'warn', 'bag');
        }
        s.actionCd = 0.3;
        s.actionMax = 0.3;
        return;
      }
      const cd = def.mineTime || 2.4;
      s.actionCd = cd;
      s.actionMax = cd;
      p.swing = 1;
      p.facing = U.angleTo(p.x, p.y, ore.x, ore.y);
      const itemType = ore.type === 'coal' ? 'coal' : ore.type === 'diamond' ? 'diamond' : 'raw_iron';
      MC.addItem(itemType);
      ore.hp -= 1;
      ore.shake = 0.32;
      MC.sound.mine();
      MC.addFloater(`+1 ${MC.ITEMS[itemType].name}`, ore.x, ore.y - 50, ore.type === 'coal' ? '#cfd6dd' : ore.type === 'diamond' ? '#8ff0ff' : '#e6b789', 12);
      MC.burst(ore.x, ore.y - 12, 12, ore.type === 'coal'
        ? ['#3a3d43', '#5a5f67', '#24262b', '#7c838c']
        : ore.type === 'diamond'
          ? ['#7fe6f5', '#bff7ff', '#3fa9bd', '#d8fbff']
          : ['#8b7a6a', '#b08a63', '#6f6257', '#d8ab72'], { speed: 100, life: 0.65 });
      if (ore.hp <= 0) {
        ore.alive = false;
        ore.hp = 0;
        ore.respawnAt = s.elapsed + 90;
        MC.burst(ore.x, ore.y - 10, 22, ore.type === 'coal'
          ? ['#3a3d43', '#5a5f67', '#24262b']
          : ore.type === 'diamond'
            ? ['#7fe6f5', '#bff7ff', '#3fa9bd', '#d8fbff']
            : ['#8b7a6a', '#b08a63', '#6f6257'], { speed: 150, life: 0.9 });
      }
      MC.refreshInventoryUI();
      if (s.ui === 'inventory') MC.renderInventory();
      return;
    }

    // Swing at nothing.
    const cd = def ? def.speed : 0.36;
    s.actionCd = cd;
    s.actionMax = cd;
    p.swing = 1;
    MC.sound.swing();
  };

  /* =========================================================
     Player movement + damage
     ========================================================= */
  MC.updatePlayer = function updatePlayer(dt) {
    const s = MC.state;
    const p = s.player;
    const input = MC.input || { jx: 0, jy: 0, keys: new Set() };
    let ix = input.jx || 0;
    let iy = input.jy || 0;
    if (input.keys) {
      if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) ix -= 1;
      if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) ix += 1;
      if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) iy -= 1;
      if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) iy += 1;
    }
    const len = Math.hypot(ix, iy);
    const moving = len > 0.08;
    p.moving = moving;
    if (moving) {
      const nx = ix / Math.max(1, len);
      const ny = iy / Math.max(1, len);
      const mag = Math.min(1, len);
      const speed = C.PLAYER_SPEED * Math.min(1, mag);
      p.x += nx * speed * dt;
      p.y += ny * speed * dt;
      p.walk += dt * 9.5 * Math.min(1, mag);
      if (p.swing <= 0.05) p.facing = Math.atan2(ny, nx);
      MC.resolveCollisions(p, p.r);
      p.stepTimer -= dt;
      if (p.stepTimer <= 0) {
        p.stepTimer = 0.24;
        MC.addParticle({
          x: p.x + U.rand(-7, 7),
          y: p.y - 1,
          vx: U.rand(-12, 12),
          vy: U.rand(-18, -5),
          gravity: 20,
          life: 0.34,
          maxLife: 0.34,
          size: U.rand(2, 4),
          color: 'rgba(110,88,55,0.35)',
          shape: 'circle'
        });
      }
    }
    if (s.invuln > 0) s.invuln -= dt;
    if (p.swing > 0) p.swing = Math.max(0, p.swing - dt * 5.4);
    if (s.actionCd > 0) s.actionCd = Math.max(0, s.actionCd - dt);

    // Gentle daylight recovery.
    if (s.phase === 'day' && s.health < s.maxHealth && s.elapsed - s.lastHurtAt > 7) {
      s.regenTimer += dt;
      if (s.regenTimer >= 5.5) {
        s.regenTimer = 0;
        s.health = Math.min(s.maxHealth, s.health + 1);
        if (MC.updateHealthUI) MC.updateHealthUI();
        MC.addFloater('+1', p.x, p.y - 58, '#a8e47d', 11);
        MC.sound.pickup();
      }
    } else {
      s.regenTimer = 0;
    }

    if (s.actionHeld && s.actionCd <= 0) MC.attemptAction();
  };

  MC.damagePlayer = function damagePlayer(amount, source, knockback) {
    const s = MC.state;
    if (!s || s.dead || s.invuln > 0) return;
    s.health = Math.max(0, s.health - amount);
    s.invuln = 0.78;
    s.lastHurtAt = s.elapsed;
    s.regenTimer = 0;
    s.shake = Math.max(s.shake, 10);
    s.player.swing = 0;
    MC.sound.hurt();
    if (MC.flashDamage) MC.flashDamage();
    if (source) {
      const force = knockback == null ? 15 : knockback;
      const a = U.angleTo(source.x, source.y, s.player.x, s.player.y);
      s.player.x += Math.cos(a) * force;
      s.player.y += Math.sin(a) * force;
      MC.resolveCollisions(s.player, s.player.r);
    }
    MC.addFloater(`-${amount}`, s.player.x, s.player.y - 62, '#ff8d85', 14);
    MC.burst(s.player.x, s.player.y - 30, 9, ['#e85b54', '#a93530', '#f5a09b'], { speed: 100, life: 0.55 });
    if (MC.updateHealthUI) MC.updateHealthUI();
    if (s.health <= 0) MC.killPlayer();
  };

  MC.killPlayer = function killPlayer() {
    const s = MC.state;
    if (s.dead) return;
    s.dead = true;
    s.actionHeld = false;
    s.arrows = [];
    s.health = 0;
    s.equipped = -1;
    s.deathDropCount = 0;
    MC.dropItemsOnDeath();
    MC.sound.death();
    s.shake = 18;
    if (MC.releaseInputs) MC.releaseInputs();
    if (MC.updateHealthUI) MC.updateHealthUI();
    setTimeout(() => {
      if (MC.state && MC.state.dead) {
        if (MC.showDeathScreen) MC.showDeathScreen();
      }
    }, 950);
  };

  /* =========================================================
     Zombies
     ========================================================= */
  MC.zombieCap = function zombieCap() {
    return 3 + Math.min(MC.state.day, 4);
  };

  MC.spawnZombie = function spawnZombie(opts = {}) {
    const s = MC.state;
    const cave = opts.cave || null;
    // 普通地面敌人在夜晚生成；末影人昼夜都能出现，矿洞僵尸不受昼夜影响。
    if (!cave && s.dead) return null;
    if (!cave && !opts.enderman && s.phase !== 'night') return null;
    const activeEndermen = s.zombies.filter(z => z.enderman && !z.dying && !z.fading).length;
    if (opts.enderman && (cave || s.day < C.ENDERMAN_MIN_DAY
      || activeEndermen >= C.ENDERMAN_CAP)) return null;
    if (!opts.force && !opts.enderman) {
      const active = s.zombies.filter(z => !z.dying && !z.fading && !z.cave).length;
      if (active >= MC.zombieCap()) return null;
    }
    const p = s.player;
    let x = 0;
    let y = 0;
    let found = false;
    if (cave) {
      for (let i = 0; i < 20; i++) {
        const a = U.rand(0, Math.PI * 2);
        const d = U.rand(36, cave.r * 0.82);
        x = cave.x + Math.cos(a) * d;
        y = cave.y + Math.sin(a) * d;
        if (!MC.isBlocked(x, y, 18) && U.dist(x, y, p.x, p.y) > 110) {
          found = true;
          break;
        }
      }
    } else {
      for (let i = 0; i < 16; i++) {
        const a = U.rand(0, Math.PI * 2);
        const d = U.rand(450, 650);
        x = U.clamp(p.x + Math.cos(a) * d, 80, MC.world.w - 80);
        y = U.clamp(p.y + Math.sin(a) * d, 100, MC.world.h - 80);
        if (!MC.isBlocked(x, y, 18) && U.dist(x, y, p.x, p.y) > 330) {
          found = true;
          break;
        }
      }
      if (!found) {
        const a = U.rand(0, Math.PI * 2);
        x = U.clamp(p.x + Math.cos(a) * 390, 80, MC.world.w - 80);
        y = U.clamp(p.y + Math.sin(a) * 390, 100, MC.world.h - 80);
      }
    }
    // 末影人从第 2 天起昼夜出现，可同时存在多只，天亮也不会消散。
    const enderman = !cave && s.day >= C.ENDERMAN_MIN_DAY
      && activeEndermen < C.ENDERMAN_CAP
      && (!!opts.enderman || Math.random() < C.ENDERMAN_CHANCE);
    // 苦力怕只在夜晚的地面出现，且同屏数量随天数缓慢增加。
    const creeperCap = Math.min(2, 1 + Math.floor((s.day - 1) / 2));
    const activeCreepers = s.zombies.filter(z => z.creeper && !z.dying && !z.fading).length;
    const creeper = !cave && !enderman && activeCreepers < creeperCap && Math.random() < C.CREEPER_CHANCE;
    // 每晚的弓箭手比例会随天数略微上升，但始终保留近战僵尸。
    const archerChance = Math.min(0.6, C.ARCHER_CHANCE + (s.day - 1) * 0.035);
    const archer = !enderman && !creeper && Math.random() < (cave ? archerChance * 0.5 : archerChance);
    const maxHp = enderman ? C.ENDERMAN_HP : creeper ? 12 : 20;
    const z = {
      x, y,
      hp: maxHp,
      maxHp,
      speed: Math.min(118, U.rand(74, 92) + s.day * 2.5)
        * (enderman ? 1.18 : creeper ? 1.04 : archer ? 0.88 : 1),
      facing: U.angleTo(x, y, p.x, p.y),
      walk: U.rand(0, 10),
      attackCd: U.rand(0.7, 1.4),
      attackAnim: 0,
      flash: 0,
      kx: 0,
      ky: 0,
      enderman,
      tpCd: U.rand(3.2, 4.8),
      blinkCd: U.rand(3.6, 5.2),
      creeper,
      fuse: 0,
      archer,
      aimT: 0,
      shootCd: U.rand(1.4, 2.6),
      strafePhase: U.rand(0, Math.PI * 2),
      dying: false,
      dyingT: 0,
      fading: false,
      fadeT: 0,
      spawnT: 0,
      cave: cave || null,
      homeX: x,
      homeY: y,
      wanderX: x,
      wanderY: y,
      wanderWait: U.rand(1, 3)
    };
    s.zombies.push(z);
    s.zombiesSpawned++;
    MC.sound.spawn();
    MC.burst(x, y - 30, 18, enderman
      ? ['#9b72e6', '#6b45ac', '#d4bdff', '#241b33']
      : creeper
        ? ['#6ea85a', '#3f6b39', '#a4c98a', '#29332d']
        : ['#423b4b', '#6f6866', '#8fa36c', '#29332d'], {
      speed: 90, life: 0.9, gravity: -40, shape: 'circle'
    });
    if (enderman && !s.endermanHintShown) {
      s.endermanHintShown = true;
      setTimeout(() => {
        if (MC.state && !MC.state.dead) {
          MC.showToast('紫色眼睛出现了：末影人受击会瞬移，趁它冷却时连续攻击', 'bad', 'skull');
        }
      }, 900);
    }
    if (creeper && !s.creeperHintShown) {
      s.creeperHintShown = true;
      setTimeout(() => {
        if (MC.state && MC.state.phase === 'night' && !MC.state.dead) {
          MC.showToast('苦力怕靠近会嘶嘶作响，立刻拉开距离！', 'bad', 'skull');
        }
      }, 900);
    }
    if (archer && !s.archerHintShown) {
      s.archerHintShown = true;
      setTimeout(() => {
        if (MC.state && MC.state.phase === 'night' && !MC.state.dead) {
          MC.showToast('小心弓箭手：箭矢造成 6 点伤害，侧向移动可以躲开', 'bad', 'skull');
        }
      }, 900);
    }
    return z;
  };

  /** 末影人独立刷新：白天与夜晚都会尝试出现，不参与普通僵尸的夜间刷新。 */
  MC.updateEndermanSpawn = function updateEndermanSpawn(dt) {
    const s = MC.state;
    if (s.dead || s.day < C.ENDERMAN_MIN_DAY) return;
    const activeEndermen = s.zombies.filter(z => z.enderman && !z.dying && !z.fading).length;
    if (activeEndermen >= C.ENDERMAN_CAP) {
      s.endermanTimer = Math.max(s.endermanTimer, 8);
      return;
    }
    s.endermanTimer -= dt;
    if (s.endermanTimer > 0) return;
    s.endermanTimer = MC.spawnZombie({ enderman: true })
      ? U.rand(C.ENDERMAN_SPAWN_MIN, C.ENDERMAN_SPAWN_MAX)
      : 6;
  };

  /** 让村庄 NPC 朝目标点走一小步，返回移动前的距离。 */
  function moveVillageNpc(npc, tx, ty, speed, dt) {
    const dx = tx - npc.x;
    const dy = ty - npc.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.5) {
      const step = Math.min(d, speed * dt);
      npc.x += (dx / d) * step;
      npc.y += (dy / d) * step;
      npc.facing = Math.atan2(dy, dx);
      npc.walk += dt * (2.6 + speed * 0.028);
    }
    return d;
  }

  function pickVillageWaypoint(npc, minR, maxR, margin) {
    const v = MC.world.village;
    for (let i = 0; i < 24; i++) {
      const a = U.rand(0, Math.PI * 2);
      const d = U.rand(minR, maxR);
      const x = v.x + Math.cos(a) * d;
      const y = v.y + Math.sin(a) * d * 0.82;
      if (MC.isBlocked(x, y, margin) || MC.isInsideVillageHut(x, y, margin + 8)) continue;
      if (U.dist(x, y, v.well.x, v.well.y) < v.well.r + margin + 16) continue;
      npc.targetX = x;
      npc.targetY = y;
      npc.wait = U.rand(1.6, 4.4);
      return;
    }
    npc.targetX = v.x;
    npc.targetY = v.y + v.r * 0.52;
    npc.wait = U.rand(1.2, 2.8);
  }

  /** 铁傀儡的重拳：击退并重创村边的敌人。 */
  function golemSmash(g, z) {
    const s = MC.state;
    g.attackCd = C.GOLEM_ATTACK_CD;
    g.attackAnim = 0.38;
    g.facing = U.angleTo(g.x, g.y, z.x, z.y);
    z.hp -= C.GOLEM_DAMAGE;
    z.flash = 0.16;
    z.attackAnim = 0;
    const a = U.angleTo(g.x, g.y, z.x, z.y);
    z.kx += Math.cos(a) * 255;
    z.ky += Math.sin(a) * 255;
    MC.sound.golemHit();
    if (U.dist(s.player.x, s.player.y, g.x, g.y) < 260) s.shake = Math.max(s.shake, 5);
    MC.burst(z.x, z.y - 30, 13, ['#d8d9ca', '#9da39a', '#f0e1b0', '#767e77'], {
      speed: 120, life: 0.62, gravity: 120
    });
    MC.addFloater(`-${C.GOLEM_DAMAGE}`, z.x, z.y - 56, '#d9e3d3', 12);
    if (z.hp > 0 || z.dying) return;
    z.hp = 0;
    z.dying = true;
    z.dyingT = 0;
    if (z.enderman) {
      MC.sound.endermanDie();
      MC.burst(z.x, z.y - 38, 22, ['#a97dff', '#7048b2', '#d8c6ff', '#2b203c'], { speed: 140, life: 0.9 });
    } else {
      MC.sound.zombieDie();
      MC.burst(z.x, z.y - 28, 20, ['#83b45b', '#5a8143', '#a7c47c', '#3f5e36'], { speed: 135, life: 0.85 });
    }
    MC.addFloater('铁傀儡击退敌人！', z.x, z.y - 82, '#dfe8d6', 12);
  }

  /** 被激怒的铁傀儡把重拳砸向玩家。 */
  function golemSmashPlayer(g) {
    const s = MC.state;
    const p = s.player;
    g.attackCd = C.GOLEM_ATTACK_CD;
    g.attackAnim = 0.38;
    g.facing = U.angleTo(g.x, g.y, p.x, p.y);
    MC.sound.golemHit();
    s.shake = Math.max(s.shake, 13);
    MC.burst(p.x, p.y - 30, 12, ['#d8d9ca', '#9da39a', '#f0e1b0', '#767e77'], {
      speed: 130, life: 0.6, gravity: 150
    });
    MC.damagePlayer(C.GOLEM_PLAYER_DAMAGE, g, 72);
  }

  /** 敌人攻击铁傀儡：与攻击玩家相同的伤害，只对守卫生效。 */
  function damageGolemFromMob(g, amount) {
    const s = MC.state;
    if (!g || g.dying) return;
    g.hp = Math.max(0, g.hp - amount);
    g.flash = 0.16;
    MC.sound.golemHit();
    MC.addFloater(`-${amount}`, g.x, g.y - 112, '#ffb06a', 14);
    MC.burst(g.x, g.y - 46, 11, ['#d8d9ca', '#9da39a', '#f0e1b0', '#767e77'], {
      speed: 110, life: 0.55, gravity: 120
    });
    if (g.hp > 0) return;
    g.dying = true;
    g.dyingT = 0;
    s.shake = Math.max(s.shake, 7);
    MC.burst(g.x, g.y - 40, 26, ['#d8d9ca', '#9da39a', '#f0e1b0', '#767e77'], {
      speed: 150, life: 0.95, gravity: 90
    });
    MC.addFloater('铁傀儡倒下了！', g.x, g.y - 104, '#ffe08a', 13);
  }

  /** 找到最近的、仍在仇恨范围内的铁傀儡。 */
  function nearestGolem(z, range) {
    const s = MC.state;
    let best = null;
    let bestD = range;
    for (const g of s.golems) {
      if (g.dying) continue;
      const d = U.dist(z.x, z.y, g.x, g.y);
      if (d < bestD) {
        best = g;
        bestD = d;
      }
    }
    return best ? { golem: best, distance: bestD } : null;
  }

  /** 没有发现目标时，在出生点附近慢慢游荡。 */
  function wanderZombie(z, dt) {
    if (z.homeX == null) {
      z.homeX = z.x;
      z.homeY = z.y;
      z.wanderX = z.x;
      z.wanderY = z.y;
      z.wanderWait = U.rand(0.6, 2.2);
    }
    z.wanderWait = (z.wanderWait == null ? U.rand(0.6, 2.2) : z.wanderWait) - dt;
    if (z.wanderWait <= 0 || U.dist(z.x, z.y, z.wanderX, z.wanderY) < 7) {
      z.wanderWait = U.rand(2, 5);
      z.wanderX = z.homeX;
      z.wanderY = z.homeY;
      for (let i = 0; i < 8; i++) {
        const a = U.rand(0, Math.PI * 2);
        const r = U.rand(18, 74);
        const tx = U.clamp(z.homeX + Math.cos(a) * r, 40, MC.world.w - 40);
        const ty = U.clamp(z.homeY + Math.sin(a) * r * 0.8, 60, MC.world.h - 40);
        if (MC.isBlocked(tx, ty, 14)) continue;
        z.wanderX = tx;
        z.wanderY = ty;
        break;
      }
    }
    const dx = z.wanderX - z.x;
    const dy = z.wanderY - z.y;
    const d = Math.hypot(dx, dy);
    if (d > 4) {
      const speed = z.speed * 0.26;
      z.x += (dx / d) * speed * dt;
      z.y += (dy / d) * speed * dt;
      z.facing = Math.atan2(dy, dx);
      z.walk += dt * (1.2 + speed * 0.02);
    }
    MC.resolveCollisions(z, 14);
  }

  /** 僵尸、弓箭手与末影人追击并攻击铁傀儡。 */
  function attackZombieGolem(z, g, dt) {
    const d = U.dist(z.x, z.y, g.x, g.y);
    z.facing = U.angleTo(z.x, z.y, g.x, g.y);

    if (z.enderman) {
      if (z.tpCd > 0) z.tpCd = Math.max(0, z.tpCd - dt);
      if (z.blinkCd > 0) z.blinkCd = Math.max(0, z.blinkCd - dt);
      const canBlink = d > 170 && d < 430 && z.blinkCd <= 0
        && !MC.isInsideHouse(g.x, g.y, 0);
      if (canBlink && MC.teleportEnderman(z, false, g)) {
        z.attackCd = Math.max(z.attackCd, 0.65);
      } else if (d > 36) {
        const speed = z.speed * (z.attackAnim > 0 ? 0.45 : 1);
        z.x += ((g.x - z.x) / d) * speed * dt;
        z.y += ((g.y - z.y) / d) * speed * dt;
        z.walk += dt * (2.2 + speed * 0.025);
      } else if (z.attackCd <= 0) {
        z.attackCd = 1.35;
        z.attackAnim = 0.4;
        damageGolemFromMob(g, C.ENDERMAN_DAMAGE);
      }
      return;
    }

    if (z.archer) {
      if (z.aimT > 0 && d < 46) {
        z.aimT = 0;
        z.shootCd = Math.max(z.shootCd, 1.2);
      } else if (z.aimT > 0) {
        z.aimT = Math.max(0, z.aimT - dt);
        if (z.aimT <= 0) {
          if (d >= 46 && d <= C.ARCHER_RANGE && !MC.segmentHitsHouse(z.x, z.y, g.x, g.y)) {
            MC.fireArrow(z, g);
          }
          z.shootCd = U.rand(2.2, 3.2);
          z.attackAnim = 0.2;
        }
        return;
      }
      if (d <= 33) {
        if (z.attackCd <= 0) {
          z.attackCd = 1.22;
          z.attackAnim = 0.34;
          damageGolemFromMob(g, 2);
        }
      } else if (z.shootCd <= 0 && d <= C.ARCHER_RANGE
        && !MC.segmentHitsHouse(z.x, z.y, g.x, g.y)) {
        z.aimT = C.ARCHER_AIM_TIME;
      } else {
        const speed = z.speed * 0.78;
        const dx = g.x - z.x;
        const dy = g.y - z.y;
        if (d < C.ARCHER_MIN_DIST) {
          z.x -= (dx / d) * speed * dt;
          z.y -= (dy / d) * speed * dt;
          z.walk += dt * (2.2 + speed * 0.025);
        } else if (d > C.ARCHER_MAX_DIST) {
          z.x += (dx / d) * speed * dt;
          z.y += (dy / d) * speed * dt;
          z.walk += dt * (2.2 + speed * 0.025);
        }
      }
      return;
    }

    if (d > 33) {
      const speed = z.speed * (z.attackAnim > 0 ? 0.35 : 1);
      z.x += ((g.x - z.x) / d) * speed * dt;
      z.y += ((g.y - z.y) / d) * speed * dt;
      z.walk += dt * (2.2 + speed * 0.025);
    } else if (z.attackCd <= 0) {
      z.attackCd = 1.22;
      z.attackAnim = 0.34;
      damageGolemFromMob(g, 2);
    }
  }

  /** 轻轻推开两个圆，权重决定谁让路。 */
  function separateCircles(a, ar, b, br, wa, wb) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 0.001;
    const min = ar + br;
    if (d >= min) return;
    const push = min - d;
    a.x -= (dx / d) * push * wa;
    a.y -= (dy / d) * push * wa;
    b.x += (dx / d) * push * wb;
    b.y += (dy / d) * push * wb;
  }

  /** 在村庄广场附近补一只铁傀儡，最多维持 5 只。 */
  MC.spawnVillageGolem = function spawnVillageGolem() {
    const s = MC.state;
    const v = MC.world.village;
    const p = s.player;
    let spot = null;
    for (let i = 0; i < 26; i++) {
      const a = U.rand(0, Math.PI * 2);
      const d = U.rand(95, 240);
      const x = v.x + Math.cos(a) * d;
      const y = v.y + Math.sin(a) * d * 0.8;
      if (MC.isInsideVillageHut(x, y, 20) || MC.isBlocked(x, y, 24)) continue;
      if (U.dist(x, y, p.x, p.y) < 70) continue;
      if (U.dist(x, y, v.well.x, v.well.y) < v.well.r + 30) continue;
      spot = { x, y };
      break;
    }
    if (!spot) spot = { x: v.x + 30, y: v.y + 190 };
    const golem = {
      x: spot.x, y: spot.y, facing: U.rand(0, Math.PI * 2), walk: 0,
      attackCd: 0, attackAnim: 0,
      waypointX: spot.x, waypointY: spot.y, wait: U.rand(0.5, 2),
      hp: C.GOLEM_HP, maxHp: C.GOLEM_HP, flash: 0,
      dying: false, dyingT: 0, burnT: 0, burnAcc: 0
    };
    s.golems.push(golem);
    MC.burst(spot.x, spot.y - 36, 18, ['#d8d9ca', '#9da39a', '#f0e1b0', '#767e77'], {
      speed: 90, life: 0.9, gravity: 60
    });
    MC.sound.build();
    MC.addFloater('铁傀儡加入了守卫', spot.x, spot.y - 70, '#f0e1b0', 12);
    return golem;
  };

  /** 村民家的门口与屋内睡觉位置。铁匠的家就是铁匠铺。 */
  function villagerHomePoints(person) {
    const v = MC.world.village;
    if (!v) return null;
    if (person.home === 'shop') {
      return {
        door: { x: C.SHOP_X, y: C.SHOP_Y + v.shop.h / 2 + 20 },
        inside: { x: C.SHOP_X + 24, y: C.SHOP_Y + 10 }
      };
    }
    const index = person.home == null ? 0 : person.home;
    const hut = v.huts[index % v.huts.length];
    const south = hut.door === 'south';
    return {
      door: { x: hut.x, y: hut.y + (south ? hut.h / 2 + 20 : -hut.h / 2 - 20) },
      inside: {
        x: hut.x + ((person.id || 0) % 3 - 1) * 16,
        y: hut.y + (south ? hut.h / 2 - 26 : -hut.h / 2 + 26)
      }
    };
  }

  /** 夜里先走到门口，再穿过门走进屋里；到床边后进入睡眠。 */
  function goHomeStep(person, dt) {
    const pts = villagerHomePoints(person);
    if (!pts) return;
    if (MC.isInsideVillageHut(person.x, person.y, 0)) {
      if (U.dist(person.x, person.y, pts.inside.x, pts.inside.y) > 6) {
        moveVillageNpc(person, pts.inside.x, pts.inside.y, 46, dt);
        return;
      }
      person.sleeping = true;
      person.walk = 0;
      return;
    }
    const nearDoor = U.dist(person.x, person.y, pts.door.x, pts.door.y) < 24;
    const target = nearDoor ? pts.inside : pts.door;
    moveVillageNpc(person, target.x, target.y, 58, dt);
  }

  /** 两位村民的爱心仪式结束：在两人中间出生一位幼年村民。 */
  function spawnVillagerBaby(a, b) {
    const s = MC.state;
    const x = (a.x + b.x) / 2;
    const y = (a.y + b.y) / 2;
    const home = a.home === 'shop' ? 0 : a.home;
    const baby = {
      x, y: y + 2, facing: Math.PI / 2, walk: 0, wait: 0.6,
      targetX: x, targetY: y + 12,
      robe: Math.random() < 0.5 ? a.robe : b.robe,
      id: s.nextVillagerId++,
      home,
      farmer: false,
      fed: false,
      courting: false,
      sleeping: false,
      leaving: false,
      baby: true,
      age: 0,
      hp: C.VILLAGER_HP,
      maxHp: C.VILLAGER_HP,
      flash: 0,
      fleePlayer: 0,
      dying: false,
      dyingT: 0,
      burnT: 0,
      burnAcc: 0
    };
    a.courting = false;
    b.courting = false;
    a.fed = false;
    b.fed = false;
    a.partner = null;
    b.partner = null;
    s.villagers.push(baby);
    MC.sound.craft();
    MC.addFloater('小村民出生！', x, y - 62, '#ffb3c7', 14);
    for (let i = 0; i < 10; i++) {
      MC.addParticle({
        x: x + U.rand(-14, 14),
        y: y - 34 + U.rand(-10, 10),
        vx: U.rand(-26, 26),
        vy: U.rand(-58, -22),
        gravity: -34,
        drag: 0.98,
        life: U.rand(0.7, 1.1),
        maxLife: 1.1,
        size: U.rand(3.5, 5.5),
        color: i % 2 ? '#ff9ab8' : '#ffd0dc',
        shape: 'heart'
      });
    }
    MC.showToast('村里多了一位幼年村民，3 分钟后长大', 'good', 'heart');
  }

  /** 每个新的一天让两块麦田各长高一级，最高 3 级成熟。 */
  MC.growVillageFarms = function growVillageFarms() {
    const v = MC.world.village;
    if (!v) return;
    let ripened = false;
    for (const farm of v.farms) {
      if ((farm.growth || 0) < C.FARM_GROW_DAYS) {
        farm.growth = (farm.growth || 0) + 1;
        if (farm.growth >= C.FARM_GROW_DAYS) ripened = true;
      }
    }
    if (ripened) MC.showToast('村里的麦田成熟了，去收小麦吧', 'good', 'wheat');
  };

  /** 村庄守卫与村民：铁傀儡主动迎敌，村民只在村内活动并在危险时躲避。 */
  MC.updateVillage = function updateVillage(dt) {
    const s = MC.state;
    const v = MC.world.village;
    if (!v || !s.golems || !s.villagers) return;
    const p = s.player;
    if (s.villageAnger > 0) s.villageAnger = Math.max(0, s.villageAnger - dt);

    // 每分钟检查一次守卫数量，不足 5 只就补 1 只。
    s.golemTimer = (s.golemTimer == null ? C.GOLEM_RESPAWN : s.golemTimer) - dt;
    if (s.golemTimer <= 0) {
      s.golemTimer = C.GOLEM_RESPAWN;
      const alive = s.golems.filter(g => !g.dying).length;
      if (alive < C.GOLEM_MAX) MC.spawnVillageGolem();
    }

    // 两位村民的爱心仪式：先靠近彼此，3 秒后出生幼年村民。
    if (s.weddings && s.weddings.length) {
      for (let i = s.weddings.length - 1; i >= 0; i--) {
        const wedding = s.weddings[i];
        const a = wedding.a;
        const b = wedding.b;
        if (!a || !b || a.dying || b.dying) {
          if (a) a.courting = false;
          if (b) b.courting = false;
          s.weddings.splice(i, 1);
          continue;
        }
        wedding.t -= dt;
        wedding.heartT = (wedding.heartT || 0) - dt;
        if (wedding.t > 0) {
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          if (U.dist(a.x, a.y, b.x, b.y) > 26) {
            // 走快一点，保证 3 秒内能从村庄另一头靠到一起。
            moveVillageNpc(a, b.x, b.y, 100, dt);
            moveVillageNpc(b, a.x, a.y, 100, dt);
          } else {
            a.facing = U.angleTo(a.x, a.y, b.x, b.y);
            b.facing = U.angleTo(b.x, b.y, a.x, a.y);
          }
          if (wedding.heartT <= 0) {
            wedding.heartT = 0.34;
            MC.addFloater('♥', mx + U.rand(-8, 8), my - 64, '#ff9ab8', 12);
            for (let k = 0; k < 3; k++) {
              MC.addParticle({
                x: mx + U.rand(-14, 14),
                y: my - 40 + U.rand(-8, 8),
                vx: U.rand(-16, 16),
                vy: U.rand(-42, -22),
                gravity: -12,
                drag: 0.99,
                life: U.rand(0.7, 1.1),
                maxLife: 1.1,
                size: U.rand(3.5, 6),
                color: k % 2 ? '#ff9ab8' : '#ff6f91',
                shape: 'heart'
              });
            }
          }
          MC.resolveCollisions(a, 11);
          MC.resolveCollisions(b, 11);
        } else {
          spawnVillagerBaby(a, b);
          s.weddings.splice(i, 1);
        }
      }
    }

    if (!s.villageHintShown && U.dist(p.x, p.y, v.x, v.y) < C.VILLAGE_DISCOVER_R) {
      s.villageHintShown = true;
      MC.sound.build();
      MC.showAnnouncement(
        'VILLAGE · 方块村',
        '发现村庄',
        '14 间民居围着广场，两位农民照料着两块麦田。夜里村民会回屋睡觉，天亮再出门。铁匠铺可以用 5 颗钻石换取火焰附加铁剑；向农民可以用 1 颗钻石换 6 个面包。守卫每分钟补充一只，最多 5 只铁傀儡。攻击村民或铁傀儡都会招来反击。',
        'dawn',
        4800
      );
    }

    // 铁傀儡：先找村庄附近的敌人，没有敌情就沿村内道路巡逻。
    for (const g of s.golems) {
      if (g.dying) {
        g.dyingT += dt;
        continue;
      }
      if (g.flash > 0) g.flash = Math.max(0, g.flash - dt);
      if (g.burnT > 0) {
        g.burnT = Math.max(0, g.burnT - dt);
        g.burnAcc = (g.burnAcc || 0) + dt;
        while (g.burnAcc >= 1 && g.hp > 0) {
          g.burnAcc -= 1;
          g.hp -= C.FIRE_BURN_DMG;
          MC.addFloater(`-${C.FIRE_BURN_DMG}`, g.x, g.y - 112, '#ff9a4d', 11);
          MC.burst(g.x, g.y - 42, 4, ['#ffb347', '#ff7a2f', '#ffe0a3'], {
            speed: 55, life: 0.45, gravity: -40, shape: 'circle'
          });
          if (g.hp <= 0) {
            g.hp = 0;
            g.dying = true;
            g.dyingT = 0;
            s.kills++;
            s.shake = Math.max(s.shake, 7);
            MC.burst(g.x, g.y - 40, 24, ['#d8d9ca', '#9da39a', '#f0e1b0', '#767e77'], {
              speed: 140, life: 0.9, gravity: 90
            });
            MC.addFloater('铁傀儡倒下了！', g.x, g.y - 104, '#ffe08a', 13);
            break;
          }
        }
        if (g.dying) continue;
      }
      if (g.attackCd > 0) g.attackCd = Math.max(0, g.attackCd - dt);
      if (g.attackAnim > 0) g.attackAnim = Math.max(0, g.attackAnim - dt);
      let target = null;
      let targetPlayer = false;
      let best = Infinity;
      if (s.villageAnger > 0 && !s.dead
        && U.dist(p.x, p.y, v.x, v.y) <= C.GOLEM_CHASE_R) {
        target = p;
        targetPlayer = true;
      }
      if (!target) {
        for (const z of s.zombies) {
          if (z.dying || z.fading || z.cave) continue;
          if (U.dist(z.x, z.y, v.x, v.y) > v.r + 190) continue;
          const d = U.dist(g.x, g.y, z.x, z.y);
          if (d < C.GOLEM_DETECT_R && d < best) {
            best = d;
            target = z;
          }
        }
      }

      if (targetPlayer) {
        const d = U.dist(g.x, g.y, p.x, p.y);
        const blocked = MC.segmentHitsHouse(g.x, g.y, p.x, p.y);
        if (d <= C.GOLEM_ATTACK_R && !blocked && g.attackCd <= 0 && s.invuln <= 0) {
          golemSmashPlayer(g);
        } else if (d > 28 || blocked) {
          moveVillageNpc(g, p.x, p.y, C.GOLEM_CHASE_SPEED, dt);
        }
      } else if (target) {
        const d = U.dist(g.x, g.y, target.x, target.y);
        const blocked = MC.segmentHitsHouse(g.x, g.y, target.x, target.y);
        if (d <= C.GOLEM_ATTACK_R && !blocked && g.attackCd <= 0) {
          golemSmash(g, target);
        } else if (d > 26 || blocked) {
          moveVillageNpc(g, target.x, target.y, 74, dt);
        }
      } else {
        g.wait -= dt;
        const reached = U.dist(g.x, g.y, g.waypointX, g.waypointY) < 22;
        if (g.wait <= 0 || reached) pickVillageWaypoint(g, 70, v.r * 0.7, 24);
        moveVillageNpc(g, g.waypointX, g.waypointY, 34, dt);
      }
      MC.resolveCollisions(g, 23);
    }

    // 村民：看到附近敌人或刚被玩家攻击时逃开，平时在广场与民居之间慢慢走动。
    for (const person of s.villagers) {
      if (person.dying) {
        person.dyingT += dt;
        continue;
      }
      if (person.flash > 0) person.flash = Math.max(0, person.flash - dt);
      if (person.burnT > 0) {
        person.burnT = Math.max(0, person.burnT - dt);
        person.burnAcc = (person.burnAcc || 0) + dt;
        while (person.burnAcc >= 1 && person.hp > 0) {
          person.burnAcc -= 1;
          person.hp -= C.FIRE_BURN_DMG;
          MC.addFloater(`-${C.FIRE_BURN_DMG}`, person.x, person.y - 58, '#ff9a4d', 11);
          MC.burst(person.x, person.y - 28, 4, ['#ffb347', '#ff7a2f', '#ffe0a3'], {
            speed: 50, life: 0.4, gravity: -40, shape: 'circle'
          });
          if (person.hp <= 0) {
            person.hp = 0;
            person.dying = true;
            person.dyingT = 0;
            MC.burst(person.x, person.y - 26, 18, ['#d9c39a', '#b07c55', '#7b8f57', '#f1e2c3'], {
              speed: 120, life: 0.8, gravity: 90
            });
            MC.addFloater('村民倒下了！', person.x, person.y - 82, '#ff9a86', 13);
            enrageGolems(C.GOLEM_ANGER_KILL_TIME, true);
            break;
          }
        }
        if (person.dying) continue;
      }
      // 幼年村民在 3 分钟后长大。
      if (person.baby) {
        person.age = (person.age || 0) + dt;
        if (person.age >= C.BABY_GROW_TIME) {
          person.baby = false;
          person.age = 0;
          MC.addFloater('长大成年了！', person.x, person.y - 62, '#ffe08a', 13);
          MC.burst(person.x, person.y - 30, 14, ['#ffe08a', '#ffd0dc', '#fff7e4'], {
            speed: 55, life: 0.8, gravity: -45, shape: 'circle'
          });
          MC.showToast('一位幼年村民长大成年了', 'good', 'heart');
        }
      }
      // 正在组建家庭的村民由仪式逻辑移动，暂时不巡逻。
      if (person.courting) {
        MC.resolveCollisions(person, 11);
        continue;
      }
      // 夜里所有村民都回家睡觉；铁匠睡在铁匠铺里。
      if (s.phase === 'night') {
        goHomeStep(person, dt);
        MC.resolveCollisions(person, 11);
        continue;
      }
      if (person.sleeping) {
        person.sleeping = false;
        person.leaving = person.home !== 'shop';
      }
      // 天亮了，先从屋里穿过房门走到外面。
      if (person.leaving) {
        const pts = villagerHomePoints(person);
        if (pts && U.dist(person.x, person.y, pts.door.x, pts.door.y) > 8) {
          moveVillageNpc(person, pts.door.x, pts.door.y, 58, dt);
        } else {
          person.leaving = false;
        }
        MC.resolveCollisions(person, 11);
        continue;
      }
      if (person.fleePlayer > 0) person.fleePlayer = Math.max(0, person.fleePlayer - dt);
      // 铁匠留在铺子里；玩家靠近时打开交易面板。
      if (person.shopkeeper) {
        person.wait -= dt;
        if (person.wait <= 0) {
          person.wait = U.rand(2.4, 4.6);
          person.targetX = C.SHOP_X + U.rand(-56, 56);
          person.targetY = C.SHOP_Y + U.rand(-16, 30);
        }
        moveVillageNpc(person, person.targetX, person.targetY, 16, dt);
        MC.resolveCollisions(person, 11);
        continue;
      }
      let threat = null;
      let threatD = Infinity;
      for (const z of s.zombies) {
        if (z.dying || z.fading || z.cave) continue;
        const d = U.dist(person.x, person.y, z.x, z.y);
        if (d < 155 && d < threatD) {
          threat = z;
          threatD = d;
        }
      }
      if (person.fleePlayer > 0) {
        const d = U.dist(person.x, person.y, p.x, p.y);
        if (d < 260 && d < threatD) {
          threat = p;
          threatD = d;
        }
      }
      if (threat) {
        const dx = person.x - threat.x;
        const dy = person.y - threat.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const tx = U.clamp(person.x + (dx / d) * 100, v.x - v.r, v.x + v.r);
        const ty = U.clamp(person.y + (dy / d) * 100, v.y - v.r, v.y + v.r);
        moveVillageNpc(person, tx, ty, 112, dt);
      } else if (person.farmer) {
        // 农民白天在自己的田里照料麦子。
        const farm = v.farms[person.farmIndex % v.farms.length];
        person.wait -= dt;
        const reached = U.dist(person.x, person.y, person.targetX, person.targetY) < 10;
        if (person.wait <= 0 || reached) {
          person.wait = U.rand(2.2, 4.6);
          person.targetX = farm.x + U.rand(-46, 46);
          person.targetY = farm.y + U.rand(-14, 16);
        }
        moveVillageNpc(person, person.targetX, person.targetY, 24, dt);
      } else {
        person.wait -= dt;
        const reached = U.dist(person.x, person.y, person.targetX, person.targetY) < 7;
        if (person.wait <= 0 || reached) pickVillageWaypoint(person, 42, v.r * 0.62, 13);
        moveVillageNpc(person, person.targetX, person.targetY, 31, dt);
      }
      MC.resolveCollisions(person, 11);
    }
    s.villagers = s.villagers.filter(person => !(person.dying && person.dyingT > 1));
    s.golems = s.golems.filter(g => !(g.dying && g.dyingT > 1.4));

    // NPC 也有体积：铁傀儡不会被玩家随意穿过，村民之间会互相让路。
    for (const g of s.golems) {
      if (!g.dying) separateCircles(p, p.r, g, 23, 1, 0.15);
    }
    for (const person of s.villagers) separateCircles(p, p.r, person, 11, 1, 0.2);
    for (let i = 0; i < s.golems.length; i++) {
      if (s.golems[i].dying) continue;
      for (let j = i + 1; j < s.golems.length; j++) {
        if (s.golems[j].dying) continue;
        separateCircles(s.golems[i], 23, s.golems[j], 23, 0.5, 0.5);
      }
    }
    for (let i = 0; i < s.villagers.length; i++) {
      for (let j = i + 1; j < s.villagers.length; j++) {
        separateCircles(s.villagers[i], 11, s.villagers[j], 11, 0.5, 0.5);
      }
      for (const g of s.golems) {
        if (!g.dying) separateCircles(s.villagers[i], 11, g, 23, 0.3, 0.7);
      }
    }
    MC.resolveCollisions(p, p.r);
    for (const g of s.golems) {
      if (!g.dying) MC.resolveCollisions(g, 23);
    }
    for (const person of s.villagers) MC.resolveCollisions(person, 11);
  };

  /** 弓箭手松弦：从僵尸胸口朝目标（玩家或铁傀儡）射出一支箭。 */
  MC.fireArrow = function fireArrow(z, target) {
    const s = MC.state;
    const p = target || s.player;
    const a = U.angleTo(z.x, z.y, p.x, p.y) + U.rand(-0.04, 0.04);
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    s.arrows.push({
      x: z.x + cos * 18,
      y: z.y + sin * 18,
      vx: cos * C.ARROW_SPEED,
      vy: sin * C.ARROW_SPEED,
      damage: C.ARROW_DAMAGE,
      life: C.ARROW_RANGE / C.ARROW_SPEED
    });
    z.kx -= cos * 36;
    z.ky -= sin * 36;
    MC.sound.bow();
    MC.addParticle({
      x: z.x + cos * 14,
      y: z.y - 30 + sin * 14,
      vx: cos * 40,
      vy: sin * 40 - 10,
      gravity: 120,
      life: 0.25,
      maxLife: 0.25,
      size: 2,
      color: 'rgba(240,236,214,0.8)',
      shape: 'circle'
    });
  };

  /** 箭矢飞行、命中玩家或撞上小屋墙体。 */
  MC.updateArrows = function updateArrows(dt) {
    const s = MC.state;
    const p = s.player;
    const keep = [];
    for (const a of s.arrows) {
      const nx = a.x + a.vx * dt;
      const ny = a.y + a.vy * dt;
      a.life -= dt;
      const ang = Math.atan2(a.vy, a.vx);
      // 把箭头尖端也纳入检测，避免箭看起来插进目标后才生效。
      const tipX = nx + Math.cos(ang) * 12;
      const tipY = ny + Math.sin(ang) * 12;
      if (MC.segmentHitsHouse(a.x, a.y, tipX, tipY)) {
        MC.sound.arrowThud();
        MC.burst(a.x, a.y - 34, 6, ['#8a5a32', '#c9a26a', '#e0d7bd'], { speed: 55, life: 0.4, gravity: 160 });
        continue;
      }
      if (!s.dead && distToSegment(p.x, p.y, a.x, a.y, tipX, tipY) < p.r + 1) {
        MC.damagePlayer(a.damage, a);
        continue;
      }
      let hitGolem = false;
      for (const g of s.golems) {
        if (g.dying) continue;
        if (distToSegment(g.x, g.y - 30, a.x, a.y, tipX, tipY) < 30) {
          damageGolemFromMob(g, a.damage);
          MC.burst(a.x, a.y - 34, 6, ['#d8d9ca', '#9da39a', '#f0e1b0'], {
            speed: 65, life: 0.4, gravity: 120
          });
          hitGolem = true;
          break;
        }
      }
      if (hitGolem) continue;
      if (a.life <= 0 || nx < 0 || ny < 0 || nx > MC.world.w || ny > MC.world.h) {
        MC.addParticle({
          x: nx,
          y: ny - 33,
          vx: U.rand(-14, 14),
          vy: U.rand(-24, -6),
          gravity: 90,
          life: 0.32,
          maxLife: 0.32,
          size: U.rand(1.5, 2.6),
          color: 'rgba(190,174,140,0.55)',
          shape: 'circle'
        });
        continue;
      }
      a.x = nx;
      a.y = ny;
      keep.push(a);
    }
    s.arrows = keep;
  };

  MC.startNight = function startNight() {
    const s = MC.state;
    s.phase = 'night';
    s.phaseTime = 0;
    s.warnedNight30 = false;
    s.spawnTimer = U.rand(24, 32);
    s.zombiesSpawned = 0;
    s.darkness = Math.max(s.darkness, 0.05);
    MC.sound.night();
    const dangerNote = s.day >= C.ENDERMAN_MIN_DAY
      ? '僵尸在黑暗中苏醒。回小屋睡到天亮，或者撑过 3 分钟。小心弓箭手、会爆炸的苦力怕，以及昼夜游荡的末影人。'
      : '僵尸在黑暗中苏醒。回小屋睡到天亮，或者撑过 3 分钟。小心弓箭手与会爆炸的苦力怕。';
    MC.showAnnouncement(
      `DAY ${s.day} · NIGHTFALL`,
      '夜幕降临',
      dangerNote,
      'danger',
      4400
    );
    MC.updateHUD && MC.updateHUD(0);
    MC.spawnZombie();
    setTimeout(() => {
      if (MC.state && MC.state.phase === 'night' && !MC.state.dead) MC.spawnZombie();
    }, 900);
    if (MC.showToast) {
      setTimeout(() => {
        if (MC.state && MC.state.phase === 'night') MC.showToast('僵尸出现了，注意身后！', 'bad', 'skull');
      }, 4200);
    }
  };

  MC.startDay = function startDay(slept) {
    const s = MC.state;
    s.phase = 'day';
    s.day++;
    s.phaseTime = 0;
    // 天亮后村民醒来并走出家门，麦田也长高一级。
    for (const person of s.villagers) {
      if (person.sleeping) {
        person.sleeping = false;
        person.leaving = person.home !== 'shop';
      }
    }
    MC.growVillageFarms();
    s.warned30 = false;
    s.warnedNight30 = false;
    s.spawnTimer = 22;
    s.zombiesSpawned = 0;
    s.arrows = [];
    s.caveSpawnTimer = 2;
    if (!slept) s.houseHintShown = false;
    for (const z of s.zombies) {
      if (!z.dying && !z.fading) {
        // 末影人不受昼夜交替影响，只有被击杀才会消失。
        if (z.cave || z.enderman) continue;
        z.fading = true;
        z.fadeT = 0;
        z.attackAnim = 0;
        MC.burst(z.x, z.y - 28, 12, z.enderman
          ? ['#a97dff', '#7048b2', '#d8c6ff']
          : ['#d8dfcd', '#9eab92', '#fff1c6'], {
          speed: 60, life: 0.9, gravity: -50, shape: 'circle'
        });
      }
    }
    MC.sound.dawn();
    MC.showAnnouncement(
      slept ? `DAY ${s.day} · MORNING` : `DAY ${s.day} · SUNRISE`,
      slept ? '一觉到天亮' : '天亮了',
      slept
        ? '你从小屋的床上醒来，普通僵尸已经散去，末影人不会随天亮消失，生命值已恢复。'
        : '晨光驱散了普通僵尸，但末影人不会随天亮消失。',
      'dawn',
      slept ? 4600 : 4000
    );
    MC.updateHUD && MC.updateHUD(0);
  };

  /** 在营地小屋里睡到天亮：只有夜晚且人在屋内时可用。 */
  MC.sleepUntilDawn = function sleepUntilDawn() {
    const s = MC.state;
    if (!s || s.dead) return false;
    if (!MC.isInsideHouse(s.player.x, s.player.y, 0)) {
      MC.showToast('回到营地小屋里才能安心睡觉', 'warn', 'house');
      return false;
    }
    if (s.phase !== 'night') {
      MC.showToast('现在是白天，等入夜后再睡', '', 'sun');
      return false;
    }
    s.health = s.maxHealth;
    s.invuln = Math.max(s.invuln, 2.2);
    s.regenTimer = 0;
    s.houseHintShown = true;
    MC.sound.sleep();
    MC.addFloater('睡到天亮', s.house.bedX, s.house.bedY - 48, '#ffe3a8', 13);
    MC.burst(s.house.bedX, s.house.bedY - 20, 12, ['#ffe3a8', '#fff7e4', '#d8c39a'], {
      speed: 40, life: 0.8, gravity: -35, shape: 'circle'
    });
    MC.startDay(true);
    s.darkness = 0;
    if (MC.updateHealthUI) MC.updateHealthUI();
    return true;
  };

  /** 死亡后在小屋里醒来：保留营地与建筑，背包物品掉在死亡点，只恢复生命和位置。 */
  MC.respawnInHouse = function respawnInHouse() {
    const s = MC.state;
    if (!s || !s.dead) return false;
    const droppedCount = s.deathDropCount || 0;
    s.dead = false;
    s.deathShown = false;
    s.running = true;
    s.manualPaused = false;
    s.health = s.maxHealth;
    s.villageAnger = 0;
    s.invuln = 2.4;
    s.lastHurtAt = -999;
    s.regenTimer = 0;
    s.shake = 0;
    s.actionCd = 0;
    s.actionMax = 0.4;
    s.actionHeld = false;
    s.arrows = [];
    s.player.x = s.house.spawnX;
    s.player.y = s.house.spawnY;
    s.player.facing = Math.PI / 2;
    s.player.moving = false;
    s.player.walk = 0;
    s.player.swing = 0;
    s.player.stepTimer = 0;
    s.houseHintShown = true;
    for (const z of s.zombies) {
      if (!z.dying && !z.fading && MC.isInsideHouse(z.x, z.y, 0)) {
        z.fading = true;
        z.fadeT = 0;
        MC.burst(z.x, z.y - 28, 10, ['#d8dfcd', '#9eab92', '#fff1c6'], {
          speed: 55, life: 0.8, gravity: -40, shape: 'circle'
        });
      }
    }
    MC.resolveCollisions(s.player, s.player.r);
    MC.updateCamera(0, true);
    MC.updateHealthUI && MC.updateHealthUI();
    MC.updateHUD && MC.updateHUD(0);
    MC.showAnnouncement(
      'BACK AT CAMP',
      '在营地醒来',
      droppedCount > 0
        ? `你有 ${droppedCount} 件物品散落在倒下的地方，回去把它们捡回来。`
        : '小屋挡住了外面的危险。整理一下，再继续出发。',
      'dawn',
      4800
    );
    MC.showToast('你从小屋里醒来', 'good', 'house');
    return true;
  };

  /** 苦力怕引信燃尽：范围爆炸，墙体能挡住伤害，越靠近伤害越高。 */
  MC.explodeCreeper = function explodeCreeper(z) {
    const s = MC.state;
    if (!z || z.exploded) return;
    const p = s.player;
    z.exploded = true;
    z.dying = true;
    z.dyingT = 0;
    z.hp = 0;
    z.fuse = 0;
    z.kx = 0;
    z.ky = 0;
    MC.sound.explode();
    s.shake = Math.max(s.shake, 22);
    MC.addFloater('爆炸！', z.x, z.y - 64, '#ffd166', 15);

    // 亮橙色闪光、火星与随后扩散的灰烟。
    for (let i = 0; i < 3; i++) {
      MC.addParticle({
        x: z.x, y: z.y - 24,
        vx: 0, vy: 0, gravity: 0, drag: 1,
        life: 0.16 + i * 0.03, maxLife: 0.16 + i * 0.03,
        size: 58 + i * 22,
        color: i === 0 ? 'rgba(255,244,196,0.72)' : 'rgba(255,155,74,0.4)',
        shape: 'circle'
      });
    }
    MC.burst(z.x, z.y - 24, 34, ['#ffd166', '#ff9d3f', '#f05a32', '#e8e2d3'], {
      speed: 260, life: 1.0, gravity: 120, minSize: 2.2, maxSize: 6
    });
    MC.burst(z.x, z.y - 30, 20, ['#4c4b45', '#6d6a60', '#8b877a'], {
      speed: 105, life: 1.35, gravity: -35, minSize: 5, maxSize: 12, shape: 'circle'
    });

    const d = U.dist(z.x, z.y, p.x, p.y);
    const wallBlocked = MC.segmentHitsHouse(z.x, z.y, p.x, p.y);
    if (!s.dead && d < C.CREEPER_BLAST_R && !wallBlocked) {
      const falloff = 1 - (d / C.CREEPER_BLAST_R) * 0.62;
      const amount = Math.max(2, Math.round(C.CREEPER_DAMAGE * falloff));
      MC.damagePlayer(amount, z, 54 * falloff);
      s.shake = Math.max(s.shake, 26);
    }
  };

  /** 末影人瞬移：escape 为受击逃脱，否则闪到玩家前方。不会进入小屋或墙体。 */
  MC.teleportEnderman = function teleportEnderman(z, escape, target) {
    const s = MC.state;
    const p = s.player;
    const focus = target || p;
    let tx = z.x;
    let ty = z.y;
    let found = false;
    const minD = escape ? 210 : 76;
    const maxD = escape ? 310 : 116;
    for (let i = 0; i < 28; i++) {
      const a = escape ? U.rand(0, Math.PI * 2)
        : U.angleTo(z.x, z.y, focus.x, focus.y) + U.rand(-0.7, 0.7);
      const d = U.rand(minD, maxD);
      const nx = U.clamp(focus.x + Math.cos(a) * d, 80, MC.world.w - 80);
      const ny = U.clamp(focus.y + Math.sin(a) * d, 100, MC.world.h - 80);
      if (!MC.isInsideHouse(nx, ny, 4) && !MC.isBlocked(nx, ny, 14)
        && U.dist(nx, ny, focus.x, focus.y) > 62) {
        tx = nx;
        ty = ny;
        found = true;
        break;
      }
    }
    if (!found) {
      // 周围没有落脚点时稍后再试，避免每帧重复搜索。
      z.blinkCd = 1.2;
      return false;
    }

    const oldX = z.x;
    const oldY = z.y;
    const purple = ['#a97dff', '#7048b2', '#d8c6ff', '#2b203c'];
    MC.burst(oldX, oldY - 34, 16, purple, { speed: 120, life: 0.55, gravity: -20, shape: 'circle' });
    MC.burst(tx, ty - 34, 20, purple, { speed: 140, life: 0.7, gravity: -30, shape: 'circle' });
    for (const [px, py] of [[oldX, oldY], [tx, ty]]) {
      MC.addParticle({
        x: px, y: py - 30, vx: 0, vy: 0, gravity: 0,
        life: 0.2, maxLife: 0.2, size: 30,
        color: 'rgba(166,118,255,0.34)', shape: 'circle'
      });
    }

    z.x = tx;
    z.y = ty;
    z.kx = 0;
    z.ky = 0;
    z.walk = U.rand(0, 10);
    z.facing = U.angleTo(tx, ty, focus.x, focus.y);
    z.spawnT = Math.min(z.spawnT, 0.2);
    z.blinkCd = escape ? U.rand(C.ENDERMAN_BLINK_CD, C.ENDERMAN_BLINK_CD + 1.4) : U.rand(3.6, 5.2);
    z.tpCd = C.ENDERMAN_TP_CD;
    MC.resolveCollisions(z, 14);
    MC.sound.teleport();
    return true;
  };

  MC.updateZombies = function updateZombies(dt) {
    const s = MC.state;
    const p = s.player;
    const zombies = s.zombies;
    for (const z of zombies) {
      if (z.dying) {
        z.dyingT += dt;
        z.kx *= Math.exp(-9 * dt);
        z.ky *= Math.exp(-9 * dt);
        z.x += z.kx * dt;
        z.y += z.ky * dt;
        continue;
      }
      if (z.fading) {
        z.fadeT += dt;
        continue;
      }
      // 兜底：普通地面敌人在白天不应停留；末影人昼夜都会保留。
      if (s.phase === 'day' && !z.cave && !z.enderman) {
        z.fading = true;
        z.fadeT = 0;
        z.attackAnim = 0;
        continue;
      }
      // 矿洞僵尸守在自己的洞里，玩家离开后不会追遍整张地图。
      if (z.cave && MC.getCaveAt(p.x, p.y) !== z.cave && U.dist(z.x, z.y, p.x, p.y) > 380) continue;
      z.spawnT = Math.min(1, z.spawnT + dt * 2.4);
      if (z.flash > 0) z.flash = Math.max(0, z.flash - dt);
      if (z.attackAnim > 0) z.attackAnim = Math.max(0, z.attackAnim - dt);
      // 灼烧：每秒结算 1 点，持续 5 秒。
      if (z.burnT > 0) {
        z.burnT = Math.max(0, z.burnT - dt);
        z.burnAcc = (z.burnAcc || 0) + dt;
        while (z.burnAcc >= 1 && z.hp > 0) {
          z.burnAcc -= 1;
          z.hp -= C.FIRE_BURN_DMG;
          MC.addFloater(`-${C.FIRE_BURN_DMG}`, z.x, z.y - 60, '#ff9a4d', 11);
          MC.burst(z.x, z.y - 26, 4, ['#ffb347', '#ff7a2f', '#ffe0a3'], {
            speed: 50, life: 0.4, gravity: -40, shape: 'circle'
          });
          if (z.hp <= 0) {
            z.hp = 0;
            z.dying = true;
            z.dyingT = 0;
            s.kills++;
            MC.sound.zombieDie();
            MC.addFloater('烧倒了！', z.x, z.y - 66, '#ffb06a', 12);
            break;
          }
        }
        if (z.dying) continue;
      }
      z.attackCd -= dt;
      if (z.archer && z.shootCd > 0) z.shootCd = Math.max(0, z.shootCd - dt);
      const dx = p.x - z.x;
      const dy = p.y - z.y;
      const d = Math.hypot(dx, dy) || 0.001;
      z.facing = Math.atan2(dy, dx);
      const playerInside = MC.isInsideHouse(p.x, p.y, 0);
      const zombieInside = MC.isInsideHouse(z.x, z.y, 0);

      // 15 格仇恨范围：及时锁定附近目标；苦力怕只追玩家，不主动袭击铁傀儡。
      const playerAggro = !s.dead && d <= C.AGGRO_RANGE;
      const golemNear = z.creeper ? null : nearestGolem(z, C.AGGRO_RANGE);
      const golemTarget = golemNear && (!playerAggro || golemNear.distance < d)
        ? golemNear.golem : null;

      if (golemTarget) {
        attackZombieGolem(z, golemTarget, dt);
        z.x += z.kx * dt;
        z.y += z.ky * dt;
        z.kx *= Math.exp(-8 * dt);
        z.ky *= Math.exp(-8 * dt);
        MC.resolveCollisions(z, 14);
        continue;
      }

      if (!playerAggro) {
        z.x += z.kx * dt;
        z.y += z.ky * dt;
        z.kx *= Math.exp(-8 * dt);
        z.ky *= Math.exp(-8 * dt);
        wanderZombie(z, dt);
        continue;
      }

      if (!s.dead) {
        const sameRoom = !(playerInside && !zombieInside);
        if (z.creeper) {
          if (z.fuse > 0) {
            z.fuse = Math.max(0, z.fuse - dt);
            if (z.fuse <= 0) {
              MC.explodeCreeper(z);
              continue;
            }
          } else if (d <= C.CREEPER_TRIGGER && sameRoom
            && !MC.segmentHitsHouse(z.x, z.y, p.x, p.y)) {
            // 点燃后停下不动，给玩家约 1 秒的逃离窗口。
            z.fuse = C.CREEPER_FUSE;
            z.attackAnim = 0;
            MC.sound.hiss();
          } else if (d > 27) {
            z.x += (dx / d) * z.speed * dt;
            z.y += (dy / d) * z.speed * dt;
            z.walk += dt * (2.2 + z.speed * 0.025);
          }
        } else if (z.enderman) {
          if (z.tpCd > 0) z.tpCd = Math.max(0, z.tpCd - dt);
          if (z.blinkCd > 0) z.blinkCd = Math.max(0, z.blinkCd - dt);
          const canBlink = !playerInside && d > 170 && d < 430 && z.blinkCd <= 0;
          if (canBlink && MC.teleportEnderman(z, false)) {
            // 闪现后会短暂僵直，给玩家看清它落点的机会。
            z.attackCd = Math.max(z.attackCd, 0.65);
          } else if (d > 36) {
            const speed = z.speed * (z.attackAnim > 0 ? 0.45 : 1);
            z.x += (dx / d) * speed * dt;
            z.y += (dy / d) * speed * dt;
            z.walk += dt * (2.2 + speed * 0.025);
          } else if (z.attackCd <= 0 && s.invuln <= 0 && sameRoom) {
            z.attackCd = 1.35;
            z.attackAnim = 0.4;
            const a = U.angleTo(z.x, z.y, p.x, p.y);
            z.kx -= Math.cos(a) * 44;
            z.ky -= Math.sin(a) * 44;
            MC.damagePlayer(C.ENDERMAN_DAMAGE, z, 32);
          }
        } else if (z.archer) {
          const wasAiming = z.aimT > 0;
          if (wasAiming) z.aimT = Math.max(0, z.aimT - dt);
          if (wasAiming && z.aimT <= 0) {
            // 松弦瞬间再确认一次视线，玩家躲到墙后就不再放箭。
            if (d >= 46 && sameRoom && !MC.segmentHitsHouse(z.x, z.y, p.x, p.y)) {
              MC.fireArrow(z);
            }
            z.shootCd = U.rand(2.2, 3.2);
            z.attackAnim = 0.2;
          } else if (z.aimT > 0 && d < 46) {
            // 玩家贴身时放弃拉弓，改用近战。
            z.aimT = 0;
            z.shootCd = Math.max(z.shootCd, 1.2);
          } else if (z.aimT <= 0) {
            if (d <= 33) {
              if (z.attackCd <= 0 && s.invuln <= 0 && sameRoom) {
                z.attackCd = 1.22;
                z.attackAnim = 0.34;
                const a = U.angleTo(z.x, z.y, p.x, p.y);
                z.kx -= Math.cos(a) * 60;
                z.ky -= Math.sin(a) * 60;
                MC.damagePlayer(2, z);
              }
            } else if (z.shootCd <= 0 && d <= C.ARCHER_RANGE && sameRoom
              && !MC.segmentHitsHouse(z.x, z.y, p.x, p.y)) {
              z.aimT = C.ARCHER_AIM_TIME;
            } else {
              // 保持中距离：太近后退，太远靠近，距离合适时小幅横移。
              const speed = z.speed * 0.78;
              if (d < C.ARCHER_MIN_DIST) {
                z.x -= (dx / d) * speed * dt;
                z.y -= (dy / d) * speed * dt;
                z.walk += dt * (2.2 + speed * 0.025);
              } else if (d > C.ARCHER_MAX_DIST) {
                z.x += (dx / d) * speed * dt;
                z.y += (dy / d) * speed * dt;
                z.walk += dt * (2.2 + speed * 0.025);
              } else {
                const sway = Math.sin(s.elapsed * 0.9 + z.strafePhase);
                z.x += (-dy / d) * speed * 0.3 * sway * dt;
                z.y += (dx / d) * speed * 0.3 * sway * dt;
              }
            }
          }
        } else if (d > 33) {
          const speed = z.speed * (z.attackAnim > 0 ? 0.35 : 1);
          z.x += (dx / d) * speed * dt;
          z.y += (dy / d) * speed * dt;
          z.walk += dt * (2.2 + speed * 0.025);
        } else if (z.attackCd <= 0 && s.invuln <= 0 && sameRoom) {
          z.attackCd = 1.22;
          z.attackAnim = 0.34;
          const a = U.angleTo(z.x, z.y, p.x, p.y);
          z.kx -= Math.cos(a) * 60;
          z.ky -= Math.sin(a) * 60;
          MC.damagePlayer(2, z);
        }
        z.x += z.kx * dt;
        z.y += z.ky * dt;
        z.kx *= Math.exp(-8 * dt);
        z.ky *= Math.exp(-8 * dt);
        MC.resolveCollisions(z, 14);
      }
    }

    // Keep the small horde from stacking into one zombie.
    for (let i = 0; i < zombies.length; i++) {
      const a = zombies[i];
      if (a.dying || a.fading) continue;
      for (let j = i + 1; j < zombies.length; j++) {
        const b = zombies[j];
        if (b.dying || b.fading) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.001;
        if (d < 27) {
          const push = (27 - d) * 0.5;
          a.x -= (dx / d) * push;
          a.y -= (dy / d) * push;
          b.x += (dx / d) * push;
          b.y += (dy / d) * push;
        }
      }
    }

    s.zombies = zombies.filter(z => !(z.dying && z.dyingT > 0.55) && !(z.fading && z.fadeT > 0.9));
  };

  /* =========================================================
     World ticks + phase
     ========================================================= */
  MC.updateTrees = function updateTrees(dt) {
    const s = MC.state;
    for (const t of MC.world.trees) {
      if (t.alive) {
        if (t.growth < 1) t.growth = Math.min(1, t.growth + dt * 1.4);
        if (t.shake > 0) t.shake = Math.max(0, t.shake - dt);
      } else if (s.elapsed >= t.respawnAt) {
        if (U.dist(t.x, t.y, s.player.x, s.player.y) < 48) {
          t.respawnAt = s.elapsed + 3;
        } else {
          t.alive = true;
          t.hp = C.TREE_HP;
          t.growth = 0.25;
          t.shake = 0;
          MC.burst(t.x, t.y - 26, 8, ['#6da846', '#99c469', '#3e7937'], { speed: 50, life: 0.8, gravity: -20 });
        }
      }
    }
  };

  MC.updatePhase = function updatePhase(dt) {
    const s = MC.state;
    s.phaseTime += dt;
    const duration = s.phase === 'day' ? C.DAY_DURATION : C.NIGHT_DURATION;
    const remaining = duration - s.phaseTime;

    if (s.phase === 'day' && !s.warned30 && remaining <= 30) {
      s.warned30 = true;
      MC.sound.warning();
      MC.showToast('30 秒后天黑，快做好战斗准备！', 'warn', 'sun');
    }
    if (s.phase === 'night' && !s.warnedNight30 && remaining <= 30) {
      s.warnedNight30 = true;
      MC.sound.warning();
      MC.showToast('黎明将至，再坚持一下！', '', 'moon');
    }

    if (s.phase === 'day' && s.phaseTime >= C.DAY_DURATION) {
      MC.startNight();
    } else if (s.phase === 'night' && s.phaseTime >= C.NIGHT_DURATION) {
      MC.startDay();
    }

    if (s.phase === 'night') {
      const active = s.zombies.filter(z => !z.dying && !z.fading && !z.cave).length;
      if (active < MC.zombieCap()) {
        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          MC.spawnZombie();
          s.spawnTimer = U.rand(24, 36);
        }
      }
    }
  };

  /** 矿洞：岩浆伤害、矿石重生与洞内高密度僵尸。 */
  MC.updateCaves = function updateCaves(dt) {
    const s = MC.state;
    const p = s.player;
    const cave = MC.getCaveAt(p.x, p.y);
    for (const cv of MC.world.caves) {
      for (const lava of cv.lava) {
        if (U.dist(p.x, p.y, lava.x, lava.y) < lava.r + p.r * 0.45 && s.invuln <= 0) {
          MC.damagePlayer(C.CAVE_LAVA_DAMAGE, lava);
          MC.addFloater('岩浆烫伤', p.x, p.y - 62, '#ff9a3c', 12);
        }
      }
    }
    if (cave) {
      s.caveSpawnTimer -= dt;
      const caveZombies = s.zombies.filter(z => z.cave && !z.dying && !z.fading).length;
      if (s.caveSpawnTimer <= 0 && caveZombies < C.CAVE_ZOMBIE_CAP) {
        MC.spawnZombie({ cave, force: true });
        s.caveSpawnTimer = U.rand(C.CAVE_SPAWN_MIN, C.CAVE_SPAWN_MAX);
      }
    }
    for (const ore of MC.world.ores) {
      if (ore.shake > 0) ore.shake = Math.max(0, ore.shake - dt);
      if (!ore.alive && s.elapsed >= ore.respawnAt && U.dist(ore.x, ore.y, p.x, p.y) > 60) {
        ore.alive = true;
        ore.hp = ore.maxHp;
        MC.burst(ore.x, ore.y - 10, 10, ore.type === 'coal'
          ? ['#3a3d43', '#5a5f67', '#7c838c']
          : ore.type === 'diamond'
            ? ['#7fe6f5', '#bff7ff', '#3fa9bd']
            : ['#8b7a6a', '#b08a63', '#d8ab72'], { speed: 60, life: 0.7 });
      }
    }
  };

  MC.updateGame = function updateGame(dt) {
    const s = MC.state;
    s.elapsed += dt;
    MC.updatePlayer(dt);
    MC.updateDrops(dt);
    MC.updateCaves(dt);
    MC.updateFurnace(dt);
    if (MC.updateFurnaceUI) MC.updateFurnaceUI(dt);
    if (!s.houseHintShown && MC.isInsideHouse(s.player.x, s.player.y, 0)) {
      s.houseHintShown = true;
      MC.showToast(
        s.phase === 'night'
          ? '屋里很安全，走到床边按动作键可以睡到天亮'
          : '这是你的营地小屋，夜里可以在床边睡觉',
        'good',
        'house'
      );
    }
    MC.updateTrees(dt);
    MC.updatePhase(dt);
    MC.updateEndermanSpawn(dt);
    MC.updateZombies(dt);
    MC.updateVillage(dt);
    MC.updateArrows(dt);
    MC.updateEffects(dt);
    MC.updateCamera(dt);
    if (s.bench.anim < 1) s.bench.anim = Math.min(1, s.bench.anim + dt * 2.2);
    if (s.mine && s.mine.shake > 0) s.mine.shake = Math.max(0, s.mine.shake - dt * 3.2);
    s.shake = Math.max(0, s.shake - dt * 26);
    const targetDark = s.phase === 'night' ? 1 : 0;
    s.darkness += (targetDark - s.darkness) * Math.min(1, dt * 0.95);
    if (s.darkness < 0.002) s.darkness = 0;
  };
})();
