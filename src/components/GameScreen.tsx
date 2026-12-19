import { useEffect, useRef, useState } from 'react';
import { npcById } from '../game/content';
import { useGame } from '../game/context';
import { choicesFor, nearestDistrict, npcsHere, travelQuote } from '../game/logic';
import { cheapestMealId } from '../game/reducer';
import { useMedia } from '../hooks/useMedia';
import type { DistrictId } from '../game/types';
import { CityMap } from './CityMap';
import { DistrictPanel } from './DistrictPanel';
import { EventModal } from './EventModal';
import { HelpModal } from './HelpModal';
import { Hud } from './Hud';
import { LifePanel } from './LifePanel';
import { SocialColumn } from './SocialColumn';
import { TutorialCard } from './TutorialCard';

type Tab = 'carte' | 'quartier' | 'moi' | 'gens' | 'journal';

const TABS: { id: Tab; label: string }[] = [
  { id: 'carte', label: 'Carte' },
  { id: 'quartier', label: 'Quartier' },
  { id: 'moi', label: 'Moi' },
  { id: 'gens', label: 'Gens' },
  { id: 'journal', label: 'Journal' },
];

export function GameScreen() {
  const { state, dispatch, setScreen } = useGame();
  const desktop = useMedia('(min-width: 1100px)');
  const keysOn = useMedia('(min-width: 1100px), (hover: hover) and (pointer: fine)');
  const player = state.player;
  const [tab, setTab] = useState<Tab>('carte');
  const [mid, setMid] = useState<'quartier' | 'moi'>('quartier');
  const [selected, setSelected] = useState<DistrictId>(player?.location ?? 'be');
  const [help, setHelp] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (player) setSelected(player.location);
  }, [player?.location]);

  useEffect(() => {
    if (state.dialogue && !desktop) setTab('gens');
  }, [state.dialogue, desktop]);

  useEffect(() => {
    stageRef.current?.scrollTo(0, 0);
  }, [tab, state.dialogue]);

  useEffect(() => {
    if (!keysOn || !player) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();

      if (key === 'escape') {
        if (help) setHelp(false);
        else if (state.dialogue) dispatch({ type: 'CLOSE_DIALOGUE' });
        else if (state.notice) dispatch({ type: 'DISMISS_NOTICE' });
        return;
      }

      if (state.activeEvent) {
        const index = Number(event.key) - 1;
        const choice = state.activeEvent.choices[index];
        if (choice) dispatch({ type: 'RESOLVE_EVENT', choiceId: choice.id });
        return;
      }

      if (help) return;

      if (state.dialogue && !state.dialogue.reply) {
        const npc = npcById(state.dialogue.npcId);
        if (!npc) return;
        const choice = choicesFor(player, npc)[Number(event.key) - 1];
        if (choice) dispatch({ type: 'TALK_CHOICE', choiceId: choice.id });
        return;
      }

      if (state.dialogue?.reply && (key === 'enter' || key === ' ')) {
        event.preventDefault();
        dispatch({ type: 'CLOSE_DIALOGUE' });
        return;
      }

      if (key === 'arrowup' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowright') {
        event.preventDefault();
        const dir = key === 'arrowup' ? 'n' : key === 'arrowdown' ? 's' : key === 'arrowleft' ? 'w' : 'e';
        const next = nearestDistrict(selected, dir);
        if (next) setSelected(next);
        return;
      }

      if (key === 'enter' && selected !== player.location) {
        const zem = travelQuote(state, selected, 'zem');
        const pied = travelQuote(state, selected, 'pied');
        const mode = zem.ok ? 'zem' : pied.ok ? 'pied' : null;
        if (mode) dispatch({ type: 'TRAVEL', district: selected, mode });
        return;
      }

      if (key === 'h') setHelp(true);
      else if (key === 'w') dispatch({ type: 'WORK' });
      else if (key === 'r') dispatch({ type: 'REST' });
      else if (key === 'd') dispatch({ type: 'SLEEP' });
      else if (key === 'p') dispatch({ type: 'PAY_RENT' });
      else if (key === 'e') {
        const meal = cheapestMealId(state);
        if (meal) dispatch({ type: 'EAT', mealId: meal });
      } else if (key === 't') {
        const npc = npcsHere(player.location)[0];
        if (npc) dispatch({ type: 'OPEN_TALK', npcId: npc.id });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [keysOn, player, state, selected, help, dispatch]);

  if (!player) return null;

  const showLife = desktop ? mid === 'moi' : tab === 'moi';
  const socialPane = desktop ? 'both' : tab === 'journal' ? 'journal' : 'gens';

  return (
    <div className={`shell play ${desktop ? 'is-desktop' : 'is-phone'}`}>
      <Hud onHelp={() => setHelp(true)} onMenu={() => setScreen('title')} />
      {state.notice && (
        <div className={`banner tone-${state.notice.tone}`} data-testid="notice" role="status">
          <div>
            <strong>{state.notice.title}</strong>
            <p>{state.notice.detail}</p>
          </div>
          <button type="button" className="icon-x" aria-label="Fermer le message" onClick={() => dispatch({ type: 'DISMISS_NOTICE' })}>
            ×
          </button>
        </div>
      )}
      <div className="stage" ref={stageRef}>
        <section className={`col map-col ${tab === 'carte' ? 'is-on' : ''}`}>
          <CityMap
            selected={selected}
            onSelect={(id) => {
              setSelected(id);
              if (!desktop) setTab(id === player.location ? 'quartier' : 'quartier');
            }}
          />
        </section>
        <section className={`col action-col ${tab === 'quartier' || tab === 'moi' ? 'is-on' : ''}`}>
          {desktop && (
            <div className="seg sticky-seg">
              <button type="button" aria-pressed={mid === 'quartier'} onClick={() => setMid('quartier')}>
                Quartier
              </button>
              <button type="button" aria-pressed={mid === 'moi'} onClick={() => setMid('moi')}>
                Moi
              </button>
            </div>
          )}
          {showLife ? <LifePanel /> : <DistrictPanel selected={selected} />}
        </section>
        <section className={`col social-col ${tab === 'gens' || tab === 'journal' ? 'is-on' : ''}`}>
          <SocialColumn pane={socialPane} />
        </section>
      </div>
      <nav className="tabbar" aria-label="Sections">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            data-testid={`tab-${item.id}`}
            aria-current={tab === item.id ? 'page' : undefined}
            onClick={() => setTab(item.id)}
          >
            <TabIcon id={item.id} />
            {item.label}
          </button>
        ))}
      </nav>
      <TutorialCard />
      <EventModal />
      {help && <HelpModal onClose={() => setHelp(false)} />}
    </div>
  );
}

