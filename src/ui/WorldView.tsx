import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Session } from '../engine/session';
import { fcfa } from '../game/format';
import { getHud, subscribeHud } from '../play/hud';
import type { Save } from '../play/state';

export interface Birth {
  name: string;
  gender: Save['gender'];
  shirt: number;
  quality: Save['quality'];
  quartier?: 'be' | 'tokoin' | 'agoe';
  token?: string;
  furniture?: { kind: string; x: number; z: number }[];
}

const PLACES = [
  ['marche', 'Grand Marché'],
  ['plage', 'Plage du Mono'],
  ['be', 'Bè'],
  ['tokoin', 'Tokoin'],
  ['agoe', 'Agoè'],
  ['universite', 'Université'],
  ['port', 'Port'],
  ['stade', 'Stade de Kégué'],
  ['monument', 'Monument'],
] as const;

const FURNITURE = [
  ['lit', 'Lit'],
  ['table', 'Table'],
  ['plante', 'Plante'],
  ['radio', 'Radio'],
  ['natte', 'Natte'],
  ['seau', 'Seau'],
] as const;

function clock(minute: number) {
  const h = Math.floor(minute / 60) % 24;
  const m = Math.floor(minute % 60);
  const days = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  return `${days[(Math.floor(minute / 1440) + 6) % 7]} ${h}h${m.toString().padStart(2, '0')}`;
}

