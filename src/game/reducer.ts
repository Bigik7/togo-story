import { BACKGROUNDS, EVENTS, JOBS, PARTY_COST, districtById, levelIndex, levelTitle, npcById } from './content';
import { fcfa } from './format';
import {
  activitiesHere,
  affordableMeal,
  canHostParty,
  choicesFor,
  clamp,
  eligibleEvents,
  homeInfo,
  housingById,
  jobLockReason,
  jobUnlocked,
  mealPrice,
  mealsHere,
  npcsHere,
  payFor,
  sleepPlan,
  travelQuote,
} from './logic';
import { nextRng, pickWeighted } from './rng';
import type {
  Action,
  DistrictId,
  Effect,
  GameState,
  JobId,
  LogTone,
  Needs,
  Notice,
  Player,
  TravelMode,
  WorldState,
} from './types';

export const SAVE_KEY = 'ma-vie-a-lome-v1';

const EMPTY_WORLD: WorldState = { weather: 'soleil', powerCut: false, marketDeal: false };

export function emptyState(seed = 1): GameState {
  return {
    version: 1,
    seq: 1,
    player: null,
    world: { ...EMPTY_WORLD },
    clock: { day: 1, minute: 7 * 60 },
    log: [],
    notice: null,
    activeEvent: null,
    dialogue: null,
    tutorialStep: null,
    rng: seed || 1,
  };
}

function cloneNeeds(needs: Needs, patch: Partial<Needs>): Needs {
  return {
    energy: clamp(needs.energy + (patch.energy ?? 0)),
    hunger: clamp(needs.hunger + (patch.hunger ?? 0)),
    mood: clamp(needs.mood + (patch.mood ?? 0)),
    health: clamp(needs.health + (patch.health ?? 0)),
    reputation: clamp(needs.reputation + (patch.reputation ?? 0)),
  };
}

function withPlayer(state: GameState, player: Player, patch: Partial<GameState> = {}): GameState {
  return { ...state, ...patch, player };
}

function notice(title: string, detail: string, tone: Notice['tone']): Notice {
  return { title, detail, tone };
}

function fail(state: GameState, title: string, detail: string): GameState {
  return { ...state, notice: notice(title, detail, 'bad') };
}

function blocked(state: GameState): GameState | null {
  if (!state.player) return state;
  if (state.activeEvent) return fail(state, 'Un instant', 'Réponds d’abord à ce qui se passe.');
  if (state.dialogue) return fail(state, 'Conversation en cours', 'Termine la discussion avant de bouger.');
  return null;
}

function pushLog(state: GameState, text: string, tone: LogTone = 'info'): GameState {
  const entry = {
    id: state.seq,
    day: state.clock.day,
    minute: state.clock.minute,
    text,
    tone,
  };
  return {
    ...state,
    seq: state.seq + 1,
    log: [entry, ...state.log].slice(0, 60),
  };
}

function shiftClock(state: GameState, minutes: number): GameState {
  let minute = state.clock.minute + minutes;
  let day = state.clock.day;
  while (minute >= 1440) {
    minute -= 1440;
    day += 1;
  }
  return { ...state, clock: { day, minute } };
}

function passTime(state: GameState, minutes: number): GameState {
  const player = state.player;
  if (!player) return state;
  const hours = minutes / 60;
  let energy = -Math.round(hours * 2);
  let hunger = -Math.round(hours * 4);
  let mood = 0;
  let health = 0;
  if (state.world.weather === 'chaleur') energy -= Math.round(hours);
  if (state.world.weather === 'pluie') mood -= 1;
  const moved = shiftClock(state, minutes);
  const nextNeeds = cloneNeeds(player.needs, { energy, hunger, mood, health });
  let healthHit = 0;
  if (nextNeeds.hunger <= 0) healthHit -= 4;
  if (nextNeeds.energy <= 0) healthHit -= 2;
  if (nextNeeds.mood < 15) healthHit -= 1;
  const needs = healthHit === 0 ? nextNeeds : cloneNeeds(nextNeeds, { health: healthHit });
  return withPlayer(moved, { ...player, needs });
}

