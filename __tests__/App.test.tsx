/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import type { IListingsRepository, Listing } from '../services/DatabaseAdapter';

// Without native layout, SafeAreaProvider renders nothing until measured.
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});

test('renders listings from an injected repository (any backend)', async () => {
  const listing: Listing = {
    id: 'x1',
    category: 'Examensarbete',
    title: 'Thesis from another backend',
    company: 'Acme',
    programs: ['D'],
    deadline: '2026-12-31',
    term: 'VT',
    location: 'Göteborg',
    description: '',
    logoColor: '#00ACFF',
  };
  const repository: IListingsRepository = { fetchAllListings: jest.fn(async () => [listing]) };
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App repository={repository} />);
  });
  expect(repository.fetchAllListings).toHaveBeenCalled();
  expect(renderer.root.findAll((n) => n.props.children === listing.title).length).toBeGreaterThan(0);
});

test('filters by the programme the host passes in and adds its committee tab', async () => {
  const base: Listing = {
    id: '', category: 'Examensarbete', title: '', company: 'Acme', programs: [],
    deadline: '2026-12-31', term: 'VT', location: 'Göteborg', description: '', logoColor: '#00ACFF',
  };
  const repository: IListingsRepository = {
    fetchAllListings: async () => [
      { ...base, id: 'd', title: 'Only for D', programs: ['D'] },
      { ...base, id: 'it', title: 'Only for IT', programs: ['IT'] },
    ],
  };
  const hasText = (r: ReactTestRenderer.ReactTestRenderer, text: string) =>
    r.root.findAll((n) => n.props.children === text).length > 0;

  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App repository={repository} program="IT" />);
  });
  expect(hasText(renderer, 'Only for IT')).toBe(true);
  expect(hasText(renderer, 'Only for D')).toBe(false);
  expect(hasText(renderer, 'snIT')).toBe(true);

  // No programme known: everything shows, no committee tab.
  await ReactTestRenderer.act(async () => {
    renderer.update(<App repository={repository} program={null} />);
  });
  expect(hasText(renderer, 'Only for D')).toBe(true);
  expect(hasText(renderer, 'snIT')).toBe(false);
  await ReactTestRenderer.act(async () => renderer.unmount());
});

test('a failed load shows a plain message, and retry loads the listings', async () => {
  const listing: Listing = {
    id: 'r1', category: 'Examensarbete', title: 'Back online', company: 'Acme', programs: [],
    deadline: '2026-12-31', term: 'VT', location: 'Göteborg', description: '', logoColor: '#00ACFF',
  };
  const fetchAllListings = jest
    .fn()
    .mockRejectedValueOnce(new Error('TypeError: Network request failed'))
    .mockResolvedValue([listing]);
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  const hasText = (r: ReactTestRenderer.ReactTestRenderer, text: string) =>
    r.root.findAll((n) => n.props.children === text).length > 0;

  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App repository={{ fetchAllListings }} />);
  });
  expect(hasText(renderer, 'TypeError: Network request failed')).toBe(false);
  expect(hasText(renderer, 'Kunde inte hämta annonserna. Kontrollera din anslutning och försök igen.')).toBe(true);

  const retry = renderer.root.find((n) => n.props.accessibilityRole === 'button' && typeof n.props.onPress === 'function'
    && n.findAll((c) => c.props.children === 'Försök igen').length > 0);
  await ReactTestRenderer.act(async () => retry.props.onPress());
  expect(hasText(renderer, 'Back online')).toBe(true);
  warn.mockRestore();
});

test('empty tab points to tabs that have listings; empty search offers to clear it', async () => {
  const job: Listing = {
    id: 'j', category: 'Jobb', title: 'Summer job', company: 'Acme', programs: ['D'],
    deadline: '2026-12-31', term: 'VT', location: 'Göteborg', description: '', logoColor: '#00ACFF',
  };
  const repository: IListingsRepository = { fetchAllListings: async () => [job] };
  const press = (r: ReactTestRenderer.ReactTestRenderer, text: string) =>
    r.root.findAll((n) => typeof n.props.onPress === 'function' &&
      n.findAll((c) => c.props.children === text).length > 0)[0].props.onPress();
  const hasText = (r: ReactTestRenderer.ReactTestRenderer, text: string) =>
    r.root.findAll((n) => n.props.children === text).length > 0;

  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App repository={repository} />);
  });
  // Starts on Examensarbete, which is empty.
  expect(hasText(renderer, 'Inga annonser här just nu.')).toBe(true);
  await ReactTestRenderer.act(async () => press(renderer, 'Jobb (1)'));
  expect(hasText(renderer, 'Summer job')).toBe(true);

  const search = renderer.root.findAll((n) => typeof n.props.onChangeText === 'function')[0];
  await ReactTestRenderer.act(async () => search.props.onChangeText('volvo'));
  expect(hasText(renderer, 'Inga annonser matchar din sökning.')).toBe(true);
  await ReactTestRenderer.act(async () => press(renderer, 'Rensa sökningen'));
  expect(hasText(renderer, 'Summer job')).toBe(true);
});

test('follows the host lang prop', async () => {
  const repository: IListingsRepository = { fetchAllListings: async () => [] };
  const hasText = (r: ReactTestRenderer.ReactTestRenderer, text: string) =>
    r.root.findAll((n) => n.props.children === text).length > 0;
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App repository={repository} lang="en" />);
  });
  expect(hasText(renderer, 'Job Market')).toBe(true);
  await ReactTestRenderer.act(async () => {
    renderer.update(<App repository={repository} lang="sv" />);
  });
  expect(hasText(renderer, 'Arbetsmarknad')).toBe(true);
});

test('cards show a readable deadline', async () => {
  const listing: Listing = {
    id: 'c', category: 'Examensarbete', title: 'Card thesis', company: 'Acme', programs: [],
    deadline: '2026-12-31', term: 'VT', location: 'Göteborg', description: '', logoColor: '#00ACFF',
  };
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App repository={{ fetchAllListings: async () => [listing] }} />);
  });
  expect(renderer.root.findAll((n) => n.props.children === 'Sista dag 31 dec 2026').length).toBeGreaterThan(0);
});
