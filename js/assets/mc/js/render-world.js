(function () {
  'use strict';
  const MC = window.MC;
  const U = MC.U;
  const C = MC.CONST;

  // Small pre-rendered glow sprites. Canvas shadowBlur is very expensive
  // (especially in software rendering), so we stamp a cached gradient instead.
  const glowSprites = {};
  function glowSprite(r, g, b) {
    const key = `${r},${g},${b}`;
    if (glowSprites[key]) return glowSprites[key];
    const size = 64;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g2 = c.getContext('2d');
    const grad = g2.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, `rgba(${r},${g},${b},0.95)`);
    grad.addColorStop(0.22, `rgba(${r},${g},${b},0.55)`);
    grad.addColorStop(0.55, `rgba(${r},${g},${b},0.16)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    g2.fillStyle = grad;
    g2.fillRect(0, 0, size, size);
    glowSprites[key] = c;
    return c;
  }

  function leafBlob(ctx, cx, cy, radius, wobble, seed) {
    ctx.beginPath();
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = radius * (1 + wobble * Math.sin(seed + i * 2.37));
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr * 0.92;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  MC.drawTree = function drawTree(ctx, t, time) {
    ctx.save();
    const sway = Math.sin(time * 1.2 + t.sway) * 1.5;
    const shakeX = t.shake > 0 ? Math.sin(time * 95) * 4.5 * (t.shake / 0.3) : 0;
    const scale = 0.25 + 0.75 * U.easeOut(Math.max(0, t.growth));
    ctx.translate(t.x, t.y);
    ctx.scale(scale, scale);

    // Ground shadow.
    ctx.fillStyle = 'rgba(30,52,24,0.2)';
    ctx.beginPath();
    ctx.ellipse(5, 3, 32, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trunk and roots.
    ctx.translate(shakeX, 0);
    ctx.fillStyle = '#5c3a22';
    ctx.strokeStyle = '#2f2014';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(-6, -38);
    ctx.lineTo(7, -38);
    ctx.lineTo(9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(-5, -35, 4, 33);
    ctx.fillStyle = 'rgba(56,33,18,0.5)';
    ctx.fillRect(2, -30, 2, 28);
    ctx.fillStyle = '#4b2d1b';
    ctx.beginPath();
    ctx.ellipse(-8, 1, 6, 3, -0.3, 0, Math.PI * 2);
    ctx.ellipse(9, 1, 6, 3, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Canopy.
    const cx = sway;
    const cy = -73;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = '#224a28';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#3d7a3a';
    leafBlob(ctx, 0, 0, 37, 0.075, t.seed);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    leafBlob(ctx, 0, 0, 36, 0.075, t.seed);
    ctx.clip();
    ctx.fillStyle = '#4f923f';
    ctx.beginPath();
    ctx.arc(-14, -14, 18, 0, Math.PI * 2);
    ctx.arc(15, -5, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#65aa4b';
    ctx.beginPath();
    ctx.arc(-18, -19, 10, 0, Math.PI * 2);
    ctx.arc(3, -24, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e642f';
    ctx.beginPath();
    ctx.ellipse(17, 18, 20, 10, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Dappled pixel leaves.
    for (let i = 0; i < 12; i++) {
      const a = t.seed + i * 2.399;
      const d = 8 + (i * 13) % 25;
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d * 0.72;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(174,218,118,0.5)' : 'rgba(38,88,41,0.42)';
      ctx.fillRect(x, y, i % 2 ? 3 : 2, i % 2 ? 2 : 3);
    }
    ctx.restore();

    // A few silhouette leaves peeking out.
    ctx.fillStyle = '#2b5c2e';
    ctx.beginPath();
    ctx.arc(-35, 5, 6, 0, Math.PI * 2);
    ctx.arc(34, 7, 5, 0, Math.PI * 2);
    ctx.arc(25, -34, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  };

  MC.drawStump = function drawStump(ctx, t) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.fillStyle = 'rgba(30,52,24,0.18)';
    ctx.beginPath();
    ctx.ellipse(3, 2, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c3a22';
    ctx.strokeStyle = '#2f2014';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-9, -15);
    ctx.lineTo(9, -15);
    ctx.lineTo(11, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b7834f';
    ctx.beginPath();
    ctx.ellipse(0, -15, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7d522e';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, -15, 5, 2.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(61,36,20,0.55)';
    ctx.beginPath();
    ctx.moveTo(-4, -5);
    ctx.lineTo(-3, -11);
    ctx.moveTo(5, -3);
    ctx.lineTo(6, -9);
    ctx.stroke();
    ctx.restore();
  };

  MC.drawBench = function drawBench(ctx, s, time) {
    if (!s.hasWorkbench) return;
    const b = s.bench;
    const scale = 0.55 + 0.45 * U.easeOutBack(Math.min(1, b.anim));
    const near = MC.isNearBench();
    ctx.save();
    ctx.translate(b.x, b.y);
    if (near) {
      ctx.strokeStyle = 'rgba(255,209,102,0.28)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.ellipse(0, 0, 45, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.scale(scale, scale);

    ctx.fillStyle = 'rgba(31,52,25,0.2)';
    ctx.beginPath();
    ctx.ellipse(3, 3, 36, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs.
    ctx.fillStyle = '#704526';
    ctx.strokeStyle = '#382315';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-25, -22, 7, 23);
    ctx.strokeRect(-25, -22, 7, 23);
    ctx.fillRect(18, -22, 7, 23);
    ctx.strokeRect(18, -22, 7, 23);
    ctx.fillStyle = '#4e2f1c';
    ctx.fillRect(-26, 0, 9, 3);
    ctx.fillRect(17, 0, 9, 3);

    // Table top.
    ctx.fillStyle = '#b57a45';
    ctx.beginPath();
    ctx.moveTo(-32, -40);
    ctx.lineTo(23, -40);
    ctx.lineTo(32, -33);
    ctx.lineTo(-23, -33);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d6a46b';
    ctx.beginPath();
    ctx.moveTo(-32, -40);
    ctx.lineTo(23, -40);
    ctx.lineTo(28, -36);
    ctx.lineTo(-27, -36);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8c5a31';
    ctx.fillRect(-23, -33, 46, 7);
    ctx.strokeRect(-23, -33, 46, 7);
    ctx.strokeStyle = 'rgba(76,45,24,0.6)';
    ctx.beginPath();
    ctx.moveTo(-23, -38);
    ctx.lineTo(17, -38);
    ctx.moveTo(-15, -35);
    ctx.lineTo(25, -35);
    ctx.stroke();

    // Tools on the table.
    ctx.save();
    ctx.translate(-7, -41);
    ctx.rotate(-0.45);
    ctx.fillStyle = '#8c5a31';
    ctx.fillRect(-15, -2, 28, 4);
    ctx.fillStyle = '#b9c2c8';
    ctx.fillRect(-19, -5, 7, 9);
    ctx.strokeStyle = '#363e43';
    ctx.lineWidth = 1;
    ctx.strokeRect(-19, -5, 7, 9);
    ctx.restore();
    ctx.save();
    ctx.translate(11, -43);
    ctx.rotate(0.25);
    ctx.fillStyle = '#8c5a31';
    ctx.fillRect(-2, -12, 4, 22);
    ctx.fillStyle = '#c9d1d6';
    ctx.fillRect(-8, -15, 16, 6);
    ctx.strokeStyle = '#363e43';
    ctx.lineWidth = 1;
    ctx.strokeRect(-8, -15, 16, 6);
    ctx.restore();

    ctx.restore();

    // Label.
    ctx.save();
    ctx.translate(b.x, b.y - 63);
    ctx.font = '800 9px "Avenir Next", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText('工作台').width + 22;
    ctx.fillStyle = 'rgba(17,29,18,0.8)';
    U.roundRect(ctx, -w / 2, -9, w, 18, 6);
    ctx.fill();
    ctx.strokeStyle = near ? 'rgba(255,209,102,0.4)' : 'rgba(255,255,255,0.11)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#f7edcf';
    ctx.fillText('工作台', 0, 0.5);
    ctx.fillStyle = near ? '#ffd166' : '#8ed064';
    ctx.beginPath();
    ctx.arc(-w / 2 + 7, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  /** 天然矿洞的地面：暗色岩坑、碎石边缘与岩浆池。 */
  MC.drawCaves = function drawCaves(ctx, time) {
    for (const cave of MC.world.caves) {
      ctx.save();
      ctx.translate(cave.x, cave.y);
      const grad = ctx.createRadialGradient(0, 0, cave.r * 0.18, 0, 0, cave.r);
      grad.addColorStop(0, 'rgba(43,38,36,0.94)');
      grad.addColorStop(0.62, 'rgba(55,48,42,0.82)');
      grad.addColorStop(0.9, 'rgba(66,58,48,0.36)');
      grad.addColorStop(1, 'rgba(66,58,48,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, cave.r, cave.r * 0.84, 0, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 3; i++) {
        const a = cave.phase + i * 2.1;
        ctx.strokeStyle = 'rgba(24,20,18,0.5)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * cave.r * 0.18, Math.sin(a) * cave.r * 0.14);
        ctx.lineTo(Math.cos(a + 0.5) * cave.r * 0.52, Math.sin(a + 0.5) * cave.r * 0.44);
        ctx.lineTo(Math.cos(a + 0.2) * cave.r * 0.78, Math.sin(a + 0.2) * cave.r * 0.62);
        ctx.stroke();
      }

      for (let i = 0; i < 54; i++) {
        const a = i * 2.399 + cave.phase;
        const rr = cave.r * (0.8 + ((i * 29) % 17) / 90);
        const x = Math.cos(a) * rr;
        const y = Math.sin(a) * rr * 0.84;
        const s = 3 + ((i * 13) % 7);
        ctx.fillStyle = i % 3 === 0 ? '#5d5952' : '#48433d';
        ctx.beginPath();
        ctx.ellipse(x, y, s, s * 0.7, a, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const lava of cave.lava) {
        const lx = lava.x - cave.x;
        const ly = lava.y - cave.y;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.fillStyle = 'rgba(255,120,40,0.1)';
        ctx.beginPath();
        ctx.arc(0, 0, lava.r * 1.8, 0, Math.PI * 2);
        ctx.fill();
        const lg = ctx.createRadialGradient(0, 0, 2, 0, 0, lava.r);
        lg.addColorStop(0, '#ffd98a');
        lg.addColorStop(0.45, '#ff8a2b');
        lg.addColorStop(1, '#a83312');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.ellipse(0, 0, lava.r, lava.r * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(72,26,10,0.85)';
        ctx.lineWidth = 2;
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          const t = ((time * 0.35 + i * 0.29 + lava.phase) % 1);
          const bx = Math.sin(lava.phase + i * 2.2) * lava.r * 0.45;
          const by = Math.cos(lava.phase * 1.3 + i) * lava.r * 0.26;
          ctx.globalAlpha = (1 - t) * 0.55;
          ctx.fillStyle = '#ffe6a8';
          ctx.beginPath();
          ctx.arc(bx, by, 1.4 + t * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }
      ctx.restore();
    }
  };

  /** 洞里的矿石：煤矿石偏黑，铁矿石带橙色矿脉。 */
  MC.drawOre = function drawOre(ctx, ore, time) {
    const shakeX = ore.shake > 0 ? Math.sin(time * 90) * 2.5 * (ore.shake / 0.32) : 0;
    ctx.save();
    ctx.translate(ore.x + shakeX, ore.y);
    if (!ore.alive) {
      ctx.fillStyle = 'rgba(46,42,38,0.8)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    ctx.fillStyle = 'rgba(18,15,13,0.28)';
    ctx.beginPath();
    ctx.ellipse(2, 4, 19, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-17, 2);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-1, -16);
    ctx.lineTo(12, -11);
    ctx.lineTo(17, -1);
    ctx.lineTo(10, 9);
    ctx.lineTo(-7, 10);
    ctx.closePath();
    ctx.fillStyle = '#6a6660';
    ctx.fill();
    ctx.strokeStyle = '#37342f';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (ore.type === 'coal') {
      ctx.fillStyle = '#24262b';
      ctx.beginPath();
      ctx.moveTo(-8, -3);
      ctx.lineTo(-4, -12);
      ctx.lineTo(5, -10);
      ctx.lineTo(8, -2);
      ctx.lineTo(2, 4);
      ctx.lineTo(-5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3c4047';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(5, -6);
      ctx.lineTo(3, -1);
      ctx.lineTo(-2, -2);
      ctx.closePath();
      ctx.fill();
    } else if (ore.type === 'iron') {
      ctx.strokeStyle = '#c08a55';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-10, 4);
      ctx.lineTo(-4, -4);
      ctx.lineTo(2, -2);
      ctx.lineTo(8, -9);
      ctx.stroke();
      ctx.strokeStyle = '#e3b47c';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-8, 3);
      ctx.lineTo(-3, -3);
      ctx.stroke();
    } else {
      // 钻石矿：蓝色晶簇。
      ctx.fillStyle = '#7fe6f5';
      ctx.strokeStyle = '#23656f';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-8, -2);
      ctx.lineTo(-3, -12);
      ctx.lineTo(3, -5);
      ctx.lineTo(8, -10);
      ctx.lineTo(9, 1);
      ctx.lineTo(2, 5);
      ctx.lineTo(-5, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d8fbff';
      ctx.beginPath();
      ctx.moveTo(-3, -9);
      ctx.lineTo(0, -3);
      ctx.lineTo(3, -6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8ff0ff';
      ctx.fillRect(5, -7, 3, 3);
    }
    if (ore.hp < ore.maxHp) {
      ctx.strokeStyle = 'rgba(30,26,23,0.7)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-2, -15);
      ctx.lineTo(1, -8);
      ctx.lineTo(-3, -4);
      ctx.stroke();
    }
    ctx.restore();
  };

  /** 小屋里的熔炉：石砌炉体，点火时炉口会发亮。 */
  MC.drawFurnace = function drawFurnace(ctx, s, time) {
    const f = s.furnace;
    if (!f || !f.built) return;
    const near = MC.isNearFurnace();
    const scale = 0.6 + 0.4 * U.easeOutBack(Math.min(1, f.anim));
    ctx.save();
    ctx.translate(f.x, f.y);
    if (near) {
      ctx.strokeStyle = 'rgba(255,154,60,0.34)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.ellipse(0, 0, 38, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(20,16,14,0.26)';
    ctx.beginPath();
    ctx.ellipse(3, 3, 27, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#6f7273';
    ctx.strokeStyle = '#34383a';
    ctx.lineWidth = 1.8;
    U.roundRect(ctx, -22, -38, 44, 40, 5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(52,56,58,0.6)';
    ctx.lineWidth = 1;
    for (let y = -30; y < 0; y += 9) {
      ctx.beginPath();
      ctx.moveTo(-21, y + 0.5);
      ctx.lineTo(21, y + 0.5);
      ctx.stroke();
    }
    ctx.fillStyle = '#565a5b';
    ctx.strokeStyle = '#34383a';
    U.roundRect(ctx, -12, -50, 24, 14, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2c2f30';
    U.roundRect(ctx, -11, -20, 22, 18, 6);
    ctx.fill();

    const flicker = 0.72 + Math.sin(time * 9) * 0.16 + Math.sin(time * 23) * 0.07;
    if (f.active) {
      ctx.globalAlpha = 0.55;
      const glow = ctx.createRadialGradient(0, -8, 2, 0, -8, 34);
      glow.addColorStop(0, 'rgba(255,196,96,0.9)');
      glow.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -8, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = f.active ? '#ff9a2e' : '#5a351d';
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.quadraticCurveTo(-6, -18 * flicker, 0, -19 * flicker);
    ctx.quadraticCurveTo(6, -18 * flicker, 8, -4);
    ctx.closePath();
    ctx.fill();
    if (f.active) {
      ctx.fillStyle = 'rgba(255,226,140,0.9)';
      ctx.beginPath();
      ctx.ellipse(0, -8, 3.2, 7 * flicker, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(f.x, f.y - 68);
    ctx.font = '800 9px "Avenir Next", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = '熔炉';
    const w = ctx.measureText(label).width + 22;
    ctx.fillStyle = 'rgba(17,20,18,0.8)';
    U.roundRect(ctx, -w / 2, -9, w, 18, 6);
    ctx.fill();
    ctx.strokeStyle = near ? 'rgba(255,170,70,0.45)' : 'rgba(255,255,255,0.11)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#f7edcf';
    ctx.fillText(label, 0, 0.5);
    ctx.fillStyle = f.active ? '#ffb14d' : near ? '#ffd166' : '#8ed064';
    ctx.beginPath();
    ctx.arc(-w / 2 + 7, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  MC.drawMine = function drawMine(ctx, s, time) {
    const m = s.mine;
    if (!m) return;
    const C = MC.CONST;
    const near = U.dist(s.player.x, s.player.y, m.x, m.y) < C.MINE_RANGE;
    const shakeX = m.shake > 0 ? Math.sin(time * 110) * 3.2 * (m.shake / 0.35) : 0;
    const depth = Math.min(m.depth, C.MINE_STONE_DEPTH);
    const stone = m.depth >= C.MINE_STONE_DEPTH;

    ctx.save();
    ctx.translate(m.x + shakeX, m.y);

    // Ground shadow and disturbed soil rim.
    ctx.fillStyle = 'rgba(31,45,25,0.22)';
    ctx.beginPath();
    ctx.ellipse(4, 5, 44, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6c5236';
    ctx.strokeStyle = '#3d2b19';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 39, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8a6a43';
    ctx.beginPath();
    ctx.ellipse(0, -2, 34, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    if (m.depth === 0) {
      // Undug site: cracked earth and a wooden marker.
      ctx.fillStyle = '#6c5338';
      ctx.beginPath();
      ctx.ellipse(0, -2, 29, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(48,34,21,0.55)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(-20 + i * 10, -9 + (i % 2) * 3);
        ctx.lineTo(-8 + i * 8, -2 + (i % 3) * 2);
        ctx.lineTo(-14 + i * 9, 7 - (i % 2) * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#a87a45';
      ctx.strokeStyle = '#3e2a17';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-3, -22, 6, 22);
      ctx.strokeRect(-3, -22, 6, 22);
      ctx.fillStyle = '#d9b06f';
      U.roundRect(ctx, -22, -38, 44, 16, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4b321c';
      ctx.font = '800 9px "Avenir Next", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('向下挖', 0, -29.5);
    } else {
      // Shaft: concentric ellipses get darker as the depth increases.
      const layers = Math.min(5, m.depth);
      const shades = ['#3b2c1d', '#2f2317', '#251b12', '#1b140e', '#120d09'];
      for (let i = 0; i < layers; i++) {
        const k = 1 - i * 0.12;
        ctx.fillStyle = shades[Math.min(i, shades.length - 1)];
        ctx.beginPath();
        ctx.ellipse(0, -2 - i * 0.7, 32 * k, 15.5 * k, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Ladder rungs on the near edge.
      ctx.strokeStyle = 'rgba(196,148,86,0.75)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const y = 4 - i * 4.6;
        const half = 14 - i * 0.6;
        ctx.beginPath();
        ctx.moveTo(-half, y);
        ctx.lineTo(half, y);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(126,88,45,0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-16, 5); ctx.lineTo(-12, -13);
      ctx.moveTo(16, 5); ctx.lineTo(12, -13);
      ctx.stroke();

      if (stone) {
        // Gray stone layer at the bottom of the shaft.
        ctx.fillStyle = '#656c72';
        ctx.beginPath();
        ctx.ellipse(0, -7, 22, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#878f96';
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + 0.4;
          const r = 8 + (i % 3) * 4;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * r, -7 + Math.sin(a) * r * 0.42, 4.2, 2.6, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#aeb6bd';
        ctx.beginPath();
        ctx.ellipse(-6, -9, 3.2, 2, -0.3, 0, Math.PI * 2);
        ctx.ellipse(8, -6, 2.6, 1.7, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Five-cell depth meter.
    const pips = C.MINE_STONE_DEPTH;
    const pipW = 7;
    const gap = 2;
    const totalW = pips * pipW + (pips - 1) * gap;
    ctx.save();
    ctx.translate(-totalW / 2, 18);
    for (let i = 0; i < pips; i++) {
      const filled = i < depth;
      ctx.fillStyle = filled ? (stone ? '#b7c0c7' : '#d2a76b') : 'rgba(27,37,25,0.55)';
      ctx.strokeStyle = filled ? 'rgba(255,240,207,0.28)' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      U.roundRect(ctx, i * (pipW + gap), 0, pipW, 5, 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();

    // Label above the pit.
    ctx.save();
    ctx.translate(m.x + shakeX, m.y - 57);
    ctx.font = '800 9px "Avenir Next", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = stone ? '矿坑 · 石头层' : `矿坑 · ${depth}/${C.MINE_STONE_DEPTH}`;
    const w = ctx.measureText(text).width + 26;
    ctx.fillStyle = 'rgba(17,29,18,0.82)';
    U.roundRect(ctx, -w / 2, -9, w, 18, 6);
    ctx.fill();
    ctx.strokeStyle = near ? 'rgba(255,209,102,0.45)' : 'rgba(255,255,255,0.11)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = stone ? '#dbe3ea' : '#f7edcf';
    ctx.fillText(text, 0, 0.5);
    ctx.fillStyle = stone ? '#aeb6bd' : near ? '#ffd166' : '#8ed064';
    ctx.beginPath();
    ctx.arc(-w / 2 + 8, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  function drawBed(ctx, x, y, night, inside, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(58,38,22,0.28)';
    ctx.beginPath();
    ctx.ellipse(2, 6, 34, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Frame and legs.
    ctx.fillStyle = '#89592f';
    ctx.strokeStyle = '#3b2515';
    ctx.lineWidth = 1.8;
    U.roundRect(ctx, -33, -25, 66, 50, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5f3b22';
    ctx.fillRect(-30, 18, 7, 9);
    ctx.fillRect(23, 18, 7, 9);
    ctx.fillStyle = '#a87343';
    U.roundRect(ctx, -29, -21, 58, 42, 4);
    ctx.fill();

    // Mattress, pillow and blanket.
    ctx.fillStyle = '#eadfc6';
    U.roundRect(ctx, -26, -18, 52, 36, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(105,82,54,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#fff7e4';
    U.roundRect(ctx, -22, -14, 24, 12, 3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(144,116,78,0.42)';
    ctx.stroke();
    ctx.fillStyle = '#4f7f78';
    U.roundRect(ctx, 0, -14, 23, 29, 3);
    ctx.fill();
    ctx.fillStyle = '#6fa39a';
    ctx.fillRect(3, -11, 17, 3);
    ctx.fillRect(3, -2, 17, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(0, -14, 23, 4);

    if (night > 0.2 && inside) {
      ctx.fillStyle = `rgba(247,237,207,${0.45 + Math.sin(time * 2) * 0.18})`;
      ctx.font = '900 11px "Avenir Next", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Z', 30, -28 + Math.sin(time * 1.8) * 2);
      ctx.font = '900 8px "Avenir Next", "PingFang SC", sans-serif';
      ctx.fillText('z', 39, -38 + Math.cos(time * 1.6) * 2);
    }
    ctx.restore();
  }

  MC.drawHouseBack = function drawHouseBack(ctx, s, time) {
    const b = MC.getHouseBounds();
    const hx = C.HOUSE_X;
    const hy = C.HOUSE_Y;
    const wall = C.HOUSE_WALL;
    const inside = MC.isInsideHouse(s.player.x, s.player.y, 0);
    const near = U.dist(s.player.x, s.player.y, hx, hy) < 190;
    const night = s.darkness;

    ctx.save();

    // Ground shadow and stone foundation.
    ctx.fillStyle = 'rgba(27,44,25,0.25)';
    U.roundRect(ctx, b.x0 - 5, b.y0 + 2, C.HOUSE_W + 16, C.HOUSE_H + 14, 14);
    ctx.fill();
    ctx.fillStyle = '#5f4028';
    ctx.strokeStyle = '#2f2014';
    ctx.lineWidth = 2;
    U.roundRect(ctx, b.x0 - 2, b.y0 - 2, C.HOUSE_W + 4, C.HOUSE_H + 4, 9);
    ctx.fill();
    ctx.stroke();

    // Plank floor.
    const fx = b.x0 + wall;
    const fy = b.y0 + wall;
    const fw = C.HOUSE_W - wall * 2;
    const fh = C.HOUSE_H - wall * 2;
    ctx.fillStyle = '#ad8050';
    U.roundRect(ctx, fx, fy, fw, fh, 4);
    ctx.fill();
    ctx.save();
    U.roundRect(ctx, fx, fy, fw, fh, 4);
    ctx.clip();
    for (let yy = fy + 4; yy < fy + fh; yy += 14) {
      const band = Math.floor((yy - fy) / 14);
      ctx.fillStyle = band % 2 ? 'rgba(255,228,184,0.06)' : 'rgba(71,44,24,0.06)';
      ctx.fillRect(fx, yy, fw, 13);
      ctx.strokeStyle = 'rgba(83,52,28,0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(fx, yy + 0.5);
      ctx.lineTo(fx + fw, yy + 0.5);
      ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const sx = fx + 24 + (i * 53) % fw;
      ctx.strokeStyle = 'rgba(83,52,28,0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx + 0.5, fy);
      ctx.lineTo(sx + 0.5, fy + fh);
      ctx.stroke();
      ctx.fillStyle = 'rgba(83,52,28,0.35)';
      ctx.beginPath();
      ctx.ellipse(fx + 30 + (i * 79) % (fw - 40), fy + 22 + (i * 41) % (fh - 34), 2.4, 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(58,37,20,0.55)';
    ctx.lineWidth = 2;
    U.roundRect(ctx, fx, fy, fw, fh, 4);
    ctx.stroke();

    // Woven rug.
    const rugX = hx + 32;
    const rugY = hy + 22;
    ctx.fillStyle = 'rgba(72,39,32,0.55)';
    U.roundRect(ctx, rugX - 46, rugY - 26, 92, 52, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,203,150,0.32)';
    ctx.lineWidth = 1.5;
    U.roundRect(ctx, rugX - 41, rugY - 21, 82, 42, 7);
    ctx.stroke();
    ctx.fillStyle = 'rgba(178,88,69,0.45)';
    U.roundRect(ctx, rugX - 36, rugY - 16, 72, 32, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(246,229,194,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rugX - 26, rugY);
    ctx.lineTo(rugX + 26, rugY);
    ctx.moveTo(rugX, rugY - 12);
    ctx.lineTo(rugX, rugY + 12);
    ctx.stroke();

    drawBed(ctx, s.house.bedX, s.house.bedY, night, inside, time);

    // Gabled roof, drawn behind the cutaway walls.
    ctx.fillStyle = '#7c3f33';
    ctx.strokeStyle = '#321b18';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(b.x0 - 12, b.y0 - 12);
    ctx.lineTo(hx, b.y0 - 76);
    ctx.lineTo(b.x1 + 12, b.y0 - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(b.x0 - 12, b.y0 - 12);
    ctx.lineTo(hx, b.y0 - 76);
    ctx.lineTo(b.x1 + 12, b.y0 - 12);
    ctx.closePath();
    ctx.clip();
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      const yy = b.y0 - 12 - 64 * t;
      const half = (C.HOUSE_W / 2 + 12) * (1 - t);
      ctx.strokeStyle = 'rgba(48,24,22,0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx - half, yy);
      ctx.lineTo(hx + half, yy);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,191,142,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx + 12, b.y0 - 66);
    ctx.lineTo(b.x1 - 8, b.y0 - 18);
    ctx.stroke();
    ctx.restore();

    // Chimney and drifting smoke.
    const cx = b.x1 - 50;
    const cy = b.y0 - 58;
    ctx.fillStyle = '#6f7472';
    ctx.strokeStyle = '#2e3432';
    ctx.lineWidth = 1.8;
    ctx.fillRect(cx, cy, 20, 34);
    ctx.strokeRect(cx, cy, 20, 34);
    ctx.fillStyle = '#8d9390';
    ctx.fillRect(cx + 2, cy + 2, 16, 5);
    ctx.fillStyle = '#5b615f';
    ctx.fillRect(cx + 2, cy + 17, 16, 5);
    ctx.fillStyle = '#4d5351';
    ctx.fillRect(cx - 2, cy - 4, 24, 6);
    for (let i = 0; i < 3; i++) {
      const ph = time * 0.7 + i * 1.7;
      const sy = cy - 10 - ((ph * 15) % 34);
      const sx = cx + 10 + Math.sin(ph) * 5;
      ctx.globalAlpha = 0.18 * (1 - (cy - sy) / 40);
      ctx.fillStyle = '#dfe4df';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.5 + i * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Back wall face with a warm window.
    const wallTop = b.y0 - 18;
    ctx.fillStyle = '#78502f';
    ctx.strokeStyle = '#362315';
    ctx.lineWidth = 2;
    ctx.fillRect(b.x0, wallTop, C.HOUSE_W, wall + 18);
    ctx.strokeRect(b.x0, wallTop, C.HOUSE_W, wall + 18);
    ctx.strokeStyle = 'rgba(48,29,14,0.45)';
    ctx.lineWidth = 1;
    for (let yy = wallTop + 7; yy < b.y0 + wall; yy += 8) {
      ctx.beginPath();
      ctx.moveTo(b.x0 + 1, yy);
      ctx.lineTo(b.x1 - 1, yy);
      ctx.stroke();
    }
    for (let xx = b.x0 + 22; xx < b.x1; xx += 34) {
      ctx.beginPath();
      ctx.moveTo(xx + 0.5, wallTop + 1);
      ctx.lineTo(xx + 0.5, b.y0 + wall - 1);
      ctx.stroke();
    }
    const wx = hx + 24;
    const wy = wallTop + 7;
    const ww = 44;
    const wh = 19;
    if (night > 0.08) {
      const glow = glowSprite(255, 206, 122);
      ctx.globalAlpha = night * 0.5;
      ctx.drawImage(glow, wx - 18, wy - 18, ww + 36, wh + 36);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = night > 0.35
      ? `rgba(255,216,140,${0.6 + Math.sin(time * 1.6) * 0.12})`
      : 'rgba(166,211,226,0.82)';
    ctx.fillRect(wx, wy, ww, wh);
    ctx.strokeStyle = '#3a2515';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh / 2);
    ctx.lineTo(wx + ww, wy + wh / 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(wx + 3, wy + 3, 10, 2);

    // Side walls.
    ctx.fillStyle = '#6b4529';
    ctx.strokeStyle = '#332114';
    ctx.lineWidth = 2;
    ctx.fillRect(b.x0, b.y0, wall, C.HOUSE_H);
    ctx.strokeRect(b.x0, b.y0, wall, C.HOUSE_H);
    ctx.fillRect(b.x1 - wall, b.y0, wall, C.HOUSE_H);
    ctx.strokeRect(b.x1 - wall, b.y0, wall, C.HOUSE_H);
    ctx.strokeStyle = 'rgba(44,27,13,0.5)';
    ctx.lineWidth = 1;
    for (let yy = b.y0 + 14; yy < b.y1; yy += 13) {
      ctx.beginPath();
      ctx.moveTo(b.x0 + 1, yy);
      ctx.lineTo(b.x0 + wall - 1, yy);
      ctx.moveTo(b.x1 - wall + 1, yy);
      ctx.lineTo(b.x1 - 1, yy);
      ctx.stroke();
    }
    ctx.fillStyle = '#8d603a';
    ctx.fillRect(b.x0 + 2, b.y0 - 2, wall - 4, 5);
    ctx.fillRect(b.x1 - wall + 2, b.y0 - 2, wall - 4, 5);

    // Hanging label above the roof.
    ctx.save();
    ctx.translate(hx, b.y0 - 98);
    ctx.font = '800 9px "Avenir Next", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = inside ? '营地小屋 · 安全' : '营地小屋';
    const w = ctx.measureText(label).width + 26;
    ctx.fillStyle = 'rgba(17,29,18,0.84)';
    U.roundRect(ctx, -w / 2, -9, w, 18, 6);
    ctx.fill();
    ctx.strokeStyle = near ? 'rgba(255,209,102,0.45)' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#f7edcf';
    ctx.fillText(label, 0, 0.5);
    ctx.fillStyle = inside || near ? '#ffd166' : '#8ed064';
    ctx.beginPath();
    ctx.arc(-w / 2 + 8, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  };

  MC.drawHouseFront = function drawHouseFront(ctx, s, time) {
    const b = MC.getHouseBounds();
    const hx = C.HOUSE_X;
    const wall = C.HOUSE_WALL;
    const doorHalf = C.HOUSE_DOOR_W / 2;
    const doorL = hx - doorHalf;
    const doorR = hx + doorHalf;
    const top = b.y1 - wall - 8;

    ctx.save();
    const segment = (x0, x1) => {
      ctx.fillStyle = '#744a2b';
      ctx.strokeStyle = '#332114';
      ctx.lineWidth = 2;
      ctx.fillRect(x0, top, x1 - x0, b.y1 - top);
      ctx.strokeRect(x0, top, x1 - x0, b.y1 - top);
      ctx.strokeStyle = 'rgba(44,27,13,0.5)';
      ctx.lineWidth = 1;
      for (let yy = top + 8; yy < b.y1; yy += 8) {
        ctx.beginPath();
        ctx.moveTo(x0 + 1, yy);
        ctx.lineTo(x1 - 1, yy);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,218,164,0.12)';
      ctx.fillRect(x0 + 1, top + 1, x1 - x0 - 2, 3);
    };
    segment(b.x0, doorL);
    segment(doorR, b.x1);

    // Door posts and a stone step.
    ctx.fillStyle = '#4c2f1b';
    ctx.strokeStyle = '#2a1a0f';
    ctx.lineWidth = 1.6;
    ctx.fillRect(doorL - 4, top - 3, 7, b.y1 - top + 5);
    ctx.strokeRect(doorL - 4, top - 3, 7, b.y1 - top + 5);
    ctx.fillRect(doorR - 3, top - 3, 7, b.y1 - top + 5);
    ctx.strokeRect(doorR - 3, top - 3, 7, b.y1 - top + 5);
    ctx.fillStyle = '#8a8a80';
    ctx.strokeStyle = '#4e504a';
    ctx.lineWidth = 1.2;
    U.roundRect(ctx, hx - 34, b.y1 - 2, 68, 9, 3);
    ctx.fill();
    ctx.stroke();

    // Doormat.
    ctx.fillStyle = '#9a7a4f';
    ctx.strokeStyle = '#4a3320';
    ctx.lineWidth = 1.2;
    U.roundRect(ctx, hx - 29, b.y1 + 7, 58, 12, 3);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(66,44,26,0.55)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(hx - 23, b.y1 + 10 + i * 3.4);
      ctx.lineTo(hx + 23, b.y1 + 10 + i * 3.4);
      ctx.stroke();
    }

    // Warm glow spilling out of the doorway at night.
    if (s.darkness > 0.12) {
      const glow = glowSprite(255, 196, 102);
      ctx.globalAlpha = s.darkness * 0.32;
      ctx.drawImage(glow, hx - 55, b.y1 - 44, 110, 92);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  /* =========================================================
     Village: farms, cottages, well, lamps, villagers, golems
     ========================================================= */
  const HUT_STYLES = [
    { roof: '#8f4c39', roofDark: '#5b2e26', wall: '#8c5c35', dark: '#3d2716', trim: '#b88752' },
    { roof: '#68704c', roofDark: '#3e442f', wall: '#7d6240', dark: '#382918', trim: '#aa8a5b' },
    { roof: '#82553d', roofDark: '#4e3023', wall: '#91663d', dark: '#432a18', trim: '#c0915c' },
    { roof: '#756044', roofDark: '#463828', wall: '#835b39', dark: '#382517', trim: '#b48858' },
    { roof: '#5d6264', roofDark: '#2f3537', wall: '#8b8274', dark: '#3c3833', trim: '#b7a98e' }
  ];

  /** 农田里的麦子：growth 0 是刚播种的嫩芽，3 是金黄成熟的麦穗。 */
  MC.drawVillageFarms = function drawVillageFarms(ctx, v, time) {
    for (let f = 0; f < v.farms.length; f++) {
      const farm = v.farms[f];
      const x0 = farm.x - farm.w / 2;
      const y0 = farm.y - farm.h / 2;
      const rowH = farm.h / (farm.rows * 2);
      const growth = U.clamp(farm.growth || 0, 0, 3);
      const ripe = growth >= 3;
      const height = 3 + growth * 3;
      for (let r = 0; r < farm.rows; r++) {
        const yy = y0 + rowH * (r * 2 + 1);
        const offset = r % 2 ? 7 : 0;
        for (let x = x0 + 10 + offset; x < x0 + farm.w - 7; x += 15) {
          const sway = Math.sin(time * 1.35 + x * 0.08 + r) * (0.8 + growth * 0.2);
          ctx.save();
          ctx.translate(x, yy + 8);
          ctx.rotate(sway * 0.025);
          ctx.strokeStyle = ripe ? '#b99a4e' : '#6f8f45';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -height);
          ctx.stroke();
          if (growth >= 1) {
            ctx.strokeStyle = ripe ? '#c8a955' : '#7da24e';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(0, -height * 0.45);
            ctx.lineTo(-2.5, -height * 0.72);
            ctx.moveTo(0, -height * 0.6);
            ctx.lineTo(2.5, -height * 0.82);
            ctx.stroke();
          }
          if (growth >= 2) {
            ctx.fillStyle = ripe ? '#e4c268' : '#a8b562';
            ctx.fillRect(-2, -height - 3, 4, ripe ? 6 : 4);
            if (ripe) {
              ctx.fillStyle = '#f0d98a';
              ctx.fillRect(-1, -height - 5, 2, 2);
              ctx.fillRect(-3.5, -height - 1, 1.5, 2);
              ctx.fillRect(2, -height - 1, 1.5, 2);
            }
          } else if (growth === 0) {
            ctx.fillStyle = '#8fae5c';
            ctx.fillRect(-2, -height - 1, 1.5, 2);
            ctx.fillRect(1, -height - 0.5, 1.5, 2);
          }
          ctx.restore();
        }
      }
      // A low scarecrow keeps watch over the top plot.
      if (f === 0) {
        const sx = x0 + farm.w - 13;
        const sy = y0 + 10;
        ctx.strokeStyle = '#6b4a29';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy + 15);
        ctx.lineTo(sx, sy - 15);
        ctx.moveTo(sx - 10, sy - 5);
        ctx.lineTo(sx + 10, sy - 5);
        ctx.stroke();
        ctx.fillStyle = '#9e7748';
        ctx.fillRect(sx - 6, sy - 12, 12, 11);
        ctx.fillStyle = '#d1ad58';
        ctx.beginPath();
        ctx.arc(sx, sy - 16, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6b4a29';
        ctx.fillRect(sx - 4, sy - 22, 8, 3);
        ctx.fillStyle = '#3f3022';
        ctx.fillRect(sx - 3, sy - 17, 2, 2);
        ctx.fillRect(sx + 1, sy - 17, 2, 2);
      }
    }
  };

  function drawHutWallSegment(ctx, x, y, w, h, style) {
    ctx.fillStyle = style.wall;
    ctx.strokeStyle = style.dark;
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(46,28,15,0.42)';
    ctx.lineWidth = 1;
    const horizontal = w > h;
    if (horizontal) {
      for (let yy = y + 7; yy < y + h; yy += 7) {
        ctx.beginPath();
        ctx.moveTo(x + 1, yy);
        ctx.lineTo(x + w - 1, yy);
        ctx.stroke();
      }
    } else {
      for (let xx = x + 8; xx < x + w; xx += 8) {
        ctx.beginPath();
        ctx.moveTo(xx, y + 1);
        ctx.lineTo(xx, y + h - 1);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(255,225,174,0.11)';
    ctx.fillRect(x + 1, y + 1, Math.max(2, w - 2), 2);
  }

  /** 民居前半部分：地板、侧墙、后墙与屋顶，按顶部 y 排序绘制。 */
  MC.drawVillageHutBack = function drawVillageHutBack(ctx, hut, s, time) {
    const style = HUT_STYLES[hut.tone % HUT_STYLES.length];
    const x0 = hut.x - hut.w / 2;
    const y0 = hut.y - hut.h / 2;
    const x1 = hut.x + hut.w / 2;
    const y1 = hut.y + hut.h / 2;
    const t = hut.wall;
    const doorL = hut.x - hut.doorW / 2;
    const doorR = hut.x + hut.doorW / 2;
    const night = s.darkness;
    ctx.save();

    // Ground shadow and dark wooden foundation.
    ctx.fillStyle = 'rgba(27,44,25,0.24)';
    U.roundRect(ctx, x0 - 4, y0 + 3, hut.w + 14, hut.h + 11, 12);
    ctx.fill();
    ctx.fillStyle = '#5d4129';
    ctx.strokeStyle = '#2e2014';
    ctx.lineWidth = 2;
    U.roundRect(ctx, x0 - 2, y0 - 2, hut.w + 4, hut.h + 4, 7);
    ctx.fill();
    ctx.stroke();

    // Roof sits above the back wall, like a cutaway cottage.
    ctx.fillStyle = style.roof;
    ctx.strokeStyle = style.roofDark;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x0 - 11, y0 - 5);
    ctx.lineTo(hut.x, y0 - 56);
    ctx.lineTo(x1 + 11, y0 - 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0 - 11, y0 - 5);
    ctx.lineTo(hut.x, y0 - 56);
    ctx.lineTo(x1 + 11, y0 - 5);
    ctx.closePath();
    ctx.clip();
    for (let i = 1; i <= 4; i++) {
      const tt = i / 5;
      const yy = y0 - 5 - 50 * tt;
      const half = (hut.w / 2 + 11) * (1 - tt);
      ctx.strokeStyle = 'rgba(41,23,18,0.38)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hut.x - half, yy);
      ctx.lineTo(hut.x + half, yy);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,205,150,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hut.x + 10, y0 - 47);
    ctx.lineTo(x1 - 5, y0 - 11);
    ctx.stroke();
    ctx.restore();

    // Floorboards.
    const fx = x0 + t;
    const fy = y0 + t;
    const fw = hut.w - t * 2;
    const fh = hut.h - t * 2;
    ctx.fillStyle = '#ad8050';
    U.roundRect(ctx, fx, fy, fw, fh, 3);
    ctx.fill();
    ctx.save();
    U.roundRect(ctx, fx, fy, fw, fh, 3);
    ctx.clip();
    for (let yy = fy + 5; yy < fy + fh; yy += 12) {
      ctx.strokeStyle = 'rgba(83,52,28,0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(fx, yy + 0.5);
      ctx.lineTo(fx + fw, yy + 0.5);
      ctx.stroke();
    }
    // A small rug and table give each home a lived-in look.
    ctx.fillStyle = 'rgba(82,47,36,0.52)';
    U.roundRect(ctx, fx + fw * 0.22, fy + fh * 0.34, fw * 0.46, fh * 0.42, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(234,205,155,0.28)';
    ctx.lineWidth = 1;
    U.roundRect(ctx, fx + fw * 0.25, fy + fh * 0.37, fw * 0.4, fh * 0.36, 4);
    ctx.stroke();
    ctx.fillStyle = '#7b512e';
    ctx.fillRect(fx + 9, fy + fh - 27, 25, 16);
    ctx.strokeStyle = '#3c2818';
    ctx.strokeRect(fx + 9, fy + fh - 27, 25, 16);
    ctx.fillStyle = '#d2a166';
    ctx.fillRect(fx + 11, fy + fh - 25, 21, 3);
    ctx.fillStyle = '#587a4f';
    ctx.beginPath();
    ctx.arc(fx + 16, fy + fh - 30, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 铁匠铺内部：炉膛、铁砧与武器架。
    if (hut.shop) {
      const fx = hut.x - 46;
      const fy = y0 + 18;
      if (s.darkness > 0.08) {
        const glow = glowSprite(255, 160, 70);
        ctx.globalAlpha = s.darkness * 0.5;
        ctx.drawImage(glow, fx - 42, fy - 32, 84, 74);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = '#5d544c';
      ctx.strokeStyle = '#2e2723';
      ctx.lineWidth = 2;
      U.roundRect(ctx, fx - 30, fy - 8, 60, 30, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3a2c23';
      U.roundRect(ctx, fx - 20, fy + 2, 40, 18, 8);
      ctx.fill();
      const forge = ctx.createRadialGradient(fx, fy + 11, 2, fx, fy + 11, 26);
      forge.addColorStop(0, 'rgba(255,214,120,0.95)');
      forge.addColorStop(0.5, 'rgba(255,128,42,0.55)');
      forge.addColorStop(1, 'rgba(255,100,30,0)');
      ctx.fillStyle = forge;
      ctx.beginPath();
      ctx.arc(fx, fy + 11, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6a6f6d';
      ctx.fillRect(fx + 16, y0 - 44, 14, 40);
      ctx.strokeStyle = '#333a38';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(fx + 16, y0 - 44, 14, 40);

      const ax = hut.x - 44;
      const ay = hut.y - 6;
      ctx.fillStyle = '#3f464a';
      ctx.strokeStyle = '#20262a';
      ctx.fillRect(ax - 10, ay + 4, 20, 5);
      ctx.strokeRect(ax - 10, ay + 4, 20, 5);
      ctx.fillStyle = '#5e676c';
      ctx.fillRect(ax - 5, ay - 1, 10, 6);
      U.roundRect(ctx, ax - 13, ay - 10, 26, 8, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8d979c';
      ctx.fillRect(ax - 11, ay - 9, 22, 2);

      ctx.strokeStyle = '#6b4a29';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1 - 26, y0 + 20);
      ctx.lineTo(x1 - 26, y0 + 58);
      ctx.moveTo(x1 - 34, y0 + 26);
      ctx.lineTo(x1 - 18, y0 + 26);
      ctx.stroke();
      ctx.strokeStyle = '#b8c3ca';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x1 - 30, y0 + 46);
      ctx.lineTo(x1 - 20, y0 + 26);
      ctx.stroke();

      ctx.save();
      ctx.translate(hut.x, y0 - 72);
      ctx.font = '800 10px "Avenir Next", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const text = '铁匠铺 · 交易';
      const w = ctx.measureText(text).width + 28;
      ctx.fillStyle = 'rgba(48,28,14,0.9)';
      U.roundRect(ctx, -w / 2, -10, w, 20, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,190,110,0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.fillText(text, 0, 0.5);
      ctx.restore();
    }

    // Side walls.
    drawHutWallSegment(ctx, x0, y0, t, hut.h, style);
    drawHutWallSegment(ctx, x1 - t, y0, t, hut.h, style);

    // Back wall, with a doorway on north-facing homes.
    if (hut.door === 'north') {
      drawHutWallSegment(ctx, x0, y0, doorL - x0, t, style);
      drawHutWallSegment(ctx, doorR, y0, x1 - doorR, t, style);
      ctx.fillStyle = '#4c2f1b';
      ctx.fillRect(doorL - 3, y0 - 3, 6, t + 5);
      ctx.fillRect(doorR - 3, y0 - 3, 6, t + 5);
      ctx.fillStyle = '#8a8a80';
      ctx.strokeStyle = '#4e504a';
      ctx.lineWidth = 1.2;
      U.roundRect(ctx, hut.x - 25, y0 - 17, 50, 9, 3);
      ctx.fill();
      ctx.stroke();
    } else {
      drawHutWallSegment(ctx, x0, y0, hut.w, t, style);
      // Warm little window.
      const wx = hut.x + 8;
      const wy = y0 + 1;
      if (night > 0.08) {
        const glow = glowSprite(255, 206, 122);
        ctx.globalAlpha = night * 0.38;
        ctx.drawImage(glow, wx - 14, wy - 11, 52, 36);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = night > 0.35
        ? `rgba(255,216,140,${0.58 + Math.sin(time * 1.7 + hut.x) * 0.1})`
        : 'rgba(166,211,226,0.82)';
      ctx.fillRect(wx, wy, 24, 8);
      ctx.strokeStyle = '#3a2515';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(wx, wy, 24, 8);
      ctx.beginPath();
      ctx.moveTo(wx + 12, wy);
      ctx.lineTo(wx + 12, wy + 8);
      ctx.stroke();
    }

    // Flower box under the side wall.
    ctx.fillStyle = '#6b4529';
    ctx.fillRect(x0 + 3, y1 - 27, 7, 16);
    ctx.fillStyle = '#d98c86';
    ctx.beginPath();
    ctx.arc(x0 + 6, y1 - 29, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8ca6c';
    ctx.beginPath();
    ctx.arc(x0 + 9, y1 - 32, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  /** 民居前半部分：南侧门墙。 */
  MC.drawVillageHutFront = function drawVillageHutFront(ctx, hut) {
    const style = HUT_STYLES[hut.tone % HUT_STYLES.length];
    const x0 = hut.x - hut.w / 2;
    const x1 = hut.x + hut.w / 2;
    const y1 = hut.y + hut.h / 2;
    const t = hut.wall;
    const top = y1 - t;
    ctx.save();
    if (hut.door === 'south') {
      const doorL = hut.x - hut.doorW / 2;
      const doorR = hut.x + hut.doorW / 2;
      drawHutWallSegment(ctx, x0, top, doorL - x0, t, style);
      drawHutWallSegment(ctx, doorR, top, x1 - doorR, t, style);
      ctx.fillStyle = '#4c2f1b';
      ctx.strokeStyle = '#2a1a0f';
      ctx.lineWidth = 1.4;
      ctx.fillRect(doorL - 3, top - 3, 6, t + 5);
      ctx.strokeRect(doorL - 3, top - 3, 6, t + 5);
      ctx.fillRect(doorR - 3, top - 3, 6, t + 5);
      ctx.strokeRect(doorR - 3, top - 3, 6, t + 5);
      ctx.fillStyle = '#8a8a80';
      ctx.strokeStyle = '#4e504a';
      ctx.lineWidth = 1.1;
      U.roundRect(ctx, hut.x - 25, y1 - 1, 50, 7, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9a7a4f';
      U.roundRect(ctx, hut.x - 21, y1 + 6, 42, 9, 2);
      ctx.fill();
    } else {
      drawHutWallSegment(ctx, x0, top, hut.w, t, style);
      ctx.fillStyle = style.trim;
      ctx.fillRect(x0 + 2, y1 - 3, hut.w - 4, 3);
    }
    ctx.restore();
  };

  MC.drawVillageWell = function drawVillageWell(ctx, v, s, time) {
    const w = v.well;
    ctx.save();
    ctx.translate(w.x, w.y);
    ctx.fillStyle = 'rgba(25,39,24,0.25)';
    ctx.beginPath();
    ctx.ellipse(2, 5, 35, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7f8076';
    ctx.strokeStyle = '#454740';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 1, 30, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#575b55';
    ctx.beginPath();
    ctx.ellipse(0, 0, 21, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#25616a';
    ctx.beginPath();
    ctx.ellipse(0, 1, 17, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(159,230,225,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(-3 + Math.sin(time * 1.2) * 2, 0, 9, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Stone blocks around the rim.
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2;
      const x = Math.cos(a) * 26;
      const y = Math.sin(a) * 17;
      ctx.fillStyle = i % 2 ? '#91938a' : '#73766e';
      ctx.beginPath();
      ctx.ellipse(x, y, 5.2, 4, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#454740';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Bucket and rope.
    ctx.strokeStyle = '#b69866';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(10, -8);
    ctx.lineTo(16, -13);
    ctx.stroke();
    ctx.fillStyle = '#9b7545';
    ctx.fillRect(15, -18, 8, 7);
    ctx.strokeStyle = '#4e3a22';
    ctx.strokeRect(15, -18, 8, 7);
    ctx.fillStyle = '#4e3a22';
    ctx.fillRect(16, -19, 6, 2);
    ctx.restore();
  };

  MC.drawVillageLamp = function drawVillageLamp(ctx, lamp, s, time) {
    ctx.save();
    ctx.translate(lamp.x, lamp.y);
    ctx.fillStyle = 'rgba(28,42,24,0.24)';
    ctx.beginPath();
    ctx.ellipse(2, 2, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4a29';
    ctx.strokeStyle = '#342315';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-2, -38, 4, 39);
    ctx.strokeRect(-2, -38, 4, 39);
    ctx.fillStyle = '#8b6137';
    ctx.fillRect(-8, -42, 16, 4);
    ctx.fillStyle = '#3b3a32';
    ctx.fillRect(-6, -53, 12, 12);
    ctx.strokeStyle = '#1e1f1a';
    ctx.strokeRect(-6, -53, 12, 12);
    const glowA = 0.3 + 0.65 * s.darkness;
    if (s.darkness > 0.08) {
      const glow = glowSprite(255, 190, 92);
      ctx.globalAlpha = s.darkness * 0.55;
      ctx.drawImage(glow, -34, -81, 68, 68);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = `rgba(255,216,132,${glowA + Math.sin(time * 2.1 + lamp.x) * 0.08})`;
    ctx.fillRect(-4, -51, 8, 8);
    ctx.fillStyle = 'rgba(255,249,210,0.8)';
    ctx.fillRect(-2, -49, 3, 3);
    ctx.fillStyle = '#4a3921';
    ctx.fillRect(-7, -41, 14, 3);
    ctx.restore();
  };

  MC.drawVillageSign = function drawVillageSign(ctx, v) {
    const sign = v.sign;
    ctx.save();
    ctx.translate(sign.x, sign.y);
    ctx.fillStyle = 'rgba(28,42,24,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4a29';
    ctx.strokeStyle = '#352315';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-2, -27, 4, 29);
    ctx.strokeRect(-2, -27, 4, 29);
    ctx.fillStyle = '#a67a4b';
    ctx.strokeStyle = '#4a301c';
    ctx.lineWidth = 1.5;
    U.roundRect(ctx, -sign.w / 2, -46, sign.w, sign.h, 3);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(76,48,27,0.55)';
    ctx.beginPath();
    ctx.moveTo(-sign.w / 2 + 4, -41);
    ctx.lineTo(sign.w / 2 - 4, -41);
    ctx.moveTo(-sign.w / 2 + 4, -36);
    ctx.lineTo(sign.w / 2 - 4, -36);
    ctx.stroke();
    ctx.fillStyle = '#392519';
    ctx.font = '800 10px "Avenir Next", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('方块村', 0, -30);
    ctx.restore();
  };

  /** 着火目标脚下的火焰与橙色光晕。 */
  MC.drawBurnFX = function drawBurnFX(ctx, x, y, target, time) {
    if (!target || !(target.burnT > 0)) return;
    ctx.save();
    const glow = glowSprite(255, 150, 60);
    ctx.globalAlpha = 0.3 + Math.sin(time * 18) * 0.07;
    ctx.drawImage(glow, x - 26, y - 48, 52, 50);
    ctx.globalAlpha = 1;
    for (let i = 0; i < 3; i++) {
      const ph = time * 7 + i * 2.1;
      const fx = x + Math.sin(ph) * 7;
      const fy = y - 8 - ((ph * 9) % 20);
      const size = 7 + (i % 2) * 4;
      ctx.fillStyle = i === 0 ? 'rgba(255,224,140,0.9)' : i === 1 ? 'rgba(255,150,60,0.8)' : 'rgba(255,96,40,0.7)';
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx - 4, fy + size * 0.6, fx, fy + size);
      ctx.quadraticCurveTo(fx + 4, fy + size * 0.6, fx, fy);
      ctx.fill();
    }
    ctx.restore();
  };

  MC.drawVillager = function drawVillager(ctx, person, s, time) {
    MC.drawBurnFX(ctx, person.x, person.y, person, time);
    if (person.dying && person.dyingT > 1) return;
    const near = U.dist(s.player.x, s.player.y, person.x, person.y) < 210;
    const flip = Math.cos(person.facing) < -0.1 ? -1 : 1;
    const bob = Math.sin(person.walk) * 1.1;
    const step = Math.sin(person.walk) * 2.2;
    const fade = person.dying ? Math.max(0, 1 - person.dyingT) : 1;
    const flashAlpha = person.flash > 0 ? 0.55 + 0.45 * (1 - person.flash / 0.16) : 1;
    const hitShake = person.flash > 0 ? Math.sin(time * 70) * 1.6 : 0;
    const scale = person.baby ? 0.56 : 1;
    ctx.save();
    ctx.globalAlpha = fade * flashAlpha;
    ctx.translate(person.x + hitShake, person.y);
    ctx.fillStyle = 'rgba(27,44,25,0.22)';
    ctx.beginPath();
    ctx.ellipse(1, 2, 10 * scale, 4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    if (person.dying) ctx.rotate(Math.min(1, person.dyingT * 3) * Math.PI * 0.42);
    ctx.translate(0, -bob);
    ctx.scale(flip * scale, scale);
    // Legs.
    ctx.strokeStyle = '#5f4630';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3, -11);
    ctx.lineTo(-4 + step, -2);
    ctx.moveTo(4, -11);
    ctx.lineTo(5 - step, -2);
    ctx.stroke();
    // Robe.
    ctx.fillStyle = person.robe;
    ctx.strokeStyle = 'rgba(47,35,24,0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7, -31);
    ctx.lineTo(7, -31);
    ctx.lineTo(10, -10);
    ctx.lineTo(-10, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(-6, -27, 12, 3);
    // Folded arms.
    ctx.strokeStyle = person.robe;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-7, -24);
    ctx.lineTo(0, -19);
    ctx.lineTo(7, -24);
    ctx.stroke();
    ctx.fillStyle = '#c5966a';
    ctx.fillRect(-2, -21, 4, 4);
    // Head and characteristic nose.
    ctx.fillStyle = '#cf9f72';
    ctx.strokeStyle = '#5b3f28';
    ctx.lineWidth = 1.2;
    U.roundRect(ctx, -7, -44, 14, 14, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3a2a1d';
    ctx.fillRect(-5, -39, 2, 2);
    ctx.fillRect(3, -39, 2, 2);
    ctx.fillStyle = '#b9825b';
    ctx.fillRect(0, -36, 4, 5);
    ctx.fillStyle = '#6c4d32';
    ctx.fillRect(-7, -46, 14, 4);
    // 农民戴一顶宽檐草帽。
    if (person.farmer && !person.baby) {
      ctx.fillStyle = '#d9b45c';
      ctx.strokeStyle = '#6b4a29';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, -46, 11, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c9a04a';
      U.roundRect(ctx, -4.5, -52, 9, 7, 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // 村民血量：常驻血条与数字，方便判断还能承受几次攻击。
    if (!person.dying) {
      const w = person.baby ? 24 : 32;
      const y = person.y - (person.baby ? 54 : 79);
      ctx.save();
      ctx.fillStyle = 'rgba(20,14,14,0.7)';
      U.roundRect(ctx, person.x - w / 2, y, w, 4, 2);
      ctx.fill();
      const ratio = U.clamp(person.hp / person.maxHp, 0, 1);
      ctx.fillStyle = ratio > 0.5 ? '#9ac95b' : ratio > 0.25 ? '#e9b052' : '#ff6b5f';
      U.roundRect(ctx, person.x - w / 2, y, w * ratio, 4, 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,219,0.8)';
      ctx.font = '800 7px "Avenir Next", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`${Math.ceil(person.hp)}/${person.maxHp}`, person.x, y - 1.5);
      ctx.restore();
    }

    if (near && !person.dying) {
      ctx.save();
      ctx.font = '800 8px "Avenir Next", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const text = person.baby ? '幼年村民' : person.shopkeeper ? '铁匠' : person.farmer ? '农民' : '村民';
      const w = ctx.measureText(text).width + 18;
      const labelY = person.y - (person.baby ? 44 : 65);
      ctx.fillStyle = 'rgba(20,30,20,0.78)';
      U.roundRect(ctx, person.x - w / 2, labelY, w, 15, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#f0e7ce';
      ctx.fillText(text, person.x, labelY + 7.5);
      ctx.restore();
    }
    // 夜里回屋睡觉时冒出缓缓上升的 Zzz。
    if (person.sleeping && !person.dying) {
      ctx.save();
      ctx.font = '800 9px "Avenir Next", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(240,231,206,${0.7 + 0.25 * Math.sin(time * 2.2)})`;
      const zy = person.y - (person.baby ? 70 : 92) - Math.sin(time * 1.6) * 3;
      ctx.fillText('z', person.x + 15, zy);
      ctx.font = '800 8px "Avenir Next", "PingFang SC", sans-serif';
      ctx.fillText('z', person.x + 24, zy - 9);
      ctx.restore();
    }
  };

  MC.drawGolem = function drawGolem(ctx, g, s, time) {
    if (g.dying && g.dyingT > 1.4) return;
    MC.drawBurnFX(ctx, g.x, g.y, g, time);
    const near = U.dist(s.player.x, s.player.y, g.x, g.y) < 250;
    const angry = s.villageAnger > 0;
    const flip = Math.cos(g.facing) < -0.1 ? -1 : 1;
    const bob = Math.sin(g.walk) * 1.4;
    const step = Math.sin(g.walk) * 3;
    const swing = g.attackAnim > 0 ? Math.sin((1 - g.attackAnim / 0.38) * Math.PI) : 0;
    const fade = g.dying ? Math.max(0, 1 - g.dyingT / 1.4) : 1;
    const flashAlpha = g.flash > 0 ? 0.55 + 0.45 * (1 - g.flash / 0.16) : 1;
    const hitShake = g.flash > 0 ? Math.sin(time * 70) * 1.8 : 0;
    ctx.save();
    ctx.globalAlpha = fade * flashAlpha;
    ctx.translate(g.x + hitShake, g.y);
    ctx.fillStyle = 'rgba(26,41,24,0.27)';
    ctx.beginPath();
    ctx.ellipse(2, 3, 19, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    if (g.dying) ctx.rotate(Math.min(1, g.dyingT * 2.4) * Math.PI * 0.4);
    ctx.translate(0, -bob);
    ctx.scale(flip, 1);

    // Heavy block legs.
    ctx.fillStyle = '#8d948c';
    ctx.strokeStyle = '#4b514a';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-12 + step, -33, 9, 31);
    ctx.strokeRect(-12 + step, -33, 9, 31);
    ctx.fillRect(4 - step, -33, 9, 31);
    ctx.strokeRect(4 - step, -33, 9, 31);
    ctx.fillStyle = '#6d746d';
    ctx.fillRect(-13 + step, -7, 11, 6);
    ctx.fillRect(3 - step, -7, 11, 6);

    // Broad iron torso.
    const body = ctx.createLinearGradient(-15, -66, 15, -32);
    body.addColorStop(0, '#d2d6ce');
    body.addColorStop(0.45, '#aab1a8');
    body.addColorStop(1, '#7b837b');
    ctx.fillStyle = body;
    ctx.strokeStyle = '#464e47';
    ctx.lineWidth = 2;
    U.roundRect(ctx, -17, -68, 34, 37, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(66,75,66,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-15, -55);
    ctx.lineTo(15, -55);
    ctx.moveTo(-9, -46);
    ctx.lineTo(-3, -39);
    ctx.moveTo(6, -61);
    ctx.lineTo(11, -51);
    ctx.stroke();
    // Vines on the shoulder.
    ctx.strokeStyle = '#5e7d45';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -64);
    ctx.lineTo(-9, -56);
    ctx.lineTo(-12, -49);
    ctx.stroke();
    ctx.fillStyle = '#739752';
    ctx.beginPath();
    ctx.arc(-10, -58, 2.4, 0, Math.PI * 2);
    ctx.arc(-12, -49, 2, 0, Math.PI * 2);
    ctx.fill();

    // Long arms; both lift for the smash.
    ctx.strokeStyle = '#a7aea5';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, -61);
    ctx.lineTo(-21, -43 + swing * 5);
    ctx.lineTo(-19, -23 - swing * 15);
    ctx.moveTo(13, -61);
    ctx.lineTo(21, -43 + swing * 5);
    ctx.lineTo(19, -23 - swing * 15);
    ctx.stroke();
    ctx.strokeStyle = '#4f564f';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-21, -43 + swing * 5);
    ctx.lineTo(-19, -23 - swing * 15);
    ctx.moveTo(21, -43 + swing * 5);
    ctx.lineTo(19, -23 - swing * 15);
    ctx.stroke();
    ctx.fillStyle = '#c4c9c0';
    ctx.strokeStyle = '#4b534b';
    ctx.lineWidth = 1.3;
    ctx.fillRect(-24, -28 - swing * 15, 10, 8);
    ctx.strokeRect(-24, -28 - swing * 15, 10, 8);
    ctx.fillRect(14, -28 - swing * 15, 10, 8);
    ctx.strokeRect(14, -28 - swing * 15, 10, 8);

    // Blocky head and heavy brow.
    ctx.fillStyle = '#b8beb5';
    ctx.strokeStyle = '#4a514a';
    ctx.lineWidth = 1.8;
    U.roundRect(ctx, -11, -88, 22, 19, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8d958c';
    ctx.fillRect(-8, -83, 16, 4);
    ctx.fillStyle = angry ? '#ff6658' : '#3f473f';
    ctx.fillRect(-6, -75, 3, 2.5);
    ctx.fillRect(3, -75, 3, 2.5);
    ctx.fillStyle = '#7c857c';
    ctx.fillRect(-2, -73, 4, 5);
    ctx.fillStyle = '#66705f';
    ctx.fillRect(-9, -69, 18, 2);
    ctx.restore();

    // 铁傀儡血量：常驻血条与数字，100 点打空才会倒下。
    if (!g.dying) {
      const w = 54;
      const y = g.y - 124;
      ctx.save();
      ctx.fillStyle = 'rgba(20,14,14,0.7)';
      U.roundRect(ctx, g.x - w / 2, y, w, 5, 2.5);
      ctx.fill();
      const ratio = U.clamp(g.hp / g.maxHp, 0, 1);
      ctx.fillStyle = ratio > 0.5 ? '#9ac95b' : ratio > 0.25 ? '#e9b052' : '#ff6b5f';
      U.roundRect(ctx, g.x - w / 2, y, w * ratio, 5, 2.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,219,0.75)';
      ctx.font = '800 7px "Avenir Next", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`${Math.ceil(g.hp)}/${g.maxHp}`, g.x, y - 1.5);
      ctx.restore();
    }

    if (near && !g.dying) {
      ctx.save();
      ctx.font = '800 9px "Avenir Next", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const text = angry ? '愤怒的铁傀儡' : '铁傀儡';
      const w = ctx.measureText(text).width + 20;
      ctx.fillStyle = angry ? 'rgba(55,20,18,0.88)' : 'rgba(19,30,21,0.82)';
      U.roundRect(ctx, g.x - w / 2, g.y - 107, w, 16, 5);
      ctx.fill();
      ctx.strokeStyle = angry ? 'rgba(255,126,105,0.55)' : 'rgba(206,219,194,0.24)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = angry ? '#ffd1c7' : '#e7edd9';
      ctx.fillText(text, g.x, g.y - 99);
      ctx.fillStyle = angry ? '#ff6a5d' : '#9fcb78';
      ctx.beginPath();
      ctx.arc(g.x - w / 2 + 7, g.y - 99, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  MC.drawDrop = function drawDrop(ctx, drop, s, time) {
    const def = MC.ITEMS[drop.type];
    if (!def) return;
    const bob = Math.sin(time * 2.4 + drop.phase) * 2.6;
    const near = U.dist(s.player.x, s.player.y, drop.x, drop.y) < 140;
    ctx.save();
    ctx.translate(drop.x, drop.y);

    const glow = glowSprite(255, 214, 110);
    ctx.globalAlpha = 0.3 + 0.14 * Math.sin(time * 3 + drop.phase);
    ctx.drawImage(glow, -26, -26, 52, 52);
    ctx.globalAlpha = 1;

    ctx.fillStyle = 'rgba(34,46,28,0.28)';
    ctx.beginPath();
    ctx.ellipse(1, 1, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,110,0.55)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 1, 20, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.save();
    ctx.translate(0, -9 + bob);
    ctx.rotate(Math.sin(time * 1.7 + drop.phase) * 0.09);
    ctx.scale(0.76, 0.76);
    if (def.tool) drawHeldTool(ctx, def);
    else drawLooseItem(ctx, def);
    ctx.restore();

    if (near) {
      ctx.font = '800 9px "Avenir Next", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const text = def.name;
      const w = ctx.measureText(text).width + 22;
      ctx.fillStyle = 'rgba(17,29,18,0.86)';
      U.roundRect(ctx, -w / 2, -61, w, 17, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,209,102,0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#ffe3a8';
      ctx.fillText(text, 0, -52.5);
    }
    ctx.restore();
  };

  MC.drawClouds = function drawClouds(ctx, time) {
    const world = MC.world;
    for (const c of world.clouds) {
      const span = world.w + c.rx * 3;
      let x = (c.x + time * c.speed) % span - c.rx;
      if (x < -c.rx) x += span;
      const y = c.y + Math.sin(time * 0.04 + c.x) * 20;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, c.ry / c.rx);
      const grad = ctx.createRadialGradient(0, 0, c.rx * 0.15, 0, 0, c.rx);
      grad.addColorStop(0, `rgba(31,61,40,${c.alpha})`);
      grad.addColorStop(1, 'rgba(31,61,40,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, c.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  /* =========================================================
     Held tools + survivor
     ========================================================= */
  /** 地上的材料：原木、木板、木棍与石头。 */
  function drawLooseItem(ctx, def) {
    const icon = def.icon;
    ctx.save();
    ctx.lineJoin = 'round';
    if (icon === 'log') {
      ctx.fillStyle = '#8a5a31';
      ctx.strokeStyle = '#3f2716';
      ctx.lineWidth = 1.2;
      U.roundRect(ctx, -12, -7, 24, 14, 6);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(9, 0, 3.4, 6.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#c99a62';
      ctx.fill();
      ctx.strokeStyle = '#5c3a21';
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(9, 0, 1.5, 3.2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(56,35,19,0.42)';
      ctx.beginPath();
      ctx.moveTo(-8, -2.5);
      ctx.lineTo(3, -2.5);
      ctx.moveTo(-8, 2.5);
      ctx.lineTo(3, 2.5);
      ctx.stroke();
    } else if (icon === 'plank') {
      ctx.fillStyle = '#cb9a5f';
      ctx.strokeStyle = '#5f3f22';
      ctx.lineWidth = 1.2;
      U.roundRect(ctx, -11, -6, 22, 12, 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(95,63,34,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-8, -2);
      ctx.lineTo(8, -2);
      ctx.moveTo(-8, 2);
      ctx.lineTo(5, 2);
      ctx.stroke();
    } else if (icon === 'stick') {
      ctx.strokeStyle = '#8a5a31';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, 9);
      ctx.lineTo(9, -9);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(201,154,98,0.7)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-6, 6);
      ctx.lineTo(6, -6);
      ctx.stroke();
    } else if (icon === 'stone') {
      ctx.beginPath();
      ctx.moveTo(-10, 3);
      ctx.lineTo(-6, -7);
      ctx.lineTo(4, -9);
      ctx.lineTo(10, -1);
      ctx.lineTo(6, 7);
      ctx.lineTo(-4, 8);
      ctx.closePath();
      ctx.fillStyle = '#8b949b';
      ctx.fill();
      ctx.strokeStyle = '#4b5258';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(226,234,240,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-5, -4);
      ctx.lineTo(2, -6);
      ctx.stroke();
    } else if (icon === 'coal') {
      ctx.fillStyle = '#2f3136';
      ctx.strokeStyle = '#14161a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-9, 3);
      ctx.lineTo(-5, -6);
      ctx.lineTo(4, -8);
      ctx.lineTo(9, -1);
      ctx.lineTo(5, 7);
      ctx.lineTo(-4, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4a4d55';
      ctx.beginPath();
      ctx.moveTo(-2, -4);
      ctx.lineTo(4, -5);
      ctx.lineTo(5, 0);
      ctx.lineTo(-1, 1);
      ctx.closePath();
      ctx.fill();
    } else if (icon === 'raw-iron') {
      ctx.fillStyle = '#8d8781';
      ctx.strokeStyle = '#4b4640';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-9, 4);
      ctx.lineTo(-6, -6);
      ctx.lineTo(3, -8);
      ctx.lineTo(9, 0);
      ctx.lineTo(5, 7);
      ctx.lineTo(-4, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#b08a63';
      ctx.beginPath();
      ctx.moveTo(-3, -4);
      ctx.lineTo(3, -5);
      ctx.lineTo(4, 0);
      ctx.lineTo(-2, 1);
      ctx.closePath();
      ctx.fill();
    } else if (icon === 'iron-ingot') {
      ctx.fillStyle = '#c3ced6';
      ctx.strokeStyle = '#4f5b64';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-9, 5);
      ctx.lineTo(-5, -4);
      ctx.lineTo(6, -4);
      ctx.lineTo(9, 2);
      ctx.lineTo(6, 6);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(238,245,250,0.75)';
      ctx.fillRect(-3, -2, 6, 2);
    } else {
      ctx.fillStyle = '#c99a62';
      ctx.strokeStyle = '#4b2c1b';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-7, -7, 14, 14);
      ctx.strokeRect(-7, -7, 14, 14);
    }
    ctx.restore();
  }

  function drawHeldTool(ctx, def) {
    if (!def) return;
    const kind = def.kind;
    const iron = def.material === 'iron';
    const stone = def.material === 'stone';
    const head = iron ? '#c6d2da' : stone ? '#aeb6bd' : null;
    const headEdge = iron ? '#47535b' : stone ? '#4b5258' : null;
    const shine = iron ? 'rgba(244,250,254,0.75)' : stone ? 'rgba(236,242,246,0.62)' : null;
    ctx.save();
    ctx.lineJoin = 'round';
    if (kind === 'sword') {
      ctx.fillStyle = '#80502b';
      ctx.strokeStyle = '#382317';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-2, -6, 4, 15);
      ctx.strokeRect(-2, -6, 4, 15);
      ctx.fillStyle = iron ? '#96a3ad' : stone ? '#8b949b' : '#c9a15b';
      ctx.fillRect(-7, -8, 14, 4);
      ctx.strokeRect(-7, -8, 14, 4);
      ctx.beginPath();
      ctx.moveTo(-4.5, -8);
      ctx.lineTo(-3.5, -34);
      ctx.lineTo(0, -39);
      ctx.lineTo(3.5, -34);
      ctx.lineTo(4.5, -8);
      ctx.closePath();
      ctx.fillStyle = head || '#efd58d';
      ctx.fill();
      ctx.strokeStyle = headEdge || '#5c4226';
      ctx.stroke();
      ctx.strokeStyle = shine || 'rgba(255,250,219,0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-1.5, -12);
      ctx.lineTo(-1, -32);
      ctx.stroke();
    } else if (kind === 'axe') {
      ctx.fillStyle = '#8a5a31';
      ctx.strokeStyle = '#392315';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-2, -4, 4, 24);
      ctx.strokeRect(-2, -4, 4, 24);
      ctx.beginPath();
      ctx.moveTo(-1, -26);
      ctx.lineTo(11, -31);
      ctx.quadraticCurveTo(19, -23, 13, -12);
      ctx.lineTo(-1, -17);
      ctx.closePath();
      ctx.fillStyle = head || '#d8a45e';
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = shine || 'rgba(255,227,168,0.55)';
      ctx.beginPath();
      ctx.moveTo(5, -27);
      ctx.quadraticCurveTo(14, -23, 10, -16);
      ctx.stroke();
    } else if (kind === 'pickaxe') {
      ctx.fillStyle = '#8a5a31';
      ctx.strokeStyle = '#392315';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-2, -4, 4, 25);
      ctx.strokeRect(-2, -4, 4, 25);
      ctx.beginPath();
      ctx.moveTo(-14, -24);
      ctx.quadraticCurveTo(0, -34, 14, -24);
      ctx.lineTo(12, -19);
      ctx.quadraticCurveTo(0, -27, -12, -19);
      ctx.closePath();
      ctx.fillStyle = head || '#dbb97e';
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#e2a577';
      ctx.strokeStyle = '#4b2c1b';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-4, -4, 8, 9);
      ctx.strokeRect(-4, -4, 8, 9);
    }
    ctx.restore();
  }

  MC.drawPlayer = function drawPlayer(ctx, s, time) {
    const p = s.player;
    if (s.invuln > 0 && Math.floor(time * 16) % 2 === 0) return;
    const eq = MC.getEquipped();
    const toolDef = eq ? eq.def : null;
    const flip = Math.cos(p.facing) < -0.12 ? -1 : 1;
    const bob = p.moving ? Math.abs(Math.sin(p.walk)) * 1.6 : Math.sin(time * 1.8) * 0.55;
    const step = p.moving ? Math.sin(p.walk) * 3.5 : 0;

    // Swing arc behind the tool.
    if (p.swing > 0.05) {
      const prog = 1 - p.swing;
      ctx.save();
      ctx.translate(p.x, p.y - 27);
      ctx.strokeStyle = `rgba(255,224,148,${0.5 * Math.sin(prog * Math.PI)})`;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 39, p.facing - 1.05, p.facing + 1.05);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,247,210,${0.32 * Math.sin(prog * Math.PI)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 46, p.facing - 0.8, p.facing + 0.9);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = 'rgba(27,46,23,0.25)';
    ctx.beginPath();
    ctx.ellipse(1, 2, 14, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -bob);
    ctx.scale(flip, 1);

    // Legs and boots.
    ctx.strokeStyle = '#2f3b46';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -15);
    ctx.lineTo(-5 + step, -3);
    ctx.moveTo(5, -15);
    ctx.lineTo(6 - step, -3);
    ctx.stroke();
    ctx.strokeStyle = '#25231d';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-6 + step, -2);
    ctx.lineTo(-1 + step, -2);
    ctx.moveTo(5 - step, -2);
    ctx.lineTo(10 - step, -2);
    ctx.stroke();

    // Torso.
    ctx.fillStyle = '#347c6d';
    ctx.strokeStyle = '#173f37';
    ctx.lineWidth = 1.7;
    U.roundRect(ctx, -12, -38, 24, 25, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#59a08d';
    ctx.fillRect(-9, -35, 4, 15);
    ctx.fillStyle = '#835733';
    ctx.fillRect(-12, -19, 24, 5);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-2, -18, 4, 3);

    // Backpack strap and pack.
    ctx.strokeStyle = '#7b4c2b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-7, -37);
    ctx.lineTo(6, -17);
    ctx.stroke();
    ctx.fillStyle = '#875832';
    ctx.strokeStyle = '#392315';
    ctx.lineWidth = 1.3;
    U.roundRect(ctx, -19, -30, 8, 14, 3);
    ctx.fill();
    ctx.stroke();

    // Arms.
    const armSwing = p.swing > 0 ? Math.sin((1 - p.swing) * Math.PI) * 0.5 : 0;
    ctx.strokeStyle = '#e3a775';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, -32);
    ctx.lineTo(-17, -22 + step * 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(11, -32);
    ctx.lineTo(15 - armSwing * 4, -24 - armSwing * 4);
    ctx.stroke();
    ctx.strokeStyle = '#c7875b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, -32);
    ctx.lineTo(12, -27);
    ctx.stroke();

    // Held tool.
    const toolAngle = p.swing > 0
      ? -0.35 + (1 - p.swing) * 2.45
      : -0.18 + Math.sin(time * 1.7) * 0.025;
    ctx.save();
    ctx.translate(15 - armSwing * 4, -24 - armSwing * 4);
    ctx.rotate(toolAngle);
    ctx.scale(0.9, 0.9);
    drawHeldTool(ctx, toolDef);
    ctx.restore();

    // Head.
    const look = U.clamp(Math.cos(p.facing) * flip, -1, 1) * 1.6;
    ctx.fillStyle = '#e8b184';
    ctx.strokeStyle = '#4b2c1b';
    ctx.lineWidth = 1.7;
    U.roundRect(ctx, -10, -55, 20, 19, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4a3021';
    U.roundRect(ctx, -11, -57, 22, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#5d3c27';
    ctx.fillRect(-11, -52, 3, 7);
    ctx.fillRect(8, -53, 3, 5);
    // Eyes.
    ctx.fillStyle = '#242019';
    ctx.fillRect(-5.5 + look, -47, 2.2, 2.8);
    ctx.fillRect(3.5 + look, -47, 2.2, 2.8);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(-5 + look, -46.6, 0.8, 0.8);
    ctx.fillRect(4 + look, -46.6, 0.8, 0.8);
    ctx.strokeStyle = '#9b6242';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-2 + look, -41);
    ctx.lineTo(2 + look, -41);
    ctx.stroke();
    ctx.restore();
  };

  /** 弓箭手的木弓与搭箭姿势，朝本地的 +x 方向（已随 flip 转向）。 */
  function drawZombieBow(ctx, z) {
    const aim = z.aimT > 0 ? U.clamp(1 - z.aimT / C.ARCHER_AIM_TIME, 0, 1) : 0;
    const pull = 2 + aim * 7;
    const bx = 16;
    const by = -31;
    const r = 13;
    const topX = bx + Math.cos(-1.18) * r;
    const topY = by + Math.sin(-1.18) * r;
    const botY = by + Math.sin(1.18) * r;
    const handX = topX - pull;

    // Limbs and grip.
    ctx.strokeStyle = '#8a5a32';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(bx, by, r, -1.18, 1.18);
    ctx.stroke();
    ctx.strokeStyle = '#5f3d22';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(bx + r - 1, by - 3.5);
    ctx.lineTo(bx + r - 1, by + 3.5);
    ctx.stroke();

    // Bowstring: pulled back toward the drawing hand while aiming.
    ctx.strokeStyle = 'rgba(240,236,214,0.9)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    if (aim > 0.02) ctx.lineTo(handX, by);
    ctx.lineTo(topX, botY);
    ctx.stroke();

    if (aim > 0.02) {
      // Nocked arrow.
      ctx.strokeStyle = '#d9b47a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(handX + 3, by);
      ctx.lineTo(bx + r + 10, by);
      ctx.stroke();
      ctx.fillStyle = '#d7dde2';
      ctx.beginPath();
      ctx.moveTo(bx + r + 14, by);
      ctx.lineTo(bx + r + 9, by - 2.2);
      ctx.lineTo(bx + r + 9, by + 2.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d8695c';
      ctx.fillRect(handX + 3, by - 2.5, 2.5, 2.5);
    }
  }

  /** 苦力怕：绿色方头四腿，引信点燃后浑身闪白并标出爆炸范围。 */
  MC.drawCreeper = function drawCreeper(ctx, z, s, time) {
    MC.drawBurnFX(ctx, z.x, z.y, z, time);
    let alpha = 1;
    if (z.spawnT < 1) alpha = Math.min(1, z.spawnT * 1.5);
    if (z.dying) alpha = Math.max(0, 1 - z.dyingT / 0.55);
    if (z.fading) alpha = Math.max(0, 1 - z.fadeT / 0.9);
    if (alpha <= 0) return;

    const flip = Math.cos(z.facing) < -0.1 ? -1 : 1;
    const fuseRatio = z.fuse > 0 ? 1 - z.fuse / C.CREEPER_FUSE : 0;
    const flash = z.flash > 0 || (z.fuse > 0 && (Math.sin(time * 42) > 0.1 || z.fuse < 0.24));
    const bob = Math.sin(z.walk) * 1.2;
    const step = Math.sin(z.walk) * 2.2;
    const scale = 1 + fuseRatio * 0.08;
    const skin = flash ? '#eef6dc' : '#5f9e55';
    const skinDark = flash ? '#dbe8c6' : '#477a40';
    const skinLight = flash ? '#f5f9ea' : '#75b568';

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(z.x, z.y);
    ctx.fillStyle = 'rgba(24,36,21,0.24)';
    ctx.beginPath();
    ctx.ellipse(1, 2, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, -bob);
    ctx.scale(flip * scale, scale);

    // Four stubby legs, alternating in pairs while walking.
    ctx.fillStyle = skinDark;
    ctx.strokeStyle = '#2d452a';
    ctx.lineWidth = 1.4;
    const legs = [
      [-8, step], [-3, -step],
      [2, -step], [7, step]
    ];
    for (const [lx, lift] of legs) {
      U.roundRect(ctx, lx, -17 + Math.min(0, lift), 6, 18 - Math.min(0, lift), 2);
      ctx.fill();
      ctx.stroke();
    }

    // Tall body with a few darker creeper patches.
    ctx.fillStyle = skin;
    ctx.strokeStyle = '#2d452a';
    ctx.lineWidth = 1.6;
    U.roundRect(ctx, -11, -40, 22, 26, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = skinDark;
    ctx.fillRect(-10, -34, 5, 5);
    ctx.fillRect(5, -29, 5, 7);
    ctx.fillRect(-2, -22, 4, 4);
    ctx.fillStyle = skinLight;
    ctx.fillRect(-9, -38, 4, 3);
    ctx.fillRect(4, -37, 4, 4);

    // Head and iconic face.
    ctx.fillStyle = skin;
    ctx.strokeStyle = '#2d452a';
    ctx.lineWidth = 1.6;
    U.roundRect(ctx, -12, -59, 24, 21, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = skinDark;
    ctx.fillRect(-11, -57, 5, 3);
    ctx.fillRect(7, -57, 4, 4);
    ctx.fillRect(-1, -58, 3, 2);
    ctx.fillStyle = '#1c261a';
    ctx.fillRect(-8, -53, 5, 5);
    ctx.fillRect(3, -53, 5, 5);
    ctx.fillRect(-3, -48, 6, 7);
    ctx.fillRect(-8, -43, 5, 5);
    ctx.fillRect(3, -43, 5, 5);

    // A faint green rim keeps the creeper readable in the dark.
    if (s.darkness > 0.3) {
      ctx.globalAlpha = alpha * s.darkness * 0.5;
      ctx.strokeStyle = '#b9e39b';
      ctx.lineWidth = 1;
      U.roundRect(ctx, -12, -59, 24, 21, 3);
      ctx.stroke();
      ctx.globalAlpha = alpha;
    }
    ctx.restore();

    // Fuse warning ring on the ground: the edge is the blast boundary.
    if (z.fuse > 0 && !z.dying) {
      const pulse = 0.55 + Math.sin(time * 28) * 0.2;
      ctx.save();
      ctx.globalAlpha = alpha * (0.28 + fuseRatio * 0.42);
      ctx.strokeStyle = `rgba(255, 142, 78, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(z.x, z.y - 1, C.CREEPER_BLAST_R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (!z.dying && !z.fading) {
      const w = 34;
      const y = z.y - 73;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(20,14,14,0.7)';
      U.roundRect(ctx, z.x - w / 2, y, w, 5, 2.5);
      ctx.fill();
      const ratio = U.clamp(z.hp / z.maxHp, 0, 1);
      ctx.fillStyle = ratio > 0.5 ? '#9ac95b' : ratio > 0.25 ? '#e9b052' : '#ff6b5f';
      U.roundRect(ctx, z.x - w / 2, y, w * ratio, 5, 2.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,219,0.75)';
      ctx.font = '800 7px "Avenir Next", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(Math.ceil(z.hp)), z.x, y - 1.5);
      ctx.restore();
    }
  };

  /** 末影人：高瘦的黑影、长手长脚和紫色眼睛，受击瞬移时会留下紫色粒子。 */
  MC.drawEnderman = function drawEnderman(ctx, z, s, time) {
    MC.drawBurnFX(ctx, z.x, z.y, z, time);
    let alpha = 1;
    if (z.spawnT < 1) alpha = Math.min(1, z.spawnT * 1.5);
    if (z.dying) alpha = Math.max(0, 1 - z.dyingT / 0.55);
    if (z.fading) alpha = Math.max(0, 1 - z.fadeT / 0.9);
    if (alpha <= 0) return;

    const flip = Math.cos(z.facing) < -0.1 ? -1 : 1;
    const bob = Math.sin(z.walk) * 1.8;
    const step = Math.sin(z.walk) * 4;
    const attack = z.attackAnim > 0 ? Math.sin((1 - z.attackAnim / 0.4) * Math.PI) : 0;
    const flash = z.flash > 0;
    const skin = flash ? '#e4d9f7' : '#17131f';
    const edge = flash ? '#f7f1ff' : '#07060b';
    const purple = '#c39bff';

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(z.x, z.y);
    ctx.fillStyle = 'rgba(18,12,28,0.28)';
    ctx.beginPath();
    ctx.ellipse(1, 2, 11, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, -bob);
    ctx.scale(flip, 1);

    // Long, thin legs.
    ctx.strokeStyle = flash ? '#d9ccef' : '#211a2d';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -31);
    ctx.lineTo(-5 + step, -3);
    ctx.moveTo(4, -31);
    ctx.lineTo(5 - step, -3);
    ctx.stroke();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-7 + step, -2);
    ctx.lineTo(-2 + step, -2);
    ctx.moveTo(3 - step, -2);
    ctx.lineTo(8 - step, -2);
    ctx.stroke();

    // Narrow torso.
    ctx.fillStyle = skin;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-6, -63);
    ctx.lineTo(6, -63);
    ctx.lineTo(9, -36);
    ctx.lineTo(5, -28);
    ctx.lineTo(-5, -28);
    ctx.lineTo(-9, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Long arms, lifted when attacking.
    const lift = attack * 14;
    ctx.strokeStyle = skin;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-6, -60);
    ctx.lineTo(-13, -45);
    ctx.lineTo(-17, -22 - lift);
    ctx.moveTo(6, -60);
    ctx.lineTo(13, -45);
    ctx.lineTo(17, -22 - lift);
    ctx.stroke();
    ctx.fillStyle = flash ? '#efe6ff' : '#2a2139';
    ctx.fillRect(-19, -25 - lift, 4, 4);
    ctx.fillRect(15, -25 - lift, 4, 4);

    // Tall head with two glowing eyes.
    ctx.fillStyle = skin;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.4;
    U.roundRect(ctx, -8, -84, 16, 23, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flash ? '#fff8ff' : purple;
    ctx.fillRect(-5.5, -75, 4, 2.6);
    ctx.fillRect(1.5, -75, 4, 2.6);
    ctx.fillStyle = '#f0e2ff';
    ctx.fillRect(-4.5, -74.6, 2, 1.2);
    ctx.fillRect(2.5, -74.6, 2, 1.2);

    // A few purple motes drift around the body.
    if (!flash) {
      ctx.fillStyle = purple;
      for (let i = 0; i < 3; i++) {
        const ph = time * 1.8 + i * 2.1 + z.walk * 0.22;
        ctx.globalAlpha = alpha * (0.16 + 0.14 * (0.5 + 0.5 * Math.sin(ph * 2.3)));
        ctx.fillRect(Math.cos(ph) * (14 + i * 3), -57 + Math.sin(ph * 1.3) * 23, 2, 2);
      }
      ctx.globalAlpha = alpha;
    }

    // Purple rim keeps the silhouette readable in the dark.
    if (s.darkness > 0.25) {
      ctx.globalAlpha = alpha * s.darkness * 0.55;
      ctx.strokeStyle = '#b98cff';
      ctx.lineWidth = 1;
      U.roundRect(ctx, -8, -84, 16, 23, 2.5);
      ctx.stroke();
      ctx.globalAlpha = alpha;
    }
    ctx.restore();

    // Health bar, raised above the taller body.
    if (!z.dying && !z.fading) {
      const w = 40;
      const y = z.y - 99;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(20,14,14,0.7)';
      U.roundRect(ctx, z.x - w / 2, y, w, 5, 2.5);
      ctx.fill();
      const ratio = U.clamp(z.hp / z.maxHp, 0, 1);
      ctx.fillStyle = ratio > 0.5 ? '#b98cff' : ratio > 0.25 ? '#e99352' : '#ffcf65';
      U.roundRect(ctx, z.x - w / 2, y, w * ratio, 5, 2.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,255,0.78)';
      ctx.font = '800 7px "Avenir Next", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(Math.ceil(z.hp)), z.x, y - 1.5);
      ctx.restore();
    }
  };

  MC.drawZombie = function drawZombie(ctx, z, s, time) {
    MC.drawBurnFX(ctx, z.x, z.y, z, time);
    let alpha = 1;
    if (z.spawnT < 1) alpha = Math.min(1, z.spawnT * 1.5);
    if (z.dying) alpha = Math.max(0, 1 - z.dyingT / 0.55);
    if (z.fading) alpha = Math.max(0, 1 - z.fadeT / 0.9);
    if (alpha <= 0) return;
    const flip = Math.cos(z.facing) < -0.1 ? -1 : 1;
    const bob = Math.sin(z.walk) * 1.7;
    const step = Math.sin(z.walk) * 4;
    const attack = z.attackAnim > 0 ? Math.sin((1 - z.attackAnim / 0.34) * Math.PI) : 0;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(z.x, z.y);
    ctx.fillStyle = 'rgba(24,36,21,0.24)';
    ctx.beginPath();
    ctx.ellipse(1, 2, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, -bob);
    ctx.scale(flip, 1);

    // Legs.
    ctx.strokeStyle = '#26394a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(-5 + step, -2);
    ctx.moveTo(5, -14);
    ctx.lineTo(6 - step, -2);
    ctx.stroke();
    ctx.strokeStyle = '#1c1d1b';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(-6 + step, -2);
    ctx.lineTo(-1 + step, -2);
    ctx.moveTo(5 - step, -2);
    ctx.lineTo(10 - step, -2);
    ctx.stroke();

    if (z.archer) {
      // Quiver on the back.
      ctx.save();
      ctx.translate(-9, -31);
      ctx.rotate(-0.38);
      ctx.fillStyle = '#5a3f25';
      U.roundRect(ctx, -4, -10, 8, 19, 2);
      ctx.fill();
      ctx.strokeStyle = '#3a2818';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.strokeStyle = '#d8d2b4';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-1, -8);
      ctx.lineTo(-2, -16);
      ctx.moveTo(2, -7);
      ctx.lineTo(3, -15);
      ctx.stroke();
      ctx.fillStyle = '#d8695c';
      ctx.fillRect(-3.5, -18, 3, 3);
      ctx.fillRect(1.5, -17, 3, 3);
      ctx.restore();
    }

    if (z.archer) {
      // Bow arm forward, drawing arm pulled back.
      const aim = z.aimT > 0 ? U.clamp(1 - z.aimT / C.ARCHER_AIM_TIME, 0, 1) : 0;
      const pull = 2 + aim * 7;
      ctx.strokeStyle = z.flash > 0 ? '#f2f5df' : '#6e9c59';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(8, -33);
      ctx.lineTo(26, -31);
      ctx.moveTo(-7, -33);
      ctx.lineTo(9 - pull * 0.5, -28);
      ctx.lineTo(20 - pull, -31);
      ctx.stroke();
      ctx.fillStyle = z.flash > 0 ? '#f7f8e7' : '#84b168';
      ctx.fillRect(25, -34, 5, 5);
      ctx.fillRect(18 - pull, -33, 5, 5);
    } else {
      // Arms reaching forward.
      ctx.strokeStyle = z.flash > 0 ? '#f2f5df' : '#6e9c59';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      const reach = attack * 7;
      ctx.beginPath();
      ctx.moveTo(-10, -32);
      ctx.lineTo(-17, -26 - reach * 0.3);
      ctx.lineTo(-22, -29 - reach);
      ctx.moveTo(10, -32);
      ctx.lineTo(17, -25 - reach * 0.2);
      ctx.lineTo(22, -28 - reach);
      ctx.stroke();
      ctx.fillStyle = z.flash > 0 ? '#f7f8e7' : '#84b168';
      ctx.fillRect(-25, -32 - reach, 5, 5);
      ctx.fillRect(20, -31 - reach, 5, 5);
    }

    // Torn torso.
    ctx.fillStyle = z.flash > 0 ? '#edf2e4' : '#366455';
    ctx.strokeStyle = '#1f342b';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-12, -37);
    ctx.lineTo(11, -37);
    ctx.lineTo(13, -23);
    ctx.lineTo(8, -16);
    ctx.lineTo(4, -22);
    ctx.lineTo(-1, -15);
    ctx.lineTo(-5, -22);
    ctx.lineTo(-12, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(22,48,39,0.8)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-7, -33);
    ctx.lineTo(-2, -27);
    ctx.lineTo(-7, -23);
    ctx.moveTo(6, -34);
    ctx.lineTo(3, -28);
    ctx.lineTo(8, -25);
    ctx.stroke();

    // Head.
    ctx.fillStyle = z.flash > 0 ? '#f5f8e9' : '#7fab61';
    ctx.strokeStyle = '#2d3b28';
    ctx.lineWidth = 1.7;
    U.roundRect(ctx, -10, -54, 20, 19, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3b392d';
    ctx.fillRect(-10, -55, 6, 4);
    ctx.fillRect(2, -56, 7, 3);
    if (z.archer) {
      ctx.fillStyle = '#6b4b2b';
      ctx.fillRect(-10, -52, 20, 4);
      ctx.fillStyle = '#c9a26a';
      ctx.fillRect(-10, -49, 20, 1);
    }
    ctx.fillStyle = '#e7cf66';
    ctx.fillRect(-5, -47, 2.5, 2.5);
    ctx.fillRect(3, -47, 2.5, 2.5);
    ctx.fillStyle = '#1b2419';
    ctx.fillRect(-4.6, -46.6, 1.4, 1.4);
    ctx.fillRect(3.4, -46.6, 1.4, 1.4);
    ctx.fillStyle = '#2d2e20';
    ctx.fillRect(-3, -40, 6, 2);
    ctx.fillStyle = '#d7e2c5';
    ctx.fillRect(-2, -40, 1, 2);
    ctx.fillRect(1, -40, 1, 2);
    // A little blood.
    ctx.fillStyle = 'rgba(76,98,54,0.8)';
    ctx.fillRect(7, -41, 2, 4);
    if (z.archer) drawZombieBow(ctx, z);
    ctx.restore();

    // Health bar.
    if (!z.dying && !z.fading) {
      const w = 38;
      const y = z.y - 68;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(20,14,14,0.7)';
      U.roundRect(ctx, z.x - w / 2, y, w, 5, 2.5);
      ctx.fill();
      const ratio = U.clamp(z.hp / z.maxHp, 0, 1);
      ctx.fillStyle = ratio > 0.5 ? '#df5f57' : ratio > 0.25 ? '#e99352' : '#ffcf65';
      U.roundRect(ctx, z.x - w / 2, y, w * ratio, 5, 2.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,219,0.75)';
      ctx.font = '800 7px "Avenir Next", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(Math.ceil(z.hp)), z.x, y - 1.5);
      ctx.restore();
    }
  };

  /* =========================================================
     Effects, eyes, fireflies
     ========================================================= */
  MC.drawArrow = function drawArrow(ctx, a) {
    const ang = Math.atan2(a.vy, a.vx);
    ctx.save();
    ctx.translate(a.x, a.y);
    // Ground shadow.
    ctx.fillStyle = 'rgba(20,28,18,0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Arrow flies about knee height above the ground plane.
    ctx.translate(0, -34);
    ctx.rotate(ang);
    ctx.strokeStyle = '#d9b47a';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, 0);
    ctx.lineTo(8, 0);
    ctx.stroke();
    ctx.fillStyle = '#d7dde2';
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(7, -2.4);
    ctx.lineTo(7, 2.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d8695c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-13, -3);
    ctx.moveTo(-8, 0);
    ctx.lineTo(-11, -3);
    ctx.stroke();
    ctx.strokeStyle = '#f0e6d2';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-12.5, 2.4);
    ctx.stroke();
    ctx.restore();
  };

  MC.drawParticles = function drawParticles(ctx) {
    const s = MC.state;
    for (const p of s.particles) {
      const a = U.clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.6 + a * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'heart') {
        const r = p.size * (0.7 + a * 0.4);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y + r * 0.4);
        ctx.bezierCurveTo(p.x - r * 1.15, p.y - r * 0.45, p.x - r * 0.45, p.y - r * 1.25, p.x, p.y - r * 0.5);
        ctx.bezierCurveTo(p.x + r * 0.45, p.y - r * 1.25, p.x + r * 1.15, p.y - r * 0.45, p.x, p.y + r * 0.4);
        ctx.fill();
      } else {
        ctx.fillRect(p.x, p.y, p.size, p.size * 0.82);
      }
    }
    ctx.globalAlpha = 1;
  };

  MC.drawFloaters = function drawFloaters(ctx) {
    const s = MC.state;
    const cam = MC.cam;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of s.floaters) {
      const p = f.life / f.maxLife;
      const x = f.x - cam.x;
      const y = f.y - cam.y + (1 - p) * -10;
      ctx.globalAlpha = Math.min(1, p * 2.4);
      ctx.font = `900 ${f.size}px "Avenir Next", "PingFang SC", sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(15,18,12,0.65)';
      ctx.strokeText(f.text, x, y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, x, y);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  MC.drawZombieEyes = function drawZombieEyes(ctx) {
    const s = MC.state;
    if (s.darkness < 0.28) return;
    const cam = MC.cam;
    const view = MC.view;
    const glow = glowSprite(255, 60, 48);
    const enderGlow = glowSprite(176, 112, 255);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const z of s.zombies) {
      if (z.dying || z.fading || z.creeper) continue;
      const x = z.x - cam.x;
      const y = z.y - (z.enderman ? 75 : 46) - cam.y;
      if (x < -20 || y < -20 || x > view.w + 20 || y > view.h + 20) continue;
      const flip = Math.cos(z.facing) < -0.1 ? -1 : 1;
      const al = s.darkness * (0.6 + Math.sin(performance.now() * 0.003 + z.walk) * 0.12);
      if (z.enderman) {
        ctx.globalAlpha = al * 0.95;
        const gs = 30;
        ctx.drawImage(enderGlow, x - gs / 2, y - gs / 2 + 1, gs, gs);
        ctx.globalAlpha = al;
        ctx.fillStyle = '#e2ccff';
        ctx.fillRect(x - 5 + flip * 0.8, y, 2.6, 2.2);
        ctx.fillRect(x + 3 + flip * 0.8, y, 2.6, 2.2);
        continue;
      }
      ctx.globalAlpha = al * 0.85;
      const gs = 24;
      ctx.drawImage(glow, x - gs / 2, y + 1 - gs / 2, gs, gs);
      ctx.globalAlpha = al;
      ctx.fillStyle = '#ff554b';
      ctx.fillRect(x - 5 + flip * 0.8, y, 2.2, 2.2);
      ctx.fillRect(x + 3 + flip * 0.8, y, 2.2, 2.2);
    }
    // Arrowheads catch the light so incoming shots stay visible in the dark.
    const arrowGlow = glowSprite(255, 196, 120);
    for (const a of s.arrows) {
      const x = a.x - cam.x;
      const y = a.y - 34 - cam.y;
      if (x < -20 || y < -20 || x > view.w + 20 || y > view.h + 20) continue;
      const gs = 13;
      ctx.globalAlpha = s.darkness * 0.5;
      ctx.drawImage(arrowGlow, x - gs / 2, y - gs / 2, gs, gs);
      ctx.globalAlpha = s.darkness * 0.9;
      ctx.fillStyle = '#ffe3b0';
      ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
    }
    ctx.restore();
  };

  MC.drawFireflies = function drawFireflies(ctx, time) {
    const s = MC.state;
    if (s.darkness < 0.08) return;
    const cam = MC.cam;
    const view = MC.view;
    const glow = glowSprite(255, 224, 118);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of MC.world.fireflies) {
      const x = f.x + Math.sin(time * f.speed + f.phase) * 13 - cam.x;
      const y = f.y + Math.cos(time * f.speed * 0.8 + f.phase) * 9 - cam.y;
      if (x < -10 || y < -10 || x > view.w + 10 || y > view.h + 10) continue;
      const pulse = 0.35 + 0.65 * Math.abs(Math.sin(time * f.speed * 1.7 + f.phase));
      const gs = 10 + f.size * 5;
      ctx.globalAlpha = s.darkness * pulse * 0.8;
      ctx.drawImage(glow, x - gs / 2, y - gs / 2, gs, gs);
      ctx.globalAlpha = s.darkness * pulse;
      ctx.fillStyle = '#fff3b8';
      ctx.fillRect(x - f.size / 2, y - f.size / 2, f.size, f.size);
    }
    ctx.restore();
  };
})();