function addNeeds(state: GameState, patch: Partial<Needs>, money = 0): GameState {
  const player = state.player;
  if (!player) return state;
  return withPlayer(state, {
    ...player,
    money: Math.max(0, player.money + money),
    needs: cloneNeeds(player.needs, patch),
  });
}

function setFlag(player: Player, key: string, value = true): Player {
  return { ...player, flags: { ...player.flags, [key]: value } };
}

function rentAmount(player: Player): number {
  return homeInfo(player).rent;
}

function rentPressure(state: GameState): GameState {
  const player = state.player;
  if (!player || player.rentDueDay === null || player.homeId === 'cousin') return state;
  if (state.activeEvent || state.dialogue) return state;
  if (state.clock.day < player.rentDueDay) return state;
  const rent = rentAmount(player);
  const home = homeInfo(player);
  if (state.clock.day >= player.rentDueDay + 2) {
    return {
      ...state,
      activeEvent: {
        id: 'expulsion',
        title: 'Il faut partir',
        text: `Trop de retard sur ${home.name}. On te demande de libérer les lieux. Ton cousin a toujours un matelas.`,
        choices: [{ id: 'ok', label: 'Revenir chez le cousin' }],
      },
    };
  }
  const warnKey = `rentWarn:${state.clock.day}`;
  if (player.flags[warnKey]) return state;
  return {
    ...withPlayer(state, setFlag(player, warnKey)),
    activeEvent: {
      id: 'loyer-du',
      title: 'Le loyer tombe',
      text: `${home.name} : ${fcfa(rent)} pour la semaine. Un jour de grâce, pas beaucoup plus.`,
      choices: [
        { id: 'payer', label: `Payer ${fcfa(rent)}` },
        { id: 'attendre', label: 'Demander encore un peu' },
      ],
    },
  };
}

function stabilize(state: GameState): GameState {
  const player = state.player;
  if (!player || player.needs.health > 0 || state.activeEvent) return state;
  const cost = Math.min(4000, player.money);
  const needs = cloneNeeds(
    { ...player.needs, health: 0, energy: 0 },
    { health: 46, energy: 40, hunger: Math.max(0, 28 - player.needs.hunger), mood: -6 },
  );
  let next = withPlayer(state, { ...player, money: player.money - cost, needs });
  const bill = cost > 0 ? ` La clinique te prend ${fcfa(cost)}.` : ' On te soigne quand même, cette fois.';
  next = pushLog(next, `Tu t’écroules.${bill}`, 'bad');
  return {
    ...next,
    notice: notice('Clinique de quartier', `Tu repars fragile.${bill}`, 'bad'),
    activeEvent: {
      id: 'clinique',
      title: 'Clinique de quartier',
      text: `Le corps a dit stop.${bill} Mange, dors, et reviens doucement.`,
      choices: [{ id: 'ok', label: 'Reprendre doucement' }],
    },
  };
}

function maybeEvent(state: GameState, chance: number): GameState {
  if (!state.player || state.tutorialStep !== null || state.activeEvent || state.dialogue) return state;
  const roll = nextRng(state.rng);
  let next = { ...state, rng: roll.next };
  if (roll.value > chance) return next;
  const pool = eligibleEvents(next);
  if (pool.length === 0) return next;
  const pickRoll = nextRng(next.rng);
  next = { ...next, rng: pickRoll.next };
  const event = pickWeighted(pool, (item) => item.weight, pickRoll.value);
  const player = setFlag(next.player!, `saw:${event.id}:${next.clock.day}`);
  return {
    ...withPlayer(next, player),
    activeEvent: {
      id: event.id,
      title: event.title,
      text: event.text,
      choices: event.choices.map((choice) => ({ id: choice.id, label: choice.label })),
    },
  };
}

function afterAction(state: GameState, chance: number): GameState {
  let next = rentPressure(state);
  next = stabilize(next);
  if (next.activeEvent) return next;
  return maybeEvent(next, chance);
}

