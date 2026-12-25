import { expect, it } from 'vitest';
import { rightAddress } from '@/lib/old-links';
it('leads guessed addresses to the right page and leaves the rest', () => {
  expect(['/Categories/', '/admin/products', '/cart', '/admin/login'].map(rightAddress)).toEqual(['/', '/admin?view=products', '/products', '/admin-login']);
  expect(rightAddress('/constructor')).toBeNull();
  expect(rightAddress('/nonsense')).toBeNull();
});
