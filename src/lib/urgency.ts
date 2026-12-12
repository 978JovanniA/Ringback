const EMERGENCY =
  /\b(emergency|no power|power(?:'s| is) out|outage|spark(?:ing|s)?|smoke|burning|hot smell|smell(?:s|ing)?(?: something)? hot|fire|flood(?:ing)?|gas leak|shock(?:ed)?|electrocut\w*|dead outlets?|no heat|no a\/?c|no air|can(?:'|’)t (?:cool|heat)|sewage|burst pipe|water everywhere)\b/i;

/** "Not an emergency" is the caller saying it can wait, not a safety call. */
function withoutNegatedEmergency(text: string) {
  return text.replace(/\b(?:not an|no|isn'?t an|is not an)\s+emergency\b/gi, " ");
}

const HIGH =
  /\b(urgent|asap|as soon as possible|today|this afternoon|inspection|before friday|this week|leaks?|leaking|tripping)\b/i;

export function inferUrgency(text: string) {
  const cleaned = withoutNegatedEmergency(text);
  if (EMERGENCY.test(cleaned)) return "emergency" as const;
  if (HIGH.test(text)) return "high" as const;
  return "normal" as const;
}
