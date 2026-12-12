export const SIM_PRESETS = [
  {
    id: "emergency",
    label: "Emergency · hot smell",
    detail: "Kitchen breaker tripped, something smells hot",
    name: "Renee Palmer",
    phone: "512-555-0144",
    address: "1904 E 7th St, Austin, TX",
    transcription:
      "Hi, this is Renee Palmer on East 7th. The kitchen breaker keeps tripping and I can smell something hot behind the stove. I shut the breaker off.",
    reply: "It still smells hot. Can you come today?",
  },
  {
    id: "quote",
    label: "New quote · panel",
    detail: "200 amp upgrade before they list the house",
    name: "Chris Hale",
    phone: "737-555-0160",
    address: "4412 Avenue G, Austin, TX",
    transcription:
      "Chris Hale. My neighbor said you replaced their panel. I need a quote for a 200 amp upgrade before we list the house.",
    reply: "",
  },
  {
    id: "unknown",
    label: "Unknown number",
    detail: "No name on file. Voicemail from a property",
    name: "",
    phone: "512-555-0190",
    address: "",
    transcription:
      "This is Andre with the property on South Congress. Half the outlets in the front unit are dead. Call me back.",
    reply: "Unit is vacant. The lockbox code is 4412.",
  },
] as const;

export type SimPresetId = (typeof SIM_PRESETS)[number]["id"];
