import { districtById } from '../game/content';
import { useGame } from '../game/context';
import { clockLabel, dayPhase, fcfa, weekday } from '../game/format';
import { Avatar } from './Avatar';
import { NeedsBars } from './NeedsBars';

export function Hud({ onHelp, onMenu }: { onHelp: () => void; onMenu: () => void }) {
  const { state } = useGame();
  const player = state.player;
  if (!player) return null;
  const where = districtById(player.location);
  const phase = dayPhase(state.clock.minute);

  return (
    <header className="hud card">
      <div className="hud-id">
        <Avatar config={player.avatar} size={52} />
        <div>
          <strong>{player.name}</strong>
          <p>
            {where.short}
            {state.world.weather === 'pluie' && ' · pluie'}
            {state.world.weather === 'chaleur' && ' · chaleur'}
            {state.world.powerCut && ' · délestage'}
          </p>
        </div>
      </div>
      <div className="hud-clock">
        <span>
          {weekday(state.clock.day)} · jour {state.clock.day}
        </span>
        <strong>
          {clockLabel(state.clock.minute)} · {phase}
        </strong>
      </div>
      <div className="hud-money">
        <span>Portefeuille</span>
        <strong data-testid="money">{fcfa(player.money)}</strong>
      </div>
      <NeedsBars needs={player.needs} />
      <div className="hud-actions">
        <button type="button" className="btn tiny ghost" onClick={onHelp}>
          Aide <kbd>H</kbd>
        </button>
        <button type="button" className="btn tiny ghost" onClick={onMenu}>
          Menu
        </button>
      </div>
    </header>
  );
}
