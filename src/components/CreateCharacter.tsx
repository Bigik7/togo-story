import { useMemo, useState } from 'react';
import {
  ACCESSORY_OPTIONS,
  BACKGROUNDS,
  HAIR_COLORS,
  HAIR_OPTIONS,
  SKINS,
  TOP_OPTIONS,
  districtById,
} from '../game/content';
import { useGame } from '../game/context';
import { fcfa } from '../game/format';
import { hashSeed } from '../game/rng';
import type { AvatarConfig, BackgroundId, Gender } from '../game/types';
import { Avatar } from './Avatar';

const GENDERS: { id: Gender; label: string }[] = [
  { id: 'femme', label: 'Femme' },
  { id: 'homme', label: 'Homme' },
  { id: 'nonbinaire', label: 'Non-binaire' },
];

const DEFAULT_AVATAR: AvatarConfig = {
  skin: 2,
  hair: 'afro',
  hairColor: 0,
  top: 'soleil',
  accessory: 'aucun',
};

export function CreateCharacter() {
  const { dispatch, setScreen } = useGame();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender | null>(null);
  const [background, setBackground] = useState<BackgroundId | null>(null);
  const [avatar, setAvatar] = useState<AvatarConfig>(DEFAULT_AVATAR);

  const cleanName = name.trim().replace(/\s+/g, ' ');
  const valid = cleanName.length >= 2 && cleanName.length <= 22 && gender !== null && background !== null;
  const profile = background ? BACKGROUNDS[background] : null;

  const summary = useMemo(() => {
    if (!profile || !gender) return null;
    const where = districtById(profile.district);
    return {
      title: profile.titles[gender],
      text: profile.text,
      money: profile.money,
      where: where.name,
    };
  }, [profile, gender]);

  function start() {
    if (!valid || !gender || !background) return;
    dispatch({
      type: 'START',
      name: cleanName,
      gender,
      background,
      avatar,
      seed: hashSeed(`${cleanName}:${gender}:${background}:${avatar.hair}:${avatar.top}:${avatar.skin}`),
    });
    setScreen('play');
  }

  return (
    <div className="create-screen">
      <header className="create-top">
        <button type="button" className="btn tiny ghost" onClick={() => setScreen('title')}>
          Retour
        </button>
        <p className="eyebrow">Nouvelle vie</p>
      </header>
      <div className="create-layout">
        <div className="create-form">
          <section className={`step card ${step === 0 ? 'is-active' : ''}`}>
            <h2>Qui arrives-tu à être ?</h2>
            <label className="field">
              <span>Prénom</span>
              <input
                data-testid="name"
                value={name}
                maxLength={22}
                placeholder="Ex. Abla, Kossi, Selom"
                onChange={(event) => setName(event.target.value)}
                autoComplete="off"
              />
            </label>
            <p className="field-label">Genre, pour accorder le texte</p>
            <div className="choice-row">
              {GENDERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="choice"
                  data-testid={`gender-${item.id}`}
                  aria-pressed={gender === item.id}
                  onClick={() => setGender(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="field-label">D’où tu pars</p>
            <div className="bg-grid">
              {(Object.values(BACKGROUNDS)).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="choice bg-choice"
                  data-testid={`bg-${item.id}`}
                  aria-pressed={background === item.id}
                  onClick={() => setBackground(item.id)}
                >
                  <strong>{gender ? item.titles[gender] : item.titles.nonbinaire}</strong>
                  <span>{item.text}</span>
                  <em>
                    {fcfa(item.money)} · {districtById(item.district).short}
                  </em>
                </button>
              ))}
            </div>
          </section>

          <section className={`step card ${step === 1 ? 'is-active' : ''}`}>
            <h2>Ton visage</h2>
            <div className="look-preview">
              <Avatar config={avatar} size={148} />
            </div>
            <p className="field-label">Teint</p>
            <div className="swatches">
              {SKINS.map((color, index) => (
                <button
                  key={color}
                  type="button"
                  className="swatch"
                  style={{ background: color }}
                  aria-label={`Teint ${index + 1}`}
                  aria-pressed={avatar.skin === index}
                  onClick={() => setAvatar({ ...avatar, skin: index })}
                />
              ))}
            </div>
            <p className="field-label">Cheveux</p>
            <div className="choice-row wrap">
              {HAIR_OPTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="choice"
                  data-testid={`hair-${item.id}`}
                  aria-pressed={avatar.hair === item.id}
                  onClick={() => setAvatar({ ...avatar, hair: item.id })}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="field-label">Couleur</p>
            <div className="swatches">
              {HAIR_COLORS.map((color, index) => (
                <button
                  key={color}
                  type="button"
                  className="swatch"
                  style={{ background: color }}
                  aria-label={`Couleur de cheveux ${index + 1}`}
                  aria-pressed={avatar.hairColor === index}
                  onClick={() => setAvatar({ ...avatar, hairColor: index })}
                />
              ))}
            </div>
            <p className="field-label">Haut</p>
            <div className="choice-row wrap">
              {TOP_OPTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="choice"
                  aria-pressed={avatar.top === item.id}
                  onClick={() => setAvatar({ ...avatar, top: item.id })}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="field-label">Détail</p>
            <div className="choice-row wrap">
              {ACCESSORY_OPTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="choice"
                  aria-pressed={avatar.accessory === item.id}
                  onClick={() => setAvatar({ ...avatar, accessory: item.id })}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </section>

          <div className="wizard-nav">
            {step > 0 && (
              <button type="button" className="btn ghost" onClick={() => setStep((value) => value - 1)}>
                Retour
              </button>
            )}
            {step < 2 && (
              <button
                type="button"
                className="btn primary"
                data-testid="next"
                disabled={step === 0 && !valid}
                onClick={() => setStep((value) => value + 1)}
              >
                Continuer
              </button>
            )}
          </div>
        </div>

        <aside className={`preview card step ${step === 2 ? 'is-active' : ''}`}>
          <Avatar config={avatar} size={180} />
          <h2>{cleanName || 'Ton prénom'}</h2>
          {summary ? (
            <>
              <p className="eyebrow">{summary.title}</p>
              <p>{summary.text}</p>
              <p className="preview-meta">
                Tu commences à <strong>{summary.where}</strong> avec <strong>{fcfa(summary.money)}</strong>,
                et un matelas chez ton cousin.
              </p>
            </>
          ) : (
            <p>Choisis un genre et une origine pour voir d’où tu pars.</p>
          )}
          <button type="button" className="btn primary" data-testid="start-game" disabled={!valid} onClick={start}>
            Entrer dans Lomé
          </button>
        </aside>
      </div>
    </div>
  );
}
