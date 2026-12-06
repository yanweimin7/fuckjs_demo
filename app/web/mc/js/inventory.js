(function () {
  'use strict';
  const MC = window.MC;
  const C = MC.CONST;
  const U = MC.U;
  let lastDropWarning = 0;

  MC.getEquipped = function getEquipped() {
    const s = MC.state;
    if (!s || s.equipped < 0) return null;
    const item = s.inventory[s.equipped];
    if (!item) return null;
    const def = MC.ITEMS[item.type];
    return def && def.tool ? { slot: s.equipped, item, def } : null;
  };

  MC.countItem = function countItem(type) {
    let n = 0;
    for (const item of MC.state.inventory) {
      if (item && item.type === type) n++;
    }
    return n;
  };

  MC.usedSlots = function usedSlots() {
    let n = 0;
    for (const item of MC.state.inventory) if (item) n++;
    return n;
  };

  MC.freeSlots = function freeSlots() {
    return C.INVENTORY_SIZE - MC.usedSlots();
  };

  MC.addItem = function addItem(type) {
    const s = MC.state;
    if (!MC.ITEMS[type]) return -1;
    const index = s.inventory.findIndex(item => !item);
    if (index < 0) return -1;
    s.inventory[index] = { type };
    return index;
  };

  MC.removeByType = function removeByType(type, count) {
    const s = MC.state;
    let removed = 0;
    for (let i = 0; i < s.inventory.length && removed < count; i++) {
      const item = s.inventory[i];
      if (item && item.type === type) {
        s.inventory[i] = null;
        if (s.equipped === i) s.equipped = -1;
        removed++;
      }
    }
    return removed;
  };

  MC.removeSlot = function removeSlot(slot) {
    const s = MC.state;
    if (!s.inventory[slot]) return false;
    s.inventory[slot] = null;
    if (s.equipped === slot) s.equipped = -1;
    if (s.selectedSlot === slot) s.selectedSlot = null;
    return true;
  };

  MC.recipeState = function recipeState(recipe) {
    const s = MC.state;
    const costs = [];
    let totalCost = 0;
    let canAfford = true;
    if (recipe.special === 'furnace' && s.furnace.built) {
      return { ok: false, built: true, reason: '已建造', costs: [], outputCount: 0 };
    }
    for (const [type, need] of Object.entries(recipe.cost)) {
      const have = MC.countItem(type);
      const ok = have >= need;
      if (!ok) canAfford = false;
      totalCost += need;
      costs.push({ type, need, have, ok });
    }

    if (recipe.section === 'tools') {
      if (!MC.isNearBench()) {
        return { ok: false, locked: true, canAfford, reason: '需要靠近工作台', costs, outputCount: 0 };
      }
    }

    let spaceOk = true;
    let outputCount = 0;
    if (recipe.output) {
      outputCount = recipe.output.count;
      const usedAfter = MC.usedSlots() - totalCost;
      spaceOk = usedAfter + outputCount <= C.INVENTORY_SIZE;
    }

    let reason = '';
    if (!canAfford) {
      const missing = costs.filter(c => !c.ok).map(c => `${MC.ITEMS[c.type].name} ×${c.need - c.have}`);
      reason = `缺少 ${missing.join('、')}`;
    } else if (!spaceOk) {
      reason = `背包空间不足，需要 ${outputCount} 个空格`;
    }

    return {
      ok: canAfford && spaceOk,
      canAfford,
      spaceOk,
      costs,
      outputCount,
      reason,
      built: false,
      locked: false
    };
  };

  MC.craftRecipe = function craftRecipe(id) {
    const s = MC.state;
    const recipe = MC.RECIPE_MAP[id];
    if (!recipe) return false;
    const rs = MC.recipeState(recipe);
    if (!rs.ok) {
      if (rs.reason) MC.showToast(rs.reason, 'warn', 'hammer');
      return false;
    }

    for (const [type, need] of Object.entries(recipe.cost)) {
      MC.removeByType(type, need);
    }

    if (recipe.special === 'furnace') {
      const f = s.furnace;
      f.built = true;
      f.anim = 0;
      s.crafts++;
      s.shake = Math.max(s.shake, 3);
      MC.burst(f.x, f.y - 14, 26, ['#9aa0a3', '#6d7275', '#f0a33e', '#c9d1d6'], { speed: 120, life: 0.9, gravity: 150 });
      MC.sound.build();
      MC.showToast('熔炉砌好了！靠近它按 E 放入粗铁与煤炭', 'good', 'furnace');
    } else if (recipe.output) {
      const count = recipe.output.count;
      for (let i = 0; i < count; i++) MC.addItem(recipe.output.type);
      s.crafts += count;
      MC.sound.craft();
      if (recipe.section === 'tools') {
        MC.sound.equip();
        const hint = recipe.output.type;
        MC.showToast(`获得 ${MC.ITEMS[hint].name} ×1，打开背包装备`, 'good', hint);
        if (!s.tipToolsShown) {
          s.tipToolsShown = true;
        }
      } else {
        MC.showToast(`获得 ${MC.ITEMS[recipe.output.type].name} ×${count}`, 'good', recipe.output.type);
      }
    }

    MC.refreshInventoryUI();
    if (s.ui === 'craft') MC.renderCraft();
    if (MC.updateCraftDot) MC.updateCraftDot();
    return true;
  };

  MC.toggleEquipSlot = function toggleEquipSlot(slot) {
    const s = MC.state;
    const item = s.inventory[slot];
    if (!item) return;
    const def = MC.ITEMS[item.type];
    if (!def.tool) return;
    if (s.equipped === slot) {
      s.equipped = -1;
      MC.showToast(`已卸下 ${def.name}`, '', null);
    } else {
      s.equipped = slot;
      MC.sound.equip();
      MC.showToast(`已装备 ${def.name}`, 'good', item.type);
    }
    MC.refreshInventoryUI();
    if (MC.updateEquipUI) MC.updateEquipUI();
    if (s.ui === 'inventory') MC.renderInventory();
  };

  MC.dropSlot = function dropSlot(slot) {
    const s = MC.state;
    const item = s.inventory[slot];
    if (!item) return;
    const def = MC.ITEMS[item.type];
    MC.removeSlot(slot);
    s.dropArmedSlot = null;
    MC.sound.drop();
    MC.showToast(`已丢弃 ${def.name}`, '', null);
    MC.refreshInventoryUI();
    if (MC.updateEquipUI) MC.updateEquipUI();
    if (MC.updateCraftDot) MC.updateCraftDot();
    if (s.ui === 'inventory') MC.renderInventory();
  };

  /** 铁匠铺交易：5 颗钻石换一把火焰附加铁剑。 */
  MC.tradeFlameSword = function tradeFlameSword() {
    const s = MC.state;
    if (!s || !s.started || s.dead) return false;
    if (!MC.isNearShop()) {
      MC.showToast('走到铁匠铺里，靠近铁匠才能交易', 'warn', 'hammer');
      return false;
    }
    if (MC.countItem('diamond') < C.SHOP_PRICE) {
      MC.showToast(`还需要 ${C.SHOP_PRICE - MC.countItem('diamond')} 颗钻石`, 'warn', 'diamond');
      return false;
    }
    MC.removeByType('diamond', C.SHOP_PRICE);
    MC.addItem('flame_sword');
    s.crafts++;
    MC.sound.craft();
    MC.sound.equip();
    MC.showToast('换取火焰附加铁剑 ×1，打开背包装备', 'good', 'flame_sword');
    MC.refreshInventoryUI();
    if (MC.updateEquipUI) MC.updateEquipUI();
    if (MC.updateCraftDot) MC.updateCraftDot();
    if (s.ui === 'trade') MC.renderTrade();
    return true;
  };

  /** 农民交易：1 颗钻石换 6 个面包。 */
  MC.tradeFarmerBread = function tradeFarmerBread(person) {
    const s = MC.state;
    if (!s || !person || !person.farmer || person.dying) return false;
    if (s.dead) return false;
    if (U.dist(s.player.x, s.player.y, person.x, person.y) > C.VILLAGER_RANGE + 12) {
      MC.showToast('走近农民才能换面包', 'warn', 'bread');
      return false;
    }
    if (person.sleeping) {
      MC.showToast('农民已经睡了 · 白天再来换面包', 'warn', 'moon');
      return false;
    }
    if (MC.countItem('diamond') < C.FARMER_BREAD_PRICE) {
      MC.showToast(`需要 ${C.FARMER_BREAD_PRICE} 颗钻石才能换面包`, 'warn', 'diamond');
      return false;
    }
    // 钻石会腾出一个格子，所以先按交易后的容量判断。
    if (MC.freeSlots() + C.FARMER_BREAD_PRICE < C.FARMER_BREAD_YIELD) {
      MC.showToast(`背包空间不足，先腾出 ${C.FARMER_BREAD_YIELD - C.FARMER_BREAD_PRICE} 个空格`, 'warn', 'bag');
      return false;
    }
    MC.removeByType('diamond', C.FARMER_BREAD_PRICE);
    for (let i = 0; i < C.FARMER_BREAD_YIELD; i++) MC.addItem('bread');
    MC.sound.craft();
    MC.sound.pickup();
    MC.addFloater(`面包 ×${C.FARMER_BREAD_YIELD}`, person.x, person.y - 70, '#ffe0a8', 13);
    MC.burst(person.x, person.y - 32, 16, ['#e6b96c', '#f7dc9f', '#b98246', '#fff1c9'], {
      speed: 80, life: 0.7, gravity: 70
    });
    MC.showToast(`用 ${C.FARMER_BREAD_PRICE} 颗钻石换了 ${C.FARMER_BREAD_YIELD} 个面包`, 'good', 'bread');
    MC.refreshInventoryUI();
    if (MC.updateCraftDot) MC.updateCraftDot();
    if (MC.updateEquipUI) MC.updateEquipUI();
    return true;
  };

  /**
   * 死亡时把背包里的所有物品散落在倒下地点。
   * 材料、武器与工具都会掉落，必须亲自回去捡。
   */
  MC.dropItemsOnDeath = function dropItemsOnDeath() {
    const s = MC.state;
    if (!s) return [];
    const originX = s.player.x;
    const originY = s.player.y;
    const dropped = [];
    for (let i = 0; i < s.inventory.length; i++) {
      const item = s.inventory[i];
      if (!item) continue;
      const def = MC.ITEMS[item.type];
      if (!def) continue;
      s.inventory[i] = null;
      if (s.equipped === i) s.equipped = -1;
      const angle = dropped.length * 2.399 + Math.random() * 0.35;
      const dist = 14 + Math.sqrt(dropped.length) * 17;
      let x = originX + Math.cos(angle) * dist;
      let y = originY + Math.sin(angle) * dist * 0.62;
      if (MC.isBlocked(x, y, 8)) {
        x = originX + (dropped.length % 4) * 8 - 12;
        y = originY + Math.floor(dropped.length / 4) * 8 - 8;
      }
      s.drops.push({
        type: item.type,
        x: U.clamp(x, 50, MC.world.w - 50),
        y: U.clamp(y, 60, MC.world.h - 50),
        phase: Math.random() * Math.PI * 2
      });
      dropped.push(item.type);
    }
    s.equipped = -1;
    s.deathDropCount = dropped.length;
    if (dropped.length) {
      MC.sound.drop();
      MC.burst(originX, originY - 20, 16, ['#ffd166', '#d7a25f', '#fff1c6'], {
        speed: 90, life: 0.75, gravity: 120
      });
      MC.addFloater(`掉落 ${dropped.length} 件物品`, originX, originY - 64, '#ffd166', 12);
      MC.refreshInventoryUI();
    }
    return dropped;
  };

  /** 自动拾取脚下的物品；背包满时物品留在地上。 */
  MC.updateDrops = function updateDrops(dt) {
    const s = MC.state;
    if (!s || !s.drops || !s.drops.length) return;
    const p = s.player;
    let picked = false;
    for (let i = s.drops.length - 1; i >= 0; i--) {
      const drop = s.drops[i];
      if (U.dist(p.x, p.y, drop.x, drop.y) > p.r + 22) continue;
      if (MC.freeSlots() <= 0) {
        const now = performance.now();
        if (now - lastDropWarning > 1800) {
          lastDropWarning = now;
          MC.showToast('背包已满，先清出空格再回来捡物品', 'warn', 'bag');
        }
        continue;
      }
      const slot = MC.addItem(drop.type);
      if (slot < 0) continue;
      s.drops.splice(i, 1);
      const def = MC.ITEMS[drop.type];
      MC.sound.pickup();
      MC.addFloater(`+1 ${def.name}`, drop.x, drop.y - 44, '#ffe08a', 12);
      MC.burst(drop.x, drop.y - 12, 8, ['#ffd166', '#fff1c6', '#b8a06a'], {
        speed: 70, life: 0.6, gravity: 60
      });
      MC.showToast(`拾回 ${def.name}`, 'good', drop.type);
      picked = true;
    }
    if (picked) {
      MC.refreshInventoryUI();
      if (s.ui === 'inventory') MC.renderInventory();
    }
  };

  /* Re-render every surface that displays inventory state. */
  MC.refreshInventoryUI = function refreshInventoryUI() {
    if (!MC.state) return;
    if (MC.updateBagUI) MC.updateBagUI();
    if (MC.updateEquipUI) MC.updateEquipUI();
    if (MC.updateCraftDot) MC.updateCraftDot();
  };

  /* =========================================================
     熔炉
     ========================================================= */
  MC.addCoalToFurnace = function addCoalToFurnace() {
    const s = MC.state;
    const f = s.furnace;
    if (!f.built) return false;
    if (MC.countItem('coal') <= 0) {
      MC.showToast('背包里没有煤炭，去矿洞挖一些', 'warn', 'coal');
      return false;
    }
    MC.removeByType('coal', 1);
    f.coalUses += C.COAL_USES;
    MC.sound.craft();
    MC.showToast(`加入煤炭，燃料 +${C.COAL_USES} 次`, 'good', 'coal');
    MC.refreshInventoryUI();
    if (MC.renderFurnace) MC.renderFurnace();
    return true;
  };

  /** 批量装炉：一次放入背包里的粗铁，最多填满炉膛。 */
  MC.loadFurnaceIron = function loadFurnaceIron() {
    const s = MC.state;
    const f = s.furnace;
    if (!f.built) return false;
    const space = C.FURNACE_CAPACITY - f.input;
    if (space <= 0) {
      MC.showToast('熔炉里已经装满了粗铁', 'warn', 'raw-iron');
      return false;
    }
    const raw = MC.countItem('raw_iron');
    if (raw <= 0) {
      MC.showToast('背包里没有粗铁，去矿洞挖铁矿石', 'warn', 'raw-iron');
      return false;
    }
    const count = Math.min(space, raw);
    MC.removeByType('raw_iron', count);
    f.input += count;
    f.active = f.input > 0 && f.coalUses > 0;
    MC.showToast(`放入粗铁 ×${count}${f.active ? '，开始批量烧炼' : '，还需添加煤炭'}`, 'good', 'raw-iron');
    MC.refreshInventoryUI();
    if (MC.renderFurnace) MC.renderFurnace();
    return true;
  };

  MC.takeFurnaceOutput = function takeFurnaceOutput() {
    const s = MC.state;
    const f = s.furnace;
    if (!f.built || f.output <= 0) return false;
    let taken = 0;
    while (f.output > 0) {
      if (MC.addItem('iron_ingot') < 0) break;
      f.output--;
      taken++;
    }
    if (taken > 0) {
      MC.sound.pickup();
      MC.showToast(`全部取出 铁锭 ×${taken}`, 'good', 'iron-ingot');
      MC.refreshInventoryUI();
    }
    if (f.output > 0) MC.showToast('背包已满，铁锭先留在熔炉里', 'warn', 'bag');
    if (MC.renderFurnace) MC.renderFurnace();
    return taken > 0;
  };

  /** 每帧推进烧炼：粗铁与燃料各消耗 1，产出铁锭。 */
  MC.updateFurnace = function updateFurnace(dt) {
    const s = MC.state;
    const f = s.furnace;
    if (!f || !f.built) return;
    if (f.anim < 1) f.anim = Math.min(1, f.anim + dt * 2.2);
    f.active = f.input > 0 && f.coalUses > 0;
    if (!f.active) {
      f.progress = 0;
      return;
    }
    f.progress += dt;
    let produced = 0;
    while (f.input > 0 && f.coalUses > 0 && f.progress >= C.SMELT_TIME) {
      f.progress -= C.SMELT_TIME;
      f.input--;
      f.coalUses--;
      f.output++;
      produced++;
    }
    if (produced > 0) {
      MC.sound.craft();
      if (s.ui === 'furnace' && MC.renderFurnace) MC.renderFurnace();
    }
    if (f.input <= 0 || f.coalUses <= 0) {
      f.progress = 0;
      f.active = false;
    }
  };
})();
