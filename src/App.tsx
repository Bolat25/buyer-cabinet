import { useEffect, useState } from 'react';
import { loadOrder } from './api/loadOrder';
import { OrderPage } from './components/OrderPage';
import type { Order } from './domain/order';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; order: Order };

export function App() {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ kind: 'loading' });
    loadOrder(controller.signal)
      .then((order) => setState({ kind: 'ready', order }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error(error);
        setState({ kind: 'error' });
      });
    return () => controller.abort();
  }, [attempt]);

  if (state.kind === 'loading') {
    return (
      <p className="page-message" role="status">
        Загружаем заявку…
      </p>
    );
  }

  if (state.kind === 'error') {
    return (
      <div className="page-message" role="alert">
        <p>Не получилось загрузить заявку. Проверьте интернет и попробуйте ещё раз.</p>
        <button className="button" type="button" onClick={() => setAttempt((n) => n + 1)}>
          Загрузить снова
        </button>
      </div>
    );
  }

  return <OrderPage baseOrder={state.order} />;
}
