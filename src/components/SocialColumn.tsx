import { useState } from 'react';
import { NPCS, districtById, npcById } from '../game/content';
import { useGame } from '../game/context';
import { clockLabel, fcfa } from '../game/format';
import { bandLabel, choicesFor, greetingFor } from '../game/logic';
import { Avatar } from './Avatar';

export function SocialColumn({ pane }: { pane: 'gens' | 'journal' | 'both' }) {
  const { state, dispatch } = useGame();
  const [tab, setTab] = useState<'gens' | 'journal'>('gens');
  const player = state.player;
  if (!player) return null;
  const showPeople = pane === 'gens' || (pane === 'both' && (state.dialogue !== null || tab === 'gens'));
  const showJournal = pane === 'journal' || (pane === 'both' && state.dialogue === null && tab === 'journal');
  const dialogueNpc = state.dialogue ? npcById(state.dialogue.npcId) : undefined;

  return (
    <div className="panel social-panel">
      {pane === 'both' && !state.dialogue && (
        <div className="seg" role="tablist">
          <button type="button" aria-pressed={tab === 'gens'} onClick={() => setTab('gens')}>
            Gens
          </button>
          <button type="button" aria-pressed={tab === 'journal'} onClick={() => setTab('journal')}>
            Journal
          </button>
        </div>
      )}

      {dialogueNpc && state.dialogue && (pane !== 'journal') && (
        <article className="dialogue card" data-testid="dialogue">
          <header className="npc-row">
            <Avatar config={dialogueNpc.avatar} size={64} />
            <div>
              <strong>{dialogueNpc.name}</strong>
              <p>
                {dialogueNpc.role} · {bandLabel(player, dialogueNpc.id)}
              </p>
            </div>
          </header>
          <p className="speech">{state.dialogue.reply ?? greetingFor(player, dialogueNpc)}</p>
          {state.dialogue.reply ? (
            <button
              type="button"
              className="btn primary"
              data-testid="close-talk"
              onClick={() => dispatch({ type: 'CLOSE_DIALOGUE' })}
            >
              Continuer
            </button>
          ) : (
            <div className="action-list">
              {choicesFor(player, dialogueNpc).map((choice, index) => {
                const cost = choice.effects.money ?? 0;
                const poor = cost < 0 && player.money < -cost;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    className="btn block-btn"
                    data-testid={`choice-${choice.id}`}
                    disabled={poor}
                    onClick={() => dispatch({ type: 'TALK_CHOICE', choiceId: choice.id })}
                  >
                    <span>
                      <strong>{choice.label}</strong>
                      <small>
                        {poor
                          ? `Il te faut ${fcfa(-cost)}`
                          : cost < 0
                            ? fcfa(cost)
                            : cost > 0
                              ? `+${fcfa(cost)}`
                              : 'Sans frais'}
                      </small>
                    </span>
                    <kbd>{index + 1}</kbd>
                  </button>
                );
              })}
            </div>
          )}
        </article>
      )}

      {showPeople && !state.dialogue && (
        <section>
          <h2>Les gens</h2>
          <p className="hint">On ne parle vraiment qu’en face. Les autres attendent dans leur quartier.</p>
          <ul className="npc-list">
            {NPCS.map((npc) => {
              const rel = player.relationships[npc.id] ?? 0;
              const near = npc.district === player.location;
              return (
                <li key={npc.id}>
                  <button
                    type="button"
                    className="npc-card"
                    data-testid={`npc-${npc.id}`}
                    disabled={!near}
                    onClick={() => dispatch({ type: 'OPEN_TALK', npcId: npc.id })}
                  >
                    <Avatar config={npc.avatar} size={52} />
                    <span>
                      <strong>
                        {npc.name} · {bandLabel(player, npc.id)}
                      </strong>
                      <small>
                        {npc.role} · {districtById(npc.district).short}
                        {!near && ' · trop loin'}
                      </small>
                      <span className="track slim">
                        <span className="fill fill-mood" style={{ width: `${rel}%` }} />
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {showJournal && (
        <section>
          <h2>Journal</h2>
          <ol className="journal" data-testid="journal">
            {state.log.map((entry) => (
              <li key={entry.id} className={`tone-${entry.tone}`}>
                <time>
                  J{entry.day} · {clockLabel(entry.minute)}
                </time>
                <p>{entry.text}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