function applyEffect(state: GameState, effect: Effect, npcId?: string): GameState {
  const player = state.player;
  if (!player) return state;
  if ((effect.money ?? 0) < 0 && player.money < -(effect.money ?? 0)) {
    return fail(state, 'Pas assez', 'Il te manque de l’argent pour ça.');
  }
  let relationships = { ...player.relationships };
  if (npcId && effect.rel) {
    relationships = {
      ...relationships,
      [npcId]: clamp((relationships[npcId] ?? 0) + effect.rel),
    };
  }
  let dating = player.dating;
  if (effect.date && npcId) {
    if (dating && dating !== npcId) {
      relationships = {
        ...relationships,
        [dating]: clamp((relationships[dating] ?? 0) - 12),
      };
    }
    dating = npcId;
  }
  let flags = { ...player.flags };
  if (effect.flag) flags = { ...flags, [effect.flag]: true };
  if (effect.clearFlag) {
    flags = { ...flags };
    delete flags[effect.clearFlag];
  }
  const needs = cloneNeeds(player.needs, {
    energy: effect.energy,
    hunger: effect.hunger,
    mood: effect.mood,
    health: effect.health,
    reputation: effect.reputation,
  });
  let world = state.world;
  if (
    effect.weather !== undefined ||
    effect.powerCut !== undefined ||
    effect.marketDeal !== undefined
  ) {
    world = {
      weather: effect.weather ?? world.weather,
      powerCut: effect.powerCut ?? world.powerCut,
      marketDeal: effect.marketDeal ?? world.marketDeal,
    };
  }
  return withPlayer(
    { ...state, world },
    {
      ...player,
      money: player.money + (effect.money ?? 0),
      needs,
      relationships,
      dating,
      flags,
    },
  );
}

function payRent(state: GameState): GameState {
  const player = state.player;
  if (!player) return state;
  if (player.homeId === 'cousin' || player.rentDueDay === null) {
    return fail(state, 'Pas de loyer', 'Tu dors chez ton cousin. C’est gratuit, et un peu bruyant.');
  }
  const rent = rentAmount(player);
  if (player.money < rent) {
    return fail(state, 'Caisse trop juste', `Il te faut ${fcfa(rent)} pour la semaine.`);
  }
  const base = Math.max(state.clock.day, player.rentDueDay);
  const home = homeInfo(player);
  let next = withPlayer(state, {
    ...player,
    money: player.money - rent,
    rentDueDay: base + 7,
    needs: cloneNeeds(player.needs, { mood: 3, reputation: 1 }),
  });
  next = pushLog(next, `Loyer payé pour ${home.name} : ${fcfa(rent)}. Prochaine échéance au jour ${base + 7}.`, 'good');
  return {
    ...next,
    notice: notice('Loyer payé', `${home.name} est à toi jusqu’au jour ${base + 7}.`, 'good'),
    activeEvent: null,
  };
}

function evict(state: GameState): GameState {
  const player = state.player;
  if (!player) return state;
  const nextPlayer: Player = {
    ...player,
    homeId: 'cousin',
    homeDistrict: player.originDistrict,
    rentDueDay: null,
    location: player.originDistrict,
    needs: cloneNeeds(player.needs, { mood: -18, reputation: -8 }),
  };
  let next = withPlayer({ ...state, activeEvent: null }, nextPlayer);
  next = shiftClock(next, 90);
  next = pushLog(next, 'Tu quittes le logement et tu retrouves le matelas du cousin.', 'bad');
  return {
    ...next,
    notice: notice('Retour chez le cousin', 'Le logement est perdu. Le matelas, lui, t’attend.', 'bad'),
  };
}

