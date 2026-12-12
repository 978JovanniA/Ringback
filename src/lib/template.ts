export function renderTemplate(template: string, businessName: string) {
  const name = businessName.trim() || "us";
  return template.replaceAll("{business}", name).trim();
}

export function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}
