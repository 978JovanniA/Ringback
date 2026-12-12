import { urgencyRank } from "./constants";

export type SortableCallback = {
  urgency: string;
  calledAt: Date;
};

/** Emergencies first, then whoever has been waiting longest. */
export function compareOpenCallbacks(a: SortableCallback, b: SortableCallback) {
  const urgency = urgencyRank(a.urgency) - urgencyRank(b.urgency);
  if (urgency !== 0) return urgency;
  return a.calledAt.getTime() - b.calledAt.getTime();
}
