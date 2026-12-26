/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan: the warehouses that city orders are collected from, and how long the ride to the customer takes.
   Every city order is picked up at the warehouse nearest to the customer's pincode. The list is in Shop settings, one per line:
   a name and its pincode. The ride is an ESTIMATE between the two areas (SPOT; for an area we have no position for, the middle of its pincode):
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
  /* areas that are not in the middle of their pincode: "pincode|area": [latitude, longitude] (© OpenStreetMap contributors) */
  const SPOT = {
    '411014|vadgaon sheri': [18.5504, 73.9172],
    '411016|gokhalenagar': [18.5406, 73.8336],
    '411027|sangavi': [18.5741, 73.8204],
    '411033|jambhe': [18.6364, 73.7031],
    '411033|thathawade': [18.6154, 73.7502],
    '411041|nanded': [18.4572, 73.8029],
    '411044|yamunanagar': [18.6641, 73.7868],
    '411047|lohegaon': [18.5959, 73.9247],
    '411057|hinjewadi': [18.5928, 73.7382],
    '411060|mohamadwadi': [18.4733, 73.9238],
    '412308|vadki': [18.43, 73.9808],
    '412105|charholi': [18.6531, 73.9079],
    '412101|kiwale': [18.695, 73.7344],
    '411001|koregaon park': [18.5366, 73.8933],
    '411004|erandwane': [18.5087, 73.8318],
    '411045|balewadi': [18.582, 73.769],
    '411021|pashan': [18.5387, 73.7953],
    '411048|nibm road': [18.4642, 73.9029],
    '411028|hadapsar': [18.527, 73.9278],
    '411014|kharadi': [18.5513, 73.9417],
    '411006|kalyani nagar': [18.5481, 73.9026],
    '411006|yerawada': [18.5656, 73.8866],
    '411015|dhanori': [18.5907, 73.8913],
    '412207|kesnand': [18.5727, 74.0219],
    '412307|manjari': [18.5236, 73.9872],
    '411001|sachapir street': [18.5151, 73.8763],
    '411002|bajirao road': [18.5062, 73.8536],
    '411002|nana peth': [18.5148, 73.8688],
    '411003|ammunition factory khadki': [18.5674, 73.8581],
    '411003|khadki bazar': [18.569, 73.8558],
    '411004|film institute': [18.5133, 73.8267],
    '411006|yerwada': [18.5453, 73.8866],
    '411011|mangalwar peth (pune)': [18.5301, 73.8651],
    '411020|botanical garden (pune)': [18.5658, 73.8251],
    '411021|armament': [18.5378, 73.7963],
    '411021|sus': [18.5537, 73.7527],
    '411025|khanapur haveli': [18.4007, 73.7318],
    '411030|s.p. college': [18.5079, 73.8495],
    '411030|narayan peth': [18.5156, 73.8511],
    '411030|shaniwar peth (pune)': [18.5193, 73.8525],
    '411037|market yard (pune)': [18.4878, 73.8575],
    '411037|t.v. nagar': [18.4948, 73.8649],
    '411041|sinhgad technical education society': [18.4889, 73.7912],
    '411041|dhayari': [18.4374, 73.819],
    '411042|ghorpade peth': [18.4998, 73.8641],
    '411042|guruwar peth': [18.5114, 73.8576],
    '411045|baner gaon': [18.56, 73.7875],
    '411048|kondhwa bk': [18.4576, 73.8866],
    '411052|navsahyadri': [18.4956, 73.8282],
    '411062|talwade': [18.6967, 73.7916],
    '412101|ravet': [18.6433, 73.7451],
    '412101|dehu road': [18.68, 73.7343],
    '412105|moshi': [18.6523, 73.8442],
    '412105|alandi': [18.6772, 73.8981],
    '411017|kalewadi': [18.607, 73.7835],
    '411033|punawale': [18.6383, 73.7462],
    '411039|bhosarigoan': [18.6246, 73.8486],
    '411057|marunji': [18.6117, 73.7156],
    '412101|salumbre': [18.6665, 73.6924],
    '412307|manjari bk': [18.5122, 73.9719]

  };
  AD.pinXY = pin => XY[pin] || null;
  AD.placeXY = (pin, area) => (XY[pin] && SPOT[pin + '|' + String(area || '').trim().toLowerCase()]) || XY[pin] || null;
  AD.SPOTS = SPOT;
  /* "Karve Nagar 411052" per line → [{ name, pin }]; without a usable list, everything leaves from the shop itself */
  AD.hubs = s => {
    const l = String(s.hubs || '').split('\n').map(x => /^\s*(.*?)[\s,–-]*(\d{6})\s*$/.exec(x)).filter(m => m && XY[m[2]]).map(m => ({ name: m[1] || m[2], pin: m[2], xy: AD.placeXY(m[2], m[1]) }));
    return l.length ? l : [{ name: s.shopName || 'shop', pin: String(s.pincode), xy: AD.pinXY(s.pincode), shop: true }];
  };
  const roadKm = (p, q) => {
    if (!p || !q) return null;
    const x = (p[1] - q[1]) * Math.cos(18.53 * Math.PI / 180) * 111.32, y = (p[0] - q[0]) * 110.6;
    return Math.max(1, Math.sqrt(x * x + y * y) * ROADS);
  };
  /* the nearest warehouse to an area (or the middle of the pincode): { name, label, pin, xy, km, ride (minutes), total (minutes from the order) }; null when we can't tell */
  AD.hubFor = (pin, s, area) => {
    let best = null; const at = AD.placeXY(String(pin), area);
    AD.hubs(s).forEach(h => {
      const km = roadKm(h.xy, at);
      if (km != null && (!best || km < best.km)) best = Object.assign({}, h, { km });
    });
    if (best) {
      best.km = Math.max(1, best.km); best.ride = best.km / SPEED * 60; best.total = LEAVE + best.ride;
      best.label = best.shop ? best.name + ' shop' : best.name + ' warehouse';
    }
    return best;
  };
  /* can every city pincode, and every area with its own position, be reached in the promised time?
     → { pins, missed: [{ pin, area, hub }] }, the longest first and one line per pincode */
  AD.coverage = s => {
    const pins = Object.keys(XY).filter(p => AD.sameCity(p, s.pincode)), worst = {};
    const see = (pin, area) => { const x = { pin, area, hub: AD.hubFor(pin, s, area) }, t = x.hub ? x.hub.total : 999; if (!worst[pin] || t > worst[pin].t) worst[pin] = Object.assign(x, { t }); };
    pins.forEach(p => see(p, ''));
    Object.keys(SPOT).forEach(k => { const i = k.indexOf('|'), p = k.slice(0, i), a = k.slice(i + 1); if (pins.includes(p) && !AD.isFarArea(p, a)) see(p, a); });
    return { pins, missed: pins.map(p => worst[p]).filter(x => x.t > (+s.etaMins || 20) + 0.05).sort((a, b) => b.t - a.t) };
  };
})();
