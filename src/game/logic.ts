import {
  ACTIVITIES,
  BACKGROUNDS,
  COUSIN_HOME,
  DISTRICTS,
  EVENTS,
  HOUSING,
  JOBS,
  LEVELS,
  MEALS,
  NPCS,
  PARTY_COST,
  PARTY_SPOTS,
  districtById,
  levelIndex,
  levelTitle,
  npcById,
  type ActivityDef,
  type EventTemplate,
  type HousingDef,
  type JobDef,
  type MealDef,
  type NpcChoice,
  type NpcDef,
} from './content';
import { hourOf, relationBand } from './format';
import type {
  DistrictId,
  GameState,
  JobId,
  Player,
  TravelMode,
} from './types';

export function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function distance(a: DistrictId, b: DistrictId): number {
  const da = districtById(a);
  const db = districtById(b);
  return Math.hypot(da.x - db.x, da.y - db.y);
}

export interface TravelQuote {
  mode: TravelMode;
  minutes: number;
  cost: number;
  energy: number;
  mood: number;
  ok: boolean;
  reason: string | null;
}

export function travelQuote(state: GameState, to: DistrictId, mode: TravelMode): TravelQuote {
  const player = state.player;
  if (!player) {
    return { mode, minutes: 0, cost: 0, energy: 0, mood: 0, ok: false, reason: 'Pas de personnage.' };
  }
  if (player.location === to) {
    return { mode, minutes: 0, cost: 0, energy: 0, mood: 0, ok: false, reason: 'Tu y es déjà.' };
  }
  const d = distance(player.location, to);
  const rain = state.world.weather === 'pluie';
  const heat = state.world.weather === 'chaleur';
  let minutes = 0;
  let cost = 0;
  let energy = 0;
  let mood = 0;
  if (mode === 'pied') {
    minutes = clamp(Math.round(d * 0.42), 20, 140);
    if (rain) minutes = clamp(Math.round(minutes * 1.4), 20, 160);
    energy = Math.max(4, Math.round(minutes / 14));
    if (heat) energy += 3;
    mood = rain ? -2 : 1;
  } else if (mode === 'zem') {
    minutes = clamp(Math.round(8 + d * 0.09), 8, 42);
    if (rain) minutes = clamp(minutes + 6, 8, 50);
    cost = Math.round((220 + d * 2.1) / 50) * 50;
    energy = 3;
    mood = 1;
  } else {
    minutes = clamp(Math.round(6 + d * 0.055), 6, 30);
    if (rain) minutes += 4;
    cost = Math.round((700 + d * 4.4) / 100) * 100;
    energy = 1;
    mood = 3;
  }
  if (player.money < cost) {
    return { mode, minutes, cost, energy, mood, ok: false, reason: 'Pas assez d’argent.' };
  }
  if (player.needs.energy < energy) {
    return { mode, minutes, cost, energy, mood, ok: false, reason: 'Trop peu d’énergie.' };
  }
  return { mode, minutes, cost, energy, mood, ok: true, reason: null };
}

export function jobUnlocked(player: Player, job: JobDef): boolean {
  const gate =
    job.unlock.rep > 0 || job.unlock.backgrounds.length > 0 || job.unlock.xp.length > 0;
  if (!gate) return true;
  if (job.unlock.backgrounds.includes(player.background)) return true;
  if (job.unlock.rep > 0 && player.needs.reputation >= job.unlock.rep) return true;
  return job.unlock.xp.some((entry) => (player.xp[entry.job] ?? 0) >= entry.amount);
}

export function jobLockReason(player: Player, jobId: JobId): string | null {
  const job = JOBS[jobId];
  if (jobUnlocked(player, job)) return null;
  const bits: string[] = [];
  if (job.unlock.backgrounds.includes('etudiant') || job.unlock.backgrounds.includes('diaspora')) {
    bits.push('un profil études ou retour au pays');
  }
  if (job.unlock.backgrounds.includes('quartier') && !job.unlock.backgrounds.includes('etudiant')) {
    bits.push('être du quartier');
  }
  if (job.unlock.rep > 0) bits.push(`une réputation de ${job.unlock.rep}`);
  for (const entry of job.unlock.xp) {
    bits.push(`de l’expérience en ${JOBS[entry.job].names.nonbinaire.toLowerCase()}`);
  }
  return `Pas encore. Il te faut ${bits.join(', ou ')}.`;
}

