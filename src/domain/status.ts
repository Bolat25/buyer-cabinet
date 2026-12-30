/**
 * Статусы глазами покупателя.
 *
 * Обработка заявки и оплата - две независимые оси. Обработка отвечает на вопрос
 * «что делают с моей заявкой», оплата - «что с деньгами». Связаны они в одном месте:
 * сборка начинается только после оплаты.
 */
import type { OrderItem, PaymentStatus } from './order';
import { summarize } from './order';

export type ProcessingStatus =
  | 'received' // заявка принята, подбор не начат
  | 'matching' // подбираем товары
  | 'approval' // подбор закончен, ждём решения покупателя
  | 'approved' // состав согласован, счёт окончательный
  | 'assembly' // оплачено, собираем
  | 'shipped'; // отгружено

/** Чей сейчас ход. Определяет цвет главного блока. */
export type Turn = 'seller' | 'buyer' | 'done';

export type Actor = 'seller' | 'buyer' | 'bank';

export interface Transition {
  from: ProcessingStatus;
  to: ProcessingStatus;
  actor: Actor;
  reason: string;
}

/** Все допустимые переходы. Кнопки покупателя сверяются с этим списком. */
export const TRANSITIONS: Transition[] = [
  { from: 'received', to: 'matching', actor: 'seller', reason: 'Менеджер начал подбор' },
  { from: 'matching', to: 'approval', actor: 'seller', reason: 'Подбор закончен' },
  { from: 'approval', to: 'matching', actor: 'buyer', reason: 'Покупатель попросил искать дальше' },
  { from: 'approval', to: 'approved', actor: 'buyer', reason: 'Покупатель согласовал состав' },
  { from: 'approved', to: 'assembly', actor: 'bank', reason: 'Поступила оплата' },
  { from: 'assembly', to: 'shipped', actor: 'seller', reason: 'Заказ отгружен' },
];

export function canTransition(from: ProcessingStatus, to: ProcessingStatus, actor: Actor): boolean {
  return TRANSITIONS.some((t) => t.from === from && t.to === to && t.actor === actor);
}

/**
 * В учебных данных нет отдельного поля со статусом обработки, поэтому начальный статус
 * выводим из позиций. Дальше подбора по одним позициям судить нельзя: согласование,
 * оплату и отгрузку должна сообщить учётная система.
 */
export function deriveProcessingStatus(items: OrderItem[]): ProcessingStatus {
  const { matchedCount } = summarize(items);
  if (items.some((item) => item.status === 'pending')) {
    return matchedCount === 0 ? 'received' : 'matching';
  }
  return 'approval';
}

export function getTurn(processing: ProcessingStatus): Turn {
  if (processing === 'shipped') return 'done';
  return processing === 'approval' || processing === 'approved' ? 'buyer' : 'seller';
}

export type StageState = 'done' | 'current' | 'next' | 'blocked' | 'upcoming';

export interface Stage {
  id: 'received' | 'matching' | 'approval' | 'assembly' | 'shipped';
  title: string;
}

/** Этапы, которые видит покупатель. Оплаты здесь нет намеренно: у неё свой блок. */
export const STAGES: Stage[] = [
  { id: 'received', title: 'Заявка принята' },
  { id: 'matching', title: 'Подбор товаров' },
  { id: 'approval', title: 'Согласование' },
  { id: 'assembly', title: 'Сборка' },
  { id: 'shipped', title: 'Отгрузка' },
];

/** Сколько этапов уже пройдено в каждом статусе. */
const DONE_STAGES: Record<ProcessingStatus, number> = {
  received: 1,
  matching: 1,
  approval: 2,
  approved: 3,
  assembly: 3,
  shipped: 5,
};

export function getStageState(processing: ProcessingStatus, stageIndex: number): StageState {
  const done = DONE_STAGES[processing];
  if (stageIndex < done) return 'done';
  if (stageIndex > done) return 'upcoming';
  // Заявку уже приняли, но подбор ещё не начался.
  if (processing === 'received') return 'next';
  // Состав согласован, но сборка стоит, пока не поступит оплата.
  return processing === 'approved' ? 'blocked' : 'current';
}

export type PaymentPhase = 'no-invoice' | 'preliminary' | 'due' | 'paid';

/** Что покупателю показать про деньги. Факт оплаты берём из данных, а не из этапа обработки. */
export function getPaymentPhase(
  processing: ProcessingStatus,
  payment: PaymentStatus,
  matchedCount: number,
): PaymentPhase {
  if (payment === 'paid') return 'paid';
  if (matchedCount === 0) return 'no-invoice';
  return processing === 'received' || processing === 'matching' || processing === 'approval'
    ? 'preliminary'
    : 'due';
}
