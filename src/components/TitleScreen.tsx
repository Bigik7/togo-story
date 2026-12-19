import { useState } from 'react';
import { useGame } from '../game/context';

export function TitleScreen() {
  const { state, setScreen } = useGame();
  const [confirm, setConfirm] = useState(false);
  const hasSave = state.player !== null;

  return (
    <div className="title-screen">
      <section className="title-art" aria-hidden="true">
        <svg viewBox="0 0 640 720" className="hero-svg">
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffe7b0" />
              <stop offset="0.55" stopColor="#ffd0a4" />
              <stop offset="1" stopColor="#8fd0e6" />
            </linearGradient>
          </defs>
          <rect width="640" height="720" fill="url(#sky)" />
          <circle cx="490" cy="120" r="54" fill="#f0b429" />
          <circle cx="470" cy="108" r="10" fill="#fff4c8" opacity="0.7" />
          <path d="M0 430c80-40 120 20 200-10s120 30 190-20 140 10 250 20v280H0z" fill="#7dbe73" />
          <path d="M0 500c70-30 130 16 210-8s140 24 220-16 120 8 210 18v230H0z" fill="#f3d7a2" />
          <path d="M0 560c90-20 150 24 240 0s160 20 240-10 100 10 160 16v160H0z" fill="#1a8fb8" />
          <g fill="#1f7a4d">
            <path d="M120 470c20-50 28-50 36 0-16-16-28-16-36 0z" />
            <path d="M430 450c18-46 26-46 34 0-14-14-24-14-34 0z" />
          </g>
          <g>
            <circle cx="150" cy="250" r="36" fill="#c68642" />
            <circle cx="150" cy="236" r="28" fill="#3b2416" />
            <rect x="118" y="286" width="64" height="70" rx="18" fill="#d4532b" />
            <circle cx="300" cy="230" r="36" fill="#e0ac78" />
            <path d="M268 220c4-40 60-40 66 4v20h-66z" fill="#a3206a" />
            <rect x="268" y="268" width="64" height="80" rx="18" fill="#0e7490" />
            <circle cx="450" cy="270" r="34" fill="#8d5524" />
            <circle cx="450" cy="258" r="26" fill="#1a120c" />
            <rect x="420" y="304" width="60" height="70" rx="16" fill="#f0a202" />
          </g>
          <g opacity="0.9">
            <path d="M70 80l18 18-18 18-18-18z" fill="#a3206a" />
            <path d="M560 200l14 14-14 14-14-14z" fill="#f0b429" />
            <circle cx="80" cy="180" r="8" fill="#fff" />
            <circle cx="580" cy="80" r="6" fill="#fff" />
          </g>
        </svg>
      </section>
      <section className="title-copy">
        <p className="eyebrow">Lomé, Togo</p>
        <h1>Ma vie à Lomé</h1>
        <p className="lede">
          Un toit, un travail, des ami·es. Et le Golfe au bout de la rue. Vis les vrais quartiers,
          en francs CFA, à ton rythme.
        </p>
        <div className="title-actions">
          <button
            type="button"
            className="btn primary"
            data-testid="new-game"
            onClick={() => (hasSave ? setConfirm(true) : setScreen('create'))}
          >
            Nouvelle partie
          </button>
          {hasSave && state.player && (
            <button type="button" className="btn ghost" data-testid="continue" onClick={() => setScreen('play')}>
              Continuer · {state.player.name}
            </button>
          )}
        </div>
        <ul className="title-points">
          <li>Douze quartiers, du Port à Agoè</li>
          <li>Métiers, loyer, maquis et rendez-vous</li>
          <li>Sauvegarde sur cet appareil</li>
        </ul>
        <p className="fine">
          Prototype original. Aucun lien avec d’autres jeux, et aucun de leurs visuels.
        </p>
      </section>
      {confirm && (
        <div className="scrim" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="modal">
            <h2 id="confirm-title">Effacer la partie en cours ?</h2>
            <p>Une nouvelle vie remplace la sauvegarde de {state.player?.name}.</p>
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
                Oui, recommencer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
