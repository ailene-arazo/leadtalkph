/* LeadTalk PH: local progress store
   Everything is saved on this device only (localStorage). Nothing is sent to a server.
   It can be exported and imported as a JSON file to move to another device. */
window.LTS = (function () {
  const KEY = "leadtalk.v1";
  const blank = () => ({
    v: 1,
    created: new Date().toISOString(),
    name: "",
    reminder: "07:00",
    taglish: true,
    completed: {},       // { "core-1": { at: ISO, conf: 7, wpm, fillers, words, sec } }
    sessions: [],        // every speaking attempt: { at, kind: "lesson"|"drill"|"prep", ref, wpm, fillers, words, sec }
    drills: {},          // { "YYYY-MM-DD": { type, scenario, level, done, conf } }
    drillScore: {},      // { drillTypeId: { n, conf } } for spaced repetition
    scripts: [],         // saved meeting scripts
    reflections: [],     // { at, week, good, improve }
    activeDays: [],      // ["YYYY-MM-DD"]
    favPhrases: [],
    aiUrl: "",           // AI Deep check server address (empty = off)
    aiConsent: false,    // user agreed that Deep check sends text to the server
    unlockAll: false,    // test / free-explore mode: every lesson is open
    grammar: {},         // { lessonId: { at, score, total } }
    voice: "",           // chosen speaker voice name ("" = best one on this device)
    voiceRate: 1,        // speaker speed: 0.85 slower, 1 normal, 1.1 faster
  });
  let s;
  try { s = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { s = blank(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { console.warn("save failed", e); } };

  const dayKey = (d = new Date()) => {
    const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return z.toISOString().slice(0, 10);
  };
  function markActive(d = new Date()) {
    const k = dayKey(d);
    if (!s.activeDays.includes(k)) { s.activeDays.push(k); s.activeDays.sort(); }
  }
  function streak() {
    const set = new Set(s.activeDays);
    let cur = 0;
    const d = new Date();
    // A streak stays alive until the end of today, even if today isn't done yet
    if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
    while (set.has(dayKey(d))) { cur++; d.setDate(d.getDate() - 1); }
    let best = 0, run = 0, prev = null;
    s.activeDays.forEach(k => {
      const t = new Date(k + "T00:00:00");
      run = prev && (t - prev) / 864e5 === 1 ? run + 1 : 1;
      best = Math.max(best, run); prev = t;
    });
    return { current: cur, best: Math.max(best, cur), today: set.has(dayKey()) };
  }

  return {
    get: () => s,
    save,
    dayKey,
    streak,
    set(k, v) { s[k] = v; save(); },
    completeLesson(id, data) {
      s.completed[id] = Object.assign({ at: new Date().toISOString() }, data);
      markActive(); save();
    },
    addSession(x) { s.sessions.push(Object.assign({ at: new Date().toISOString() }, x)); markActive(); save(); },
    setDrill(key, d) { s.drills[key] = d; save(); },
    completeDrill(key, conf) {
      const d = s.drills[key]; if (!d) return;
      d.done = true; d.conf = conf;
      const sc = s.drillScore[d.type] || { n: 0, conf: 0 };
      sc.conf = (sc.conf * sc.n + conf) / (sc.n + 1); sc.n++;
      s.drillScore[d.type] = sc;
      markActive(); save();
    },
    saveScript(sc) {
      sc.id = sc.id || "s" + Date.now();
      sc.updated = new Date().toISOString();
      const i = s.scripts.findIndex(x => x.id === sc.id);
      if (i >= 0) s.scripts[i] = sc; else s.scripts.unshift(sc);
      save(); return sc.id;
    },
    completeGrammar(id, score, total) {
      const prev = s.grammar[id];
      s.grammar[id] = { at: new Date().toISOString(), score: Math.max(score, prev?.score || 0), total };
      markActive(); save();
    },
    deleteScript(id) { s.scripts = s.scripts.filter(x => x.id !== id); save(); },
    addReflection(r) { s.reflections.unshift(Object.assign({ at: new Date().toISOString() }, r)); save(); },
    toggleFav(p) { const i = s.favPhrases.indexOf(p); i >= 0 ? s.favPhrases.splice(i, 1) : s.favPhrases.push(p); save(); },
    exportJSON() { return JSON.stringify(s, null, 2); },
    importJSON(txt) {
      const o = JSON.parse(txt);
      if (!o || o.v !== 1 || typeof o.completed !== "object") throw new Error("Not a LeadTalk PH backup file.");
      s = Object.assign(blank(), o); save();
    },
    reset() { s = blank(); save(); },
  };
})();
