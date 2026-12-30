import { assetUrl } from '../api/loadOrder';
import { getPaymentMessage } from '../domain/messages';
import type { Order, OrderSummary } from '../domain/order';
import type { PaymentPhase, ProcessingStatus } from '../domain/status';
import { formatMoney } from '../lib/format';

interface Props {
  invoice: Order['invoice'];
  phase: PaymentPhase;
  processing: ProcessingStatus;
  summary: OrderSummary;
}

export function PaymentPanel({ invoice, phase, processing, summary }: Props) {
  const message = getPaymentMessage(phase, processing, summary);
  const hasInvoice = phase !== 'no-invoice';

  return (
    <section className="payment" data-phase={phase} aria-labelledby="payment-title">
      <div className="payment-top">
        <h2 id="payment-title">Счёт и оплата</h2>
        <p className="payment-badge">{message.badge}</p>
      </div>

      {hasInvoice ? (
        <p className="payment-sum">
          <strong>{formatMoney(summary.totalKopecks)}</strong>
          <span>{message.caption}</span>
        </p>
      ) : (
        <p className="payment-empty">{message.caption}</p>
      )}

      <p className="payment-note">{message.note}</p>

      {hasInvoice && (
        <>
          <a
            className="button"
            href={assetUrl(invoice.url)}
            download={`Счёт ${invoice.number}.pdf`}
          >
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
              <path d="M10 3v9m0 0 4-4m-4 4L6 8M4 16.5h12" />
            </svg>
            Скачать счёт в PDF
          </a>
          <p className="payment-file">
            № {invoice.number}. {invoice.note}
            {/* Файл один на все состояния демо, поэтому честно говорим о расхождении. */}
            {phase !== 'preliminary' &&
              ' PDF в демо один на все состояния: в нём счёт ещё не оплачен, а позиция без цены ожидает подбора.'}
          </p>
        </>
      )}
    </section>
  );
}
