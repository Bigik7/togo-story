import { SAVE_KEY } from './reducer';
import type { GameState } from './types';

function plausible(data: unknown): data is GameState {
  if (!data || typeof data !== 'object') return false;
  const state = data as GameState;
  if (state.version !== 1 || !state.player) return false;
  const needs = state.player.needs;
  return (
    typeof state.player.name === 'string' &&
    typeof state.player.money === 'number' &&
    typeof state.clock?.day === 'number' &&
    typeof needs?.energy === 'number' &&
    typeof needs.hunger === 'number' &&
    typeof needs.mood === 'number' &&
    typeof needs.health === 'number' &&
    typeof needs.reputation === 'number'
  );
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return plausible(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveGame(state: GameState): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearGame(): void {
  localStorage.removeItem(SAVE_KEY);
}
