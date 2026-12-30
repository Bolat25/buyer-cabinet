import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { getMissingOffer, getPaymentMessage, getStatusMessage, getTotalNote } from '../src/domain/messages';
import type { Order } from '../src/domain/order';
import { summarize } from '../src/domain/order';
import { applyScenario, defaultScenario, isScenarioId, SCENARIOS } from '../src/domain/scenarios';
import { sharedSpecs } from '../src/domain/specs';
import { canTransition, getPaymentPhase, getStageState, getTurn, STAGES, TRANSITIONS } from '../src/domain/status';
import { formatEta, formatMoney, positions } from '../src/lib/format';

const order = JSON.parse(readFileSync('public/materials/order.json', 'utf8')) as Order;

describe('состояния', () => {
  test('без параметра в адресе открывается состояние из учебных данных', () => {
    expect(defaultScenario(order)).toBe('matching');
    expect(applyScenario(order, 'matching').order).toEqual(order);
  });

  test.each(SCENARIOS)('$id: сумма либо не показана, либо равна 131 786 ₽', ({ id }) => {
    const view = applyScenario(order, id);
    const summary = summarize(view.order.items);
    expect(summary.totalKopecks).toBe(id === 'received' ? 0 : 13_178_600);
    expect(summary.totalCount).toBe(10);
  });

  test.each(SCENARIOS)('$id: у позиций без предложения нет ни цены, ни «0 ₽»', ({ id }) => {
    const view = applyScenario(order, id);
    const { openItems } = summarize(view.order.items);
    expect(openItems).toHaveLength(id === 'received' ? 10 : 1);
    for (const item of openItems) {
      expect(item.unitPriceKopecks).toBeNull();
      expect(getMissingOffer(item, id).price).not.toMatch(/\d/);
    }
  });

  test('сценарий не меняет исходную заявку', () => {
    const before = JSON.stringify(order);
    SCENARIOS.forEach(({ id }) => applyScenario(order, id));
    expect(JSON.stringify(order)).toBe(before);
  });

  test('неизвестное состояние в адресе отбрасывается', () => {
    expect(isScenarioId('approval')).toBe(true);
    expect(isScenarioId('toString')).toBe(false);
    expect(isScenarioId(null)).toBe(false);
  });

  test('тексты заполнены во всех состояниях', () => {
    for (const { id } of SCENARIOS) {
      const view = applyScenario(order, id);
      const summary = summarize(view.order.items);
      const phase = getPaymentPhase(id, view.order.paymentStatus, summary.matchedCount);
      const texts = [
        ...Object.values(getStatusMessage(view)),
        ...Object.values(getPaymentMessage(phase, id, summary)),
        getTotalNote(phase, id, summary),
      ];
      for (const text of texts) {
        expect(text).not.toBe('');
        expect(text).not.toMatch(/undefined|null|NaN|\.\./);
      }
    }
  });
});

describe('статусы', () => {
  test('решения покупателя возможны только на согласовании', () => {
    const byBuyer = TRANSITIONS.filter((t) => t.actor === 'buyer');
    expect(byBuyer.map((t) => `${t.from}>${t.to}`)).toEqual(['approval>matching', 'approval>approved']);
    expect(canTransition('approved', 'assembly', 'buyer')).toBe(false);
  });

  test('каждое состояние достижимо из начального', () => {
    const reached = new Set(['received']);
    for (let i = 0; i < TRANSITIONS.length; i++) {
      TRANSITIONS.forEach((t) => reached.has(t.from) && reached.add(t.to));
    }
    expect(reached).toEqual(new Set(SCENARIOS.map((s) => s.id)));
  });

  test('ход покупателя - только согласование и оплата', () => {
    expect(SCENARIOS.map((s) => getTurn(s.id))).toEqual([
      'seller', 'seller', 'buyer', 'buyer', 'seller', 'done',
    ]);
  });

  test('этапы: до оплаты сборка заблокирована, после отгрузки пройдено всё', () => {
    const states = (id: (typeof SCENARIOS)[number]['id']) => STAGES.map((_, i) => getStageState(id, i));
    expect(states('received')).toEqual(['done', 'next', 'upcoming', 'upcoming', 'upcoming']);
    expect(states('matching')).toEqual(['done', 'current', 'upcoming', 'upcoming', 'upcoming']);
    expect(states('approved')).toEqual(['done', 'done', 'done', 'blocked', 'upcoming']);
    expect(states('shipped')).toEqual(['done', 'done', 'done', 'done', 'done']);
  });

  test('фаза оплаты зависит от факта оплаты и готовности счёта', () => {
    expect(getPaymentPhase('received', 'unpaid', 0)).toBe('no-invoice');
    expect(getPaymentPhase('matching', 'unpaid', 9)).toBe('preliminary');
    expect(getPaymentPhase('approved', 'unpaid', 9)).toBe('due');
    expect(getPaymentPhase('assembly', 'paid', 9)).toBe('paid');
  });
});

describe('связь названий', () => {
  const expected: Record<number, string[]> = {
    1: ['DN110', 'SN4', '3 м'],
    2: ['DN110', 'SN4', '2 м'],
    3: ['DN110', '45°'],
    4: ['DN110', '87°'],
    5: ['DN110', '45°'],
    6: ['DN110'],
    7: ['DN110'],
    8: ['DN160', '3 м'],
    9: ['DN110'],
  };

  test.each(order.items.filter((item) => item.supplierName))('позиция $id', (item) => {
    const shared = sharedSpecs(item.clientName, item.supplierName!).map((s) => s.replace('\u00A0', ' '));
    expect(shared).toEqual(expected[item.id]);
  });

  test('разные диаметры не считаются совпадением', () => {
    expect(sharedSpecs('Тройник DN160/110 45°', 'Тройник DN110 45°')).toEqual(['45°']);
  });
});

describe('форматирование', () => {
  test('деньги', () => {
    expect(formatMoney(13_178_600)).toBe('131\u00A0786\u00A0₽');
    expect(formatMoney(19_050)).toBe('190,50\u00A0₽');
  });

  test('склонение и сроки', () => {
    expect([1, 2, 5, 11, 21].map((n) => positions(n).split('\u00A0')[1])).toEqual([
      'позиция', 'позиции', 'позиций', 'позиций', 'позиция',
    ]);
    expect(formatEta('2-3 рабочих дня после оплаты')).toBe('2–3 рабочих дня после оплаты');
  });
});
