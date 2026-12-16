import { formatDate } from '../services/formatDate';

test('formats deadlines by language, keeps odd input as is', () => {
  expect(formatDate('2026-12-31', 'sv')).toBe('31 dec 2026');
  expect(formatDate('2026-03-05', 'en')).toBe('5 Mar 2026');
  expect(formatDate('2026-06-01T00:00:00Z', 'sv')).toBe('1 juni 2026');
  expect(formatDate('snart', 'sv')).toBe('snart');
  expect(formatDate(null, 'en')).toBe('');
});
