import { describe, expect, it } from 'vitest';
import { alertsLine, badgeText, emergencyLine } from '@/components/layout/status-summary';

describe('emergencyLine', () => {
  it('says all is calm when no station is in emergency', () => {
    expect(emergencyLine(0)).toEqual({ text: 'No station in emergency', tone: 'success' });
  });
  it('uses the singular and plural correctly', () => {
    expect(emergencyLine(1)).toEqual({ text: '1 station in emergency', tone: 'danger' });
    expect(emergencyLine(3)).toEqual({ text: '3 stations in emergency', tone: 'danger' });
  });
});

describe('alertsLine', () => {
  it('says there are no open alerts', () => {
    expect(alertsLine(0)).toEqual({ text: 'No open alerts', tone: 'success' });
  });
  it('uses the singular and plural correctly', () => {
    expect(alertsLine(1)).toEqual({ text: '1 open alert', tone: 'warning' });
    expect(alertsLine(12)).toEqual({ text: '12 open alerts', tone: 'warning' });
  });
});

describe('alertsLine tone', () => {
  it('uses the tone it is given, so the dot matches the badge', () => {
    expect(alertsLine(12, 'danger')).toEqual({ text: '12 open alerts', tone: 'danger' });
  });
  it('stays green with no alerts, whatever tone is given', () => {
    expect(alertsLine(0, 'danger')).toEqual({ text: 'No open alerts', tone: 'success' });
  });
});

describe('badgeText', () => {
  it('shows the number, and 99+ for anything above 99', () => {
    expect(badgeText(7)).toBe('7');
    expect(badgeText(99)).toBe('99');
    expect(badgeText(100)).toBe('99+');
  });
});
