/**
 * Клиент и поставщик называют один товар по-разному: «Ду110, 3 м» и «DN110×3,2, 3000 мм».
 * Достаём из обоих названий параметры, приводим к одному виду и показываем совпавшие:
 * так видно, почему предложен именно этот товар.
 *
 * Это подсказка по тексту названий, а не проверка совместимости.
 */
export function extractSpecs(name: string): string[] {
  const specs: string[] = [];

  // DN и Ду - два обозначения номинального диаметра. «DN160/110» - переходной фитинг.
  const diameter = name.match(/(?:DN|Ду)\s?(\d+(?:\/\d+)?)/i);
  if (diameter) specs.push(`DN${diameter[1]}`);

  const angle = name.match(/(\d+)\s?°/);
  if (angle) specs.push(`${angle[1]}°`);

  const stiffness = name.match(/SN\s?(\d+)/i);
  if (stiffness) specs.push(`SN${stiffness[1]}`);

  const length = name.match(/(\d+(?:,\d+)?)\s?(мм|м)(?![а-яё])/i);
  if (length) {
    const value = Number(length[1].replace(',', '.'));
    const metres = length[2].toLowerCase() === 'мм' ? value / 1000 : value;
    specs.push(`${String(metres).replace('.', ',')}\u00A0м`);
  }

  return specs;
}

export function sharedSpecs(clientName: string, supplierName: string): string[] {
  const supplierSpecs = new Set(extractSpecs(supplierName));
  return extractSpecs(clientName).filter((spec) => supplierSpecs.has(spec));
}