function resolveSpecial(state: GameState, choiceId: string): GameState | null {
  const event = state.activeEvent;
  if (!event) return null;
  if (event.id === 'loyer-du') {
    if (choiceId === 'payer') {
      const paid = payRent({ ...state, activeEvent: null });
      if (paid.notice?.tone === 'bad') {
        return { ...paid, activeEvent: event };
      }
      return paid;
    }
    let next = addNeeds({ ...state, activeEvent: null }, { mood: -4 });
    next = pushLog(next, 'Tu demandes un délai. Le regard en face n’est pas chaud.', 'bad');
    return { ...next, notice: notice('Délai fragile', 'Tu as un peu de temps. Pas une semaine.', 'bad') };
  }
  if (event.id === 'expulsion') return evict(state);
  if (event.id === 'clinique') {
    return { ...state, activeEvent: null };
  }
  return null;
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'DISMISS_NOTICE':
      return { ...state, notice: null };
    case 'ADVANCE_TUTORIAL': {
      if (state.tutorialStep === null) return state;
      const nextStep = state.tutorialStep + 1;
      return { ...state, tutorialStep: nextStep > 4 ? null : nextStep };
    }
    case 'SKIP_TUTORIAL':
      return { ...state, tutorialStep: null };
    case 'START':
      return startGame(action);
    case 'CLOSE_DIALOGUE':
      return { ...state, dialogue: null };
    case 'RESOLVE_EVENT':
      return resolveEvent(state, action.choiceId);
    case 'OPEN_TALK':
      return openTalk(state, action.npcId);
    case 'TALK_CHOICE':
      return talkChoice(state, action.choiceId);
    default:
      break;
  }

  const deny = blocked(state);
  if (deny) return deny;

  switch (action.type) {
    case 'TRAVEL':
      return travel(state, action.district, action.mode);
    case 'APPLY_JOB':
      return applyJob(state, action.jobId);
    case 'QUIT_JOB':
      return quitJob(state);
    case 'WORK':
      return work(state);
    case 'EAT':
      return eat(state, action.mealId);
    case 'REST':
      return rest(state);
    case 'SLEEP':
      return sleep(state);
    case 'LEISURE':
      return leisure(state, action.activity);
    case 'HOST_PARTY':
      return hostParty(state);
    case 'RENT':
      return rentHome(state, action.housingId);
    case 'PAY_RENT':
      return payRent(state);
    case 'SELL_STOCK':
      return sellStock(state);
    default: {
      const neverAction: never = action;
      return neverAction;
    }
  }
}

function startGame(action: Extract<Action, { type: 'START' }>): GameState {
  const name = action.name.trim().replace(/\s+/g, ' ');
  if (name.length < 2) return emptyState(action.seed);
  const bg = BACKGROUNDS[action.background];
  const player: Player = {
    name,
    gender: action.gender,
    avatar: action.avatar,
    background: action.background,
    originDistrict: bg.district,
    needs: { ...bg.needs },
    money: bg.money,
    location: bg.district,
    homeId: 'cousin',
    homeDistrict: bg.district,
    jobId: null,
    xp: {},
    relationships: { ...bg.rel },
    dating: null,
    flags: {},
    rentDueDay: null,
    partyUntilDay: 1,
    lastPay: null,
    shifts: 0,
  };
  const where = districtById(bg.district);
  const text = `${name} pose son sac à ${where.name}. Lomé bruit déjà : klaxons, vendeurs, et le Golfe quelque part au sud.`;
  return {
    version: 1,
    seq: 1,
    player,
    world: { ...EMPTY_WORLD },
    clock: { day: 1, minute: 7 * 60 + 20 },
    log: [{ id: 0, day: 1, minute: 7 * 60 + 20, text, tone: 'info' }],
    notice: notice(`Bonjour ${name}`, 'La première journée commence. Regarde la carte, puis ton ventre.', 'info'),
    activeEvent: null,
    dialogue: null,
    tutorialStep: 0,
    rng: action.seed || 1,
  };
}

function travel(state: GameState, districtId: DistrictId, mode: TravelMode): GameState {
  const quote = travelQuote(state, districtId, mode);
  if (!quote.ok) return fail(state, 'Trajet impossible', quote.reason ?? 'Pas maintenant.');
  const player = state.player!;
  let next = passTime(state, quote.minutes);
  next = addNeeds(next, { energy: -quote.energy, mood: quote.mood }, -quote.cost);
  next = withPlayer(next, { ...next.player!, location: districtId });
  const place = districtById(districtId);
  const how = mode === 'pied' ? 'à pied' : mode === 'zem' ? 'en zémidjan' : 'en taxi';
  const costBit = quote.cost > 0 ? ` (${fcfa(quote.cost)})` : '';
  next = pushLog(next, `Tu quittes ${districtById(player.location).short} et tu arrives à ${place.name} ${how}${costBit}.`, 'info');
  next = {
    ...next,
    notice: notice(place.short, place.blurb, 'info'),
  };
  return afterAction(next, 0.22);
}

