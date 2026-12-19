import { jobLockReason } from '../src/game/logic';
import { emptyState, reducer } from '../src/game/reducer';
import type { Action, GameState } from '../src/game/types';

function assert(cond: unknown, message: string): asserts cond {
  if (!cond) throw new Error(message);
}

function playerOf(state: GameState) {
  if (!state.player) throw new Error(`Pas de joueur\n${snapshot(state)}`);
  return state.player;
}

function snapshot(state: GameState): string {
  const player = state.player;
  return JSON.stringify(
    {
      day: state.clock.day,
      minute: state.clock.minute,
      where: player?.location,
      money: player?.money,
      needs: player?.needs,
      home: player?.homeId,
      due: player?.rentDueDay,
      job: player?.jobId,
      rel: player?.relationships.kossi,
      notice: state.notice,
      event: state.activeEvent?.id,
      dialogue: state.dialogue?.npcId,
    },
    null,
    2,
  );
}

function act(state: GameState, action: Action): GameState {
  const before = structuredClone(state);
  let next = reducer(state, action);
  assert(JSON.stringify(state) === JSON.stringify(before), `Mutation interdite sur ${action.type}`);
  let guard = 0;
  while (next.activeEvent && guard < 4) {
    const eventId = next.activeEvent.id;
    const choices = [...next.activeEvent.choices].reverse();
    let closed = false;
    for (const choice of choices) {
      const tryNext = reducer(next, { type: 'RESOLVE_EVENT', choiceId: choice.id });
      if (!tryNext.activeEvent || tryNext.activeEvent.id !== eventId) {
        next = tryNext;
        closed = true;
        break;
      }
    }
    assert(closed, `Événement bloqué : ${eventId}\n${snapshot(next)}`);
    guard += 1;
  }
  if (next.dialogue?.reply) next = reducer(next, { type: 'CLOSE_DIALOGUE' });
  return next;
}

const avatar = { skin: 2, hair: 'afro' as const, hairColor: 0, top: 'soleil' as const, accessory: 'aucun' as const };

let state = reducer(emptyState(99), {
  type: 'START',
  name: 'Abla',
  gender: 'femme',
  background: 'quartier',
  avatar,
  seed: 99,
});

assert(playerOf(state).location === 'be', 'départ à Bè');
assert(playerOf(state).money === 12000, 'argent de départ');
assert(jobLockReason(playerOf(state), 'zemidjan') === null, 'zém ouvert');
assert(jobLockReason(playerOf(state), 'freelance') !== null, 'freelance fermé au départ');

state = act(state, { type: 'SKIP_TUTORIAL' });
state = act(state, { type: 'OPEN_TALK', npcId: 'kossi' });
state = act(state, { type: 'TALK_CHOICE', choiceId: 'warm' });
state = act(state, { type: 'OPEN_TALK', npcId: 'kossi' });
state = act(state, { type: 'TALK_CHOICE', choiceId: 'story' });
assert((playerOf(state).relationships.kossi ?? 0) >= 35, `amitié Kossi\n${snapshot(state)}`);

state = act(state, { type: 'APPLY_JOB', jobId: 'zemidjan' });
assert(playerOf(state).jobId === 'zemidjan', 'embauche');
const beforePay = playerOf(state).money;
state = act(state, { type: 'WORK' });
assert(playerOf(state).money > beforePay, `le travail paie\n${snapshot(state)}`);
assert(playerOf(state).shifts >= 1 && (playerOf(state).lastPay ?? 0) > 0, 'dernier gain');

state = act(state, { type: 'EAT', mealId: 'akoume' });
assert(playerOf(state).needs.hunger > 20, `repas\n${snapshot(state)}`);

state = act(state, { type: 'TRAVEL', district: 'agoe', mode: 'zem' });
if (playerOf(state).location !== 'agoe') {
  state = act(state, { type: 'REST' });
  state = act(state, { type: 'TRAVEL', district: 'agoe', mode: 'zem' });
}
assert(playerOf(state).location === 'agoe', `voyage\n${snapshot(state)}`);

const beforeRent = playerOf(state).money;
state = act(state, { type: 'RENT', housingId: 'chambre-agoe' });
assert(playerOf(state).homeId === 'chambre-agoe', `logement\n${snapshot(state)}`);
assert(playerOf(state).money < beforeRent, 'la caution coûte');
state = act(state, { type: 'PAY_RENT' });
assert(
  playerOf(state).rentDueDay !== null && (playerOf(state).rentDueDay ?? 0) > state.clock.day,
  `loyer\n${snapshot(state)}`,
);

for (let i = 0; i < 8; i += 1) state = act(state, { type: 'SLEEP' });
assert(state.clock.day >= 3, `plusieurs jours\n${snapshot(state)}`);
assert(playerOf(state).needs.energy > 30, 'sommeil');
assert(playerOf(state).needs.health > 0, 'santé');

const saved = JSON.parse(JSON.stringify(state)) as GameState;
assert(saved.player?.name === 'Abla', 'sérialisable');
assert(saved.version === 1, 'version');

const done = playerOf(state);
console.log(`OK · jour ${state.clock.day} · ${done.money} FCFA · Kossi ${done.relationships.kossi} · loyer jour ${done.rentDueDay}`);