export function WorldView({ save, birth, onMenu }: { save: Save | null; birth: Birth | null; onMenu: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mapRef = useRef<HTMLCanvasElement>(null);
  const sessionRef = useRef<Session | null>(null);
  const hud = useSyncExternalStore(subscribeHud, getHud, getHud);
  const [phone, setPhone] = useState(false);
  const [gps, setGps] = useState(false);
  const [chatOn, setChatOn] = useState(false);
  const [channel, setChannel] = useState('ville');
  const [draft, setDraft] = useState('');
  const [furnish, setFurnish] = useState(false);
  const drag = useRef<{ id: number; x: number; y: number; mode: 'joy' | 'cam' | 'map'; moved: boolean } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const session = new Session(canvas, save, birth);
    sessionRef.current = session;
    void session.start().then(() => {
      if (mapRef.current) session.attachMap(mapRef.current);
    });
    return () => session.dispose();
  }, [save, birth]);

  function pointerDown(event: React.PointerEvent) {
    const target = event.target as HTMLElement;
    if (target.closest('button, input, .sheet, .phone, .nav')) return;
    const map = hud.tab === 'carte';
    const zone = map ? 'map' : event.clientX < window.innerWidth * 0.4 ? 'joy' : 'cam';
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, mode: zone, moved: false };
  }

  function pointerMove(event: React.PointerEvent) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (Math.hypot(dx, dy) > 6) current.moved = true;
    if (current.mode === 'joy') sessionRef.current?.setJoystick(Math.max(-1, Math.min(1, dx / 64)), Math.max(-1, Math.min(1, -dy / 64)));
    else if (current.mode === 'map') sessionRef.current?.panMap(dx, dy);
    else sessionRef.current?.dragCamera(dx);
    current.x = event.clientX;
    current.y = event.clientY;
  }

  function pointerUp(event: React.PointerEvent) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    if (!current.moved && current.mode !== 'joy') sessionRef.current?.pointer(event.clientX, event.clientY);
    if (current.mode === 'joy') sessionRef.current?.setJoystick(0, 0);
    drag.current = null;
  }

  function sendChat() {
    sessionRef.current?.say(channel, draft);
    setDraft('');
    setChatOn(false);
  }

  const tab = hud.tab;

  return (
    <div className="world" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp}>
      <canvas ref={canvasRef} data-testid="world-canvas" />
      {!hud.ready && <div className="loading">{hud.loading}</div>}
      <header className="topbar">
        <span>
          {clock(hud.minute)} · {hud.minute % 180 < 40 ? 'pluie fine' : 'ciel clair'}
        </span>
        <span data-testid="online">{hud.online} en ligne</span>
        <strong>{fcfa(hud.money)}</strong>
      </header>
      {tab === 'rue' && (
        <>
          <div className="quest mini">
            <strong>{hud.questTitle}</strong>
            <span>{hud.questText}</span>
          </div>
          <aside className="chatdock">
            <p>
              {hud.quartier === 'be' ? 'Bè' : hud.quartier === 'tokoin' ? 'Tokoin' : 'Agoè'} · {hud.players.length} à proximité
            </p>
            <div className="chatlog" data-testid="chat-log">
              {hud.chat.slice(-3).map((line, index) => (
                <p key={`${line.from}-${index}`}>
                  <b>{line.from}</b> {line.text}
                </p>
              ))}
            </div>
            <button type="button" data-testid="causer" onClick={() => setChatOn(true)}>
              Causer
            </button>
          </aside>
          {hud.mount !== 'foot' && (
            <div className="wheel" data-testid="drive-hud">
              <strong>{Math.round(hud.speed)} km/h</strong>
              <span>{hud.gps ? `GPS · ${hud.gps}` : 'Sans GPS'}</span>
              <div>
                <button type="button" onClick={() => sessionRef.current?.horn()}>
                  Klaxon
                </button>
                <button type="button" onClick={() => sessionRef.current?.toggleVehicle()}>
                  Descendre
                </button>
                <button type="button" data-testid="gps-open" onClick={() => setGps(true)}>
                  GPS
                </button>
              </div>
            </div>
          )}
          {hud.prompt && !hud.dialogue && <div className="prompt">{hud.prompt}</div>}
        </>
      )}
      {tab === 'carte' && <p className="maphint">Touche un lieu pour y aller. Glisse pour voir Lomé.</p>}
      {tab === 'maison' && (
        <div className="housebar">
          <button type="button" data-testid="furnish-toggle" aria-pressed={furnish} onClick={() => setFurnish((value) => !value)}>
            Meubler
          </button>
          <button type="button" onClick={() => sessionRef.current?.setTab('rue')}>
            Sortir
          </button>
          {furnish && (
            <div className="furnish" data-testid="furnish">
              {FURNITURE.map(([id, label]) => (
                <button key={id} type="button" data-testid={`furnish-${id}`} onClick={() => sessionRef.current?.placeFurniture(id)}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {hud.toast && <div className="toast">{hud.toast}</div>}
      {hud.job && (
        <div className="job-banner" data-testid="job-banner">
          <strong>{hud.job.title}</strong>
          <span>{hud.job.detail}</span>
        </div>
      )}
      <canvas ref={mapRef} className="minimap" width={160} height={160} hidden={tab !== 'rue'} />
      <nav className="nav" aria-label="Lieux">
        {(
          [
            ['rue', 'Rue'],
            ['maison', 'Maison'],
            ['carte', 'Carte'],
            ['phone', 'Téléphone'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            data-testid={`tab-${id}`}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => {
              setPhone(id === 'phone');
              sessionRef.current?.setTab(id);
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      {(phone || tab === 'phone') && (
        <section className="phone" data-testid="phone">
          <header>
            <span>4G</span>
            <span>{clock(hud.minute)}</span>
            <span>batterie</span>
          </header>
          <div className="apps">
            <button type="button" onClick={() => setChatOn(true)}>
              Messages
            </button>
            <button type="button" data-testid="phone-gps" onClick={() => setGps(true)}>
              GPS
            </button>
            <button type="button" onClick={() => sessionRef.current?.openStand()}>
              Mon étal
            </button>
            <button type="button" data-testid="phone-vote" onClick={() => sessionRef.current?.vote()}>
              Chef de quartier
            </button>
            <button type="button" onClick={() => sessionRef.current?.focusPlace('plage')}>
              Plage dimanche
            </button>
            <button type="button" onClick={() => sessionRef.current?.setTab('rue')}>
              Me réveiller
            </button>
            <button type="button" onClick={onMenu}>
              Quitter
            </button>
          </div>
          <p>
            Votes · Bè {hud.votes.be} · Tokoin {hud.votes.tokoin} · Agoè {hud.votes.agoe}
          </p>
          <ul>
            {hud.players.map((player) => (
              <li key={player.id}>
                {player.pseudo}
                <button type="button" onClick={() => sessionRef.current?.propose(player.id)}>
                  Lien
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {gps && (
        <section className="sheet" data-testid="gps">
          <p className="who">On va où ?</p>
          <div className="choices">
            {PLACES.map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-testid={`gps-${id}`}
                onClick={() => {
                  sessionRef.current?.setGps(id);
                  setGps(false);
                  sessionRef.current?.setTab('rue');
                }}
              >
                {label}
              </button>
            ))}
            <button type="button" onClick={() => setGps(false)}>
              Fermer
            </button>
          </div>
        </section>
      )}
      {chatOn && (
        <section className="sheet" data-testid="chat">
          <div className="row">
            {['ici', 'quartier', 'ville'].map((item) => (
              <button key={item} type="button" aria-pressed={channel === item} onClick={() => setChannel(item)}>
                {item === 'ici' ? 'Ici' : item === 'quartier' ? 'Quartier' : 'Ville'}
              </button>
            ))}
          </div>
          <label>
            Message
            <input data-testid="chat-input" value={draft} onChange={(event) => setDraft(event.target.value)} />
          </label>
          <button type="button" className="go" data-testid="chat-send" onClick={sendChat}>
            Envoyer
          </button>
        </section>
      )}
      {hud.dialogue && (
        <section className="sheet" data-testid="dialogue">
          <p className="who">
            {hud.dialogue.name} · {hud.dialogue.role}
          </p>
          <p className="hearts">{hud.dialogue.hearts}</p>
          <p className="speech">{hud.dialogue.text}</p>
          <div className="choices">
            {hud.dialogue.choices.map((choice) => (
              <button key={choice.id} type="button" data-testid={`choice-${choice.id}`} onClick={() => sessionRef.current?.choose(choice.id)}>
                {choice.label}
              </button>
            ))}
          </div>
        </section>
      )}
      {hud.offer && (
        <section className="sheet" data-testid="offer">
          <p className="who">{hud.offer.title}</p>
          <p>{hud.offer.text}</p>
          <div className="choices">
            {hud.offer.choices.map((choice) => (
              <button key={choice.id} type="button" onClick={() => sessionRef.current?.choose(choice.id)}>
                {choice.label}
              </button>
            ))}
          </div>
        </section>
      )}
      <div className="fab">
        <button type="button" onClick={() => sessionRef.current?.interact()}>
          E
        </button>
        <button type="button" data-testid="drive" onClick={() => sessionRef.current?.toggleVehicle()}>
          F
        </button>
      </div>
    </div>
  );
}