function applyJob(state: GameState, jobId: JobId): GameState {
  const player = state.player!;
  const job = JOBS[jobId];
  if (!job.districts.includes(player.location)) {
    return fail(state, 'Mauvais endroit', 'Ce métier se prend dans un de ses quartiers.');
  }
  if (player.jobId === jobId) return fail(state, 'Déjà embauché', 'Tu fais déjà ce travail.');
  const reason = jobLockReason(player, jobId);
  if (reason || !jobUnlocked(player, job)) return fail(state, 'Pas encore', reason ?? 'Ce métier reste fermé.');
  let next = withPlayer(state, { ...player, jobId });
  const title = job.names[player.gender];
  next = pushLog(next, `Te voilà ${title.toLowerCase()}. Le premier service peut commencer.`, 'good');
  return {
    ...next,
    notice: notice('Embauche', `Tu es ${title.toLowerCase()}. Un service paie ${fcfa(payFor(player, jobId, state.world.powerCut))}.`, 'good'),
  };
}

function quitJob(state: GameState): GameState {
  const player = state.player!;
  if (!player.jobId) return fail(state, 'Déjà libre', 'Tu n’as pas de travail à quitter.');
  const name = JOBS[player.jobId].names[player.gender];
  let next = withPlayer(state, { ...player, jobId: null, needs: cloneNeeds(player.needs, { mood: -2 }) });
  next = pushLog(next, `Tu quittes le poste de ${name.toLowerCase()}. L’expérience reste.`, 'info');
  return { ...next, notice: notice('Démission', 'Tu es libre. L’expérience acquise ne part pas.', 'info') };
}

function work(state: GameState): GameState {
  const player = state.player!;
  if (!player.jobId) return fail(state, 'Sans emploi', 'Postule d’abord : les métiers du quartier sont affichés ici.');
  const job = JOBS[player.jobId];
  if (!job.districts.includes(player.location)) {
    const places = job.districts.map((id) => districtById(id).short).join(', ');
    return fail(state, 'Mauvais quartier', `Ce travail se fait à ${places}.`);
  }
  if (player.needs.energy < 18) return fail(state, 'Trop fatigué', 'Repose-toi ou dors avant un service.');
  const before = levelIndex(player.xp[player.jobId] ?? 0);
  const pay = payFor(player, player.jobId, state.world.powerCut);
  let mood = job.mood;
  let detail = `Service de ${job.hours} h.`;
  if (state.world.powerCut && player.jobId === 'freelance') {
    mood -= 4;
    detail = 'Coupure de courant : tu termines sur batterie, payé moins.';
  }
  let next = passTime(state, job.hours * 60);
  next = addNeeds(
    next,
    { energy: -job.energy, hunger: -job.hunger, mood, reputation: job.rep },
    pay,
  );
  const xp = (next.player!.xp[player.jobId] ?? 0) + 14;
  const after = levelIndex(xp);
  next = withPlayer(next, {
    ...next.player!,
    xp: { ...next.player!.xp, [player.jobId]: xp },
    lastPay: pay,
    shifts: player.shifts + 1,
  });
  const promo =
    after > before ? ` Promotion : ${levelTitle(after, player.gender)}.` : '';
  const title = job.names[player.gender];
  next = pushLog(next, `${title} : +${fcfa(pay)}.${promo}`, 'good');
  next = { ...next, notice: notice(`+ ${fcfa(pay)}`, `${detail}${promo}`, 'good') };
  return afterAction(next, 0.32);
}

