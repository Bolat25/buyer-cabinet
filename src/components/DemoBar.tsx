import { SCENARIOS } from '../domain/scenarios';
import type { ProcessingStatus } from '../domain/status';

interface Props {
  current: ProcessingStatus;
  onSelect: (next: ProcessingStatus) => void;
}

/** Переключатель для проверяющего. В настоящем кабинете его не будет. */
export function DemoBar({ current, onSelect }: Props) {
  return (
    <aside className="demo" aria-label="Демонстрация состояний">
      <div className="demo-inner wrap">
        <span className="demo-label">
          Демо<span className="demo-label-long">: состояние заявки</span>
        </span>

        <div className="demo-buttons" role="group" aria-label="Состояние заявки">
          {SCENARIOS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === current}
              onClick={() => onSelect(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {/* На телефоне шесть кнопок не помещаются, там показываем обычный список. */}
        <select
          className="demo-select"
          aria-label="Состояние заявки"
          value={current}
          onChange={(event) => onSelect(event.target.value as ProcessingStatus)}
        >
          {SCENARIOS.map(({ id, label }, index) => (
            <option key={id} value={id}>
              {index + 1} из {SCENARIOS.length}: {label}
            </option>
          ))}
        </select>
      </div>
    </aside>
  );
}
