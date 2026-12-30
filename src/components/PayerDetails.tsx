import { getPayerIntro } from '../domain/messages';
import type { Order } from '../domain/order';
import type { PaymentPhase } from '../domain/status';

interface Props {
  payer: Order['payer'];
  phase: PaymentPhase;
}

export function PayerDetails({ payer, phase }: Props) {
  return (
    <section className="payer wrap" aria-labelledby="payer-title">
      <div>
        <h2 id="payer-title">Покупатель и плательщик</h2>
        <p>{getPayerIntro(phase)}</p>
      </div>
      <dl>
        <div className="payer-wide">
          <dt>Компания</dt>
          <dd>{payer.name}</dd>
        </div>
        <div>
          <dt>ИНН</dt>
          <dd>{payer.inn}</dd>
        </div>
        <div>
          <dt>КПП</dt>
          <dd>{payer.kpp}</dd>
        </div>
        <div className="payer-long">
          <dt>Адрес</dt>
          <dd>{payer.address}</dd>
        </div>
        <div className="payer-long">
          <dt>Почта</dt>
          <dd>{payer.email}</dd>
        </div>
        {payer.isFictional && <p className="payer-note">{payer.note}</p>}
      </dl>
    </section>
  );
}
