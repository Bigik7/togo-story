import { useGame } from '../game/context';

export function EventModal() {
  const { state, dispatch } = useGame();
  const event = state.activeEvent;
  if (!event) return null;

  return (
    <div className="scrim" role="dialog" aria-modal="true" aria-labelledby="event-title" data-testid="event-modal">
      <div className="modal event-modal">
        <p className="eyebrow">Ça arrive</p>
        <h2 id="event-title">{event.title}</h2>
        <p>{event.text}</p>
        <div className="action-list">
          {event.choices.map((choice, index) => (
            <button
              key={choice.id}
              type="button"
              className="btn block-btn"
              data-testid={index === event.choices.length - 1 ? 'event-choice-last' : `event-choice-${choice.id}`}
              onClick={() => dispatch({ type: 'RESOLVE_EVENT', choiceId: choice.id })}
            >
              <span>
                <strong>{choice.label}</strong>
              </span>
              <kbd>{index + 1}</kbd>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
