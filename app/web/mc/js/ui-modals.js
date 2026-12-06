(function () {
  'use strict';
  const MC = window.MC;
  const U = MC.U;
  const D = MC.DOM;
  const C = MC.CONST;
  let dropTimer = null;

  const anyIcon = (name, cls = '') => {
    if (MC.ITEMS[name]) return U.itemSvg(name, cls);
    return U.iconSvg(name, `item-svg ${cls}`.trim());
  };

  MC.openModal = function openModal(name, opts = {}) {
    const s = MC.state;
    if (!s || !s.started || s.dead || s.manualPaused) return;
    if (s.ui === name) {
      MC.closeModal();
      return;
    }
    MC.closeModal(true);
    s.ui = name;
    if (name === 'craft') {
      s.craftAtBench = !!(opts.atBench && MC.isNearBench());
    }
    if (MC.releaseInputs) MC.releaseInputs();
    MC.sound.ui();
    const map = { inventory: D.inventoryModal, craft: D.craftModal, furnace: D.furnaceModal, trade: D.tradeModal, help: D.helpModal };
    for (const [key, el] of Object.entries(map)) {
      el.hidden = key !== name;
      el.setAttribute('aria-hidden', key === name ? 'false' : 'true');
    }
    document.body.classList.add('modal-open');
    if (name === 'inventory') {
      s.selectedSlot = s.equipped >= 0 && s.inventory[s.equipped]
        ? s.equipped
        : s.inventory.findIndex(item => !!item);
      if (s.selectedSlot < 0) s.selectedSlot = null;
      s.dropArmedSlot = null;
      MC.renderInventory();
    } else if (name === 'craft') {
      MC.renderCraft();
    } else if (name === 'furnace') {
      MC.renderFurnace();
    } else if (name === 'trade') {
      MC.renderTrade();
    }
  };

  MC.openTrade = function openTrade() {
    if (!MC.isNearShop()) {
      MC.showToast('走到铁匠铺里，靠近铁匠才能交易', 'warn', 'hammer');
      return;
    }
    MC.openModal('trade');
  };

  MC.openFurnace = function openFurnace() {
    if (!MC.isNearFurnace()) {
      MC.showToast('走到熔炉旁才能使用', 'warn', 'furnace');
      return;
    }
    MC.openModal('furnace');
  };

  MC.openCraft = function openCraft(focusTools = false) {
    const s = MC.state;
    if (!s) return;
    // 只有从工作台打开时才展示武器配方。角落「制作」按钮始终是手工制作。
    MC.openModal('craft', { atBench: !!focusTools });
    if (s.craftAtBench && s.ui === 'craft') {
      requestAnimationFrame(() => {
        const section = D.craftContent.querySelector('.craft-section.tools');
        if (section) section.scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
    }
  };

  MC.closeModal = function closeModal(silent = false) {
    const s = MC.state;
    if (!s || !s.ui) return;
    s.ui = null;
    s.craftAtBench = false;
    clearTimeout(dropTimer);
    s.dropArmedSlot = null;
    s.selectedSlot = null;
    D.inventoryModal.hidden = true;
    D.inventoryModal.setAttribute('aria-hidden', 'true');
    D.craftModal.hidden = true;
    D.craftModal.setAttribute('aria-hidden', 'true');
    D.furnaceModal.hidden = true;
    D.furnaceModal.setAttribute('aria-hidden', 'true');
    D.tradeModal.hidden = true;
    D.tradeModal.setAttribute('aria-hidden', 'true');
    D.helpModal.hidden = true;
    D.helpModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (!silent) MC.sound.ui();
  };

  MC.closeAllUI = function closeAllUI() {
    MC.closeModal(true);
  };

  MC.renderInventory = function renderInventory() {
    const s = MC.state;
    if (!s) return;
    D.inventoryCount.textContent = `${MC.usedSlots()} / ${C.INVENTORY_SIZE}`;
    let html = '';
    for (let i = 0; i < C.INVENTORY_SIZE; i++) {
      const item = s.inventory[i];
      if (!item) {
        html += '<div class="inv-slot empty" aria-hidden="true"></div>';
        continue;
      }
      const def = MC.ITEMS[item.type];
      const selected = s.selectedSlot === i;
      const equipped = s.equipped === i;
      html += `<button type="button" class="inv-slot has-item${selected ? ' selected' : ''}${equipped ? ' equipped' : ''}" data-slot="${i}" aria-label="${def.name}${equipped ? '，已装备' : ''}，第 ${i + 1} 格">
        ${U.itemSvg(item.type)}
      </button>`;
    }
    D.inventoryGrid.innerHTML = html;
    D.itemDetail.innerHTML = renderItemDetail(s);
  };

  function renderItemDetail(s) {
    if (s.selectedSlot == null || !s.inventory[s.selectedSlot]) {
      return `<div class="detail-empty">
        <div class="detail-empty-icon">${U.iconSvg('bag')}</div>
        <strong>选择一件物品</strong>
        <p>背包有 32 个格子，每个格子只能存放 1 件物品。</p>
      </div>`;
    }
    const slot = s.selectedSlot;
    const item = s.inventory[slot];
    const def = MC.ITEMS[item.type];
    const equipped = s.equipped === slot;
    const isTool = !!def.tool;
    const armed = s.dropArmedSlot === slot;
    const statHtml = isTool
      ? `<div class="stat-pill"><b>${def.attack}</b><span>攻击</span></div>
         ${def.fire ? `<div class="stat-pill"><b>${def.fire}s</b><span>灼烧</span></div>` : ''}
         <div class="stat-pill"><b>×${def.treePower}</b><span>伐木</span></div>
         <div class="stat-pill"><b>${equipped ? '已装' : '待装'}</b><span>状态</span></div>`
      : `<div class="stat-pill"><b>×1</b><span>数量</span></div>
         <div class="stat-pill"><b>1 格</b><span>占用</span></div>
         <div class="stat-pill"><b>${def.tag === '基础材料' ? '材料' : '物品'}</b><span>类别</span></div>`;
    return `<div class="detail-top">
        <div class="detail-icon">${U.itemSvg(item.type)}</div>
        <div class="detail-title">
          <h3>${def.name}</h3>
          <span class="detail-tag${isTool ? ' tool' : ''}">${equipped ? '已装备' : def.tag}</span>
        </div>
      </div>
      <p class="detail-desc">${def.desc}</p>
      <div class="detail-stats">${statHtml}</div>
      <div class="detail-actions">
        ${isTool ? `<button type="button" class="small-btn ${equipped ? 'ghost' : 'primary'}" data-item-action="equip">${equipped ? '卸下工具' : '装备工具'}</button>` : ''}
        <button type="button" class="small-btn ${armed ? 'confirm' : 'danger-ghost'}" data-item-action="drop">${armed ? '再次点击确认丢弃' : '丢弃'}</button>
      </div>`;
  }

  MC.armDrop = function armDrop() {
    const s = MC.state;
    if (s.selectedSlot == null) return;
    const slot = s.selectedSlot;
    if (s.dropArmedSlot === slot) {
      clearTimeout(dropTimer);
      MC.dropSlot(slot);
      MC.renderInventory();
      return;
    }
    s.dropArmedSlot = slot;
    clearTimeout(dropTimer);
    dropTimer = setTimeout(() => {
      if (MC.state && MC.state.dropArmedSlot === slot) {
        MC.state.dropArmedSlot = null;
        if (MC.state.ui === 'inventory') MC.renderInventory();
      }
    }, 2600);
    MC.renderInventory();
  };

  MC.renderCraft = function renderCraft() {
    const s = MC.state;
    if (!s) return;
    const atBench = !!s.craftAtBench && MC.isNearBench();
    D.workbenchStatus.textContent = atBench ? '工作台制作' : '手工制作';

    let banner;
    if (atBench) {
      banner = `<div class="workbench-banner built">
          <div class="wb-left">
            <div class="wb-icon">${U.iconSvg('bench')}</div>
            <div class="wb-copy">
              <strong>工作台已就位</strong>
              <span>木制、石制、铁制与钻石制武器配方已解锁。铁制武器需要 2 块铁锭 + 1 根木棍，钻石武器需要 2 颗钻石 + 1 根木棍。</span>
            </div>
          </div>
          <span class="wb-link">${U.iconSvg('spark')} 武器已解锁</span>
        </div>`;
    } else {
      banner = `<div class="workbench-banner">
          <div class="wb-left">
            <div class="wb-icon">${U.iconSvg('bench')}</div>
            <div class="wb-copy">
              <strong>武器需要工作台</strong>
              <span>「制作」负责木板、木棍、面包和熔炉。走进小屋，靠近工作台按 E 或动作按钮，才能制作木、石、铁与钻石武器。</span>
            </div>
          </div>
          <span class="wb-link">${U.iconSvg('arrow')} 靠近工作台</span>
        </div>`;
    }

    const basic = MC.RECIPES.filter(r => r.section === 'basic' && !(r.special === 'furnace' && s.furnace.built));
    const woodTools = MC.RECIPES.filter(r => r.section === 'tools' && r.tier === 'wood');
    const stoneTools = MC.RECIPES.filter(r => r.section === 'tools' && r.tier === 'stone');
    const ironTools = MC.RECIPES.filter(r => r.section === 'tools' && r.tier === 'iron');
    const diamondTools = MC.RECIPES.filter(r => r.section === 'tools' && r.tier === 'diamond');
    const basicSection = `<div class="craft-section">
        <div class="section-head">
          <div class="section-title-wrap"><span class="section-index">01</span><h3 class="section-title">手工制作</h3></div>
          <span class="section-sub">无需工作台 · 随时可以制作</span>
        </div>
        <div class="recipe-grid">${basic.map(recipeCard).join('')}</div>
      </div>`;

    if (!atBench) {
      D.craftContent.innerHTML = `${banner}${basicSection}
        <div class="craft-section tools">
          <div class="section-head">
            <div class="section-title-wrap"><span class="section-index">02</span><h3 class="section-title">工作台武器</h3></div>
            <span class="lock-note">${U.iconSvg('lock')} 需要靠近工作台</span>
          </div>
          <div class="craft-tip">
            ${U.iconSvg('sword')}
            <p>木制、石制、铁制与钻石制武器都只能在小屋的工作台旁制作。铁制武器需要先把粗铁放进熔炉烧成铁锭；钻石武器则需要到天然矿洞里开采钻石。</p>
          </div>
        </div>`;
      return;
    }

    const woodSection = `<div class="craft-section tools">
        <div class="section-head">
          <div class="section-title-wrap"><span class="section-index">02</span><h3 class="section-title">木制武器</h3></div>
          <span class="section-sub">工作台 · 木板 + 木棍</span>
        </div>
        <div class="recipe-grid">${woodTools.map(recipeCard).join('')}</div>
      </div>`;
    const stoneSection = `<div class="craft-section tools">
        <div class="section-head">
          <div class="section-title-wrap"><span class="section-index">03</span><h3 class="section-title">石制武器</h3></div>
          <span class="section-sub">工作台 · 石头 + 木棍</span>
        </div>
        <div class="recipe-grid">${stoneTools.map(recipeCard).join('')}</div>
      </div>`;
    const ironSection = `<div class="craft-section tools">
        <div class="section-head">
          <div class="section-title-wrap"><span class="section-index">04</span><h3 class="section-title">铁制武器</h3></div>
          <span class="section-sub">工作台 · 铁锭 + 木棍</span>
        </div>
        <div class="recipe-grid">${ironTools.map(recipeCard).join('')}</div>
      </div>`;
    const diamondSection = `<div class="craft-section tools">
        <div class="section-head">
          <div class="section-title-wrap"><span class="section-index">05</span><h3 class="section-title">钻石武器</h3></div>
          <span class="section-sub">工作台 · 钻石 + 木棍</span>
        </div>
        <div class="recipe-grid">${diamondTools.map(recipeCard).join('')}</div>
      </div>`;
    D.craftContent.innerHTML = `${banner}${basicSection}${woodSection}${stoneSection}${ironSection}${diamondSection}`;
  };

  function recipeCard(recipe) {
    const rs = MC.recipeState(recipe);
    const locked = rs.locked;
    const available = rs.ok;
    const classes = ['recipe-card'];
    if (locked) classes.push('locked');
    if (available) classes.push('available');
    const reqs = Object.entries(recipe.cost).map(([type, need]) => {
      const have = MC.countItem(type);
      const ok = have >= need;
      return `<span class="req ${ok ? 'ok' : 'missing'}">${U.itemSvg(type)}<b>${MC.ITEMS[type].name}</b><span class="req-count">${have}/${need}</span></span>`;
    }).join('');
    const reqList = `${reqs}${recipe.output ? `<span class="req-arrow">→</span><span class="req ok">${anyIcon(recipe.output.type)}<b>×${recipe.output.count}</b></span>` : ''}`;
    let reason = '';
    let reasonClass = '';
    if (locked) {
      reason = '需要靠近工作台';
    } else if (rs.ok) {
      reason = '材料齐备';
      reasonClass = ' ok';
    } else {
      reason = rs.reason || '暂时无法制作';
    }
    let btnLabel = '制作';
    if (recipe.special === 'furnace') btnLabel = '建造';
    if (locked) btnLabel = '未解锁';
    const disabled = !rs.ok;
    return `<article class="${classes.join(' ')}">
      <div class="recipe-card-top">
        <div class="recipe-icon">${anyIcon(recipe.icon)}</div>
        <div class="recipe-name">
          <h4>${recipe.name}${available ? '<span class="recipe-badge">可制作</span>' : ''}</h4>
          <p>${recipe.blurb}</p>
        </div>
      </div>
      <div class="req-list">${reqList}</div>
      <div class="craft-bottom">
        <span class="craft-reason${reasonClass}">${reason}</span>
        <button type="button" class="craft-btn" data-craft="${recipe.id}" ${disabled ? 'disabled' : ''}>${btnLabel}</button>
      </div>
    </article>`;
  }

  /* =========================================================
     铁匠铺交易
     ========================================================= */
  MC.renderTrade = function renderTrade() {
    if (!D.tradeBody) return;
    const diamonds = MC.countItem('diamond');
    const can = diamonds >= C.SHOP_PRICE;
    D.tradeBody.innerHTML = `
      <div class="furnace-hero${can ? ' active' : ''}">
        <div class="furnace-visual">${U.itemSvg('flame_sword', 'furnace-icon')}</div>
        <div class="furnace-hero-copy">
          <strong>火焰附加铁剑</strong>
          <span>铁匠的手艺：攻击 6 点，命中后点燃目标 5 秒，每秒额外造成 1 点灼烧伤害。</span>
        </div>
      </div>
      <div class="furnace-stats">
        <div><span>背包钻石</span><b>${diamonds} / ${C.SHOP_PRICE}</b></div>
        <div><span>攻击伤害</span><b>6 点</b></div>
        <div><span>灼烧</span><b>5 秒 · 5 点</b></div>
      </div>
      <div class="furnace-actions" style="grid-template-columns:1fr">
        <button type="button" class="furnace-btn primary" data-trade="flame" ${can ? '' : 'disabled'}>
          ${U.itemSvg('diamond')}<span>${can ? `用 ${C.SHOP_PRICE} 颗钻石换取` : `钻石不足（${diamonds}/${C.SHOP_PRICE}）`}<small>兑换后直接放进背包</small></span>
        </button>
      </div>
      <p class="furnace-note">钻石藏在天然矿洞的蓝色矿石里，用镐子开采。火焰附加的铁剑每次命中都会让目标持续燃烧，适合对付成群的僵尸。</p>`;
  };

  /* =========================================================
     熔炉
     ========================================================= */
  let furnaceUiTimer = 0;

  MC.renderFurnace = function renderFurnace() {
    const s = MC.state;
    if (!s || !D.furnaceBody) return;
    const f = s.furnace;
    const coal = MC.countItem('coal');
    const raw = MC.countItem('raw_iron');
    const pct = f.active ? Math.min(100, (f.progress / C.SMELT_TIME) * 100) : 0;
    const status = f.active
      ? `正在烧炼 · 队列 ${f.input} 块 · 剩 ${Math.ceil(C.SMELT_TIME - f.progress)} 秒`
      : f.input > 0 && f.coalUses <= 0
        ? '需要煤炭'
        : f.output > 0
          ? '可以取出铁锭'
          : '待机';
    D.furnaceBody.innerHTML = `
      <div class="furnace-hero${f.active ? ' active' : ''}">
        <div class="furnace-visual">${U.iconSvg('furnace', 'furnace-icon')}</div>
        <div class="furnace-hero-copy">
          <strong>${status}</strong>
          <span>1 颗煤炭可烧炼 ${C.COAL_USES} 次，每次把 1 块粗铁烧成 1 块铁锭。</span>
        </div>
      </div>
      <div class="furnace-stats">
        <div><span>剩余燃料</span><b>${f.coalUses} 次</b></div>
        <div><span>炉中粗铁</span><b>${f.input} 块</b></div>
        <div><span>已烧铁锭</span><b>${f.output} 块</b></div>
      </div>
      <div class="furnace-progress"><i style="width:${pct.toFixed(1)}%"></i></div>
      <div class="furnace-actions">
        <button type="button" class="furnace-btn" data-furnace-action="coal" ${coal > 0 ? '' : 'disabled'}>
          ${U.itemSvg('coal')}<span>放入煤炭<small>背包 ${coal}</small></span>
        </button>
        <button type="button" class="furnace-btn" data-furnace-action="iron" ${raw > 0 && f.input < C.FURNACE_CAPACITY ? '' : 'disabled'}>
          ${U.itemSvg('raw_iron')}<span>批量装炉<small>背包 ${raw} · 炉内 ${f.input}/${C.FURNACE_CAPACITY}</small></span>
        </button>
        <button type="button" class="furnace-btn primary" data-furnace-action="take" ${f.output > 0 ? '' : 'disabled'}>
          ${U.itemSvg('iron_ingot')}<span>全部取出<small>炉内 ${f.output}</small></span>
        </button>
      </div>
      <p class="furnace-note">「批量装炉」会一次放入最多 ${C.FURNACE_CAPACITY} 块粗铁，按顺序自动烧炼；「全部取出」收走炉内所有铁锭。铁锭在背包里占 1 个格子。</p>`;
  };

  /** 烧炼过程中定期刷新面板，让进度条与数字保持同步。 */
  MC.updateFurnaceUI = function updateFurnaceUI(dt) {
    if (!MC.state || MC.state.ui !== 'furnace') return;
    furnaceUiTimer -= dt;
    if (furnaceUiTimer <= 0) {
      furnaceUiTimer = 0.25;
      MC.renderFurnace();
    }
  };
})();