function eat(state: GameState, mealId: string): GameState {
  const meal = mealsHere(state).find((item) => item.id === mealId);
  if (!meal) return fail(state, 'Pas ici', 'Ce plat ne se trouve pas dans ce quartier.');
  const price = mealPrice(state, meal);
  const player = state.player!;
  if (player.money < price) return fail(state, 'Trop cher', `${meal.name} coûte ${fcfa(price)}.`);
  let next = passTime(state, meal.minutes);
  next = addNeeds(next, { hunger: meal.hunger, mood: meal.mood, energy: meal.energy }, -price);
  const deal = state.world.marketDeal ? ' Le bon plan du marché a baissé l’addition.' : '';
  next = pushLog(next, `Tu manges : ${meal.name} (${fcfa(price)}).${deal}`, 'good');
  next = { ...next, notice: notice(meal.name, `${meal.blurb}${deal}`, 'good') };
  return afterAction(next, 0.12);
}

function rest(state: GameState): GameState {
  let next = passTime(state, 45);
  next = addNeeds(next, { energy: 16, mood: 2, hunger: -2 });
  next = pushLog(next, 'Tu t’assois à l’ombre. Quarante-cinq minutes sans rien prouver.', 'info');
  next = { ...next, notice: notice('Repos', 'Un peu d’énergie revient. La faim, elle, n’oublie pas.', 'info') };
  return afterAction(next, 0.08);
}

function sleep(state: GameState): GameState {
  const plan = sleepPlan(state);
  const player = state.player!;
  if (plan.kind === 'sieste') {
    let next = passTime(state, 90);
    const atHome = player.location === player.homeDistrict;
    next = addNeeds(next, { energy: atHome ? 22 : 14, hunger: -6, mood: atHome ? 3 : 0 });
    next = pushLog(next, atHome ? 'Sieste à la maison. Tu te réveilles moins froissé.' : 'Tu dors un peu, n’importe où. Ça dépanne.', 'info');
    next = { ...next, notice: notice('Sieste', plan.detail, 'info') };
    return afterAction(next, 0.08);
  }
  const home = homeInfo(player);
  const atHome = player.location === player.homeDistrict;
  let energy = 50 + Math.round(home.comfort * 0.5);
  let mood = home.comfort >= 60 ? 8 : 2;
  let health = 4;
  let logText = `Nuit à ${home.name}. Tu te réveilles avec le bruit de Lomé.`;
  if (!atHome || plan.kind === 'fortune') {
    energy = 36;
    mood = -8;
    health = -2;
    logText = 'Tu dors mal, loin de chez toi. Le matin a un goût de regret.';
  }
  if (state.world.powerCut && atHome) {
    energy -= 6;
    mood -= 4;
    logText = 'La nuit est chaude, sans ventilateur. Tu dors quand même.';
  }
  const wakeDay = state.clock.minute < 5 * 60 ? state.clock.day : state.clock.day + 1;
  let next: GameState = {
    ...state,
    clock: { day: wakeDay, minute: 6 * 60 + 30 },
    world: { weather: 'soleil', powerCut: false, marketDeal: false },
  };
  next = withPlayer(next, {
    ...player,
    needs: {
      energy: clamp(energy),
      hunger: clamp(player.needs.hunger - 12),
      mood: clamp(player.needs.mood + mood),
      health: clamp(player.needs.health + health),
      reputation: player.needs.reputation,
    },
  });
  next = pushLog(next, `${logText} Jour ${wakeDay}.`, 'info');
  next = { ...next, notice: notice(`Jour ${wakeDay}`, logText, atHome ? 'good' : 'bad') };
  return afterAction(next, 0.18);
}

