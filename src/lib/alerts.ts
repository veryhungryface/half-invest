import { getAlertState, getAth, setAlertState } from './db';
import type { AlertLevel } from './types';

const HALF = 0.5;
const SIXTY = 0.6;
// Hysteresis margins to prevent flapping near boundary.
const HALF_RELEASE = 0.52;
const SIXTY_RELEASE = 0.62;

export function classify(ratio: number, prev: AlertLevel): AlertLevel {
  if (ratio <= HALF) return 'half';
  if (prev === 'half' && ratio <= HALF_RELEASE) return 'half';
  if (ratio <= SIXTY) return 'sixty';
  if (prev === 'sixty' && ratio <= SIXTY_RELEASE) return 'sixty';
  if (prev === 'half' && ratio <= SIXTY_RELEASE) return 'sixty';
  return 'none';
}

export function recomputeForSymbol(symbol: string, lastPrice: number): {
  level: AlertLevel;
  ratio: number;
} {
  const ath = getAth(symbol);
  const prev = getAlertState(symbol);
  const prevLevel: AlertLevel = prev?.level ?? 'none';

  if (!ath || ath.ath <= 0) {
    setAlertState({
      symbol,
      level: 'none',
      ratio: 1,
      triggeredAt: null,
      acknowledged: false,
    });
    return { level: 'none', ratio: 1 };
  }

  const ratio = lastPrice / ath.ath;
  const level = classify(ratio, prevLevel);
  const triggeredAt =
    level === 'none'
      ? null
      : prevLevel === level && prev?.triggeredAt
        ? prev.triggeredAt
        : Date.now();
  // Reset acknowledged flag if alert level escalated (sixty -> half) or went none -> something.
  const escalated =
    (prevLevel === 'none' && level !== 'none') ||
    (prevLevel === 'sixty' && level === 'half');
  const acknowledged = escalated ? false : (prev?.acknowledged ?? false);

  setAlertState({ symbol, level, ratio, triggeredAt, acknowledged });
  return { level, ratio };
}
