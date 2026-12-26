/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan: the warehouses that city orders are collected from, and how long the ride to the customer takes.
   Every city order is picked up at the warehouse nearest to the customer's pincode. The list is in Shop settings, one per line:
   a name and its pincode. The ride is an ESTIMATE from the middle of one pincode area to the middle of the other:
   straight-line distance × 1.35 for the roads, at 20 km/h, and at least 1 km. Packing and handing over take the first 5 minutes.
   The shop has one stock for all warehouses: the app does not know what each one holds. */
(function () {
  'use strict';
  const AD = window.AD;
  const SPEED = 20, ROADS = 1.35, LEAVE = 5;
  /* middle of each Pune pincode area: latitude, longitude (© OpenStreetMap contributors; a few are approximate) */
  const XY = {
    411001: [18.5216, 73.8718], 411002: [18.5114, 73.8540], 411003: [18.5682, 73.8508], 411004: [18.5159, 73.8412], 411005: [18.5326, 73.8513],
    411006: [18.5587, 73.8955], 411007: [18.5619, 73.8102], 411008: [18.5387, 73.7953], 411009: [18.4978, 73.8471], 411011: [18.5214, 73.8596],
    411012: [18.5817, 73.8327], 411013: [18.5112, 73.9274], 411014: [18.5704, 73.9133], 411015: [18.5726, 73.8783], 411016: [18.5314, 73.8375],
    411017: [18.6150, 73.8020], 411018: [18.6232, 73.8020], 411019: [18.6404, 73.7917], 411020: [18.5503, 73.8458], 411021: [18.5210, 73.7781],
    411022: [18.4961, 73.9192], 411023: [18.4670, 73.7931], 411024: [18.4392, 73.7758], 411025: [18.4122, 73.7666], 411026: [18.6319, 73.8274],
    411027: [18.5982, 73.7978], 411028: [18.4970, 73.9410], 411030: [18.5108, 73.8502], 411031: [18.5966, 73.8461], 411032: [18.5804, 73.9182],
    411033: [18.6093, 73.7729], 411034: [18.6081, 73.8209], 411035: [18.6486, 73.7647], 411036: [18.5343, 73.9298], 411037: [18.4752, 73.8562],
    411038: [18.5073, 73.8057], 411039: [18.6210, 73.8501], 411040: [18.4884, 73.8987], 411041: [18.4675, 73.8254], 411042: [18.5005, 73.8529],
    411043: [18.4654, 73.8502], 411044: [18.6598, 73.7773], 411045: [18.5590, 73.7845], 411046: [18.4537, 73.8563], 411047: [18.5990, 73.9280],
    411048: [18.4780, 73.8941], 411051: [18.4783, 73.8238], 411052: [18.4894, 73.8213], 411057: [18.6022, 73.7644], 411058: [18.4820, 73.8002],
    411060: [18.4516, 73.8928], 411061: [18.5874, 73.8213], 411062: [18.6642, 73.8267],
    412101: [18.6880, 73.7344], 412105: [18.6650, 73.8850], 412207: [18.5806, 73.9833], 412307: [18.5153, 73.9747], 412308: [18.4572, 74.0022]
  };
  AD.pinXY = pin => XY[pin] || null;
  /* "Karve Nagar 411052" per line → [{ name, pin }]; without a usable list, everything leaves from the shop itself */
  AD.hubs = s => {
    const l = String(s.hubs || '').split('\n').map(x => /^\s*(.*?)[\s,–-]*(\d{6})\s*$/.exec(x)).filter(m => m && XY[m[2]]).map(m => ({ name: m[1] || m[2], pin: m[2] }));
    return l.length ? l : [{ name: s.shopName || 'shop', pin: String(s.pincode), shop: true }];
  };
  const roadKm = (a, b) => {
    const p = XY[a], q = XY[b]; if (!p || !q) return null;
    const x = (p[1] - q[1]) * Math.cos(18.53 * Math.PI / 180) * 111.32, y = (p[0] - q[0]) * 110.6;
    return Math.max(1, Math.sqrt(x * x + y * y) * ROADS);
  };
  /* the nearest warehouse to a pincode: { name, label, pin, km, ride (minutes), total (minutes from the order) }; null when we can't tell */
  AD.hubFor = (pin, s) => {
    let best = null;
    AD.hubs(s).forEach(h => {
      const km = h.pin === String(pin) && XY[h.pin] ? 0.99 : roadKm(h.pin, String(pin));   /* one in the customer's own pincode always wins */
      if (km != null && (!best || km < best.km)) best = Object.assign({}, h, { km });
    });
    if (best) {
      best.km = Math.max(1, best.km); best.ride = best.km / SPEED * 60; best.total = LEAVE + best.ride;
      best.label = best.shop ? best.name + ' shop' : best.name + ' warehouse';
    }
    return best;
  };
  /* can every city pincode be reached in the promised time? → { pins, missed: [{ pin, hub }] }, longest first */
  AD.coverage = s => {
    const pins = Object.keys(XY).filter(p => AD.sameCity(p, s.pincode));
    const missed = pins.map(pin => ({ pin, hub: AD.hubFor(pin, s) })).filter(x => !x.hub || x.hub.total > (+s.etaMins || 15) + 0.05);
    return { pins, missed: missed.sort((a, b) => (b.hub ? b.hub.total : 999) - (a.hub ? a.hub.total : 999)) };
  };
})();