function leisure(state: GameState, activityId: 'maquis' | 'plage' | 'balade'): GameState {
  const player = state.player!;
  const activity = activitiesHere(player.location).find((item) => item.id === activityId);
  if (!activity) return fail(state, 'Pas ici', 'Cette sortie n’existe pas dans ce quartier.');
  if (player.money < activity.cost) return fail(state, 'Trop juste', `${activity.label} coûte ${fcfa(activity.cost)}.`);
  if (player.needs.energy < 8) return fail(state, 'À plat', 'Même une balade te coûterait trop.');
  let mood = activity.mood;
  if (state.world.powerCut && activity.id === 'maquis') mood -= 4;
  let next = passTime(state, activity.minutes);
  next = addNeeds(
    next,
    { energy: activity.energy, hunger: activity.hunger, mood, health: activity.health },
    -activity.cost,
  );
  const present = npcsHere(player.location);
  if (present.length > 0 && activity.id !== 'balade') {
    const bump = present[0];
    const rel = clamp((next.player!.relationships[bump.id] ?? 0) + 3);
    next = withPlayer(next, {
      ...next.player!,
      relationships: { ...next.player!.relationships, [bump.id]: rel },
    });
  }
  next = pushLog(next, `${activity.label}${activity.cost ? ` (${fcfa(activity.cost)})` : ''}. ${activity.blurb}`, 'good');
  next = { ...next, notice: notice(activity.label, activity.blurb, 'good') };
  return afterAction(next, 0.26);
}

function hostParty(state: GameState): GameState {
  const check = canHostParty(state);
  if (!check.ok) return fail(state, 'Pas de fête', check.reason ?? 'Pas maintenant.');
  const player = state.player!;
  let next = passTime(state, 180);
  next = addNeeds(next, { energy: -14, hunger: -8, mood: 22, reputation: 6 }, -PARTY_COST);
  const guests = npcsHere(player.location);
  const relationships = { ...next.player!.relationships };
  for (const guest of guests) {
    relationships[guest.id] = clamp((relationships[guest.id] ?? 0) + 12);
  }
  next = withPlayer(next, {
    ...next.player!,
    relationships,
    partyUntilDay: next.clock.day + 3,
  });
  const names = guests.map((guest) => guest.name).join(', ');
  const who = names ? ` ${names} ${guests.length > 1 ? 'sont là' : 'est là'}.` : ' Le quartier passe, même sans nom connu.';
  next = pushLog(next, `Tu organises une fête (${fcfa(PARTY_COST)}).${who}`, 'social');
  next = { ...next, notice: notice('La fête est lancée', `Le moral monte, la réputation aussi.${who}`, 'good') };
  return afterAction(next, 0.2);
}

function rentHome(state: GameState, housingId: string): GameState {
  const player = state.player!;
  const home = housingById(housingId);
  if (!home) return fail(state, 'Introuvable', 'Ce logement n’existe pas.');
  if (player.location !== home.district) {
    return fail(state, 'Va sur place', `Ce logement est à ${districtById(home.district).name}.`);
  }
  if (player.homeId === home.id) return fail(state, 'Déjà chez toi', 'Tu vis déjà ici.');
  if (player.money < home.deposit) {
    return fail(state, 'Caution trop lourde', `Il faut ${fcfa(home.deposit)} pour entrer.`);
  }
  const due = state.clock.day + 3;
  let next = withPlayer(state, {
    ...player,
    money: player.money - home.deposit,
    homeId: home.id,
    homeDistrict: home.district,
    rentDueDay: due,
    needs: cloneNeeds(player.needs, { mood: 8 }),
  });
  next = pushLog(
    next,
    `Tu poses tes affaires : ${home.name} à ${districtById(home.district).short}. Caution ${fcfa(home.deposit)}. Loyer dans 3 jours (${fcfa(home.rent)}).`,
    'good',
  );
  return {
    ...next,
    notice: notice('Nouveau toit', `${home.blurb} Premier loyer au jour ${due}.`, 'good'),
  };
}

function sellStock(state: GameState): GameState {
  const player = state.player!;
  if (!player.flags.stock) return fail(state, 'Rien à vendre', 'Tu n’as pas de lot de pagnes.');
  if (player.location !== 'marche' && player.location !== 'hedzranawoe') {
    return fail(state, 'Mauvais étal', 'Rejoins le Grand Marché ou Hédzranawoé pour revendre.');
  }
  let next = passTime(state, 60);
  const flags = { ...next.player!.flags };
  delete flags.stock;
  next = withPlayer(next, {
    ...next.player!,
    flags,
    money: next.player!.money + 5200,
    needs: cloneNeeds(next.player!.needs, { reputation: 1, mood: 4, energy: -4 }),
  });
  next = pushLog(next, 'Le lot de pagnes part en une heure. +5 200 FCFA.', 'good');
  next = { ...next, notice: notice('+ 5 200 FCFA', 'Le bon plan était bon. Ton carnet aussi.', 'good') };
  return afterAction(next, 0.12);
}

