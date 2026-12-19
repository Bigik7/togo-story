export type SkillId = 'drive' | 'trade' | 'service' | 'code';
export type HomeId = 'none' | 'chambre' | 'salon' | 'villa';

export interface Save {
  version: 2;
  name: string;
  gender: 'femme' | 'homme' | 'nonbinaire';
  shirt: number;
  money: number;
  energy: number;
  hunger: number;
  mood: number;
  health: number;
  reputation: number;
  day: number;
  minute: number;
  x: number;
  z: number;
  yaw: number;
  home: HomeId;
  ownsMoto: boolean;
  ownsCar: boolean;
  decor: string[];
  rel: Record<string, number>;
  flags: Record<string, boolean>;
  xp: Record<SkillId, number>;
  mute: boolean;
  quality: 'low' | 'high';
  quartier?: 'be' | 'tokoin' | 'agoe';
  furniture?: { kind: string; x: number; z: number }[];
}

export type Action =
  | { type: 'tick'; minutes: number; drain: number }
  | { type: 'eat'; hunger: number; mood: number; cost: number }
  | { type: 'earn'; money: number; skill: SkillId; xp: number; mood?: number; rep?: number }
  | { type: 'spend'; money: number; mood?: number }
  | { type: 'rel'; id: string; amount: number; mood?: number }
  | { type: 'flag'; key: string }
  | { type: 'home'; home: HomeId; cost: number }
  | { type: 'vehicle'; kind: 'moto' | 'car'; cost: number }
  | { type: 'decor'; id: string; cost: number }
  | { type: 'sleep' }
  | { type: 'party'; cost: number }
  | { type: 'place'; x: number; z: number; yaw: number }
  | { type: 'pref'; mute?: boolean; quality?: 'low' | 'high' };

const clamp = (n: number, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(n)));

export function createSave(partial: Pick<Save, 'name' | 'gender' | 'shirt' | 'quality'> & { x: number; z: number }): Save {
  return {
    version: 2,
    name: partial.name,
    gender: partial.gender,
    shirt: partial.shirt,
    money: 5000,
    energy: 80,
    hunger: 64,
    mood: 72,
    health: 88,
    reputation: 6,
    day: 1,
    minute: 7 * 60 + 40,
    x: partial.x,
    z: partial.z,
    yaw: 0.4,
    home: 'none',
    ownsMoto: false,
    ownsCar: false,
    decor: [],
    rel: {},
    flags: {},
    xp: { drive: 0, trade: 0, service: 0, code: 0 },
    mute: false,
    quality: partial.quality,
  };
}

export function reduce(state: Save, action: Action): Save {
  switch (action.type) {
    case 'tick': {
      let hunger = state.hunger - action.drain;
      let energy = state.energy - action.drain * 0.45;
      let mood = state.mood;
      let health = state.health;
      if (hunger < 18) {
        mood -= 1.2;
        health -= 0.6;
      }
      if (energy < 12) mood -= 0.8;
      if (hunger > 70 && energy > 50) health += 0.3;
      let minute = state.minute + action.minutes;
      let day = state.day;
      while (minute >= 1440) {
        minute -= 1440;
        day += 1;
      }
      return { ...state, hunger: clamp(hunger), energy: clamp(energy), mood: clamp(mood), health: clamp(health), minute, day };
    }
    case 'eat':
      if (state.money < action.cost) return state;
      return {
        ...state,
        money: state.money - action.cost,
        hunger: clamp(state.hunger + action.hunger),
        mood: clamp(state.mood + action.mood),
        flags: { ...state.flags, ate: true },
      };
    case 'earn':
      return {
        ...state,
        money: state.money + action.money,
        mood: clamp(state.mood + (action.mood ?? 4)),
        reputation: clamp(state.reputation + (action.rep ?? 1)),
        xp: { ...state.xp, [action.skill]: state.xp[action.skill] + action.xp },
      };
    case 'spend':
      if (state.money < action.money) return state;
      return { ...state, money: state.money - action.money, mood: clamp(state.mood + (action.mood ?? 0)) };
    case 'rel':
      return {
        ...state,
        rel: { ...state.rel, [action.id]: clamp((state.rel[action.id] ?? 0) + action.amount) },
        mood: clamp(state.mood + (action.mood ?? 1)),
      };
    case 'flag':
      return { ...state, flags: { ...state.flags, [action.key]: true } };
    case 'home':
      if (state.money < action.cost) return state;
      return { ...state, money: state.money - action.cost, home: action.home, mood: clamp(state.mood + 8) };
    case 'vehicle':
      if (state.money < action.cost) return state;
      return {
        ...state,
        money: state.money - action.cost,
        ownsMoto: state.ownsMoto || action.kind === 'moto',
        ownsCar: state.ownsCar || action.kind === 'car',
        mood: clamp(state.mood + 10),
      };
    case 'decor':
      if (state.money < action.cost || state.decor.includes(action.id)) return state;
      return { ...state, money: state.money - action.cost, decor: [...state.decor, action.id], mood: clamp(state.mood + 3) };
    case 'sleep':
      return {
        ...state,
        energy: state.home === 'villa' ? 100 : state.home === 'salon' ? 92 : 78,
        hunger: clamp(state.hunger - 14),
        mood: clamp(state.mood + 6),
        health: clamp(state.health + 4),
        minute: 6 * 60 + 30,
        day: state.minute < 5 * 60 ? state.day : state.day + 1,
      };
    case 'party':
      if (state.money < action.cost) return state;
      return {
        ...state,
        money: state.money - action.cost,
        mood: clamp(state.mood + 24),
        reputation: clamp(state.reputation + 8),
        energy: clamp(state.energy - 16),
        minute: state.minute + 180,
        flags: { ...state.flags, party: true },
        rel: Object.fromEntries(Object.entries(state.rel).map(([id, value]) => [id, clamp(value + 8)])),
      };
    case 'place':
      return { ...state, x: action.x, z: action.z, yaw: action.yaw };
    case 'pref':
      return {
        ...state,
        mute: action.mute ?? state.mute,
        quality: action.quality ?? state.quality,
      };
    default:
      return state;
  }
}

export function skillLevel(xp: number): number {
  if (xp >= 100) return 3;
  if (xp >= 40) return 2;
  return 1;
}

export const QUEST_ORDER = ['plage', 'course', 'faim', 'marche', 'toit', 'ami', 'fete'] as const;

export function refreshQuests(state: Save): Save {
  const flags = { ...state.flags };
  if (flags['talk:enyonam']) flags['q:plage'] = true;
  if (flags.didZem) flags['q:course'] = true;
  if (flags.ate) flags['q:faim'] = true;
  if (flags['talk:afi']) flags['q:marche'] = true;
  if (state.home !== 'none') flags['q:toit'] = true;
  if (Object.values(state.rel).some((value) => value >= 35)) flags['q:ami'] = true;
  if (flags.party) flags['q:fete'] = true;
  return { ...state, flags };
}

export const SAVE_KEY = 'togo-story-v2';

export function loadSave(): Save | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Save;
    if (data.version !== 2 || typeof data.name !== 'string') return null;
    return data;
  } catch {
    return null;
  }
}

export function writeSave(state: Save) {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}
