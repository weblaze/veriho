/* The pinned scenes. Each stage is a tall track whose picture stays on screen while you scroll through it; the
   scroll moves the picture on, and some parts keep moving when you stop (packets on the lines, a pulse when one
   lands). Every scene reads the thread's dot, so its lines start where the dot is. Reduced motion: each scene
   draws its finished picture once. */
(() => {
  if (!window.Iso || !window.VH) return;
  const { clamp, ease, eio, lerp, PAPER, GREEN, palMix, SHAPES, fromUV, kit, fit, brackets } = window.Iso;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const calm = VH.calm, fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const css = (el, v, d) => getComputedStyle(el).getPropertyValue(v).trim() || d;

  /* a canvas that fills its stage, redrawn every frame while the stage is on screen */
  const stageCanvas = (stage, box, draw, calmP) => {
    const cv = $("canvas", box), ctx = cv.getContext("2d"), K = kit(ctx), w = VH.watch(stage);
    let d = fit(cv);
    const size = () => { d = fit(cv); };
    addEventListener("resize", size); document.fonts && document.fonts.ready.then(size);
    VH.add((t, now) => {
      if (!w.on) return;
      const p = calm ? calmP : VH.prog(stage), r = cv.getBoundingClientRect();
      ctx.setTransform(d.dpr, 0, 0, d.dpr, 0, 0); ctx.clearRect(0, 0, d.W, d.H); ctx.lineJoin = "round";
      draw({ p, t: calm ? 40 : t, now, W: d.W, H: d.H, ctx, K, dot: { x: VH.dot.x - r.left, y: VH.dot.y - r.top, o: VH.dot.o }, top: r.top });
    });
    return { cv, ctx, K };
  };
  /* the chip that names what you point at: a small label with corner marks */
  const chip = (host) => {
    const el = Object.assign(document.createElement("div"), { className: "field__tip chipk" });
    el.setAttribute("aria-hidden", "true"); host.appendChild(el);
    let key = null;
    return {
      show(k, parts, hot, x, y, W) {
        if (k !== key) { el.innerHTML = `<i></i>${parts.map((s) => `<span>${s}</span>`).join("")}`; el.classList.toggle("is-hot", !!hot); key = k; }
        el.classList.add("is-on");
        el.style.translate = `${Math.round(clamp(x - el.offsetWidth / 2, 8, W - el.offsetWidth - 8))}px ${Math.round(Math.max(8, y - el.offsetHeight - 14))}px`;
      },
      hide() { el.classList.remove("is-on"); key = null; },
    };
  };
  const pointer = (el) => {
    const ptr = { x: -999, y: -999, on: false, click: null };
    if (calm) return ptr;
    const rel = (e) => { const r = el.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; };
    if (fine) { el.addEventListener("pointermove", (e) => { rel(e); ptr.on = true; }); el.addEventListener("pointerleave", () => { ptr.on = false; }); }
    el.addEventListener("pointerdown", (e) => { rel(e); ptr.click = { x: ptr.x, y: ptr.y }; });
    return ptr;
  };
  /* blocks that assemble: each cube knows where it ends up and where it flies in from */
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const build = (shape, x, y, spread = 1) => {
    const n = shape.length, cx = shape.reduce((a, c) => a + c[0], 0) / n, cy = shape.reduce((a, c) => a + c[1], 0) / n;
    return shape.map((c, i) => ({ fx: x + c[0] - cx, fy: y + c[1] - cy, fz: c[2], ang: rnd() * 6.28, dist: (6 + rnd() * 9) * spread, dz: 3 + rnd() * 8, d: rnd(), a0: (rnd() - 0.5) * 4, last: i === n - 1 }));
  };
  const cubeAt = (o, e) => { const k = 1 - e; return { x: o.fx + Math.cos(o.ang) * o.dist * k, y: o.fy + Math.sin(o.ang) * o.dist * 0.7 * k, z: o.fz + o.dz * k, a: o.a0 * k }; };
  const drawItems = (ctx, K, items, dark) => {
    items.sort((p, q) => p.x + p.y + p.z * 0.9 - (q.x + q.y + q.z * 0.9));
    ctx.lineWidth = 0.6; ctx.strokeStyle = dark ? "rgba(0,0,0,.45)" : "rgba(70,62,52,.2)";
    if (!dark) items.forEach((it) => K.shadow(it.x, it.y, it.z, 0.46, it.al * 0.9, it.a || 0));
    items.forEach((it) => K.cube(it.x, it.y, it.z, 0.46, 0.93, it.pal, it.al, it.a || 0));
  };
  const label = (ctx, text, x, y, color, align = "center") => {
    ctx.font = `600 11px ${css(document.documentElement, "--sans", "sans-serif")}`; ctx.textAlign = align; ctx.fillStyle = color;
    if ("letterSpacing" in ctx) ctx.letterSpacing = "1px";
    ctx.fillText(text.toUpperCase(), x, y);
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  };
  const green = css(document.documentElement, "--thread", "#0e9174"), muted = css(document.documentElement, "--ink-muted", "#5b5951");

  /* ---------- 2. the statement lights up word by word as the dot drops ---------- */
  const what = $("#what"), mf = $("[data-mf]");
  if (what && mf) {
    const split = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType !== 3) return split(n);
      const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((s) => { if (!s) return; if (/^\s+$/.test(s)) f.append(s); else f.append(Object.assign(document.createElement("span"), { className: "mw", textContent: s })); });
      n.replaceWith(f);
    });
    split(mf);
    const words = $$(".mw", mf); let last = -1;
    if (!calm) mf.classList.add("is-live");
    VH.add(() => {
      const n = calm ? words.length : Math.round(clamp((VH.prog(what) - 0.03) / 0.45) * words.length);
      if (n !== last) { words.forEach((w, i) => w.classList.toggle("is-lit", i < n)); last = n; }
    });
  }

  /* ---------- 3. the fan: the dot is the head office, every update hangs from it ---------- */
  const how = $("#how");
  if (how) {
    const box = $(".fan", how), tipc = chip(box), ptr = pointer(box), words = $(".fan__words", how);
    const WIDE = [[-27, 24], [-13.5, 31], [0, 34], [13.5, 31], [27, 24]], NARROW = [[-11, 16], [11, 16], [-11, 32], [11, 32], [0, 46]];
    const NODES = [
      { name: "Supervisor", sub: "a reply", shape: "flat", chip: ["Supervisor", "Got it. Filed to Site 2."] },
      { name: "Project record", sub: "filed", shape: "block", chip: ["Project record", "Filed with trade and zone"] },
      { name: "Doctor", sub: "9 pm report", shape: "stair", hot: true, chip: ["Doctor", "In tonight's report"] },
      { name: "Procurement", sub: "right away", shape: "L", chip: ["Procurement", "Told right away"] },
      { name: "Head", sub: "right away", shape: "tower", chip: ["Head", "Told right away"] },
    ].map((n) => ({ ...n, vox: build(SHAPES[n.shape], 0, 0), hov: 0, pulse: 0, bb: [0, 0, 0, 0] }));
    const packets = []; let nextAuto = 0, autoI = 0, on = false;
    stageCanvas(how, box, ({ p, t, now, W, H, ctx, K, dot }) => {
      const narrow = W < 760, L = narrow ? NARROW : WIDE;
      const maxU = Math.max(...L.map((q) => Math.abs(q[0]))), maxV = Math.max(...L.map((q) => q[1]));
      const hubY = calm ? H * (narrow ? 0.2 : 0.19) : dot.y, hubX = calm ? W / 2 : dot.x;
      K.s = Math.min((W * (narrow ? 0.4 : 0.41)) / (maxU * 0.866 + 2), (H * (narrow ? 0.56 : 0.6)) / (maxV * 0.5 + 4), 30);
      K.ox = W / 2; K.oy = (calm ? hubY : H * (narrow ? 0.2 : 0.19));
      if (!on && p > 0.05) { on = true; words.classList.add("is-on"); } else if (on && p <= 0.02 && !calm) { on = false; words.classList.remove("is-on"); }

      let hover = null;
      NODES.forEach((n, i) => {
        const b = n.bb; n.place = fromUV(L[i][0], L[i][1]);
        if (ptr.on && ptr.x > b[0] - 10 && ptr.x < b[2] + 10 && ptr.y > b[1] - 10 && ptr.y < b[3] + 10) hover = n;
      });
      if (ptr.click) { const c = ptr.click; ptr.click = null; const n = NODES.find((m) => { const b = m.bb; return c.x > b[0] - 12 && c.x < b[2] + 12 && c.y > b[1] - 12 && c.y < b[3] + 12; }); if (n && p > 0.6) packets.push({ n, t0: now }); }
      if (!calm && p > 0.66 && now > nextAuto) { packets.push({ n: NODES[autoI % NODES.length], t0: now }); autoI++; nextAuto = now + 1700; }

      const items = [];
      NODES.forEach((n, i) => {
        n.hov += ((n === hover ? 1 : 0) - n.hov) * 0.14; n.pulse *= 0.95;
        n.bb = [1e9, 1e9, -1e9, -1e9];
        n.vox.forEach((o) => {
          const e = ease((p - 0.1 - i * 0.05 - o.d * 0.12) / 0.26), c = cubeAt(o, e), lift = n.hov * 0.45 + n.pulse * 0.6;
          const x = c.x + n.place[0], y = c.y + n.place[1], z = c.z + lift, pp = K.proj(x, y, z + 0.5);
          n.bb = [Math.min(n.bb[0], pp[0] - K.s * 0.8), Math.min(n.bb[1], pp[1] - K.s * 0.9), Math.max(n.bb[2], pp[0] + K.s * 0.8), Math.max(n.bb[3], pp[1] + K.s * 0.8)];
          items.push({ x, y, z, a: c.a, pal: palMix(PAPER, GREEN, n.hot && o.last ? 1 : clamp(n.hov * 0.8 + n.pulse)), al: clamp(0.25 + e * 2) });
        });
        n.top = K.proj(n.place[0], n.place[1], 2.2);
      });

      /* dotted lines from the dot to each block, packets running down them */
      ctx.lineCap = "round";
      NODES.forEach((n, i) => {
        const lp = ease((p - 0.42 - i * 0.035) / 0.2); if (lp <= 0) return;
        const a = [hubX, hubY], b = [lerp(a[0], n.top[0], lp), lerp(a[1], n.top[1], lp)], hot = n.hov > 0.4;
        ctx.setLineDash([1.5, 5]); ctx.strokeStyle = green; ctx.globalAlpha = hot ? 1 : 0.7; ctx.lineWidth = hot ? 1.5 : 1.2;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.setLineDash([]);
        if (lp >= 1 && !calm) for (let k = 0; k < 3; k++) {
          const u = (t * 0.16 + i * 0.21 + k / 3) % 1;
          ctx.globalAlpha = 0.9; ctx.fillStyle = green; ctx.beginPath(); ctx.arc(lerp(a[0], n.top[0], u), lerp(a[1], n.top[1], u), 2, 0, 6.283); ctx.fill();
        }
        ctx.globalAlpha = 1;
      });
      drawItems(ctx, K, items, false);

      const la = clamp((p - 0.58) / 0.12);
      if (la > 0) NODES.forEach((n) => { ctx.globalAlpha = la; label(ctx, n.name, (n.bb[0] + n.bb[2]) / 2, n.bb[3] + 22, css(how, "--ink", "#242321")); label(ctx, n.sub, (n.bb[0] + n.bb[2]) / 2, n.bb[3] + 38, muted); ctx.globalAlpha = 1; });

      let note = null;
      for (let i = packets.length - 1; i >= 0; i--) {
        const pk = packets[i], u = (now - pk.t0) / 900, e = ease(u), n = pk.n;
        const x = lerp(hubX, n.top[0], e), y = lerp(hubY, n.top[1], e);
        ctx.fillStyle = css(how, "--surface", "#e7e5df"); ctx.beginPath(); ctx.arc(x, y, 6.5, 0, 6.283); ctx.fill();
        ctx.fillStyle = green; ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.283); ctx.fill();
        if (u >= 1) { packets.splice(i, 1); n.pulse = 1; n.noteUntil = now + 1500; }
      }
      NODES.forEach((n) => { if (n.noteUntil > now) note = n; });
      const lit = hover || note;
      if (lit && p > 0.55) { brackets(ctx, lit.bb, green); tipc.show(lit.name, lit.chip, lit.hot, (lit.bb[0] + lit.bb[2]) / 2, lit.bb[1] - 6, W); } else tipc.hide();
      box.classList.toggle("is-pick", !!hover);
    }, 1);
  }

  /* ---------- 4. every update has an address: three sheets, pulled apart, close into one record ---------- */
  const addr = $("#address");
  if (addr) {
    const insp = $(".insp", addr), space = $(".insp__space", addr), [base, mid, top] = $$(".insp__layer", addr);
    const rows = $$(".insp__row", addr), crumbs = $$(".insp__crumbs span", addr), figs = $$(".insp__fig .insp__v", addr), tbls = $$(".insp__tbl .insp__v", addr);
    const steps = $$(".addr__step", addr), num = $(".addr__n span", addr), w = VH.watch(addr);
    let lastA = -1, lastS = -1;
    VH.add(() => {
      if (!w.on) return;
      const p = calm ? 0.36 : VH.prog(addr), a = eio(clamp((p - 0.03) / 0.3));
      if (Math.abs(a - lastA) > 0.0004) {
        const x = 1 - a, gap = space.offsetHeight * 0.36 * x;
        space.style.transform = x > 0.001 ? `translateY(${(x * 4).toFixed(2)}%) rotateX(${(56 * x).toFixed(2)}deg) rotateZ(${(-36 * x).toFixed(2)}deg) scale(${lerp(1, 0.7, x).toFixed(3)})` : "none";
        base.style.transform = x > 0.001 ? `translateZ(${(-gap).toFixed(1)}px)` : "none";
        top.style.transform = x > 0.001 ? `translateZ(${gap.toFixed(1)}px)` : "none";
        insp.style.setProperty("--x", x.toFixed(3)); insp.style.setProperty("--gap", `${gap.toFixed(1)}px`);
        insp.classList.toggle("is-flat", x < 0.001);
        lastA = a;
      }
      const s = p < 0.36 ? 0 : Math.min(4, Math.floor(((p - 0.36) / 0.6) * 5));
      if (s !== lastS) {
        rows.forEach((r, i) => r.classList.toggle("is-on", i === s));
        crumbs.forEach((c, i) => c.classList.toggle("is-on", i <= s));
        [figs, tbls, steps].forEach((set) => set.forEach((v, i) => v.classList.toggle("is-on", i === s)));
        num.textContent = s + 1; lastS = s;
      }
    });
  }

  /* ---------- 5. every site, one head office: the words come together, the sites join round one cube ---------- */
  const sites = $("#sites");
  if (sites) {
    const box = $(".ring", sites), pin = $(".stage__pin", sites), tipc = chip(box), ptr = pointer(box);
    const sw = $$(".sw", sites), lab = $(".sites__lab", sites), flow = $(".sflow", sites), lis = $$(".sflow li", sites);
    const SPOTS = [[0.06, 0.3], [0.64, 0.17], [0.24, 0.6], [0.7, 0.7], [0.38, 0.88]], SPOTS_N = [[0.06, 0.3], [0.5, 0.16], [0.12, 0.52], [0.56, 0.66], [0.2, 0.84]];
    let offs = [];
    const measure = () => {
      sw.forEach((el) => (el.style.transform = "none"));
      const pr = pin.getBoundingClientRect(), S = pr.width < 760 ? SPOTS_N : SPOTS;
      offs = sw.map((el, i) => { const r = el.getBoundingClientRect(); return [S[i][0] * pr.width - (r.left - pr.left), S[i][1] * pr.height - (r.top - pr.top)]; });
    };
    measure(); addEventListener("resize", measure); document.fonts && document.fonts.ready.then(measure);
    const SITES = [
      ["Site 1", "Glass delivery", "glazing, corridor", "L"], ["Site 2", "Ceiling photo", "ceiling, OT", "tower"], ["Site 3", "Voice note", "electrical, lab", "T"],
      ["Site 4", "Floor tiles", "flooring, recovery", "Z"], ["Site 5", "Door frames", "joinery, consult 1", "plus"], ["Site 6", "Wall board", "partition, reception", "stair"],
      ["Site 7", "Location pin", "site access", "flat"], ["Site 8", "Ceiling photo", "ceiling, consult 2", "L"], ["Site 9", "Wall board", "plaster, lab", "Z"],
    ];
    const R = [9.6, 10.6, 9.2, 10.2, 9.8, 10.8, 9.4, 10.4, 9.9];
    const nodes = SITES.map((s, i) => { const a = (i / 9) * 6.283 + 0.35, x = R[i] * Math.cos(a), y = R[i] * Math.sin(a); return { name: s[0], what: s[1], filed: s[2], x, y, hot: i === 2, vox: build(SHAPES[s[3]], x, y, 1.6), hov: 0, pulse: 0, bb: [0, 0, 0, 0] }; });
    const cells = []; for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) cells.push([x, y, z]);
    const hub = { vox: build(cells, 0, 0, 2.2), pulse: 0 };
    const packets = []; let nextAuto = 0, autoI = 0, note = null, lastG = -1, lastRail = -1;
    stageCanvas(sites, box, ({ p, t, now, W, H, ctx, K }) => {
      const g = calm ? 1 : eio(clamp((p - 0.03) / 0.3));
      if (Math.abs(g - lastG) > 0.0005) { sw.forEach((el, i) => { const o = offs[i] || [0, 0]; el.style.transform = g < 0.999 ? `translate(${(o[0] * (1 - g)).toFixed(1)}px, ${(o[1] * (1 - g)).toFixed(1)}px)` : "none"; }); lastG = g; }
      const P = calm ? 1 : clamp((p - 0.26) / 0.44), narrow = W < 760;
      lab.style.opacity = clamp((p - 0.6) / 0.1);
      const rp = calm ? 1 : clamp((p - 0.62) / 0.34);
      if (Math.abs(rp - lastRail) > 0.002) { flow.style.setProperty("--rp", rp.toFixed(3)); const n = Math.min(lis.length - 1, Math.floor(rp * lis.length)); lis.forEach((x, i) => { x.classList.toggle("is-on", rp > 0 && i <= n); x.classList.toggle("is-now", rp > 0 && rp < 1 && i === n); }); lastRail = rp; }
      flow.classList.add("is-live");

      K.s = Math.min((W * (narrow ? 0.44 : 0.33)) / (1.22 * 11.5), (H * (narrow ? 0.22 : 0.25)) / (0.71 * 11.5 + 2));
      K.ox = W / 2; K.oy = H * (narrow ? 0.6 : 0.6);
      let hover = null;
      if (ptr.on && P > 0.9) nodes.forEach((n) => { const b = n.bb; if (ptr.x > b[0] - 10 && ptr.x < b[2] + 10 && ptr.y > b[1] - 10 && ptr.y < b[3] + 10) hover = n; });
      if (ptr.click) { const c = ptr.click; ptr.click = null; const n = nodes.find((m) => { const b = m.bb; return c.x > b[0] - 12 && c.x < b[2] + 12 && c.y > b[1] - 12 && c.y < b[3] + 12; }); if (n && P > 0.9) packets.push({ n, t0: now }); }
      if (!calm && P > 0.95 && now > nextAuto) { packets.push({ n: nodes[(autoI * 4 + 1) % 9], t0: now }); autoI++; nextAuto = now + 2100; }

      const items = [];
      hub.pulse *= 0.95;
      hub.vox.forEach((o) => {
        const e = ease((P - 0.05 - o.d * 0.25) / 0.4), c = cubeAt(o, e), wob = hub.pulse * 0.25 * (0.5 + 0.5 * Math.sin(t * 9 - (o.fx + o.fy) * 1.6));
        items.push({ x: c.x - 1 + 1, y: c.y, z: c.z + wob, a: c.a, pal: palMix(PAPER, GREEN, hub.pulse * 0.5), al: clamp(e * 3) });
      });
      nodes.forEach((n, i) => {
        n.hov += ((n === hover ? 1 : 0) - n.hov) * 0.14; n.pulse *= 0.95; n.bb = [1e9, 1e9, -1e9, -1e9];
        n.vox.forEach((o) => {
          const e = ease((P - 0.2 - i * 0.03 - o.d * 0.15) / 0.35), c = cubeAt(o, e), lift = n.hov * 0.45 + n.pulse * 0.6, pp = K.proj(c.x, c.y, c.z + lift + 0.5);
          n.bb = [Math.min(n.bb[0], pp[0] - K.s * 0.8), Math.min(n.bb[1], pp[1] - K.s * 0.9), Math.max(n.bb[2], pp[0] + K.s * 0.8), Math.max(n.bb[3], pp[1] + K.s * 0.8)];
          items.push({ x: c.x, y: c.y, z: c.z + lift, a: c.a, pal: palMix(PAPER, GREEN, n.hot && o.last ? 1 : clamp(n.hov * 0.8 + n.pulse * 0.9)), al: clamp(e * 3) });
        });
      });
      /* lines from each site into the head office */
      const c0 = K.proj(0, 0, 1.5);
      ctx.lineCap = "round";
      nodes.forEach((n, i) => {
        const lp = ease((P - 0.66 - i * 0.02) / 0.22); if (lp <= 0) return;
        const a = K.proj(n.x, n.y, 0.6), hot = n.hov > 0.4;
        ctx.strokeStyle = green; ctx.globalAlpha = (hot ? 0.95 : 0.5) * lp; ctx.lineWidth = hot ? 1.4 : 1;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(lerp(a[0], c0[0], lp), lerp(a[1], c0[1], lp)); ctx.stroke();
        ctx.globalAlpha = 1;
      });
      drawItems(ctx, K, items, false);
      for (let i = packets.length - 1; i >= 0; i--) {
        const pk = packets[i], u = (now - pk.t0) / 950, e = ease(u), a = K.proj(pk.n.x, pk.n.y, 0.6);
        const x = lerp(a[0], c0[0], e), y = lerp(a[1], c0[1], e) - Math.sin(Math.PI * clamp(u)) * 14;
        ctx.fillStyle = css(sites, "--surface", "#e7e5df"); ctx.beginPath(); ctx.arc(x, y, 6.5, 0, 6.283); ctx.fill();
        ctx.fillStyle = green; ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.283); ctx.fill();
        if (u >= 1) { packets.splice(i, 1); hub.pulse = 1; note = { k: pk.n.name + "f", parts: ["Filed", pk.n.name, pk.n.filed], until: now + 1900 }; }
      }
      const top = K.proj(0, 0, 3.2);
      if (hover) { brackets(ctx, hover.bb, green); tipc.show(hover.name, [hover.name, hover.hot ? "Needs you" : hover.what], hover.hot, (hover.bb[0] + hover.bb[2]) / 2, hover.bb[1] - 6, W); }
      else if (note && now < note.until) tipc.show(note.k, note.parts, false, top[0], top[1] - 10, W);
      else tipc.hide();
      box.classList.toggle("is-pick", !!hover);
    }, 1);
  }

  /* ---------- 6. one person confirms: the dot drops to the coordinator and branches three ways ---------- */
  const net = $("#confirm");
  if (net) {
    const box = $(".net", net), tipc = chip(box), ptr = pointer(box);
    const NODES = [
      { name: "Doctor", sub: "Tonight, 9 pm", shape: "stair", chip: ["Doctor", "In tonight's report"], slow: 1 },
      { name: "Procurement", sub: "Right away", shape: "L", chip: ["Procurement", "On WhatsApp, now"] },
      { name: "Head", sub: "Right away", shape: "tower", chip: ["Head", "On WhatsApp, now"] },
    ].map((n) => ({ ...n, vox: build(SHAPES[n.shape], 0, 0, 0.7), hov: 0, pulse: 0, bb: [0, 0, 0, 0] }));
    const coord = { vox: build(SHAPES.flat, 0, 0, 0.7), pulse: 0, bb: [0, 0, 0, 0] };
    let cycle = 0;
    stageCanvas(net, box, ({ p, t, now, W, H, ctx, K, dot }) => {
      const narrow = W < 760, hx = calm ? W / 2 : dot.x, hy = calm ? H * (narrow ? 0.2 : 0.3) : dot.y;
      K.s = clamp(W / (narrow ? 26 : 70), 10, 18);
      const cy = H * (narrow ? 0.34 : 0.46), ny = H * (narrow ? 0.6 : 0.76), spread = W * (narrow ? 0.3 : 0.2);
      const at = [[W / 2 - spread, ny], [W / 2, ny + (narrow ? 0 : H * 0.04)], [W / 2 + spread, ny]];
      const lp1 = calm ? 1 : ease((p - 0.28) / 0.12), lp2 = calm ? 1 : ease((p - 0.42) / 0.18);
      let hover = null;
      if (ptr.on) NODES.forEach((n) => { const b = n.bb; if (ptr.x > b[0] - 10 && ptr.x < b[2] + 10 && ptr.y > b[1] - 10 && ptr.y < b[3] + 10) hover = n; });

      /* the line from the dot to the coordinator, then down and across to each person */
      ctx.strokeStyle = green; ctx.lineWidth = 1.25; ctx.lineCap = "round";
      if (lp1 > 0) { ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(lerp(hx, W / 2, lp1), lerp(hy, cy, lp1)); ctx.stroke(); }
      const mid = lerp(cy, ny, 0.45);
      const path = (i) => [[W / 2, cy + K.s * 0.6], [W / 2, mid], [at[i][0], mid], [at[i][0], at[i][1] - K.s * 1.6]];
      const along = (pts, u) => {
        const segs = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), tot = segs.reduce((a, b) => a + b, 0);
        let d = u * tot;
        for (let i = 0; i < segs.length; i++) { if (d <= segs[i] || i === segs.length - 1) { const f = segs[i] ? clamp(d / segs[i]) : 0; return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f), i]; } d -= segs[i]; }
        return pts[pts.length - 1];
      };
      if (lp2 > 0) NODES.forEach((n, i) => {
        const pts = path(i), e = along(pts, lp2);
        ctx.globalAlpha = n.hov > 0.4 ? 1 : 0.75; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k <= e[2]; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.lineTo(e[0], e[1]); ctx.stroke(); ctx.globalAlpha = 1;
      });

      const items = [];
      const place = (own, x, y, pal) => {
        K.ox = x; K.oy = y; own.bb = [1e9, 1e9, -1e9, -1e9];
        const e0 = own === coord ? ease((p - 0.3) / 0.14) : ease((p - 0.5 - NODES.indexOf(own) * 0.04) / 0.16);
        own.vox.forEach((o) => {
          const e = calm ? 1 : ease((e0 - o.d * 0.3) / 0.7), c = cubeAt(o, e), lift = (own.hov || 0) * 0.4 + own.pulse * 0.5, pp = K.proj(c.x, c.y, c.z + lift + 0.5);
          own.bb = [Math.min(own.bb[0], pp[0] - K.s * 0.8), Math.min(own.bb[1], pp[1] - K.s * 0.9), Math.max(own.bb[2], pp[0] + K.s * 0.8), Math.max(own.bb[3], pp[1] + K.s * 0.8)];
          items.push({ x: c.x, y: c.y, z: c.z + lift, a: c.a, pal: pal(o), al: clamp(e * 3) });
        });
        drawItems(ctx, K, items.splice(0), false);
      };
      coord.pulse *= 0.94;
      place(coord, W / 2, cy, () => palMix(PAPER, GREEN, coord.pulse));
      NODES.forEach((n, i) => { n.hov += ((n === hover ? 1 : 0) - n.hov) * 0.14; n.pulse *= 0.95; place(n, at[i][0], at[i][1], () => palMix(PAPER, GREEN, clamp(n.hov * 0.8 + n.pulse))); });

      const la = calm ? 1 : clamp((p - 0.62) / 0.1);
      if (la > 0) {
        ctx.globalAlpha = la;
        label(ctx, "Coordinator", coord.bb[2] + 18, cy + 4, css(net, "--ink", "#242321"), "left");
        NODES.forEach((n) => { label(ctx, n.name, (n.bb[0] + n.bb[2]) / 2, n.bb[3] + 22, css(net, "--ink", "#242321")); label(ctx, n.sub, (n.bb[0] + n.bb[2]) / 2, n.bb[3] + 38, muted); });
        ctx.globalAlpha = 1;
      }

      /* on a loop: an update drops to the coordinator, is approved, and goes three ways */
      let approved = false;
      if (!calm && p > 0.66) {
        const T = 3.6, u = (t % T) / T;
        if (Math.floor(t / T) !== cycle) cycle = Math.floor(t / T);
        const ball = (x, y) => { ctx.fillStyle = css(net, "--surface", "#e7e5df"); ctx.beginPath(); ctx.arc(x, y, 6.5, 0, 6.283); ctx.fill(); ctx.fillStyle = green; ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.283); ctx.fill(); };
        if (u < 0.2) { const e = ease(u / 0.2); ball(lerp(hx, W / 2, e), lerp(hy, cy - K.s, e)); }
        else if (u < 0.38) { approved = true; if (u < 0.22) coord.pulse = 1; }
        else NODES.forEach((n, i) => {
          const f = (u - 0.38) / (n.slow ? 0.6 : 0.34);
          if (f < 1) { const q = along(path(i), ease(f)); ball(q[0], q[1]); }
          else if (f < 1.06) n.pulse = 1;
        });
      }
      const lit = hover;
      if (lit) { brackets(ctx, lit.bb, green); tipc.show(lit.name, lit.chip, false, (lit.bb[0] + lit.bb[2]) / 2, lit.bb[1] - 6, W); }
      else if (approved) tipc.show("ok", ["Approved", "by the coordinator"], true, W / 2, coord.bb[1] - 6, W);
      else tipc.hide();
      box.classList.toggle("is-pick", !!hover);
    }, 1);
  }

  /* ---------- 8. the head office: nine records on the dark, one turns green and rises ---------- */
  const office = $("#office");
  if (office) {
    const box = $(".office", office), steps = $$(".office__step", office), w = { s: -1 };
    const recs = Array.from({ length: 9 }, (_, i) => ({ i, gx: (i % 3) - 1, gy: Math.floor(i / 3) - 1, vox: build(SHAPES.flat, ((i % 3) - 1) * 3.2, (Math.floor(i / 3) - 1) * 3.2, 1.4) }));
    stageCanvas(office, box, ({ p, W, H, ctx, K }) => {
      const s = calm ? 2 : p < 0.3 ? 0 : p < 0.58 ? 1 : 2;
      if (s !== w.s) { steps.forEach((x, i) => x.classList.toggle("is-on", i === s)); w.s = s; }
      const narrow = W < 760;
      K.s = Math.min((W * (narrow ? 0.36 : 0.2)) / (1.22 * 5), (H * 0.2) / (0.71 * 5 + 1.5));
      K.ox = W / 2; K.oy = H * (narrow ? 0.5 : 0.52);
      const items = [], quiet = calm ? 1 : clamp((p - 0.32) / 0.2), rise = calm ? 1 : ease((p - 0.6) / 0.16);
      recs.forEach((r) => {
        const hot = r.i === 4;
        r.vox.forEach((o) => {
          const e = calm ? 1 : ease((p - 0.04 - r.i * 0.015 - o.d * 0.1) / 0.24), c = cubeAt(o, e);
          const z = c.z + (hot ? rise * 1.3 : -quiet * 0.15);
          items.push({ x: c.x, y: c.y, z, a: c.a, pal: hot ? palMix(PAPER, GREEN, rise) : PAPER, al: clamp(e * 3) * (hot ? 1 : 1 - quiet * 0.45) });
        });
      });
      drawItems(ctx, K, items, true);
    }, 1);
  }

  VH.start();
})();