function openTalk(state: GameState, npcId: string): GameState {
  if (!state.player) return state;
  if (state.activeEvent) return fail(state, 'Un instant', 'Réponds d’abord à ce qui se passe.');
  const npc = npcById(npcId);
  if (!npc) return fail(state, 'Introuvable', 'Cette personne n’est pas là.');
  if (npc.district !== state.player.location) {
    return fail(state, 'Trop loin', `${npc.name} est à ${districtById(npc.district).name}.`);
  }
  return { ...state, dialogue: { npcId, reply: null } };
}

function talkChoice(state: GameState, choiceId: string): GameState {
  const player = state.player;
  const dialogue = state.dialogue;
  if (!player || !dialogue || dialogue.reply) return state;
  if (state.activeEvent) return state;
  const npc = npcById(dialogue.npcId);
  if (!npc) return { ...state, dialogue: null };
  const choice = choicesFor(player, npc).find((item) => item.id === choiceId);
  if (!choice) return fail(state, 'Plus d’actualité', 'Ce sujet est déjà passé.');
  const cost = choice.effects.money ?? 0;
  if (cost < 0 && player.money < -cost) {
    return fail(state, 'Pas assez', 'Tu ne peux pas payer cette attention.');
  }
  let next = passTime(state, choice.id === 'bye' ? 5 : 20);
  next = applyEffect(next, choice.effects, npc.id);
  if (next.notice?.tone === 'bad' && (choice.effects.money ?? 0) < 0 && next.player!.money === player.money) {
    return next;
  }
  if (choice.once) {
    next = withPlayer(next, setFlag(next.player!, `once:${npc.id}:${choice.id}`));
  }
  if (choice.effects.log) next = pushLog(next, choice.effects.log, choice.effects.tone ?? 'social');
  else if (choice.id !== 'bye') {
    next = pushLog(next, `${npc.name} : ${choice.reply.replace(/[«»]/g, '').trim()}`, 'social');
  }
  return {
    ...next,
    dialogue: { npcId: npc.id, reply: choice.reply },
    notice: null,
  };
}

function resolveEvent(state: GameState, choiceId: string): GameState {
  if (!state.activeEvent) return state;
  const special = resolveSpecial(state, choiceId);
  if (special) return special;
  const template = EVENTS.find((event) => event.id === state.activeEvent?.id);
  const choice = template?.choices.find((item) => item.id === choiceId);
  if (!template || !choice) return { ...state, activeEvent: null };
  const cost = choice.effects.money ?? 0;
  if (cost < 0 && (state.player?.money ?? 0) < -cost) {
    return fail(state, 'Pas assez', 'Tu ne peux pas te le permettre.');
  }
  let next = applyEffect({ ...state, activeEvent: null }, choice.effects);
  if (choice.effects.log) next = pushLog(next, choice.effects.log, choice.effects.tone ?? 'info');
  else next = pushLog(next, `${template.title} — ${choice.detail}`, choice.effects.tone ?? 'info');
  return {
    ...next,
    notice: notice(template.title, choice.detail, choice.effects.tone === 'bad' ? 'bad' : 'info'),
  };
}

export function cheapestMealId(state: GameState): string | null {
  const meal = affordableMeal(state);
  if (!meal) return null;
  const hungry = mealsHere(state)
    .filter((item) => (state.player?.money ?? 0) >= mealPrice(state, item) && item.hunger >= 20)
    .sort((a, b) => mealPrice(state, a) / Math.max(1, a.hunger) - mealPrice(state, b) / Math.max(1, b.hunger));
  return (hungry[0] ?? meal).id;
}
