export const DEMO_EMAIL = "mike@hartelectric.example";
export const DEMO_PASSWORD = "callback-demo";
export const DEMO_TWILIO_NUMBER = "+15125550199";

export const DEFAULT_TEMPLATE =
  "Sorry we missed you — this is {business}. We're on a job and will call you back shortly. Reply with what you need help with.";

export const TRADES = [
  { id: "electrician", label: "Electrician" },
  { id: "plumber", label: "Plumber" },
  { id: "hvac", label: "HVAC" },
  { id: "other", label: "Other" },
] as const;

export const TIMEZONES = [
  { id: "America/New_York", label: "Eastern" },
  { id: "America/Chicago", label: "Central" },
  { id: "America/Denver", label: "Mountain" },
  { id: "America/Phoenix", label: "Arizona" },
  { id: "America/Los_Angeles", label: "Pacific" },
] as const;

export const THRESHOLDS = [15, 30, 45, 60, 120] as const;

export const STATUSES = ["new", "called_back", "scheduled", "closed", "lost"] as const;
export type CallbackStatus = (typeof STATUSES)[number];

export const URGENCIES = ["low", "normal", "high", "emergency"] as const;
export type Urgency = (typeof URGENCIES)[number];

export const STATUS_LABEL: Record<CallbackStatus, string> = {
  new: "New",
  called_back: "Called back",
  scheduled: "Scheduled",
  closed: "Closed",
  lost: "Lost",
};

export const URGENCY_LABEL: Record<Urgency, string> = {
  low: "Low",
  normal: "Normal",
  high: "High",
  emergency: "Emergency",
};

export function isStatus(value: string): value is CallbackStatus {
  return (STATUSES as readonly string[]).includes(value);
}

export function isUrgency(value: string): value is Urgency {
  return (URGENCIES as readonly string[]).includes(value);
}

export function isTrade(value: string) {
  return TRADES.some((trade) => trade.id === value);
}

export function isTimezone(value: string) {
  return TIMEZONES.some((zone) => zone.id === value);
}

export function isThreshold(value: number) {
  return (THRESHOLDS as readonly number[]).includes(value);
}

export function tradeLabel(trade: string) {
  return TRADES.find((item) => item.id === trade)?.label ?? "Contractor";
}

export function urgencyRank(urgency: string) {
  switch (urgency) {
    case "emergency":
      return 0;
    case "high":
      return 1;
    case "low":
      return 3;
    default:
      return 2;
  }
}

export function higherUrgency(current: string, next: string) {
  return urgencyRank(next) < urgencyRank(current) ? next : current;
}
