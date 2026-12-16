interface MockQuery {
  select: jest.Mock;
  eq: jest.Mock;
  or: jest.Mock;
  order: jest.Mock;
}

const mockQuery: MockQuery = {
  select: jest.fn(() => mockQuery),
  eq: jest.fn(() => mockQuery),
  or: jest.fn(() => mockQuery),
  order: jest.fn(() => Promise.resolve({ data: [], error: null })),
};

jest.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ from: () => mockQuery }),
}));

import { createSupabaseListingsRepository } from './DatabaseAdapter';

test('only fetches published listings', async () => {
  await createSupabaseListingsRepository().fetchAllListings();

  expect(mockQuery.eq).toHaveBeenCalledWith('status', 'published');
});

test('hides listings past their deadline day and events that have ended', async () => {
  const now = new Date(2026, 11, 16, 14, 30); // local 16 Dec 14:30
  await createSupabaseListingsRepository().fetchAllListings(now);

  expect(mockQuery.or).toHaveBeenCalledWith('applicationDeadline.is.null,applicationDeadline.gte.2026-12-16');
  expect(mockQuery.or).toHaveBeenCalledWith(`eventEnd.is.null,eventEnd.gte.${now.toISOString()}`);
});
