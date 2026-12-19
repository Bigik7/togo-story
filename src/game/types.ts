export const DISTRICT_IDS = [
  'be',
  'tokoin',
  'nyekonakpoe',
  'adidogome',
  'agoe',
  'hedzranawoe',
  'marche',
  'plage',
  'deckon',
  'kodjoviakope',
  'universite',
  'port',
] as const;

export type DistrictId = (typeof DISTRICT_IDS)[number];

export const JOB_IDS = [
  'zemidjan',
  'marche',
  'pagne',
  'maquis',
  'freelance',
  'soutien',
  'coiffure',
] as const;

export type JobId = (typeof JOB_IDS)[number];

export type Gender = 'femme' | 'homme' | 'nonbinaire';
export type BackgroundId = 'quartier' | 'etudiant' | 'nouveau' | 'diaspora';
export type TravelMode = 'pied' | 'zem' | 'taxi';
export type HairStyle = 'court' | 'afro' | 'tresses' | 'boucles' | 'rase' | 'foulard';
export type TopStyle = 'soleil' | 'ocean' | 'geometrique' | 'laterite' | 'palmier' | 'indigo';
export type Accessory = 'aucun' | 'lunettes' | 'creoles' | 'casquette' | 'perles';
export type LogTone = 'info' | 'good' | 'bad' | 'social';

export interface AvatarConfig {
  skin: number;
  hair: HairStyle;
  hairColor: number;
  top: TopStyle;
  accessory: Accessory;
}

export interface Needs {
  energy: number;
  hunger: number;
  mood: number;
  health: number;
  reputation: number;
}

export interface Player {
  name: string;
  gender: Gender;
  avatar: AvatarConfig;
  background: BackgroundId;
  originDistrict: DistrictId;
  needs: Needs;
  money: number;
  location: DistrictId;
  homeId: string;
  homeDistrict: DistrictId;
  jobId: JobId | null;
  xp: Partial<Record<JobId, number>>;
  relationships: Record<string, number>;
  dating: string | null;
  flags: Record<string, boolean>;
  rentDueDay: number | null;
  partyUntilDay: number;
  lastPay: number | null;
  shifts: number;
}

export interface WorldState {
  weather: 'soleil' | 'pluie' | 'chaleur';
  powerCut: boolean;
  marketDeal: boolean;
}

export interface LogEntry {
  id: number;
  day: number;
  minute: number;
  text: string;
  tone: LogTone;
}

export interface Notice {
  title: string;
  detail: string;
  tone: 'info' | 'good' | 'bad';
}

export interface EventChoice {
  id: string;
  label: string;
}

export interface ActiveEvent {
  id: string;
  title: string;
  text: string;
  choices: EventChoice[];
}

export interface DialogueState {
  npcId: string;
  reply: string | null;
}

export interface GameState {
  version: 1;
  seq: number;
  player: Player | null;
  world: WorldState;
  clock: { day: number; minute: number };
  log: LogEntry[];
  notice: Notice | null;
  activeEvent: ActiveEvent | null;
  dialogue: DialogueState | null;
  tutorialStep: number | null;
  rng: number;
}

export interface Effect {
  money?: number;
  energy?: number;
  hunger?: number;
  mood?: number;
  health?: number;
  reputation?: number;
  weather?: WorldState['weather'];
  powerCut?: boolean;
  marketDeal?: boolean;
  flag?: string;
  clearFlag?: string;
  rel?: number;
  date?: boolean;
  log?: string;
  tone?: LogTone;
}

export type Action =
  | {
      type: 'START';
      name: string;
      gender: Gender;
      avatar: AvatarConfig;
      background: BackgroundId;
      seed: number;
    }
  | { type: 'TRAVEL'; district: DistrictId; mode: TravelMode }
  | { type: 'APPLY_JOB'; jobId: JobId }
  | { type: 'QUIT_JOB' }
  | { type: 'WORK' }
  | { type: 'EAT'; mealId: string }
  | { type: 'REST' }
  | { type: 'SLEEP' }
  | { type: 'LEISURE'; activity: 'maquis' | 'plage' | 'balade' }
  | { type: 'HOST_PARTY' }
  | { type: 'RENT'; housingId: string }
  | { type: 'PAY_RENT' }
  | { type: 'SELL_STOCK' }
  | { type: 'OPEN_TALK'; npcId: string }
  | { type: 'TALK_CHOICE'; choiceId: string }
  | { type: 'CLOSE_DIALOGUE' }
  | { type: 'RESOLVE_EVENT'; choiceId: string }
  | { type: 'DISMISS_NOTICE' }
  | { type: 'ADVANCE_TUTORIAL' }
  | { type: 'SKIP_TUTORIAL' };
