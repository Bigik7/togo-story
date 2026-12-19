import { useState } from 'react';
import { DISTRICTS, districtById } from '../game/content';
import { useGame } from '../game/context';
import { hourOf } from '../game/format';
import type { DistrictId } from '../game/types';

function anchor(x: number): 'start' | 'middle' | 'end' {
  if (x < 90) return 'start';
  if (x > 310) return 'end';
  return 'middle';
}

function labelX(x: number): number {
  if (x < 90) return x - 20;
  if (x > 310) return x + 20;
  return x;
}

export function CityMap({
  selected,
  onSelect,
}: {
  selected: DistrictId;
  onSelect: (id: DistrictId) => void;
}) {
  const { state } = useGame();
  const player = state.player;
  const [hover, setHover] = useState<DistrictId | null>(null);
  if (!player) return null;
  const hour = hourOf(state.clock.minute);
  const tone = hour >= 21 || hour < 6 ? 'is-night' : hour >= 17 ? 'is-dusk' : 'is-day';
  const focus = districtById(hover ?? selected);
  const here = focus.id === player.location;

  return (
    <section className="map-card card">
      <div className="map-head">
        <div>
          <p className="eyebrow">Carte de Lomé</p>
          <h2>{focus.name}</h2>
        </div>
        <p className={`weather weather-${state.world.weather}`}>
          {state.world.weather === 'pluie' ? 'Pluie' : state.world.weather === 'chaleur' ? 'Soleil lourd' : 'Ciel clair'}
        </p>
      </div>
      <svg
        className={`city-map ${tone}`}
        data-testid="city-map"
        viewBox="0 0 400 640"
        role="group"
        aria-label="Carte des quartiers de Lomé"
      >
        <defs>
          <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7ec8e3" />
            <stop offset="1" stopColor="#0c6484" />
          </linearGradient>
          <linearGradient id="land" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#c7e2a4" />
            <stop offset="0.55" stopColor="#efe3bc" />
            <stop offset="1" stopColor="#e7c98a" />
          </linearGradient>
        </defs>
        <rect width="400" height="640" fill="url(#sea)" />
        <path
          d="M0 520C70 490 120 540 190 508C270 470 320 530 400 492L400 0H0Z"
          fill="url(#land)"
        />
        <path
          d="M0 520C70 490 120 540 190 508C270 470 320 530 400 492L400 548C330 530 280 570 200 548C120 528 70 560 0 548Z"
          fill="#f6e2b8"
        />
        <ellipse cx="392" cy="300" rx="28" ry="78" fill="#5eb7cc" opacity="0.85" />
        <text x="336" y="292" className="water-label" transform="rotate(-90 336 292)">
          lagune
        </text>
        <path
          d="M108 548C140 470 160 440 168 430C190 390 200 360 214 334C210 250 200 160 200 72"
          className="road"
        />
        <path d="M62 448C120 440 168 430 250 500C280 470 318 430 318 400C318 340 312 280 312 246" className="road" />
        <path d="M86 158C120 190 156 220 156 236C180 280 108 300 108 322C140 360 200 390 214 334" className="road road-thin" />
        <g className="palm" transform="translate(40 500)">
          <path d="M8 28C10 14 12 8 10 0" stroke="#6b3e1e" strokeWidth="2" fill="none" />
          <path d="M10 6C0 0 -2 10 6 10C14 12 18 4 10 4C12 -4 4 -2 8 6Z" fill="#1f7a4d" />
        </g>
        <g className="palm" transform="translate(300 500)">
          <path d="M8 28C10 14 12 8 10 0" stroke="#6b3e1e" strokeWidth="2" fill="none" />
          <path d="M10 6C0 0 -2 10 6 10C14 12 18 4 10 4C12 -4 4 -2 8 6Z" fill="#1f7a4d" />
        </g>
        <path d="M70 590c20-8 28 6 40 0" className="wave" />
        <path d="M160 610c24-8 30 6 46 0" className="wave" />
        <path d="M250 588c22-8 30 6 44 0" className="wave" />
        <text x="200" y="620" textAnchor="middle" className="sea-name">
          GOLFE DE GUINÉE
        </text>
        <text x="24" y="36" className="north-mark">
          N
        </text>
        {tone !== 'is-day' && <circle cx="344" cy="48" r="14" fill="#fff6d8" opacity={tone === 'is-night' ? 0.95 : 0.7} />}
        {tone === 'is-day' && <circle cx="344" cy="48" r="16" fill="#f0b429" />}

        {DISTRICTS.map((district) => {
          const you = player.location === district.id;
          const on = selected === district.id;
          return (
            <g
              key={district.id}
              className={`hot ${you ? 'is-you' : ''} ${on ? 'is-selected' : ''}`}
              data-testid={`district-${district.id}`}
              tabIndex={0}
              role="button"
              aria-label={district.name}
              aria-pressed={on}
              onClick={() => onSelect(district.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect(district.id);
                }
              }}
              onMouseEnter={() => setHover(district.id)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(district.id)}
              onBlur={() => setHover(null)}
            >
              <circle className="hit" cx={district.x} cy={district.y} r="28" />
              <circle className="ring" cx={district.x} cy={district.y} r="22" />
              <circle className="spot" cx={district.x} cy={district.y} r="15" fill={district.color} />
              {you && <circle className="pin" cx={district.x} cy={district.y} r="5" />}
              <text className="map-label" x={labelX(district.x)} y={district.y + 38} textAnchor={anchor(district.x)}>
                {district.short}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="map-foot">
        <strong>{here ? 'Tu es ici. ' : ''}</strong>
        {focus.blurb}
        {!here && ' Choisis à pied, zémidjan ou taxi dans le panneau.'}
      </p>
    </section>
  );
}
