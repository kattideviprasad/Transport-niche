/**
 * Builds lib/india-map.json: India's outline as one SVG path, and amber route
 * polylines from Hyderabad along the real national-highway corridors.
 *
 * Outline source: Natural Earth 1:10m Admin-0 countries, India point of view
 * (ne_10m_admin_0_countries_ind, public domain). This is the Government of
 * India's official depiction: the whole of Jammu & Kashmir and Ladakh, as on
 * Survey of India maps. Usage: node scripts/make-map.mjs <path-to-india-feature.json>
 */
import fs from "node:fs";

const src = process.argv[2];
const feature = JSON.parse(fs.readFileSync(src, "utf8"));

// Equirectangular, longitudes scaled by cos(22°): close enough at this scale.
const LON0 = 68, LAT0 = 37.3, K = Math.cos((22 * Math.PI) / 180), S = 34;
const px = ([lon, lat]) => [(lon - LON0) * K * S + 12, (LAT0 - lat) * S + 12];
const W = Math.ceil((97.5 - LON0) * K * S + 24);
const H = Math.ceil((LAT0 - 6.5) * S + 24);

// Ramer-Douglas-Peucker
function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let idx = 0, max = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    const d = Math.abs((b[1] - a[1]) * p[0] - (b[0] - a[0]) * p[1] + b[0] * a[1] - b[1] * a[0]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
    if (d > max) { max = d; idx = i; }
  }
  if (max <= eps) return [a, b];
  return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)];
}
const area = (r) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const f1 = (n) => Math.round(n * 10) / 10;

const polys = feature.geometry.type === "MultiPolygon" ? feature.geometry.coordinates : [feature.geometry.coordinates];
let d = "";
let kept = 0;
for (const poly of polys) {
  const ring = poly[0].map(px);
  const a = area(ring);
  if (a < 0.02) continue; // sub-pixel specks (Lakshadweep's atolls stay)
  // Closed ring: RDP needs distinct endpoints, so split at the point farthest from the start.
  let far = 0, fd = 0;
  ring.forEach((p, i) => { const dd = Math.hypot(p[0] - ring[0][0], p[1] - ring[0][1]); if (dd > fd) { fd = dd; far = i; } });
  const eps = a > 400 ? 0.9 : 0.35;
  const simple = [...rdp(ring.slice(0, far + 1), eps).slice(0, -1), ...rdp(ring.slice(far), eps)];
  if (simple.length < 4) {
    // Tiny islands: keep them as small diamonds so they still show.
    const [cx, cy] = [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
    const r = 0.9;
    d += `M${f1(cx)} ${f1(cy - r)}L${f1(cx + r)} ${f1(cy)}L${f1(cx)} ${f1(cy + r)}L${f1(cx - r)} ${f1(cy)}Z`;
    kept++;
    continue;
  }
  kept++;
  d += "M" + simple.map((p) => `${f1(p[0])} ${f1(p[1])}`).join("L") + "Z";
}

// Routes: [lat, lon] waypoints along the highway corridors.
const HYD = [17.385, 78.4867];
const routes = [
  { city: "Warangal", km: 145, road: "NH163", via: [[17.51, 78.89], [17.72, 79.15], [17.9689, 79.5941]] },
  { city: "Vijayawada", km: 275, road: "NH65", via: [[17.14, 79.62], [16.99, 79.97], [16.5062, 80.648]] },
  { city: "Nagpur", km: 500, road: "NH44", via: [[18.32, 78.34], [19.1, 78.34], [19.66, 78.53], [20.02, 78.53], [21.1458, 79.0882]] },
  { city: "Pune", km: 560, road: "NH65", via: [[17.62, 78.08], [17.68, 77.61], [17.77, 77.13], [17.6599, 75.9064], [18.12, 75.02], [18.5204, 73.8567]] },
  { city: "Bengaluru", km: 575, road: "NH44", via: [[16.76, 78.14], [15.8281, 78.0373], [14.6819, 77.6006], [14.08, 77.59], [12.9716, 77.5946]] },
  { city: "Visakhapatnam", km: 620, road: "NH65 · NH16", via: [[17.14, 79.62], [16.99, 79.97], [16.5062, 80.648], [16.71, 81.1], [17.0005, 81.804], [17.28, 82.4], [17.6868, 83.2185]] },
  { city: "Chennai", km: 630, road: "NH65 · NH16", via: [[17.14, 79.62], [16.99, 79.97], [16.5062, 80.648], [15.5057, 80.0499], [14.4426, 79.9865], [14.15, 79.85], [13.0827, 80.2707]] },
  { city: "Mumbai", km: 710, road: "NH65 · NH48", via: [[17.62, 78.08], [17.68, 77.61], [17.77, 77.13], [17.6599, 75.9064], [18.12, 75.02], [18.5204, 73.8567], [18.75, 73.41], [18.99, 73.12], [19.076, 72.8777]] },
  { city: "Kolkata", km: 1490, road: "NH16", via: [[17.14, 79.62], [16.99, 79.97], [16.5062, 80.648], [17.0005, 81.804], [17.6868, 83.2185], [18.3, 83.9], [19.31, 84.79], [20.2961, 85.8245], [21.49, 86.93], [22.34, 87.23], [22.5726, 88.3639]] },
  { city: "Delhi", km: 1560, road: "NH44", via: [[19.1, 78.34], [20.02, 78.53], [21.1458, 79.0882], [22.09, 79.54], [22.6, 79.6], [23.84, 78.74], [25.45, 78.57], [26.22, 78.18], [27.18, 78.01], [27.49, 77.67], [28.6139, 77.209]] },
];

// Cardinal spline (low tension, so sharp highway junctions don't loop), sampled into a polyline.
function smooth(pts, steps = 10, tension = 0.22) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || pts[i + 1];
    const m1 = [0, 1].map((k) => tension * (p2[k] - p0[k]));
    const m2 = [0, 1].map((k) => tension * (p3[k] - p1[k]));
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      out.push([0, 1].map((k) => h00 * p1[k] + h10 * m1[k] + h01 * p2[k] + h11 * m2[k]));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const toXY = ([lat, lon]) => px([lon, lat]);
const origin = toXY(HYD);
const outRoutes = routes.map((r) => {
  const pts = smooth([HYD, ...r.via].map(toXY));
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return {
    city: r.city,
    km: r.km,
    road: r.road,
    d: "M" + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join("L"),
    len: Math.ceil(len),
    end: pts[pts.length - 1].map(f1),
  };
});

const out = { w: W, h: H, outline: d, origin: origin.map(f1), routes: outRoutes };
fs.writeFileSync(new URL("../lib/india-map.json", import.meta.url), JSON.stringify(out));
console.log(`viewBox 0 0 ${W} ${H}; ${kept} polygons; outline ${(d.length / 1024).toFixed(1)} KB`);
