/** Сплошная сверка учебных данных: каждая строка, а не выборка. */
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import type { Order } from '../src/domain/order';
import { summarize } from '../src/domain/order';

const order = JSON.parse(readFileSync('public/materials/order.json', 'utf8')) as Order;

/** Разбор CSV с кавычками. Переводов строк внутри полей в файле нет. */
function parseCsv(text: string): Record<string, string>[] {
  const [header, ...rows] = text
    .replace(/^\uFEFF/, '')
    .trim()
    .split(/\r?\n/)
    .map((line) =>
      [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(
        (m) => m[1]?.replaceAll('""', '"') ?? m[2],
      ),
    );
  return rows.map((row) => Object.fromEntries(header.map((key, i) => [key, row[i]])));
}

test('в заявке 10 позиций: 9 подобраны, одна ждёт подбора', () => {
  const summary = summarize(order.items);
  expect(summary.totalCount).toBe(10);
  expect(summary.matchedCount).toBe(9);
  expect(summary.openItems.map((item) => item.id)).toEqual([10]);
  expect(summary.totalCount).toBe(order.totalCount);
  expect(summary.matchedCount).toBe(order.processedCount);
});

test('сумма позиций равна итогу заявки: 131 786 ₽', () => {
  expect(summarize(order.items).totalKopecks).toBe(13_178_600);
  expect(order.totalKopecks).toBe(13_178_600);
});

test.each(order.items)('позиция $id: цена × количество = сумма', (item) => {
  if (item.status === 'pending') {
    expect([item.unitPriceKopecks, item.lineTotalKopecks]).toEqual([null, null]);
  } else {
    expect(item.unitPriceKopecks! * item.quantity).toBe(item.lineTotalKopecks);
  }
});

test('order.json и positions.csv совпадают по всем полям всех строк', () => {
  const rows = parseCsv(readFileSync('tests/fixtures/positions.csv', 'utf8'));
  const fromJson = order.items.map((item) =>
    Object.fromEntries(Object.entries(item).map(([key, value]) => [key, String(value ?? '')])),
  );
  expect(rows).toEqual(fromJson);
});

test('счёт из данных лежит на месте и это PDF', () => {
  const file = readFileSync(`public${order.invoice.url}`);
  expect(file.subarray(0, 5).toString()).toBe('%PDF-');
});
