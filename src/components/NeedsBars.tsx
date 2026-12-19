import type { Needs } from '../game/types';

const ITEMS: { key: keyof Needs; label: string; hint: string }[] = [
  { key: 'energy', label: 'Énergie', hint: 'Pour travailler et marcher' },
  { key: 'hunger', label: 'Faim', hint: 'Pleine, tu es repu' },
  { key: 'mood', label: 'Humeur', hint: 'La ville, les gens, le repos' },
  { key: 'health', label: 'Santé', hint: 'Ne la laisse pas tomber' },
  { key: 'reputation', label: 'Réputation', hint: 'Ce que le quartier retient' },
];

export function NeedsBars({ needs, detailed = false }: { needs: Needs; detailed?: boolean }) {
  return (
    <div className={`needs ${detailed ? 'is-detailed' : 'is-compact'}`}>
      {ITEMS.map((item) => {
        const value = needs[item.key];
        return (
          <div key={item.key} className={`need ${value < 25 ? 'is-low' : ''}`}>
            <div className="need-top">
              <span>{item.label}</span>
              {detailed && <strong>{value}</strong>}
            </div>
            <div
              className="track"
              role="meter"
              aria-label={`${item.label}, ${value} sur 100. ${item.hint}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={value}
            >
              <span className={`fill fill-${item.key}`} style={{ width: `${value}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
