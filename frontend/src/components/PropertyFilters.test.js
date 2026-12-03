import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import PropertyFilters, { EMPTY_FILTERS } from './PropertyFilters.js';

function FilterHarness({ onSearch = () => {} }) {
  const [filters, setFilters] = React.useState(EMPTY_FILTERS);
  return React.createElement(PropertyFilters, {
    filters,
    onChange: setFilters,
    onSearch,
    onClear: () => setFilters(EMPTY_FILTERS),
  });
}

test('renders all six labeled filter controls', () => {
  render(React.createElement(FilterHarness));

  for (const label of ['City', 'ZIP code', 'Minimum price', 'Maximum price', 'Beds', 'Baths']) {
    expect(screen.getByLabelText(label)).toBeTruthy();
  }
});

test('submits the selected filter values and clear resets the form', () => {
  const onSearch = vi.fn();
  render(React.createElement(FilterHarness, { onSearch }));

  fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Irvine' } });
  fireEvent.change(screen.getByLabelText('ZIP code'), { target: { value: '92602' } });
  fireEvent.change(screen.getByLabelText('Minimum price'), { target: { value: '300000' } });
  fireEvent.change(screen.getByLabelText('Maximum price'), { target: { value: '900000' } });
  fireEvent.change(screen.getByLabelText('Beds'), { target: { value: '3' } });
  fireEvent.change(screen.getByLabelText('Baths'), { target: { value: '2.5' } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));

  expect(onSearch).toHaveBeenCalledWith({
    city: 'Irvine',
    zipcode: '92602',
    minPrice: '300000',
    maxPrice: '900000',
    beds: '3',
    baths: '2.5',
  });

  fireEvent.click(screen.getByRole('button', { name: 'Clear Filters' }));
  expect(screen.getByLabelText('City').value).toBe('');
  expect(screen.getByLabelText('ZIP code').value).toBe('');
  expect(screen.getByLabelText('Minimum price').value).toBe('');
  expect(screen.getByLabelText('Maximum price').value).toBe('');
  expect(screen.getByLabelText('Beds').value).toBe('');
  expect(screen.getByLabelText('Baths').value).toBe('');
});
