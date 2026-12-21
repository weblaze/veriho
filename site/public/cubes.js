/* The cubes tell the whole page. Many sites send into one head office (hub), the head office routes to the right
   people (fan), and the nine records come back as the mark (mark). One small canvas engine, three scenes: plain
   canvas, isometric projection, no dependency. Scroll assembles a scene (a thread drops in, the blocks fly together,
   the lines draw); the pointer lifts and names what is under it; a click sends a packet along its line.
   Reduced motion draws each scene once, assembled. */
(() => {
  const roots = [...document.querySelectorAll("[data-cubes]")];
  if (!roots.length || !HTMLCanvasElement.prototype.getContext) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (u) => 1 - Math.pow(1 - clamp(u), 3);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rgb = (c) => `rgb(${c.map(Math.round).join(",")})`;
  const PAPER = { top: [248, 246, 241], lit: [222, 217, 205], dark: [196, 189, 176] };
  const GREEN = { top: [38, 184, 150], lit: [20, 140, 114], dark: [11, 104, 86] };
  const palMix = (a, b, t) => (t <= 0.001 ? a : { top: mixc(a.top, b.top, t), lit: mixc(a.lit, b.lit, t), dark: mixc(a.dark, b.dark, t) });
  const NORMALS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  /* small block shapes: a record is a handful of cubes, each site a different handful */
  const SHAPES = {
    L: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 1, 0]],
    T: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [1, 1, 0], [1, 1, 1]],
    Z: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [2, 1, 0]],
    tower: [[0, 0, 0], [0, 0, 1], [0, 0, 2], [0, 0, 3], [1, 0, 0]],
    plus: [[1, 0, 0], [0, 1, 0], [1, 1, 0], [2, 1, 0], [1, 2, 0]],
    stair: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [2, 0, 1], [2, 0, 2]],
    block: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]],
    flat: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0]],
  };

  const polar = (i, n, r, turn) => { const a = (i / n) * Math.PI * 2 + turn; return [r * Math.cos(a), r * Math.sin(a)]; };
  const fromUV = (u, v) => [(u + v) / 2, (v - u) / 2]; /* screen-aligned: u runs left to right, v down the page */

  const SITES = [
    ["Site 1", "glass delivery", "glazing, corridor", "L"], ["Site 2", "ceiling photo", "ceiling, OT", "tower"],
    ["Site 3", "voice note", "electrical, lab", "T"], ["Site 4", "floor tiles", "flooring, recovery", "Z"],
    ["Site 5", "door frames", "joinery, consult 1", "plus"], ["Site 6", "wall board", "partition, reception", "stair"],
    ["Site 7", "location pin", "site access", "flat"], ["Site 8", "ceiling photo", "ceiling, consult 2", "L"],
    ["Site 9", "wall board", "plaster, lab", "Z"],
  ];
  const RADII = [9.6, 10.6, 9.2, 10.2, 9.8, 10.8, 9.4, 10.4, 9.9];
  const SCENES = {
    hub: {
      hub: "cube", seed: 5, padTop: 0.13, padBottom: 14,
      nodes: SITES.map(([name, what, filed, shape], i) => {
        const [x, y] = polar(i, 9, RADII[i], 0.35), hot = i === 2;
        return { name, shape, x, y, hot: hot ? "top" : "", chip: hot ? `${name}, needs you` : `${name}, ${what}`, filed: `${name}, ${filed}` };
      }),
    },
    fan: {
      hub: "dot", seed: 9, padTop: 0.12, padBottom: 40,
      nodes: [
        { name: "Doctor", shape: "stair", uv: [-12, 7], chip: "Doctor: a daily report, about 9 pm" },
        { name: "Procurement", shape: "L", uv: [-4, 10], chip: "Procurement: told right away" },
        { name: "Head", shape: "tower", uv: [4, 10], chip: "Head: told right away" },
        { name: "Project record", shape: "block", uv: [12, 7], chip: "Project record: everything is filed" },
      ].map((n) => { const [x, y] = fromUV(n.uv[0], n.uv[1]); return { ...n, x, y }; }),
    },
    mark: {
      hub: "", seed: 3, padTop: 0.16, padBottom: 10,
      nodes: Array.from({ length: 9 }, (_, i) => {
        const hot = i === 2;
        return { name: `Site ${i + 1}`, shape: "flat", x: ((i % 3) - 1) * 3.5, y: (Math.floor(i / 3) - 1) * 3.5, hot: hot ? "all" : "", chip: hot ? `Site ${i + 1}, needs you` : `Site ${i + 1}, one record` };
      }),
    },
  };

  /* the projection and the one cube everything is made of */
  const kit = (ctx) => {
    const v = { ox: 0, oy: 0, s: 16, yaw: 0 };
    v.proj = (x, y, z) => { const c = Math.cos(v.yaw), n = Math.sin(v.yaw), rx = x * c - y * n, ry = x * n + y * c; return [v.ox + (rx - ry) * 0.866 * v.s, v.oy + (rx + ry) * 0.5 * v.s - z * v.s]; };
    const poly = (pts, fill) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };
    v.cube = (cx, cy, z, hw, h, pal, alpha) => {
      const ca = Math.cos(v.yaw), sa = Math.sin(v.yaw), c = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]].map(([x, y]) => [cx + x, cy + y]);
      ctx.globalAlpha = alpha;
      NORMALS.forEach((nv, i) => {
        const nx = nv[0] * ca - nv[1] * sa, ny = nv[0] * sa + nv[1] * ca;
        if (nx + ny <= 0) return;
        const p = c[i], q = c[(i + 1) % 4];
        poly([v.proj(p[0], p[1], z + h), v.proj(q[0], q[1], z + h), v.proj(q[0], q[1], z), v.proj(p[0], p[1], z)], rgb(mixc(pal.dark, pal.lit, 0.5 + 0.5 * (ny - nx) / 1.414)));
      });
      poly(c.map((p) => v.proj(p[0], p[1], z + h)), rgb(pal.top));
      ctx.globalAlpha = 1;
    };
    v.shadow = (cx, cy, z, hw, alpha) => {
      const d = z * 0.55 + 0.12, c = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]].map(([x, y]) => v.proj(cx + x + d, cy + y + d * 0.4, 0));
      ctx.fillStyle = `rgba(58,52,44,${Math.min(0.15, 0.05 + z * 0.02) * alpha})`;
      ctx.beginPath(); c.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill();
    };
    return v;
  };

  const run = (root, cfg) => {
    const cv = root.querySelector("canvas"), ctx = cv.getContext("2d"), K = kit(ctx), mode = root.dataset.cubes;
    const tip = Object.assign(document.createElement("div"), { className: "field__tip" });
    tip.setAttribute("aria-hidden", "true"); root.appendChild(tip);
    const cs = getComputedStyle(root);
    const green = cs.getPropertyValue("--thread").trim() || "#0e9174", muted = cs.getPropertyValue("--ink-muted").trim() || "#5b5951";
    const dark = !!root.closest(".on-dark"), sans = cs.getPropertyValue("--sans").trim() || "sans-serif";
    let seed = cfg.seed; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    /* every cube knows where it ends up and where it starts from */
    const vox = [];
    const make = (owner, shape, x, y, hot, hubTop) => {
      const cx = shape.reduce((a, c) => a + c[0], 0) / shape.length, cy = shape.reduce((a, c) => a + c[1], 0) / shape.length;
      shape.forEach((c, i) => {
        const o = { owner, fx: x + c[0] - cx, fy: y + c[1] - cy, fz: c[2], ang: rnd() * 6.28, dist: 7 + rnd() * 8, dz: 4 + rnd() * 9, d: rnd(), hot: hot === "all" || (hot === "top" && i === shape.length - 1) || !!hubTop && c[0] === 1 && c[1] === 1 && c[2] === 2 };
        owner.vox.push(o); vox.push(o);
      });
      owner.top = Math.max(...shape.map((c) => c[2])) + 1;
    };
    const nodes = cfg.nodes.map((n, ni) => { const node = { ...n, ni, vox: [], hov: 0, pulse: 0, bb: [0, 0, 0, 0] }; make(node, SHAPES[n.shape], n.x, n.y, n.hot, false); return node; });
    const hub = cfg.hub === "cube" ? { vox: [], pulse: 0, bb: [0, 0, 0, 0] } : null;
    if (hub) {
      const cells = []; for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) cells.push([x, y, z]);
      make(hub, cells, 0, 0, "", true);
    }
    const dotW = cfg.hub === "dot" ? [-1.5, -1.5, 5.5] : null; /* the dot the fan hangs from */
    const hot = nodes.find((n) => n.hot);

    let W = 0, H = 0, dpr = 1, P = calm ? 1 : 0, yaw = 0, yawTo = 0, raf = 0, live = true, hubPulse = 0, focus = null, note = null, sent = false;
    const ptr = { x: -999, y: -999, on: false }, packets = [];

    const size = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      const r = root.getBoundingClientRect(); W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      K.ox = 0; K.oy = 0; K.s = 1; K.yaw = 0;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      const add = (p) => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); };
      vox.forEach((o) => [[-.5, -.5, 0], [.5, -.5, 0], [-.5, .5, 0], [.5, .5, 0], [.5, .5, 1], [-.5, -.5, 1]].forEach((c) => add(K.proj(o.fx + c[0], o.fy + c[1], o.fz + c[2]))));
      if (dotW) add(K.proj(dotW[0], dotW[1], dotW[2]));
      const padX = W < 700 ? 14 : 36, padT = cfg.padTop * H, avail = H - padT - cfg.padBottom;
      K.s = Math.max(5, Math.min((W - 2 * padX) / (x1 - x0), avail / (y1 - y0)));
      K.ox = W / 2 - ((x0 + x1) / 2) * K.s; K.oy = padT + avail / 2 - ((y0 + y1) / 2) * K.s;
    };

    const showTip = (x, y, text, hotChip) => {
      tip.textContent = text; tip.classList.toggle("is-hot", !!hotChip); tip.classList.add("is-on");
      tip.style.translate = `${Math.round(clamp(x - tip.offsetWidth / 2, 8, W - tip.offsetWidth - 8))}px ${Math.round(Math.max(8, y - 36))}px`;
    };
    const nodeAt = (x, y) => {
      let best = null, bd = 1e9;
      nodes.forEach((n) => { const b = n.bb; if (x > b[0] - 10 && x < b[2] + 10 && y > b[1] - 10 && y < b[3] + 10) { const d = Math.hypot(x - (b[0] + b[2]) / 2, y - (b[1] + b[3]) / 2); if (d < bd) { bd = d; best = n; } } });
      return best;
    };

    const frame = (now) => {
      const t = now / 1000;
      if (!calm) { const r = root.getBoundingClientRect(); P += (clamp((innerHeight - (r.top + r.height / 2)) / (innerHeight * 0.5)) - P) * 0.14; }
      yaw += (yawTo - yaw) * 0.06; K.yaw = yaw;
      if (mode === "hub" && !calm && !sent && P > 0.97) { sent = true; setTimeout(() => packets.push({ n: nodes[1], t0: performance.now() }), 700); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 0.6; ctx.lineJoin = "round"; ctx.strokeStyle = dark ? "rgba(0,0,0,.4)" : "rgba(70,62,52,.2)";

      const hover = ptr.on && fine ? nodeAt(ptr.x, ptr.y) : null;
      nodes.forEach((n) => { n.hov += ((n === hover || n === focus ? 1 : 0) - n.hov) * 0.14; n.pulse *= 0.955; });
      hubPulse *= 0.955;

      /* cubes: assembled in this order, each from its own scatter point */
      const items = [];
      nodes.concat(hub || []).forEach((own) => {
        own.bb = [1e9, 1e9, -1e9, -1e9];
        const base = own === hub ? 0.1 : mode === "mark" ? 0.06 + own.ni * 0.035 : 0.24 + own.ni * 0.04, span = own === hub ? 0.2 : 0.16;
        own.vox.forEach((o) => {
          const e = ease((P - base - o.d * span) / 0.26), k = 1 - e;
          const lift = own === hub ? hubPulse * 0.28 * (0.5 + 0.5 * Math.sin(t * 9 - (o.fx + o.fy) * 1.6)) : own.hov * 0.45 + own.pulse * 0.6;
          const x = o.fx + Math.cos(o.ang) * o.dist * k, y = o.fy + Math.sin(o.ang) * o.dist * 0.7 * k, z = o.fz + o.dz * k + lift;
          const tint = o.hot ? 1 : own === hub ? hubPulse * 0.55 : clamp(own.hov * 0.85 + own.pulse * 0.9);
          const p = K.proj(x, y, z + 0.5);
          own.bb = [Math.min(own.bb[0], p[0] - K.s * 0.7), Math.min(own.bb[1], p[1] - K.s * 0.7), Math.max(own.bb[2], p[0] + K.s * 0.7), Math.max(own.bb[3], p[1] + K.s * 0.7)];
          items.push({ x, y, z, pal: palMix(PAPER, GREEN, tint), al: clamp(0.3 + e * 2.2) });
        });
      });
      items.sort((a, b) => a.x + a.y + a.z * 0.9 - (b.x + b.y + b.z * 0.9));

      /* the lines come first so the cubes stay in front of them */
      const hubTop = hub ? K.proj(0, 0, 3) : dotW ? K.proj(dotW[0], dotW[1], dotW[2]) : null;
      const drop = ease(P / 0.2), landed = P > 0.2, lineStart = hub ? K.proj(0, 0, 1.5) : hubTop;
      ctx.lineCap = "round";
      if (hubTop) nodes.forEach((n) => {
        const lp = ease((P - 0.62 - n.ni * 0.025) / 0.22); if (lp <= 0) return;
        const c = K.proj(n.x, n.y, n.top * 0.5), a = hub ? c : lineStart, b = hub ? lineStart : c, on = n.hov > 0.4;
        ctx.strokeStyle = green; ctx.globalAlpha = (on ? 0.95 : 0.5) * Math.min(1, lp * 1.4); ctx.lineWidth = on ? 1.4 : 1;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(lerp(a[0], b[0], lp), lerp(a[1], b[1], lp)); ctx.stroke();
        if (lp >= 1 && !calm) {
          for (let k = 0; k < (on ? 2 : 1); k++) {
            const u = (t * (on ? 0.5 : 0.2) + n.ni * 0.37 + k * 0.5) % 1;
            ctx.globalAlpha = 0.95; ctx.fillStyle = green; ctx.beginPath(); ctx.arc(lerp(a[0], b[0], u), lerp(a[1], b[1], u), 2, 0, 6.283); ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      });

      ctx.lineWidth = 0.6; ctx.strokeStyle = dark ? "rgba(0,0,0,.4)" : "rgba(70,62,52,.2)";
      if (!dark) items.forEach((it) => { if (it.z > 0.15) K.shadow(it.x, it.y, it.z, 0.46, it.al); });
      items.forEach((it) => K.cube(it.x, it.y, it.z, 0.46, 0.93, it.pal, it.al));

      /* the thread drops from the top of the page and lands: on the head office, the dot, or the one that needs you */
      const lt = hubTop || (hot ? K.proj(hot.x, hot.y, 1.1 + hot.hov * 0.45) : null);
      if (lt) {
        ctx.strokeStyle = green; ctx.fillStyle = green; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(lt[0], 0); ctx.lineTo(lt[0], lt[1] * drop); ctx.stroke();
        if (dotW || mode === "mark") { ctx.beginPath(); ctx.arc(lt[0], lt[1] * drop, 3.4, 0, 6.283); ctx.fill(); }
        if (dotW && landed) { ctx.globalAlpha = 0.28; ctx.beginPath(); ctx.arc(lt[0], lt[1], 9 + hubPulse * 5, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1; }
      }

      /* hover brackets, names under the destinations, packets in flight */
      const lit = hover || focus;
      if (lit && P > 0.9) {
        const b = lit.bb, pad = 8, L = 9; ctx.strokeStyle = green; ctx.lineWidth = 1;
        [[b[0] - pad, b[1] - pad, 1, 1], [b[2] + pad, b[1] - pad, -1, 1], [b[0] - pad, b[3] + pad, 1, -1], [b[2] + pad, b[3] + pad, -1, -1]].forEach(([x, y, dx, dy]) => { ctx.beginPath(); ctx.moveTo(x + dx * L, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dy * L); ctx.stroke(); });
      }
      if (dotW && P > 0.8) {
        ctx.font = `600 11px ${sans}`; ctx.textAlign = "center"; ctx.fillStyle = muted; if ("letterSpacing" in ctx) ctx.letterSpacing = "1px";
        nodes.forEach((n) => ctx.fillText(n.name.toUpperCase(), (n.bb[0] + n.bb[2]) / 2, n.bb[3] + 24));
        if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
      }
      for (let i = packets.length - 1; i >= 0; i--) {
        const pk = packets[i], u = (now - pk.t0) / 1000 / 0.95, n = pk.n;
        const c = K.proj(n.x, n.y, n.top * 0.5), a = hub ? c : lineStart, b = hub ? lineStart : c, e = ease(u);
        const x = lerp(a[0], b[0], e), y = lerp(a[1], b[1], e) - Math.sin(Math.PI * clamp(u)) * 16;
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.283); ctx.fill();
        ctx.fillStyle = green; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, 6.283); ctx.fill();
        if (u >= 1) {
          packets.splice(i, 1);
          if (hub) { hubPulse = 1; note = { text: `Filed: ${n.filed}`, x: lineStart[0], y: hubTop[1] - 6, until: now + 2600 }; }
          else { n.pulse = 1; hubPulse = 1; note = { text: n.chip, x: (n.bb[0] + n.bb[2]) / 2, y: n.bb[1], until: now + 2600 }; }
        }
      }

      /* one chip at a time: the filing note while it lasts, otherwise the name of what is under the pointer */
      if (note && now < note.until) showTip(note.x, note.y, note.text, false);
      else if (lit && P > 0.9) showTip((lit.bb[0] + lit.bb[2]) / 2, lit.bb[1] - 8, lit.chip, !!lit.hot);
      else tip.classList.remove("is-on");
      root.classList.toggle("is-pick", !!(hover && P > 0.9));
      if (!calm && live) raf = requestAnimationFrame(frame);
    };

    const start = () => { cancelAnimationFrame(raf); if (calm) frame(0); else if (live && !document.hidden) raf = requestAnimationFrame(frame); };
    size(); start();
    addEventListener("resize", () => { size(); start(); });
    document.fonts && document.fonts.ready.then(() => { size(); start(); });
    if (calm) return;
    new IntersectionObserver((e) => { live = e[0].isIntersecting; start(); }, { rootMargin: "160px" }).observe(root);
    document.addEventListener("visibilitychange", start);
    const rel = (e) => { const r = root.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; };
    if (fine) {
      root.addEventListener("pointermove", (e) => { rel(e); ptr.on = true; yawTo = ((e.clientX / innerWidth) - 0.5) * 0.16; });
      root.addEventListener("pointerleave", () => { ptr.on = false; yawTo = 0; });
    }
    /* a click or tap names the block and, where there is a line, sends a packet along it */
    root.addEventListener("pointerdown", (e) => {
      rel(e); ptr.on = true;
      const n = nodeAt(ptr.x, ptr.y); focus = n && P > 0.9 ? n : null;
      if (n && P > 0.9 && (hub || dotW)) packets.push({ n, t0: performance.now() });
      if (!fine && focus) setTimeout(() => { if (focus === n) focus = null; }, 2600);
    });
  };

  roots.forEach((r) => { if (SCENES[r.dataset.cubes]) run(r, SCENES[r.dataset.cubes]); });
})();
