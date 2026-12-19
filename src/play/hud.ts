export interface ChoiceView {
  id: string;
  label: string;
  hint?: string;
}

export interface HudSnapshot {
  ready: boolean;
  loading: string | null;
  name: string;
  money: number;
  energy: number;
  hunger: number;
  mood: number;
  health: number;
  day: number;
  minute: number;
  prompt: string | null;
  toast: string | null;
  questTitle: string | null;
  questText: string | null;
  dialogue: null | { name: string; role: string; text: string; hearts: string; choices: ChoiceView[] };
  job: null | { title: string; detail: string };
  paused: boolean;
  quality: 'low' | 'high';
  mute: boolean;
  skills: { label: string; level: number }[];
  interior: null | 'home' | 'maquis' | 'code';
  offer: null | { title: string; text: string; choices: ChoiceView[] };
  service: null | { seconds: number; tables: { order: string | null }[]; selected: number | null };
  quiz: null | { prompt: string; options: string[]; index: number; total: number; seconds: number };
  help: boolean;
  online: number;
  tab: 'rue' | 'maison' | 'carte' | 'phone';
  speed: number;
  mount: string;
  gps: string | null;
  quartier: string;
  chat: { from: string; text: string; channel: string }[];
  players: { id: string; pseudo: string }[];
  votes: Record<string, number>;
}

const empty: HudSnapshot = {
  ready: false,
  loading: 'On trace les rues de Lomé…',
  name: '',
  money: 0,
  energy: 0,
  hunger: 0,
  mood: 0,
  health: 0,
  day: 1,
  minute: 0,
  prompt: null,
  toast: null,
  questTitle: null,
  questText: null,
  dialogue: null,
  job: null,
  paused: false,
  quality: 'low',
  mute: false,
  skills: [],
  interior: null,
  offer: null,
  service: null,
  quiz: null,
  help: true,
  online: 0,
  tab: 'rue',
  speed: 0,
  mount: 'foot',
  gps: null,
  quartier: 'be',
  chat: [],
  players: [],
  votes: { be: 0, tokoin: 0, agoe: 0 },
};

let snapshot: HudSnapshot = empty;
const listeners = new Set<() => void>();

export function getHud(): HudSnapshot {
  return snapshot;
}

export function subscribeHud(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setHud(next: HudSnapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}

export function patchHud(partial: Partial<HudSnapshot>) {
  snapshot = { ...snapshot, ...partial };
  for (const listener of listeners) listener();
}
