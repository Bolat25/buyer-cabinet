import type { RefObject } from 'react';
import type { StatusMessage } from '../domain/messages';
import type { ProcessingStatus } from '../domain/status';
import { positionsAccusative } from '../lib/format';

interface Props {
  orderNumber: string;
  message: StatusMessage;
  processing: ProcessingStatus;
  matchedCount: number;
  openCount: number;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onDecide: (next: ProcessingStatus) => void;
}

export function StatusPanel({
  orderNumber,
  message,
  processing,
  matchedCount,
  openCount,
  headingRef,
  onDecide,
}: Props) {
  return (
    <div className="status">
      <div className="status-top">
        <p className="status-number">Заявка № {orderNumber}</p>
        <p className="status-turn">{message.turn}</p>
      </div>

      <div role="status">
        <h1 ref={headingRef} tabIndex={-1}>
          {message.title}
        </h1>
        <p className="status-text">{message.text}</p>
      </div>

      {processing === 'approval' && (
        <div className="status-actions">
          <button
            className="button button-light"
            type="button"
            onClick={() => onDecide('approved')}
          >
            {openCount > 0 ? `Оформить ${positionsAccusative(matchedCount)}` : 'Согласовать состав'}
          </button>
          {openCount > 0 && (
            <button
              className="button button-outline"
              type="button"
              onClick={() => onDecide('matching')}
            >
              Искать дальше
            </button>
          )}
        </div>
      )}

      <dl className="status-steps">
        <div>
          <dt>Что нужно от вас</dt>
          <dd>{message.buyer}</dd>
        </div>
        <div>
          <dt>Что будет дальше</dt>
          <dd>{message.next}</dd>
        </div>
      </dl>
    </div>
  );
}
