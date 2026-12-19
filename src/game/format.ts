import type { Gender } from './types';

export function fcfa(amount: number): string {
  const sign = amount < 0 ? '−' : '';
  const body = Math.abs(Math.round(amount))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  return `${sign}${body} FCFA`;
}

export function clockLabel(minute: number): string {
  const wrapped = ((minute % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${h}h${m.toString().padStart(2, '0')}`;
}

export function dayPhase(minute: number): 'Nuit' | 'Matin' | 'Après-midi' | 'Soir' {
  const h = Math.floor((((minute % 1440) + 1440) % 1440) / 60);
  if (h < 5 || h >= 21) return 'Nuit';
  if (h < 12) return 'Matin';
  if (h < 17) return 'Après-midi';
  return 'Soir';
}

export function hourOf(minute: number): number {
  return Math.floor((((minute % 1440) + 1440) % 1440) / 60);
}

const WEEKDAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'] as const;

export function weekday(day: number): string {
  const name = WEEKDAYS[(Math.max(1, day) - 1) % 7];
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function durationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (m === 0) return `${h} h`;
  return `${h} h ${m.toString().padStart(2, '0')}`;
}

export function acc(gender: Gender, femme: string, homme: string, neutre: string): string {
  if (gender === 'femme') return femme;
  if (gender === 'homme') return homme;
  return neutre;
}

export function relationBand(value: number, dating: boolean): { id: string; label: string } {
  if (dating && value >= 55) return { id: 'couple', label: 'En couple' };
  if (value >= 80) return { id: 'coeur', label: 'Cœur' };
  if (value >= 60) return { id: 'proche', label: 'Proche' };
  if (value >= 35) return { id: 'ami', label: 'Ami' };
  if (value >= 15) return { id: 'connaissance', label: 'Connaissance' };
  return { id: 'inconnu', label: 'Inconnu' };
}
