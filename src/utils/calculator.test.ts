import { describe, expect, it } from 'vitest';
import { evaluateExpression, formatCalculatorNumber, sanitizeCalculatorInput } from './calculator';
import { formatIndianCompact, formatINR, formatUSD } from './currency';
import {
  calculateSalaryBreakdown,
  formatCompactINR,
  updateFromDailyHours,
  updateFromDaysPerWeek,
  updateFromWeeklyHours,
} from './salary';

describe('sanitizeCalculatorInput', () => {
  it('keeps digits, decimals, and arithmetic operators only', () => {
    expect(sanitizeCalculatorInput('1234.56+78.9*2/3-4%')).toBe('1234.56+78.9×2÷3-4%');
  });

  it('strips alphabetic letters, currency symbols, commas, and spaces', () => {
    expect(sanitizeCalculatorInput('$1,250.50 + abc 49.50 USD')).toBe('1250.50+49.50');
  });

  it('prevents multiple decimal points in the same number', () => {
    expect(sanitizeCalculatorInput('12.34.56')).toBe('12.3456');
  });

  it('allows decimals in separate operands', () => {
    expect(sanitizeCalculatorInput('12.5+3.25')).toBe('12.5+3.25');
  });

  it('auto-prefixes 0 when starting with a decimal point', () => {
    expect(sanitizeCalculatorInput('.75')).toBe('0.75');
    expect(sanitizeCalculatorInput('10+.5')).toBe('10+0.5');
  });

  it('replaces consecutive operators cleanly while permitting negative multiplier', () => {
    expect(sanitizeCalculatorInput('100+*50')).toBe('100×50');
    expect(sanitizeCalculatorInput('100*-2')).toBe('100×-2');
  });
});

describe('evaluateExpression', () => {
  it('respects operator precedence', () => {
    expect(evaluateExpression('10+5*2').value).toBe(20);
    expect(evaluateExpression('(10+5)*2').value).toBe(30);
    expect(evaluateExpression('100÷4+25').value).toBe(50);
  });

  it('handles IEEE-754 floating point cleanly', () => {
    expect(evaluateExpression('0.1+0.2').value).toBe(0.3);
  });

  it('supports financial percentages for + and -', () => {
    expect(evaluateExpression('100+18%').value).toBe(118);
    expect(evaluateExpression('200-15%').value).toBe(170);
    expect(evaluateExpression('200*10%').value).toBe(20);
    expect(evaluateExpression('50%').value).toBe(0.5);
  });

  it('evaluates partial trailing-operator expressions smoothly while typing', () => {
    const res = evaluateExpression('250+');
    expect(res.value).toBe(250);
    expect(res.isPartial).toBe(true);
    expect(res.error).toBeNull();
  });

  it('reports division by zero without crashing', () => {
    const res = evaluateExpression('100/0');
    expect(res.value).toBeNull();
    expect(res.error).toBe("Can't divide by 0");
  });

  it('formats calculator results without floating point noise', () => {
    expect(formatCalculatorNumber(0.1 + 0.2)).toBe('0.3');
    expect(formatCalculatorNumber(1500)).toBe('1500');
  });
});

describe('INR & USD formatters', () => {
  it('formats INR using Indian lakh/crore grouping', () => {
    expect(formatINR(125000)).toBe('₹1,25,000.00');
    expect(formatINR(10000000)).toBe('₹1,00,00,000.00');
  });

  it('formats USD cleanly', () => {
    expect(formatUSD(1250.5)).toBe('$1,250.50');
  });

  it('formats compact Indian Lakh and Crore labels', () => {
    expect(formatIndianCompact(99000)).toBeNull();
    expect(formatIndianCompact(125000)).toBe('₹1.25 Lakh');
    expect(formatIndianCompact(15000000)).toBe('₹1.50 Crore');
  });
});

describe('hourly to monthly salary breakdown', () => {
  it('computes $40/hr at 40h/wk and 5d/wk accurately', () => {
    const res = calculateSalaryBreakdown(40, 40, 5, 92.94);
    expect(res.weeklyUsd).toBe(1600);
    expect(res.dailyUsd).toBe(320);
    expect(res.hoursPerDay).toBe(8);
    expect(res.monthlyUsd).toBeCloseTo(6933.3333, 3);
    expect(res.monthlyInr).toBeCloseTo(6933.3333 * 92.94, 1);
  });

  it('formats compact INR units cleanly for breakdown micro-row', () => {
    expect(formatCompactINR(29740)).toBe('₹29.7k');
    expect(formatCompactINR(148704)).toBe('₹1.49L');
    expect(formatCompactINR(7732608)).toBe('₹77.3L');
    expect(formatCompactINR(12500000)).toBe('₹1.25Cr');
  });

  it('couples weekly hours, daily hours, and days per week smoothly', () => {
    const base = { hoursPerWeek: 40, daysPerWeek: 5 };
    expect(updateFromDailyHours(base, 9)).toEqual({ hoursPerWeek: 45, daysPerWeek: 5 });
    expect(updateFromDailyHours(base, 7.5)).toEqual({ hoursPerWeek: 37.5, daysPerWeek: 5 });
    expect(updateFromDaysPerWeek(base, 6)).toEqual({ hoursPerWeek: 48, daysPerWeek: 6 });
    expect(updateFromWeeklyHours(base, 35)).toEqual({ hoursPerWeek: 35, daysPerWeek: 5 });
  });
});
