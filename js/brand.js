// LevelUp brand mark and achievement badge artwork (original SVG, no emoji).
(function () {
  "use strict";
  const I = window.LU_ICONS;

  // Rising-step mark on a 24 grid. Reads at 24px, works in one colour.
  const STEP = "M3 20h5v-5h5v-5l7-7";
  const TIP = "M14 3h6v6";
  function logo(size = 28, opts = {}) {
    const c = opts.color || "var(--primary)";
    return `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${STEP}"/><path d="${TIP}"/></svg>`;
  }
  function appIcon(size = 48) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="var(--primary)"/><g transform="translate(10 10) scale(1.1667)" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${STEP}"/><path d="${TIP}"/></g></svg>`;
  }

  // ---------- badges ----------
  const CATS = {
    consistency: { nm: "Consistency", col: "#635BDB", dk: "#4B44B8", shape: "hex" },
    hydration:   { nm: "Hydration",   col: "#2F7FE0", dk: "#1F62B5", shape: "drop" },
    reading:     { nm: "Reading",     col: "#D98E12", dk: "#AD6F08", shape: "shield" },
    journaling:  { nm: "Journaling",  col: "#0E9384", dk: "#0A7166", shape: "square" },
    fitness:     { nm: "Fitness",     col: "#4E5A6E", dk: "#373F4E", shape: "oct" },
    growth:      { nm: "Personal growth", col: "#16A68A", dk: "#0F7F69", shape: "rosette" },
    milestones:  { nm: "Milestones",  col: "#D9534F", dk: "#B23B38", shape: "pent" }
  };
  const TIERS = { bronze: "#B9774A", silver: "#AEB6C3", gold: "#D6A92E" };

  function rosette(cx, cy, r1, r2, n) {
    let d = "";
    for (let i = 0; i < n * 2; i++) {
      const a = (Math.PI / n) * i - Math.PI / 2, r = i % 2 ? r2 : r1;
      d += (i ? "L" : "M") + (cx + r * Math.cos(a)).toFixed(2) + " " + (cy + r * Math.sin(a)).toFixed(2);
    }
    return d + "Z";
  }
  function poly(cx, cy, r, n, rot) {
    let d = "";
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI / n) * i + rot;
      d += (i ? "L" : "M") + (cx + r * Math.cos(a)).toFixed(2) + " " + (cy + r * Math.sin(a)).toFixed(2);
    }
    return d + "Z";
  }
  const SHAPES = {
    hex: poly(32, 32, 28, 6, -Math.PI / 2),
    oct: poly(32, 32, 28, 8, Math.PI / 8),
    pent: poly(32, 33, 29, 5, -Math.PI / 2),
    rosette: rosette(32, 32, 29, 25, 12),
    square: "M20 5h24a15 15 0 0 1 15 15v24a15 15 0 0 1-15 15H20A15 15 0 0 1 5 44V20A15 15 0 0 1 20 5z",
    shield: "M32 4l23 8v18c0 15-10 25-23 30C19 55 9 45 9 30V12z",
    drop: "M32 4C42 15 56 25 56 39a24 24 0 0 1-48 0C8 25 22 15 32 4z"
  };

  let uid = 0;
  // b: {cat, tier, icon, n, earned}
  function badge(b, size = 64) {
    const c = CATS[b.cat], id = "bg" + (++uid), shp = SHAPES[c.shape];
    const rim = b.earned ? TIERS[b.tier || "bronze"] : "var(--lock-rim)";
    const fill = b.earned ? c.col : "var(--lock-fill)";
    const deep = b.earned ? c.dk : "var(--lock-rim)";
    const ink = b.earned ? "#FFFFFF" : "var(--lock-ink)";
    const inset = "translate(32 32) scale(.8) translate(-32 -32)";
    return `<svg class="badge-svg ${b.earned ? "earned" : "locked"}" width="${size}" height="${size}" viewBox="0 0 64 68" aria-hidden="true">
      <defs><clipPath id="${id}"><path d="${shp}" transform="${inset}"/></clipPath></defs>
      <path d="${shp}" fill="${rim}"/>
      <path d="${shp}" fill="none" stroke="${b.earned ? "rgba(0,0,0,.12)" : "transparent"}" stroke-width="1"/>
      <path d="${shp}" transform="${inset}" fill="${fill}"/>
      <g clip-path="url(#${id})">
        <path d="M0 0h64v27C46 33 18 33 0 27z" fill="#fff" opacity="${b.earned ? ".16" : ".35"}"/>
        <path d="M0 60h64v8H0z" fill="${deep}" opacity=".35"/>
      </g>
      <path d="${shp}" transform="translate(32 32) scale(.74) translate(-32 -32)" fill="none" stroke="#fff" stroke-opacity="${b.earned ? ".28" : ".5"}" stroke-width="1.2"/>
      <g transform="translate(20 19)" fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${I[b.icon] || ""}</g>
      ${b.n != null ? `<g><rect x="${32 - (String(b.n).length * 4 + 7)}" y="53" width="${String(b.n).length * 8 + 14}" height="14" rx="7" fill="${b.earned ? deep : "var(--lock-rim)"}" stroke="${b.earned ? rim : "var(--surface)"}" stroke-width="1.5"/>
        <text x="32" y="63.2" text-anchor="middle" font-size="9.5" font-weight="700" fill="${b.earned ? "#fff" : "var(--lock-ink)"}" font-family="Plus Jakarta Sans, system-ui, sans-serif">${b.n}</text></g>` : ""}
      ${b.earned ? "" : `<g transform="translate(44 4)"><circle cx="8" cy="8" r="8" fill="var(--surface)" stroke="var(--lock-rim)"/><g transform="translate(3 3) scale(.42)" fill="none" stroke="var(--lock-ink)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${I.lock}</g></g>`}
    </svg>`;
  }

  window.LU_BRAND = { logo, appIcon, badge, CATS, TIERS, STEP, TIP };
})();
