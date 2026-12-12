/** The legacy scheduler stays disabled after cutover; only an admin's own preview may run. */
export function skipLegacyDelivery(live: boolean, testEmail: string | null, adminEmail: string | null): boolean {
  return live && !(testEmail && adminEmail && testEmail === adminEmail);
}