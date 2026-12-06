(function () {
  'use strict';
  const MC = window.MC;
  const D = MC.DOM;
  const U = MC.U;
  const C = MC.CONST;

  MC.input = { jx: 0, jy: 0, keys: new Set() };
  let joystickPointer = null;
  let lastTime = 0;
  let frameCount = 0;

  function hideScreens() {
    D.startScreen.hidden = true;
    D.startScreen.setAttribute('aria-hidden', 'true');
    D.pauseScreen.hidden = true;
    D.pauseScreen.setAttribute('aria-hidden', 'true');
    D.deathScreen.hidden = true;
    D.deathScreen.setAttribute('aria-hidden', 'true');
  }

  function clearTransientUI() {
    D.toastRoot.innerHTML = '';
    MC.hideAnnouncement();
    D.damageFlash.classList.remove('active');
    D.inventoryModal.hidden = true;
    D.craftModal.hidden = true;
    D.furnaceModal.hidden = true;
    D.tradeModal.hidden = true;
    D.helpModal.hidden = true;
    document.body.classList.remove('is-night', 'modal-open', 'title-mode');
  }

  function resetJoystickUI() {
    if (joystickPointer != null) {
      try { D.joystick.releasePointerCapture(joystickPointer); } catch (_) {}
      joystickPointer = null;
    }
    MC.input.jx = 0;
    MC.input.jy = 0;
    D.joystick.classList.remove('active');
    D.joystickKnob.style.transform = '';
  }

  MC.releaseInputs = function releaseInputs() {
    MC.input.keys.clear();
    if (MC.state) MC.state.actionHeld = false;
    D.actionBtn.classList.remove('pressed');
    resetJoystickUI();
  };

  function armRun(announce) {
    const s = MC.state;
    s.started = true;
    s.running = true;
    s.dead = false;
    s.deathShown = false;
    s.manualPaused = false;
    hideScreens();
    clearTransientUI();
    document.body.classList.remove('title-mode');
    MC.sound.init();
    MC.sound.resume();
    MC.sound.start();
    MC.releaseInputs();
    MC.resetUICache();
    if (announce) {
      MC.showAnnouncement(
        'DAY 1 · 05:00',
        '第 1 天',
        '靠近树木收集木头，天黑前做好一把武器。',
        'dawn',
        4300
      );
    }
    MC.updateHUD(0);
  }

  function resetWorld() {
    MC.closeAllUI();
    MC.releaseInputs();
    MC.sound.resume();
    clearTransientUI();
    hideScreens();
    MC.state = MC.createState();
    MC.buildWorld();
    MC.resizeCanvas();
    MC.resetUICache();
    MC.updateHUD(0);
    lastTime = performance.now();
  }

  function startFromTitle() {
    if (MC.state.started) return;
    D.startBtn.blur();
    armRun(true);
  }

  function restartGame() {
    D.deathScreen.hidden = true;
    D.pauseScreen.hidden = true;
    resetWorld();
    armRun(true);
    MC.updateHUD(0);
  }

  function respawnGame() {
    const s = MC.state;
    if (!s || !s.dead) return;
    hideScreens();
    MC.closeAllUI && MC.closeAllUI();
    MC.releaseInputs();
    clearTransientUI();
    document.body.classList.remove('title-mode');
    MC.sound.resume();
    MC.respawnInHouse();
    MC.resetUICache();
    MC.updateHUD(0);
    lastTime = performance.now();
  }

  function togglePause() {
    const s = MC.state;
    if (!s || !s.started || s.dead) return;
    if (s.ui) {
      MC.closeModal();
      return;
    }
    if (s.manualPaused) {
      MC.hidePauseScreen();
      MC.sound.ui();
      MC.releaseInputs();
    } else {
      MC.showPauseScreen();
      MC.sound.ui();
    }
  }

  /* =========================================================
     Input
     ========================================================= */
  function updateJoystick(e) {
    const rect = D.joystick.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const max = rect.width * 0.29;
    const d = Math.hypot(dx, dy);
    if (d > max) {
      dx = dx / d * max;
      dy = dy / d * max;
    }
    D.joystickKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    const nx = dx / max;
    const ny = dy / max;
    const dead = 0.12;
    MC.input.jx = Math.abs(nx) < dead ? 0 : nx;
    MC.input.jy = Math.abs(ny) < dead ? 0 : ny;
  }

  function bindJoystick() {
    D.joystick.addEventListener('pointerdown', (e) => {
      if (!MC.isGameActive() || joystickPointer != null) return;
      e.preventDefault();
      joystickPointer = e.pointerId;
      try { D.joystick.setPointerCapture(e.pointerId); } catch (_) {}
      D.joystick.classList.add('active');
      updateJoystick(e);
    });
    D.joystick.addEventListener('pointermove', (e) => {
      if (e.pointerId !== joystickPointer) return;
      e.preventDefault();
      updateJoystick(e);
    });
    const end = (e) => {
      if (e.pointerId !== joystickPointer) return;
      resetJoystickUI();
    };
    D.joystick.addEventListener('pointerup', end);
    D.joystick.addEventListener('pointercancel', end);
    D.joystick.addEventListener('lostpointercapture', () => {
      joystickPointer = null;
      D.joystick.classList.remove('active');
      D.joystickKnob.style.transform = '';
      MC.input.jx = 0;
      MC.input.jy = 0;
    });
  }

  function bindActionButton() {
    D.actionBtn.addEventListener('pointerdown', (e) => {
      if (e.button != null && e.button !== 0 && e.pointerType === 'mouse') return;
      if (!MC.isGameActive()) return;
      e.preventDefault();
      MC.state.actionHeld = true;
      D.actionBtn.classList.add('pressed');
      MC.attemptAction();
    });
    const stop = () => {
      if (MC.state) MC.state.actionHeld = false;
      D.actionBtn.classList.remove('pressed');
    };
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    window.addEventListener('blur', () => {
      stop();
      MC.input.keys.clear();
      resetJoystickUI();
    });
  }

  function bindKeyboard() {
    document.addEventListener('keydown', (e) => {
      const s = MC.state;
      if (!s) return;
      const code = e.code;
      const startVisible = !D.startScreen.hidden;
      const deathVisible = !D.deathScreen.hidden;
      const pauseVisible = !D.pauseScreen.hidden;

      if (startVisible) {
        if (code === 'Enter' || code === 'Space') {
          e.preventDefault();
          startFromTitle();
        }
        return;
      }
      if (deathVisible) {
        if (code === 'Enter' || code === 'Space') {
          e.preventDefault();
          respawnGame();
        } else if (code === 'KeyR') {
          e.preventDefault();
          restartGame();
        }
        return;
      }
      if (pauseVisible) {
        if (code === 'Enter' || code === 'Space' || code === 'Escape') {
          e.preventDefault();
          MC.hidePauseScreen();
          MC.releaseInputs();
          MC.sound.ui();
        }
        return;
      }

      if (e.repeat) {
        if (['KeyB', 'KeyC', 'KeyE', 'KeyP', 'Escape'].includes(code)) return;
      }

      if (code === 'Escape') {
        e.preventDefault();
        if (s.ui) MC.closeModal();
        else togglePause();
        return;
      }

      if (s.ui) {
        if (code === 'KeyB') {
          e.preventDefault();
          MC.openModal('inventory');
        } else if (code === 'KeyC') {
          e.preventDefault();
          MC.openModal('craft');
        }
        return;
      }

      if (!s.started || s.dead) return;

      if (code === 'KeyB') {
        e.preventDefault();
        MC.openModal('inventory');
        return;
      }
      if (code === 'KeyC') {
        e.preventDefault();
        MC.openCraft(false);
        return;
      }
      if (code === 'KeyE') {
        e.preventDefault();
        const target = MC.getInteraction();
        if (target && target.kind === 'workbench') MC.openCraft(true);
        else if (target && target.kind === 'furnace') MC.openFurnace();
        else if (target) MC.attemptAction();
        return;
      }
      if (code === 'KeyP') {
        e.preventDefault();
        togglePause();
        return;
      }

      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        MC.input.keys.add(code);
        if (code.startsWith('Arrow')) e.preventDefault();
        return;
      }

      if (code === 'Space' || code === 'KeyJ') {
        e.preventDefault();
        if (MC.isGameActive() && !e.repeat) {
          s.actionHeld = true;
          D.actionBtn.classList.add('pressed');
          MC.attemptAction();
        }
      }
    });

    document.addEventListener('keyup', (e) => {
      MC.input.keys.delete(e.code);
      if (e.code === 'Space' || e.code === 'KeyJ') {
        if (MC.state) MC.state.actionHeld = false;
        D.actionBtn.classList.remove('pressed');
      }
    });
  }

  /* =========================================================
     Buttons + overlays
     ========================================================= */
  function bindUI() {
    D.startBtn.addEventListener('click', startFromTitle);
    D.respawnBtn.addEventListener('click', respawnGame);
    D.restartBtn.addEventListener('click', restartGame);
    D.pauseRestartBtn.addEventListener('click', restartGame);
    D.resumeBtn.addEventListener('click', () => {
      MC.hidePauseScreen();
      MC.releaseInputs();
      MC.sound.ui();
    });
    D.pauseBtn.addEventListener('click', togglePause);
    D.bagBtn.addEventListener('click', () => MC.openModal('inventory'));
    D.craftBtn.addEventListener('click', () => MC.openCraft(false));
    D.helpBtn.addEventListener('click', () => MC.openModal('help'));
    D.soundBtn.addEventListener('click', () => {
      MC.sound.init();
      MC.sound.resume();
      MC.sound.setMuted(!MC.sound.muted);
      const use = D.soundBtn.querySelector('use');
      if (use) use.setAttribute('href', MC.sound.muted ? '#sym-muted' : '#sym-sound');
      D.soundBtn.setAttribute('aria-label', MC.sound.muted ? '开启声音' : '关闭声音');
      if (!MC.sound.muted) MC.sound.ui();
    });

    document.querySelectorAll('[data-close]').forEach((el) => {
      el.addEventListener('click', () => MC.closeModal());
    });

    D.inventoryGrid.addEventListener('click', (e) => {
      const slotBtn = e.target.closest('.inv-slot.has-item');
      if (!slotBtn) return;
      const slot = Number(slotBtn.dataset.slot);
      if (!MC.state.inventory[slot]) return;
      MC.state.selectedSlot = slot;
      MC.state.dropArmedSlot = null;
      MC.sound.ui();
      MC.renderInventory();
    });

    D.itemDetail.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-item-action]');
      if (!btn) return;
      const action = btn.dataset.itemAction;
      if (action === 'equip') MC.toggleEquipSlot(MC.state.selectedSlot);
      else if (action === 'drop') MC.armDrop();
    });

    D.craftContent.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-craft]');
      if (!btn || btn.disabled) return;
      const id = btn.dataset.craft;
      MC.craftRecipe(id);
    });

    D.furnaceBody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-furnace-action]');
      if (!btn || btn.disabled) return;
      const action = btn.dataset.furnaceAction;
      if (action === 'coal') MC.addCoalToFurnace();
      else if (action === 'iron') MC.loadFurnaceIron();
      else if (action === 'take') MC.takeFurnaceOutput();
    });

    D.tradeBody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-trade]');
      if (!btn || btn.disabled) return;
      if (btn.dataset.trade === 'flame') MC.tradeFlameSword();
    });
  }

  function bindWindow() {
    window.addEventListener('resize', () => {
      MC.resizeCanvas();
    });
    window.addEventListener('contextmenu', (e) => {
      if (e.target.closest('#app')) e.preventDefault();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        MC.releaseInputs();
        const s = MC.state;
        if (s && s.started && !s.dead && !s.manualPaused && !s.ui) {
          MC.showPauseScreen();
        }
      } else {
        MC.sound.resume();
      }
    });
    document.addEventListener('pointerdown', () => {
      MC.sound.init();
      MC.sound.resume();
    }, { once: true });
  }

  /* =========================================================
     Main loop
     ========================================================= */
  function frame(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    frameCount++;

    if (MC.isGameActive()) {
      MC.updateGame(dt);
    } else if (MC.state && MC.state.ui === 'furnace' && !MC.state.dead && !MC.state.manualPaused) {
      // 打开熔炉界面时游戏暂停，但烧炼要继续推进。
      MC.updateFurnace(dt);
      if (MC.updateFurnaceUI) MC.updateFurnaceUI(dt);
    }
    MC.updateHUD(dt);
    MC.renderGame(now);
    requestAnimationFrame(frame);
  }

  function boot() {
    MC.resizeCanvas();
    MC.state = MC.createState();
    MC.buildWorld();
    MC.resizeCanvas();
    MC.resetUICache();
    MC.updateHUD(0);
    MC.updateHealthUI();
    D.startScreen.hidden = false;
    D.startScreen.setAttribute('aria-hidden', 'false');
    D.pauseScreen.hidden = true;
    D.deathScreen.hidden = true;
    document.body.classList.add('title-mode');
    bindUI();
    bindKeyboard();
    bindJoystick();
    bindActionButton();
    bindWindow();
    lastTime = performance.now();
    requestAnimationFrame(frame);
  }

  boot();
})();
