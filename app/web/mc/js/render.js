(function () {
  'use strict';
  const MC = window.MC;
  const D = MC.DOM;
  const U = MC.U;
  const C = MC.CONST;

  let canvas = D.canvas;
  let ctx = canvas.getContext('2d');
  let lightCanvas = document.createElement('canvas');
  let lightCtx = lightCanvas.getContext('2d');
  let edgeGradient = null;

  MC.resizeCanvas = function resizeCanvas() {
    const view = MC.view;
    view.w = Math.max(320, window.innerWidth);
    view.h = Math.max(320, window.innerHeight);
    view.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(view.w * view.dpr);
    canvas.height = Math.round(view.h * view.dpr);
    canvas.style.width = view.w + 'px';
    canvas.style.height = view.h + 'px';
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = Math.ceil(view.w / 2);
    lightCanvas.height = Math.ceil(view.h / 2);
    lightCtx = lightCanvas.getContext('2d');
    edgeGradient = null;
    if (MC.state) MC.updateCamera(0, true);
  };

  function inView(x, y, margin = 120) {
    const cam = MC.cam;
    const v = MC.view;
    return x > cam.x - margin && x < cam.x + v.w + margin && y > cam.y - margin && y < cam.y + v.h + margin;
  }

  function drawTargetHints(c) {
    const s = MC.state;
    if (!s.started || s.dead) return;
    const target = MC.getInteraction ? MC.getInteraction() : null;
    if (!target) return;
    c.save();
    if (target.kind === 'tree') {
      c.strokeStyle = 'rgba(255,218,128,0.42)';
      c.lineWidth = 1.5;
      c.setLineDash([3, 5]);
      c.beginPath();
      c.ellipse(target.target.x, target.target.y + 2, 28, 12, 0, 0, Math.PI * 2);
      c.stroke();
    } else if (target.kind === 'zombie') {
      c.strokeStyle = 'rgba(255,106,93,0.34)';
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(target.target.x, target.target.y + 2, 22, 9, 0, 0, Math.PI * 2);
      c.stroke();
    } else if (target.kind === 'shop') {
      c.strokeStyle = 'rgba(255,196,120,0.5)';
      c.lineWidth = 1.5;
      c.setLineDash([3, 5]);
      c.beginPath();
      c.ellipse(target.target.x, target.target.y + 2, 20, 9, 0, 0, Math.PI * 2);
      c.stroke();
    } else if (target.kind === 'golem') {
      c.strokeStyle = 'rgba(255,138,110,0.5)';
      c.lineWidth = 2;
      c.setLineDash([4, 5]);
      c.beginPath();
      c.ellipse(target.target.x, target.target.y + 3, 26, 11, 0, 0, Math.PI * 2);
      c.stroke();
    } else if (target.kind === 'villager') {
      c.strokeStyle = 'rgba(255,176,112,0.44)';
      c.lineWidth = 1.5;
      c.setLineDash([3, 5]);
      c.beginPath();
      c.ellipse(target.target.x, target.target.y + 2, 18, 8, 0, 0, Math.PI * 2);
      c.stroke();
    } else if (target.kind === 'mine') {
      c.strokeStyle = 'rgba(196,214,232,0.42)';
      c.lineWidth = 1.5;
      c.setLineDash([3, 5]);
      c.beginPath();
      c.ellipse(target.target.x, target.target.y + 3, 44, 23, 0, 0, Math.PI * 2);
      c.stroke();
    } else if (target.kind === 'bed') {
      c.strokeStyle = 'rgba(255,218,128,0.46)';
      c.lineWidth = 1.5;
      c.setLineDash([3, 5]);
      c.beginPath();
      c.ellipse(target.target.x, target.target.y + 4, 40, 20, 0, 0, Math.PI * 2);
      c.stroke();
    } else if (target.kind === 'ore') {
      c.strokeStyle = target.target.type === 'coal' ? 'rgba(200,212,222,0.4)' : 'rgba(240,170,100,0.46)';
      c.lineWidth = 1.5;
      c.setLineDash([3, 5]);
      c.beginPath();
      c.ellipse(target.target.x, target.target.y + 3, 26, 12, 0, 0, Math.PI * 2);
      c.stroke();
    } else if (target.kind === 'furnace') {
      c.strokeStyle = 'rgba(255,160,70,0.45)';
      c.lineWidth = 1.5;
      c.setLineDash([3, 5]);
      c.beginPath();
      c.ellipse(target.target.x, target.target.y + 2, 32, 15, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  }

  function drawNight(c) {
    const s = MC.state;
    const d = s.darkness;
    if (d < 0.01) return;
    const cam = MC.cam;
    const p = s.player;
    const px = p.x - cam.x;
    const py = p.y - 25 - cam.y;
    const view = MC.view;

    // Warm pools of light.
    c.save();
    c.globalCompositeOperation = 'lighter';
    let grad = c.createRadialGradient(px, py, 8, px, py, 235);
    grad.addColorStop(0, `rgba(255,205,120,${0.065 * d})`);
    grad.addColorStop(0.48, `rgba(255,189,96,${0.032 * d})`);
    grad.addColorStop(1, 'rgba(255,189,96,0)');
    c.fillStyle = grad;
    c.fillRect(px - 240, py - 240, 480, 480);

    if (s.hasWorkbench) {
      const bx = s.bench.x - cam.x;
      const by = s.bench.y - 20 - cam.y;
      grad = c.createRadialGradient(bx, by, 4, bx, by, 170);
      grad.addColorStop(0, `rgba(255,170,65,${0.13 * d})`);
      grad.addColorStop(0.55, `rgba(255,155,50,${0.055 * d})`);
      grad.addColorStop(1, 'rgba(255,155,50,0)');
      c.fillStyle = grad;
      c.fillRect(bx - 175, by - 175, 350, 350);
    }

    if (s.furnace && s.furnace.built) {
      const fx = s.furnace.x - cam.x;
      const fy = s.furnace.y - 18 - cam.y;
      grad = c.createRadialGradient(fx, fy, 4, fx, fy, 135);
      grad.addColorStop(0, `rgba(255,150,50,${0.14 * d})`);
      grad.addColorStop(0.55, `rgba(255,120,36,${0.06 * d})`);
      grad.addColorStop(1, 'rgba(255,120,36,0)');
      c.fillStyle = grad;
      c.fillRect(fx - 140, fy - 140, 280, 280);
    }

    const hx = C.HOUSE_X - cam.x;
    const hy = C.HOUSE_Y - cam.y;
    grad = c.createRadialGradient(hx, hy, 8, hx, hy, 205);
    grad.addColorStop(0, `rgba(255,200,112,${0.1 * d})`);
    grad.addColorStop(0.55, `rgba(255,178,82,${0.045 * d})`);
    grad.addColorStop(1, 'rgba(255,178,82,0)');
    c.fillStyle = grad;
    c.fillRect(hx - 210, hy - 210, 420, 420);

    const village = MC.world.village;
    if (village) {
      for (const lamp of village.lamps) {
        const lx = lamp.x - cam.x;
        const ly = lamp.y - 40 - cam.y;
        grad = c.createRadialGradient(lx, ly, 3, lx, ly, 155);
        grad.addColorStop(0, `rgba(255,193,96,${0.14 * d})`);
        grad.addColorStop(0.5, `rgba(255,166,65,${0.06 * d})`);
        grad.addColorStop(1, 'rgba(255,166,65,0)');
        c.fillStyle = grad;
        c.fillRect(lx - 160, ly - 160, 320, 320);
      }
    }
    c.restore();

    // Darkness with soft holes around light sources.
    // Painted at half resolution: the overlay is pure soft gradients, so the
    // reduced buffer is invisible but much cheaper to fill each frame.
    lightCtx.setTransform(0.5, 0, 0, 0.5, 0, 0);
    lightCtx.clearRect(0, 0, view.w, view.h);
    lightCtx.fillStyle = `rgba(6,10,26,${0.79 * d})`;
    lightCtx.fillRect(0, 0, view.w, view.h);
    lightCtx.globalCompositeOperation = 'destination-out';

    const cut = (x, y, radius, strength) => {
      const hole = lightCtx.createRadialGradient(x, y, 12, x, y, radius);
      hole.addColorStop(0, `rgba(0,0,0,${strength})`);
      hole.addColorStop(0.5, `rgba(0,0,0,${strength * 0.86})`);
      hole.addColorStop(0.78, `rgba(0,0,0,${strength * 0.38})`);
      hole.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = hole;
      lightCtx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    };
    cut(px, py, 245, 1);
    if (s.hasWorkbench) cut(s.bench.x - cam.x, s.bench.y - 24 - cam.y, 165, 0.88);
    if (s.furnace && s.furnace.built) cut(s.furnace.x - cam.x, s.furnace.y - 18 - cam.y, 135, 0.8);
    cut(C.HOUSE_X - cam.x, C.HOUSE_Y - 12 - cam.y, 190, 0.72);
    if (MC.world.village) {
      for (const lamp of MC.world.village.lamps) {
        cut(lamp.x - cam.x, lamp.y - 40 - cam.y, 145, 0.82);
      }
      const shop = MC.world.village.shop;
      if (shop) cut(shop.x - cam.x, shop.y - 10 - cam.y, 172, 0.55);
    }

    lightCtx.globalCompositeOperation = 'source-over';
    c.drawImage(lightCanvas, 0, 0, view.w, view.h);

    // Cool tint in the corners.
    if (!edgeGradient) {
      edgeGradient = c.createRadialGradient(view.w / 2, view.h * 0.46, view.h * 0.28, view.w / 2, view.h * 0.46, view.w * 0.7);
      edgeGradient.addColorStop(0, 'rgba(15,20,51,0)');
      edgeGradient.addColorStop(1, 'rgba(15,20,51,0.23)');
    }
    c.globalAlpha = d;
    c.fillStyle = edgeGradient;
    c.fillRect(0, 0, view.w, view.h);
    c.globalAlpha = 1;
  }

  MC.renderGame = function renderGame(now) {
    const s = MC.state;
    if (!s || !MC.world.ground) return;
    const view = MC.view;
    const time = now / 1000;
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.clearRect(0, 0, view.w, view.h);
    ctx.fillStyle = '#203a24';
    ctx.fillRect(0, 0, view.w, view.h);

    const shakeX = s.shake > 0 ? U.rand(-s.shake, s.shake) * 0.65 : 0;
    const shakeY = s.shake > 0 ? U.rand(-s.shake, s.shake) * 0.65 : 0;

    ctx.save();
    ctx.translate(-MC.cam.x + shakeX, -MC.cam.y + shakeY);

    ctx.drawImage(MC.world.ground, 0, 0);
    MC.drawClouds(ctx, time);
    MC.drawHouseBack(ctx, s, time);
    MC.drawMine(ctx, s, time);
    MC.drawCaves(ctx, time);
    const village = MC.world.village;
    if (village) MC.drawVillageFarms(ctx, village, time);
    drawTargetHints(ctx);

    const drawables = [];
    if (village) {
      for (const hut of village.huts) {
        const top = hut.y - hut.h / 2;
        const bottom = hut.y + hut.h / 2;
        drawables.push({ y: top, draw: () => MC.drawVillageHutBack(ctx, hut, s, time) });
        drawables.push({ y: bottom + 0.2, draw: () => MC.drawVillageHutFront(ctx, hut) });
      }
      if (village.shop) {
        const shop = village.shop;
        drawables.push({ y: shop.y - shop.h / 2, draw: () => MC.drawVillageHutBack(ctx, shop, s, time) });
        drawables.push({ y: shop.y + shop.h / 2 + 0.2, draw: () => MC.drawVillageHutFront(ctx, shop) });
      }
      for (const lamp of village.lamps) {
        drawables.push({ y: lamp.y + 1, draw: () => MC.drawVillageLamp(ctx, lamp, s, time) });
      }
      drawables.push({ y: village.well.y + 12, draw: () => MC.drawVillageWell(ctx, village, s, time) });
      drawables.push({ y: village.sign.y, draw: () => MC.drawVillageSign(ctx, village) });
    }
    if (s.villagers) {
      for (const person of s.villagers) {
        if (!inView(person.x, person.y, 80)) continue;
        drawables.push({ y: person.y, draw: () => MC.drawVillager(ctx, person, s, time) });
      }
    }
    if (s.golems) {
      for (const golem of s.golems) {
        if (!inView(golem.x, golem.y, 110)) continue;
        drawables.push({ y: golem.y, draw: () => MC.drawGolem(ctx, golem, s, time) });
      }
    }
    for (const t of MC.world.trees) {
      if (!inView(t.x, t.y, 100)) continue;
      drawables.push({
        y: t.y,
        draw: () => t.alive ? MC.drawTree(ctx, t, time) : MC.drawStump(ctx, t)
      });
    }
    if (s.hasWorkbench) {
      drawables.push({ y: s.bench.y, draw: () => MC.drawBench(ctx, s, time) });
    }
    if (s.furnace && s.furnace.built) {
      drawables.push({ y: s.furnace.y, draw: () => MC.drawFurnace(ctx, s, time) });
    }
    for (const ore of MC.world.ores) {
      if (!inView(ore.x, ore.y, 60)) continue;
      drawables.push({ y: ore.y, draw: () => MC.drawOre(ctx, ore, time) });
    }
    for (const drop of s.drops) {
      if (!inView(drop.x, drop.y, 80)) continue;
      drawables.push({ y: drop.y, draw: () => MC.drawDrop(ctx, drop, s, time) });
    }
    for (const z of s.zombies) {
      if (!inView(z.x, z.y, 100)) continue;
      drawables.push({
        y: z.y,
        draw: () => z.enderman
          ? MC.drawEnderman(ctx, z, s, time)
          : z.creeper
            ? MC.drawCreeper(ctx, z, s, time)
            : MC.drawZombie(ctx, z, s, time)
      });
    }
    for (const a of s.arrows) {
      if (!inView(a.x, a.y, 60)) continue;
      drawables.push({ y: a.y, draw: () => MC.drawArrow(ctx, a) });
    }
    drawables.push({ y: s.player.y, draw: () => MC.drawPlayer(ctx, s, time) });
    drawables.sort((a, b) => a.y - b.y);
    for (const item of drawables) item.draw();

    MC.drawHouseFront(ctx, s, time);
    MC.drawParticles(ctx);
    ctx.restore();

    drawNight(ctx);
    MC.drawZombieEyes(ctx);
    MC.drawFloaters(ctx);
    MC.drawFireflies(ctx, time);
  };
})();
