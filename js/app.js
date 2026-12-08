/* LeadTalk PH: app controller (no framework, hash-based navigation) */
(function () {
  const C = window.LT_CONTENT, S = window.LTS, F = window.LTF, I = window.LTI;
  const track = C.tracks[0], LESSONS = track.lessons;
  const $ = (q, r = document) => r.querySelector(q);
  const $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ic = (n, s = 18, o = {}) => I.icon(n, Object.assign({ size: s }, o));
  const view = $("#view"), top = $("#top");

  /* ---------- helpers ---------- */
  const lid = d => `core-${d}`;
  const isDone = d => !!S.get().completed[lid(d)];
  const doneCount = () => LESSONS.filter(l => isDone(l.day)).length;
  const nextDay = () => (LESSONS.find(l => !isDone(l.day)) || LESSONS[LESSONS.length - 1]).day;
  const unlocked = d => S.get().unlockAll || d <= nextDay() || isDone(d);
  const G = C.grammar, GL = G.lessons;
  const gDone = id => !!S.get().grammar[id];
  const gCount = () => GL.filter(l => gDone(l.id)).length;
  const gNext = () => GL.find(l => !gDone(l.id)) || GL[0];
  const gUnlocked = i => S.get().unlockAll || i === 0 || gDone(GL[i - 1].id) || gDone(GL[i].id);
  function fixList(hits) {
    const K = { grammar: ["g", "Grammar"], spelling: ["sp", "Spelling"], fix: ["", "Filipino-English"] };
    return hits.map(x => { const [c, n] = K[x.kind] || K.fix; return `<div class="fix ${c}"><span class="kind">${n}</span><q>${esc(x.quote)}</q><br>${esc(x.tip)}<span class="better">Try: ${esc(x.better)}</span></div>`; }).join("");
  }
  /* Live grammar checker attached to a textarea */
  function liveCheck(area, out) {
    const run = () => {
      const t = area.value.trim();
      if (!t) { out.innerHTML = ""; return; }
      const hits = F.checkAll(t, 6);
      out.innerHTML = hits.length ? fixList(hits)
        : `<div class="fb ok"><div class="ic">${ic("check", 16)}</div><div><b>Looks good.</b> No spelling or common grammar mistakes found. <span class="muted">This checker knows the most common patterns, not every rule.</span></div></div>`;
    };
    let h; area.addEventListener("input", () => { clearTimeout(h); h = setTimeout(run, 350); });
    run(); if (!F.spellReady()) F.loadWords().then(() => area.isConnected && run());
    return run;
  }
  function cheer(t) { return S.get().taglish ? t : t.replace(/\s*(Kaya mo 'yan!|Galing!|Kaya ko 'to\.?|lang)\s*/g, " ").trim(); }
  function greeting() {
    const h = new Date().getHours(), tg = S.get().taglish;
    if (h < 12) return tg ? "Magandang umaga" : "Good morning";
    if (h < 18) return tg ? "Magandang hapon" : "Good afternoon";
    return tg ? "Magandang gabi" : "Good evening";
  }
  function toast(msg, icon = "check") {
    const t = $("#toast"); t.innerHTML = ic(icon, 18) + `<span>${esc(msg)}</span>`;
    t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2600);
  }
  function confetti() {
    const c = document.createElement("div"); c.className = "confetti";
    const cols = ["#f5b400", "#ffd45a", "#0b1f4d", "#c99200"];
    for (let i = 0; i < 26; i++) { const p = document.createElement("i"); p.style.left = Math.random() * 100 + "vw"; p.style.background = cols[i % 4]; p.style.animationDelay = Math.random() * .4 + "s"; c.appendChild(p); }
    document.body.appendChild(c); setTimeout(() => c.remove(), 2300);
  }
  function header({ title, sub, slim = false, back } = {}) {
    const st = S.streak();
    top.className = "top" + (slim ? " slim" : "");
    top.innerHTML = `
      <div class="bar">
        ${back ? `<a class="iconbtn" href="${back}" aria-label="Back">${ic("arrow", 20).replace("<svg", '<svg style="transform:scaleX(-1)"')}</a>` : LT.lockup({ dark: true, size: 30 })}
        <div class="right">
          <span class="chip flame" title="Day streak">${ic("flame", 15)} ${st.current}</span>
          <a class="iconbtn" href="#/settings" aria-label="Settings">${gear()}</a>
        </div>
      </div>
      ${title ? `<div class="greet">${title}</div>` : ""}
      ${sub ? `<p class="sub">${sub}</p>` : ""}`;
  }
  function gear() {
    return `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>`;
  }
  function setTab(t) { $$(".tabs a").forEach(a => a.classList.toggle("on", a.dataset.tab === t)); }
  function rating(el, init = 0) {
    el.innerHTML = Array.from({ length: 10 }, (_, i) => `<button type="button" aria-label="${i + 1} out of 10" class="${i + 1 === init ? "on" : ""}">${i + 1}</button>`).join("");
    let v = init;
    el.onclick = e => { const b = e.target.closest("button"); if (!b) return; $$("button", el).forEach(x => x.classList.remove("on")); b.classList.add("on"); v = +b.textContent; el.dispatchEvent(new Event("change")); };
    return () => v;
  }
  function phraseRow(p) {
    const fav = S.get().favPhrases.includes(p);
    return `<div class="phrase"><p>${esc(p)}</p><div class="act">
      <button class="pbtn" data-say="${esc(p)}" aria-label="Listen">${ic("speaker", 18)}</button>
      <button class="pbtn fav ${fav ? "on" : ""}" data-fav="${esc(p)}" aria-label="Save phrase">${ic("star", 17)}</button></div></div>`;
  }
  document.addEventListener("click", e => {
    const sb = e.target.closest("[data-say]"); if (sb) { if (!F.say(sb.dataset.say)) toast("Audio isn't available on this browser.", "speaker"); return; }
    const fb = e.target.closest("[data-fav]"); if (fb) { S.toggleFav(fb.dataset.fav); fb.classList.toggle("on"); return; }
  });

  /* ---------- Speaking widget (shared by lessons, drills and prep) ---------- */
  function speaker(host, { prompt, sec = 60, kind, ref, onDone }) {
    const can = F.supported();
    host.innerHTML = `
      <div class="speak-box">
        <p class="prompt">${esc(prompt)}</p>
        <div class="t" id="sp-t">${fmt(sec)}</div>
        <small id="sp-s">${can ? "Tap the mic and start speaking" : "Tap start, speak out loud, then rate yourself"}</small>
        <button class="mic-btn" id="sp-b" aria-label="Start speaking">${ic("mic", 34, { stroke: 2 })}</button>
        ${can ? `<div class="live" id="sp-l" aria-live="polite"></div>` : ""}
      </div>`;
    let left = sec, iv = null, rec = null, started = 0, text = "", pending = null;
    const tEl = $("#sp-t", host), bEl = $("#sp-b", host), sEl = $("#sp-s", host), lEl = $("#sp-l", host);
    function fmt(n) { n = Math.max(0, n); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`; }
    function stop(auto) {
      clearInterval(iv); iv = null; bEl.classList.remove("rec"); bEl.innerHTML = ic("replay", 30, { stroke: 2 }); bEl.setAttribute("aria-label", "Try again");
      const el = Math.round((Date.now() - started) / 1000);
      sEl.textContent = auto ? "Time's up. Great job!" : "Stopped";
      let doneOnce = false;
      const finish = t => { if (doneOnce) return; doneOnce = true; text = (t || text || "").trim(); result(text, el); };
      if (rec) {
        const r = rec; rec = null; pending = finish; r.stop();
        // Safety net: some browsers never fire the end event
        setTimeout(() => { if (pending) { const p = pending; pending = null; p(text); } }, 2000);
      } else finish("");
    }
    function result(t, el) {
      const a = can && t ? F.analyze(t, el) : null;
      S.addSession({ kind, ref, wpm: a?.wpm ?? null, fillers: a?.fillers.total ?? null, words: a?.words ?? null, sec: el });
      onDone && onDone(a, t, el);
    }
    bEl.onclick = () => {
      if (iv) return stop(false);
      left = sec; started = Date.now(); text = ""; pending = null; tEl.textContent = fmt(left);
      bEl.classList.add("rec"); bEl.innerHTML = ic("pause", 30, { stroke: 2.2 }); bEl.setAttribute("aria-label", "Stop");
      sEl.textContent = "Speaking… tap to stop";
      if (lEl) lEl.textContent = "";
      if (can) {
        rec = F.listen({
          onText: t => { text = t; if (lEl) lEl.textContent = t; },
          onEnd: t => { if (pending) { const p = pending; pending = null; p(t || text); } else if (t) text = t; },
          onError: code => {
            if (code === "not-allowed" || code === "service-not-allowed") sEl.textContent = "Microphone blocked. Allow it in your browser settings, or just speak and rate yourself.";
            else if (code === "network") sEl.textContent = "Speech feedback needs internet. Keep speaking. You can rate yourself at the end.";
          },
        });
      }
      iv = setInterval(() => { left--; tEl.textContent = fmt(left); if (left <= 0) stop(true); }, 1000);
    };
  }

  function resultCard(a, t, sec) {
    if (!a) return `<div class="card"><div class="h3">Self-check</div>
      <div class="fb ok"><div class="ic">${ic("check", 16)}</div><div>Did you say your main point in the first sentence?</div></div>
      <div class="fb ok"><div class="ic">${ic("check", 16)}</div><div>Did you keep going after small mistakes?</div></div>
      <div class="fb ok"><div class="ic">${ic("check", 16)}</div><div>Did you pause instead of saying "ahh" or "parang"?</div></div>
      <p class="notice" style="margin-top:10px">${F.supported() ? "We didn't catch any words. Check your microphone and try again, or rate yourself." : "Instant speech feedback needs Chrome or Edge (Android or desktop) or Safari (iPhone). You can still practice with the timer and this checklist."}</p></div>`;
    let tx = esc(t);
    Object.keys(a.fillers.found).forEach(f => { tx = tx.replace(new RegExp(`\\b(${f})\\b`, "gi"), "<mark>$1</mark>"); });
    return `<div class="card"><div class="h3">Your speaking feedback</div>
      <div class="metrics">
        <div class="metric ${a.pace === "good" ? "good" : "warn"}"><div class="v">${a.wpm}</div><div class="l">words / min</div></div>
        <div class="metric ${a.fillers.total <= 2 ? "good" : "warn"}"><div class="v">${a.fillers.total}</div><div class="l">filler words</div></div>
        <div class="metric"><div class="v">${a.seconds}s</div><div class="l">${a.words} words</div></div>
      </div>
      <div class="fb ${a.pace === "good" ? "ok" : ""}" style="margin-top:8px"><div class="ic">${ic("chart", 16)}</div><div>${esc(a.paceMsg)}</div></div>
      <div class="fb ${a.fillers.total <= 2 ? "ok" : ""}"><div class="ic">${ic("chat", 16)}</div><div>${esc(a.fillMsg)}${a.fillers.total ? ` <span class="muted">(${Object.entries(a.fillers.found).map(([k, v]) => `${esc(k)} ×${v}`).join(", ")})</span>` : ""}</div></div>
      ${a.tips.length ? `<div class="h3" style="margin-top:14px">Smart Fix: small tips</div>` + fixList(a.tips) : ""}
      <details style="margin-top:12px"><summary class="linkbtn">See what you said</summary><div class="transcript" style="margin-top:8px">${tx}</div></details>
    </div>`;
  }

  /* ---------- TODAY ---------- */
  function today() {
    setTab("today");
    const n = nextDay(), L = LESSONS.find(l => l.day === n), allDone = doneCount() === LESSONS.length, st = S.streak();
    const name = S.get().name ? `, ${esc(S.get().name)}` : "";
    header({ title: `${greeting()}${name}.`, sub: allDone ? "You finished the Core track. Keep practicing with the daily drills." : `Day ${n} of 30 · ${L.min} minutes${st.today ? " · done for today" : ""}` });
    top.insertAdjacentHTML("beforeend", `<div class="progress"><span style="width:${doneCount() / 30 * 100}%"></span></div>`);
    const w = track.weeks[L.week - 1];
    const dk = S.dayKey(), drill = getDrill(dk);
    const mind = C.mindset[(new Date().getDate()) % C.mindset.length];
    view.innerHTML = `
      ${allDone ? "" : `<div class="card lesson">
        <div class="row"><span class="chip blue">Week ${w.n} · ${esc(w.theme)}</span>${L.ritual ? `<span class="chip yellow">${ic("prep", 14)} Meeting day</span>` : `<span class="chip yellow">${ic("star", 14)} Day ${n}</span>`}</div>
        <h2>${esc(L.title)}</h2>
        <p>${esc(L.why)}</p>
        <ul class="steps">
          <li><div class="tick">${ic("check", 15)}</div><div><b>Learn the pattern</b><span>${esc(L.pattern.name)}</span></div><div class="min">3 min</div></li>
          <li><div class="tick">${ic("check", 15)}</div><div><b>Practice phrases</b><span>${L.phrases.length} phrases with audio</span></div><div class="min">2 min</div></li>
          <li><div class="tick">${ic("check", 15)}</div><div><b>Prepare</b><span>${esc(L.prep)}</span></div><div class="min">4 min</div></li>
          <li><div class="tick">${ic("check", 15)}</div><div><b>Speak out loud</b><span>${L.speak.sec} seconds with instant feedback</span></div><div class="min">3 min</div></li>
        </ul>
        <a class="btn yellow block" href="#/lesson/${n}">${isDone(n) ? "Practice again" : "Start today's session"} ${ic("arrow", 18)}</a>
      </div>`}
      <div class="card">
        <div class="row"><div class="h3" style="margin:0">Daily drill · 3 min</div>${drill.done ? `<span class="chip blue">${ic("check", 14)} Done</span>` : ""}</div>
        <p style="margin:10px 0 12px;font:600 1rem/1.4 var(--font-display);color:var(--navy)">${esc(drill.typeObj.name)}</p>
        <p class="muted" style="margin:0 0 12px;font-size:.92rem;line-height:1.45">${esc(drill.scenarioObj.t)}</p>
        <a class="btn ${allDone ? "yellow" : "ghost"} block sm" href="#/drill">${drill.done ? "Do it again" : "Start drill"} ${ic("arrow", 16)}</a>
      </div>
      <div class="card"><div class="row"><div class="h3" style="margin:0">Grammar · 8 min</div><span class="chip blue">${gCount()}/${GL.length}</span></div>
        <p style="margin:10px 0 4px;font:600 1rem/1.4 var(--font-display);color:var(--navy)">${esc(gNext().title)}</p>
        <p class="muted" style="margin:0 0 12px;font-size:.92rem;line-height:1.45">${esc(gNext().why)}</p>
        <div class="row" style="gap:8px"><a class="btn ghost sm" style="flex:1" href="#/grammar/${gNext().id}">Start ${ic("arrow", 16)}</a><a class="btn sm" style="flex:1" href="#/check">${ic("check", 16)} Check a sentence</a></div>
      </div>
      <div class="tip"><b>${ic("bulb", 18)} Coach tip</b><p>${esc(mind)}</p></div>
      <div class="card"><div class="row"><div><div class="h3" style="margin:0 0 4px">Your weekly meeting</div><div class="muted" style="font-size:.88rem">${S.get().scripts.length ? `${S.get().scripts.length} saved script${S.get().scripts.length > 1 ? "s" : ""}` : "Build a script for your next real meeting"}</div></div><a class="btn sm" href="#/prep">${ic("prep", 16)} Prep</a></div></div>`;
  }

  /* ---------- LESSON FLOW ---------- */
  function lesson(day) {
    const L = LESSONS.find(l => l.day === +day);
    if (!L || !unlocked(L.day)) { location.hash = "#/plan"; return; }
    setTab("today");
    header({ slim: true, back: "#/today", title: `Day ${L.day} · ${esc(L.title)}` });
    let step = 0, analysis = null, said = "", spokeSec = 0;
    const steps = ["Learn", "Phrases", "Prepare", "Speak", "Finish"];
    const draftKey = `lt.draft.${L.day}`;
    function render() {
      const dots = steps.map((_, i) => `<i class="${i <= step ? "on" : ""}"></i>`).join("");
      let body = "";
      if (step === 0) body = `
        <div class="card"><div class="flow-head"><div class="h3" style="margin:0">1 · ${esc(L.pattern.name)}</div><div class="flow-dots">${dots}</div></div>
          <div class="pattern">${L.pattern.parts.map((p, i) => `<div><b>${i + 1}</b>${esc(p)}</div>`).join("")}</div>
          <div class="example"><small>Example</small>${esc(L.example)}</div>
          <button class="pbtn" style="margin-top:10px;width:auto;border-radius:999px;padding:0 14px;gap:6px;display:inline-flex;align-items:center" data-say="${esc(L.example)}">${ic("speaker", 16)} Listen</button>
        </div>`;
      if (step === 1) body = `
        <div class="card"><div class="flow-head"><div class="h3" style="margin:0">2 · Say each phrase 3 times</div><div class="flow-dots">${dots}</div></div>
          <p class="muted" style="font-size:.9rem;line-height:1.45">Tap ${ic("speaker", 14)} to listen, then repeat out loud. Copy the rhythm.</p>
          <div class="stack">${L.phrases.map(phraseRow).join("")}</div></div>`;
      if (step === 2) body = `
        <div class="card"><div class="flow-head"><div class="h3" style="margin:0">3 · Prepare</div><div class="flow-dots">${dots}</div></div>
          <label class="f">${esc(L.prep)}<small>Short notes are fine. This stays on your phone.</small>
          <textarea id="draft" placeholder="Write your notes here…">${esc(localStorage.getItem(draftKey) || "")}</textarea></label>
          ${L.ritual ? `<a class="linkbtn" href="#/prep" style="margin-top:8px">${ic("prep", 16)} Open the Prep tool</a>` : ""}
          <div class="tip" style="margin-top:12px"><b>${ic("bulb", 16)} Tip</b><p>${esc(L.tip)}</p></div></div>`;
      if (step === 3) body = `<div class="card" style="padding:0;background:none;box-shadow:none"><div id="spk"></div></div><div id="res"></div>`;
      if (step === 4) body = `
        <div class="card">${resultSummary()}
          <div class="h3" style="margin-top:4px">How confident did you feel?</div>
          <div class="rate" id="rate"></div><div class="rate-label"><span>Nervous</span><span>Confident</span></div>
          <button class="btn yellow block" id="finish" style="margin-top:16px" disabled>${ic("check", 18)} Mark Day ${L.day} complete</button></div>`;
      const nav = step < 4 ? `<div class="row">${step > 0 ? `<button class="btn ghost sm" id="prev">Back</button>` : "<span></span>"}<button class="btn sm ${step === 3 && !analysis && !said ? "ghost" : ""}" id="next">${step === 3 ? (said || analysis ? "Continue" : "Skip for now") : "Next"} ${ic("arrow", 16)}</button></div>` : "";
      view.innerHTML = body + nav;
      if (step === 2) $("#draft").oninput = e => localStorage.setItem(draftKey, e.target.value);
      if (step === 3) speaker($("#spk"), { prompt: L.speak.prompt, sec: L.speak.sec, kind: "lesson", ref: lid(L.day), onDone: (a, t, el) => { analysis = a; said = t || "self"; spokeSec = el; $("#res").innerHTML = resultCard(a, t, el); const nb = $("#next"); nb.classList.remove("ghost"); nb.innerHTML = `Continue ${ic("arrow", 16)}`; } });
      if (step === 4) {
        const prev = S.get().completed[lid(L.day)];
        const get = rating($("#rate"), prev?.conf || 0);
        const fb = $("#finish"); if (prev?.conf) fb.disabled = false;
        $("#rate").addEventListener("change", () => fb.disabled = false);
        fb.onclick = () => {
          const first = !isDone(L.day);
          S.completeLesson(lid(L.day), { conf: get(), wpm: analysis?.wpm ?? null, fillers: analysis?.fillers.total ?? null, words: analysis?.words ?? null, sec: spokeSec });
          confetti();
          const st = S.streak();
          toast(cheer(first ? `Day ${L.day} complete · ${st.current}-day streak. Kaya mo 'yan!` : `Practice saved. Galing!`), "check");
          if (L.week && L.day % 7 === 0 && first) { setTimeout(() => location.hash = "#/reflect/" + L.week, 900); }
          else setTimeout(() => location.hash = "#/today", 900);
        };
      }
      $("#prev") && ($("#prev").onclick = () => { step--; render(); scrollTo(0, 0); });
      $("#next") && ($("#next").onclick = () => { step++; render(); scrollTo(0, 0); });
    }
    function resultSummary() {
      if (!analysis) return `<p class="muted" style="margin-top:0">${said ? "Nice work speaking out loud today." : "You skipped the speaking step. That's OK, but speaking out loud is where confidence grows."}</p>`;
      return `<div class="metrics" style="margin-bottom:14px"><div class="metric"><div class="v">${analysis.wpm}</div><div class="l">words / min</div></div><div class="metric"><div class="v">${analysis.fillers.total}</div><div class="l">fillers</div></div><div class="metric"><div class="v">${analysis.seconds}s</div><div class="l">spoken</div></div></div>`;
    }
    render();
  }

  /* ---------- DAILY DRILL (combined from the library, spaced repetition) ---------- */
  function seeded(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1e6) / 1e6; }; }
  function getDrill(dk) {
    const st = S.get();
    let d = st.drills[dk];
    if (!d) {
      const r = seeded("lt" + dk);
      // Weight drill types toward low-confidence or rarely practiced ones
      const weights = C.drillTypes.map(t => { const sc = st.drillScore[t.id]; return sc ? Math.max(.4, (11 - sc.conf) / 10) / Math.sqrt(sc.n) : 1.4; });
      const tot = weights.reduce((a, b) => a + b, 0); let x = r() * tot, ti = 0;
      while (x > weights[ti] && ti < weights.length - 1) { x -= weights[ti]; ti++; }
      const si = Math.floor(r() * C.scenarios.length);
      const lvl = doneCount() < 7 ? 0 : doneCount() < 21 ? Math.floor(r() * 2) : Math.floor(r() * 3);
      d = { type: C.drillTypes[ti].id, scenario: si, level: lvl, done: false };
      S.setDrill(dk, d);
    }
    return Object.assign({}, d, { typeObj: C.drillTypes.find(t => t.id === d.type), scenarioObj: C.scenarios[d.scenario] });
  }
  const LEVELS = [{ n: "Prepared", sec: 60, d: "Take 30 seconds to think first." }, { n: "Quick", sec: 30, d: "Only 15 seconds to think." }, { n: "Pressure", sec: 45, d: "Answer, then imagine a tough follow-up and answer that too." }];
  const AUD = { leader: "Leader / director", team: "Your team", client: "Client" };
  function drill() {
    setTab("today");
    const dk = S.dayKey(), d = getDrill(dk), lv = LEVELS[d.level];
    header({ slim: true, back: "#/today", title: "Daily drill" });
    view.innerHTML = `
      <div class="card">
        <div class="drill-mix">
          <div>Drill<b>${esc(d.typeObj.name)}</b></div><div>Audience<b>${AUD[d.scenarioObj.a]}</b></div>
          <div>Level<b>${lv.n}</b></div><div>Time<b>${lv.sec} seconds</b></div>
        </div>
        <div class="example"><small>Situation</small>${esc(d.scenarioObj.t)}</div>
        <p style="margin:12px 0 8px;line-height:1.5"><b>How:</b> ${esc(d.typeObj.how)} <span class="muted">${esc(lv.d)}</span></p>
        <div class="stack">${d.typeObj.hints.map(phraseRow).join("")}</div>
      </div>
      <div id="spk"></div><div id="res"></div>
      <div class="card" id="rateCard" hidden><div class="h3">How confident did you feel?</div><div class="rate" id="rate"></div><div class="rate-label"><span>Nervous</span><span>Confident</span></div>
        <button class="btn yellow block" id="finish" style="margin-top:14px" disabled>${ic("check", 18)} Finish drill</button></div>`;
    speaker($("#spk"), { prompt: d.scenarioObj.t, sec: lv.sec, kind: "drill", ref: d.type, onDone: (a, t, el) => {
      $("#res").innerHTML = resultCard(a, t, el); $("#rateCard").hidden = false;
      const get = rating($("#rate")); const fb = $("#finish");
      $("#rate").addEventListener("change", () => fb.disabled = false);
      fb.onclick = () => { S.completeDrill(dk, get()); confetti(); toast(cheer("Drill done. Galing!")); setTimeout(() => location.hash = "#/today", 900); };
    } });
  }

  /* ---------- WEEKLY REFLECTION ---------- */
  function reflect(week) {
    header({ slim: true, back: "#/today", title: `Week ${week} complete` });
    view.innerHTML = `<div class="card">
      <div style="display:grid;justify-items:center;margin:4px 0 12px">${I.medal("trophy", { tone: "gold", size: 76 })}</div>
      <p style="text-align:center;margin:0 0 16px;line-height:1.5">${cheer("You finished a full week. Take 2 minutes to reflect. Kaya mo 'yan!")}</p>
      <label class="f">One thing that went well<textarea id="g" placeholder="e.g. I gave my update without reading"></textarea></label>
      <label class="f" style="margin-top:12px">One thing to improve next week<textarea id="i" placeholder="e.g. Fewer 'ahh' when my director asks questions"></textarea></label>
      <button class="btn yellow block" id="sv" style="margin-top:14px">${ic("check", 18)} Save reflection</button>
      <a class="linkbtn" href="#/today" style="margin-top:6px">Skip for now</a></div>`;
    $("#sv").onclick = () => { S.addReflection({ week: +week, good: $("#g").value.trim(), improve: $("#i").value.trim() }); toast("Reflection saved"); location.hash = "#/progress"; };
  }

  /* ---------- PLAN ---------- */
  function plan(which) {
    setTab("plan");
    const seg = `<div class="seg" style="margin-bottom:12px"><a href="#/plan" class="${which !== "grammar" ? "on" : ""}">Core · 30 days</a><a href="#/plan/grammar" class="${which === "grammar" ? "on" : ""}">Grammar · ${GL.length} lessons</a></div>`;
    const test = S.get().unlockAll ? `<div class="notice" style="margin-bottom:12px">${ic("bolt", 14)} <b>All lessons unlocked.</b> Turn this off in Settings to follow the plan in order.</div>` : "";
    if (which === "grammar") {
      header({ slim: true, title: "Grammar for speaking", sub: `Subject–verb agreement and more · ${gCount()} of ${GL.length} done` });
      view.innerHTML = seg + test + `<div class="card week"><p style="font-size:.9rem;line-height:1.5">${esc(G.intro)}</p>${GL.map((l, i) => {
        const ok = gUnlocked(i), d = gDone(l.id), r = S.get().grammar[l.id];
        const stc = d ? "done" : l === gNext() ? "now" : ok ? "" : "locked", tag = ok ? "a" : "div";
        return `<${tag} class="day ${stc}" ${ok ? `href="#/grammar/${l.id}"` : 'aria-disabled="true"'}><div class="n">${d ? ic("check", 16, { stroke: 2.2 }) : "G" + (i + 1)}</div><div><b>${esc(l.title)}</b><small>${l.min} min${r ? ` · quiz ${r.score}/${r.total}` : ""}</small></div><div class="end">${ok ? ic("arrow", 16) : ic("lock", 16)}</div></${tag}>`;
      }).join("")}</div>
      <a class="btn block" href="#/check">${ic("check", 18)} Check my sentence</a>`;
      return;
    }
    header({ slim: true, title: "30-day plan", sub: `${esc(track.name)} · ${doneCount()} of 30 done` });
    const n = nextDay();
    view.innerHTML = seg + test + track.weeks.map(w => `
      <div class="card week"><h3>Week ${w.n} · ${esc(w.theme)}</h3><p>${esc(w.goal)}</p>
        ${LESSONS.filter(l => l.week === w.n).map(l => {
          const st = isDone(l.day) ? "done" : l.day === n ? "now" : unlocked(l.day) ? "" : "locked";
          const tag = unlocked(l.day) ? "a" : "div";
          return `<${tag} class="day ${st}" ${tag === "a" ? `href="#/lesson/${l.day}"` : 'aria-disabled="true"'}>
            <div class="n">${isDone(l.day) ? ic("check", 16, { stroke: 2.2 }) : l.day}</div>
            <div><b>${esc(l.title)}</b><small>${l.ritual ? "Meeting rehearsal · " : ""}${l.min} min</small></div>
            <div class="end">${st === "locked" ? ic("lock", 16) : ic("arrow", 16)}</div></${tag}>`;
        }).join("")}
      </div>`).join("") + `
      <div class="card"><div class="h3">Coming next</div>
        <p class="muted" style="margin:0;line-height:1.5;font-size:.92rem">After the Core track: <b>Team Lead Track</b> (BPO and IT), <b>Manager Track</b> (PMs) and <b>Executive Presence</b>. The daily drills keep going every day.</p></div>`;
  }

  /* ---------- PREP TOOL ---------- */
  function prep(id) {
    setTab("prep");
    const st = S.get();
    const sc = id ? st.scripts.find(x => x.id === id) : null;
    header({ slim: true, title: "Weekly Meeting Prep", sub: "Turn your real meeting into a script, then rehearse it." });
    const v = sc || { title: "", audience: "leader", purpose: "", status: "", risk: "", ask: "", next: "" };
    view.innerHTML = `
      <div class="card stack">
        <label class="f">Meeting name<input type="text" id="p-title" value="${esc(v.title)}" placeholder="e.g. Weekly status with the director"></label>
        <label class="f">Who's listening?<select id="p-aud">${Object.entries(AUD).map(([k, n]) => `<option value="${k}" ${v.audience === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>
        <label class="f">Purpose<small>Why are you speaking?</small><input type="text" id="p-purpose" value="${esc(v.purpose)}" placeholder="e.g. update on the payroll migration"></label>
        <label class="f">Status<small>Where are we?</small><textarea id="p-status" placeholder="e.g. Testing is 80% done and on schedule.">${esc(v.status)}</textarea></label>
        <label class="f">Risk<small>What could block us? Leave empty if none.</small><textarea id="p-risk" placeholder="e.g. The vendor's file is 2 days late.">${esc(v.risk)}</textarea></label>
        <label class="f">Ask<small>What do you need, and from whom?</small><textarea id="p-ask" placeholder="e.g. Please follow up with the vendor's manager today.">${esc(v.ask)}</textarea></label>
        <label class="f">Next steps<small>One per line: what, who, when</small><textarea id="p-next" placeholder="Ana sends the report by Wednesday">${esc(v.next)}</textarea></label>
        <button class="btn yellow block" id="p-gen">${ic("bolt", 18)} Build my script</button>
      </div>
      <div id="p-out"></div>
      ${st.scripts.length ? `<div class="card"><div class="h3">Saved scripts</div>${st.scripts.map(x => `
        <a class="day" href="#/prep/${x.id}"><div class="n">${ic("prep", 16)}</div><div><b>${esc(x.title || "Untitled meeting")}</b><small>${new Date(x.updated).toLocaleDateString()}</small></div><div class="end">${ic("arrow", 16)}</div></a>`).join("")}</div>` : ""}`;
    const read = () => ({ id: sc?.id, title: $("#p-title").value.trim(), audience: $("#p-aud").value, purpose: $("#p-purpose").value.trim(), status: $("#p-status").value.trim(), risk: $("#p-risk").value.trim(), ask: $("#p-ask").value.trim(), next: $("#p-next").value.trim() });
    const build = x => {
      const open = { leader: "Thanks for your time.", team: "Good morning, everyone. Let's get started.", client: "Thank you for joining." }[x.audience];
      const ask = x.ask ? (x.audience === "team" ? "Here's what I need from everyone: " : "What I need from you is this: ") + x.ask : "";
      const nexts = x.next.split("\n").map(s => s.trim()).filter(Boolean);
      return [
        ["Open", `${open} ${x.purpose ? `The purpose of this update is ${x.purpose.replace(/^to\s+/i, "to ").replace(/\.$/, "")}.` : ""}`],
        ["Status", x.status ? `Here's where we are. ${x.status}` : ""],
        ["Risk", x.risk ? `One risk I want to flag: ${x.risk}` : "No major risks this week."],
        ["Ask", ask],
        ["Close", nexts.length ? `To summarize, the next steps are: ${nexts.join("; ")}. Does that work for everyone?` : "That's all from me. Any questions?"],
      ].filter(([, t]) => t.trim());
    };
    $("#p-gen").onclick = () => {
      const x = read();
      if (!x.status && !x.ask) { toast("Add at least your status or your ask.", "bulb"); return; }
      const nid = S.saveScript(x); sc && (sc.id = nid);
      const parts = build(x), full = parts.map(([, t]) => t).join(" ");
      $("#p-out").innerHTML = `<div class="card">
        <div class="h3">Your script</div>
        <div class="script-out">${parts.map(([k, t]) => `<b>${k}:</b> ${esc(t)}`).join("\n\n")}</div>
        <div class="row" style="margin-top:10px"><button class="linkbtn" data-say="${esc(full)}">${ic("speaker", 16)} Listen</button><button class="linkbtn" id="p-copy">${ic("chat", 16)} Copy</button></div>
        ${F.checkAll(full).length ? `<div class="h3" style="margin-top:12px">Smart Fix</div>` + fixList(F.checkAll(full)) : ""}
        <div class="notice" style="margin-top:12px">Checklist: rehearse out loud <b>twice</b> · stand up · slow, strong voice · prepare 3 likely questions.</div>
      </div>
      <div id="p-spk"></div><div id="p-res"></div>`;
      $("#p-copy").onclick = () => navigator.clipboard?.writeText(parts.map(([k, t]) => `${k}: ${t}`).join("\n\n")).then(() => toast("Script copied"), () => toast("Copy isn't available here", "bulb"));
      speaker($("#p-spk"), { prompt: "Rehearse your script out loud. Look up from your phone as much as you can.", sec: 90, kind: "prep", ref: nid, onDone: (a, t, el) => { $("#p-res").innerHTML = resultCard(a, t, el); } });
      toast("Script saved");
      $("#p-out").scrollIntoView({ behavior: "smooth" });
    };
  }

  /* ---------- PHRASES ---------- */
  let phraseGroup = "all", phraseQ = "";
  function phrases() {
    setTab("phrases");
    header({ slim: true, title: "Phrase toolkit", sub: "Tap the speaker icon to listen. Save your favorites with the star." });
    const groups = [{ id: "all", name: "All" }, { id: "fav", name: "Saved" }, ...C.phraseGroups, { id: "fix", name: "Smart Fix" }, { id: "ai", name: "Practice with AI" }];
    view.innerHTML = `
      <div class="topics" id="seg">${groups.map(g => `<button data-g="${g.id}" class="${g.id === phraseGroup ? "on" : ""}">${esc(g.name)}</button>`).join("")}</div>
      <input type="text" id="q" placeholder="Search phrases…" value="${esc(phraseQ)}" aria-label="Search phrases">
      <div id="plist" class="stack"></div>`;
    const draw = () => {
      const q = phraseQ.toLowerCase(), out = $("#plist");
      if (phraseGroup === "fix") {
        out.innerHTML = `<div class="card"><p class="muted" style="margin-top:0;line-height:1.5">Common Filipino-English patterns. These are not "wrong". People understand them, but changing them makes you sound more natural to foreign leaders.</p>` +
          C.smartFix.filter(r => !q || (r.tip + r.better).toLowerCase().includes(q)).map(r => `<div class="fix">${esc(r.tip)}<span class="better">${esc(r.better)}</span></div>`).join("") + "</div>";
        return;
      }
      if (phraseGroup === "ai") {
        out.innerHTML = C.aiPrompts.map((p, i) => `<div class="card prompt-card"><div class="row"><b style="font-family:var(--font-display);color:var(--navy)">${esc(p.name)}</b><button class="btn sm" data-copy="${i}">${ic("chat", 15)} Copy</button></div><pre>${esc(p.text)}</pre></div>`).join("") +
          `<p class="notice">Paste these into Claude or another AI chat app to get coaching and role-play.</p>`;
        $$("[data-copy]", out).forEach(b => b.onclick = () => navigator.clipboard?.writeText(C.aiPrompts[+b.dataset.copy].text).then(() => toast("Prompt copied"), () => toast("Copy isn't available here", "bulb")));
        return;
      }
      let gs = phraseGroup === "all" ? C.phraseGroups : phraseGroup === "fav" ? [{ name: "Saved phrases", icon: "star", items: S.get().favPhrases }] : C.phraseGroups.filter(g => g.id === phraseGroup);
      gs = gs.map(g => Object.assign({}, g, { items: g.items.filter(p => !q || p.toLowerCase().includes(q)) })).filter(g => g.items.length);
      out.innerHTML = gs.length ? gs.map(g => `<div class="card"><div class="h3" style="display:flex;gap:8px;align-items:center">${ic(g.icon, 16)} ${esc(g.name)}</div><div class="stack">${g.items.map(phraseRow).join("")}</div></div>`).join("")
        : `<div class="card empty">${phraseGroup === "fav" ? "Tap the star on any phrase to save it here." : "No phrases match your search."}</div>`;
    };
    $("#seg").onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      phraseGroup = b.dataset.g; $$("#seg button").forEach(x => x.classList.toggle("on", x === b));
      // Clear the search when switching groups, so results are never hidden by an old search
      phraseQ = ""; $("#q").value = "";
      $("#q").hidden = phraseGroup === "ai";
      draw();
    };
    $("#q").oninput = e => { phraseQ = e.target.value; draw(); };
    draw();
  }

  /* ---------- PROGRESS ---------- */
  function progress() {
    setTab("progress");
    const st = S.get(), sk = S.streak();
    const conf = LESSONS.filter(l => isDone(l.day)).map(l => ({ day: l.day, v: st.completed[lid(l.day)].conf }));
    const avg = conf.length ? (conf.reduce((a, b) => a + b.v, 0) / conf.length).toFixed(1) : "–";
    const sp = st.sessions.filter(x => x.wpm != null && x.words >= 10);
    header({ slim: true, title: "Your progress", sub: "Small steps every day. Look how far you've come." });
    const medals = [
      ["mic", "gold", "First Talk", doneCount() >= 1],
      ["flame", "red", "7-Day Streak", sk.best >= 7],
      ["trophy", "gold", "Week 1", [1,2,3,4,5,6,7].every(isDone)],
      ["shield", "navy", "Brave Voice", st.sessions.filter(x => x.kind === "drill").length >= 5],
      ["prep", "navy", "Prepared", st.scripts.length >= 1],
      ["star", "gold", "Clear Speaker", sp.some(x => x.fillers === 0 && x.words >= 40)],
      ["flame", "red", "21-Day Streak", sk.best >= 21],
      ["crown", "gold", "Core Graduate", doneCount() === 30],
    ];
    view.innerHTML = `
      <div class="stats">
        <div class="stat"><div class="v" style="color:#a8262b">${sk.current}${ic("flame", 20)}</div><div class="l">Day streak · best ${sk.best}</div></div>
        <div class="stat"><div class="v">${doneCount()}/30</div><div class="l">Lessons done</div></div>
        <div class="stat"><div class="v">${avg}</div><div class="l">Avg. confidence</div></div>
      </div>
      <div class="card"><div class="h3">Confidence over time</div>${conf.length >= 1 ? `<div class="chart" id="c1"></div>` : `<div class="empty">Finish your first lesson to see your chart.</div>`}</div>
      <div class="card"><div class="h3">Speaking: pace and filler words</div>${sp.length >= 1 ? `<div class="legend"><span><i style="background:#1e4fd8"></i>Words per minute</span><span><i style="background:#d93a3f"></i>Filler words</span></div><div class="chart" id="c2"></div><div class="chart" id="c3" style="margin-top:6px"></div><p class="notice" style="margin-top:8px">Aim for 120–150 words per minute and fewer filler words.</p>` : `<div class="empty">Speak during a lesson or drill to track your pace and filler words.</div>`}</div>
      <div class="card"><div class="h3">30-day calendar</div><div class="cal">${LESSONS.map(l => `<a href="${unlocked(l.day) ? "#/lesson/" + l.day : "#/progress"}" class="${isDone(l.day) ? "d" : l.day === nextDay() ? "now" : ""}" aria-label="Day ${l.day}${isDone(l.day) ? ", done" : ""}">${isDone(l.day) ? ic("check", 15, { stroke: 2.2 }) : l.day}</a>`).join("")}</div></div>
      <div class="card"><div class="h3">Badges</div><div class="medals">${medals.map(([n, t, l, ok]) => `<div class="${ok ? "" : "lk"}">${I.medal(n, { tone: ok ? t : "locked", size: 56 })}<span>${l}</span></div>`).join("")}</div></div>
      ${st.reflections.length ? `<div class="card"><div class="h3">Weekly reflections</div>${st.reflections.map(r => `<div class="fb"><div class="ic">${ic("star", 15)}</div><div><b>Week ${r.week}</b><br>${r.good ? `<span class="muted">Went well:</span> ${esc(r.good)}<br>` : ""}${r.improve ? `<span class="muted">Improve:</span> ${esc(r.improve)}` : ""}</div></div>`).join("")}</div>` : ""}`;
    if (conf.length) lineChart($("#c1"), conf.map(c => ({ x: c.day, y: c.v, lab: `Day ${c.day} · confidence ${c.v}/10` })), { yMax: 10, xMax: 30, color: "#1e4fd8", xLabel: d => "Day " + d, ticks: [0, 5, 10] });
    if (sp.length) {
      const pts = sp.slice(-20);
      const wMax = Math.max(180, ...pts.map(p => p.wpm)); // values under 60 are shown at the bottom of the chart
      lineChart($("#c2"), pts.map((p, i) => ({ x: i + 1, y: p.wpm, lab: `${new Date(p.at).toLocaleDateString()} · ${p.wpm} wpm` })), { yMin: 60, yMax: wMax, xMax: Math.max(pts.length, 2), color: "#1e4fd8", band: [120, 150], ticks: [60, 120, 150], h: 120, xLabel: () => "" });
      const fMax = Math.max(5, ...pts.map(p => p.fillers));
      lineChart($("#c3"), pts.map((p, i) => ({ x: i + 1, y: p.fillers, lab: `${new Date(p.at).toLocaleDateString()} · ${p.fillers} fillers` })), { yMax: fMax, xMax: Math.max(pts.length, 2), color: "#d93a3f", ticks: [0, fMax], h: 90, xLabel: i => i === 1 ? "First" : "Latest", xTicks: [1, Math.max(pts.length, 2)] });
    }
  }
  /* Single-series line chart: 2px line, markers, recessive grid, hover tooltip, last value labeled */
  function lineChart(host, data, { yMin = 0, yMax, xMax, color, ticks = [yMin, yMax], band, h = 160, xLabel = x => x, xTicks } = {}) {
    const W = 340, H = h, m = { l: 30, r: 26, t: 10, b: 22 };
    const x = v => m.l + (xMax <= 1 ? 0 : (v - 1) / (xMax - 1)) * (W - m.l - m.r);
    const y = v => H - m.b - ((Math.max(yMin, Math.min(yMax, v)) - yMin) / (yMax - yMin)) * (H - m.t - m.b);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(data.map(d => d.lab).join("; "))}">`;
    if (band) s += `<rect x="${m.l}" y="${y(band[1])}" width="${W - m.l - m.r}" height="${y(band[0]) - y(band[1])}" fill="#e6f4ec"/>`;
    ticks.forEach(g => s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(g)}" y2="${y(g)}" stroke="#ece6da"/><text x="${m.l - 6}" y="${y(g) + 3.5}" text-anchor="end" font-size="10" fill="#4b5468">${g}</text>`);
    (xTicks || [1, 10, 20, 30].filter(t => t <= xMax)).forEach(t => { const lb = xLabel(t); if (lb !== "") s += `<text x="${x(t)}" y="${H - 6}" text-anchor="middle" font-size="10" fill="#4b5468">${lb}</text>`; });
    if (data.length > 1) s += `<path d="${data.map((d, i) => `${i ? "L" : "M"}${x(d.x).toFixed(1)},${y(d.y).toFixed(1)}`).join("")}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    data.forEach(d => s += `<circle cx="${x(d.x)}" cy="${y(d.y)}" r="4" fill="${color}" stroke="#fff" stroke-width="2"/>`);
    const last = data[data.length - 1];
    s += `<text x="${x(last.x) + 8}" y="${y(last.y) + 4}" font-size="11" font-weight="700" fill="#101828">${last.y}</text>`;
    data.forEach(d => s += `<circle class="hit" cx="${x(d.x)}" cy="${y(d.y)}" r="14" fill="transparent" data-lab="${esc(d.lab)}" style="cursor:pointer"/>`);
    s += "</svg><div class='tt'></div>";
    host.innerHTML = s;
    const tt = $(".tt", host), svg = $("svg", host);
    $$(".hit", host).forEach(c => {
      const show = () => { const k = svg.getBoundingClientRect().width / W; tt.style.left = c.getAttribute("cx") * k + "px"; tt.style.top = c.getAttribute("cy") * k + "px"; tt.textContent = c.dataset.lab; tt.style.opacity = 1; };
      c.addEventListener("mouseenter", show); c.addEventListener("click", show); c.addEventListener("mouseleave", () => tt.style.opacity = 0);
    });
  }

  /* ---------- SETTINGS ---------- */
  function settings() {
    setTab("");
    const st = S.get();
    header({ slim: true, back: "#/today", title: "Settings" });
    view.innerHTML = `
      <div class="card stack">
        <label class="f">Your first name<small>Shown in the greeting. Stays on this phone.</small><input type="text" id="s-name" value="${esc(st.name)}" placeholder="e.g. Maria"></label>
        <label class="f" style="grid-template-columns:1fr auto;align-items:center">Taglish encouragement<small style="grid-column:1">Short cheers like "Kaya mo 'yan!"</small><input type="checkbox" id="s-tg" ${st.taglish ? "checked" : ""} style="width:24px;height:24px;grid-row:1/3;grid-column:2"></label>
      </div>
      <div class="card stack">
        <div class="h3" style="margin:0">Speaker voice</div>
        <label class="f">Voice<small>The voices come from your phone. "Natural", "Premium" or "Enhanced" voices sound the most human.</small><select id="s-voice"><option value="">Best on this device</option></select></label>
        <label class="f">Speed<select id="s-rate"><option value="0.85">Slower (for practice)</option><option value="1">Normal</option><option value="1.1">A little faster</option></select></label>
        <button class="btn ghost block sm" id="s-vtest">${ic("speaker", 16)} Test the voice</button>
        <p class="notice" style="margin:0" id="s-vtip"></p>
      </div>
      <div class="card stack">
        <label class="f">AI Deep check server<small>Optional, online. Paste the address from your LeadTalk server setup. Leave empty to turn it off.</small><input type="url" id="s-ai" value="${esc(st.aiUrl)}" placeholder="https://leadtalk-check.your-name.workers.dev" inputmode="url" autocomplete="off"></label>
        <p class="notice" style="margin:0">With Deep check on, the text you check is sent to the server and to Anthropic (Claude) for checking, and isn't saved there. Everything else stays on this device.</p>
      </div>
      <div class="card stack">
        <label class="f" style="grid-template-columns:1fr auto;align-items:center">Unlock all lessons<small style="grid-column:1">Open every Core and Grammar lesson now, to explore or test. Your progress is kept.</small><input type="checkbox" id="s-ul" ${st.unlockAll ? "checked" : ""} style="width:24px;height:24px;grid-row:1/3;grid-column:2"></label>
      </div>
      <div class="card stack">
        <div class="h3" style="margin:0">Daily reminder</div>
        <label class="f">Reminder time<input type="time" id="s-time" value="${esc(st.reminder)}"></label>
        <button class="btn block sm" id="s-ics">${ic("today", 16)} Add reminder to my calendar</button>
        <p class="notice" style="margin:0">This downloads a calendar file. Open it to add a daily 15-minute "LeadTalk practice" event with an alert to your phone calendar, Outlook or Google Calendar.</p>
      </div>
      <div class="card stack">
        <div class="h3" style="margin:0">Your data</div>
        <p class="notice" style="margin:0">Your progress, notes and scripts are saved <b>only on this device</b>. LeadTalk PH has no account and stores no audio. When you use speech feedback in Chrome or Edge, the browser sends the sound to Google's or Microsoft's speech service to turn it into text. Safari may do this on the phone or send it to Apple.</p>
        <button class="btn ghost block sm" id="s-exp">Download backup</button>
        <label class="btn ghost block sm" style="cursor:pointer">Restore from backup<input type="file" id="s-imp" accept=".json,application/json" hidden></label>
        <button class="linkbtn" id="s-reset" style="color:#a8262b">Reset all progress</button>
      </div>
      <p class="notice">LeadTalk PH · MVP v${C.version} · Core track + Grammar (free)</p>`;
    $("#s-name").oninput = e => S.set("name", e.target.value.trim().slice(0, 30));
    $("#s-tg").onchange = e => S.set("taglish", e.target.checked);
    $("#s-ai").onchange = e => {
      const v = e.target.value.trim();
      if (v && !/^https:\/\/[^\s/$.?#].[^\s]*$/i.test(v) && !/^http:\/\/localhost(:\d+)?/i.test(v)) { toast("Use an https:// address.", "bulb"); return; }
      S.set("aiUrl", v); toast(v ? "AI Deep check is on" : "AI Deep check is off");
    };
    const fillVoices = () => {
      const sel = $("#s-voice"); if (!sel) return;
      const ok = F.voices().filter(v => F.voiceScore(v) > -1000), cur = S.get().voice;
      // When human-sounding voices exist, hide the robotic ones (keep the current choice visible)
      const human = ok.filter(v => F.voiceScore(v) >= 80);
      const all = human.length >= 2 ? ok.filter(v => F.voiceScore(v) >= 80 || v.name === cur).slice(0, 30) : ok.slice(0, 30);
      const REG = { US: "American", GB: "British", AU: "Australian", CA: "Canadian", PH: "Philippine", IN: "Indian", IE: "Irish", NZ: "New Zealand", SG: "Singapore", ZA: "South African" };
      const label = v => { const nat = /Natural|Neural|Online|Premium|Enhanced/i.test(v.name);
        const n = v.name.replace(/^(Microsoft|Google|Apple)\s+/, "").replace(/\s*-\s*English.*$/, "").replace(/\s*\((Natural|Premium|Enhanced)\)/i, "").replace(/\s+Online\b/g, "").trim();
        const r = (v.lang.split(/[-_]/)[1] || "").toUpperCase();
        return `${n || v.name} · ${REG[r] || r || "English"}${nat ? " · natural" : ""}`; };
      sel.innerHTML = `<option value="">Automatic${all[0] ? " · " + esc(label(all[0]).split(" · ")[0]) : ""}</option>` + all.map(v => `<option value="${esc(v.name)}" ${v.name === cur ? "selected" : ""}>${esc(label(v))}</option>`).join("");
      const best = all[0], great = best && /Natural|Neural|Online|Premium|Enhanced|Google|network/i.test(best.name);
      $("#s-vtip").innerHTML = !all.length ? "No English voice found on this device. Add one in your phone's settings."
        : great ? "Tip: shorter sentences and a normal speed sound the most natural."
        : /iPhone|iPad|Mac/i.test(navigator.userAgent) ? "For a more human voice on iPhone/iPad: <b>Settings → Accessibility → Spoken Content → Voices → English</b>, download a <b>Premium</b> or <b>Enhanced</b> voice (e.g. Ava or Zoe), then pick it here."
        : /Android/i.test(navigator.userAgent) ? "For a more human voice on Android: <b>Settings → Text-to-speech → Google</b> → install voice data for <b>English (US)</b>, then pick a Google voice here."
        : "For the most natural voices on a computer, open LeadTalk in <b>Microsoft Edge</b> (it has free \"Natural\" voices), or in Chrome for Google voices.";
    };
    fillVoices(); if ("speechSynthesis" in window) speechSynthesis.onvoiceschanged = fillVoices;
    $("#s-rate").value = String(S.get().voiceRate || 1);
    $("#s-voice").onchange = e => { S.set("voice", e.target.value); F.say("Hi! This is how I'll sound in your lessons."); };
    $("#s-rate").onchange = e => { S.set("voiceRate", Number(e.target.value) || 1); F.say("Hi! This is how I'll sound in your lessons."); };
    $("#s-vtest").onclick = () => { if (!F.say("Good morning, everyone. Quick update: testing is eighty percent done, and we are on track for Friday.")) toast("Audio isn't available on this browser.", "speaker"); };
    $("#s-ul").onchange = e => { S.set("unlockAll", e.target.checked); toast(e.target.checked ? "All lessons unlocked" : "Lessons follow the plan again"); };
    $("#s-time").onchange = e => S.set("reminder", e.target.value || "07:00");
    $("#s-ics").onclick = () => download("leadtalk-daily-reminder.ics", ics(S.get().reminder), "text/calendar");
    $("#s-exp").onclick = () => download(`leadtalk-backup-${S.dayKey()}.json`, S.exportJSON(), "application/json");
    $("#s-imp").onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { try { S.importJSON(t); toast("Backup restored"); location.hash = "#/progress"; } catch (err) { toast(err.message || "Couldn't read that file", "bulb"); } }); };
    $("#s-reset").onclick = () => { if (confirm("Delete all your progress, notes and scripts on this device? This can't be undone.")) { S.reset(); toast("Progress reset"); location.hash = "#/today"; } };
  }
  function download(name, text, type) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function ics(time) {
    const [hh, mm] = (time || "07:00").split(":");
    const d = new Date(); d.setDate(d.getDate() + 1);
    const ds = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    const end = new Date(2000, 0, 1, +hh, +mm + 15);
    const url = location.href.split("#")[0];
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//LeadTalk PH//Daily Reminder//EN", "CALSCALE:GREGORIAN",
      "BEGIN:VTIMEZONE", "TZID:Asia/Manila", "BEGIN:STANDARD", "DTSTART:19700101T000000", "TZOFFSETFROM:+0800", "TZOFFSETTO:+0800", "TZNAME:PHT", "END:STANDARD", "END:VTIMEZONE",
      "BEGIN:VEVENT", `UID:leadtalk-daily-${stamp}@leadtalk.ph`, `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Asia/Manila:${ds}T${hh}${mm}00`, `DTEND;TZID=Asia/Manila:${ds}T${String(end.getHours()).padStart(2, "0")}${String(end.getMinutes()).padStart(2, "0")}00`,
      "RRULE:FREQ=DAILY", "SUMMARY:LeadTalk practice (15 min)", `DESCRIPTION:Your daily English confidence session. Open the app: ${url}`, `URL:${url}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Time for your LeadTalk practice!", "TRIGGER:PT0M", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  }

  /* ---------- GRAMMAR LESSON: Learn → Quiz → Practice → Finish ---------- */
  function grammarLesson(id) {
    const i = GL.findIndex(l => l.id === id), L = GL[i];
    if (!L || !gUnlocked(i)) { location.hash = "#/plan/grammar"; return; }
    setTab("plan");
    header({ slim: true, back: "#/plan/grammar", title: `Grammar ${i + 1} · ${esc(L.title)}` });
    let step = 0, qi = 0, score = 0, answered = false;
    const steps = ["Learn", "Quiz", "Practice", "Finish"];
    const draftKey = `lt.gdraft.${L.id}`;
    function render() {
      const dots = steps.map((_, k) => `<i class="${k <= step ? "on" : ""}"></i>`).join("");
      const head = t => `<div class="flow-head"><div class="h3" style="margin:0">${t}</div><div class="flow-dots">${dots}</div></div>`;
      let body = "";
      if (step === 0) body = `
        <div class="card">${head("1 · The rule")}
          <p style="margin:0 0 4px;line-height:1.5">${esc(L.why)}</p>
          <div class="rules">${L.rules.map((r, k) => `<div><b>${k + 1}</b><div><strong>${esc(r.t)}</strong><span>${esc(r.ex)}</span></div></div>`).join("")}</div>
          <div class="tip"><b>${ic("flag", 16)} Why it's tricky for Filipinos</b><p>${esc(L.filipino)}</p></div>
          <div class="h3" style="margin-top:14px">Wrong → right</div>
          ${L.examples.map(e => `<div class="pair"><div class="bad">${ic("cross", 15)} <span>${esc(e.bad)}</span></div><div class="good">${ic("check", 15)} <span>${esc(e.good)}</span><button class="pbtn" data-say="${esc(e.good)}" aria-label="Listen">${ic("speaker", 16)}</button></div>${e.note ? `<small>${esc(e.note)}</small>` : ""}</div>`).join("")}
        </div>`;
      if (step === 1) {
        const q = L.quiz[qi];
        body = `<div class="card">${head(`2 · Quiz · ${qi + 1} of ${L.quiz.length}`)}
          <p class="quiz-q">${esc(q.q).replace("___", '<span class="blank">___</span>')}</p>
          <div class="opts" id="opts">${q.o.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join("")}</div>
          <div id="qfb"></div></div>`;
      }
      if (step === 2) body = `
        <div class="card">${head("3 · Write, check, then say it")}
          <label class="f">${esc(L.practice)}<small>The checker looks at your sentences as you type.</small>
          <textarea id="gdraft" placeholder="Write your sentences here…">${esc(localStorage.getItem(draftKey) || "")}</textarea></label>
          <div id="gchk" style="margin-top:6px"></div></div>
        <div id="spk"></div><div id="res"></div>`;
      if (step === 3) body = `
        <div class="card" style="text-align:center">
          <div style="display:grid;justify-items:center;margin:4px 0 10px">${I.medal("target", { tone: score >= L.quiz.length - 1 ? "gold" : "navy", size: 72 })}</div>
          <div class="h3" style="margin:0">Quiz score: ${score} of ${L.quiz.length}</div>
          <p class="muted" style="line-height:1.5">${score === L.quiz.length ? cheer("Perfect! Galing!") : score >= L.quiz.length - 2 ? "Great work. Review the ones you missed tomorrow." : "Good start. Do this lesson again tomorrow. Repetition builds the habit."}</p>
          <div class="notice" style="text-align:left">${ic("bulb", 14)} In meetings, don't stop to fix grammar. Speak, then check your notes later with <a href="#/check">Check my sentence</a>.</div>
          <button class="btn yellow block" id="finish" style="margin-top:14px">${ic("check", 18)} Finish lesson</button>
          <button class="linkbtn" id="again" style="margin-top:6px">Retake the quiz</button></div>`;
      const nav = step < 3 && step !== 1 ? `<div class="row">${step > 0 ? `<button class="btn ghost sm" id="prev">Back</button>` : "<span></span>"}<button class="btn sm" id="next">${step === 0 ? "Start quiz" : "Continue"} ${ic("arrow", 16)}</button></div>` : "";
      view.innerHTML = body + nav;
      if (step === 1) {
        const q = L.quiz[qi]; answered = false;
        $("#opts").onclick = e => {
          const b = e.target.closest(".opt"); if (!b || answered) return; answered = true;
          const k = +b.dataset.k, right = k === q.a; if (right) score++;
          $$(".opt").forEach((x, j) => { x.disabled = true; if (j === q.a) x.classList.add("right"); else if (j === k) x.classList.add("wrong"); });
          const full = q.q.replace("___", q.o[q.a]);
          $("#qfb").innerHTML = `<div class="fb ${right ? "ok" : ""}" style="margin-top:12px"><div class="ic">${ic(right ? "check" : "bulb", 16)}</div><div><b>${right ? "Correct!" : "Not quite."}</b> ${esc(q.why)}<br><span class="muted">${esc(full)}</span> <button class="linkbtn" data-say="${esc(full)}" style="padding:0" aria-label="Listen">${ic("speaker", 14)}</button></div></div>
            <button class="btn sm block" id="qn" style="margin-top:12px">${qi + 1 < L.quiz.length ? "Next question" : "Go to practice"} ${ic("arrow", 16)}</button>`;
          $("#qn").onclick = () => { if (qi + 1 < L.quiz.length) qi++; else step++; render(); scrollTo(0, 0); };
        };
      }
      if (step === 2) {
        const a = $("#gdraft"); a.addEventListener("input", () => localStorage.setItem(draftKey, a.value));
        liveCheck(a, $("#gchk"));
        speaker($("#spk"), { prompt: L.speak.prompt, sec: L.speak.sec, kind: "grammar", ref: L.id, onDone: (an, t, el) => { $("#res").innerHTML = resultCard(an, t, el); } });
      }
      if (step === 3) {
        $("#finish").onclick = () => { S.completeGrammar(L.id, score, L.quiz.length); confetti(); toast(cheer("Grammar lesson done. Kaya mo 'yan!")); setTimeout(() => location.hash = "#/plan/grammar", 900); };
        $("#again").onclick = () => { step = 1; qi = 0; score = 0; render(); scrollTo(0, 0); };
      }
      $("#prev") && ($("#prev").onclick = () => { step--; if (step === 1) { qi = 0; score = 0; } render(); scrollTo(0, 0); });
      $("#next") && ($("#next").onclick = () => { step++; render(); scrollTo(0, 0); });
    }
    render();
  }

  /* ---------- CHECK MY SENTENCE ---------- */
  function check() {
    setTab("");
    header({ slim: true, back: "#/today", title: "Check my sentence" });
    view.innerHTML = `<div class="card">
        <label class="f">Type or paste what you want to say or write<small>An email, a chat message, or your meeting script. It stays on your phone.</small>
        <textarea id="ck" style="min-height:130px" placeholder="e.g. My manager approve the budget and the files is ready.">${esc(sessionStorage.getItem("lt.check") || "")}</textarea></label>
        <div id="ckout" style="margin-top:6px"></div>
      </div>
      ${S.get().aiUrl ? `<div class="card ai-card">
        <div class="row"><div class="h3" style="margin:0">${ic("bolt", 16)} AI Deep check</div><span class="chip blue">Online</span></div>
        <p class="muted" style="margin:8px 0 12px;font-size:.9rem;line-height:1.45">Finds the mistakes rules can't see, like tense, word choice and meaning, and shows a more natural way to say it.</p>
        <button class="btn yellow block" id="ai-go">${ic("bolt", 18)} Deep check with AI</button>
        <div id="aiout"></div>
      </div>` : ""}
      <div class="notice">This checker works offline. It finds spelling mistakes and common grammar patterns: capital I, a/an, subject–verb agreement, is/are, has/have, does/do, there is/are, tense with time words (yesterday, tomorrow, since), their/there, its/it's, your/you're, then/than, word order in questions, plus Filipino-English Smart Fix phrases. It can't catch everything. For a full check, use the "Correct my script" prompt in Phrases → Practice with AI.</div>
      <a class="linkbtn" href="#/plan/grammar" style="margin-top:8px">${ic("plan", 16)} Grammar lessons</a>`;
    const a = $("#ck"); a.addEventListener("input", () => sessionStorage.setItem("lt.check", a.value));
    liveCheck(a, $("#ckout"));
    const go = $("#ai-go"); if (go) go.onclick = () => runDeep(a, $("#aiout"), go);
  }
  function deviceId() {
    let d = localStorage.getItem("lt.device");
    if (!d) { d = "d" + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem("lt.device", d); }
    return d;
  }
  async function runDeep(area, out, btn) {
    const t = area.value.trim();
    if (!t) { toast("Type a sentence first.", "bulb"); return; }
    if (!S.get().aiConsent) {
      out.innerHTML = `<div class="notice" style="margin-top:12px"><b>Before your first Deep check:</b> your text is sent to the LeadTalk server and to Anthropic (the maker of Claude) to be checked. It isn't saved there. Don't paste passwords, client names or confidential company data.
        <div class="row" style="margin-top:10px;gap:8px"><button class="btn sm" id="ai-ok">I understand</button><button class="linkbtn" id="ai-no">Not now</button></div></div>`;
      $("#ai-ok").onclick = () => { S.set("aiConsent", true); runDeep(area, out, btn); };
      $("#ai-no").onclick = () => { out.innerHTML = ""; };
      return;
    }
    btn.disabled = true; btn.innerHTML = `${ic("bolt", 18)} Checking…`;
    out.innerHTML = `<p class="muted" style="margin:12px 0 0;font-size:.9rem">Coach is reading your text…</p>`;
    try {
      const r = await F.deepCheck(t, S.get().aiUrl, deviceId());
      const row = (label, txt) => `<div class="ai-row"><small>${label}</small><p>${esc(txt)}</p><button class="pbtn" data-say="${esc(txt)}" aria-label="Listen">${ic("speaker", 16)}</button></div>`;
      out.innerHTML = (r.ok && !r.mistakes.length ? `<div class="fb ok" style="margin-top:12px"><div class="ic">${ic("check", 16)}</div><div><b>Looks correct.</b> ${cheer("Galing!")}</div></div>` : "") +
        (r.corrected && r.corrected.trim() !== t ? row("Corrected", r.corrected) : "") +
        (r.natural && r.natural.trim() !== (r.corrected || "").trim() ? row("More natural", r.natural) : "") +
        r.mistakes.slice(0, 5).map(m => `<div class="fix ai"><span class="kind">AI coach</span>${m.quote ? `<q>${esc(m.quote)}</q>` : ""}${m.rule ? ` <b>${esc(m.rule)}</b>` : ""}<br>${esc(m.explain_simple || "")}${m.fix ? `<span class="better">Try: ${esc(m.fix)}</span>` : ""}</div>`).join("") +
        `<p class="notice" style="margin-top:10px">AI can make mistakes too. If something looks wrong, trust the rule and ask your coach.</p>`;
    } catch (e) {
      out.innerHTML = `<div class="fb" style="margin-top:12px"><div class="ic">${ic("bulb", 16)}</div><div>${esc(e.message)} <span class="muted">The offline checker above still works.</span></div></div>`;
    } finally { btn.disabled = false; btn.innerHTML = `${ic("bolt", 18)} Deep check with AI`; }
  }

  /* ---------- Router ---------- */
  function route() {
    const [, r, p] = (location.hash || "#/today").split("/");
    F.stopSpeaking();
    ({ today, lesson: () => lesson(p), grammar: () => grammarLesson(p), check, drill, plan: () => plan(p), prep: () => prep(p), phrases, progress, settings, reflect: () => reflect(p) }[r] || today)();
    view.focus({ preventScroll: true });
    if (!["prep"].includes(r) || !p) scrollTo(0, 0);
  }
  $$(".tabs [data-icon]").forEach(el => el.innerHTML = ic(el.dataset.icon, 22));
  F.loadWords(); // spelling word list (about 300 KB compressed), cached for offline use
  addEventListener("hashchange", route);
  route();
})();
