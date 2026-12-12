import { describe, expect, it } from 'vitest';
import { skipLegacyDelivery } from './test-delivery-policy';

describe('legacy delivery cutover', () => {
  it('keeps normal delivery disabled once newsletters are live', () => {
    expect(skipLegacyDelivery(true, null, 'admin@example.com')).toBe(true);
    expect(skipLegacyDelivery(true, null, null)).toBe(true);
  });
  it('allows only the signed-in administrator’s own test', () => {
    expect(skipLegacyDelivery(true, 'admin@example.com', 'admin@example.com')).toBe(false);
    expect(skipLegacyDelivery(true, 'other@example.com', 'admin@example.com')).toBe(true);
    expect(skipLegacyDelivery(true, 'admin@example.com', null)).toBe(true);
  });
  it('preserves the legacy scheduler before cutover', () => {
    expect(skipLegacyDelivery(false, null, null)).toBe(false);
  });
});