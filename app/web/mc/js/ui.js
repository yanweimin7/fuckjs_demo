(function () {
  'use strict';
  const MC = window.MC;
  const U = MC.U;
  const D = MC.DOM;
  const C = MC.CONST;

  const cache = {
    health: -1,
    phase: '',
    timer: '',
    bag: -1,
    craftDot: null,
    actionKey: '',
    zombieCount: -1,
    nightClass: null,
    cooldownPct: -1
  };
  let announceTimer = null;
  let damageTimer = null;
  let lastContextCheck = 0;

  MC.resetUICache = function resetUICache() {
    cache.health = -1;
    cache.phase = '';
    cache.timer = '';
    cache.bag = -1;
    cache.craftDot = null;
    cache.actionKey = '';
    cache.zombieCount = -1;
    cache.nightClass = null;
    cache.cooldownPct = -1;
    MC.updateHUD(0);
    MC.updateHealthUI();
    MC.updateEquipUI();
    MC.updateBagUI();
    MC.updateCraftDot();
  };

  MC.updateHealthUI = function updateHealthUI() {
    const s = MC.state;
    if (!s) return;
    const hp = Math.max(0, Math.round(s.health));
    if (hp === cache.health) return;
    cache.health = hp;
    let html = '';
    for (let i = 0; i < 10; i++) {
      const v = hp - i * 2;
      const sym = v >= 2 ? 'heart' : v === 1 ? 'heart-half' : 'heart-empty';
      html += `<svg class="heart${v <= 0 ? ' lost' : ''}" aria-hidden="true"><use href="#sym-${sym}"></use></svg>`;
    }
    D.hearts.innerHTML = html;
    D.healthText.innerHTML = `${hp} <em>/ ${s.maxHealth}</em>`;
  };

  MC.updateEquipUI = function updateEquipUI() {
    const eq = MC.getEquipped();
    if (!eq) {
      D.equipChip.classList.add('is-empty');
      D.equipName.textContent = '空手';
      U.setUse(D.equipChip.querySelector('svg'), 'fist');
      return;
    }
    D.equipChip.classList.remove('is-empty');
    D.equipName.textContent = eq.def.name;
    const use = D.equipChip.querySelector('use');
    if (use) use.setAttribute('href', `#sym-${eq.def.icon}`);
  };

  MC.updateBagUI = function updateBagUI() {
    const s = MC.state;
    if (!s) return;
    const n = MC.usedSlots();
    if (n !== cache.bag) {
      cache.bag = n;
      D.bagBadge.textContent = String(n);
      D.bagBtn.setAttribute('aria-label', `打开背包，已使用 ${n} / ${C.INVENTORY_SIZE} 格`);
    }
  };

  MC.updateCraftDot = function updateCraftDot() {
    const s = MC.state;
    if (!s || !MC.recipeState) return;
    let show = false;
    if (MC.isNearBench()) {
      show = ['pickaxe', 'sword', 'axe', 'stone_pickaxe', 'stone_sword', 'stone_axe', 'iron_pickaxe', 'iron_sword', 'iron_axe']
        .some(id => MC.recipeState(MC.RECIPE_MAP[id]).ok);
    }
    if (show !== cache.craftDot) {
      cache.craftDot = show;
      D.craftDot.hidden = !show;
    }
  };

  MC.updateHUD = function updateHUD() {
    const s = MC.state;
    if (!s) return;
    const isNight = s.phase === 'night';
    if (cache.nightClass !== isNight) {
      cache.nightClass = isNight;
      document.body.classList.toggle('is-night', isNight);
      U.setUse(D.phaseIcon, isNight ? 'moon' : 'sun');
      D.phaseName.textContent = isNight ? '夜晚' : '白天';
      D.phaseSmall.textContent = isNight ? '危险' : '生存';
      D.zombiePill.hidden = !isNight;
    }
    D.dayName.textContent = `第 ${s.day} 天`;

    const duration = isNight ? C.NIGHT_DURATION : C.DAY_DURATION;
    const remaining = Math.max(0, duration - s.phaseTime);
    const text = U.formatTime(remaining);
    if (text !== cache.timer) {
      cache.timer = text;
      D.timerText.textContent = text;
      D.timerBar.style.width = `${(remaining / duration) * 100}%`;
      const clockCard = D.timerText.closest('.clock-card');
      if (clockCard) clockCard.classList.toggle('warning', remaining <= 30);
    } else {
      D.timerBar.style.width = `${(remaining / duration) * 100}%`;
    }

    const activeZ = s.zombies.filter(z => !z.dying && !z.fading).length;
    if (activeZ !== cache.zombieCount) {
      cache.zombieCount = activeZ;
      D.zombieCount.textContent = String(activeZ);
      D.zombiePill.classList.toggle('visible', activeZ > 0 && isNight);
    }
    if (!isNight) D.zombiePill.classList.remove('visible');

    const now = performance.now();
    if (now - lastContextCheck > 100) {
      lastContextCheck = now;
      MC.updateActionUI();
    }
    if (s.actionMax > 0) {
      const pct = Math.round((s.actionCd / s.actionMax) * 100);
      if (pct !== cache.cooldownPct) {
        cache.cooldownPct = pct;
        D.actionCooldown.style.height = `${pct}%`;
        D.actionBtn.classList.toggle('cooling', pct > 0);
      }
    }
  };

  MC.updateActionUI = function updateActionUI() {
    const s = MC.state;
    if (!s) return;
    const target = MC.getInteraction ? MC.getInteraction() : null;
    const kind = target ? target.kind : 'none';
    const eq = MC.getEquipped();
    const def = eq ? eq.def : null;
    const toolKey = def ? `${def.kind}:${def.material}` : 'hand';
    const mineDepth = s.mine ? Math.min(s.mine.depth, C.MINE_STONE_DEPTH) : 0;
    const stoneFound = !!(s.mine && s.mine.depth >= C.MINE_STONE_DEPTH);
    const targetType = target && target.target && target.target.type ? target.target.type : '';
    const golemHp = kind === 'golem' && target.target ? Math.ceil(target.target.hp) : '';
    const shopDiamonds = kind === 'shop' ? MC.countItem('diamond') : '';
    const breadCount = kind === 'villager' ? MC.countItem('bread') : '';
    const villagerDiamonds = kind === 'villager' ? MC.countItem('diamond') : '';
    const villagerAsleep = kind === 'villager' && target.target ? (target.target.sleeping ? 1 : 0) : '';
    const villagerFed = kind === 'villager' && target.target ? (target.target.fed ? 1 : 0) : '';
    const farmGrowth = kind === 'farm' ? (target.target.growth || 0) : '';
    const key = `${kind}|${targetType}|${toolKey}|${mineDepth}|${stoneFound}|${s.hasWorkbench}|${s.furnace.built}|${s.furnace.active}|${s.phase}|${golemHp}|${shopDiamonds}|${breadCount}|${villagerDiamonds}|${villagerAsleep}|${villagerFed}|${farmGrowth}`;
    if (key === cache.actionKey) return;
    cache.actionKey = key;

    let icon = 'fist';
    let label = '挥击';
    let copy = '靠近树木、矿坑、矿石、熔炉、铁匠、铁傀儡、村民、麦田或小屋的床';
    if (kind === 'zombie') {
      icon = 'sword';
      label = '攻击';
      copy = `造成 ${def ? def.attack : 2} 点伤害`;
    } else if (kind === 'shop') {
      icon = 'flame-sword';
      label = '与铁匠交易';
      copy = `5 颗钻石 → 火焰附加铁剑 · 背包 ${MC.countItem('diamond')}/${C.SHOP_PRICE}`;
    } else if (kind === 'golem') {
      icon = 'sword';
      label = '攻击铁傀儡';
      copy = `铁傀儡 ${Math.ceil(target.target.hp)}/${target.target.maxHp} 生命 · 反击会激怒守卫`;
    } else if (kind === 'villager') {
      const canFeedFarmer = !target.target.farmer || !target.target.fed;
      if (MC.countItem('bread') > 0 && canFeedFarmer) {
        icon = 'bread';
        label = '喂面包';
        if (target.target.sleeping) copy = '村民已经睡了 · 白天再来喂面包';
        else if (target.target.courting) copy = '这位村民正忙着组建家庭';
        else if (target.target.fed) copy = '已经吃过面包了 · 换一位村民';
        else copy = '给村民 1 个面包 · 再喂另一位就能组成家庭';
      } else if (target.target.farmer) {
        icon = 'bread';
        label = '交易面包';
        const diamonds = MC.countItem('diamond');
        if (target.target.sleeping) {
          copy = '农民正在睡觉 · 白天再来换面包';
        } else if (diamonds < C.FARMER_BREAD_PRICE) {
          copy = `需要 ${C.FARMER_BREAD_PRICE} 颗钻石 · 1 颗钻石换 ${C.FARMER_BREAD_YIELD} 个面包`;
        } else {
          copy = `1 颗钻石 → ${C.FARMER_BREAD_YIELD} 个面包 · 背包钻石 ${diamonds} 颗`;
        }
      } else {
        icon = 'sword';
        label = '攻击村民';
        copy = '村民 20 点生命 · 攻击会激怒铁傀儡';
      }
    } else if (kind === 'farm') {
      icon = 'wheat';
      const growth = target.target.growth || 0;
      if (growth >= C.FARM_GROW_DAYS) {
        label = '收割小麦';
        copy = `成熟麦田 · 收获 ${C.FARM_HARVEST_WHEAT} 个小麦（2 个小麦 = 1 个面包）`;
      } else {
        label = '农田生长中';
        copy = `第 ${growth}/${C.FARM_GROW_DAYS} 天 · 两位农民在照料`;
      }
    } else if (kind === 'tree') {
      if (def && def.canChop === false) {
        icon = 'sword';
        label = '无法砍树';
        copy = '剑不能砍树，换用斧头、镐或空手';
      } else {
        icon = def ? def.icon : 'axe';
        label = '砍树';
        copy = `${def ? def.name : '空手'} · 约 ${MC.getChopTime(def)} 秒伐倒`;
      }
    } else if (kind === 'mine') {
      icon = def && def.kind === 'pickaxe' ? def.icon : 'pickaxe';
      if (!def || def.kind !== 'pickaxe' || def.canMine === false) {
        label = '需要镐子';
        copy = '装备木镐或石镐后才能向下挖掘';
      } else if (stoneFound) {
        label = '挖石头';
        copy = '石头层 · 每次挖掘获得 1 块石头';
      } else {
        label = '向下挖';
        copy = `已挖 ${s.mine.depth}/${C.MINE_STONE_DEPTH} 格 · 还差 ${C.MINE_STONE_DEPTH - s.mine.depth} 格见石`;
      }
    } else if (kind === 'ore') {
      const isCoal = target.target.type === 'coal';
      icon = def && def.kind === 'pickaxe' ? def.icon : 'pickaxe';
      if (!def || def.kind !== 'pickaxe' || def.canMine === false) {
        label = '需要镐子';
        copy = '装备镐子才能开采矿石';
      } else {
        label = isCoal ? '挖煤矿' : '挖铁矿';
        copy = isCoal ? '产出煤炭 · 熔炉燃料' : '产出粗铁 · 放进熔炉烧成铁锭';
      }
    } else if (kind === 'workbench') {
      icon = 'bench';
      label = '工作台';
      copy = '制作木制、石制与铁制武器';
    } else if (kind === 'furnace') {
      icon = 'furnace';
      label = '熔炉';
      copy = s.furnace.active
        ? '正在烧炼粗铁'
        : s.furnace.coalUses > 0 ? '放入粗铁开始烧炼' : '需要煤炭点火';
    } else if (kind === 'bed') {
      icon = 'bed';
      if (s.phase === 'night') {
        label = '睡到天亮';
        copy = '跳过今晚 · 恢复全部生命';
      } else {
        label = '床铺';
        copy = '夜里回到小屋床边，可以睡到天亮';
      }
    }
    U.setUse(D.actionIcon, icon);
    D.actionLabel.textContent = label;
    D.contextCopy.textContent = copy;
    D.actionBtn.setAttribute('aria-label', label);
  };

  MC.showToast = function showToast(text, kind = '', icon = null) {
    const root = D.toastRoot;
    if (!root) return;
    while (root.children.length >= 4) root.firstElementChild.remove();
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    let glyph = '';
    if (icon) {
      if (MC.ITEMS[icon]) glyph = U.itemSvg(icon, 'toast-icon');
      else glyph = U.iconSvg(icon, 'toast-icon');
    } else {
      glyph = U.iconSvg('spark', 'toast-icon');
    }
    el.innerHTML = `${glyph}<span>${text}</span>`;
    root.appendChild(el);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 260);
    }, 2700);
  };

  MC.showAnnouncement = function showAnnouncement(kicker, title, sub, variant = '', duration = 4000) {
    const a = D.announcement;
    if (!a) return;
    clearTimeout(announceTimer);
    D.announceKicker.textContent = kicker;
    D.announceTitle.textContent = title;
    D.announceSub.textContent = sub;
    a.className = `announcement show${variant ? ' ' + variant : ''}`;
    announceTimer = setTimeout(() => {
      a.classList.remove('show');
    }, duration);
  };

  MC.hideAnnouncement = function hideAnnouncement() {
    clearTimeout(announceTimer);
    D.announcement.classList.remove('show');
  };

  MC.flashDamage = function flashDamage() {
    const el = D.damageFlash;
    clearTimeout(damageTimer);
    el.classList.add('active');
    damageTimer = setTimeout(() => el.classList.remove('active'), 80);
  };

  MC.showPauseScreen = function showPauseScreen() {
    MC.state.manualPaused = true;
    if (MC.releaseInputs) MC.releaseInputs();
    D.pauseScreen.hidden = false;
    D.pauseScreen.setAttribute('aria-hidden', 'false');
  };

  MC.hidePauseScreen = function hidePauseScreen() {
    MC.state.manualPaused = false;
    D.pauseScreen.hidden = true;
    D.pauseScreen.setAttribute('aria-hidden', 'true');
  };

  MC.showDeathScreen = function showDeathScreen() {
    const s = MC.state;
    if (!s || !s.dead || s.deathShown) return;
    s.deathShown = true;
    s.running = false;
    if (MC.releaseInputs) MC.releaseInputs();
    MC.closeAllUI && MC.closeAllUI();
    D.deathDays.textContent = String(s.day);
    D.deathKills.textContent = String(s.kills);
    D.deathCrafts.textContent = String(s.crafts);
    const lines = s.day >= 3
      ? `你在这片平原上撑过了 ${s.day} 天。夜色依旧漫长，但你已经比昨天走得更远。`
      : s.kills > 0
        ? `你击退了 ${s.kills} 只僵尸，但黑暗最终还是吞没了营地。`
        : '第一夜比想象中更冷。下一次，记得先做一把木剑。';
    D.deathSummary.textContent = lines;
    if (D.deathDropNote) {
      const dropCount = s.deathDropCount || 0;
      D.deathDropNote.hidden = dropCount <= 0;
      D.deathDropNote.textContent = dropCount > 0
        ? `${dropCount} 件物品散落在你倒下的地方，回去靠近它们才能捡回。`
        : '';
    }
    D.deathScreen.hidden = false;
    D.deathScreen.setAttribute('aria-hidden', 'false');
  };
})();
