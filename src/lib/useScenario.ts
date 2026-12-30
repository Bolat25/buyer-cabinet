import { useCallback, useEffect, useState } from 'react';
import type { Order } from '../domain/order';
import { defaultScenario, isScenarioId } from '../domain/scenarios';
import type { ProcessingStatus } from '../domain/status';

const PARAM = 'state';

function readScenario(fallback: ProcessingStatus): ProcessingStatus {
  const value = new URLSearchParams(window.location.search).get(PARAM);
  return isScenarioId(value) ? value : fallback;
}

/** Состояние живёт в адресе: на любое можно дать ссылку, а «Назад» в браузере работает. */
export function useScenario(order: Order) {
  const fallback = defaultScenario(order);
  const [scenario, setScenario] = useState(() => readScenario(fallback));

  useEffect(() => {
    const onPopState = () => setScenario(readScenario(fallback));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [fallback]);

  const select = useCallback(
    (next: ProcessingStatus) => {
      if (next === scenario) return;
      const url = new URL(window.location.href);
      url.searchParams.set(PARAM, next);
      window.history.pushState(null, '', url);
      setScenario(next);
    },
    [scenario],
  );

  return [scenario, select] as const;
}
