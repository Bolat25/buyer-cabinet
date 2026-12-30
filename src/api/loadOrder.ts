import type { Order } from '../domain/order';

/** Превращает путь из данных («/materials/…») в адрес, верный и для подпапки на хостинге. */
export function assetUrl(path: string): string {
  return import.meta.env.BASE_URL + path.replace(/^\/+/, '');
}

/**
 * Единственное место, которое знает, откуда берётся заявка.
 * С настоящим сервером здесь будет запрос GET /api/orders/:number.
 */
export async function loadOrder(signal?: AbortSignal): Promise<Order> {
  const response = await fetch(assetUrl('/materials/order.json'), { signal });
  if (!response.ok) throw new Error(`Не удалось загрузить заявку: HTTP ${response.status}`);
  return (await response.json()) as Order;
}
