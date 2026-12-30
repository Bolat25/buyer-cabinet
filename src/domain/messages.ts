/** Все тексты, которые зависят от статуса. Числа и названия берутся из позиций заявки. */
import { formatEta, formatMoney, formatQuantity, positions } from '../lib/format';
import type { OrderItem, OrderSummary } from './order';
import { groupByEta, summarize } from './order';
import type { OrderView } from './scenarios';
import type { PaymentPhase, ProcessingStatus, Stage } from './status';

export interface StatusMessage {
  /** Чей ход - одной фразой. */
  turn: string;
  title: string;
  text: string;
  /** Что требуется от покупателя. */
  buyer: string;
  /** Что произойдёт дальше. */
  next: string;
}

function describe(items: OrderItem[]): string {
  return items
    .map((item) => `«${item.clientName}» (${formatQuantity(item.quantity, item.unit)})`)
    .join('; ');
}

function describeEta(items: OrderItem[]): string {
  return groupByEta(items)
    .map(({ eta, count }) => `${positions(count)}: ${formatEta(eta)}`)
    .join('; ');
}

export function getStatusMessage({ order, processing }: OrderView): StatusMessage {
  const summary = summarize(order.items);
  const { matchedCount, totalCount, totalKopecks, openItems } = summary;
  const total = formatMoney(totalKopecks);

  switch (processing) {
    case 'received':
      return {
        turn: 'Сейчас работаем мы',
        title: 'Заявку приняли, скоро начнём подбор',
        text: `В заявке ${positions(totalCount)}. Менеджер проверит список и найдёт товары у поставщиков.`,
        buyer: 'Ничего делать не нужно. Можно проверить, верны ли список товаров и реквизиты.',
        next: 'По каждой позиции появятся товар, цена и срок отгрузки.',
      };
    case 'matching':
      return {
        turn: 'Сейчас работаем мы',
        title: `Подбираем товары: готово ${matchedCount} из ${totalCount}`,
        text: `Ещё ищем: ${describe(openItems)}. По остальным позициям уже есть товар, цена и срок отгрузки.`,
        buyer: 'Ничего делать не нужно. Подобранные товары уже можно посмотреть, а счёт скачать заранее.',
        next: 'Закончим подбор и попросим вас согласовать состав заказа.',
      };
    case 'approval':
      return {
        turn: 'Нужно ваше решение',
        title:
          openItems.length === 1
            ? 'Одну позицию не нашли. Оформить заказ без неё?'
            : openItems.length > 1
              ? 'Часть позиций не нашли. Оформить заказ без них?'
              : 'Все товары подобраны. Согласуйте состав заказа',
        text:
          openItems.length > 0
            ? `Нет у поставщиков: ${describe(openItems)}. Остальное подобрано: ${positions(matchedCount)} на ${total}.`
            : `В заказе ${positions(matchedCount)} на ${total}.`,
        buyer: 'Проверьте подобранные товары и выберите, как поступить.',
        next: 'После согласования сумма станет окончательной и счёт можно будет оплатить.',
      };
    case 'approved':
      return {
        turn: 'Ждём вашу оплату',
        title: 'Состав согласован, счёт можно оплатить',
        text: `В заказе ${positions(matchedCount)} на ${total}. Сумма окончательная и больше не изменится.`,
        buyer: 'Скачайте счёт и оплатите его через банк вашей компании.',
        next: 'Когда деньги поступят, статус оплаты обновится и мы начнём собирать заказ.',
      };
    case 'assembly':
      return {
        turn: 'Сейчас работаем мы',
        title: 'Оплату получили, собираем заказ',
        text: `Сроки отгрузки. ${describeEta(order.items)}.`,
        buyer: 'Ничего делать не нужно.',
        next: 'Отгрузим товары и отметим это на этой странице.',
      };
    case 'shipped':
      return {
        turn: 'Заказ выполнен',
        title: 'Заказ отгружен',
        text: `Отгрузили ${positions(matchedCount)} на ${total}.`,
        buyer: 'При получении сверьте товары и количество со списком ниже.',
        next: 'Заявка закрыта. Список товаров и счёт останутся на этой странице.',
      };
  }
}

export interface PaymentMessage {
  badge: string;
  caption: string;
  note: string;
}

