import { useEffect, useMemo, useState } from 'react';
import { liveCount, login, register, type Account } from './net/client';
import { WorldView, type Birth } from './ui/WorldView';

const QUARTIERS = [
  { id: 'be', title: 'Bè', text: 'Le marché, les maquis, la lagune juste derrière. La rue parle fort.' },
  { id: 'tokoin', title: 'Tokoin', text: 'Cours calmes, lycées, et les maisons où l’on pose enfin ses affaires.' },
  { id: 'agoe', title: 'Agoè', text: 'Zémidjans, woro-woro, marchés du matin. Ça ne s’arrête pas.' },
] as const;

export default function App() {
  const [account, setAccount] = useState<{ token: string; user: Account } | null>(null);
  const [online, setOnline] = useState(0);
  const [mode, setMode] = useState<'join' | 'create'>('join');
  const [pseudo, setPseudo] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [adult, setAdult] = useState(false);
  const [quartier, setQuartier] = useState<'be' | 'tokoin' | 'agoe'>('be');
  const [shirt, setShirt] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    const tick = () => void liveCount().then(setOnline);
    tick();
    const id = window.setInterval(tick, 4000);
    return () => window.clearInterval(id);
  }, [account]);

  const birth = useMemo<Birth | null>(() => {
    if (!account) return null;
    return {
      name: account.user.pseudo,
      gender: 'nonbinaire',
      shirt: account.user.shirt,
      quality: window.matchMedia('(pointer: coarse), (max-width: 900px)').matches ? 'low' : 'high',
      quartier: account.user.quartier,
      token: account.token,
      furniture: account.user.furniture,
    };
  }, [account]);

  if (account && birth) {
    return <WorldView save={null} birth={birth} onMenu={() => setAccount(null)} />;
  }

  async function submit() {
    setError('');
    try {
      const result =
        mode === 'create'
          ? await register({ pseudo, password, phone, adult, quartier, shirt })
          : await login(pseudo, password);
      if (!result.token || !result.user) throw new Error('Réponse vide');
      setAccount({ token: result.token, user: result.user });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de joindre la ville.');
    }
  }

  return (
    <main className="landing">
      <section className="hero">
        <p className="eyebrow">Lomé · en 3D · avec les autres</p>
        <h1>Ta vie à Lomé.</h1>
        <p className="lede">La rue, la maison, le zém, le maquis. Gratuit, dans le navigateur, rien à installer.</p>
        <p className="live" data-testid="live-count">
          <strong>{online}</strong> en ligne maintenant
        </p>
      </section>
      <section className="quarters">
        {QUARTIERS.map((item) => (
          <button key={item.id} type="button" data-testid={`quartier-${item.id}`} aria-pressed={quartier === item.id} onClick={() => setQuartier(item.id)}>
            <strong>{item.title}</strong>
            <span>{item.text}</span>
          </button>
        ))}
      </section>
      <form
        className="account"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="row">
          <button type="button" aria-pressed={mode === 'join'} onClick={() => setMode('join')}>
            Entrer
          </button>
          <button type="button" aria-pressed={mode === 'create'} onClick={() => setMode('create')}>
            Créer un compte
          </button>
        </div>
        <label>
          Pseudo
          <input data-testid="pseudo" value={pseudo} onChange={(event) => setPseudo(event.target.value)} autoComplete="username" />
        </label>
        <label>
          Mot de passe
          <input data-testid="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
        </label>
        {mode === 'create' && (
          <>
            <label>
              Téléphone (facultatif, reste privé)
              <input data-testid="phone" value={phone} onChange={(event) => setPhone(event.target.value)} />
            </label>
            <label className="check">
              <input data-testid="adult" type="checkbox" checked={adult} onChange={(event) => setAdult(event.target.checked)} />
              J’ai 18 ans ou plus
            </label>
            <p className="fine">Couleur du haut</p>
            <div className="row">
              {['#e07a2f', '#1f7a4d', '#24315e', '#c43b6e'].map((color, index) => (
                <button key={color} type="button" className="swatch" style={{ background: color }} aria-pressed={shirt === index} onClick={() => setShirt(index)} />
              ))}
            </div>
          </>
        )}
        {error && <p className="error">{error}</p>}
        <button className="go" type="submit" data-testid="submit-account">
          {mode === 'create' ? `Habiter ${QUARTIERS.find((item) => item.id === quartier)?.title}` : 'Retrouver ma rue'}
        </button>
        <p className="fine">Le numéro ne s’affiche jamais aux autres. La carte utilise OpenStreetMap (ODbL).</p>
      </form>
    </main>
  );
}
