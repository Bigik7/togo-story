import { useState } from 'react';
import { JOBS, LEVELS, NPCS, PARTY_COST, districtById, levelIndex } from '../game/content';
import { useGame } from '../game/context';
import { durationLabel, fcfa } from '../game/format';
import {
  activitiesHere,
  canHostParty,
  homeInfo,
  housingHere,
  jobLockReason,
  jobTitle,
  mealPrice,
  mealsHere,
  nextLevelXp,
  payFor,
  sleepPlan,
  travelQuote,
} from '../game/logic';
import type { DistrictId, TravelMode } from '../game/types';

const MODES: { id: TravelMode; label: string }[] = [
  { id: 'pied', label: 'À pied' },
  { id: 'zem', label: 'Zémidjan' },
  { id: 'taxi', label: 'Taxi' },
];

export function DistrictPanel({ selected }: { selected: DistrictId }) {
  const { state, dispatch } = useGame();
  const player = state.player;
  const [mode, setMode] = useState<TravelMode>('zem');
  if (!player) return null;

  const district = districtById(selected);
  const here = player.location === selected;
  const quotes = MODES.map((item) => travelQuote(state, selected, item.id));
  const chosen = quotes.find((quote) => quote.mode === mode) ?? quotes[1];
  const jobs = Object.values(JOBS).filter((job) => job.districts.includes(selected));
  const meals = here ? mealsHere(state) : [];
  const homes = housingHere(selected);
  const people = NPCS.filter((npc) => npc.district === selected);
  const activities = here ? activitiesHere(selected) : [];
  const sleep = sleepPlan(state);
  const party = canHostParty(state);
  const home = homeInfo(player);

  return (
    <div className="panel">
      <header className="panel-head">
        <p className="eyebrow">{here ? 'Tu es dans le quartier' : 'Destination'}</p>
        <h2>{district.name}</h2>
        <p>{district.blurb}</p>
      </header>

      {!here && (
        <section className="block">
          <h3>Y aller</h3>
          <div className="mode-grid">
            {quotes.map((quote) => (
              <button
                key={quote.mode}
                type="button"
                className="choice"
                data-testid={`travel-${quote.mode}`}
                aria-pressed={mode === quote.mode}
                onClick={() => setMode(quote.mode)}
              >
                <strong>{MODES.find((item) => item.id === quote.mode)?.label}</strong>
                <span>
                  {durationLabel(quote.minutes)} · {quote.cost ? fcfa(quote.cost) : 'gratuit'}
                </span>
                {!quote.ok && <em>{quote.reason}</em>}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn primary"
            data-testid="confirm-travel"
            disabled={!chosen.ok}
            onClick={() => dispatch({ type: 'TRAVEL', district: selected, mode })}
          >
            Partir {mode === 'pied' ? 'à pied' : mode === 'zem' ? 'en zém' : 'en taxi'}
            <kbd>Entrée</kbd>
          </button>
        </section>
      )}

      {here && (
        <>
          <section className="block">
            <h3>Tout de suite</h3>
            <div className="action-list">
              <button type="button" className="btn block-btn" data-testid="rest" onClick={() => dispatch({ type: 'REST' })}>
                <span>
                  <strong>Se reposer</strong>
                  <small>45 min · un peu d’énergie</small>
                </span>
                <kbd>R</kbd>
              </button>
              {activities.map((activity) => (
                <button
                  key={activity.id}
                  type="button"
                  className="btn block-btn"
                  data-testid={activity.id === 'balade' ? 'stroll' : activity.id}
                  onClick={() => dispatch({ type: 'LEISURE', activity: activity.id })}
                >
                  <span>
                    <strong>{activity.label}</strong>
                    <small>
                      {durationLabel(activity.minutes)}
                      {activity.cost ? ` · ${fcfa(activity.cost)}` : ' · gratuit'}
                    </small>
                  </span>
                </button>
              ))}
              <button
                type="button"
                className="btn block-btn"
                data-testid="party"
                disabled={!party.ok}
                onClick={() => dispatch({ type: 'HOST_PARTY' })}
              >
                <span>
                  <strong>Organiser une fête</strong>
                  <small>{party.ok ? `${fcfa(PARTY_COST)} · 3 h` : party.reason}</small>
                </span>
              </button>
              <button type="button" className="btn block-btn" data-testid="sleep" onClick={() => dispatch({ type: 'SLEEP' })}>
                <span>
                  <strong>{sleep.label}</strong>
                  <small>{sleep.detail}</small>
                </span>
                <kbd>D</kbd>
              </button>
            </div>
          </section>

          <section className="block">
            <h3>Travail</h3>
            {player.jobId && (
              <div className="job-card" data-testid="job-card">
                <strong>{jobTitle(player.jobId, player)}</strong>
                <p>
                  {player.shifts > 0
                    ? `${player.shifts} service${player.shifts > 1 ? 's' : ''} · dernier gain ${fcfa(player.lastPay ?? 0)}`
                    : 'Pas encore de service aujourd’hui.'}
                </p>
                <XpBar xp={player.xp[player.jobId] ?? 0} />
                {JOBS[player.jobId].districts.includes(player.location) ? (
                  <button type="button" className="btn primary" data-testid="work" onClick={() => dispatch({ type: 'WORK' })}>
                    Travailler · {fcfa(payFor(player, player.jobId, state.world.powerCut))}
                    <kbd>W</kbd>
                  </button>
                ) : (
                  <p className="hint">
                    Ton poste t’attend à {JOBS[player.jobId].districts.map((id) => districtById(id).short).join(', ')}.
                  </p>
                )}
                <button type="button" className="btn tiny ghost" onClick={() => dispatch({ type: 'QUIT_JOB' })}>
                  Quitter ce travail
                </button>
              </div>
            )}
            <div className="action-list">
              {jobs.map((job) => {
                const reason = jobLockReason(player, job.id);
                const current = player.jobId === job.id;
                return (
                  <button
                    key={job.id}
                    type="button"
                    className="btn block-btn"
                    data-testid={`apply-${job.id}`}
                    disabled={Boolean(reason) || current}
                    onClick={() => dispatch({ type: 'APPLY_JOB', jobId: job.id })}
                  >
                    <span>
                      <strong>{current ? 'Poste actuel' : job.names[player.gender]}</strong>
                      <small>{reason ?? `${job.blurb} · ${fcfa(job.basePay)} / service`}</small>
                    </span>
                  </button>
                );
              })}
              {jobs.length === 0 && <p className="hint">Pas d’embauche ici. Essaie le marché, Bè, ou l’université.</p>}
            </div>
          </section>

          <section className="block">
            <h3>Manger</h3>
            <div className="action-list">
              {meals.map((meal) => {
                const price = mealPrice(state, meal);
                return (
                  <button
                    key={meal.id}
                    type="button"
                    className="btn block-btn"
                    data-testid={`eat-${meal.id}`}
                    disabled={player.money < price}
                    onClick={() => dispatch({ type: 'EAT', mealId: meal.id })}
                  >
                    <span>
                      <strong>{meal.name}</strong>
                      <small>
                        {fcfa(price)} · {meal.blurb}
                      </small>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="block">
            <h3>Logement</h3>
            {home.district === player.location && (
              <p className="hint">
                Tu dors ici, {home.name.toLowerCase()}.{' '}
                {home.free ? 'Pas de loyer.' : `Loyer ${fcfa(home.rent)}, jour ${player.rentDueDay}.`}
              </p>
            )}
            <div className="action-list">
              {homes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="btn block-btn"
                  data-testid={`rent-${item.id}`}
                  disabled={player.homeId === item.id || player.money < item.deposit}
                  onClick={() => dispatch({ type: 'RENT', housingId: item.id })}
                >
                  <span>
                    <strong>{item.name}</strong>
                    <small>
                      Caution {fcfa(item.deposit)} · loyer {fcfa(item.rent)} / semaine. {item.blurb}
                    </small>
                  </span>
                </button>
              ))}
              {homes.length === 0 && <p className="hint">Rien à louer ici. Agoè, Tokoin ou la cité U sont plus simples.</p>}
            </div>
            {player.flags.stock && (player.location === 'marche' || player.location === 'hedzranawoe') && (
              <button type="button" className="btn primary" data-testid="sell" onClick={() => dispatch({ type: 'SELL_STOCK' })}>
                Revendre le lot de pagnes · +5 200 FCFA
              </button>
            )}
          </section>

          <section className="block">
            <h3>Sur place</h3>
            <div className="action-list">
              {people.map((npc) => (
                <button
                  key={npc.id}
                  type="button"
                  className="btn block-btn"
                  data-testid={`meet-${npc.id}`}
                  onClick={() => dispatch({ type: 'OPEN_TALK', npcId: npc.id })}
                >
                  <span>
                    <strong>{npc.name}</strong>
                    <small>
                      {npc.role} · {npc.blurb}
                    </small>
                  </span>
                  <kbd>T</kbd>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {!here && (
        <section className="block preview-block">
          <h3>Ce qui t’attend</h3>
          <p className="hint">
            {jobs.length > 0 && `Métiers : ${jobs.map((job) => job.names[player.gender]).join(', ')}. `}
            {people.length > 0 && `Personnes : ${people.map((npc) => npc.name).join(', ')}. `}
            {homes.length > 0 && `Logement : ${homes.map((item) => item.name).join(', ')}.`}
          </p>
        </section>
      )}
    </div>
  );
}

function XpBar({ xp }: { xp: number }) {
  const index = levelIndex(xp);
  const next = nextLevelXp(xp);
  const prev = LEVELS[index].xp;
  const pct = next === null ? 100 : Math.round(((xp - prev) / (next - prev)) * 100);
  return (
    <div className="xp">
      <div className="track">
        <span className="fill fill-reputation" style={{ width: `${pct}%` }} />
      </div>
      <small>{next === null ? `${xp} XP · niveau max` : `${xp} / ${next} XP`}</small>
    </div>
  );
}
