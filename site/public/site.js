/* VeriHO landing page. Plain script: GSAP + ScrollTrigger for motion, small demos in vanilla JS.
   Without GSAP, or with reduced motion, every demo still works and the page shows its finished state. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const hasG = !!(window.gsap && window.ScrollTrigger);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const move = hasG && !calm;
  if (hasG) gsap.registerPlugin(ScrollTrigger);
  const EASE = "expo.out";

  /* ---------- sample content (all of it is fictional) ---------- */
  const PH = {
    ceiling: ["ph-ceiling", "Sample photo: a ceiling grid with some tiles still missing"],
    glass: ["ph-glass", "Sample photo: glass panels leaning on a timber beam, two of them cracked"],
    tiles: ["ph-tiles", "Sample photo: floor tiling partly laid"],
  };
  const photo = (k, stamp) =>
    `<figure class="photo"><svg viewBox="0 0 400 300" role="img" aria-label="${PH[k][1]}"><use href="#${PH[k][0]}"/></svg><figcaption class="stamp">${stamp}</figcaption></figure>`;
  const WAVE = "<i></i>".repeat(18);
  const ICON = (id) => `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${id}"/></svg>`;
  const tagHTML = ([kind, text]) =>
    `<li class="tag tag--${kind}">${kind === "attn" ? ICON("i-warn") : ""}${text}</li>`;
  const ROUTE = { doctor: "Doctor", procurement: "Procurement", head: "Head" };

  const SAMPLES = {
    ceiling: {
      photo: "ceiling", who: "Om", time: "5:37 PM", stamp: "5:37 PM · Site 2 · Floor 1 · OT",
      caption: "ceiling grid done OT", note: "Ceiling grid finished in the OT.",
      tags: [["trade", "Ceiling"], ["critical", "Critical zone"]],
      routes: ["doctor"],
    },
    glass: {
      photo: "glass", who: "Om", time: "11:12 AM", stamp: "11:12 AM · Site 2 · Floor 1",
      caption: "glass aaya, 2 toot gaye", note: "Glass partition panels received, 2 broken.",
      tags: [["trade", "Glass"], ["critical", "Critical zone"], ["attn", "Issue"]],
      routes: ["procurement", "head"],
    },
    voice: {
      voice: true, who: "Om", time: "3:20 PM", dur: "0:07",
      heard: "रिसेप्शन में टाइल का काम शुरू हो गया।", note: "Tiling has started in reception.",
      tags: [["trade", "Flooring"], ["general", "General zone"]],
      routes: ["doctor"],
    },
  };

  const outcome = (routes) => {
    const now = routes.filter((r) => r !== "doctor").map((r) => ROUTE[r].toLowerCase());
    const parts = [];
    if (now.length) parts.push(`${now.join(" and ").replace(/^./, (c) => c.toUpperCase())} ${now.length > 1 ? "are" : "is"} messaged on WhatsApp now.`);
    if (routes.includes("doctor")) parts.push("The doctor sees it in tonight's report at 9 PM.");
    return parts.length ? parts.join(" ") : "Filed to the project. Nobody is messaged.";
  };

  /* ---------- hero: a message becomes a record ---------- */
  const hero = (() => {
    const bubbleMedia = $("#h-bubble-media"), caption = $("#h-caption"), time = $("#h-time");
    const recMedia = $("#h-rec-media"), note = $("#h-note"), tags = $("#h-tags");
    const rec = $("#h-rec"), result = $("#h-result"), approve = $("#h-approve"), dot = $(".wire__dot");
    const chips = $$(".chip"), routeBtns = $$(".route", rec);
    let tl, current = "ceiling";
    const pick = $(".picker"), ind = $(".picker__ind");
    const place = (still) => {
      const c = $(".chip[aria-pressed=\"true\"]", pick);
      if (!c) return;
      if (still) ind.style.transition = "none";
      ind.style.translate = `${c.offsetLeft}px 0`; ind.style.width = `${c.offsetWidth}px`;
      if (still) { ind.offsetWidth; ind.style.transition = ""; }
    };
    pick.classList.add("has-ind");
    addEventListener("resize", () => place(true));

    const fill = (k) => {
      const s = SAMPLES[k];
      time.textContent = s.time;
      if (s.voice) {
        bubbleMedia.innerHTML = `<div class="vn"><button class="play" type="button" tabindex="-1" aria-label="Voice note, ${s.dur} (sample)">${ICON("i-play")}</button><span class="wave" aria-hidden="true">${WAVE}</span><span class="data">${s.dur}</span></div>`;
        caption.hidden = true;
        recMedia.innerHTML = `<div class="well"><div class="well__l"><span class="data">Voice note, ${s.dur}. Heard in Hindi:</span></div><p class="well__t" lang="hi">${s.heard}</p></div>`;
      } else {
        bubbleMedia.innerHTML = photo(s.photo, s.stamp);
        caption.hidden = false; caption.textContent = s.caption;
        recMedia.innerHTML = photo(s.photo, s.stamp);
      }
      note.textContent = s.note;
      tags.innerHTML = s.tags.map(tagHTML).join("");
      routeBtns.forEach((b) => b.setAttribute("aria-pressed", String(s.routes.includes(b.dataset.route))));
      result.textContent = ""; approve.disabled = false; approve.textContent = "Approve"; rec.classList.remove("is-approved");
    };

    const play = (k) => {
      current = k;
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.sample === k)));
      fill(k); place();
      if (!move) return;
      tl && tl.kill();
      const wire = dot.parentElement, flat = !matchMedia("(max-width: 640px)").matches;
      const parts = Array.from(rec.children);
      tl = gsap.timeline()
        .fromTo("#h-bubble", { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: EASE }, 0)
        .fromTo(dot, { x: 0, y: 0, opacity: 1 }, { x: flat ? wire.clientWidth - 8 : 0, y: flat ? 0 : wire.clientHeight - 8, duration: 0.55, ease: "power2.inOut" }, 0.2)
        .fromTo(parts, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: EASE, stagger: 0.07 }, 0.55)
        .to(dot, { opacity: 0, duration: 0.2 }, 0.75)
        .from("#h-tags .tag", { opacity: 0, y: 4, duration: 0.3, ease: EASE, stagger: 0.06 }, 0.95);
    };

    chips.forEach((c) => c.addEventListener("click", () => c.dataset.sample !== current || approve.disabled ? play(c.dataset.sample) : null));
    routeBtns.forEach((b) => b.addEventListener("click", () => {
      if (approve.disabled) return;
      b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
    }));
    approve.addEventListener("click", () => {
      const on = routeBtns.filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.route);
      result.innerHTML = `${ICON("i-check")}${outcome(on)}`;
      approve.disabled = true; approve.innerHTML = `${ICON("i-check")}Approved`; rec.classList.add("is-approved");
      if (move) gsap.fromTo(result, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.4, ease: EASE });
    });
    document.fonts && document.fonts.ready.then(() => place(true));
    place(true);
    return { play };
  })();

  /* ---------- inbox ---------- */
  (() => {
    const list = $("#in-cards"), count = $("#in-count"), empty = $("#in-empty"), log = $("#in-log");
    const ITEMS = [
      { photo: "ceiling", stamp: SAMPLES.ceiling.stamp, note: SAMPLES.ceiling.note, tags: SAMPLES.ceiling.tags, routes: ["doctor"] },
      { photo: "glass", stamp: SAMPLES.glass.stamp, note: SAMPLES.glass.note, tags: SAMPLES.glass.tags, routes: ["procurement", "head"] },
      { photo: "tiles", stamp: "3:20 PM · Site 2 · Ground floor", note: "Tiling has started in reception.", tags: SAMPLES.voice.tags, routes: ["doctor"] },
    ];
    let open = 0, held = 0;
    const label = () => { count.textContent = `${open} to review${held ? `, ${held} held` : ""}`; };

    const build = () => {
      list.innerHTML = ""; log.textContent = ""; empty.hidden = true; open = ITEMS.length; held = 0; label();
      ITEMS.forEach((it) => {
        const li = document.createElement("li");
        li.className = "card";
        li.innerHTML = `${photo(it.photo, it.stamp)}<div class="card__b"><p class="card__note">${it.note}</p><ul class="tags">${it.tags.map(tagHTML).join("")}</ul>
          <div class="routes" role="group" aria-label="Send to">${Object.keys(ROUTE).map((r) => `<button class="route" type="button" aria-pressed="${it.routes.includes(r)}" data-route="${r}">${ROUTE[r]}</button>`).join("")}</div>
          <div class="card__act"><button class="btn btn--primary btn--small" type="button" data-act="approve">Approve</button><button class="btn btn--quiet btn--small" type="button" data-act="hold">Hold</button></div></div>`;
        list.appendChild(li);
      });
      if (move) gsap.from(list.children, { opacity: 0, y: 14, duration: 0.5, ease: EASE, stagger: 0.07 });
    };

    const leave = (li) => {
      const done = () => { li.remove(); if (!list.children.length) { empty.hidden = false; if (move) gsap.from(empty, { opacity: 0, y: 8, duration: 0.5, ease: EASE }); } };
      if (!move) return done();
      gsap.to(li, { height: 0, opacity: 0, paddingTop: 0, paddingBottom: 0, borderWidth: 0, marginBottom: -12, duration: 0.45, ease: "power2.inOut", onComplete: done });
    };

    list.addEventListener("click", (e) => {
      const route = e.target.closest(".route");
      if (route) return route.setAttribute("aria-pressed", String(route.getAttribute("aria-pressed") !== "true"));
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const li = btn.closest(".card"), noteText = $(".card__note", li).textContent;
      if (li.dataset.leaving) return;
      li.dataset.leaving = "1";
      if (btn.dataset.act === "approve") {
        const on = $$(".route", li).filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.route);
        log.textContent = `Approved: ${noteText} ${outcome(on)}`;
        open--;
      } else {
        log.textContent = `Held: ${noteText} Nobody is messaged until you approve it.`;
        open--; held++;
      }
      label(); leave(li);
    });
    $("#in-reset").addEventListener("click", build);
    build();
  })();

  /* ---------- planner: count back to the order date ---------- */
  (() => {
    const need = $("#c-need"), lead = $("#c-lead"), range = $("#c-range");
    const out = $("#c-order"), status = $("#c-status"), bar = $("#c-bar"), line = $("#c-line");
    $("#c-l1").textContent = "Today"; $("#c-l2").textContent = "On site";
    const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
    const DAY = 864e5, today = new Date(); today.setHours(0, 0, 0, 0);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const add = (d, n) => new Date(d.getTime() + n * DAY);
    need.min = iso(add(today, 1)); need.value = iso(add(today, 60));
    lead.value = range.value = 21;
    let first = true;

    const update = () => {
      const n = need.value ? new Date(`${need.value}T00:00:00`) : add(today, 60);
      const days = Math.min(120, Math.max(1, parseInt(lead.value, 10) || 1));
      const order = add(n, -days), until = Math.round((order - today) / DAY), toSite = Math.round((n - today) / DAY);
      out.textContent = fmt.format(order);
      if (until < 0) {
        status.className = "tag tag--overdue"; status.innerHTML = `${ICON("i-warn")}Overdue ${-until} ${-until === 1 ? "day" : "days"}`;
        line.textContent = `The order-by date has passed. Ordered today, it would arrive on ${fmt.format(add(today, days))}.`;
      } else if (until <= 2) {
        status.className = "tag tag--attn"; status.innerHTML = `${ICON("i-warn")}Order soon`;
        line.textContent = `Counted back ${days} days from ${fmt.format(n)}. Procurement is messaged two days before this date.`;
      } else {
        status.className = "tag"; status.innerHTML = `${ICON("i-check")}On track`;
        line.textContent = `Counted back ${days} days from ${fmt.format(n)}. Procurement is messaged two days before this date.`;
      }
      bar.classList.toggle("is-late", until < 0);
      const scale = Math.min(1, days / Math.max(toSite, days, 1));
      if (move && !first) { gsap.to(bar, { scaleX: scale, duration: 0.4, ease: EASE }); gsap.fromTo(out, { opacity: 0.35, y: 6 }, { opacity: 1, y: 0, duration: 0.35, ease: EASE }); }
      else bar.style.transform = `scaleX(${scale})`;
      first = false;
    };
    need.addEventListener("input", update);
    lead.addEventListener("input", () => { range.value = lead.value; update(); });
    range.addEventListener("input", () => { lead.value = range.value; update(); });
    update();
    if (move) gsap.from(bar, { scaleX: 0, duration: 1.1, ease: EASE, scrollTrigger: { trigger: bar, start: "top 92%", once: true } });
  })();

  /* ---------- the head: exceptions first ---------- */
  (() => {
    const rows = $$("#ex-rows .row"), count = $("#ex-count"), clear = $("#ex-clear");
    const btn = $("#fold-btn"), list = $("#fold-list");
    const sites = [[1, 12, 40], [2, 20, 45], [4, 31, 50], [5, 8, 36], [7, 26, 42], [8, 15, 38], [9, 3, 30]];
    list.innerHTML = sites.map(([n, d, t]) => `<li><span>Site ${n}</span><span class="data">Day ${d} of ${t}</span><span class="mini" aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<i class="${i < Math.round((d / t) * 20) - 1 ? "d" : i === Math.round((d / t) * 20) - 1 ? "n" : ""}"></i>`).join("")}</span></li>`).join("");
    $(".fold__t").textContent = `${sites.length} sites on track`;
    let left = rows.length;
    const flash = getComputedStyle(document.documentElement).getPropertyValue("--scrub-soft").trim();

    rows.forEach((row) => $("button", row).addEventListener("click", (e) => {
      const b = e.currentTarget;
      row.classList.add("is-done");
      $(".tag", row).className = "tag"; $(".tag", row).innerHTML = `${ICON("i-check")}Done`;
      $(".row__sub", row).textContent = b.dataset.done;
      b.remove();
      left--; count.textContent = left ? `${left} need you` : "all clear";
      clear.hidden = left > 0;
      if (move) { gsap.fromTo(row, { backgroundColor: flash }, { backgroundColor: "rgba(0,0,0,0)", duration: 1.1, ease: "power1.out", clearProps: "backgroundColor" }); if (!left) gsap.from(clear, { opacity: 0, y: 8, duration: 0.5, ease: EASE }); }
    }));
    btn.addEventListener("click", () => {
      const openIt = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(openIt)); list.hidden = !openIt;
      if (openIt && move) gsap.from(list.children, { opacity: 0, y: 8, duration: 0.4, ease: EASE, stagger: 0.04 });
    });
  })();

  /* ---------- the doctor's report ---------- */
  (() => {
    const days = $("#days");
    days.innerHTML = Array.from({ length: 45 }, (_, i) => `<i class="${i < 19 ? "d" : i === 19 ? "n" : ""}"></i>`).join("");
    const done = $("#ask-done"), btns = $$("#ask [data-ans]");
    btns.forEach((b) => b.addEventListener("click", () => {
      done.textContent = b.dataset.ans; btns.forEach((x) => (x.disabled = true));
      if (move) gsap.from(done, { opacity: 0, y: 6, duration: 0.4, ease: EASE });
    }));
    if (move) {
      const st = { trigger: days, start: "top 88%", once: true };
      gsap.from($$("i", days), { scaleY: 0, duration: 0.5, ease: EASE, stagger: 0.015, scrollTrigger: st });
      const n = $("#day-n"), o = { v: 1 };
      n.textContent = "1";
      gsap.to(o, { v: 20, duration: 1.2, ease: "power2.out", snap: { v: 1 }, onUpdate: () => (n.textContent = o.v), scrollTrigger: st });
    }
  })();


  /* ---------- header menu on small screens ---------- */
  (() => {
    const btn = $(".top__menu"), menu = $("#menu");
    const set = (o) => { btn.setAttribute("aria-expanded", String(o)); menu.classList.toggle("is-open", o); };
    btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("is-open")) { set(false); btn.focus(); } });
    document.addEventListener("click", (e) => { if (!e.target.closest(".top")) set(false); });
    matchMedia("(min-width: 861px)").addEventListener("change", (e) => e.matches && set(false));
  })();

  /* ---------- copy the contact address ---------- */
  (() => {
    const b = $("#copy"), s = $("#copy-s"); let t;
    const show = (text, say) => { b.textContent = text; s.textContent = say; clearTimeout(t); t = setTimeout(() => { b.textContent = "Copy the email address"; }, 2200); };
    b.addEventListener("click", () => {
      show("Copied", "Email address copied");
      (navigator.clipboard ? navigator.clipboard.writeText(b.dataset.email) : Promise.reject()).catch(() => show(b.dataset.email, b.dataset.email));
    });
  })();

  /* ---------- plan rooms light their label under the pointer ---------- */
  $$(".sheet .room").forEach((r) => {
    const l = $(`.sheet .rl text[data-r="${r.dataset.r}"]`);
    if (!l) return;
    r.addEventListener("pointerenter", () => l.classList.add("hot"));
    r.addEventListener("pointerleave", () => l.classList.remove("hot"));
  });
  if (!move) $(".sheet .rp").remove();

  if (!hasG) { document.documentElement.classList.add("still"); return; }

  const css = (v, el = document.documentElement) => getComputedStyle(el).getPropertyValue(v).trim();

  /* ---------- masked words: each heading's words rise out of their own line ---------- */
  $$("[data-split]").forEach((h) => {
    h.innerHTML = h.textContent.trim().split(/\s+/).map((w) => `<span class="w"><span class="wi">${w}</span></span>`).join(" ");
  });
  /* the stylesheet hides words by translating them; hand that state to GSAP so it owns the transform */
  if (move) gsap.set($$(".wi"), { y: 0, yPercent: 112 });

  /* ---------- entrance: lead (the words), then support (text, buttons), then the drawing ---------- */
  if (move) {
    const E = { ease: EASE };
    gsap.timeline({ defaults: E })
      .fromTo(".hero .wi", { yPercent: 112 }, { yPercent: 0, duration: 1, stagger: { amount: 0.42, ease: "power2.out" } }, 0)
      .fromTo(".hero .stop", { scale: 0 }, { scale: 1, duration: 0.6 }, 0.62)
      .fromTo("[data-hero-in]", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.1 }, 0.35);

    /* the drawing: walls first, then the rest, then a message travels in and is filed on its room */
    const P = gsap.timeline({ defaults: { ease: "power2.inOut" }, delay: 0.5 });
    P.to(".sheet .wall", { strokeDashoffset: 0, duration: 1.7 }, 0)
      .to(".sheet .part", { strokeDashoffset: 0, duration: 1.4 }, 0.25)
      .to(".sheet .door", { strokeDashoffset: 0, duration: 0.9, ease: "power1.out" }, 0.85)
      .to(".sheet .fx path", { strokeDashoffset: 0, duration: 1, stagger: { amount: 0.6, from: "start" }, ease: "power1.out" }, 0.9)
      .to(".sheet .ax-g, .sheet .tb", { opacity: 1, duration: 0.9, ease: "power1.out" }, 0.7)
      .to(".sheet .rl, .sheet .ceil", { opacity: 1, duration: 0.8, ease: "power1.out" }, 1.4)
      .fromTo(".sheet .bub", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6, ease: EASE }, 2.0)
      .set(".sheet .dot", { opacity: 1 }, 2.5)
      .to(".sheet .lead", { strokeDashoffset: 0, duration: 0.8 }, 2.5)
      .fromTo(".sheet .dot", { y: 0 }, { y: -228, duration: 0.8 }, 2.5)
      .to(".sheet .dot", { opacity: 0, duration: 0.15 }, 3.3)
      .set("#ot-clip-r", { attr: { width: 0 } }, 0)
      .to(".sheet .ot", { opacity: 1, duration: 0.2, ease: "none" }, 3.25)
      .to("#ot-clip-r", { attr: { width: 338 }, duration: 0.9, ease: EASE }, 3.3)
      .fromTo(".sheet .tg", { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.6, ease: EASE }, 3.9)
      .fromTo(".sheet .sug", { opacity: 0, x: -8 }, { opacity: 1, x: 0, duration: 0.6, ease: EASE }, 4.15)
      .to(".sheet .rp", { opacity: 1, duration: 0.4, ease: "power1.out" }, 5);
    const rp = $(".sheet .rp"), again = () => P.restart();
    rp.addEventListener("click", again);
    rp.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); again(); } });

    /* now and then the green cell asks for a look; it waits a while and repeats rarely */
    const blink = gsap.timeline({ repeat: -1, repeatDelay: 6.5, delay: 6.5 })
      .to(".hero .stop", { scale: 1.6, duration: 0.26, ease: "power2.out" })
      .to(".hero .stop", { scale: 1, duration: 0.55, ease: "power3.inOut" });
    ScrollTrigger.create({ trigger: ".hero", start: "top bottom", end: "bottom top", onToggle: (s) => (s.isActive ? blink.play() : blink.pause()) });

    /* fine pointers only: the drafting grid lights up under the cursor, and the main buttons lean in a little */
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      const hh = $(".hero"), hs = $(".hero__spot"), p = { x: 0, y: 0 };
      const apply = () => { hs.style.setProperty("--mx", `${p.x}px`); hs.style.setProperty("--my", `${p.y}px`); };
      const qx = gsap.quickTo(p, "x", { duration: 0.5, ease: "power3", onUpdate: apply }), qy = gsap.quickTo(p, "y", { duration: 0.5, ease: "power3", onUpdate: apply });
      hh.addEventListener("pointermove", (e) => {
        const r = hh.getBoundingClientRect();
        if (!hh.classList.contains("is-aware")) { p.x = e.clientX - r.left; p.y = e.clientY - r.top; }
        qx(e.clientX - r.left); qy(e.clientY - r.top); hh.classList.add("is-aware");
      });
      hh.addEventListener("pointerleave", () => hh.classList.remove("is-aware"));
      $$(".hero .btn--primary, .top .btn--primary, #cta").forEach((b) => {
        const tx = gsap.quickTo(b, "--tx", { duration: 0.5, ease: "power3" }), ty = gsap.quickTo(b, "--ty", { duration: 0.5, ease: "power3" });
        b.addEventListener("pointermove", (e) => {
          const r = b.getBoundingClientRect();
          tx(Math.max(-6, Math.min(6, (e.clientX - r.left - r.width / 2) * 0.14))); ty(Math.max(-4, Math.min(4, (e.clientY - r.top - r.height / 2) * 0.18)));
        });
        b.addEventListener("pointerleave", () => { tx(0); ty(0); });
      });
    }
  } else {
    gsap.set("[data-hero-in]", { clearProps: "all" });
  }

  /* ---------- try it: the sample plays once when it comes into view ---------- */
  if (move) ScrollTrigger.create({ trigger: ".work", start: "top 72%", once: true, onEnter: () => hero.play("ceiling") });

  /* ---------- section headings and quiet reveals ---------- */
  if (move) {
    $$("[data-split]").forEach((h) => {
      gsap.fromTo($$(".wi", h), { yPercent: 112 }, { yPercent: 0, duration: 1, ease: EASE, stagger: { amount: 0.3, ease: "power2.out" }, scrollTrigger: { trigger: h, start: "top 88%", once: true } });
    });
    ScrollTrigger.batch("[data-reveal]", {
      start: "top 90%", once: true,
      onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.8, ease: EASE, stagger: 0.08, overwrite: true }),
    });
    gsap.from("#ex-rows .row", { opacity: 0, y: 10, duration: 0.6, ease: EASE, stagger: 0.09, scrollTrigger: { trigger: "#ex-rows", start: "top 85%", once: true } });

    /* header takes the dark palette while it sits over a dark section */
    /* the closing section and the footer are one dark block, so they share one trigger */
    $$(".on-dark").filter((d) => !d.matches(".foot")).forEach((d) => {
      const end = d.matches(".close") ? { endTrigger: ".foot" } : {};
      ScrollTrigger.create({ trigger: d, ...end, start: "top 32px", end: "bottom 32px", toggleClass: { targets: ".top", className: "on-dark" } });
      ScrollTrigger.create({ trigger: d, ...end, start: "top bottom-=40", end: "bottom bottom-=40", toggleClass: { targets: ".hud", className: "on-dark" } });
    });

    /* header: a hairline that fills as the page is read */
    gsap.to(".top__prog", { scaleX: 1, ease: "none", scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 0.3 } });

    /* the supervisor's chat: sent, answered, played, answered */
    const msgs = $$(".phone__body .msg"), bars = $$(".msg--voice .wave i");
    const dots = Object.assign(document.createElement("div"), { className: "msg msg--in typing", innerHTML: "<i></i><i></i><i></i>" });
    dots.setAttribute("aria-hidden", "true");
    msgs[1].before(dots);
    gsap.set(dots, { display: "none" });
    gsap.set(msgs, { opacity: 0, y: 12 });
    const reply = (tl, msg, at) => tl
      .set(dots, { display: "flex", opacity: 1 }, at)
      .to(dots.children, { y: -3, duration: 0.22, stagger: 0.1, repeat: 1, yoyo: true, ease: "power1.inOut" }, at)
      .set(dots, { display: "none" }, at + 0.7)
      .to(msg, { opacity: 1, y: 0, duration: 0.45, ease: EASE }, at + 0.7);
    const chat = gsap.timeline({ paused: true });
    chat.to(msgs[0], { opacity: 1, y: 0, duration: 0.6, ease: EASE }, 0);
    reply(chat, msgs[1], 0.9);
    chat.to(msgs[2], { opacity: 1, y: 0, duration: 0.5, ease: EASE }, 2.3)
      .to(bars, { backgroundColor: css("--scrub"), duration: 0.05, stagger: 0.09 }, 2.9);
    msgs[2].after(dots.cloneNode(true));
    const dots2 = msgs[2].nextElementSibling; gsap.set(dots2, { display: "none" });
    chat.set(dots2, { display: "flex", opacity: 1 }, 4.6)
      .to(dots2.children, { y: -3, duration: 0.22, stagger: 0.1, repeat: 1, yoyo: true, ease: "power1.inOut" }, 4.6)
      .set(dots2, { display: "none" }, 5.3)
      .to(msgs[3], { opacity: 1, y: 0, duration: 0.45, ease: EASE }, 5.3);
    ScrollTrigger.create({ trigger: ".phone__body", start: "top 70%", once: true, onEnter: () => chat.play() });

    /* the close: nine cells, the last one to light is the one that needs you */
    gsap.fromTo(".close__grid i", { opacity: 0, scale: 0.6 }, {
      opacity: 1, scale: 1, duration: 0.7, ease: EASE,
      stagger: (i) => (i === 2 ? 0.7 : (i > 2 ? i - 1 : i) * 0.07),
      scrollTrigger: { trigger: ".close__grid", start: "top 85%", once: true },
    });
  }

  /* ---------- the big moment: photos in, one record per site, and the grid becomes the mark ---------- */
  const sec = $("#how");
  const tiles = $$(".tile", sec), sites = $$(".site", sec), exc = $(".site--exc", sec), grid = $(".sites", sec);
  const others = sites.filter((s) => s !== exc), labels = $$(".site__l", sec), beats = $$(".beat", sec), band = $(".site__x", sec), stage = $(".stage", sec);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const scatter = tiles.map(() => ({ x: rnd() - 0.5, y: rnd() - 0.5, r: (rnd() - 0.5) * 80 }));
  const from = () => ({
    x: (i) => scatter[i].x * stage.clientWidth * 1.5, y: (i) => scatter[i].y * stage.clientHeight * 1.5, rotation: (i) => scatter[i].r,
    opacity: 0, scale: 0.55, ease: "power2.out", stagger: { each: 0.012, from: "random" },
  });

  const ticks = $$(".rail i");
  gsap.matchMedia().add({ pinned: "(prefers-reduced-motion: no-preference) and (min-width: 901px)", flat: "(prefers-reduced-motion: no-preference) and (max-width: 900px)" }, (ctx) => {
    if (ctx.conditions.flat) {
      gsap.from(tiles, { ...from(), duration: 1.1, ease: EASE, scrollTrigger: { trigger: stage, start: "top 80%", once: true } });
      return;
    }
    sec.classList.add("is-pinned");
    const ink = css("--ink", sec), green = css("--scrub", sec);
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: ".moment__pin", start: "top top", end: "+=320%", pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 1,
        onUpdate: (self) => { const t = self.progress * self.animation.duration(), n = t < 0.95 ? 0 : t < 1.95 ? 1 : 2; ticks.forEach((x, i) => x.classList.toggle("on", i <= n)); },
      },
    });
    tl.from(tiles, { ...from(), duration: 0.9 }, 0)
      .to(beats[0], { autoAlpha: 0, y: -18, duration: 0.25 }, 0.95)
      .fromTo(beats[1], { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.25 }, 1)
      .from(labels, { opacity: 0, duration: 0.3 }, 1)
      .from(band, { opacity: 0, duration: 0.3 }, 1)
      .to(beats[1], { autoAlpha: 0, y: -18, duration: 0.25 }, 1.95)
      .fromTo(beats[2], { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.25 }, 2)
      .to(tiles, { opacity: 0, duration: 0.35 }, 2)
      .to(labels.filter((l) => !exc.contains(l)), { opacity: 0, duration: 0.3 }, 2)
      .to(others, { backgroundColor: ink, borderColor: ink, duration: 0.4 }, 2.05)
      .to(exc, { backgroundColor: green, borderColor: green, duration: 0.4 }, 2.05)
      .to(band, { opacity: 0, duration: 0.3 }, 3)
      .to(grid, { gap: () => grid.clientWidth / 8, duration: 0.8, ease: "power2.inOut" }, 3)
      .to(sites, { borderRadius: () => grid.clientWidth / 32, duration: 0.8, ease: "power2.inOut" }, 3)
      .to({}, { duration: 0.5 });
    return () => sec.classList.remove("is-pinned");
  });

  /* which section you are in: the nav underline stays, and the sheet label names it */
  $$(".top__nav a").forEach((a) => {
    const s = $(a.getAttribute("href"));
    if (!s) return;
    ScrollTrigger.create({ trigger: s, start: "top 45%", end: "bottom 45%", onToggle: (self) => $$(`a[href="${a.getAttribute("href")}"]`, $(".top")).forEach((x) => (self.isActive ? x.setAttribute("aria-current", "true") : x.removeAttribute("aria-current"))) });
  });
  const hud = $(".hud"), hn = $(".hud__n"), ht = $(".hud__t span"), sheets = $$("[data-sheet]");
  sheets.forEach((s, i) => ScrollTrigger.create({
    trigger: s, start: "top 55%", end: "bottom 55%",
    onToggle: (self) => {
      if (!self.isActive) return;
      hud.classList.toggle("is-on", i > 0);
      hn.textContent = `Sheet ${i + 1} of ${sheets.length}`;
      const name = s.dataset.sheet;
      if (ht.textContent === name) return;
      ht.textContent = name;
      if (move) gsap.fromTo(ht, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.3, ease: EASE, overwrite: true });
    },
  }));

  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
