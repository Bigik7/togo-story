import { TUTORIAL } from '../game/content';
import { useGame } from '../game/context';

export function TutorialCard() {
  const { state, dispatch } = useGame();
  if (state.tutorialStep === null) return null;
  const step = TUTORIAL[state.tutorialStep];
  if (!step) return null;

  return (
    <aside className="tutorial card" data-testid="tutorial">
      <p className="eyebrow">
        Repère {state.tutorialStep + 1} / {TUTORIAL.length}
      </p>
      <h2>{step.title}</h2>
      <p>{step.text}</p>
      <div className="row-actions">
        <button type="button" className="btn ghost" data-testid="skip-tutorial" onClick={() => dispatch({ type: 'SKIP_TUTORIAL' })}>
          Passer
        </button>
        <button type="button" className="btn primary" data-testid="tutorial-next" onClick={() => dispatch({ type: 'ADVANCE_TUTORIAL' })}>
          {state.tutorialStep === TUTORIAL.length - 1 ? 'C’est parti' : 'Suivant'}
        </button>
      </div>
    </aside>
  );
}
