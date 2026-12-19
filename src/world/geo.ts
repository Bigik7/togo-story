export interface Road {
  name: string;
  kind: string;
  pts: [number, number][];
}

export interface RawMap {
  attribution: string;
  roads: Road[];
  pois: { name: string; kind: string; x: number; z: number }[];
}

export interface Building {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rot: number;
  color: number;
}

export interface Site {
  id: string;
  name: string;
  x: number;
  z: number;
}

export interface City {
  attribution: string;
  roads: Road[];
  shore: { x0: number; x1: number; zs: Float32Array };
  buildings: Map<string, Building[]>;
  palms: Map<string, [number, number][]>;
  lamps: [number, number][];
  sites: Record<string, Site>;
  samples: [number, number][];
  routes: [number, number][][];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export const CELL = 400;

export function chunkKey(x: number, z: number): string {
  return `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
}

function rand(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const PALETTE = [0xf4e2c4, 0xe7c39a, 0xf7f1e6, 0xd9896a, 0xc46b4a, 0xedd3a4, 0xf0d8b0, 0xc45b4a];

export function shoreAt(city: City, x: number): number | null {
  const { x0, x1, zs } = city.shore;
  if (x < x0 || x > x1) return null;
  const t = ((x - x0) / (x1 - x0)) * (zs.length - 1);
  const i = Math.floor(t);
  const k = t - i;
  const a = zs[Math.min(i, zs.length - 1)];
  const b = zs[Math.min(i + 1, zs.length - 1)];
  return a + (b - a) * k;
}

export function isWater(city: City, x: number, z: number): boolean {
  const s = shoreAt(city, x);
  return s !== null && z > s + 26;
}

export function isBeach(city: City, x: number, z: number): boolean {
  const s = shoreAt(city, x);
  return s !== null && z > s - 6 && z <= s + 26;
}

function buildShore(roads: Road[]): { x0: number; x1: number; zs: Float32Array } {
  const pts: [number, number][] = [];
  for (const road of roads) {
    if (road.name === 'Boulevard du Mono' || road.name === 'Boulevard de la République') {
      for (const p of road.pts) pts.push(p);
    }
  }
  pts.sort((a, b) => a[0] - b[0]);
  const bins = new Map<number, number>();
  for (const [x, z] of pts) {
    const b = Math.round(x / 70);
    bins.set(b, Math.max(bins.get(b) ?? -1e9, z));
  }
  const keys = [...bins.keys()].sort((a, b) => a - b);
  const x0 = keys[0] * 70 - 400;
  const x1 = keys[keys.length - 1] * 70 + 900;
  const n = 128;
  const zs = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const x = x0 + ((x1 - x0) * i) / (n - 1);
    const b = x / 70;
    let prev = keys[0];
    let next = keys[keys.length - 1];
    for (const k of keys) {
      if (k <= b) prev = k;
      if (k >= b) {
        next = k;
        break;
      }
    }
    const z0 = bins.get(prev) ?? 5000;
    const z1 = bins.get(next) ?? z0;
    const span = next - prev || 1;
    const z = z0 + ((z1 - z0) * (b - prev)) / span;
    const east = Math.max(0, (x - 1800) / 2200);
    zs[i] = z - east * 900;
  }
  return { x0, x1, zs };
}

function pushChunk<T>(map: Map<string, T[]>, x: number, z: number, item: T) {
  const key = chunkKey(x, z);
  const list = map.get(key);
  if (list) list.push(item);
  else map.set(key, [item]);
}

function roadLength(pts: [number, number][]): number {
  let length = 0;
  for (let i = 1; i < pts.length; i += 1) {
    length += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return length;
}

export function prepareCity(raw: RawMap): City {
  const shore = buildShore(raw.roads);
  const draft: City = {
    attribution: raw.attribution,
    roads: raw.roads,
    shore,
    buildings: new Map(),
    palms: new Map(),
    lamps: [],
    sites: {},
    samples: [],
    routes: [],
    bounds: { minX: 0, maxX: 1, minZ: 0, maxZ: 1 },
  };

  const place = (id: string, name: string, x: number, z: number) => {
    draft.sites[id] = { id, name, x, z };
  };
  const coastPoint = (x: number, z: number): [number, number] => {
    let best: [number, number] = [x, z];
    let bestDist = 1e18;
    for (const road of raw.roads) {
      if (road.name !== 'Boulevard du Mono' && road.name !== 'Boulevard de la République') continue;
      for (const point of road.pts) {
        const dist = (point[0] - x) ** 2 + (point[1] - z) ** 2;
        if (dist < bestDist) {
          bestDist = dist;
          best = point;
        }
      }
    }
    return best;
  };
  const monument = coastPoint(-3762, 4426);
  place('monument', "Monument de l'Indépendance", monument[0], monument[1]);
  place('marche', 'Grand Marché', -1828, 4712);
  place('universite', 'Université de Lomé', -3404, -194);
  place('port', 'Port autonome', 3600, 2500);
  place('stade', 'Stade de Kégué', 520, -1500);
  place('agoe', 'Agoè', -4408, -5998);
  place('tokoin', 'Tokoin', -2758, 1982);
  place('nyeko', 'Nyékonakpoè', -5200, 4560);
  place('kodjo', 'Kodjoviakopé', -4952, 5400);
  place('be', 'Bè', -760, 3000);
  place('hedz', 'Hédzranawoé', -176, -1655);
  place('adidogome', 'Adidogomé', -6400, -2600);
  place('deckon', 'Déckon', -1500, 2300);
  const shoreSpawn = shoreAt(draft, monument[0]) ?? monument[1];
  place('spawn', 'Boulevard du Mono', monument[0] + 18, shoreSpawn - 6);
  place('plage', 'La plage', monument[0] + 20.2, shoreSpawn - 7.2);

  let stamp = 1;
  for (const road of raw.roads) {
    const wide = road.kind === 'trunk' || road.kind === 'primary';
    const step = wide ? 34 : road.kind === 'secondary' ? 40 : 52;
    const offset = wide ? 26 : 20;
    let walked = 0;
    let next = step * 0.5;
    for (let i = 1; i < road.pts.length; i += 1) {
      const ax = road.pts[i - 1][0];
      const az = road.pts[i - 1][1];
      const bx = road.pts[i][0];
      const bz = road.pts[i][1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 1) continue;
      const dx = (bx - ax) / len;
      const dz = (bz - az) / len;
      while (walked + len >= next) {
        const t = (next - walked) / len;
        const x = ax + (bx - ax) * t;
        const z = az + (bz - az) * t;
        draft.samples.push([x, z]);
        if (wide && rand(stamp) > 0.45) draft.lamps.push([x + -dz * 8, z + dx * 8]);
        for (const side of [-1, 1]) {
          const jx = x + -dz * offset * side;
          const jz = z + dx * offset * side;
          if (isWater(draft, jx, jz) || isBeach(draft, jx, jz)) continue;
          if (Math.hypot(jx - draft.sites.spawn.x, jz - draft.sites.spawn.z) < 78) continue;
          const hsh = rand(stamp + side * 19);
          let h = wide ? 6 + hsh * 9 : 4 + hsh * 5;
          if (hsh > 0.93) h += 14;
          const building: Building = {
            x: jx,
            z: jz,
            w: 8 + rand(stamp + 3) * 8,
            d: 8 + rand(stamp + 5) * 7,
            h,
            rot: Math.atan2(dx, dz),
            color: PALETTE[Math.floor(rand(stamp + 9) * PALETTE.length)],
          };
          pushChunk(draft.buildings, jx, jz, building);
          if (isBeach(draft, x, z) || rand(stamp + 11) > 0.92) {
            pushChunk(draft.palms, jx + 6, jz + 4, [jx + 6, jz + 4]);
          }
          stamp += 1;
        }
        if (isBeach(draft, x, z)) pushChunk(draft.palms, x, z + 10, [x, z + 18]);
        next += step;
        stamp += 1;
      }
      walked += len;
    }
    if (roadLength(road.pts) > 220 && road.pts.length > 3 && draft.routes.length < 48) {
      draft.routes.push(road.pts);
    }
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const road of raw.roads) {
    for (const [x, z] of road.pts) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
  }
  draft.bounds = { minX, maxX, minZ, maxZ };

  for (let i = 0; i < 40; i += 1) {
    const s = draft.sites.spawn;
    const x = s.x - 900 + i * 28;
    const z = (shoreAt(draft, x) ?? s.z) + 14;
    pushChunk(draft.palms, x, z, [x, z]);
  }

  return draft;
}

export async function loadCity(): Promise<City> {
  const response = await fetch('/lome-map.json');
  if (!response.ok) throw new Error('Carte introuvable');
  const raw = (await response.json()) as RawMap;
  return prepareCity(raw);
}
