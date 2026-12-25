import { describe, expect, it } from 'vitest';
import { getDemoPhone, isValidMobile, setDemoPhone } from '@/lib/mock-auth';
describe('mobile login', () => {
  it('requires a 10-digit Indian mobile', () => { expect(isValidMobile('9876543210')).toBe(true); expect(isValidMobile('12345')).toBe(false); });
  it('gives enquiries one country code, however the number was saved', () => {
    for (const saved of ['+919876543210', '9876543210']) { setDemoPhone(saved); expect(getDemoPhone()).toBe('+919876543210'); }
    setDemoPhone(null); expect(getDemoPhone()).toBeNull();
  });
});
