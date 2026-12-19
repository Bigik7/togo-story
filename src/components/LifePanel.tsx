import { useState } from 'react';
import { BACKGROUNDS, districtById } from '../game/content';
import { useGame } from '../game/context';
import { fcfa } from '../game/format';
import { homeInfo, jobTitle, needAdvice } from '../game/logic';
import { saveGame } from '../game/save';
import { Avatar } from './Avatar';
import { NeedsBars } from './NeedsBars';

export function LifePanel() {
  const { state, dispatch, setScreen } = useGame();
  const [savedFlash, setSavedFlash] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const player = state.player;
  if (!player) return null;
  const home = homeInfo(player);
  const bg = BACKGROUNDS[player.background];
  const due = player.rentDueDay;
  const late = due !== null && state.clock.day >= due;

  return (
    <div className="panel">
      <header className="life-head">
        <Avatar config={player.avatar} size={112} />
        <div>
          <p className="eyebrow">{bg.titles[player.gender]}</p>
          <h2>{player.name}</h2>
          <p>{needAdvice(player)}</p>
        </div>
      </header>
      <NeedsBars needs={player.needs} detailed />

      <section className="block">
        <h3>Travail</h3>
        {player.jobId ? (
          <p>
            {jobTitle(player.jobId, player)}. {player.shifts} service{player.shifts > 1 ? 's' : ''}.
            {player.lastPay !== null && ` Dernier gain ${fcfa(player.lastPay)}.`}
          </p>
        ) : (
          <p className="hint">Personne ne t’emploie encore. Postule dans un quartier.</p>
        )}
      </section>

      <section className="block">
        <h3>Toit</h3>
        <p>
          <strong>{home.name}</strong> · {districtById(home.district).name}
        </p>
        <p className="hint">{home.blurb}</p>
        {home.free ? (
          <p className="hint">Pas de loyer. Un vrai logement change le sommeil, et le budget.</p>
        ) : (
          <>
            <p className={late ? 'warn' : 'hint'}>
              {late
                ? `Loyer en retard : ${fcfa(home.rent)} depuis le jour ${due}.`
                : `Prochain loyer ${fcfa(home.rent)} au jour ${due}.`}
            </p>
            <button
              type="button"
              className="btn primary"
              data-testid="pay-rent"
              disabled={player.money < home.rent}
              onClick={() => dispatch({ type: 'PAY_RENT' })}
            >
              Payer le loyer · {fcfa(home.rent)}
              <kbd>P</kbd>
            </button>
          </>
        )}
      </section>

      <section className="block">
        <h3>Dans la poche</h3>
        <p className="money-lg">{fcfa(player.money)}</p>
        {player.dating && <p className="hint">En couple. Garde du temps pour cette personne.</p>}
        {player.flags.stock && <p className="hint">Tu as un lot de pagnes à revendre au marché.</p>}
      </section>

      <section className="block row-actions">
        <button
          type="button"
          className="btn ghost"
          onClick={() => {
            const ok = saveGame(state);
            setSavedFlash(ok);
          }}
        >
          {savedFlash ? 'Sauvegardé' : 'Sauvegarder'}
        </button>
        <button type="button" className="btn ghost" onClick={() => setScreen('title')}>
          Menu
        </button>
        <button type="button" className="btn ghost" onClick={() => setConfirm(true)}>
          Nouvelle partie
        </button>
      </section>
      <p className="fine">La partie s’enregistre toute seule sur cet appareil, après chaque geste.</p>

      {confirm && (
        <div className="scrim" role="dialog" aria-modal="true" aria-labelledby="wipe-title">
          <div className="modal">
            <h2 id="wipe-title">Recommencer ?</h2>
            <p>Ta vie actuelle sera remplacée dès que tu confirmeras un nouveau personnage.</p>
            <div className="row-actions">
              <button type="button" className="btn ghost" onClick={() => setConfirm(false)}>
                Annuler
              </button>
              <button
                type="button"
                className="btn primary"
                onClick={() => {
                  setConfirm(false);
                  setScreen('create');
                }}
              >
                Nouveau personnage
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
