/* LeadTalk PH: speaking feedback engine
   - Speech-to-text through the browser's Web Speech API (Chrome and Edge on Android/desktop, Safari on iOS 14.5+)
   - Analysis: words per minute, filler words, how long you spoke, Smart Fix tips
   - The app itself stores no audio. In Chrome and Edge, though, the browser sends the
     sound to its own speech service (Google or Microsoft) to turn it into text.
     The settings explain this. Only the text transcript is saved on the device. */
window.LTF = (function () {
  const C = () => window.LT_CONTENT;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  function supported() { return !!SR; }

  /* Start listening. Callbacks: onText(fullText, isFinal), onEnd(fullText), onError(code) */
  function listen({ onText, onEnd, onError, lang = "en-PH" } = {}) {
    if (!SR) { onError && onError("unsupported"); return null; }
    const rec = new SR();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    let finalText = "", stopped = false;
    rec.onresult = e => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript + " ";
        else interim += r[0].transcript;
      }
      onText && onText((finalText + interim).trim(), !interim);
    };
    rec.onerror = e => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      // Permission and service errors are permanent: don't keep restarting
      if (["not-allowed", "service-not-allowed", "audio-capture", "network", "language-not-supported"].includes(e.error)) stopped = true;
      onError && onError(e.error);
    };
    // Some browsers stop after a silence: restart until the user presses Stop
    rec.onend = () => { if (!stopped) { try { rec.start(); } catch (_) { finish(); } } else finish(); };
    let ended = false;
    function finish() { if (ended) return; ended = true; onEnd && onEnd(finalText.trim()); }
    try { rec.start(); } catch (e) { onError && onError("start"); return null; }
    return { stop() { stopped = true; try { rec.stop(); } catch (_) { finish(); } } };
  }

  function words(text) { return (text.toLowerCase().match(/[a-z']+/g) || []); }

  function countFillers(text) {
    const t = " " + text.toLowerCase().replace(/[^a-z' ]/g, " ").replace(/\s+/g, " ") + " ";
    const found = {};
    C().fillers.forEach(f => {
      const re = new RegExp(" " + f.replace(/ /g, " ") + "(?= )", "g");
      const n = (t.match(re) || []).length;
      if (n) found[f] = n;
    });
    // "like" and "actually" are often used correctly: only count them when they're repeated
    ["like", "actually", "basically"].forEach(w => { if (found[w] && found[w] < 2) delete found[w]; });
    const total = Object.values(found).reduce((a, b) => a + b, 0);
    return { total, found };
  }

  function smartFix(text, max = 3) {
    const tips = [];
    for (const r of C().smartFix) {
      if (tips.length >= max) break;
      const m = text.match(r.re);
      if (m && (!r.check || r.check(text))) tips.push({ id: r.id, quote: m[0], tip: r.tip, better: r.better });
    }
    return tips;
  }

  /* ---------- Grammar check: subject–verb agreement (rule-based, no AI) ----------
     Catches the most common patterns only. Each hit gives the quote, a short rule and a corrected version. */
  const IRREG_S = { have: "has", do: "does", go: "goes", be: "is" };
  const IRREG_B = { has: "have", does: "do", goes: "go", is: "are", was: "were" };
  function addS(v) {
    const l = v.toLowerCase();
    if (IRREG_S[l]) return IRREG_S[l];
    if (/(s|sh|ch|x|z|o)$/.test(l)) return v + "es";
    if (/[^aeiou]y$/.test(l)) return v.slice(0, -1) + "ies";
    return v + "s";
  }
  function baseOf(v) {
    const l = v.toLowerCase();
    if (IRREG_B[l]) return IRREG_B[l];
    if (/ies$/.test(l)) return v.slice(0, -3) + "y";
    if (/(ss|sh|ch|x|z|o)es$/.test(l)) return v.slice(0, -2);
    return v.replace(/s$/i, "");
  }
  const PAST_BASE = { sent: "send", went: "go", came: "come", saw: "see", made: "make", told: "tell", knew: "know", got: "get", took: "take", gave: "give", wrote: "write", did: "do", had: "have", was: "be", found: "find", said: "say", thought: "think", forgot: "forget", left: "leave", paid: "pay", bought: "buy" };
  // Common work verbs (base form). Kept to a known list so the checker doesn't guess about nouns.
  const VB = "want|need|work|go|have|do|manage|approve|send|check|know|like|say|think|handle|lead|make|take|give|show|use|ask|come|get|look|seem|agree|understand|prefer|expect|plan|test|review|report|attend|join|call|email|update|support|own|run|follow|request|require|try|finish|start|help|create|build|fix|write|read|prepare|share|feel|mean|believe|remember|forget|keep|leave|stay|travel|live|meet";
  const VBS = VB.split("|").map(addS).join("|");
  const SING = "he|she|it|everyone|everybody|someone|somebody|nobody|no one|anyone|this|that|my (?:manager|boss|lead|team lead|director|client|team|colleague|supervisor)|the (?:client|team|system|vendor|manager|director|report|project|company|customer|server|app|tool|process|boss|lead)|each \\w+|every \\w+|one of the \\w+";
  const NO_AGREE_BEFORE = /\b(does|did|doesn't|didn't|can|can't|cannot|will|won't|would|should|could|may|might|must|let|make|makes|help|helps|to|and|or|have|has|had|see|saw|hear|watch|if)\s*$/i;
  const before = (text, idx) => text.slice(Math.max(0, idx - 24), idx);
  const NOT_NAME = /^(The|A|An|This|That|These|Those|Our|My|Your|Their|His|Her|Its|Quick|Every|Each|Some|Any|All|Most|No|Many|Few|Several|Both|Another|Other|Such|New|Old|Main|Final|First|Last|Weekly|Daily|Monthly|Status|Team|Project|Client|I|Please|Pls|Let|Kindly|Also|Then|So|And|But|Or|Today|Yesterday|Tomorrow|Just|We|They|You|Can|Could|Will|Would|Should|Do|Did|Does|If|When|Why|What|How|Where|Who|Maybe|Ok|Okay|Thanks|Thank|Hi|Hello|Yes|No|Now|First|Next|Finally|Here|There|Every|Each|Always|Never|Usually|Sometimes|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December)$/;
  const GRAMMAR = [
    { id: "name-s", re: new RegExp(`\\b([A-Z][a-z]{2,})\\s+(${VB})\\b`, "g"),
      ok: (m, t, i) => /(^|[.!?,;:]\s*)$/.test(t.slice(0, i)) && !NOT_NAME.test(m[1]) && !/(s|people|team|staff)$/i.test(m[1]) && !/^\s*['‘’"]/.test(t.slice(i + m[0].length)) && !/['‘’"]\s*$/.test(t.slice(0, i)) && !new RegExp(`^(${VB}|${VBS})$`, "i").test(m[1]) && !/^\s+(and|or|is|are|was|were|has|have)\b/i.test(t.slice(i + m[0].length)),
      tip: "One person (a name like Mark or Ana) → add -s to the verb.",
      fix: m => `${m[1]} ${addS(m[2])}` },
    { id: "and-is", re: /\b([A-Z][a-z]+|(?:[Mm]y|[Tt]he|[Oo]ur) \w+(?: \w+)?) and (I|[A-Z][a-z]+|my \w+|the \w+) (is|was|has)\b/g,
      ok: (m, t, i) => /(^|[.!?,;:]\s*)$/.test(t.slice(0, i)),
      tip: "Two people or things joined by 'and' = they → are, were, have.",
      fix: m => `${m[1]} and ${m[2]} ${({ is: "are", was: "were", has: "have" })[m[3]]}` },
    { id: "sva-s", re: new RegExp(`\\b(${SING})\\s+(${VB})\\b`, "gi"),
      ok: (m, t, i) => !NO_AGREE_BEFORE.test(before(t, i)) && !/^(this|that)$/i.test(m[1]) && !/^\s+(and|or|is|are|was|were|has|have|on|of|for|to|in|at|with|from|cycle|cycles|results|report|reports|plan|plans|team|teams|update|updates|case|cases|file|files|data|tickets|ticket)\b/i.test(t.slice(i + m[0].length)) && !/^(the|my|every|each) \w+ (test|update|report|plan|review|call|check|work|support|request|run)$/i.test(m[0]) && !/\b(quick|status|weekly|daily|the|a|an|this|that|your|our|my)\s*$/i.test(before(t, i)) || /^(he|she|it|everyone|everybody|someone|somebody|nobody|no one|anyone)$/i.test(m[1]) && !NO_AGREE_BEFORE.test(before(t, i)),
      tip: "One person or thing (he, she, it, my manager, the client) → add -s to the verb.",
      fix: m => `${m[1]} ${addS(m[2])}` },
    { id: "sva-no-s", re: new RegExp(`\\b(I|you|we|they|people|our (?:\\w+s)|the (?:\\w+s))\\s+(${VBS})\\b`, "gi"),
      ok: (m, t, i) => !/s's$|ss$|news$|status$|process$|business$|analysis$/i.test(m[1]) && !NO_AGREE_BEFORE.test(before(t, i)) && !/\bof\s*$/i.test(before(t, i)),
      tip: "I, you, we, they, or many people → no -s on the verb.",
      fix: m => `${m[1]} ${baseOf(m[2])}` },
    { id: "be-plural", re: /\b(he|she|it|everyone|everybody|nobody|someone|the (?:client|team|system|vendor|manager|report|project|deadline|file|server|timeline|meeting|budget|feedback|information|news|plan|list|number|status|cost))\s+(are|were|have|don't|aren't|weren't|haven't)\b/gi,
      ok: (m, t, i) => !/\b(if|wish)\s*$/i.test(before(t, i)),
      tip: "He, she, it, everyone, or one thing → is, was, has, doesn't.",
      fix: m => `${m[1]} ${({ are: "is", were: "was", have: "has", "don't": "doesn't", "aren't": "isn't", "weren't": "wasn't", "haven't": "hasn't" })[m[2].toLowerCase()]}` },
    { id: "be-singular", ok: (m, t, i) => !/\b(from|to|for|with|tell|give|show|ask|of)\s*$/i.test(before(t, i)) && !/\b(one|each|every|none|status|quality|list|number|cost|result|owner) of\s*(the|our|my|all)?\s*$/i.test(before(t, i)),
      re: /\b(you|we|they|people|the (?:files|reports|servers|results|tickets|users|clients|developers|testers|members|requirements|issues|risks|tasks))\s+(is|was|has|doesn't|isn't|wasn't|hasn't)\b/gi,
      tip: "You, we, they, or many things → are, were, have, don't.",
      fix: m => `${m[1]} ${({ is: "are", was: "were", has: "have", "doesn't": "don't", "isn't": "aren't", "wasn't": "weren't", "hasn't": "haven't" })[m[2].toLowerCase()]}` },
    { id: "i-is", re: /\b(I)\s+(is|are|has|does|doesn't)\b/g,
      ok: (m, t, i) => !/\b(and|or)\s*$/i.test(before(t, i)),
      tip: "With I: I am, I have, I do, I don't.",
      fix: m => `I ${({ is: "am", are: "am", has: "have", does: "do", "doesn't": "don't" })[m[2]]}` },
    { id: "does-base", re: new RegExp(`\\b(does|doesn't|did|didn't|do|don't)\\s+((?:he|she|it|you|we|they|I|the \\w+)\\s+)?(${VBS}|${Object.keys(PAST_BASE).join("|")})\\b`, "gi"),
      ok: m => !(m[3].toLowerCase() === "has" && /^(do|don't)$/i.test(m[1]) && !m[2]),
      tip: "After do, does, did, don't, doesn't or didn't → use the base verb (no -s, no past form).",
      fix: m => `${m[1]} ${m[2] || ""}${PAST_BASE[m[3].toLowerCase()] || baseOf(m[3])}` },
    { id: "there-is-many", re: /\b(there(?:'s| is| was))\s+(many|several|a few|two|three|four|five|six|seven|eight|nine|ten|[2-9]|\d{2,})\b/gi,
      tip: "There is + one thing. There are + many things.",
      fix: m => `${/was/i.test(m[1]) ? "there were" : "there are"} ${m[2]}` },
    { id: "there-are-one", re: /\b(there (?:are|were))\s+(a|an|one)\b(?!\s+(lot|number|few|couple|bunch|series|total))/gi,
      tip: "There is + one thing. There are + many things.",
      fix: m => `${/were/i.test(m[1]) ? "there was" : "there is"} ${m[2]}` },
    { id: "one-of", re: /\b(one of (?:the|our|my|your|their) \w+)\s+(are|were|have|don't)\b/gi,
      tip: "'One of the …' is about one thing → is, was, has, doesn't.",
      fix: m => `${m[1]} ${({ are: "is", were: "was", have: "has", "don't": "doesn't" })[m[2].toLowerCase()]}` },
    { id: "of-phrase", re: /\b(the (?:list|number|status|quality|cost|price|result|purpose|goal|scope|timeline|owner|size|volume) of (?:the |our |my |all )?[a-z]+s)\s+(are|were|have)\b/gi,
      tip: "Find the main noun before 'of'. 'The list of tasks' → the list → is.",
      fix: m => `${m[1]} ${({ are: "is", were: "was", have: "has" })[m[2].toLowerCase()]}` },
    { id: "people-is", re: /\b(people)\s+(is|was|has)\b/gi,
      tip: "'People' is plural → are, were, have.",
      fix: m => `${m[1]} ${({ is: "are", was: "were", has: "have" })[m[2].toLowerCase()]}` },
    { id: "missing-be", re: /\b(the|my|our|your) (report|file|files|project|system|server|deadline|budget|plan|document|presentation|demo|release|build|team|meeting|proposal|invoice) (ready|late|delayed|on track|done|finished|complete|okay|ok|available)\b/gi,
      ok: (m, t, i) => !/\b(get|got|have|has|had|keep|want|need|make|getting|with|is|are|was|were|be)\s*$/i.test(before(t, i)),
      tip: "Don't drop 'is' or 'are' before words like ready, late and on track.",
      fix: m => `${m[1]} ${m[2]} ${/s$/.test(m[2]) ? "are" : "is"} ${m[3]}` },
  ];
  /* ---------- v1.3: tense with time words, confused words, word order ---------- */
  const IRR = { be: "was", am: "was", is: "was", are: "were", eat: "ate", go: "went", send: "sent", meet: "met", make: "made", take: "took", give: "gave", get: "got",
    come: "came", see: "saw", know: "knew", tell: "told", say: "said", write: "wrote", buy: "bought", pay: "paid", leave: "left", find: "found", think: "thought",
    forget: "forgot", have: "had", do: "did", run: "ran", lead: "led", bring: "brought", build: "built", catch: "caught", choose: "chose", feel: "felt", hear: "heard",
    keep: "kept", lose: "lost", put: "put", read: "read", sell: "sold", sit: "sat", speak: "spoke", spend: "spent", stand: "stood", teach: "taught", understand: "understood",
    win: "won", begin: "began", break: "broke", drive: "drove", fly: "flew", grow: "grew", hold: "held", lend: "lent", let: "let", set: "set", shut: "shut", sleep: "slept", wake: "woke" };
  const PAST_FORMS = new Set(Object.values(IRR));
  const pastOf = v => { const l = v.toLowerCase(); if (IRR[l]) return IRR[l]; if (/e$/.test(l)) return l + "d"; if (/[^aeiou]y$/.test(l)) return l.slice(0, -1) + "ied"; return l + "ed"; };
  const PRES = "eat|go|send|meet|make|take|give|get|come|see|know|tell|say|write|buy|pay|leave|find|think|forget|do|run|bring|build|feel|hear|keep|lose|read|speak|spend|teach|understand|win|begin|break|drive|fly|hold|sleep|call|finish|start|discuss|check|test|review|attend|join|email|update|submit|complete|deploy|fix|ask|help|talk|work|visit|present|approve|reply|plan|prepare|share|explain|inform|follow|walk|travel|arrive|stay|try|use|want|need|like|play|watch|open|close|move|change|create|receive|confirm|cancel|schedule|move";
  const SUBJ = "I|[Yy]ou|[Ww]e|[Tt]hey|[Hh]e|[Ss]he|[Ii]t|[Tt]he (?:team|client|vendor|server|system|meeting|app|site|network|manager|director)|[Mm]y (?:team|manager|boss)|[Oo]ur (?:team|client)|[A-Z][a-z]{2,}";
  const PAST_T = /\b(yesterday|last (?:night|week|month|year|monday|tuesday|wednesday|thursday|friday|saturday|sunday|sprint|time|quarter)|(?:a|one|two|three|four|five|six|\d+) (?:days?|weeks?|months?|years?|hours?|minutes?) ago|ago|earlier today|this morning,? before)\b/i;
  const FUT_T = /\b(tomorrow|next (?:week|month|year|monday|tuesday|wednesday|thursday|friday|sprint|quarter|time)|later today|tonight|in (?:two|three|\d+) (?:days|weeks))\b/i;
  const sentencesOf = text => { const out = []; const re = /[^.!?]+[.!?]*/g; let m; while ((m = re.exec(text))) out.push({ s: m[0], at: m.index }); return out; };
  function v13(text) {
    const hits = [];
    const add = (id, at, quote, tip, better) => hits.push({ id, quote, tip, better, kind: "grammar", at });
    for (const { s, at } of sentencesOf(text)) {
      const pastT = s.match(PAST_T), futT = s.match(FUT_T);
      // Past time word + present verb: "I eat pizza yesterday" → ate
      // Skip sentences that talk about rules or habits ("when you say 'yesterday'…", "if it's late…")
      if (pastT && !/\b(will|'ll|going to|can|could|should|would|must|might|may|want to|need to|have to|did|didn't|do|does|don't|doesn't|from|since|when|whenever|if|every|usually)\b/i.test(s) && !/['‘"“]\s*(yesterday|last|ago)/i.test(s)) {
        const re = new RegExp(`\\b(${SUBJ})\\s+(?:also\\s+|just\\s+|already\\s+)?(am|is|are|${PRES}|${PRES.split("|").map(addS).join("|")})\\b(?!\\s+(?:to|is|are)\\b)`, "");
        const m = s.match(re);
        if (m && !/^(the|my|our|a)\b/i.test(m[2]) && !/^(that|which|who)\b/i.test(s.slice(m.index + m[0].length).trim()) && !(/^[A-Z]/.test(m[1]) && NOT_NAME.test(m[1]) && !/^(I|We|They|You|He|She|It)$/.test(m[1]))) {
          const v = m[2].toLowerCase(); let base = v;
          if (!/^(am|is|are)$/.test(v) && /s$/.test(v) && !/ss$/.test(v)) base = baseOf(v);
          let past = pastOf(base);
          if (/^(am|is)$/.test(v)) past = "was"; if (v === "are") past = "were";
          if (/^(you|we|they)$/i.test(m[1]) && past === "was") past = "were";
          if (/^(he|she|it)$/i.test(m[1]) || /^(the|my|our) /i.test(m[1])) { if (v === "are") past = "was"; }
          add("past-time", at + m.index, `${m[0]} … ${pastT[0]}`, `'${pastT[0]}' is in the past, so use the past form of the verb.`, `${m[1]} ${past} … ${pastT[0]}`);
        }
      }
      // Future time word + past verb: "I sent it tomorrow" → I'll send
      if (futT && !/\b(will|'ll|going to|can|should|would|could|if|said|told|asked|planned|wanted|scheduled|promised|agreed)\b/i.test(s)) {
        const pasts = [...PAST_FORMS].filter(p => p !== "put" && p !== "read" && p !== "let" && p !== "set" && p !== "shut" && p !== "was" && p !== "were").join("|");
        const m = s.match(new RegExp(`\\b(I|you|we|they|he|she|the team)\\s+(?:already\\s+)?(${pasts}|[a-z]+ed)\\b`, "i"));
        if (m && !/^(need|tired|interested|excited|scheduled|booked|confirmed|planned|expected|supposed|required)$/i.test(m[2])) {
          const base = Object.keys(IRR).find(k => IRR[k] === m[2].toLowerCase()) || m[2].toLowerCase().replace(/ied$/, "y").replace(/([^e])ed$/, "$1").replace(/ed$/, "e");
          const fixBase = /ed$/.test(m[2]) && !IRR[base] && !WORDS_HAS(base) ? m[2].toLowerCase().replace(/ed$/, "") : base;
          add("future-time", at + m.index, `${m[0]} … ${futT[0]}`, `'${futT[0]}' is in the future. Use will (or 'll) + the base verb.`, `${m[1]} will ${fixBase} … ${futT[0]}`);
        }
      }
      // since + present: "I work here since 2020" → I've worked
      const sm = s.match(new RegExp(`\\b(I|you|we|they|he|she)\\s+(am|is|are|work|know|live|wait|manage|lead|handle|use|stay|own)(?:\\s+(waiting|working|living|staying|using))?\\b[^.!?]*\\bsince\\s+(?!you|we|they|the client|it|he|she|I\\b)(\\d{4}|january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|last|yesterday|then|\\w+ \\d)`, "i"));
      if (sm) {
        const sg = /^(he|she)$/i.test(sm[1]), hv = sg ? "has" : "have";
        const fix = sm[3] ? `${sm[1]} ${hv} been ${sm[3]}` : /^(am|is|are)$/i.test(sm[2]) ? `${sm[1]} ${hv} been` : `${sm[1]} ${hv} ${({ know: "known", lead: "led" })[sm[2].toLowerCase()] || pastOf(sm[2])}`;
        add("since", at + sm.index, sm[0].replace(/\s+since[\s\S]*$/i, " … since"), "With 'since' (a starting point), use have/has + past participle.", fix + " … since");
      }
    }
    const R = (id, re, tip, fix, ok) => { for (const m of text.matchAll(re)) if (!ok || ok(m)) add(id, m.index, m[0], tip, fix(m)); };
    const cap = (orig, s) => /^[A-Z]/.test(orig) ? s[0].toUpperCase() + s.slice(1) : s;
    R("their-is", /\btheir\s+(is|are|was|were|will be|has been)\b/gi, "'Their' means 'belonging to them'. For 'something exists', use 'there'.", m => cap(m[0], "there " + m[1]));
    R("their-going", /\btheir\s+(going|coming|working|doing|not|already|ready|late|here|on|in)\b/gi, "'Their' shows ownership. 'They're' = they are.", m => cap(m[0], "they're " + m[1]));
    R("there-noun", /\bthere\s+(team|report|manager|boss|project|client|office|laptop|car|house|plan|work|email|feedback|schedule|department|company|own)\b/gi, "'There' is a place. For 'belonging to them', use 'their'.", m => cap(m[0], "their " + m[1]), m => !/\b(is|are|was|were|be|over|out|up)\s*$/i.test(text.slice(0, m.index)));
    R("its-adj", /\bits\s+(ready|late|done|ok|okay|fine|true|not|working|down|up|already|still|important|possible|a|an|the|my|our|your|been|going|time|me|him|her)\b/gi, "'Its' shows ownership. 'It's' = it is / it has.", m => cap(m[0], "it's " + m[1]));
    R("its-own", /\b(lost|changed|updated|fixed|has|have|with|and|in|on|of)\s+it's\s+(laptop|name|own|data|team|logo|color|colour|price|value|owner|status|purpose)\b/gi, "'It's' = it is. For 'belonging to it', use 'its' (no apostrophe).", m => m[0].replace(/it's/i, "its"));
    R("your-are", /\byour\s+(welcome|right|wrong|correct|late|on mute|muted|going|not|already|so|very|the best|ready|invited|here)\b/gi, "'Your' shows ownership. 'You're' = you are.", m => cap(m[0], "you're " + m[1]));
    R("then-than", /\b(better|worse|more|less|faster|slower|bigger|smaller|higher|lower|cheaper|easier|harder|longer|shorter|earlier|later|rather|other|bigger|greater)\s+then\b/gi, "For comparing, use 'than'. 'Then' means 'after that'.", m => m[1] + " than");
    R("more-er", /\bmore\s+(better|faster|easier|bigger|smaller|cheaper|harder|higher|lower|worse|longer|shorter|quicker|slower)\b/gi, "'Better', 'faster', 'easier' already mean 'more'. Drop 'more'.", m => cap(m[0], m[1]));
    R("borrow", /\b(borrow)\s+(me|us|him|her|them)\b/gi, "You borrow FROM someone. You lend TO someone.", m => cap(m[0], "lend " + m[2]));
    R("advice-verb", /\b(please|to|will|can|could|would|kindly|I|we)\s+advice\b/gi, "'Advice' is the noun. The verb is 'advise' (with s).", m => m[1] + " advise");
    R("advise-noun", /\b(your|my|some|good|the|an|any|for)\s+advise\b/gi, "'Advise' is the verb. The noun is 'advice' (with c).", m => m[1] + " advice");
    R("loose", /\b(to|will|don't|didn't|not|might|may|can|could|never)\s+loose\b/gi, "'Loose' means not tight. To not keep something: 'lose'.", m => m[1] + " lose");
    R("double-neg", /\b(don't|doesn't|didn't|can't|won't|never)\s+(\w+\s+)?(no|nothing|nobody|none|nowhere)\b/gi, "Two negatives cancel out. Use any / anything / anyone.", m => `${m[1]} ${m[2] || ""}${({ no: "any", nothing: "anything", nobody: "anybody", none: "any", nowhere: "anywhere" })[m[3].toLowerCase()]}`, m => !/^(one|matter)$/i.test(text.slice(m.index + m[0].length).trim().split(/\W/)[0]));
    R("repeat", /\b(the|a|an|to|and|is|are|in|on|of|for|I|we|it)\s+\1\b/gi, "This word is repeated.", m => m[1], m => !/that\s+that/i.test(m[0]));
    // Word order
    R("always-i", /(^|[.!?]\s+)(Always|Usually|Sometimes|Often|Never)\s+(I|we|they|he|she)\s+(am|is|are|was|were)\b/g, "Put words like 'always' after am/is/are.", m => `${m[3]} ${m[4]} ${m[2].toLowerCase()}`, null);
    R("q-no-do", /(^|[.!?]\s+)(What|Where|When|Why|How|Who)\s+(you|they|we)\s+(want|need|think|like|mean|do|know|have|say|eat|see|go)\b(?=[^.!]*\?)/g, "In questions, add 'do' after the question word.", m => `${m[2]} do ${m[3]} ${m[4]}`);
    R("q-no-be", /(^|[.!?]\s+)(What|Where|When|Why|How|Who)\s+(you|they|we)\s+(going|doing|working|coming|staying|waiting|talking)\b(?=[^.!]*\?)/g, "In questions, add 'are' after the question word.", m => `${m[2]} are ${m[3]} ${m[4]}`);
    R("q-why-didnt", /(^|[.!?]\s+)(Why|How|Where|When)\s+(you|they|we|he|she)\s+(didn't|don't|doesn't|did|do|does)\b/g, "In questions, put didn't/don't before the person.", m => `${m[2]} ${m[4]} ${m[3]}`);
    R("q-what-time", /(^|[.!?]\s+)(What time|When|How much|How long|What)\s+(the \w+|it|he|she|this|that)\s+(starts|ends|costs|takes|opens|closes|means|works|leaves|arrives|happens)\b(?=[^.!]*\?)/g, "In questions, add 'does' and use the base verb.", m => `${m[2]} does ${m[3]} ${baseOf(m[4])}`);
    return hits.map(h => Object.assign(h, { quote: h.quote.trim(), better: h.better.trim() })).map(h => { const lead = h.quote.match(/^[.!?]\s+/); return lead ? Object.assign(h, { quote: h.quote.slice(lead[0].length), at: h.at + lead[0].length }) : h; });
  }
  const WORDS_HAS = w => !WORDS || WORDS.has(w);

  function grammar(text, max = 5) {
    const hits = [], seen = new Set();
    // Text inside quotes is often an example of a mistake (e.g. in a lesson): skip it
    const quoted = []; for (const q of text.matchAll(/['‘"“]([^'’"”]{3,80})['’"”]/g)) quoted.push([q.index, q.index + q[0].length]);
    const inQuote = i => quoted.some(([a, b]) => i > a && i < b);
    for (const r of GRAMMAR) {
      r.re.lastIndex = 0;
      for (const m of text.matchAll(r.re)) {
        if (hits.length >= max) return hits.sort((x, y) => x.at - y.at);
        if (r.ok && !r.ok(m, text, m.index)) continue;
        if (inQuote(m.index)) continue;
        const a = m.index, b = m.index + m[0].length;
        if ([...seen].some(([x, y]) => a < y && b > x)) continue;
        seen.add([a, b]);
        const fixed = r.fix(m).replace(/\s+/g, " ");
        // Keep the capital letter of the original
        const better = /^[A-Z]/.test(m[0]) ? fixed[0].toUpperCase() + fixed.slice(1) : fixed;
        hits.push({ id: r.id, quote: m[0], tip: r.tip, better, kind: "grammar", at: m.index });
      }
    }
    return hits.sort((x, y) => x.at - y.at);
  }
  /* Grammar first, then Filipino-English Smart Fix patterns */
  /* ---------- Writing basics: capital I, sentence start, a/an ---------- */
  function basics(text) {
    const hits = [];
    for (const m of text.matchAll(/(^|[^A-Za-z'])(i)(?=$|[\s,.!?;:]|'(m|ve|ll|d)\b)/g))
      hits.push({ id: "cap-i", quote: m[2] + (text.slice(m.index + m[0].length).match(/^'\w+/)?.[0] || ""), tip: "Always write 'I' with a capital letter.", better: "I" + (text.slice(m.index + m[0].length).match(/^'\w+/)?.[0] || ""), kind: "grammar", at: m.index + m[1].length });
    const s = text.match(/^\s*([a-z])(\w*)/);
    if (s && s[1] !== "i") hits.push({ id: "cap-start", quote: s[1] + s[2], tip: "Start a sentence with a capital letter.", better: s[1].toUpperCase() + s[2], kind: "grammar", at: 0 });
    // "a user", "a unique", "a one-time" sound like "you"/"wun", so they keep "a"
    for (const m of text.matchAll(/(?<![&\w])(a) ([aeiou][a-z]+)/gi)) if (!/^(one|once|eu|uni|use|usu|usa|uti|ura|ure|uro|uk)/i.test(m[2]))
      hits.push({ id: "a-an", quote: m[0], tip: "Use 'an' before a vowel sound.", better: (m[1] === "A" ? "An " : "an ") + m[2], kind: "grammar", at: m.index });
    return hits;
  }

  /* ---------- Spelling (offline word list from SCOWL, loaded once) ---------- */
  let WORDS = null, NAMES = null, loading = null;
  const EXTRA = new Set("ok okay email emails onboarding offboarding standup stand-up go-live golive follow-up followup check-in kickoff kick-off timeline workstream deliverable deliverables stakeholder stakeholders bpo pm pmo hr qa uat kpi kpis eod eow asap fyi etc sprint backlog jira slack teams zoom gcash maya taglish tagalog filipino filipina pinoy pinay po opo ate kuya merienda jeepney barkada hiya kasi parang ano bale naman lang talaga sige leadtalk salamat maraming opo hindi oo ingat kumusta kamusta mabuhay galing kaya mo yan 'yan ito siya sila tayo kami ko na ang ng mga may sa si ni nang pa ba ka rin din daw raw problema handa kumain kumakain kakain kahapon bukas ngayon nagtatrabaho trabaho opisina pero kung hindi wala meron salamat paolo jun joy ana carlo mark rollout pushback ahh umm uhm ahm".split(" "));
  // Chat shortcuts: fine with friends, but spell them out in work messages
  const SHORT = { pls: "please", plz: "please", thx: "thanks", tnx: "thanks", ty: "thank you", ur: "your", msg: "message", tmrw: "tomorrow", tom: "tomorrow", bcoz: "because", coz: "because", cuz: "because", wud: "would", cud: "could", abt: "about" };
  // Very common words: used to rank spelling suggestions (most likely word first)
  const COMMON = new Set(("the be to of and a in that have i it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is are was were has had did said sent got made told went came saw knew took gave wrote found thought left paid bought ready late done team meeting report project client manager leader update today tomorrow yesterday week month please thank thanks sorry help need send check call email time plan issue risk ask status deadline budget file files server system test testing review schedule office problem question answer next last every each again still here where why very much many more less right left long short sure maybe receive believe achieve friend weird their there they're definitely separate necessary tomorrow address business different because until really finally which while")
    .split(" "));
  function loadWords(url = "assets/words.txt") {
    if (WORDS || loading) return loading || Promise.resolve();
    loading = fetch(url).then(r => r.ok ? r.text() : Promise.reject(r.status)).then(t => {
      const [w, n = ""] = t.split("\n#\n");
      WORDS = new Set(w.split("\n")); NAMES = new Set(n.split("\n"));
    }).catch(() => { loading = null; });
    return loading;
  }
  const spellReady = () => !!WORDS;
  function known(w) {
    const l = w.toLowerCase();
    if (WORDS.has(l) || EXTRA.has(l) || NAMES.has(w)) return true;
    if (/^[A-Z]/.test(w) && NAMES.has(w[0] + w.slice(1).toLowerCase())) return true;
    if (/'s$/.test(l)) return known(w.slice(0, -2));
    if (l.includes("-")) return l.split("-").every(p => p && (WORDS.has(p) || EXTRA.has(p)));
    return false;
  }
  function suggest(w) {
    const l = w.toLowerCase(), abc = "abcdefghijklmnopqrstuvwxyz", out = [];
    const edits = s => { const e = new Set(); for (let i = 0; i <= s.length; i++) {
      const a = s.slice(0, i), b = s.slice(i);
      if (b) e.add(a + b.slice(1));
      if (b.length > 1) e.add(a + b[1] + b[0] + b.slice(2));
      for (const c of abc) { if (b) e.add(a + c + b.slice(1)); e.add(a + c + b); }
    } return e; };
    const e1 = edits(l);
    for (const x of e1) if (WORDS.has(x) && !out.includes(x)) out.push(x);
    if (!out.length && l.length > 3) for (const x of e1) { for (const y of edits(x)) if (WORDS.has(y) && !out.includes(y)) out.push(y); if (out.length > 30) break; }
    // Most likely first: common words, then a swap of two letters (recieve → receive), then same length, then same first letter
    const swap = x => x.length === l.length && [...x].sort().join("") === [...l].sort().join("");
    const score = x => (x === l.slice(0, -1) && COMMON.has(x) ? -3 : 0) + (COMMON.has(x) ? 0 : 4) + (swap(x) ? 0 : 2) + Math.min(2, Math.abs(x.length - l.length)) + (x[0] === l[0] ? 0 : 1);
    out.sort((a, b) => score(a) - score(b));
    const keepCase = s => /^[A-Z]/.test(w) ? s[0].toUpperCase() + s.slice(1) : s;
    return out.slice(0, 3).map(keepCase);
  }
  function spelling(text) {
    if (!WORDS) return [];
    const hits = [];
    for (const m of text.matchAll(/[A-Za-z][A-Za-z'’-]*[A-Za-z]|[A-Za-z]/g)) {
      const w = m[0].replace(/’/g, "'");
      if (/\d$/.test(text.slice(0, m.index))) continue; // 7th, 2nd, Q3
      const sh = SHORT[w.toLowerCase()] || (w === "u" ? "you" : "");
      if (sh) { hits.push({ id: "short", quote: m[0], tip: "Chat shortcut. In work messages, write the full word.", better: sh, kind: "spelling", at: m.index }); continue; }
      if (w.length < 2 || /^[A-Z]{2,}s?$/.test(w) || known(w) || (/^i'/.test(w) && known("I" + w.slice(1)))) continue;
      // A capitalized word in the middle of a sentence is probably a name (Paolo, Jun, Ate Joy): don't flag it
      if (/^[A-Z][a-z]+$/.test(w) && !/(^|[.!?]s*)$/.test(text.slice(0, m.index))) continue;
      const sg = suggest(w);
      hits.push({ id: "spell", quote: m[0], tip: "This word may be misspelled. Did you mean:", better: sg.length ? sg.join(" / ") : "Check the spelling", kind: "spelling", at: m.index });
    }
    return hits;
  }

  /* Spelling, then grammar and writing basics in sentence order, then Filipino-English Smart Fix */
  function checkAll(text, max = 6) {
    const sp = spelling(text);
    const spelt = new Set(sp.map(h => h.at));
    const g0 = basics(text).concat(grammar(text, max), v13(text)).filter(h => !spelt.has(h.at)).sort((a, b) => a.at - b.at);
    // Drop overlapping hits (keep the first)
    const g = []; for (const h of g0) { const e = h.at + h.quote.length; if (!g.some(x => h.at < x.at + x.quote.length && e > x.at)) g.push(h); }
    return sp.concat(g, smartFix(text, max).map(h => Object.assign(h, { kind: "fix" }))).slice(0, max);
  }

  /* ---------- AI Deep check (online, optional) ----------
     Sends the text to the LeadTalk server, which calls Claude and returns:
     { ok, corrected, natural, mistakes: [{ quote, fix, rule, explain_simple }] } */
  async function deepCheck(text, url, device) {
    if (!url) throw new Error("No Deep check server is set up.");
    if (!navigator.onLine) throw new Error("You're offline. Deep check needs internet.");
    const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 20000);
    try {
      const r = await fetch(url.replace(/\/+$/, "") + "/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: text.slice(0, 1500), device }), signal: ctrl.signal, cache: "no-store" });
      let j = null; try { j = await r.json(); } catch (_) {}
      if (!r.ok) throw new Error(j?.error || (r.status === 429 ? "You've used today's Deep checks. Try again tomorrow." : "Deep check isn't available right now."));
      if (!j || typeof j.corrected !== "string" || !Array.isArray(j.mistakes)) throw new Error("Deep check sent back an unexpected answer.");
      return j;
    } catch (e) {
      if (e.name === "AbortError") throw new Error("Deep check took too long. Try again.");
      if (e instanceof TypeError) throw new Error("Couldn't reach the Deep check server.");
      throw e;
    } finally { clearTimeout(t); }
  }

  /* Analyze a transcript spoken over `seconds` */
  function analyze(text, seconds) {
    const w = words(text).length;
    const sec = Math.max(1, seconds);
    const wpm = Math.round(w / (sec / 60));
    const fillers = countFillers(text);
    const per100 = w ? Math.round(fillers.total / w * 1000) / 10 : 0;
    let pace, paceMsg;
    if (w < 10) { pace = "short"; paceMsg = "Try to speak a bit longer next time. Aim for the full time."; }
    else if (wpm < 100) { pace = "slow"; paceMsg = "A little slow. That's OK when you're thinking! Try linking your sentences."; }
    else if (wpm <= 160) { pace = "good"; paceMsg = "Great pace: clear and easy to follow."; }
    else { pace = "fast"; paceMsg = "A bit fast. Slow down and add pauses. It sounds more confident."; }
    let fillMsg;
    if (fillers.total === 0) fillMsg = "No filler words. Excellent!";
    else if (per100 <= 3) fillMsg = "Only a few filler words. Nice control.";
    else fillMsg = "Try a silent pause instead of 'ahh' or 'parang'. It sounds more confident.";
    return { words: w, seconds: Math.round(sec), wpm, pace, paceMsg, fillers, per100, fillMsg, tips: checkAll(text, 3) };
  }

  /* Text-to-speech: picks the most natural English voice on the device.
     Quality depends on the phone: Edge "Natural" voices, iPhone "Premium/Enhanced" voices and
     Google voices sound the best. Long text is spoken sentence by sentence for natural pauses
     (and to avoid Chrome's cut-off on long speech). */
  const NOVELTY = /\b(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Ralph|Kathy|Grandma|Grandpa|Rocko|Shelley|Flo|Eddy|Reed|Sandy|eSpeak)\b/i;
  const GOOD_NAMES = /\b(Ava|Samantha|Allison|Susan|Zoe|Evan|Nathan|Tom|Joelle|Noelle|Jenny|Aria|Guy|Michelle|Ana|Emma|Brian|Andrew|Christopher|Eric|Steffan|Roger|Libby|Sonia|Ryan|Daniel|Serena|Kate|Karen|Lee|Moira|Tessa|Rishi|Natasha|William|Clara|Liam|Rosa|James)\b/;
  let voiceList = [];
  function loadVoices() { try { voiceList = speechSynthesis.getVoices().filter(v => /^en([-_]|$)/i.test(v.lang)); } catch { voiceList = []; } return voiceList; }
  if ("speechSynthesis" in window) { loadVoices(); speechSynthesis.addEventListener && speechSynthesis.addEventListener("voiceschanged", loadVoices); }
  function voiceScore(v) {
    const n = v.name;
    if (NOVELTY.test(n)) return -1000;
    let s = 0;
    if (/Natural|Neural|Online/i.test(n)) s += 100;         // Edge / Windows neural voices
    if (/Premium/i.test(n)) s += 95; else if (/Enhanced/i.test(n)) s += 80; // iPhone / Mac downloaded voices
    if (/Google/i.test(n)) s += 60;                          // Chrome / Android
    if (/network/i.test(n)) s += 50;                         // Android high-quality network voices
    if (GOOD_NAMES.test(n)) s += 30;
    if (/en[-_]US/i.test(v.lang)) s += 20; else if (/en[-_](GB|AU|CA|IE|NZ)/i.test(v.lang)) s += 15; else if (/en[-_](PH|IN|SG)/i.test(v.lang)) s += 12;
    if (/compact|eloquence|desktop/i.test(n)) s -= 20;       // older, robotic voices
    if (v.default) s += 2;
    return s;
  }
  function voices() { return (voiceList.length ? voiceList : loadVoices()).slice().sort((a, b) => voiceScore(b) - voiceScore(a)); }
  function pickVoice(name) {
    const all = voices();
    return (name && all.find(v => v.name === name)) || all.find(v => voiceScore(v) > -1000) || null;
  }
  // Make written text sound right when read aloud
  function speakable(text) {
    return String(text)
      .replace(/[“”"]/g, "").replace(/[‘’]/g, "'")
      .replace(/\s*(→|->|=>)\s*/g, ", ").replace(/\s+[·•|]\s+/g, ". ")
      .replace(/\be\.g\.,?/gi, "for example,").replace(/\bi\.e\.,?/gi, "that is,").replace(/\betc\./gi, "and so on.")
      .replace(/\s&\s/g, " and ").replace(/\bvs\.?\s/gi, "versus ").replace(/\bw\/\s?/gi, "with ")
      .replace(/\b(he|she|his|her|him|is|are|has|have|do|does|was|were|a|an)\/(he|she|his|her|him|is|are|has|have|do|does|was|were|a|an)\b/gi, "$1 or $2")
      .replace(/(\w)\u2011(\w)/g, "$1-$2").replace(/\u2011/g, "")
      .replace(/\n+/g, ". ").replace(/\s{2,}/g, " ").replace(/\.\s*\./g, ".").trim();
  }
  function chunks(text) {
    const parts = text.match(/[^.!?]+(?:[.!?]+|$)/g) || [text], out = [];
    for (let p of parts) { p = p.trim(); if (!p) continue;
      if (out.length && (out[out.length - 1].length + p.length < 120)) out[out.length - 1] += " " + p; else out.push(p); }
    return out;
  }
  let speakingId = 0;
  function say(text, opts = {}) {
    if (!("speechSynthesis" in window) || !window.SpeechSynthesisUtterance) return false;
    const pref = (window.LTS && LTS.get()) || {};
    const v = pickVoice(opts.voice !== undefined ? opts.voice : pref.voice);
    const natural = v && /Natural|Neural|Online|Premium|Enhanced/i.test(v.name);
    const rate = opts.rate || pref.voiceRate || 1;
    const id = ++speakingId;
    speechSynthesis.cancel();
    chunks(speakable(text)).forEach(c => {
      const u = new SpeechSynthesisUtterance(c);
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-US";
      u.rate = Math.max(0.6, Math.min(1.4, rate * (natural ? 1 : 0.95))); u.pitch = 1; u.volume = 1;
      u.onend = () => { if (id === speakingId && opts.onend && !speechSynthesis.speaking) opts.onend(); };
      speechSynthesis.speak(u);
    });
    // Chrome on Android sometimes stays paused after another app used audio
    if (speechSynthesis.paused) speechSynthesis.resume();
    return true;
  }
  function stopSpeaking() { speakingId++; if ("speechSynthesis" in window) speechSynthesis.cancel(); }

  return { deepCheck, supported, listen, analyze, countFillers, smartFix, grammar, basics, spelling, loadWords, spellReady, checkAll, say, stopSpeaking, voices, voiceScore, pickVoice, speakable, words };
})();
