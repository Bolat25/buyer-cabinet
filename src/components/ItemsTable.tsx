import { getItemsIntro, getMissingOffer, getShippingText, getTotalNote } from '../domain/messages';
import type { OrderItem, OrderSummary, PricedItem } from '../domain/order';
import { isPriced } from '../domain/order';
import { sharedSpecs } from '../domain/specs';
import type { PaymentPhase, ProcessingStatus } from '../domain/status';
import { formatMoney, formatQuantity, positions } from '../lib/format';

interface Props {
  items: OrderItem[];
  processing: ProcessingStatus;
  phase: PaymentPhase;
  summary: OrderSummary;
}

/*
 * На узком экране строки таблицы превращаются в карточки через CSS (display: grid).
 * Из-за этого браузер может перестать считать её таблицей, поэтому роли заданы явно.
 */
export function ItemsTable({ items, processing, phase, summary }: Props) {
  return (
    <section className="items wrap" aria-labelledby="items-title">
      <div className="items-head">
        <h2 id="items-title">Товары в заявке</h2>
        <p>{getItemsIntro(processing)}</p>
      </div>

      <table role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">№</th>
            <th role="columnheader" scope="col">Вы просили</th>
            <th role="columnheader" scope="col">Мы подобрали</th>
            <th role="columnheader" scope="col" className="num">Количество</th>
            <th role="columnheader" scope="col" className="num">Цена</th>
            <th role="columnheader" scope="col" className="num">Сумма</th>
            <th role="columnheader" scope="col">Отгрузка</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {items.map((item) =>
            isPriced(item) ? (
              <MatchedRow key={item.id} item={item} processing={processing} />
            ) : (
              <MissingRow key={item.id} item={item} processing={processing} />
            ),
          )}
        </tbody>
      </table>

      <div className="total" data-phase={phase}>
        <p className="total-note">{getTotalNote(phase, processing, summary)}</p>
        {phase !== 'no-invoice' && (
          <p className="total-sum">
            <span>Итого за {positions(summary.matchedCount)}</span>
            <strong>{formatMoney(summary.totalKopecks)}</strong>
          </p>
        )}
      </div>
    </section>
  );
}

function MatchedRow({ item, processing }: { item: PricedItem; processing: ProcessingStatus }) {
  const specs = sharedSpecs(item.clientName, item.supplierName);
  return (
    <tr role="row">
      <td role="cell" className="cell-id">{item.id}</td>
      <td role="cell" className="cell-client" data-label="Вы просили">{item.clientName}</td>
      <td role="cell" className="cell-offer" data-label="Мы подобрали">
        <span className="offer-name">{item.supplierName}</span>
        <span className="offer-meta">
          {specs.length > 0 && <>Совпадает: {specs.join(', ')}. </>}
          {item.supplierSku && <span className="sku">Артикул {item.supplierSku}</span>}
        </span>
      </td>
      <td role="cell" className="cell-qty num" data-label="Количество">
        {formatQuantity(item.quantity, item.unit)}
      </td>
      <td role="cell" className="cell-price num" data-label="Цена">
        {formatMoney(item.unitPriceKopecks)}
      </td>
      <td role="cell" className="cell-sum num" data-label="Сумма">
        {formatMoney(item.lineTotalKopecks)}
      </td>
      <td role="cell" className="cell-eta" data-label="Отгрузка">
        {getShippingText(item, processing)}
      </td>
    </tr>
  );
}

function MissingRow({ item, processing }: { item: OrderItem; processing: ProcessingStatus }) {
  const missing = getMissingOffer(item, processing);
  // Пока подбор не начат, без предложения все строки: выделять каждую незачем.
  const className = processing === 'received' ? 'row-waiting' : 'row-missing';
  return (
    <tr role="row" className={className} data-status={item.status}>
      <td role="cell" className="cell-id">{item.id}</td>
      <td role="cell" className="cell-client" data-label="Вы просили">{item.clientName}</td>
      <td role="cell" className="cell-offer" data-label="Мы подобрали">
        <span className="offer-missing">{missing.title}</span>
        {missing.note && <span className="offer-meta">{missing.note}</span>}
      </td>
      <td role="cell" className="cell-qty num" data-label="Количество">
        {formatQuantity(item.quantity, item.unit)}
      </td>
      <td role="cell" className="cell-noprice" colSpan={3}>{missing.price}</td>
    </tr>
  );
}