function TabIcon({ id }: { id: Tab }) {
  const common = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8 };
  if (id === 'carte') {
    return (
      <svg {...common} aria-hidden="true">
        <path d="M4 7l5-2 6 2 5-2v13l-5 2-6-2-5 2z" />
        <path d="M9 5v13M15 7v13" />
      </svg>
    );
  }
  if (id === 'quartier') {
    return (
      <svg {...common} aria-hidden="true">
        <path d="M4 20V9l8-5 8 5v11" />
        <path d="M10 20v-6h4v6" />
      </svg>
    );
  }
  if (id === 'moi') {
    return (
      <svg {...common} aria-hidden="true">
        <circle cx="12" cy="8" r="3" />
        <path d="M5 19c1.5-3 3.5-4.5 7-4.5S17.5 16 19 19" />
      </svg>
    );
  }
  if (id === 'gens') {
    return (
      <svg {...common} aria-hidden="true">
        <circle cx="8" cy="9" r="2.2" />
        <circle cx="16" cy="9" r="2.2" />
        <path d="M3.5 18c.8-2.4 2.4-3.5 4.5-3.5s3.7 1.1 4.5 3.5M12 18c.8-2.2 2.2-3.2 4-3.2 1.9 0 3.3 1 4.1 3.2" />
      </svg>
    );
  }
  return (
    <svg {...common} aria-hidden="true">
      <path d="M7 4h8l4 4v12H7z" />
      <path d="M15 4v4h4M9 12h6M9 16h6" />
    </svg>
  );
}
