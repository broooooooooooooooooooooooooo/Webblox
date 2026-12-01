// Animated background themes ("space", "aurora", "aero", "dark") for the Webblox launcher.
// Runs only while the launcher is open so gameplay gets 100% of CPU/GPU.

export const THEMES = ["space", "aurora", "aero", "dark"];

let activeStop = null;

export function stopThemeBackground(canvas) {
  if (activeStop) {
    activeStop();
    activeStop = null;
  }
  if (canvas) canvas.hidden = true;
}

export function startThemeBackground(canvas, theme) {
  stopThemeBackground(canvas);
  const chosen = THEMES.includes(theme) ? theme : "space";
  document.body.dataset.theme = chosen;
  if (!canvas || chosen === "dark") return () => {};

  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return () => {};

  canvas.hidden = false;
  let width = 0;
  let height = 0;
  let rafId = 0;
  let stopped = false;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize);

  // Depth-layered starfield
  const stars = Array.from({ length: chosen === "space" ? 210 : 110 }, (_, idx) => ({
    x: Math.random(),
    y: Math.random(),
    r: idx < 12 && chosen === "space" ? 1.8 + Math.random() * 1.1 : 0.45 + Math.random() * 1.45,
    sparkle: idx < 12 && chosen === "space",
    speed: 0.00001 + Math.random() * 0.000045,
    phase: Math.random() * Math.PI * 2,
    twinkle: 0.9 + Math.random() * 2.4,
    hue: Math.random() < 0.25 ? 215 : Math.random() < 0.2 ? 265 : 198,
  }));

  const dustBands = Array.from({ length: 14 }, (_, i) => ({
    t: i / 13,
    offset: (Math.random() - 0.5) * 0.14,
    radius: 130 + Math.random() * 160,
    hue: i % 2 === 0 ? "118, 92, 255" : "46, 178, 255",
  }));

  let shootingStar = null;
  let nextMeteorAt = performance.now() + 2000;

  const renderSpace = (now) => {
    const t = now * 0.001;
    ctx.globalCompositeOperation = "source-over";
    const bg = ctx.createRadialGradient(width * 0.68, height * 0.22, 30, width * 0.5, height * 0.55, Math.max(width, height) * 1.05);
    bg.addColorStop(0, "#121c47");
    bg.addColorStop(0.45, "#070b22");
    bg.addColorStop(1, "#02040d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Diagonal Milky Way stardust + layered nebulae
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < dustBands.length; i++) {
      const db = dustBands[i];
      const dx = width * (0.1 + db.t * 0.85 + Math.sin(t * 0.04 + i) * 0.015);
      const dy = height * (0.82 - db.t * 0.68 + db.offset + Math.cos(t * 0.03 + i) * 0.012);
      const dg = ctx.createRadialGradient(dx, dy, 8, dx, dy, db.radius);
      dg.addColorStop(0, `rgba(${db.hue}, 0.11)`);
      dg.addColorStop(0.55, `rgba(${db.hue}, 0.035)`);
      dg.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = dg;
      ctx.fillRect(dx - db.radius, dy - db.radius, db.radius * 2, db.radius * 2);
    }

    const nx1 = width * (0.24 + Math.sin(t * 0.07) * 0.05);
    const ny1 = height * (0.34 + Math.cos(t * 0.05) * 0.04);
    const neb1 = ctx.createRadialGradient(nx1, ny1, 10, nx1, ny1, Math.max(width, height) * 0.45);
    neb1.addColorStop(0, "rgba(128, 88, 255, 0.24)");
    neb1.addColorStop(0.5, "rgba(62, 122, 255, 0.09)");
    neb1.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, width, height);

    const nx2 = width * (0.78 + Math.cos(t * 0.06) * 0.05);
    const ny2 = height * (0.72 + Math.sin(t * 0.08) * 0.04);
    const neb2 = ctx.createRadialGradient(nx2, ny2, 10, nx2, ny2, Math.max(width, height) * 0.4);
    neb2.addColorStop(0, "rgba(32, 198, 255, 0.18)");
    neb2.addColorStop(0.55, "rgba(92, 68, 215, 0.06)");
    neb2.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, width, height);

    // Distant luminous ringed planet in the upper-right sky
    ctx.globalCompositeOperation = "source-over";
    const px = width * 0.84;
    const py = height * (0.20 + Math.sin(t * 0.25) * 0.008);
    const pr = Math.min(width, height) * 0.075;
    const pHalo = ctx.createRadialGradient(px, py, pr * 0.7, px, py, pr * 2.4);
    pHalo.addColorStop(0, "rgba(104, 178, 255, 0.24)");
    pHalo.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = pHalo;
    ctx.beginPath();
    ctx.arc(px, py, pr * 2.4, 0, Math.PI * 2);
    ctx.fill();

    const pGrad = ctx.createRadialGradient(px - pr * 0.35, py - pr * 0.35, pr * 0.1, px, py, pr);
    pGrad.addColorStop(0, "#b8dcff");
    pGrad.addColorStop(0.45, "#4f7cff");
    pGrad.addColorStop(0.85, "#192660");
    pGrad.addColorStop(1, "#090f2b");
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.34);
    ctx.strokeStyle = "rgba(178, 218, 255, 0.42)";
    ctx.lineWidth = Math.max(2, pr * 0.11);
    ctx.beginPath();
    ctx.ellipse(0, 0, pr * 1.95, pr * 0.42, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.strokeStyle = "rgba(120, 178, 255, 0.22)";
    ctx.lineWidth = Math.max(1, pr * 0.05);
    ctx.beginPath();
    ctx.ellipse(0, 0, pr * 2.25, pr * 0.50, 0, 0.12, Math.PI - 0.12);
    ctx.stroke();
    ctx.restore();

    // Twinkling stars + 4-point cross glints on bright stars
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.x -= s.speed;
      if (s.x < 0) s.x = 1;
      const pulse = 0.5 + 0.5 * Math.sin(t * s.twinkle + s.phase);
      const alpha = 0.32 + 0.68 * pulse;
      const sx = s.x * width;
      const sy = s.y * height;
      ctx.fillStyle = `hsla(${s.hue}, 90%, 92%, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (s.sparkle) {
        const arm = s.r * (2.6 + pulse * 1.6);
        ctx.strokeStyle = `hsla(${s.hue}, 95%, 95%, ${(alpha * 0.55).toFixed(2)})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(sx - arm, sy);
        ctx.lineTo(sx + arm, sy);
        ctx.moveTo(sx, sy - arm);
        ctx.lineTo(sx, sy + arm);
        ctx.stroke();
      }
    }

    // Shooting stars
    if (!shootingStar && now > nextMeteorAt) {
      shootingStar = {
        x: width * (0.25 + Math.random() * 0.65),
        y: height * (0.04 + Math.random() * 0.32),
        vx: -11 - Math.random() * 6,
        vy: 4.5 + Math.random() * 3,
        life: 1,
      };
      nextMeteorAt = now + 3800 + Math.random() * 4800;
    }
    if (shootingStar) {
      const m = shootingStar;
      const tailX = m.x - m.vx * 11;
      const tailY = m.y - m.vy * 11;
      const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
      grad.addColorStop(0, `rgba(240, 248, 255, ${m.life})`);
      grad.addColorStop(0.35, `rgba(130, 185, 255, ${(m.life * 0.55).toFixed(2)})`);
      grad.addColorStop(1, "rgba(120, 160, 255, 0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 255, 255, ${m.life})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      m.x += m.vx;
      m.y += m.vy;
      m.life -= 0.024;
      if (m.life <= 0) shootingStar = null;
    }
  };

  const ribbons = [
    { y: 0.33, amp: 56, freq: 0.0031, speed: 0.38, height: 240, colors: ["rgba(28, 252, 174, 0.36)", "rgba(24, 218, 255, 0.16)", "rgba(0,0,0,0)"] },
    { y: 0.26, amp: 46, freq: 0.0044, speed: -0.29, height: 260, colors: ["rgba(48, 232, 255, 0.28)", "rgba(142, 92, 255, 0.16)", "rgba(0,0,0,0)"] },
    { y: 0.42, amp: 64, freq: 0.0023, speed: 0.24, height: 210, colors: ["rgba(62, 255, 182, 0.26)", "rgba(98, 66, 235, 0.13)", "rgba(0,0,0,0)"] },
    { y: 0.19, amp: 38, freq: 0.0051, speed: 0.46, height: 190, colors: ["rgba(164, 96, 255, 0.24)", "rgba(28, 238, 194, 0.12)", "rgba(0,0,0,0)"] },
  ];

  const peaks = [0, 0.09, 0.18, 0.28, 0.37, 0.48, 0.58, 0.69, 0.79, 0.9, 1].map((px, i) => ({
    x: px,
    y: i === 0 || i === 10 ? 0.93 : 0.80 + ((i * 37) % 13) * 0.009,
  }));

  const renderAurora = (now) => {
    const t = now * 0.001;
    ctx.globalCompositeOperation = "source-over";
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#020712");
    sky.addColorStop(0.5, "#041824");
    sky.addColorStop(0.84, "#06252c");
    sky.addColorStop(1, "#031218");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // High-altitude crisp polar stars
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const alpha = 0.22 + 0.58 * (0.5 + 0.5 * Math.sin(t * s.twinkle + s.phase));
      ctx.fillStyle = `rgba(220, 252, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height * 0.76, s.r * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flowing aurora borealis curtains with vertical shimmer
    ctx.globalCompositeOperation = "screen";
    const step = 24;
    for (let r = 0; r < ribbons.length; r++) {
      const rib = ribbons[r];
      const baseY = height * rib.y;
      const grad = ctx.createLinearGradient(0, baseY - rib.height * 0.9, 0, baseY + rib.height * 0.4);
      grad.addColorStop(0, rib.colors[2]);
      grad.addColorStop(0.32, rib.colors[1]);
      grad.addColorStop(0.78, rib.colors[0]);
      grad.addColorStop(1, rib.colors[2]);

      ctx.fillStyle = grad;
      ctx.beginPath();
      for (let x = 0; x <= width + step; x += step) {
        const wave =
          Math.sin(x * rib.freq + t * rib.speed + r) * rib.amp +
          Math.cos(x * rib.freq * 1.9 - t * rib.speed * 0.7) * (rib.amp * 0.45);
        const y = baseY + wave;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let x = width + step; x >= 0; x -= step) {
        const wave =
          Math.sin(x * rib.freq + t * rib.speed + r) * rib.amp +
          Math.cos(x * rib.freq * 1.9 - t * rib.speed * 0.7) * (rib.amp * 0.45);
        ctx.lineTo(x, baseY + wave - rib.height);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Soft glacial mist glow at horizon
    const mist = ctx.createLinearGradient(0, height * 0.70, 0, height);
    mist.addColorStop(0, "rgba(24, 212, 160, 0)");
    mist.addColorStop(0.7, "rgba(28, 224, 178, 0.14)");
    mist.addColorStop(1, "rgba(18, 128, 155, 0.22)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, height * 0.70, width, height * 0.30);

    // Arctic mountain ridge silhouette
    ctx.globalCompositeOperation = "source-over";
    const ridgeGrad = ctx.createLinearGradient(0, height * 0.78, 0, height);
    ridgeGrad.addColorStop(0, "#061b24");
    ridgeGrad.addColorStop(1, "#02080e");
    ctx.fillStyle = ridgeGrad;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let i = 0; i < peaks.length; i++) {
      ctx.lineTo(peaks[i].x * width, peaks[i].y * height);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Subtle moonlight-aurora crest rim
    ctx.strokeStyle = "rgba(82, 245, 198, 0.24)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < peaks.length; i++) {
      const px = peaks[i].x * width;
      const py = peaks[i].y * height;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  };

  // Frutiger Aero assets: soft bokeh orbs, drifting clouds, and 3D glossy water bubbles
  const aeroClouds = Array.from({ length: 6 }, (_, i) => ({
    x: i * 0.2 + Math.random() * 0.08,
    y: 0.14 + (i % 3) * 0.09,
    w: 150 + Math.random() * 140,
    h: 34 + Math.random() * 24,
    speed: 0.004 + Math.random() * 0.005,
  }));

  const aeroBokeh = Array.from({ length: 20 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.84,
    r: 20 + Math.random() * 68,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.07 + Math.random() * 0.12,
    tint: Math.random() < 0.45 ? "165, 245, 255" : Math.random() < 0.5 ? "255, 255, 255" : "150, 255, 200",
  }));

  const aeroBubbles = Array.from({ length: 24 }, (_, idx) => ({
    x: Math.random(),
    y: Math.random(),
    r: idx < 5 ? 28 + Math.random() * 26 : 8 + Math.random() * 19,
    vy: 0.017 + Math.random() * 0.030,
    swayAmp: 0.008 + Math.random() * 0.014,
    swayFreq: 0.5 + Math.random() * 0.9,
    phase: Math.random() * Math.PI * 2,
    hue: Math.random() < 0.35 ? 162 : 196,
  }));

  const renderFrutigerAero = (now) => {
    const t = now * 0.001;
    ctx.globalCompositeOperation = "source-over";

    // 1. Vibrant Windows 7 / Vista azure-to-horizon sky
    const sky = ctx.createLinearGradient(0, 0, width * 0.22, height);
    sky.addColorStop(0, "#033a88");
    sky.addColorStop(0.26, "#0d74db");
    sky.addColorStop(0.56, "#36c4f8");
    sky.addColorStop(0.82, "#aef3ff");
    sky.addColorStop(1, "#dffdea");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // 2. Radiant upper-right Vista sunburst & sunbeams
    const sunX = width * (0.78 + Math.sin(t * 0.14) * 0.028);
    const sunY = height * (0.15 + Math.cos(t * 0.11) * 0.02);
    const sun = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, Math.max(width, height) * 0.68);
    sun.addColorStop(0, "rgba(255, 255, 248, 0.95)");
    sun.addColorStop(0.11, "rgba(220, 252, 255, 0.66)");
    sun.addColorStop(0.35, "rgba(115, 228, 255, 0.25)");
    sun.addColorStop(1, "rgba(30, 145, 245, 0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, width, height);

    ctx.globalCompositeOperation = "screen";
    for (let r = 0; r < 5; r++) {
      const ang = 2.05 + r * 0.18 + Math.sin(t * 0.16 + r) * 0.03;
      const len = Math.max(width, height) * 1.1;
      const rg = ctx.createLinearGradient(sunX, sunY, sunX + Math.cos(ang) * len, sunY + Math.sin(ang) * len);
      rg.addColorStop(0, "rgba(255, 255, 255, 0.18)");
      rg.addColorStop(0.65, "rgba(180, 248, 255, 0.05)");
      rg.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(sunX + Math.cos(ang - 0.05) * len, sunY + Math.sin(ang - 0.05) * len);
      ctx.lineTo(sunX + Math.cos(ang + 0.05) * len, sunY + Math.sin(ang + 0.05) * len);
      ctx.closePath();
      ctx.fill();
    }

    // 3. Soft sunlit drifting clouds
    for (let i = 0; i < aeroClouds.length; i++) {
      const c = aeroClouds[i];
      const cx = (((c.x + t * c.speed) % 1.35) - 0.18) * width;
      const cy = c.y * height;
      const cg = ctx.createRadialGradient(cx, cy - c.h * 0.2, c.h * 0.2, cx, cy, c.w * 0.72);
      cg.addColorStop(0, "rgba(255, 255, 255, 0.42)");
      cg.addColorStop(0.55, "rgba(230, 250, 255, 0.18)");
      cg.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, c.w * 0.75, c.h * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Flowing translucent Windows 7 energy ribbons across the sky
    const aeroRibbons = [
      { y: 0.35, amp: 56, freq: 0.0028, speed: 0.42, thick: 138, c0: "rgba(255, 255, 255, 0.36)", c1: "rgba(120, 245, 255, 0.22)" },
      { y: 0.46, amp: 44, freq: 0.0036, speed: -0.31, thick: 118, c0: "rgba(165, 255, 200, 0.30)", c1: "rgba(85, 220, 255, 0.17)" },
      { y: 0.25, amp: 38, freq: 0.0022, speed: 0.25, thick: 98, c0: "rgba(220, 252, 255, 0.28)", c1: "rgba(140, 235, 255, 0.09)" },
    ];
    for (let r = 0; r < aeroRibbons.length; r++) {
      const rb = aeroRibbons[r];
      const baseY = height * rb.y;
      const g = ctx.createLinearGradient(0, baseY - rb.thick, 0, baseY + rb.thick);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.42, rb.c1);
      g.addColorStop(0.62, rb.c0);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      for (let x = 0; x <= width + 32; x += 32) {
        const y = baseY + Math.sin(x * rb.freq + t * rb.speed + r * 1.4) * rb.amp - x * 0.08;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let x = width + 32; x >= 0; x -= 32) {
        const y = baseY + Math.sin(x * rb.freq + t * rb.speed + r * 1.4) * rb.amp - x * 0.08 - rb.thick;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }

    // 5. Soft sunlit bokeh circles
    for (let i = 0; i < aeroBokeh.length; i++) {
      const b = aeroBokeh[i];
      const bx = ((b.x + Math.sin(t * 0.18 + b.phase) * 0.03) % 1) * width;
      const by = (b.y + Math.cos(t * 0.14 + b.phase) * 0.025) * height;
      const pulse = 0.78 + 0.22 * Math.sin(t * 0.9 + b.phase);
      const rg = ctx.createRadialGradient(bx, by, b.r * 0.1, bx, by, b.r);
      rg.addColorStop(0, `rgba(${b.tint}, ${(b.alpha * pulse).toFixed(3)})`);
      rg.addColorStop(0.75, `rgba(${b.tint}, ${(b.alpha * 0.55 * pulse).toFixed(3)})`);
      rg.addColorStop(1, `rgba(${b.tint}, 0)`);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(bx, by, b.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Rolling emerald Vista hills along the bottom horizon
    ctx.globalCompositeOperation = "source-over";
    const hillLayers = [
      { y: 0.79, amp: 26, freq: 0.0024, speed: 0.16, cTop: "#84f564", cBot: "#209c44" },
      { y: 0.855, amp: 20, freq: 0.0033, speed: -0.12, cTop: "#5be04c", cBot: "#127d3c" },
      { y: 0.92, amp: 14, freq: 0.0041, speed: 0.09, cTop: "#3cc947", cBot: "#0a5e31" },
    ];
    for (let h = 0; h < hillLayers.length; h++) {
      const hl = hillLayers[h];
      const base = height * hl.y;
      const hg = ctx.createLinearGradient(0, base - 42, 0, height);
      hg.addColorStop(0, hl.cTop);
      hg.addColorStop(1, hl.cBot);
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width + 24; x += 24) {
        const y = base + Math.sin(x * hl.freq + t * hl.speed + h * 2.1) * hl.amp + Math.cos(x * 0.0014 - h) * 18;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(230, 255, 215, 0.48)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= width + 24; x += 24) {
        const y = base + Math.sin(x * hl.freq + t * hl.speed + h * 2.1) * hl.amp + Math.cos(x * 0.0014 - h) * 18;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // 7. 3D glossy Frutiger Aero water bubbles floating upward
    for (let i = 0; i < aeroBubbles.length; i++) {
      const b = aeroBubbles[i];
      const yNorm = ((b.y - t * b.vy) % 1.15 + 1.15) % 1.15 - 0.08;
      const bx = (b.x + Math.sin(t * b.swayFreq + b.phase) * b.swayAmp) * width;
      const by = yNorm * height;

      const orb = ctx.createRadialGradient(bx - b.r * 0.28, by - b.r * 0.28, b.r * 0.08, bx, by, b.r);
      orb.addColorStop(0, "rgba(255, 255, 255, 0.38)");
      orb.addColorStop(0.55, `hsla(${b.hue}, 92%, 78%, 0.14)`);
      orb.addColorStop(0.86, `hsla(${b.hue + 14}, 95%, 88%, 0.44)`);
      orb.addColorStop(1, "rgba(255, 255, 255, 0.72)");
      ctx.fillStyle = orb;
      ctx.beginPath();
      ctx.arc(bx, by, b.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.58)";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
      ctx.beginPath();
      ctx.ellipse(bx - b.r * 0.33, by - b.r * 0.35, b.r * 0.28, b.r * 0.14, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(180, 255, 240, 0.42)";
      ctx.beginPath();
      ctx.ellipse(bx + b.r * 0.28, by + b.r * 0.36, b.r * 0.22, b.r * 0.09, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const loop = (now) => {
    if (stopped) return;
    if (!document.hidden) {
      if (chosen === "space") renderSpace(now);
      else if (chosen === "aero") renderFrutigerAero(now);
      else renderAurora(now);
    }
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  activeStop = () => {
    stopped = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener("resize", resize);
  };
  return activeStop;
}
