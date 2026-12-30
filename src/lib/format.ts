const NBSP = '\u00A0';

/** 13178600 -> «131 786 ₽». Копейки показываем, только если они есть. */
export function formatMoney(kopecks: number): string {
  const hasKopecks = kopecks % 100 !== 0;
  const amount = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: hasKopecks ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(kopecks / 100);
  return `${amount}${NBSP}₽`;
}

export function formatQuantity(quantity: number, unit: string): string {
  return `${new Intl.NumberFormat('ru-RU').format(quantity)}${NBSP}${unit}`;
}

/** «2-3 рабочих дня» -> «2–3 рабочих дня»: между числами ставим тире, а не дефис. */
export function formatEta(eta: string): string {
  return eta.replace(/(\d)\s?-\s?(\d)/g, '$1–$2');
}

/** plural(9, ['позиция', 'позиции', 'позиций']) -> «позиций» */
export function plural(count: number, [one, few, many]: [string, string, string]): string {
  const tens = count % 100;
  const units = count % 10;
  if (tens >= 11 && tens <= 14) return many;
  if (units === 1) return one;
  if (units >= 2 && units <= 4) return few;
  return many;
}

/** «Оформить 1 позицию», «Оформить 9 позиций» */
export function positionsAccusative(count: number): string {
  return `${count}${NBSP}${plural(count, ['позицию', 'позиции', 'позиций'])}`;
}

export function positions(count: number): string {
  return `${count}${NBSP}${plural(count, ['позиция', 'позиции', 'позиций'])}`;
}