export function payFor(player: Player, jobId: JobId, powerCut: boolean): number {
  const job = JOBS[jobId];
  const mult = LEVELS[levelIndex(player.xp[jobId] ?? 0)].mult;
  let pay = Math.round(job.basePay * mult);
  if (powerCut && jobId === 'freelance') pay = Math.round(pay * 0.7);
  return pay;
}

export function nextLevelXp(xp: number): number | null {
  const index = levelIndex(xp);
  if (index >= LEVELS.length - 1) return null;
  return LEVELS[index + 1].xp;
}

export function mealPrice(state: GameState, meal: MealDef): number {
  if (!state.world.marketDeal) return meal.price;
  return Math.max(100, Math.round((meal.price * 0.7) / 50) * 50);
}

export function mealsHere(state: GameState): MealDef[] {
  const where = state.player?.location;
  if (!where) return [];
  return MEALS.filter((meal) => meal.districts === 'all' || meal.districts.includes(where));
}

export function activitiesHere(district: DistrictId): ActivityDef[] {
  return (Object.values(ACTIVITIES) as ActivityDef[]).filter(
    (activity) => activity.districts === 'all' || activity.districts.includes(district),
  );
}

export function housingHere(district: DistrictId): HousingDef[] {
  return HOUSING.filter((home) => home.district === district);
}

export function housingById(id: string): HousingDef | undefined {
  return HOUSING.find((home) => home.id === id);
}

export interface HomeInfo {
  id: string;
  name: string;
  district: DistrictId;
  rent: number;
  comfort: number;
  blurb: string;
  free: boolean;
}

export function homeInfo(player: Player): HomeInfo {
  if (player.homeId === 'cousin') {
    return {
      id: 'cousin',
      name: COUSIN_HOME.name,
      district: player.homeDistrict,
      rent: 0,
      comfort: COUSIN_HOME.comfort,
      blurb: COUSIN_HOME.blurb,
      free: true,
    };
  }
  const home = housingById(player.homeId);
  if (!home) {
    return {
      id: 'cousin',
      name: COUSIN_HOME.name,
      district: player.homeDistrict,
      rent: 0,
      comfort: COUSIN_HOME.comfort,
      blurb: COUSIN_HOME.blurb,
      free: true,
    };
  }
  return {
    id: home.id,
    name: home.name,
    district: home.district,
    rent: home.rent,
    comfort: home.comfort,
    blurb: home.blurb,
    free: false,
  };
}

export function npcsHere(district: DistrictId): NpcDef[] {
  return NPCS.filter((npc) => npc.district === district);
}

export type SleepKind = 'sieste' | 'nuit' | 'fortune';

export function sleepPlan(state: GameState): { kind: SleepKind; label: string; detail: string } {
  const player = state.player;
  if (!player) return { kind: 'nuit', label: 'Dormir', detail: '' };
  const hour = hourOf(state.clock.minute);
  const atHome = player.location === player.homeDistrict;
  if (hour >= 8 && hour < 18 && player.needs.energy >= 42) {
    return {
      kind: 'sieste',
      label: 'Faire la sieste',
      detail: atHome ? 'Une heure et demie, au calme.' : 'Un somme là où tu es. Mieux que rien.',
    };
  }
  if (!atHome) {
    return {
      kind: 'fortune',
      label: 'Dormir sur place',
      detail: 'Mauvais sommeil. Rentre chez toi pour vraiment récupérer.',
    };
  }
  const home = homeInfo(player);
  return {
    kind: 'nuit',
    label: 'Dormir jusqu’au matin',
    detail: `${home.name}. Le confort rend l’énergie du lendemain.`,
  };
}

export function canHostParty(state: GameState): { ok: boolean; reason: string | null } {
  const player = state.player;
  if (!player) return { ok: false, reason: 'Pas de personnage.' };
  if (state.clock.day < player.partyUntilDay) {
    return { ok: false, reason: `Tu pourras refaire la fête au jour ${player.partyUntilDay}.` };
  }
  if (player.money < PARTY_COST) return { ok: false, reason: 'Il te faut 12 000 FCFA.' };
  if (player.needs.energy < 15) return { ok: false, reason: 'Tu es trop fatigué pour recevoir.' };
  const atHome = player.location === player.homeDistrict && player.homeId !== 'cousin';
  const spot = PARTY_SPOTS.includes(player.location) || player.flags['cour-yao'];
  if (!atHome && !spot && player.location !== 'deckon') {
    return { ok: false, reason: 'Choisis un maquis, la plage, le marché, ou ton logement.' };
  }
  return { ok: true, reason: null };
}

