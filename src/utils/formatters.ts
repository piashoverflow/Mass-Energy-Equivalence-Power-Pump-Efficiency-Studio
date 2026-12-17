export function formatSci(value: number, sigFigs = 2): string {
  if (!Number.isFinite(value) || value === 0) return '0';
  const exp = Math.floor(Math.log10(Math.abs(value)));
  const mantissa = value / Math.pow(10, exp);
  const rounded = mantissa.toFixed(sigFigs);
  if (exp === 0) return rounded;
  return `${rounded} × 10^${exp}`;
}

export function formatSciParts(value: number, sigFigs = 2): { mantissa: string; exp: number } {
  if (!Number.isFinite(value) || value === 0) return { mantissa: '0', exp: 0 };
  const exp = Math.floor(Math.log10(Math.abs(value)));
  const mantissa = (value / Math.pow(10, exp)).toFixed(sigFigs);
  return { mantissa, exp };
}

export function formatNumber(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0';
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

export function formatEnergyAuto(joules: number): { value: string; unit: string } {
  const abs = Math.abs(joules);
  if (abs >= 1e15) return { value: formatNumber(joules / 1e15, 2), unit: 'PJ' };
  if (abs >= 1e12) return { value: formatNumber(joules / 1e12, 2), unit: 'TJ' };
  if (abs >= 1e9) return { value: formatNumber(joules / 1e9, 2), unit: 'GJ' };
  if (abs >= 1e6) return { value: formatNumber(joules / 1e6, 2), unit: 'MJ' };
  if (abs >= 1e3) return { value: formatNumber(joules / 1e3, 2), unit: 'kJ' };
  return { value: formatNumber(joules, 1), unit: 'J' };
}

export function formatPowerAuto(watts: number): { value: string; unit: string } {
  const abs = Math.abs(watts);
  if (abs >= 1e6) return { value: formatNumber(watts / 1e6, 2), unit: 'MW' };
  if (abs >= 1e3) return { value: formatNumber(watts / 1e3, 2), unit: 'kW' };
  return { value: formatNumber(watts, 1), unit: 'W' };
}

export function formatCompactCount(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}k`;
  return formatNumber(n, n < 10 ? 1 : 0);
}
