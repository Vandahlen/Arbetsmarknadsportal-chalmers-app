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
    programs: ['D'], // FeedScreen's hardcoded user program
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
