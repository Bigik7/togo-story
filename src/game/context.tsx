import { createContext, useContext, useEffect, useReducer, useState, type Dispatch, type ReactNode } from 'react';
import { emptyState, reducer } from './reducer';
import { loadGame, saveGame } from './save';
import type { Action, GameState } from './types';

export type Screen = 'title' | 'create' | 'play';

interface GameApi {
  state: GameState;
  dispatch: Dispatch<Action>;
  screen: Screen;
  setScreen: (screen: Screen) => void;
}

const GameContext = createContext<GameApi | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => loadGame() ?? emptyState());
  const [screen, setScreen] = useState<Screen>(() => (loadGame()?.player ? 'play' : 'title'));

  useEffect(() => {
    if (state.player) saveGame(state);
  }, [state]);

  return <GameContext.Provider value={{ state, dispatch, screen, setScreen }}>{children}</GameContext.Provider>;
}

export function useGame(): GameApi {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame doit être utilisé dans GameProvider');
  return ctx;
}
