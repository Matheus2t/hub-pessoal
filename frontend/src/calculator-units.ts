export type RateUnit = 'monthly' | 'annual';
export type PeriodUnit = 'months' | 'years';

export function formatUnitNumber(value: number, fractionDigits = 8): string {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: fractionDigits }).format(value);
}

export function convertRate(value: number, from: RateUnit, to: RateUnit, simple = false): number {
  if (from === to || !Number.isFinite(value)) return value;
  if (from === 'monthly') {
    return simple ? value * 12 : (Math.pow(1 + value / 100, 12) - 1) * 100;
  }
  return simple ? value / 12 : (Math.pow(1 + value / 100, 1 / 12) - 1) * 100;
}

export function convertPeriod(value: number, from: PeriodUnit, to: PeriodUnit): number {
  if (from === to || !Number.isFinite(value)) return value;
  return from === 'months' ? value / 12 : value * 12;
}

export function periodAsMonths(value: number, unit: PeriodUnit): number {
  return unit === 'years' ? Math.round(value * 12) : value;
}
