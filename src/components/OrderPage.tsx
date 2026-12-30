import { useEffect, useRef } from 'react';
import { getStatusMessage } from '../domain/messages';
import type { Order } from '../domain/order';
import { summarize } from '../domain/order';
import { applyScenario } from '../domain/scenarios';
import type { ProcessingStatus } from '../domain/status';
import { canTransition, getPaymentPhase, getTurn } from '../domain/status';
import { useScenario } from '../lib/useScenario';
import { DemoBar } from './DemoBar';
import { ItemsTable } from './ItemsTable';
import { PayerDetails } from './PayerDetails';
import { PaymentPanel } from './PaymentPanel';
import { StageTrack } from './StageTrack';
import { StatusPanel } from './StatusPanel';

export function OrderPage({ baseOrder }: { baseOrder: Order }) {
  const [scenario, setScenario] = useScenario(baseOrder);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const view = applyScenario(baseOrder, scenario);
  const { order, processing } = view;
  const summary = summarize(order.items);
  const phase = getPaymentPhase(processing, order.paymentStatus, summary.matchedCount);
  const message = getStatusMessage(view);

  useEffect(() => {
    document.title = `Заявка № ${order.number}. ${message.title}`;
  }, [order.number, message.title]);

  /** Решение покупателя. Настоящий кабинет отправил бы его на сервер и дождался ответа. */
  function decide(next: ProcessingStatus) {
    if (!canTransition(processing, next, 'buyer')) return;
    setScenario(next);
    // Кнопки после нажатия исчезают, поэтому переводим фокус на новый статус.
    headingRef.current?.focus();
  }

  return (
    <>
      <DemoBar current={scenario} onSelect={setScenario} />

      <header className="site-header wrap">
        <p className="site-name">Кабинет покупателя</p>
        <p className="site-payer">{order.payer.name}</p>
      </header>

      <main>
        <section className="hero" data-turn={getTurn(processing)} aria-label="Статус заявки">
          <div className="hero-inner wrap">
            <StatusPanel
              orderNumber={order.number}
              message={message}
              processing={processing}
              matchedCount={summary.matchedCount}
              openCount={summary.openItems.length}
              headingRef={headingRef}
              onDecide={decide}
            />
            <PaymentPanel
              invoice={order.invoice}
              phase={phase}
              processing={processing}
              summary={summary}
            />
          </div>
        </section>

        <StageTrack processing={processing} summary={summary} />
        <ItemsTable items={order.items} processing={processing} phase={phase} summary={summary} />
        <PayerDetails payer={order.payer} phase={phase} />
      </main>

      <footer className="site-footer wrap">
        <p>
          Учебный прототип. Компании, реквизиты и счёт вымышлены, счёт не предназначен для оплаты.
        </p>
      </footer>
    </>
  );
}
