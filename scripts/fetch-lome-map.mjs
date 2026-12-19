/**
 * Télécharge les routes, la côte et les lieux de Lomé (OpenStreetMap, ODbL)
 * et écrit un JSON compact pour le jeu. Relancer : node scripts/fetch-lome-map.mjs
 */
import { writeFileSync } from 'node:fs';

const SOUTH = 6.115;
const WEST = 1.185;
const NORTH = 6.235;
const EAST = 1.305;
const BBOX = `${SOUTH},${WEST},${NORTH},${EAST}`;

const QUERY = `
[out:json][timeout:90];
(
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary|motorway_link|trunk_link|primary_link|secondary_link)$"](${BBOX});
  way["natural"="coastline"](${BBOX});
  way["natural"="water"](${BBOX});
  way["waterway"="riverbank"](${BBOX});
  node["name"~"Marché|Université|Indépendance|Kégué|Kegue|Port|Agoè|Agoe|Adidogomé|Tokoin|Nyékonakpoè|Kodjoviakopé|Déckon|Hédzranawoé"](${BBOX});
);
out body;
>;
out skel qt;
`;

function simplify(points, epsilon) {
  if (points.length < 3) return points;
  const keep = new Array(points.length).fill(false);
  keep[0] = keep[points.length - 1] = true;
  const stack = [[0, points.length - 1]];
  const dist = (p, a, b) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    return Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / len;
  };
  while (stack.length) {
    const [s, e] = stack.pop();
    let max = 0;
    let idx = -1;
    for (let i = s + 1; i < e; i += 1) {
      const d = dist(points[i], points[s], points[e]);
      if (d > max) {
        max = d;
        idx = i;
      }
    }
    if (idx >= 0 && max > epsilon) {
      keep[idx] = true;
      stack.push([s, idx], [idx, e]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

const origin = { lat: 6.17, lon: 1.25 };
const mPerDegLat = 110540;
const mPerDegLon = 111320 * Math.cos((origin.lat * Math.PI) / 180);

function project(lat, lon) {
  const x = (lon - origin.lon) * mPerDegLon;
  const z = -(lat - origin.lat) * mPerDegLat;
  return [Math.round(x * 10) / 10, Math.round(z * 10) / 10];
}

const endpoints = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

let payload = null;
let lastError = null;
for (const url of endpoints) {
  try {
    console.log('fetch', url);
    const res = await fetch(url, {
      method: 'POST',
      body: QUERY,
      headers: { 'Content-Type': 'text/plain', 'User-Agent': 'togo-story-game/0.2' },
    });
    if (!res.ok) throw new Error(`${url} ${res.status}`);
    payload = await res.json();
    console.log('elements', payload.elements?.length);
    break;
  } catch (error) {
    lastError = error;
    console.warn(String(error));
  }
}
if (!payload) throw lastError;

const nodes = new Map();
for (const el of payload.elements) {
  if (el.type === 'node') nodes.set(el.id, el);
}

const roads = [];
const coast = [];
const water = [];
const pois = [];

for (const el of payload.elements) {
  if (el.type === 'node' && el.tags?.name) {
    const [x, z] = project(el.lat, el.lon);
    pois.push({ name: el.tags.name, kind: el.tags.amenity || el.tags.tourism || el.tags.place || 'lieu', x, z });
  }
  if (el.type !== 'way' || !el.nodes) continue;
  const pts = [];
  for (const id of el.nodes) {
    const node = nodes.get(id);
    if (!node) continue;
    pts.push(project(node.lat, node.lon));
  }
  if (pts.length < 2) continue;
  const tags = el.tags || {};
  if (tags.natural === 'coastline') {
    coast.push(simplify(pts, 12));
  } else if (tags.natural === 'water' || tags.waterway) {
    water.push({ name: tags.name || '', pts: simplify(pts, 18) });
  } else if (tags.highway) {
    const kind = tags.highway.replace('_link', '');
    const simple = simplify(pts, kind === 'tertiary' ? 14 : 8);
    if (simple.length >= 2) {
      roads.push({ name: tags.name || '', kind, pts: simple });
    }
  }
}

const map = {
  attribution: '© OpenStreetMap contributors, ODbL',
  origin,
  roads,
  coast,
  water,
  pois,
};

const out = new URL('../public/lome-map.json', import.meta.url);
writeFileSync(out, JSON.stringify(map));
const kb = Buffer.byteLength(JSON.stringify(map)) / 1024;
console.log({ roads: roads.length, coast: coast.length, water: water.length, pois: pois.length, kb: Math.round(kb) });
