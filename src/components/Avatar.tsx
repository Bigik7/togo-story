import { useId } from 'react';
import { HAIR_COLORS, SKINS } from '../game/content';
import type { AvatarConfig } from '../game/types';

const TOPS = {
  soleil: { base: '#f0a202', accent: '#fff4c8' },
  ocean: { base: '#0e7490', accent: '#e5f7ff' },
  geometrique: { base: '#a3206a', accent: '#f2c14e' },
  laterite: { base: '#d4532b', accent: '#f8d2b8' },
  palmier: { base: '#1f7a4d', accent: '#dff6e4' },
  indigo: { base: '#24315e', accent: '#f0b429' },
} as const;

export function Avatar({ config, size = 120 }: { config: AvatarConfig; size?: number }) {
  const uid = useId().replace(/:/g, '');
  const skin = SKINS[config.skin] ?? SKINS[2];
  const hair = HAIR_COLORS[config.hairColor] ?? HAIR_COLORS[0];
  const top = TOPS[config.top];
  const clip = `${uid}-shirt`;

  return (
    <svg
      className="avatar"
      viewBox="0 0 160 200"
      width={size}
      height={Math.round(size * 1.25)}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clip}>
          <path d="M28 122c0-16 18-24 52-24s52 8 52 24l10 78H18l10-78z" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clip})`}>
        <rect x="0" y="96" width="160" height="110" fill={top.base} />
        {config.top === 'soleil' && (
          <>
            <circle cx="48" cy="150" r="10" fill={top.accent} />
            <circle cx="86" cy="132" r="7" fill={top.accent} />
            <circle cx="118" cy="168" r="12" fill={top.accent} opacity="0.85" />
          </>
        )}
        {config.top === 'ocean' && (
          <path
            d="M20 150c12-10 18 8 30 0s18 8 30 0 18 8 30 0 18 8 30 0v50H20z"
            fill={top.accent}
            opacity="0.85"
          />
        )}
        {config.top === 'geometrique' && (
          <>
            <path d="M50 130l12 12-12 12-12-12z" fill={top.accent} />
            <path d="M96 156l14 14-14 14-14-14z" fill={top.accent} />
            <path d="M120 124l8 8-8 8-8-8z" fill="#fff6ea" />
          </>
        )}
        {config.top === 'palmier' && (
          <>
            <path d="M40 150l16-20 16 20z" fill={top.accent} />
            <path d="M88 170l14-18 14 18z" fill={top.accent} />
          </>
        )}
        {config.top === 'indigo' && (
          <>
            <rect x="20" y="140" width="120" height="6" fill={top.accent} />
            <rect x="20" y="164" width="120" height="4" fill={top.accent} opacity="0.8" />
          </>
        )}
        {config.top === 'laterite' && <circle cx="112" cy="150" r="16" fill={top.accent} opacity="0.35" />}
      </g>

      <rect x="68" y="108" width="24" height="16" rx="8" fill={skin} />
      {config.accessory === 'creoles' && (
        <>
          <circle cx="36" cy="92" r="7" fill="none" stroke="#e2b657" strokeWidth="3" />
          <circle cx="124" cy="92" r="7" fill="none" stroke="#e2b657" strokeWidth="3" />
        </>
      )}
      <ellipse cx="40" cy="86" rx="7" ry="10" fill={skin} />
      <ellipse cx="120" cy="86" rx="7" ry="10" fill={skin} />

      {config.hair === 'afro' && <circle cx="80" cy="74" r="54" fill={hair} />}
      {config.hair === 'boucles' && (
        <>
          <circle cx="46" cy="70" r="16" fill={hair} />
          <circle cx="114" cy="70" r="16" fill={hair} />
          <circle cx="62" cy="46" r="16" fill={hair} />
          <circle cx="98" cy="46" r="16" fill={hair} />
          <circle cx="80" cy="38" r="16" fill={hair} />
        </>
      )}
      {config.hair === 'tresses' && (
        <>
          <path d="M48 78c-6 24-2 48 4 70" stroke={hair} strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M58 84c-2 26 2 46 6 64" stroke={hair} strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M112 78c6 24 2 48-4 70" stroke={hair} strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M102 84c2 26-2 46-6 64" stroke={hair} strokeWidth="6" fill="none" strokeLinecap="round" />
        </>
      )}

      <circle cx="80" cy="84" r="38" fill={skin} />

      {config.hair === 'court' && <path d="M46 78c4-36 64-40 72-4 2 8-8 2-14-6-10-12-36-14-46-2-6 8-14 4-12 12z" fill={hair} />}
      {config.hair === 'afro' && <path d="M44 72c6-28 66-32 74 0 2 6-10-2-16-8-14-12-36-12-48 0-6 6-14 8-10 8z" fill={hair} />}
      {config.hair === 'tresses' && <path d="M48 74c6-30 58-32 66 2-8-10-20-16-34-16S54 66 48 74z" fill={hair} />}
      {config.hair === 'boucles' && <path d="M50 70c8-24 52-26 62 2-10-8-22-12-32-12s-24 4-30 10z" fill={hair} />}
      {config.hair === 'rase' && <path d="M52 70c8-16 48-16 56 2" stroke={hair} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.7" />}
      {config.hair === 'foulard' && (
        <>
          <path d="M42 88c2-46 74-48 78 2-8 10-18-8-40-8S52 98 42 88z" fill={top.base} />
          <path d="M46 80c18-8 46-8 66 4" stroke={top.accent} strokeWidth="4" fill="none" />
          <path d="M118 86c16 10 18 28 8 36" stroke={top.base} strokeWidth="8" fill="none" strokeLinecap="round" />
        </>
      )}

      {config.accessory === 'casquette' && (
        <>
          <path d="M46 76c6-34 62-36 74-4-6 6-16-6-36-8-18-2-32 2-38 12z" fill={hair} />
          <ellipse cx="108" cy="78" rx="24" ry="7" fill={hair} />
        </>
      )}

      <ellipse cx="66" cy="86" rx="3.4" ry="4.2" fill="#24180f" />
      <ellipse cx="96" cy="86" rx="3.4" ry="4.2" fill="#24180f" />
      <circle cx="67.2" cy="84.6" r="1.2" fill="#fff" />
      <circle cx="97.2" cy="84.6" r="1.2" fill="#fff" />
      <path d="M70 98c4 6 16 6 20 0" fill="none" stroke="#7a4038" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="54" cy="94" rx="6" ry="3" fill="#e0897a" opacity="0.35" />
      <ellipse cx="106" cy="94" rx="6" ry="3" fill="#e0897a" opacity="0.35" />

      {config.accessory === 'lunettes' && (
        <g fill="none" stroke="#24180f" strokeWidth="2.4">
          <circle cx="66" cy="86" r="10" />
          <circle cx="96" cy="86" r="10" />
          <path d="M76 86h10" />
        </g>
      )}
      {config.accessory === 'perles' && (
        <g fill="#f0b429">
          <circle cx="58" cy="62" r="3" />
          <circle cx="70" cy="56" r="3" />
          <circle cx="84" cy="54" r="3" />
          <circle cx="98" cy="58" r="3" />
        </g>
      )}
    </svg>
  );
}
