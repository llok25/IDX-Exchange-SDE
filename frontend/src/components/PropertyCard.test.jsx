import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, test } from 'vitest';
import PropertyCard from './PropertyCard.jsx';

function renderCard(property) {
  return render(
    <MemoryRouter
      initialEntries={['/']}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Routes>
        <Route path="/" element={<PropertyCard property={property} />} />
        <Route path="/property/:id" element={<p>Property details loaded</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

test('renders property details and navigates to the listing when clicked', () => {
  renderCard({
    L_ListingID: '12345',
    L_Address: '123 Main St',
    L_SystemPrice: 850000,
    L_City: 'Irvine',
    L_State: 'CA',
    L_Keyword2: 3,
    LM_Dec_3: 2.5,
    LM_Int2_3: 1850,
    L_Photos: ['https://images.example/home.jpg'],
  });

  expect(screen.getByText('$850,000')).toBeTruthy();
  expect(screen.getByRole('heading', { name: '123 Main St' })).toBeTruthy();
  expect(screen.getByText('Irvine, CA')).toBeTruthy();
  expect(screen.getByText('1,850')).toBeTruthy();

  fireEvent.click(screen.getByRole('link', { name: 'View property at 123 Main St' }));
  expect(screen.getByText('Property details loaded')).toBeTruthy();
});

test('uses fallback content and supports keyboard navigation for sparse data', () => {
  renderCard({ id: 77, L_SystemPrice: 'not-a-price', LM_Int2_3: null });
  const card = screen.getByRole('link', { name: 'View property at this listing' });

  expect(screen.getByText('Price upon request')).toBeTruthy();
  expect(screen.getByText('Location unavailable')).toBeTruthy();
  expect(screen.getByText('No photo available')).toBeTruthy();

  fireEvent.keyDown(card, { key: 'Enter' });
  expect(screen.getByText('Property details loaded')).toBeTruthy();
});
