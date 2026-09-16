interface MockQuery {
  select: jest.Mock;
  eq: jest.Mock;
  order: jest.Mock;
}

const mockQuery: MockQuery = {
  select: jest.fn(() => mockQuery),
  eq: jest.fn(() => mockQuery),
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