export function choicesFor(player: Player, npc: NpcDef): NpcChoice[] {
  const rel = player.relationships[npc.id] ?? 0;
  return npc.choices.filter((choice) => {
    if (rel < choice.minRel) return false;
    if (choice.maxRel !== undefined && rel > choice.maxRel) return false;
    if (choice.once && player.flags[`once:${npc.id}:${choice.id}`]) return false;
    if (choice.flirt && player.dating === npc.id) return false;
    return true;
  });
}

export function greetingFor(player: Player, npc: NpcDef): string {
  const rel = player.relationships[npc.id] ?? 0;
  if (player.dating === npc.id && rel >= 55) return npc.greet.couple;
  if (rel >= 60) return npc.greet.high;
  if (rel >= 15) return npc.greet.mid;
  return npc.greet.low;
}

export function bandLabel(player: Player, npcId: string): string {
  const dating = player.dating === npcId;
  return relationBand(player.relationships[npcId] ?? 0, dating).label;
}

export function nearestDistrict(from: DistrictId, dir: 'n' | 's' | 'e' | 'w'): DistrictId | null {
  const origin = districtById(from);
  let best: { id: DistrictId; score: number } | null = null;
  for (const district of DISTRICTS) {
    if (district.id === from) continue;
    const dx = district.x - origin.x;
    const dy = district.y - origin.y;
    let along = 0;
    let cross = 0;
    if (dir === 'n') {
      along = -dy;
      cross = Math.abs(dx);
    } else if (dir === 's') {
      along = dy;
      cross = Math.abs(dx);
    } else if (dir === 'e') {
      along = dx;
      cross = Math.abs(dy);
    } else {
      along = -dx;
      cross = Math.abs(dy);
    }
    if (along < 28) continue;
    if (cross > along * 1.2) continue;
    const score = along + cross * 0.45;
    if (!best || score < best.score) best = { id: district.id, score };
  }
  return best?.id ?? null;
}

export function eligibleEvents(state: GameState): EventTemplate[] {
  const player = state.player;
  if (!player) return [];
  const hour = hourOf(state.clock.minute);
  return EVENTS.filter((event) => {
    if (player.flags[`saw:${event.id}:${state.clock.day}`]) return false;
    return event.when({
      hour,
      weather: state.world.weather,
      district: player.location,
      flags: player.flags,
      job: player.jobId,
    });
  });
}

export function needAdvice(player: Player): string {
  if (player.needs.health < 30) return 'Tu devrais te ménager : la santé flanche.';
  if (player.needs.hunger < 25) return 'Ton ventre gargouille. Mange quelque chose.';
  if (player.needs.energy < 25) return 'Tes paupières pèsent. Un repos, ou une nuit, changerait tout.';
  if (player.needs.mood < 30) return 'Le moral est bas. La plage, un maquis, ou un ami.';
  if (player.needs.reputation < 12) return 'On ne te connaît pas encore. Parle aux gens du quartier.';
  if (player.needs.mood > 75 && player.needs.energy > 60) return 'Belle journée. Lomé te va bien.';
  return 'La journée avance. Garde un œil sur l’heure et sur le loyer.';
}

export function backgroundOf(id: Player['background']) {
  return BACKGROUNDS[id];
}

export function jobTitle(jobId: JobId, player: Player): string {
  const job = JOBS[jobId];
  const level = levelTitle(levelIndex(player.xp[jobId] ?? 0), player.gender);
  return `${job.names[player.gender]} · ${level}`;
}

export function npcOrThrow(id: string): NpcDef {
  const npc = npcById(id);
  if (!npc) throw new Error(`Personnage inconnu : ${id}`);
  return npc;
}

export function affordableMeal(state: GameState): MealDef | null {
  const meals = mealsHere(state)
    .filter((meal) => (state.player?.money ?? 0) >= mealPrice(state, meal))
    .sort((a, b) => b.hunger - a.hunger);
  return meals[0] ?? null;
}
