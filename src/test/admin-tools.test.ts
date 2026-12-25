import { describe, expect, it } from 'vitest';
import { readLines, timeAgo, whatsappLink, whatsappNumber, appSendLink } from '@/lib/enquiry';
import { changePrice, joinPrice, splitPrice } from '@/lib/price-edit';

describe('price edits', () => {
  it('keeps the unit, including one with a number in it', () => {
    expect(splitPrice('₹1,745 / sheet')).toEqual({ amount: 1745, unit: 'sheet' });
    expect(changePrice('₹175 / 500ml', { kind: 'rupees', value: 5, roundTo: 1 })).toBe('₹180 / 500ml');
    expect(joinPrice(60, '')).toBe('₹60');
  });
  it('changes by percent and rounds as asked', () => {
    expect(changePrice('₹745 / sheet', { kind: 'percent', value: 5, roundTo: 1 })).toBe('₹782 / sheet');
    expect(changePrice('₹745 / sheet', { kind: 'percent', value: 5, roundTo: 10 })).toBe('₹780 / sheet');
    expect(changePrice('₹50 / piece', { kind: 'percent', value: 10, roundTo: 5 })).toBe('₹55 / piece');
  });
  it('never drops a price to zero', () => { expect(changePrice('₹4 / piece', { kind: 'rupees', value: -10, roundTo: 1 })).toBe('₹1 / piece'); });
});

describe('enquiries', () => {
  it('reads old rows saved as text and new rows with names', () => {
    expect(readLines('[{"slug":"a","quantity":2}]')).toEqual([{ slug: 'a', name: '', price: '', quantity: 2 }]);
    expect(readLines([{ slug: 'a', name: 'A', price: '₹1', quantity: 3 }])).toEqual([{ slug: 'a', name: 'A', price: '₹1', quantity: 3 }]);
    expect(readLines('nonsense')).toEqual([]);
  });
  it('builds a WhatsApp link only for a real Indian mobile', () => {
    expect(whatsappLink({ phone: '+919650452530', name: 'Asha', items: [], total: 0 })).toContain('https://wa.me/919650452530?text=Hello%20Asha');
    expect(whatsappLink({ phone: 'Not logged in', name: '', items: [], total: 0 })).toBeNull();
  });
  it('hands the app the number, the picture and a fallback', () => {
    expect(['+91 96504 52530', '9650452530', '12345'].map(whatsappNumber)).toEqual(['919650452530', '919650452530', null]);
    expect(appSendLink('919650452530', 'ab-_9', 'https://wa.me/1?text=a;b')).toBe('intent://send#Intent;scheme=dhawanadmin;package=com.dhawanfoams.admin;S.phone=919650452530;S.image=ab-_9;S.browser_fallback_url=https%3A%2F%2Fwa.me%2F1%3Ftext%3Da%3Bb;end');
  });
  it('shows recent times simply', () => {
    const now = Date.parse('2026-12-26T10:00:00Z');
    expect([30, 600, 7200].map(s => timeAgo(new Date(now - s * 1000).toISOString(), now))).toEqual(['Just now', '10 min ago', '2 hr ago']);
  });
});
