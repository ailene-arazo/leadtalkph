/* LeadTalk PH logo v2
   Idea: an OPEN speech bubble (an outline, not a filled tile) with the Philippine sun
   rising on the horizon inside it. When you speak up, your confidence rises.
   The outline stops it from looking like a "push button" at small sizes. */
window.LT = {
  mark({ line = "#0b1f4d", sun = "#f5b400", size = 48, flat = false } = {}) {
    const small = size <= 28;               // simplified version for favicons and tabs
    const id = "lt" + Math.random().toString(36).slice(2, 7);
    const sunFill = flat || small ? sun : `url(#${id}s)`;
    const sw = small ? 6 : 5;               // thicker line when small, so it stays clear
    // Open (outline) speech bubble: reads as "talk", never as a filled button
    const bubble = `<path d="M18 9H46A12 12 0 0 1 58 21V35A12 12 0 0 1 46 47H31L13.5 58L20 47H18A12 12 0 0 1 6 35V21A12 12 0 0 1 18 9Z"
      fill="none" stroke="${line}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
    // Tapered rays from the sun center (32, 40)
    const ray = (deg, r1, r2, w) => {
      const a = deg * Math.PI / 180, s = Math.sin(a), c = Math.cos(a);
      const p = (r, off) => [32 + s * r + c * off, 40 - c * r + s * off].map(v => v.toFixed(2)).join(" ");
      return `<path d="M${p(r1, -w)} L${p(r2, -w * 0.35)} Q${p(r2 + w * 0.6, 0)} ${p(r2, w * 0.35)} L${p(r1, w)} Z" fill="${sunFill}"/>`;
    };
    // 5 tapered rays; small sizes use 3 thicker rays so it stays clean
    const angs = small ? [-55, 0, 55] : [-64, -32, 0, 32, 64];
    const rays = angs.map(d => ray(d, small ? 13.5 : 13, small ? 21 : 22, small ? 2.6 : 1.8)).join("");
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
      <defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffd45a"/><stop offset=".55" stop-color="${sun}"/><stop offset="1" stop-color="#d99a00"/>
      </linearGradient></defs>
      ${bubble}${rays}
      <path d="${small ? "M20.5 40.5A11.5 11.5 0 0 1 43.5 40.5Z" : "M23 40.5A9 9 0 0 1 41 40.5Z"}" fill="${sunFill}"/>
      <rect x="15" y="39.6" width="34" height="${small ? 3.2 : 2.6}" rx="1.3" fill="${sunFill}"/>
    </svg>`;
  },

  // Horizontal lockup: mark + LeadTalk + a gold PH tag
  lockup({ dark = false, size = 40 } = {}) {
    const text = dark ? "#ffffff" : "#0b1f4d";
    return `<span style="display:inline-flex;align-items:center;gap:${size * 0.22}px;font:800 ${size * 0.62}px/1 var(--font-display);letter-spacing:-.03em;color:${text}">
      ${this.mark({ line: text, size })}<span>LeadTalk</span>
      <span style="font:800 ${size * 0.3}px/1 var(--font-display);letter-spacing:.06em;background:#f5b400;color:#0b1f4d;padding:${size * 0.1}px ${size * 0.14}px;border-radius:${size * 0.12}px;margin-left:-${size * 0.08}px">PH</span>
    </span>`;
  },

  // App icon: navy tile, white open bubble, gold sun
  appIcon({ size = 76, tone = "navy" } = {}) {
    const bg = tone === "navy" ? "#0b1f4d" : tone === "gold" ? "#f5b400" : "#ffffff";
    const line = tone === "navy" ? "#ffffff" : "#0b1f4d";
    const sun = tone === "gold" ? "#0b1f4d" : "#f5b400";
    return `<span style="display:inline-grid;place-items:center;width:${size}px;height:${size}px;border-radius:${size * 0.23}px;background:${bg};box-shadow:0 4px 18px rgba(11,31,77,.12)${tone === "white" ? ",inset 0 0 0 1px #e6dfd2" : ""}">
      ${this.mark({ line, sun, size: size * 0.7, flat: tone === "gold" })}</span>`;
  },
};
