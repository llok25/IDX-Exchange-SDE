import assert from 'node:assert/strict';
import { afterEach, test, vi } from 'vitest';
import { fetchOpenHouses, fetchProperties, fetchPropertyDetail } from './client.js';

afterEach(() => {
  vi.restoreAllMocks();
});

test('fetchProperties serializes query parameters and forwards an abort signal', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(
    JSON.stringify({ total: 0, results: [] }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  ));
  const controller = new AbortController();

  const result = await fetchProperties(
    { city: 'Irvine', limit: 20, offset: 0, empty: '', unset: null },
    { signal: controller.signal },
  );

  assert.deepEqual(result, { total: 0, results: [] });
  assert.equal(fetchMock.mock.calls[0][0], '/api/properties?city=Irvine&limit=20&offset=0');
  assert.equal(fetchMock.mock.calls[0][1].signal, controller.signal);
});

test('fetchPropertyDetail encodes the listing ID and returns the property', async () => {
  const property = { L_ListingID: '123' };
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(
    JSON.stringify(property),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  ));

  assert.deepEqual(await fetchPropertyDetail('123'), property);
  assert.equal(fetchMock.mock.calls[0][0], '/api/properties/123');
});

test('fetchOpenHouses requests the listing open-house records', async () => {
  const openHouses = [{ OpenHouseDate: '2026-09-27' }];
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(
    JSON.stringify(openHouses),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  ));

  assert.deepEqual(await fetchOpenHouses('123'), openHouses);
  assert.equal(fetchMock.mock.calls[0][0], '/api/properties/123/openhouses');
});

test('throws the API error message for unsuccessful HTTP responses', async () => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(
    JSON.stringify({ error: 'Property was not found.' }),
    { status: 404, headers: { 'Content-Type': 'application/json' } },
  ));

  await assert.rejects(fetchProperties(), /Property was not found/);
});

test('reports when the listings service cannot be reached', async () => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
    throw new TypeError('connection refused');
  });

  await assert.rejects(fetchProperties(), /Unable to reach the listings service/);
});
