/* LeadTalk PH: custom icon set v1.0
   Premium line icons, all drawn the same way so they look like one set:
   24px grid, 1.75px stroke, rounded caps and joins, no fill (except small accents).
   They inherit currentColor, so the icon matches the text color around it.
   Usage: LTI.icon("flame", { size: 20 })  or  <i data-i="flame"></i> + LTI.hydrate() */
(function () {
  const P = {
    // Core
    sun:      '<path d="M7 17a5 5 0 0 1 10 0"/><path d="M12 9V6.5M7.4 11 5.7 9.3M16.6 11l1.7-1.7M4.5 17H3M21 17h-1.5M5 20.5h14"/>',
    flame:    '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.3-5.4 3.6-7.6.5 1.6 1.5 2.7 2.6 3.2C11.6 7 13 4.6 15 3c.2 3 3.5 5.6 3.5 10.8C18.5 18.4 15.9 21 12 21Z"/><path d="M12 21c-1.6 0-2.8-1.1-2.8-2.7 0-1.8 1.6-2.7 2.8-4.3 1.2 1.6 2.8 2.5 2.8 4.3 0 1.6-1.2 2.7-2.8 2.7Z"/>',
    check:    '<path d="m5 12.5 4.2 4.2L19 7"/>',
    cross:    '<path d="M6 6l12 12M18 6 6 18"/>',
    arrow:    '<path d="M5 12h14M13 6l6 6-6 6"/>',
    play:     '<path d="M8 5.5v13l10-6.5-10-6.5Z"/>',
    pause:    '<path d="M9 5v14M15 5v14"/>',
    replay:   '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6"/><path d="M4 4v4.6h4.6"/>',
    // Navigation
    today:    '<rect x="3.5" y="4.5" width="17" height="16" rx="3"/><path d="M3.5 9.5h17M8 2.5v4M16 2.5v4"/><circle cx="12" cy="15" r="2.2"/>',
    plan:     '<path d="M9 5h11M9 12h11M9 19h11"/><path d="m3.5 5 1.2 1.2L7 4M3.5 12l1.2 1.2L7 11"/><circle cx="5" cy="19" r="1.4"/>',
    chat:     '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.5V17h0A2.5 2.5 0 0 1 4 14.5Z"/><path d="M8.5 9h7M8.5 12.5h4.5"/>',
    chart:    '<path d="M4 4v16h16"/><path d="m7.5 15 4-4.5 3 3 5-6"/>',
    prep:     '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M9 3.5V5a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1V3.5M8.5 11h7M8.5 14.5h7M8.5 18h4"/>',
    // Skills / pillars
    mic:      '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
    target:   '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    shield:   '<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/>',
    bolt:     '<path d="M13 2.5 5 13.5h6L10 21.5 19 10h-6l1-7.5Z"/>',
    flag:     '<path d="M5 21V3.5"/><path d="M5 4h11.5l-2 4 2 4H5"/>',
    speaker:  '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
    bulb:     '<path d="M9 17.5h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.9v.7h5v-.7c0-.8.4-1.5 1-1.9A6 6 0 0 0 12 3Z"/>',
    trophy:   '<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H4.5v1.5A3.5 3.5 0 0 0 8 11M16 6h3.5v1.5A3.5 3.5 0 0 1 16 11M12 13v4M8.5 20.5h7M9.5 17h5v3.5h-5z"/>',
    star:     '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z"/>',
    crown:    '<path d="M3.5 8 7.5 12 12 5l4.5 7 4-4-1.8 10.5H5.3L3.5 8Z"/><path d="M5.5 21h13"/>',
    lock:     '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    // People (for personas): abstract, premium
    pm:       '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20.5a7 7 0 0 1 14 0"/><path d="M14.5 14.5 12 17l-2.5-2.5"/>',
    lead:     '<circle cx="12" cy="7" r="3"/><circle cx="5" cy="9.5" r="2.2"/><circle cx="19" cy="9.5" r="2.2"/><path d="M7 20a5 5 0 0 1 10 0M1.5 19a3.6 3.6 0 0 1 5-3.3M22.5 19a3.6 3.6 0 0 0-5-3.3"/>',
    hr:       '<rect x="3.5" y="7" width="17" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3.5 12.5h17M12 11v3"/>',
    horizon:  '<path d="M3 15h18M6 19h12"/><path d="M8 15a4 4 0 0 1 8 0"/>',
    tag:      '<path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1a1 1 0 0 1 .7.3l7.4 7.4a1 1 0 0 1 0 1.4l-8.1 8.1a1 1 0 0 1-1.4 0l-7.4-7.4a1 1 0 0 1-.3-.7Z"/><circle cx="8" cy="8" r="1.4"/>',
    party:    '<path d="M4 20.5 8.5 7l8.5 8.5L4 20.5Z"/><path d="M14 4.5c0 1.5 1 2 2 2M19.5 9.5c-1.5 0-2 1-2 2M17 3l.5 1M21 7l-1 .5M12.5 9.5 19 3"/>',
  };
  function icon(name, { size = 20, stroke = 1.75, cls = "", label } = {}) {
    const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
    return `<svg class="lti ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" ${a11y}>${P[name] || ""}</svg>`;
  }
  function hydrate(root = document) {
    root.querySelectorAll("i[data-i]").forEach(el => {
      el.outerHTML = icon(el.dataset.i, { size: +el.dataset.s || 20, stroke: +el.dataset.w || 1.75, cls: el.className });
    });
  }
  /* Medallion badges: a metallic gradient ring and an inner disc with a line icon.
     tone: gold | navy | red | locked */
  function medal(name, { tone = "gold", size = 64 } = {}) {
    const T = {
      gold:   ["#ffe08a", "#f5b400", "#a87a00", "#0b1f4d"],
      navy:   ["#3a5aa6", "#16306e", "#081638", "#f5b400"],
      red:    ["#f07a7e", "#d93a3f", "#8f1d22", "#ffffff"],
      locked: ["#efe9dd", "#d9d1c1", "#b9b0a0", "#8c8577"],
    }[tone];
    const id = "m" + Math.random().toString(36).slice(2, 8);
    const inner = size * 0.44;
    return `<span class="medal" style="position:relative;display:inline-grid;place-items:center;width:${size}px;height:${size}px">
      <svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true" style="position:absolute;inset:0">
        <defs>
          <linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${T[0]}"/><stop offset=".5" stop-color="${T[1]}"/><stop offset="1" stop-color="${T[2]}"/></linearGradient>
          <linearGradient id="${id}b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T[0]}"/><stop offset="1" stop-color="${T[2]}"/></linearGradient>
        </defs>
        <circle cx="32" cy="32" r="30" fill="url(#${id}a)"/>
        <circle cx="32" cy="32" r="24.5" fill="url(#${id}b)"/>
        <circle cx="32" cy="32" r="22.5" fill="${T[1]}"/>
        <circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.45)" stroke-width=".8"/>
        <path d="M12 22a22 22 0 0 1 40 0" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1.2"/>
      </svg>
      <span style="position:relative;color:${T[3]};display:grid">${icon(tone === "locked" ? "lock" : name, { size: inner, stroke: 1.9 })}</span>
    </span>`;
  }
  window.LTI = { icon, hydrate, medal, names: Object.keys(P) };
})();
