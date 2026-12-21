/* Hero scene: photo tiles from many sites drift in and settle into nine records; the one that needs you turns green.
   Plain canvas, isometric projection, no dependency. Pointer: tiles part around it, thin lines join the nearest ones,
   a click names a tile, and the nine records lift when you point at one. Reduced motion draws the settled frame once. */
(() => {
  const cv = document.getElementById("field");
  const slot = document.querySelector(".field__slot");
  if (!cv || !slot || !cv.getContext) return;
  const ctx = cv.getContext("2d"), hero = cv.parentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const green = (getComputedStyle(document.documentElement).getPropertyValue("--thread") || "#12a281").trim();

  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
  const PAPER = { top: [248, 246, 241], lit: [222, 217, 205], dark: [196, 189, 176] };
  const GREEN = { top: [38, 184, 150], lit: [20, 140, 114], dark: [11, 104, 86] };
  const NORMALS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const SAMPLES = ["Ceiling photo", "Glass delivery", "Voice note", "Floor tiles", "Door frames", "Wall board"];

  /* nine records of 4 x 4 tiles; the one at the top right of the grid is the one that needs you */
  const PITCH = 5.2, SIZE = 4, OFF = -(3 * SIZE + 2 * (PITCH - SIZE)) / 2 + 0.5, NEED = 2;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tiles = [];
  for (let s = 0; s < 9; s++) {
    const gx = s % 3, gy = Math.floor(s / 3), need = gx === NEED && gy === 0;
    for (let k = 0; k < 16; k++) {
      tiles.push({
        slab: s, ex: OFF + gx * PITCH + (k % 4), ey: OFF + gy * PITCH + Math.floor(k / 4), need,
        delay: s * 0.13 + rnd() * 0.5 + (need ? 0.7 : 0), dur: 1.7 + rnd() * 0.9,
        sx: rnd(), sy: rnd(), a0: (rnd() - 0.5) * 5, lift: 2 + rnd() * 5, ph: rnd() * 6.28,
      });
    }
  }
  /* the cloud that stays on the left: photos still arriving */
  const cloud = Array.from({ length: 150 }, (_, i) => ({ i, gx: (rnd() + rnd() + rnd() - 1.5) / 1.5, gy: rnd() + rnd() - 1, z: 0.5 + rnd() * 5, a: rnd() * 6.28, w: 0.3 + rnd() * 0.55, ph: rnd() * 6.28, sp: 0.2 + rnd() * 0.5, ox: 0, oy: 0, spin: 0 }));
  const lifts = new Array(9).fill(0);

  let W = 0, H = 0, dpr = 1, ox = 0, oy = 0, s = 16, yaw = 0, yawTo = 0, t0 = performance.now(), raf = 0, live = true;
  const ptr = { x: -999, y: -999, on: false }, picked = { item: null, slab: -1, label: "" };
  let lastItems = [];
  const tip = Object.assign(document.createElement("div"), { className: "field__tip" });
  tip.setAttribute("aria-hidden", "true"); hero.appendChild(tip);

  const size = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    const hr = hero.getBoundingClientRect(), sr = slot.getBoundingClientRect();
    W = hr.width; H = hr.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    s = Math.max(7, Math.min(sr.width / 25, sr.height / 15.5));
    ox = sr.left - hr.left + sr.width / 2; oy = sr.top - hr.top + sr.height / 2 + s * 0.2;
  };

  const ease = (u) => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
  const proj = (x, y, z) => { const c = Math.cos(yaw), n = Math.sin(yaw), rx = x * c - y * n, ry = x * n + y * c; return [ox + (rx - ry) * 0.866 * s, oy + (rx + ry) * 0.5 * s - z * s]; };
  /* a screen point on the ground plane, back to world units */
  const ground = (px, py) => { const u = (px - ox) / (0.866 * s), v = (py - oy) / (0.5 * s), c = Math.cos(-yaw), n = Math.sin(-yaw), x = (u + v) / 2, y = (v - u) / 2; return [x * c - y * n, x * n + y * c]; };
  const slabAt = (px, py) => {
    const g = ground(px, py), ix = Math.floor((g[0] - (OFF - 0.5)) / PITCH), iy = Math.floor((g[1] - (OFF - 0.5)) / PITCH);
    if (ix < 0 || iy < 0 || ix > 2 || iy > 2) return -1;
    return (g[0] - (OFF - 0.5)) - ix * PITCH <= SIZE && (g[1] - (OFF - 0.5)) - iy * PITCH <= SIZE ? iy * 3 + ix : -1;
  };

  const poly = (pts, fill) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };

  const box = (cx, cy, z, h, hw, a, pal, alpha) => {
    const ca = Math.cos(a + yaw), sa = Math.sin(a + yaw);
    const corners = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]].map(([x, y]) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]);
    ctx.globalAlpha = alpha;
    NORMALS.forEach((nv, i) => {
      const nx = nv[0] * ca - nv[1] * sa, ny = nv[0] * sa + nv[1] * ca;
      if (nx + ny <= 0) return;
      const p = corners[i], q = corners[(i + 1) % 4], tt = 0.5 + 0.5 * (ny - nx) / 1.414;
      poly([proj(p[0], p[1], z + h), proj(q[0], q[1], z + h), proj(q[0], q[1], z), proj(p[0], p[1], z)], mix(pal.dark, pal.lit, tt));
    });
    poly(corners.map((c) => proj(c[0], c[1], z + h)), mix(pal.top, pal.top, 0));
    ctx.globalAlpha = 1;
  };

  const shadow = (cx, cy, z, hw, a, alpha) => {
    if (z < 0.15) return;
    const d = z * 0.55, c = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]].map(([x, y]) => proj(cx + x * Math.cos(a) - y * Math.sin(a) + d, cy + x * Math.sin(a) + y * Math.cos(a) + d * 0.4, 0));
    ctx.fillStyle = `rgba(58,52,44,${Math.min(0.16, 0.05 + z * 0.018) * alpha})`;
    ctx.beginPath(); c.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill();
  };

  const showTip = (x, y, text, hot) => {
    tip.textContent = text; tip.classList.toggle("is-hot", !!hot); tip.classList.add("is-on");
    tip.style.translate = `${Math.round(Math.min(W - tip.offsetWidth - 8, Math.max(8, x + 14)))}px ${Math.round(Math.max(8, y - 34))}px`;
  };
  const hideTip = () => { tip.classList.remove("is-on"); picked.item = null; };

  const frame = (now) => {
    const t = calm ? 99 : (now - t0) / 1000;
    yaw += (yawTo - yaw) * 0.06;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 0.6; ctx.strokeStyle = "rgba(70,62,52,.2)"; ctx.lineJoin = "round";

    const hover = ptr.on && fine ? slabAt(ptr.x, ptr.y) : -1;
    for (let i = 0; i < 9; i++) lifts[i] += ((i === hover || i === picked.slab ? 0.5 : 0) - lifts[i]) * 0.14;

    const items = [], near = [];
    const narrow = W < 821;
    cloud.forEach((c, n) => {
      if (narrow && n > 60) return;
      const px = (narrow ? 0.16 + c.gx * 0.12 : 0.2 + c.gx * 0.17) * W + c.ox, py = narrow ? oy + c.gy * s * 6 + c.oy : (0.5 + c.gy * 0.32) * H + c.oy;
      /* parting around the pointer: tiles near it are pushed away and spin up, then drift back */
      let tx = 0, ty = 0, sp = 0;
      if (ptr.on && fine) {
        const dx = px - c.ox - ptr.x, dy = py - c.oy - ptr.y, d = Math.hypot(dx, dy), R = 150;
        if (d < R && d > 0.1) { const f = (1 - d / R); tx = (dx / d) * f * 60; ty = (dy / d) * f * 38; sp = f; }
      }
      c.ox += (tx - c.ox) * 0.1; c.oy += (ty - c.oy) * 0.1; c.spin += (sp * 3 - c.spin) * 0.1;
      const g = ground(px, py);
      const it = { cloud: c, x: g[0] + Math.sin(t * c.sp + c.ph) * 0.35, y: g[1] + Math.cos(t * c.sp * 0.8 + c.ph) * 0.35, z: c.z + Math.sin(t * c.sp * 1.3 + c.ph) * 0.3 + sp * 0.9, h: c.w, hw: c.w * 0.62, a: c.a + t * 0.15 * c.sp + c.spin * t * 0.4, pal: PAPER, al: 1 };
      items.push(it);
    });
    tiles.forEach((k) => {
      const u = (t - k.delay) / k.dur, e = ease(u), p0 = ground((-0.05 + k.sx * 0.3) * W, (0.1 + k.sy * 0.8) * H);
      const arc = Math.sin(Math.PI * Math.min(1, Math.max(0, u))) * k.lift;
      const lift = (k.need ? ease((t - 3.4) / 0.9) * 1.1 : 0) + (u >= 1 ? lifts[k.slab] : 0);
      items.push({ x: p0[0] + (k.ex - p0[0]) * e, y: p0[1] + (k.ey - p0[1]) * e, z: (1 - e) * (2 + k.sy * 4) + arc + lift + (u >= 1 ? Math.sin(t * 1.1 + k.ph) * 0.03 : 0), h: 0.34, hw: 0.45, a: k.a0 * (1 - e), pal: k.need && u > 0.6 ? GREEN : PAPER, al: Math.min(1, 0.25 + u * 2.2) });
    });
    items.forEach((it) => { const p = proj(it.x, it.y, it.z); it.px = p[0]; it.py = p[1]; });
    lastItems = items;
    items.sort((a, b) => (a.x + a.y) * 0.9 + a.z * 0.05 - ((b.x + b.y) * 0.9 + b.z * 0.05));
    items.forEach((it) => shadow(it.x, it.y, it.z, it.hw, it.a, it.al));
    items.forEach((it) => box(it.x, it.y, it.z, it.h, it.hw, it.a, it.pal, it.al));

    /* graph edges: the tiles nearest the pointer are joined by thin lines */
    if (ptr.on && fine) {
      items.forEach((it) => { if (it.cloud) { const d = Math.hypot(it.px - ptr.x, it.py - ptr.y); if (d < 170) near.push([d, it]); } });
      near.sort((a, b) => a[0] - b[0]);
      const pick = near.slice(0, 6);
      ctx.strokeStyle = green; ctx.lineWidth = 1;
      pick.forEach(([d, it], i) => {
        const nx = pick[i + 1] ? pick[i + 1][1] : null;
        ctx.globalAlpha = 1 - d / 190;
        ctx.beginPath(); ctx.moveTo(it.px, it.py); ctx.lineTo(nx ? nx.px : ptr.x, nx ? nx.py : ptr.y); ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
    /* the chip rides the tile that was picked */
    if (picked.item) showTip(picked.item.px, picked.item.py, picked.label, false);

    /* the thread: from the record that needs you, straight up */
    const grow = ease((t - 4.1) / 1.1);
    if (grow > 0) {
      const gx = OFF + NEED * PITCH + 1.5, gy = OFF + 1.5, top = proj(gx, gy, 1.5 + lifts[NEED] + 1.1), len = Math.max(0, narrow ? Math.min(top[1], s * 9) : top[1]) * grow;
      ctx.globalAlpha = 1; ctx.strokeStyle = green; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(top[0], top[1] - len); ctx.stroke();
      ctx.fillStyle = green; ctx.beginPath(); ctx.arc(top[0], top[1], 3.2, 0, 6.283); ctx.fill();
    }
    hero.classList.toggle("is-pick", !!(ptr.on && fine && (hover >= 0 || near.length && near[0][0] < 26)));
    if (!calm && live) raf = requestAnimationFrame(frame);
  };

  const start = () => { cancelAnimationFrame(raf); if (calm) frame(0); else if (live && !document.hidden) raf = requestAnimationFrame(frame); };
  size(); start();
  addEventListener("resize", () => { size(); start(); });
  if (!calm) {
    new IntersectionObserver((e) => { live = e[0].isIntersecting; start(); }).observe(hero);
    document.addEventListener("visibilitychange", start);
    const rel = (e) => { const r = hero.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; };
    if (fine) {
      hero.addEventListener("pointermove", (e) => { rel(e); ptr.on = true; yawTo = ((e.clientX / innerWidth) - 0.5) * 0.22; });
      hero.addEventListener("pointerleave", () => { ptr.on = false; yawTo = 0; });
    }
    /* a click or tap names what is under it: a loose tile, or one of the nine records */
    hero.addEventListener("pointerdown", (e) => {
      if (e.target.closest("a, button, .hero__note")) return;
      rel(e); ptr.on = true;
      const slab = slabAt(ptr.x, ptr.y);
      let best = null, bd = 34;
      lastItems.forEach((it) => { if (!it.cloud) return; const d = Math.hypot(it.px - ptr.x, it.py - ptr.y); if (d < bd) { bd = d; best = it; } });
      if (best) { picked.item = best; picked.slab = -1; picked.label = `Site ${best.cloud.i % 9 + 1}, ${SAMPLES[best.cloud.i % SAMPLES.length]}`; }
      else if (slab >= 0) { picked.item = null; picked.slab = slab; showTip(ptr.x, ptr.y, slab === 2 ? `Site ${slab + 1}, needs you` : `Site ${slab + 1}, one record`, slab === 2); }
      else { hideTip(); picked.slab = -1; }
    });
    hero.addEventListener("pointerleave", () => { if (fine) hideTip(); });
    addEventListener("scroll", () => { if (picked.item || picked.slab >= 0) { hideTip(); picked.slab = -1; } }, { passive: true });
  }
  document.fonts && document.fonts.ready.then(() => { size(); start(); });
})();
