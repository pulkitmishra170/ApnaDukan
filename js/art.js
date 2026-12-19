/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — generated product illustrations (inline SVG, work offline).
   Used for any product without a photo, and as the fallback when a photo can't load.
   ART maps an SKU to a drawing type and colours; products without an entry get their category icon tile. */
(function () {
  'use strict';
  const AD = window.AD;

  const ART = {
    VEG001: { t: 'onion' }, VEG002: { t: 'tomato' }, VEG003: { t: 'potato' }, VEG004: { t: 'cauliflower' },
    VEG005: { t: 'brinjal' }, VEG006: { t: 'cabbage' }, VEG007: { t: 'capsicum' }, VEG008: { t: 'garlic' },
    VEG009: { t: 'ginger' }, VEG010: { t: 'chilli' },
    VEG011: { t: 'long', c: '#f97316', c2: '#c2410c', taper: 1, leaf: 1, ridges: 1 }, VEG012: { t: 'long', c: '#65a30d', c2: '#3f6212', w: 9, taper: 1, ridges: 1 },
    VEG013: { t: 'long', c: '#a3e635', c2: '#4d7c0f', w: 22 }, VEG014: { t: 'long', c: '#4ade80', c2: '#166534', w: 13, taper: 1, bumps: 1 },
    VEG015: { t: 'long', c: '#22c55e', c2: '#14532d', w: 15, bumps: 1 }, VEG016: { t: 'peas' }, VEG017: { t: 'fruit', c: '#9f1239', c2: '#4c0519' },
    VEG018: { t: 'long', c: '#f8fafc', c2: '#cbd5e1', w: 14, taper: 1, leaf: 1 }, VEG019: { t: 'long', c: '#4ade80', c2: '#15803d', w: 6 },
    VEG020: { t: 'long', c: '#65a30d', c2: '#365314', w: 5, ridges: 1 }, VEG021: { t: 'long', c: '#be185d', c2: '#831843', w: 20, taper: 1 },
    VEG022: { t: 'fruit', c: '#facc15', c2: '#a16207', dots: 1 }, VEG023: { t: 'long', c: '#4ade80', c2: '#166534', w: 12, taper: 1, ridges: 1 },
    VEG024: { t: 'fruit', c: '#f97316', c2: '#9a3412' }, VEG025: { t: 'long', c: '#22c55e', c2: '#166534', w: 11, ridges: 1 },
    VEG026: { t: 'long', c: '#86efac', c2: '#15803d', w: 5, seeds: 1 }, VEG027: { t: 'long', c: '#4ade80', c2: '#14532d', w: 14, taper: 1, ridges: 1 },
    VEG028: { t: 'fruit', c: '#bef264', c2: '#4d7c0f' }, VEG029: { t: 'potato' },
    VEG030: { t: 'leafy', c: '#16a34a', c2: '#166534', s: 16, round: 1 }, VEG031: { t: 'leafy', c: '#4ade80', c2: '#15803d', s: 8, n: 40 },
    VEG032: { t: 'leafy', c: '#22c55e', c2: '#166534', s: 7, n: 50, round: 1 }, VEG033: { t: 'leafy', c: '#34d399', c2: '#047857', s: 10, n: 32 },
    FRT001: { t: 'banana' }, FRT002: { t: 'fruit', c: '#dc2626', c2: '#991b1b' }, FRT003: { t: 'fruit', c: '#be123c', c2: '#881337', crown: 1 },
    FRT004: { t: 'fruit', c: '#f97316', c2: '#c2410c', dots: 1 },
    FRT005: { t: 'fruit', c: '#bef264', c2: '#65a30d' }, FRT006: { t: 'fruit', c: '#a16207', c2: '#713f12' }, FRT007: { t: 'fruit', c: '#d9f99d', c2: '#65a30d' },
    FRT008: { t: 'fruit', c: '#a3e635', c2: '#4d7c0f', dots: 1 }, FRT009: { t: 'fruit', c: '#d9f99d', c2: '#84cc16', dots: 1 }, FRT010: { t: 'long', c: '#fb923c', c2: '#c2410c', w: 30 },
    FRT011: { t: 'fruit', c: '#facc15', c2: '#a16207', crown: 1, dots: 1 }, FRT012: { t: 'fruit', c: '#bbf7d0', c2: '#4d7c0f', dots: 1 },
    FRT013: { t: 'fruit', c: '#16a34a', c2: '#14532d' }, FRT014: { t: 'fruit', c: '#fde68a', c2: '#a16207', dots: 1 },
    GRN001: { t: 'bowl', c: '#ead9b8', powder: 1 }, GRN002: { t: 'bowl', c: '#f5f1e8', g: '#ffffff', gs: '#d6cfc0', rx: 4, ry: 2 },
    GRN003: { t: 'bowl', c: '#f3efe6', g: '#ffffff', gs: '#d9d0bd', rx: 7, ry: 1.6 }, GRN004: { t: 'bowl', c: '#f2d48a', powder: 1 },
    GRN005: { t: 'bowl', c: '#efdcaa', g: '#e2c98a', rx: 1.3, ry: 1.3, n: 140 }, GRN006: { t: 'bowl', c: '#e8dcc3', powder: 1 },
    GRN007: { t: 'bowl', c: '#cbbfa6', powder: 1 }, GRN008: { t: 'bowl', c: '#a47a64', powder: 1 }, GRN009: { t: 'bowl', c: '#e6d3a3', g: '#efdcae', gs: '#c4ad78', rx: 1.4, ry: 1.4, n: 150 },
    GRN010: { t: 'bowl', c: '#f3c843', powder: 1 }, GRN011: { t: 'bowl', c: '#fbfaf7', powder: 1 }, GRN012: { t: 'bowl', c: '#d9b26a', g: '#e2bf7a', gs: '#b48a3e', rx: 2.2, ry: 1.8, n: 120 },
    GRN013: { t: 'bowl', c: '#c98a3e', g: '#d69a4e', gs: '#9a6224', rx: 3.4, ry: 2, n: 100 }, GRN014: { t: 'bowl', c: '#fbfbfb', powder: 1 },
    GRN015: { t: 'bowl', c: '#f5f1e8', g: '#ffffff', gs: '#d6cfc0', rx: 4.4, ry: 1.8 }, GRN016: { t: 'bowl', c: '#b8875a', g: '#c99a6a', gs: '#8f6236', rx: 4.6, ry: 1.8 },
    GRN017: { t: 'bowl', c: '#f3ead8', g: '#fbf5e8', gs: '#d8ccb0', rx: 4, ry: 3, n: 70 }, GRN018: { t: 'bowl', c: '#fbf7ee', g: '#ffffff', gs: '#e2dacb', rx: 4.6, ry: 2.4, n: 80 },
    GRN019: { t: 'bowl', c: '#f8fafc', g: '#ffffff', gs: '#d1d5db', rx: 2.4, ry: 2.4, n: 90 }, GRN020: { t: 'bowl', c: '#e7d3a8', g: '#efdcb4', gs: '#c4a874', rx: 4, ry: 2.8, n: 80 },
    DAL001: { t: 'bowl', c: '#e8b23a', g: '#f2c552', gs: '#c98f1c', rx: 3.6, ry: 3 }, DAL002: { t: 'bowl', c: '#efe8d6', g: '#f8f3e6', gs: '#cfc4a8', rx: 3.4, ry: 2.6 },
    DAL003: { t: 'bowl', c: '#f0cf55', g: '#f7dc6b', gs: '#cda52a', rx: 3, ry: 2.4 }, DAL004: { t: 'bowl', c: '#dca43a', g: '#e8b44a', gs: '#b07e1e', rx: 3.8, ry: 3.1 },
    DAL005: { t: 'bowl', c: '#e2783e', g: '#ee8a4e', gs: '#b85424', rx: 3.2, ry: 2.6 },
    DAL006: { t: 'bowl', c: '#e8cf9e', g: '#f0dcae', gs: '#c4a46a', rx: 4.6, ry: 4.2, n: 60 }, DAL007: { t: 'bowl', c: '#7a4a2a', g: '#8a5634', gs: '#5a3218', rx: 3.8, ry: 3.4, n: 70 },
    DAL008: { t: 'bowl', c: '#b4532a', g: '#c4643a', gs: '#7a2e12', rx: 5, ry: 2.8, n: 60 }, DAL009: { t: 'bowl', c: '#5f8a2c', g: '#6f9a3a', gs: '#3f6212', rx: 3, ry: 2.4, n: 90 },
    DAL010: { t: 'bowl', c: '#a6784a', g: '#b4865a', gs: '#7a5230', rx: 2.6, ry: 2, n: 100 }, DAL011: { t: 'bowl', c: '#efe6d2', g: '#f7efdc', gs: '#2f2a24', rx: 4, ry: 3, n: 60 },
    DAL012: { t: 'bowl', c: '#b08a62', g: '#c09a72', gs: '#7a5a3a', rx: 3, ry: 2.4, n: 90 }, DAL013: { t: 'bowl', c: '#d8c49c', g: '#e4d2ac', gs: '#3a3a3a', rx: 4.2, ry: 3, n: 60 },
    DAL014: { t: 'bowl', c: '#8fa56a', g: '#9fb57a', gs: '#5f7540', rx: 3.6, ry: 3.4, n: 70 },
    OIL001: { t: 'bottle', c: '#f6c945', cap: '#ca8a04' }, OIL002: { t: 'bottle', c: '#d99a16', cap: '#92400e' },
    OIL003: { t: 'bottle', c: '#e9c35c', cap: '#15803d' }, OIL004: { t: 'bottle', c: '#f3dc84', cap: '#1d4ed8' },
    OIL005: { t: 'jar', c: '#f4cf6a', lid: '#15803d', label: 'DESI GHEE' },
    OIL006: { t: 'bottle', c: '#fef3c7', cap: '#15803d' }, OIL007: { t: 'bottle', c: '#b45309', cap: '#78350f' }, OIL008: { t: 'bottle', c: '#facc15', cap: '#b91c1c' },
    OIL009: { t: 'bottle', c: '#a3a635', cap: '#14532d' }, OIL010: { t: 'bottle', c: '#fbbf24', cap: '#ea580c' }, OIL011: { t: 'bottle', c: '#fde047', cap: '#ca8a04' },
    OIL012: { t: 'jar', c: '#fafaf9', lid: '#1d4ed8', label: 'BUFFALO GHEE' },
    DRY001: { t: 'milk' }, DRY002: { t: 'paneer' }, DRY003: { t: 'curd' }, DRY004: { t: 'butter' }, DRY005: { t: 'bread' },
    DRY006: { t: 'milk' }, DRY007: { t: 'curd' }, DRY008: { t: 'butter' }, DRY009: { t: 'paneer' }, DRY010: { t: 'curd' }, DRY011: { t: 'curd' },
    DRY012: { t: 'paneer' }, DRY013: { t: 'bottle', c: '#fde68a', cap: '#b45309' }, DRY014: { t: 'eggs' }, DRY015: { t: 'bread' }, DRY016: { t: 'biscuits' }, DRY017: { t: 'biscuits' },
    SPC001: { t: 'bowl', c: '#fbfbfb', g: '#ffffff', gs: '#dfe3ea', rx: 1.6, ry: 1.6, n: 120 }, SPC002: { t: 'bowl', c: '#f7f9fc', powder: 1, bowl: '#dbeafe' },
    SPC003: { t: 'jaggery' }, SPC004: { t: 'bowl', c: '#5b3a24', g: '#3f2615', gs: '#2a180c', rx: 3.6, ry: 1.4, n: 90 },
    SPC005: { t: 'bowl', c: '#f2a20f', powder: 1 }, SPC006: { t: 'bowl', c: '#9a7448', g: '#7d5a33', gs: '#5c3f20', rx: 4, ry: 1.3, n: 80 },
    SPC008: { t: 'bowl', c: '#d63a1c', powder: 1 }, SPC009: { t: 'bowl', c: '#a8864e', powder: 1 }, SPC010: { t: 'bowl', c: '#8a5a2c', powder: 1 },
    SPC011: { t: 'bowl', c: '#2e2620', g: '#3c322a', gs: '#14100c', rx: 2.4, ry: 2.4, n: 110 }, SPC012: { t: 'bowl', c: '#5a3a26', g: '#6a4630', gs: '#3a2414', rx: 1.8, ry: 1.8, n: 130 },
    SPC013: { t: 'bowl', c: '#5a321c', g: '#6a3e24', gs: '#3a1e0e', rx: 4.4, ry: 1.4, n: 70 }, SPC014: { t: 'bowl', c: '#8ba25a', g: '#9cb36a', gs: '#62783a', rx: 4, ry: 2.4, n: 70 },
    SPC015: { t: 'long', c: '#a0582a' }, SPC016: { t: 'bowl', c: '#8c7454', g: '#9c8464', gs: '#6a5434', rx: 2, ry: 1.3, n: 120 },
    SPC017: { t: 'bowl', c: '#b8862e', g: '#c8963e', gs: '#8a5e1a', rx: 2.2, ry: 1.6, n: 120 }, SPC018: { t: 'jaggery' },
    SPC019: { t: 'bowl', c: '#f2b8b0', g: '#f8cfc8', gs: '#d88e84', rx: 3.4, ry: 3, n: 70 },
    SPC020: { t: 'jar', c: '#5a3420', lid: '#7c2d12', label: 'COFFEE' }, SPC021: { t: 'bowl', c: '#6f7a3a', g: '#808b48', gs: '#4a5424', rx: 4, ry: 1.2, n: 90 },
    SPC022: { t: 'bowl', c: '#5a1e2a', g: '#6a2836', gs: '#3a0e18', rx: 4, ry: 3, n: 60 }, SPC023: { t: 'jar', c: '#e8a326', lid: '#92400e', label: 'HONEY' },
    SPC032: { t: 'bowl', c: '#e6cf86', powder: 1 },
    /* Drinks & Beverages (shown only if a photo is missing) */
    DRK001: { t: 'bottle', c: '#8a6d2e', cap: '#15803d' }, DRK002: { t: 'bottle', c: '#c9d86a', cap: '#15803d' }, DRK003: { t: 'bottle', c: '#7a1f3d', cap: '#4c0519' },
    DRK004: { t: 'bottle', c: '#f9a8d4', cap: '#be185d' }, DRK005: { t: 'bottle', c: '#f5e6c4', cap: '#b45309' }, DRK006: { t: 'bottle', c: '#c5d68a', cap: '#3f6212' },
    DRK007: { t: 'bottle', c: '#e9a3c0', cap: '#831843' }, DRK008: { t: 'bottle', c: '#d9f99d', cap: '#1d4ed8' }, DRK009: { t: 'bottle', c: '#fef08a', cap: '#65a30d' },
    DRK010: { t: 'bottle', c: '#d6b38a', cap: '#7c2d12' }, DRK011: { t: 'bottle', c: '#e0f2fe', cap: '#0369a1' }, DRK012: { t: 'bottle', c: '#fbbf24', cap: '#15803d' },
    DRK013: { t: 'bottle', c: '#fb923c', cap: '#c2410c' }, DRK014: { t: 'bottle', c: '#fcd34d', cap: '#b91c1c' }, DRK015: { t: 'bottle', c: '#f97316', cap: '#7c2d12' },
    DRK016: { t: 'bottle', c: '#9f1239', cap: '#4c0519' }, DRK017: { t: 'bottle', c: '#fde047', cap: '#65a30d' }, DRK018: { t: 'bottle', c: '#3b1d10', cap: '#dc2626' },
    DRK019: { t: 'bottle', c: '#ecfccb', cap: '#facc15' }, DRK020: { t: 'bottle', c: '#e7c873', cap: '#166534' }, DRK021: { t: 'bottle', c: '#b45309', cap: '#facc15' },
    DRK022: { t: 'bottle', c: '#c8a27a', cap: '#3f2a1d' }, DRK023: { t: 'milk' }, DRK024: { t: 'milk' },
    DRK025: { t: 'jar', c: '#65a30d', lid: '#14532d', label: 'MATCHA' }, DRK026: { t: 'jar', c: '#5b3a29', lid: '#7c2d12', label: 'COCOA' }, DRK027: { t: 'bottle', c: '#7c4a2d', cap: '#facc15' },
    SNK001: { t: 'biscuits' }, SNK002: { t: 'pouch', c: '#ea580c', label: 'NOODLES' }, SNK003: { t: 'box', c: '#2563eb', label: 'DETERGENT' },
    SNK004: { t: 'gel', c: '#16a34a' }, SNK005: { t: 'soap' }
  };

  /* small deterministic random so the same product always draws the same */
  function rng(seed) { let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const shade = (hex, amt) => {
    const n = parseInt(hex.slice(1), 16);
    const f = v => Math.max(0, Math.min(255, Math.round(v + 255 * amt)));
    return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
  };
  const grad = (id, a, b, vertical) => '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (vertical ? 0 : 1) + '" y2="' + (vertical ? 1 : 0) + '"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>';
  const shadow = (w) => '<ellipse cx="100" cy="170" rx="' + (w || 62) + '" ry="9" fill="#0f172a" opacity=".12"/>';

  const D = {
    bowl(a, r) {
      const bowl = a.bowl || '#ffffff';
      let s = '<defs>' + grad('h', shade(a.c, .08), shade(a.c, -.1), true) + grad('b', bowl, shade(bowl, -.12)) + '</defs>' + shadow(66) +
        '<ellipse cx="100" cy="116" rx="64" ry="17" fill="' + shade(bowl, -.18) + '"/>' +
        '<path d="M42 118 Q54 70 100 64 Q146 70 158 118 Z" fill="url(#h)"/>';
      if (a.powder) s += '<path d="M70 92 Q90 72 112 76" stroke="#fff" stroke-opacity=".45" stroke-width="5" fill="none" stroke-linecap="round"/>';
      else {
        const n = a.n || 70;
        for (let i = 0; i < n; i++) {
          const x = 48 + r() * 104, top = 66 + ((x - 100) / 54) ** 2 * 50 + 3, y = top + r() * Math.max(2, 116 - top);
          s += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="' + a.rx + '" ry="' + a.ry + '" transform="rotate(' + Math.round(r() * 180) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" fill="' + a.g + '" stroke="' + (a.gs || 'none') + '" stroke-width=".7"/>';
        }
      }
      return s + '<path d="M36 116 Q40 168 100 170 Q160 168 164 116 Q100 136 36 116Z" fill="url(#b)"/>' +
        '<path d="M36 116 Q100 136 164 116" stroke="' + shade(bowl, -.25) + '" stroke-width="2" fill="none"/>' +
        '<path d="M52 132 Q60 156 84 162" stroke="#fff" stroke-opacity=".7" stroke-width="5" fill="none" stroke-linecap="round"/>';
    },
    bottle(a) {
      return '<defs>' + grad('l', shade(a.c, .15), shade(a.c, -.15)) + '</defs>' + shadow(40) +
        '<rect x="84" y="22" width="32" height="18" rx="4" fill="' + a.cap + '"/><path d="M88 40h24v14q14 8 18 22v82q0 10-10 10H80q-10 0-10-10V76q4-14 18-22z" fill="url(#l)" stroke="' + shade(a.c, -.3) + '" stroke-width="1.5"/>' +
        '<rect x="78" y="80" width="8" height="74" rx="4" fill="#fff" opacity=".4"/>' +
        '<rect x="74" y="104" width="52" height="38" rx="5" fill="#fff"/><circle cx="100" cy="117" r="7" fill="' + a.c + '"/>' +
        '<path d="M100 108c-3 4-5 7-5 9a5 5 0 0 0 10 0c0-2-2-5-5-9z" fill="' + shade(a.c, -.3) + '"/>' +
        '<rect x="84" y="129" width="32" height="4" rx="2" fill="#cbd5e1"/>';
    },
    jar(a) {
      return '<defs>' + grad('j', shade(a.c, .1), shade(a.c, -.12)) + '</defs>' + shadow(54) +
        '<rect x="50" y="52" width="100" height="22" rx="7" fill="' + a.lid + '"/><rect x="50" y="52" width="100" height="6" rx="3" fill="#fff" opacity=".25"/>' +
        '<path d="M56 74h88v84q0 10-10 10H66q-10 0-10-10z" fill="url(#j)"/>' +
        '<rect x="56" y="98" width="88" height="40" fill="#fff"/><text x="100" y="124" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-size="13" font-weight="800" fill="#b45309">' + a.label + '</text>' +
        '<rect x="64" y="80" width="7" height="72" rx="3.5" fill="#fff" opacity=".35"/>';
    },
    pouch(a) {
      return shadow(52) + '<path d="M52 44h96l-4 120H56z" fill="' + a.c + '"/><path d="M52 44l6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6z" fill="' + shade(a.c, -.12) + '"/>' +
        '<ellipse cx="100" cy="102" rx="34" ry="28" fill="#fef3c7"/>' +
        [88, 96, 104, 112].map(y => '<path d="M72 ' + y + 'q7-7 14 0t14 0 14 0 14 0" stroke="#eab308" stroke-width="3" fill="none"/>').join('') +
        '<text x="100" y="150" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-size="13" font-weight="800" fill="#fff">' + a.label + '</text>';
    },
    box(a) {
      return shadow(56) + '<path d="M56 58l14-14h80l-14 14z" fill="' + shade(a.c, .2) + '"/><path d="M136 58l14-14v104l-14 14z" fill="' + shade(a.c, -.2) + '"/>' +
        '<rect x="56" y="58" width="80" height="104" fill="' + a.c + '"/>' +
        [[78, 86, 12], [102, 78, 8], [96, 100, 15], [118, 96, 6], [74, 110, 6]].map(c => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="#fff" opacity=".85"/>').join('') +
        '<rect x="62" y="128" width="68" height="22" rx="4" fill="#fff"/><text x="96" y="143" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-size="11" font-weight="800" fill="' + a.c + '">' + a.label + '</text>';
    },
    gel(a) {
      return '<defs>' + grad('g', shade(a.c, .15), shade(a.c, -.12)) + '</defs>' + shadow(42) +
        '<rect x="88" y="24" width="24" height="14" rx="3" fill="#0f172a"/><path d="M84 38h32v10q14 6 14 22v86q0 10-10 10H80q-10 0-10-10V70q0-16 14-22z" fill="url(#g)"/>' +
        '<circle cx="100" cy="112" r="22" fill="#fde047"/><circle cx="100" cy="112" r="16" fill="#facc15"/>' +
        '<path d="M100 96v32M84 112h32M89 101l22 22M111 101l-22 22" stroke="#fef9c3" stroke-width="2"/><rect x="78" y="62" width="7" height="88" rx="3.5" fill="#fff" opacity=".35"/>';
    },
    soap() {
      const bars = [[44, 92, '#fbcfe8'], [102, 92, '#bbf7d0'], [56, 56, '#fde68a'], [110, 60, '#ddd6fe']];
      return shadow(66) + bars.map(b => '<rect x="' + b[0] + '" y="' + b[1] + '" width="54" height="40" rx="14" fill="' + shade(b[2], -.08) + '"/><rect x="' + b[0] + '" y="' + (b[1] - 6) + '" width="54" height="38" rx="14" fill="' + b[2] + '"/><ellipse cx="' + (b[0] + 27) + '" cy="' + (b[1] + 12) + '" rx="16" ry="6" fill="#fff" opacity=".55"/>').join('') +
        '<rect x="40" y="132" width="120" height="22" rx="6" fill="#7c3aed"/><text x="100" y="147" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-size="12" font-weight="800" fill="#fff">PACK OF 4</text>';
    },
    onion() {
      const bulb = (x, y, s, id) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M0-58c22 8 46 34 44 66-2 28-22 42-44 42S-42 36-44 8C-46-24-22-50 0-58z" fill="url(#' + id + ')"/>' +
        '<path d="M0-56c-12 22-16 54-6 88M0-56c12 22 16 54 6 88M0-56c-26 20-34 58-22 86M0-56c26 20 34 58 22 86" stroke="#f9a8d4" stroke-opacity=".5" stroke-width="2" fill="none"/>' +
        '<path d="M0-58q-2-14 6-22" stroke="#a16207" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-8 48l-4 6M0 50v7M8 48l4 6" stroke="#a16207" stroke-width="2"/></g>';
      return '<defs>' + grad('o', '#b83280', '#6b1f4a') + '</defs>' + shadow(66) + bulb(132, 104, .8, 'o') + bulb(86, 112, 1, 'o');
    },
    tomato() {
      return '<defs>' + grad('t', '#f87171', '#b91c1c') + '</defs>' + shadow(66) +
        [[130, 104, 36], [80, 112, 46]].map(t => '<circle cx="' + t[0] + '" cy="' + t[1] + '" r="' + t[2] + '" fill="url(#t)"/><ellipse cx="' + (t[0] - t[2] * .4) + '" cy="' + (t[1] - t[2] * .4) + '" rx="' + t[2] * .22 + '" ry="' + t[2] * .14 + '" fill="#fff" opacity=".5"/><path d="M' + t[0] + ' ' + (t[1] - t[2]) + 'l-12-6 8 10-14 2 14 4-4 10 8-8 8 8-4-10 14-4-14-2 8-10z" fill="#15803d"/>').join('');
    },
    potato() {
      return '<defs>' + grad('p', '#e0b97a', '#a8793e') + '</defs>' + shadow(66) +
        '<ellipse cx="128" cy="100" rx="38" ry="28" transform="rotate(-20 128 100)" fill="url(#p)"/><ellipse cx="84" cy="120" rx="48" ry="34" transform="rotate(12 84 120)" fill="url(#p)"/>' +
        [[70, 110], [96, 128], [84, 136], [120, 92], [140, 106], [104, 112]].map(d => '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="2.4" fill="#7c5a2c" opacity=".7"/>').join('');
    },
    cauliflower() {
      const fl = [[100, 84, 20], [76, 94, 18], [124, 94, 18], [88, 106, 19], [112, 106, 19], [64, 110, 15], [136, 110, 15], [100, 118, 18]];
      return shadow(70) + '<path d="M30 130q20-60 70-30 50-30 70 30-30 30-70 34-40-4-70-34z" fill="#4d7c0f"/><path d="M40 130q30-30 60-10 30-20 60 10" stroke="#65a30d" stroke-width="4" fill="none"/>' +
        fl.map(f => '<circle cx="' + f[0] + '" cy="' + f[1] + '" r="' + f[2] + '" fill="#f1e7cc"/><circle cx="' + (f[0] - 4) + '" cy="' + (f[1] - 4) + '" r="' + f[2] * .6 + '" fill="#faf5e6"/>').join('');
    },
    brinjal() {
      return '<defs>' + grad('e', '#7e3fb0', '#3b1260') + '</defs>' + shadow(60) +
        '<path d="M120 62c30 8 34 50 10 82-22 30-70 34-82 12-12-22 14-46 34-62 18-14 22-36 38-32z" fill="url(#e)"/>' +
        '<path d="M74 132q8 10 24 6" stroke="#fff" stroke-opacity=".45" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        '<path d="M112 64l8-14 6 12 14-4-6 12 12 6-14 4z" fill="#4d7c0f"/><path d="M126 52q6-14 18-18" stroke="#4d7c0f" stroke-width="5" fill="none" stroke-linecap="round"/>';
    },
    cabbage() {
      return '<defs>' + grad('c', '#a3d977', '#4d8a2a') + '</defs>' + shadow(66) + '<circle cx="100" cy="106" r="60" fill="url(#c)"/>' +
        '<path d="M44 96q30-30 56-6M156 96q-30-30-56-6M60 140q20-40 40-36M140 140q-20-40-40-36" stroke="#d9f99d" stroke-width="3" fill="none"/>' +
        '<path d="M100 50v108M100 80l-22 22M100 80l22 22M100 110l-26 24M100 110l26 24" stroke="#ecfccb" stroke-opacity=".7" stroke-width="2.5" fill="none"/>';
    },
    capsicum() {
      return '<defs>' + grad('k', '#4ade80', '#15803d') + '</defs>' + shadow(56) +
        '<path d="M100 62c-30-6-52 14-50 46 2 30 16 54 34 56 8 1 12-6 16-6s8 7 16 6c18-2 32-26 34-56 2-32-20-52-50-46z" fill="url(#k)"/>' +
        '<path d="M100 64v94M78 70q-10 40 0 88M122 70q10 40 0 88" stroke="#166534" stroke-opacity=".35" stroke-width="3" fill="none"/>' +
        '<path d="M100 62q-2-16 10-26" stroke="#3f6212" stroke-width="7" fill="none" stroke-linecap="round"/>';
    },
    garlic() {
      return shadow(60) + '<path d="M100 56c26 18 56 30 54 64-2 30-26 44-54 44s-52-14-54-44c-2-34 28-46 54-64z" fill="#f8f4ec" stroke="#e4dccb" stroke-width="2"/>' +
        '<path d="M100 60q-24 40-10 102M100 60q24 40 10 102M100 60q-46 34-40 92M100 60q46 34 40 92" stroke="#d8cdb6" stroke-width="2" fill="none"/>' +
        '<path d="M100 58q-4-18 4-28" stroke="#c9b48a" stroke-width="6" fill="none" stroke-linecap="round"/>';
    },
    ginger() {
      const k = [[70, 120, 30, 18, 10], [104, 112, 34, 20, -8], [138, 98, 24, 15, -30], [88, 92, 18, 12, -60], [126, 130, 18, 12, 30]];
      return '<defs>' + grad('gi', '#e6c08a', '#b4874c') + '</defs>' + shadow(66) +
        k.map(e => '<ellipse cx="' + e[0] + '" cy="' + e[1] + '" rx="' + e[2] + '" ry="' + e[3] + '" transform="rotate(' + e[4] + ' ' + e[0] + ' ' + e[1] + ')" fill="url(#gi)"/>').join('') +
        '<path d="M62 116q8-6 16 0M98 108q8-6 16 0M132 96q6-6 12 0" stroke="#8a6534" stroke-width="2" fill="none"/>';
    },
    chilli() {
      const c = (y, rot, col) => '<g transform="rotate(' + rot + ' 100 110)">' +
        '<path d="M58 ' + y + 'Q122 ' + (y - 6) + ' 150 ' + (y + 62) + '" stroke="' + col + '" stroke-width="15" stroke-linecap="round" fill="none"/>' +
        '<path d="M66 ' + (y - 3) + 'Q118 ' + (y - 8) + ' 140 ' + (y + 40) + '" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round" fill="none"/>' +
        '<path d="M58 ' + y + 'q-10-2-16-12" stroke="#3f6212" stroke-width="6" stroke-linecap="round" fill="none"/></g>';
      return shadow(66) + c(72, -6, '#15803d') + c(88, 4, '#22c55e') + c(104, 14, '#16a34a');
    },
    /* long vegetables (carrot, bhindi, gourds, beans, drumstick…): three of them, shaped by the entry */
    long(a, r) {
      const w = a.w || 14, k = a.taper ? .3 : 1, id = 'lg' + (a.c || '').slice(1);
      const one = (y, rot) => {
        const x0 = 48, x1 = 156, L = x1 - x0;
        let s = '<g transform="rotate(' + rot + ' 100 110)"><path d="M' + x0 + ' ' + y + 'C' + (x0 + L * .2) + ' ' + (y - w) + ' ' + (x0 + L * .8) + ' ' + (y - w * k) + ' ' + x1 + ' ' + y +
          'C' + (x0 + L * .8) + ' ' + (y + w * k) + ' ' + (x0 + L * .2) + ' ' + (y + w) + ' ' + x0 + ' ' + y + 'z" fill="url(#' + id + ')"/>';
        if (a.ridges) for (let i = -1; i <= 1; i++) s += '<path d="M' + (x0 + 8) + ' ' + (y + i * w * .45) + 'Q100 ' + (y + i * w * .6) + ' ' + (x1 - 6) + ' ' + (y + i * w * .3 * k) + '" stroke="' + a.c2 + '" stroke-opacity=".55" stroke-width="2" fill="none"/>';
        if (a.bumps) for (let i = 0; i < 16; i++) s += '<circle cx="' + (x0 + 12 + r() * (L - 24)) + '" cy="' + (y + (r() - .5) * w * 1.2 * (a.taper ? .6 : 1)) + '" r="2.2" fill="' + a.c2 + '" opacity=".6"/>';
        if (a.seeds) for (let i = 0; i < 5; i++) s += '<circle cx="' + (x0 + 18 + i * L * .17) + '" cy="' + y + '" r="' + w * .45 + '" fill="' + shade(a.c, .1) + '" opacity=".7"/>';
        s += '<path d="M' + (x0 + 12) + ' ' + (y - w * .45) + 'Q100 ' + (y - w * .75) + ' ' + (x1 - 24) + ' ' + (y - w * .3 * k) + '" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>';
        s += a.leaf ? '<path d="M' + x0 + ' ' + y + 'q-14-10-22-26M' + x0 + ' ' + y + 'q-18-2-30-12M' + x0 + ' ' + y + 'q-8-16-8-32" stroke="#15803d" stroke-width="5" fill="none" stroke-linecap="round"/>'
          : '<path d="M' + x0 + ' ' + y + 'q-8-2-12-10" stroke="' + (a.stem || '#3f6212') + '" stroke-width="5" fill="none" stroke-linecap="round"/>';
        return s + '</g>';
      };
      return '<defs>' + grad(id, shade(a.c, .1), a.c2, true) + '</defs>' + shadow(66) + one(76, -8) + one(104, 2) + one(132, 12);
    },
    /* a bunch of leafy greens (palak, methi, coriander, mint) */
    leafy(a, r) {
      let s = shadow(56) + '<path d="M100 168l-6-60M100 168l6-60M100 168l-22-54M100 168l22-54M100 168l-36-40M100 168l36-40" stroke="#4d7c0f" stroke-width="3"/>';
      const n = a.n || 22, sz = a.s || 14;
      for (let i = 0; i < n; i++) {
        const ang = -150 + r() * 120, d = 36 + r() * 48, x = 100 + Math.cos(ang * Math.PI / 180) * d, y = 122 + Math.sin(ang * Math.PI / 180) * d;
        s += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="' + (sz * (a.round ? .9 : 1.25)).toFixed(1) + '" ry="' + (sz * .75).toFixed(1) + '" transform="rotate(' + (ang + 90).toFixed(0) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" fill="' + (i % 3 ? a.c : a.c2) + '" stroke="' + a.c2 + '" stroke-width="1"/>';
      }
      return s + '<rect x="88" y="138" width="24" height="10" rx="3" fill="#b45309"/>';
    },
    peas() {
      return shadow(66) + '<path d="M44 110q56-50 116-8-58 44-116 8z" fill="#4ade80" stroke="#15803d" stroke-width="2"/>' +
        [64, 84, 104, 124, 142].map((x, i) => '<circle cx="' + x + '" cy="' + (106 - (i === 4 ? 0 : 2)) + '" r="9" fill="#16a34a"/><circle cx="' + (x - 3) + '" cy="103" r="3" fill="#bbf7d0"/>').join('') +
        '<path d="M44 110q-8-10-6-22" stroke="#3f6212" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        [[66, 150], [90, 156], [120, 152], [140, 146]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="9" fill="#22c55e"/>').join('');
    },
    eggs() {
      return '<defs>' + grad('eg', '#fdf2e9', '#e8c9a8') + '</defs>' + shadow(70) + '<path d="M34 132h132l-10 30H44z" fill="#d6d3d1" stroke="#a8a29e" stroke-width="2"/>' +
        [[58, 112, 0], [100, 108, 1], [142, 112, 0], [79, 96, 1], [121, 96, 0]].map(e => '<ellipse cx="' + e[0] + '" cy="' + e[1] + '" rx="19" ry="25" fill="' + (e[2] ? 'url(#eg)' : '#d9a066') + '" stroke="' + (e[2] ? '#d6b894' : '#b07a3e') + '" stroke-width="1.5"/><ellipse cx="' + (e[0] - 6) + '" cy="' + (e[1] - 9) + '" rx="5" ry="8" fill="#fff" opacity=".45"/>').join('');
    },
    banana() {
      return '<defs>' + grad('bn', '#fde047', '#eab308') + '</defs>' + shadow(66) +
        [0, 12, 24].map(o => '<path d="M50 ' + (70 + o) + 'q20 70 104 56l2 8q-96 20-114-58z" fill="url(#bn)" stroke="#ca8a04" stroke-width="1.5"/>').join('') +
        '<path d="M44 62l12 10M44 74l10 8" stroke="#713f12" stroke-width="6" stroke-linecap="round"/>';
    },
    fruit(a) {
      return '<defs>' + grad('f', shade(a.c, .12), a.c2) + '</defs>' + shadow(66) +
        [[132, 102, 34], [82, 114, 44]].map(f => '<circle cx="' + f[0] + '" cy="' + f[1] + '" r="' + f[2] + '" fill="url(#f)"/><ellipse cx="' + (f[0] - f[2] * .4) + '" cy="' + (f[1] - f[2] * .4) + '" rx="' + f[2] * .25 + '" ry="' + f[2] * .15 + '" fill="#fff" opacity=".45"/>' +
          (a.crown ? '<path d="M' + (f[0] - 8) + ' ' + (f[1] - f[2] + 2) + 'l3-10 5 6 5-6 3 10z" fill="' + a.c2 + '"/>' : '<path d="M' + f[0] + ' ' + (f[1] - f[2]) + 'q2-10 8-14" stroke="#713f12" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M' + (f[0] + 4) + ' ' + (f[1] - f[2] - 6) + 'q14-8 20 2-12 6-20-2z" fill="#16a34a"/>') +
          (a.dots ? [[-.3, .1], [.2, -.2], [.1, .3], [-.1, -.3]].map(d => '<circle cx="' + (f[0] + d[0] * f[2]) + '" cy="' + (f[1] + d[1] * f[2]) + '" r="1.4" fill="' + a.c2 + '" opacity=".5"/>').join('') : '')).join('');
    },
    milk() {
      return shadow(46) + '<path d="M72 64l12-24h32l12 24v96q0 8-8 8H80q-8 0-8-8z" fill="#fff" stroke="#cbd5e1" stroke-width="2"/><path d="M84 40h32l-4-12H88z" fill="#2563eb"/>' +
        '<rect x="72" y="92" width="56" height="44" fill="#dbeafe"/><path d="M72 120q14-10 28 0t28 0v16H72z" fill="#2563eb"/><text x="100" y="112" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-size="13" font-weight="800" fill="#1d4ed8">MILK</text>';
    },
    paneer() {
      const cube = (x, y, s) => '<path d="M' + x + ' ' + y + 'l' + s + ' -' + s / 2 + 'l' + s + ' ' + s / 2 + 'l-' + s + ' ' + s / 2 + 'z" fill="#fffdf6"/><path d="M' + x + ' ' + y + 'v' + s + 'l' + s + ' ' + s / 2 + 'v-' + s + 'z" fill="#efe6cf"/><path d="M' + (x + s) + ' ' + (y + s / 2) + 'v' + s + 'l' + s + ' -' + s / 2 + 'v-' + s + 'z" fill="#e2d6b6"/>';
      return shadow(70) + '<ellipse cx="100" cy="146" rx="74" ry="16" fill="#e2e8f0"/>' + cube(36, 112, 34) + cube(100, 112, 34) + cube(66, 84, 34);
    },
    curd() {
      return shadow(60) + '<path d="M44 86h112l-10 72q-2 10-12 10H66q-10 0-12-10z" fill="#c2410c"/><ellipse cx="100" cy="86" rx="56" ry="14" fill="#9a3412"/>' +
        '<ellipse cx="100" cy="86" rx="50" ry="11" fill="#fffdf7"/><path d="M80 84q20-8 40 0" stroke="#e7e1d1" stroke-width="3" fill="none"/>' +
        '<path d="M58 120h84" stroke="#fdba74" stroke-width="4"/>';
    },
    butter() {
      return shadow(62) + '<rect x="40" y="132" width="120" height="16" rx="8" fill="#e2e8f0"/><path d="M52 132V96l20-16h70v52z" fill="#fde68a"/><path d="M52 96l20-16h70l-20 16z" fill="#fef3c7"/><path d="M122 96l20-16v52l-20 0z" fill="#facc15"/>' +
        '<rect x="52" y="96" width="70" height="36" fill="#fde047"/>';
    },
    bread() {
      return '<defs>' + grad('br', '#d97706', '#92400e', true) + '</defs>' + shadow(66) +
        '<path d="M38 102q0-36 40-36 10-12 22-12t22 12q40 0 40 36v52q0 10-10 10H48q-10 0-10-10z" fill="url(#br)"/>' +
        '<path d="M70 70q-6 14 0 28M100 60q-6 16 0 36M130 70q-6 14 0 28" stroke="#fcd34d" stroke-opacity=".6" stroke-width="4" fill="none" stroke-linecap="round"/>';
    },
    jaggery() {
      const blk = (x, y) => '<path d="M' + x + ' ' + y + 'q20-14 44-2v34q-22 10-44 0z" fill="#92521d"/><path d="M' + x + ' ' + y + 'q22 10 44-2" stroke="#c07a3a" stroke-width="3" fill="none"/>';
      return shadow(66) + blk(40, 108) + blk(112, 108) + blk(74, 84) + '<path d="M84 92q10-4 20 0" stroke="#e0a868" stroke-width="2" fill="none"/>';
    },
    biscuits() {
      return shadow(66) + [[64, 112], [100, 100], [136, 112]].map(b => '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="32" fill="#d6a15c" stroke="#a86f2e" stroke-width="2"/>' +
        [[-12, -10], [10, -12], [0, 4], [-14, 12], [14, 10]].map(d => '<circle cx="' + (b[0] + d[0]) + '" cy="' + (b[1] + d[1]) + '" r="2" fill="#8a5420"/>').join('')).join('');
    }
  };

  /* returns an SVG data URI for the product, or '' when there is no drawing for it */
  AD.productArt = function (sku, cat) {
    const a = ART[sku];
    const c = (AD.catById && AD.catById(cat)) || { tint: '#f1f5f9' };
    if (!a || !D[a.t]) return '';
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="' + c.tint + '"/><circle cx="100" cy="104" r="84" fill="#fff" opacity=".55"/>' + D[a.t](a, rng(sku)) + '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };
})();
