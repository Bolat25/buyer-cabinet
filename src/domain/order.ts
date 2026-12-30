/** Данные заявки в том виде, в каком их отдаёт учётная система (order.json). */

/**
 * matched     - товар подобран, есть цена и срок;
 * pending     - подбор ещё идёт;
 * unavailable - искали, но у поставщиков товара нет, нужно решение покупателя;
 * excluded    - покупатель согласился оформить заказ без этой позиции.
 * В учебном файле встречаются только matched и pending.
 */
export type ItemStatus = 'matched' | 'pending' | 'unavailable' | 'excluded';

export type PaymentStatus = 'unpaid' | 'paid';

export interface OrderItem {
  id: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  /** Деньги храним в копейках целыми числами, чтобы не ловить ошибки округления. */
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  status: ItemStatus;
}

export interface Order {
  number: string;
  paymentStatus: PaymentStatus;
  processedCount: number;
  totalCount: number;
  currency: string;
  totalKopecks: number;
  payer: {
    name: string;
    inn: string;
    kpp: string;
    address: string;
    email: string;
    isFictional: boolean;
    note: string;
  };
  invoice: {
    number: string;
    filename: string;
    url: string;
    isTraining: boolean;
    note: string;
  };
  items: OrderItem[];
}

export type PricedItem = OrderItem & {
  supplierName: string;
  unitPriceKopecks: number;
  lineTotalKopecks: number;
};

export interface OrderSummary {
  totalCount: number;
  matchedCount: number;
  /** Сумма только по позициям с ценой. */
  totalKopecks: number;
  /** Позиции без предложения: ещё ищем, не нашли или исключили. */
  openItems: OrderItem[];
}

/** Подобранной считаем только позицию, у которой действительно есть товар и цена. */
export function isPriced(item: OrderItem): item is PricedItem {
  return (
    item.status === 'matched' &&
    item.supplierName !== null &&
    item.unitPriceKopecks !== null &&
    item.lineTotalKopecks !== null
  );
}

/** Счётчики и сумму считаем по строкам, а не берём готовыми: так экран не разойдётся с таблицей. */
export function summarize(items: OrderItem[]): OrderSummary {
  const priced = items.filter(isPriced);
  return {
    totalCount: items.length,
    matchedCount: priced.length,
    totalKopecks: priced.reduce((sum, item) => sum + item.lineTotalKopecks, 0),
    openItems: items.filter((item) => !isPriced(item)),
  };
}

/** Группирует подобранные позиции по сроку отгрузки: «7 позиций - 2–3 дня, 2 позиции - 5–7 дней». */
export function groupByEta(items: OrderItem[]): { eta: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (isPriced(item) && item.shippingEta) {
      counts.set(item.shippingEta, (counts.get(item.shippingEta) ?? 0) + 1);
    }
  }
  return [...counts].map(([eta, count]) => ({ eta, count }));
}
