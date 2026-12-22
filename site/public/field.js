/* Hero scene, on a loop: on the left a cloud of loose cubes keeps tumbling (photos, voice notes and texts from many
   sites); one by one they fly right along thin green lines and snap together into a record; each record joins the
   line of filed records and moves off to the right. It never stops, scrolled or not. Pointer: the cloud parts around
   it, a record lifts and names itself in a chip with corner marks. Reduced motion: one still frame. */
(() => {
  const cv = document.getElementById("field"), slot = document.querySelector(".field__slot");
  if (!cv || !slot || !window.Iso || !window.VH) return;
  const { clamp, ease, lerp, PAPER, GREEN, SHAPES, fromUV, kit, fit, brackets } = window.Iso;
  const ctx = cv.getContext("2d"), K = kit(ctx), hero = cv.closest(".hero");
  const calm = VH.calm, fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const green = getComputedStyle(document.documentElement).getPropertyValue("--thread").trim() || "#0e9174";

  /* what each record is: the site, what was sent, where it goes */
  const RECS = [
    ["Site 2", "Ceiling, OT", "To the doctor", 1], ["Site 1", "Glass, corridor", "To procurement", 0], ["Site 5", "Door frames", "Filed", 0],
    ["Site 3", "Voice note, lab", "To the head", 0], ["Site 4", "Floor tiles", "Filed", 0], ["Site 6", "Wall board", "To the doctor", 1],
    ["Site 8", "Ceiling, consult 2", "Filed", 0], ["Site 7", "Location pin", "Filed", 0], ["Site 9", "Plaster, lab", "To the head", 0],
  ];
  const FORMS = ["slab", "step", "block", "bar", "T", "hook", "stair", "plus", "flat"].map((n) => SHAPES[n]);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* the cloud: where each loose cube lives, how it tumbles */
  const CLOUD = Array.from({ length: 120 }, () => {
    const r = Math.sqrt(rnd()), th = rnd() * 6.283;
    return { u: r * Math.cos(th), v: r * Math.sin(th) * 0.92, z: 0.4 + rnd() * 4.6, a: rnd() * 6.28, spin: (rnd() - 0.5) * 1.1, sp: 0.25 + rnd() * 0.5, ph: rnd() * 6.28, w: 0.3 + rnd() * 0.16, ox: 0, oy: 0, push: 0 };
  });

  let W = 0, H = 0, dpr = 1, U = 100, uA = 40, uC = 18, rU = 14, rV = 9, spd = 3, gap = 7;
  const per = 2.3;
  const size = () => {
    ({ W, H, dpr } = fit(cv));
    const hr = hero.getBoundingClientRect(), sr = slot.getBoundingClientRect(), narrow = W < 821;
    K.s = clamp(narrow ? W / 34 : W / 78, 9, 19);
    K.ox = sr.left - hr.left; K.oy = sr.top - hr.top + sr.height * (narrow ? 0.58 : 0.55);
    U = sr.width / (0.866 * K.s);
    uC = U * (narrow ? 0.2 : 0.17); rU = U * (narrow ? 0.2 : 0.15); rV = (sr.height / (0.5 * K.s)) * (narrow ? 0.38 : 0.42);
    uA = U * (narrow ? 0.5 : 0.42); gap = narrow ? 6.2 : 6.8; spd = gap / per;
  };

  const ptr = { x: -999, y: -999, on: false };
  let hoverRec = null, focusRec = null, lastRecs = [], tipKey = -1;
  const tip = Object.assign(document.createElement("div"), { className: "field__tip chipk" });
  tip.setAttribute("aria-hidden", "true"); hero.appendChild(tip);
  const showTip = (rec) => {
    if (rec.k !== tipKey) {
      const d = RECS[rec.k % RECS.length];
      tip.innerHTML = `<i></i><span>${d[0]}</span><span>${d[1]}</span><span>${d[2]}</span>`;
      tip.classList.toggle("is-hot", !!d[3]); tipKey = rec.k;
    }
    tip.classList.add("is-on");
    const b = rec.bb, x = clamp((b[0] + b[2]) / 2 - tip.offsetWidth / 2, 8, W - tip.offsetWidth - 8), y = Math.max(8, b[1] - tip.offsetHeight - 18);
    tip.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
  };

  /* a cloud cube's place at time t, in world units */
  const cloudAt = (c, t) => {
    const u = uC + c.u * rU + Math.sin(t * c.sp + c.ph) * 0.5, v = c.v * rV + Math.cos(t * c.sp * 0.8 + c.ph) * 0.45;
    const [x, y] = fromUV(u, v);
    return { x: x + c.ox, y: y + c.oy, z: c.z + Math.sin(t * c.sp * 1.3 + c.ph) * 0.35 + c.push * 0.8, a: c.a + t * c.spin + c.push * t * 0.6 };
  };

  const FLY = 1.15, T0 = 6 * per;
  const frame = (tt) => {
    if (!watch.on) return;
    const t = calm ? 40 : tt + T0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = "round";
    const items = [], streaks = [];

    /* the cloud parts around the pointer and drifts back */
    CLOUD.forEach((c, i) => {
      if (W < 821 && i > 64) return;
      const p = cloudAt(c, t), sp = K.proj(p.x, p.y, p.z);
      let tx = 0, ty = 0, push = 0;
      if (ptr.on && fine) {
        const dx = sp[0] - ptr.x, dy = sp[1] - ptr.y, d = Math.hypot(dx, dy), R = 140;
        if (d < R && d > 0.1) { const f = 1 - d / R, g = fromUV((dx / d) * f * 4.2, (dy / d) * f * 5); tx = g[0]; ty = g[1]; push = f; }
      }
      c.ox += (tx - c.ox) * 0.08; c.oy += (ty - c.oy) * 0.08; c.push += (push - c.push) * 0.08;
      items.push({ x: p.x, y: p.y, z: p.z, hw: c.w, h: c.w * 1.6, a: p.a, pal: PAPER, al: 1 });
    });

    /* the records: record k is finished at time k * per, then rides right at a steady pace */
    const kMin = Math.floor((t - (U + 8 - uA) / spd) / per) - 1, kMax = Math.floor((t + FLY + 1) / per) + 1, recs = [];
    const [ax, ay] = fromUV(uA, 0);
    for (let k = Math.max(0, kMin); k <= kMax; k++) {
      const tk = k * per, form = FORMS[k % FORMS.length], d = RECS[k % RECS.length], uNow = uA + Math.max(0, t - tk) * spd;
      if (uNow > U + 8) continue;
      const fade = clamp((U + 6 - uNow) / 6), n = form.length;
      const cx = form.reduce((a, c) => a + c[0], 0) / n, cy = form.reduce((a, c) => a + c[1], 0) / n;
      const lift = (hoverRec && hoverRec.k === k) || focusRec === k ? 0.5 : 0;
      const [bx, by] = fromUV(uNow, 0), rec = { k, bb: [1e9, 1e9, -1e9, -1e9], cubes: 0 };
      form.forEach((c, j) => {
        const land = tk - (n - 1 - j) * 0.1, launch = land - FLY, f = (t - launch) / FLY;
        if (f <= 0) return;
        const hot = d[3] && j === n - 1;
        let x = bx + c[0] - cx, y = by + c[1] - cy, z = c[2] + lift, a = 0;
        if (f < 1) {
          /* in flight: from its place in the cloud, along an arc, squaring up as it lands */
          const src = CLOUD[(k * 7 + j * 13) % CLOUD.length], p0 = cloudAt(src, launch), e = ease(f);
          x = lerp(p0.x, ax + c[0] - cx, e); y = lerp(p0.y, ay + c[1] - cy, e); z = lerp(p0.z, c[2], e) + Math.sin(Math.PI * f) * 2.2; a = p0.a * (1 - e);
          if (j % 2 === 0) streaks.push([K.proj(p0.x, p0.y, p0.z + 0.5), K.proj(x, y, z + 0.5), Math.sin(Math.PI * f)]);
        } else rec.cubes++;
        const pp = K.proj(x, y, z + 0.5);
        rec.bb = [Math.min(rec.bb[0], pp[0] - K.s * 0.8), Math.min(rec.bb[1], pp[1] - K.s * 0.9), Math.max(rec.bb[2], pp[0] + K.s * 0.8), Math.max(rec.bb[3], pp[1] + K.s * 0.8)];
        items.push({ x, y, z, hw: 0.46, h: 0.93, a, pal: hot ? GREEN : PAPER, al: fade });
      });
      rec.done = rec.cubes === n && t >= tk; rec.u = uNow; rec.hot = !!d[3];
      recs.push(rec);
    }
    lastRecs = recs;

    /* the green lines a cube flies along, gone as it lands */
    ctx.lineCap = "round"; ctx.strokeStyle = green; ctx.lineWidth = 1;
    streaks.forEach(([a, b, w]) => { ctx.globalAlpha = 0.55 * w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
    ctx.globalAlpha = 1;

    items.sort((p, q) => p.x + p.y + p.z * 0.9 - (q.x + q.y + q.z * 0.9));
    ctx.lineWidth = 0.6; ctx.strokeStyle = "rgba(70,62,52,.2)";
    items.forEach((it) => K.shadow(it.x, it.y, it.z, it.hw, it.al * 0.9, it.a));
    items.forEach((it) => K.cube(it.x, it.y, it.z, it.hw, it.h, it.pal, it.al, it.a));

    /* one record at a time names itself: the one under the pointer, or else the newest that needs someone */
    hoverRec = null;
    if (ptr.on && fine) recs.forEach((r) => { const b = r.bb; if (r.done && ptr.x > b[0] - 10 && ptr.x < b[2] + 10 && ptr.y > b[1] - 10 && ptr.y < b[3] + 10) hoverRec = r; });
    let lit = hoverRec || recs.find((r) => r.k === focusRec && r.done);
    if (!lit) lit = recs.filter((r) => r.done && r.hot && r.u < U * 0.84).sort((a, b) => b.k - a.k)[0];
    if (lit) { brackets(ctx, lit.bb, green, 8, 9); showTip(lit); } else { tip.classList.remove("is-on"); tipKey = -1; }
    hero.classList.toggle("is-pick", !!hoverRec);
  };

  const watch = VH.watch(hero);
  size(); addEventListener("resize", size);
  document.fonts && document.fonts.ready.then(size);
  VH.add(frame);
  if (calm) return;
  const rel = (e) => { const r = hero.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; };
  if (fine) {
    hero.addEventListener("pointermove", (e) => { rel(e); ptr.on = true; });
    hero.addEventListener("pointerleave", () => { ptr.on = false; });
  }
  hero.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button, .hero__note")) return;
    rel(e);
    const r = lastRecs.find((x) => { const b = x.bb; return x.done && ptr.x > b[0] - 12 && ptr.x < b[2] + 12 && ptr.y > b[1] - 12 && ptr.y < b[3] + 12; });
    focusRec = r ? r.k : null;
  });
})();
