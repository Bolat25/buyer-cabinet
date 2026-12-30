import { getStageNote } from '../domain/messages';
import type { OrderSummary } from '../domain/order';
import type { ProcessingStatus, StageState } from '../domain/status';
import { getStageState, getTurn, STAGES } from '../domain/status';

const STATE_LABEL: Record<StageState, string> = {
  done: 'Пройден',
  current: 'Сейчас',
  next: 'Следующий',
  blocked: 'Ждёт оплаты',
  upcoming: 'Впереди',
};

interface Props {
  processing: ProcessingStatus;
  summary: OrderSummary;
}

export function StageTrack({ processing, summary }: Props) {
  return (
    <section className="stages wrap" aria-labelledby="stages-title">
      <h2 id="stages-title">Обработка заявки</h2>
      <ol className="track" data-turn={getTurn(processing)}>
        {STAGES.map((stage, index) => {
          const state = getStageState(processing, index);
          return (
            <li
              key={stage.id}
              data-state={state}
              aria-current={state === 'done' || state === 'upcoming' ? undefined : 'step'}
            >
              <span className="track-dot" aria-hidden="true">
                {state === 'done' && (
                  <svg viewBox="0 0 16 16" width="16" height="16">
                    <path d="m3.5 8.5 3 3 6-7" />
                  </svg>
                )}
              </span>
              <span className="track-state">{STATE_LABEL[state]}</span>
              <h3>{stage.title}</h3>
              <p>{getStageNote(stage.id, processing, summary)}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
