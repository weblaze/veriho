/* The thread: one green line and one dot that run through the whole page. The dot starts as the full stop of the
   headline, drops on its line, swings, becomes the head office every update fans out from, lands as the full stop
   of another sentence, carries the approval down to three people, opens the dark part of the page and closes it.
   One animation loop drives the thread and every scene, so they move as one. Reduced motion: no thread, each
   scene draws its finished picture once. */
(() => {
  const { clamp, eio, lerp } = window.Iso;
  const $ = (s) => document.querySelector(s);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fns = [];
  const VH = (window.VH = { calm, t: 0, add: (f) => fns.push(f), dot: { x: -99, y: -99, r: 0, o: 0 } });

  /* a pinned stage: a tall track whose only child sticks to the screen; progress runs 0 to 1 while it is pinned */
  VH.prog = (el) => { const r = el.getBoundingClientRect(), span = r.height - innerHeight; return span > 1 ? clamp(-r.top / span) : clamp((innerHeight - r.top) / (innerHeight + r.height)); };
  VH.at = (el, p) => el.getBoundingClientRect().top + scrollY + p * Math.max(0, el.offsetHeight - innerHeight);
  VH.watch = (el) => { const o = { on: calm }; if (!calm) new IntersectionObserver((e) => { o.on = e[0].isIntersecting; }, { rootMargin: "120px 0px" }).observe(el); return o; };

  let raf = 0, t0 = performance.now(), thread = null;
  const loop = (now) => {
    VH.t = (now - t0) / 1000;
    if (thread) thread(VH.t);
    for (let i = 0; i < fns.length; i++) fns[i](VH.t, now);
    raf = requestAnimationFrame(loop);
  };
  const go = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(loop); };
  VH.start = () => {
    /* calm: draw each scene once, finished; again after a resize or the fonts load, since both clear the canvases */
    if (calm) { const all = () => fns.forEach((f) => f(99, 0)); all(); addEventListener("resize", all); document.fonts && document.fonts.ready.then(all); return; }
    document.addEventListener("visibilitychange", go); go();
  };
  if (calm) return;

  /* ---------- the line and the dot ---------- */
  const stop = $(".hero .stop"), what = $("#what"), how = $("#how"), fanHub = $("#how .fan__hub");
  const sites = $("#sites"), sitesStop = $("#sites .stop"), net = $("#confirm"), netHub = $("#confirm .net__hub");
  const head = $("#head"), office = $("#office"), officeFoot = $("#office .office__foot"), fin = $("#contact"), finDot = $("#contact .fin__dot");
  if (!stop || !what || !how) return;
  document.documentElement.classList.add("has-thread");

  const cv = Object.assign(document.createElement("canvas"), { className: "thread-cv" });
  cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  let W = 0, H = 0, dpr = 1;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = document.documentElement.clientWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); };
  size(); addEventListener("resize", size);
  const root = getComputedStyle(document.documentElement).getPropertyValue("--thread").trim() || "#0e9174";
  const zones = [...document.querySelectorAll("[data-thread]")].map((el) => ({ el, c: getComputedStyle(el).getPropertyValue("--thread").trim() }));

  /* states: pivot (x, y), length L, angle a, dot radius r, halo h, idle sway sw, opacity o */
  const keys = () => {
    const vh = H, cx = W / 2, at = VH.at;
    const box = (el) => el.getBoundingClientRect();
    const hang = (y, o) => ({ x: cx, y: -40, L: y + 40, a: 0, r: 5.5, h: 1, sw: 0.02, o: 1, ...o });
    const on = (el) => { const r = box(el); return { x: r.left + r.width / 2, y: r.top + r.height / 2, L: 0, a: 0, r: Math.max(4.5, r.width * 0.15), h: 0, sw: 0, o: 1 }; };
    const to = (el, o) => { const r = box(el); return hang(r.top + r.height / 2, { x: r.left + r.width / 2, ...o }); };
    const top = (el) => box(el).top + scrollY;
    /* on a phone the statement fills the width, so the dot hangs short, above it, and swings less */
    const nar = W < 900, hy = nar ? 104 : vh * 0.42, sa = nar ? 0.35 : 1;
    const k = [
      { at: 0, s: on(stop) },
      { at: at(what, 0.1), s: hang(hy) },
      { at: at(what, 0.5), s: hang(hy) },
      { at: at(what, 0.66), s: hang(hy, { a: 0.2 * sa, sw: 0.03 * sa }) },
      { at: at(what, 0.82), s: hang(hy, { a: -0.12 * sa, sw: 0.03 * sa }) },
      { at: at(what, 1), s: hang(hy, { a: 0.04 * sa }) },
      { at: at(how, 0.12), s: to(fanHub, { r: 7.5, sw: 0 }) },
      { at: at(how, 1) + vh, s: to(fanHub, { r: 7.5, sw: 0 }) },
    ];
    if (sites && sitesStop) k.push(
      { at: at(sites, 0), cut: true, s: hang(-60) },
      { at: at(sites, 0.34), s: to(sitesStop, { r: 6.5, h: 1, sw: 0 }) },
      { at: at(sites, 1) + vh, s: to(sitesStop, { r: 6.5, sw: 0 }) });
    if (net && netHub) k.push(
      { at: at(net, 0), cut: true, s: hang(-60) },
      { at: at(net, 0.26), s: to(netHub, { r: 7, sw: 0 }) },
      { at: at(net, 1) + vh, s: to(netHub, { r: 7, sw: 0 }) });
    if (head && office && officeFoot) k.push(
      { at: top(head) - vh, cut: true, s: hang(-60) },
      { at: top(head) - vh * 0.5, s: hang(Math.min(vh * 0.5, box(head).top), { sw: 0 }) },
      { at: at(office, 0.1), s: hang(vh * 0.2, { sw: 0 }) },
      { at: at(office, 0.7), s: to(officeFoot, { sw: 0 }) },
      { at: at(office, 1) + vh, s: to(officeFoot, { sw: 0 }) });
    if (fin && finDot) k.push(
      { at: top(fin) - vh, cut: true, s: hang(-60) },
      { at: top(fin) - vh * 0.2, s: to(finDot, { r: 6.5, sw: 0 }) },
      { at: top(fin) + vh * 4, s: to(finDot, { r: 6.5, sw: 0 }) });
    return k;
  };
  const mixS = (a, b, t) => { const o = {}; for (const n in a) o[n] = lerp(a[n], b[n], t); return o; };

  const colorAt = (y) => { for (const z of zones) { const r = z.el.getBoundingClientRect(); if (y >= r.top && y <= r.bottom) return z.c; } return root; };

  thread = (t) => {
    const k = keys(), y = scrollY;
    let s = k[0].s;
    if (y >= k[k.length - 1].at) s = k[k.length - 1].s;
    else for (let i = 0; i < k.length - 1; i++) {
      if (y >= k[i].at && y < k[i + 1].at) {
        const u = (y - k[i].at) / Math.max(1, k[i + 1].at - k[i].at);
        s = k[i + 1].cut ? k[i].s : mixS(k[i].s, k[i + 1].s, eio(u));
        break;
      }
    }
    /* it arrives with the headline, then hangs and sways a little even when nothing scrolls */
    const intro = clamp((t - 0.75) / 0.45), a = s.a + s.sw * Math.sin(t * 1.25), L = Math.max(0, s.L);
    const dx = s.x + Math.sin(a) * L, dy = s.y + Math.cos(a) * L, o = s.o * intro;
    VH.dot = { x: dx, y: dy, r: s.r, o, px: s.x, py: s.y };

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (o <= 0.01 || dy < -20 || dy > H + 40) return;
    const c = colorAt(dy);
    ctx.globalAlpha = o; ctx.lineCap = "round";
    if (L > 1) {
      /* the line takes the colour of whatever it crosses: green on the paper, bright green on the dark */
      const draw = (col, clip) => {
        ctx.save(); if (clip) { ctx.beginPath(); ctx.rect(0, clip.top, W, clip.bottom - clip.top); ctx.clip(); }
        ctx.strokeStyle = col; ctx.lineWidth = 1.25; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(dx, dy); ctx.stroke(); ctx.restore();
      };
      draw(root);
      zones.forEach((z) => { const r = z.el.getBoundingClientRect(); if (r.bottom > Math.min(s.y, dy) && r.top < Math.max(s.y, dy)) draw(z.c, r); });
    }
    ctx.fillStyle = c; ctx.strokeStyle = c;
    if (s.h > 0.02) { ctx.globalAlpha = o * 0.32 * s.h; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(dx, dy, s.r + 7 + Math.sin(t * 2.1) * 1.5, 0, 6.283); ctx.stroke(); }
    ctx.globalAlpha = o; ctx.beginPath(); ctx.arc(dx, dy, s.r, 0, 6.283); ctx.fill();
    ctx.globalAlpha = 1;
  };
})();