export function getPaymentMessage(
  phase: PaymentPhase,
  processing: ProcessingStatus,
  { matchedCount, totalCount, openItems }: OrderSummary,
): PaymentMessage {
  switch (phase) {
    case 'no-invoice':
      return {
        badge: 'Счёта пока нет',
        caption: 'Сумма появится, когда подберём первые товары',
        note: 'Тогда же здесь можно будет скачать счёт.',
      };
    case 'preliminary':
      return {
        badge: 'Не оплачен, платить пока рано',
        caption:
          openItems.length > 0
            ? `за ${positions(matchedCount)} из ${totalCount}`
            : `за все ${positions(matchedCount)}`,
        note:
          processing === 'approval'
            ? 'Сумма предварительная. Она станет окончательной, когда вы согласуете состав.'
            : 'Сумма предварительная. Если найдём недостающий товар, его цена добавится и счёт обновится.',
      };
    case 'due':
      return {
        badge: 'Ждёт оплаты',
        caption: `за ${positions(matchedCount)}, сумма окончательная`,
        note: 'Сборка начнётся после поступления денег.',
      };
    case 'paid':
      return {
        badge: 'Оплачен',
        caption: `за ${positions(matchedCount)}`,
        note: 'Деньги поступили, доплачивать ничего не нужно.',
      };
  }
}

/** Пояснение под этапом. Меняется вместе со статусом, чтобы не обещать лишнего. */
export function getStageNote(
  stageId: Stage['id'],
  processing: ProcessingStatus,
  { matchedCount, totalCount }: OrderSummary,
): string {
  switch (stageId) {
    case 'received':
      return `В заявке ${positions(totalCount)}`;
    case 'matching':
      return processing === 'received'
        ? 'Найдём товары, цены и сроки'
        : `Подобрано ${matchedCount} из ${totalCount}`;
    case 'approval':
      if (processing === 'approval') return 'Ждём вашего решения';
      return processing === 'received' || processing === 'matching'
        ? 'Вы проверите состав и сумму'
        : `Согласовано: ${positions(matchedCount)}`;
    case 'assembly':
      if (processing === 'assembly') return 'Собираем оплаченный заказ';
      if (processing === 'shipped') return 'Заказ собран';
      return processing === 'approved' ? 'Начнём, когда поступят деньги' : 'Начнётся после оплаты';
    case 'shipped':
      if (processing === 'shipped') return `Отгружено: ${positions(matchedCount)}`;
      return processing === 'received'
        ? 'Сроки появятся после подбора'
        : 'Сроки указаны у подобранных товаров';
  }
}

/** Что написать вместо товара, если предложения нет. */
export function getMissingOffer(
  item: OrderItem,
  processing: ProcessingStatus,
): { title: string; note?: string; price: string } {
  if (item.status === 'unavailable') {
    return {
      title: 'Не нашли у поставщиков',
      note: 'Решите, оформлять заказ без этой позиции или искать дальше.',
      price: 'Цены нет, в сумму не входит',
    };
  }
  if (item.status === 'excluded') {
    return {
      title: 'Не вошла в заказ',
      note: 'Вы согласовали заказ без этой позиции.',
      price: 'В счёт не включена',
    };
  }
  return processing === 'received'
    ? {
        title: 'Подбор ещё не начали',
        price: 'Цена появится после подбора',
      }
    : {
        title: 'Ещё подбираем',
        note: 'Ищем подходящий товар у поставщиков.',
        price: 'Цена появится после подбора',
      };
}

export function getPayerIntro(phase: PaymentPhase): string {
  if (phase === 'paid') return 'На эту компанию оформлены заявка и счёт.';
  const invoice = phase === 'no-invoice' ? 'На эту компанию оформим счёт.' : 'На эту компанию оформлен счёт.';
  return `${invoice} Если в реквизитах ошибка, сообщите менеджеру до оплаты.`;
}

export function getItemsIntro(processing: ProcessingStatus): string {
  return processing === 'received'
    ? 'Это список из вашей заявки. Когда подберём товары, у каждой позиции появятся предложение поставщика, цена и срок.'
    : 'Поставщик может называть товар иначе, чем вы. Поэтому в каждой строке есть ваша формулировка, подобранный товар и параметры, которые совпали. DN и Ду означают одно и то же: номинальный диаметр.';
}

export function getShippingText(item: OrderItem, processing: ProcessingStatus): string {
  if (processing === 'shipped') return 'Отгружено';
  return item.shippingEta ? formatEta(item.shippingEta) : 'Срок уточняем';
}

export function getTotalNote(
  phase: PaymentPhase,
  processing: ProcessingStatus,
  { openItems }: OrderSummary,
): string {
  const ids = openItems.map((item) => item.id).join(', ');
  const label = openItems.length === 1 ? `Позиция ${ids}` : `Позиции ${ids}`;

  if (phase === 'no-invoice') return 'Цен пока нет: сумма появится, когда подберём первые товары.';
  if (openItems.length === 0) return 'В сумму вошли все позиции заявки.';
  if (processing === 'approval') {
    return `${label} без цены и в сумму не входит. Сумма станет окончательной после вашего решения.`;
  }
  return phase === 'preliminary'
    ? `${label} пока без цены и в сумму не входит. Если найдём товар, сумма вырастет.`
    : `${label} в заказ не входит. Сумма окончательная.`;
}
