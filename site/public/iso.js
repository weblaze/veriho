/* The one cube everything on this page is made of: an isometric projection, three shades of paper or green,
   and a few small shapes. Shared by the hero, the scenes and the thread. No dependency. */
(() => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (u) => 1 - Math.pow(1 - clamp(u), 3);
  const eio = (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rgb = (c) => `rgb(${c.map(Math.round).join(",")})`;
  const PAPER = { top: [248, 246, 241], lit: [222, 217, 205], dark: [196, 189, 176] };
  const GREEN = { top: [38, 184, 150], lit: [20, 140, 114], dark: [11, 104, 86] };
  const palMix = (a, b, t) => (t <= 0.001 ? a : { top: mixc(a.top, b.top, t), lit: mixc(a.lit, b.lit, t), dark: mixc(a.dark, b.dark, t) });
  const NORMALS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  /* small block shapes: a record is a handful of cubes, each one a different handful */
  const SHAPES = {
    L: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 1, 0]],
    T: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [1, 1, 0], [1, 1, 1]],
    Z: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [2, 1, 0]],
    tower: [[0, 0, 0], [0, 0, 1], [0, 0, 2], [1, 0, 0]],
    plus: [[1, 0, 0], [0, 1, 0], [1, 1, 0], [2, 1, 0], [1, 2, 0]],
    stair: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [2, 0, 1], [2, 0, 2]],
    block: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]],
    flat: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0]],
    step: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [0, 1, 1]],
    bar: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 0, 1], [1, 0, 1]],
    hook: [[0, 0, 0], [0, 1, 0], [0, 2, 0], [1, 2, 0], [0, 0, 1]],
    slab: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0], [1, 1, 0], [2, 1, 0], [1, 0, 1]],
  };
  /* screen-aligned plane: u runs left to right across the screen, v down it */
  const fromUV = (u, v) => [(u + v) / 2, (v - u) / 2];

  const kit = (ctx) => {
    const k = { ox: 0, oy: 0, s: 16 };
    k.proj = (x, y, z) => [k.ox + (x - y) * 0.866 * k.s, k.oy + (x + y) * 0.5 * k.s - z * k.s];
    const poly = (pts, fill) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };
    /* a cube centred on (cx, cy), standing on z, half-width hw, height h, turned by a about its own axis */
    k.cube = (cx, cy, z, hw, h, pal, alpha = 1, a = 0) => {
      const ca = Math.cos(a), sa = Math.sin(a);
      const c = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]].map(([x, y]) => [cx + x * ca - y * sa, cy + x * sa + y * ca]);
      ctx.globalAlpha = alpha;
      NORMALS.forEach((nv, i) => {
        const nx = nv[0] * ca - nv[1] * sa, ny = nv[0] * sa + nv[1] * ca;
        if (nx + ny <= 0) return;
        const p = c[i], q = c[(i + 1) % 4];
        poly([k.proj(p[0], p[1], z + h), k.proj(q[0], q[1], z + h), k.proj(q[0], q[1], z), k.proj(p[0], p[1], z)], rgb(mixc(pal.dark, pal.lit, 0.5 + 0.5 * (ny - nx) / 1.414)));
      });
      poly(c.map((p) => k.proj(p[0], p[1], z + h)), rgb(pal.top));
      ctx.globalAlpha = 1;
    };
    k.shadow = (cx, cy, z, hw, alpha = 1, a = 0) => {
      if (z < 0.12) return;
      const d = z * 0.55 + 0.12, ca = Math.cos(a), sa = Math.sin(a);
      const c = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]].map(([x, y]) => k.proj(cx + x * ca - y * sa + d, cy + x * sa + y * ca + d * 0.4, 0));
      ctx.fillStyle = `rgba(58,52,44,${Math.min(0.14, 0.045 + z * 0.018) * alpha})`;
      ctx.beginPath(); c.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill();
    };
    return k;
  };

  /* a canvas that fills its box at the screen's pixel density */
  const fit = (cv) => {
    const dpr = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect();
    cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
    return { W: r.width, H: r.height, dpr };
  };

  /* corner brackets round a box, the way the page marks what you are pointing at */
  const brackets = (ctx, b, color, pad = 8, L = 9) => {
    ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.globalAlpha = 1;
    [[b[0] - pad, b[1] - pad, 1, 1], [b[2] + pad, b[1] - pad, -1, 1], [b[0] - pad, b[3] + pad, 1, -1], [b[2] + pad, b[3] + pad, -1, -1]].forEach(([x, y, dx, dy]) => { ctx.beginPath(); ctx.moveTo(x + dx * L, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dy * L); ctx.stroke(); });
  };

  window.Iso = { clamp, ease, eio, lerp, mixc, rgb, PAPER, GREEN, palMix, SHAPES, fromUV, kit, fit, brackets };
})();
