/**
 * Демонстрационные состояния.
 *
 * Базой всегда служит order.json. Сценарий меняет статусы и может скрыть предложение
 * поставщика, но никогда не добавляет цен или товаров, которых нет в данных.
 * Поэтому 131 786 ₽ и 9 позиций в PDF-счёте верны в каждом состоянии, где есть сумма.
 */
import type { ItemStatus, Order, OrderItem, PaymentStatus } from './order';
import type { ProcessingStatus } from './status';
import { deriveProcessingStatus } from './status';

export interface Scenario {
  /** Совпадает со статусом обработки и служит значением ?state= в адресе. */
  id: ProcessingStatus;
  label: string;
}

export const SCENARIOS: Scenario[] = [
  { id: 'received', label: 'Заявка принята' },
  { id: 'matching', label: 'Идёт подбор' },
  { id: 'approval', label: 'Нужно решение' },
  { id: 'approved', label: 'Ждёт оплаты' },
  { id: 'assembly', label: 'Сборка' },
  { id: 'shipped', label: 'Отгружено' },
];

export interface OrderView {
  order: Order;
  processing: ProcessingStatus;
}

export function isScenarioId(value: string | null): value is ProcessingStatus {
  return SCENARIOS.some((scenario) => scenario.id === value);
}

function withoutOffer(item: OrderItem, status: ItemStatus): OrderItem {
  return {
    ...item,
    supplierName: null,
    supplierSku: null,
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
    status,
  };
}

/** Во что превращается ещё не подобранная позиция в каждом сценарии. */
const PENDING_BECOMES: Record<ProcessingStatus, ItemStatus> = {
  received: 'pending',
  matching: 'pending',
  approval: 'unavailable',
  approved: 'excluded',
  assembly: 'excluded',
  shipped: 'excluded',
};

export function applyScenario(base: Order, scenario: ProcessingStatus): OrderView {
  const items = base.items.map((item) => {
    if (scenario === 'received') return withoutOffer(item, 'pending');
    return item.status === 'pending' ? withoutOffer(item, PENDING_BECOMES[scenario]) : item;
  });
  const paymentStatus: PaymentStatus =
    scenario === 'assembly' || scenario === 'shipped' ? 'paid' : base.paymentStatus;

  return { order: { ...base, items, paymentStatus }, processing: scenario };
}

/** Состояние по умолчанию - то, что следует из самих учебных данных. */
export function defaultScenario(base: Order): ProcessingStatus {
  return deriveProcessingStatus(base.items);
}
