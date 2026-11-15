export interface PricingRule {
  id: string;
  name: string;
  size: string;
  stationId: string | null;
  stationName: string | null;
  pricePerHourPaise: number;
  minDurationMinutes: number;
  maxDurationMinutes: number;
  isActive: boolean;
  /** True when the server says the rule applies right now: switched on, started and not yet ended. */
  inEffect: boolean;
  validFrom: string;
  validUntil: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PricingStation {
  id: string;
  name: string;
}

export interface PricingSizeOption {
  size: string;
  label: string;
}

export interface PricingData {
  rules: PricingRule[];
  stations: PricingStation[];
  sizes: PricingSizeOption[];
}

export interface CreateRulePayload {
  stationId: string | null;
  size: string;
  pricePerHourPaise: number;
  minDurationMinutes: number;
  maxDurationMinutes: number;
}

export interface UpdateRulePayload {
  pricePerHourPaise?: number;
  minDurationMinutes?: number;
  maxDurationMinutes?: number;
  isActive?: boolean;
}

export interface BillingSettings {
  overtimeGraceMinutes: number;
  doorCloseFreeMinutes: number;
}

export interface BillingSettingsData {
  settings: BillingSettings;
  defaults: BillingSettings;
  limits: { minMinutes: number; maxMinutes: number };
}

/** One price that can be looked at or changed: a size at one station, or at all stations when stationId is null. */
export interface PriceTarget {
  stationId: string | null;
  stationName: string | null;
  size: string;
}

/** Which station's prices a panel shows: a station, or all stations (the defaults) when stationId is null. */
export interface PriceScope {
  stationId: string | null;
  stationName: string | null;
}
