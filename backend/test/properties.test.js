const express = require('express');
const request = require('supertest');
const { createPropertiesRouter, parseQuery } = require('../routes/properties');

function createApp(database) {
  const app = express();
  app.use('/api/properties', createPropertiesRouter(database));
  return app;
}

describe('GET /api/properties', () => {
  test('returns results with pagination defaults and stable sorting', async () => {
    const calls = [];
    const database = {
      async execute(sql, values) {
        calls.push({ sql, values });
        return sql.startsWith('SELECT COUNT')
          ? [[{ total: 2 }], []]
          : [[{ id: 1 }, { id: 2 }], []];
      },
    };

    const response = await request(createApp(database)).get('/api/properties');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      total: 2,
      limit: 20,
      offset: 0,
      results: [{ id: 1 }, { id: 2 }],
    });
    expect(calls[0].values).toEqual([]);
    expect(calls[1].sql).toMatch(/ORDER BY ListingContractDate DESC, id ASC LIMIT \? OFFSET \?$/);
    expect(calls[1].values).toEqual([20, 0]);
  });

  test.each([
    ['city', ' Irvine ', 'LOWER(TRIM(L_City)) = LOWER(TRIM(?))', 'Irvine'],
    ['zipcode', '92602', 'L_Zip = ?', '92602'],
    ['minPrice', '300000', 'L_SystemPrice >= ?', 300000],
    ['maxPrice', '900000', 'L_SystemPrice <= ?', 900000],
    ['beds', '3', 'L_Keyword2 = ?', 3],
    ['baths', '2.5', 'LM_Dec_3 = ?', 2.5],
  ])('filters by %s with a parameterized value', async (filter, queryValue, condition, boundValue) => {
    const calls = [];
    const database = {
      async execute(sql, values) {
        calls.push({ sql, values });
        return sql.startsWith('SELECT COUNT') ? [[{ total: 1 }], []] : [[{ id: 7 }], []];
      },
    };

    const response = await request(createApp(database))
      .get('/api/properties')
      .query({ [filter]: queryValue });

    expect(response.status).toBe(200);
    expect(response.body.results).toEqual([{ id: 7 }]);
    expect(calls[0].sql).toContain(condition);
    expect(calls[0].values).toEqual([boundValue]);
    expect(calls[1].values).toEqual([boundValue, 20, 0]);
  });

  test('applies combined filters, requested pagination, and whitelisted sort order', async () => {
    const calls = [];
    const database = {
      async execute(sql, values) {
        calls.push({ sql, values });
        return sql.startsWith('SELECT COUNT') ? [[{ total: 12 }], []] : [[{ id: 8 }], []];
      },
    };

    const response = await request(createApp(database))
      .get('/api/properties')
      .query({
        city: 'Irvine',
        minPrice: '300000',
        beds: '3',
        limit: '5',
        offset: '10',
        sortBy: 'L_SystemPrice',
        sortOrder: 'asc',
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      total: 12,
      limit: 5,
      offset: 10,
      results: [{ id: 8 }],
    });
    expect(calls[0].sql).toContain('LOWER(TRIM(L_City)) = LOWER(TRIM(?)) AND L_SystemPrice >= ? AND L_Keyword2 = ?');
    expect(calls[0].values).toEqual(['Irvine', 300000, 3]);
    expect(calls[1].sql).toMatch(/ORDER BY L_SystemPrice ASC, id ASC LIMIT \? OFFSET \?$/);
    expect(calls[1].values).toEqual(['Irvine', 300000, 3, 5, 10]);
  });

  test.each([
    ['unknown parameter', '?unknown=value'],
    ['invalid price', '?minPrice=abc'],
    ['zero limit', '?limit=0'],
    ['limit above maximum', '?limit=101'],
    ['fractional beds', '?beds=2.5'],
    ['inverted price range', '?minPrice=400&maxPrice=300'],
    ['invalid sort column', '?sortBy=L_SystemPrice%20DESC'],
    ['invalid sort order', '?sortOrder=sideways'],
    ['duplicate parameter', '?city=Irvine&city=Tustin'],
  ])('rejects %s without querying the database', async (_label, query) => {
    const database = {
      execute: jest.fn(async () => {
        throw new Error('database must not be queried for invalid input');
      }),
    };

    const response = await request(createApp(database)).get(`/api/properties${query}`);

    expect(response.status).toBe(400);
    expect(response.body.error).toEqual(expect.any(String));
    expect(database.execute).not.toHaveBeenCalled();
  });

  test('returns 500 if the database query fails', async () => {
    const database = { execute: async () => { throw new Error('database unavailable'); } };
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const response = await request(createApp(database)).get('/api/properties');
      expect(response.status).toBe(500);
      expect(response.body).toEqual({ error: 'Failed to retrieve properties.' });
    } finally {
      log.mockRestore();
    }
  });
});

describe('GET /api/properties/:id', () => {
  test('returns the matching property', async () => {
    const property = { id: 9, L_ListingID: '1190952876', L_Address: '123 Main St' };
    const database = {
      execute: jest.fn(async () => [[property], []]),
    };

    const response = await request(createApp(database)).get('/api/properties/1190952876');

    expect(response.status).toBe(200);
    expect(response.body).toEqual(property);
    expect(database.execute).toHaveBeenCalledWith(
      'SELECT * FROM rets_property WHERE L_ListingID = ? ORDER BY id LIMIT 1',
      ['1190952876'],
    );
  });

  test('returns 404 when the listing is unknown', async () => {
    const response = await request(createApp({ execute: async () => [[], []] }))
      .get('/api/properties/1190952876');

    expect(response.status).toBe(404);
    expect(response.body.error).toMatch(/1190952876.*not found/i);
  });

  test('returns 400 for malformed and oversized listing IDs without querying', async () => {
    const database = { execute: jest.fn() };
    const app = createApp(database);

    for (const id of ['not-a-listing', '1'.repeat(256)]) {
      const response = await request(app).get(`/api/properties/${id}`);
      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/numeric listing ID/);
    }
    expect(database.execute).not.toHaveBeenCalled();
  });

  test('returns 500 when the database lookup fails', async () => {
    const database = { execute: async () => { throw new Error('database unavailable'); } };
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const response = await request(createApp(database)).get('/api/properties/123');
      expect(response.status).toBe(500);
      expect(response.body).toEqual({ error: 'Failed to retrieve property.' });
    } finally {
      log.mockRestore();
    }
  });
});

describe('GET /api/properties/:id/openhouses', () => {
  test('returns ordered open houses for an existing property', async () => {
    const events = [
      { OpenHouseDate: '2026-09-19', OH_StartTime: '10:00:00' },
      { OpenHouseDate: '2026-09-19', OH_StartTime: '12:00:00' },
    ];
    const calls = [];
    const database = {
      async execute(sql, values) {
        calls.push({ sql, values });
        return sql.includes('rets_property') ? [[{ L_ListingID: values[0] }], []] : [events, []];
      },
    };

    const response = await request(createApp(database))
      .get('/api/properties/1190952876/openhouses');

    expect(response.status).toBe(200);
    expect(response.body).toEqual(events);
    expect(calls[1].sql).toMatch(/ORDER BY OpenHouseDate, OH_StartTime$/);
    expect(calls.map(({ values }) => values)).toEqual([['1190952876'], ['1190952876']]);
  });

  test('returns an empty array when a known property has no open houses', async () => {
    const database = {
      async execute(sql) {
        return sql.includes('rets_property') ? [[{ L_ListingID: '123' }], []] : [[], []];
      },
    };
    const response = await request(createApp(database)).get('/api/properties/123/openhouses');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  test('returns 404 when neither the property nor any open houses exist', async () => {
    const database = { execute: async () => [[], []] };
    const response = await request(createApp(database))
      .get('/api/properties/1190952876/openhouses');

    expect(response.status).toBe(404);
    expect(response.body.error).toMatch(/1190952876.*not found/i);
  });

  test('returns open houses for a listing absent from the property table', async () => {
    const event = { L_ListingID: '123', OpenHouseDate: '2026-09-27' };
    const database = {
      async execute(sql) {
        return sql.includes('rets_property') ? [[], []] : [[event], []];
      },
    };
    const response = await request(createApp(database)).get('/api/properties/123/openhouses');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([event]);
  });

  test('rejects invalid IDs and reports database failures', async () => {
    const invalidResponse = await request(createApp({ execute: jest.fn() }))
      .get('/api/properties/not-a-listing/openhouses');
    expect(invalidResponse.status).toBe(400);

    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const response = await request(createApp({
        execute: async () => { throw new Error('database unavailable'); },
      })).get('/api/properties/123/openhouses');
      expect(response.status).toBe(500);
      expect(response.body).toEqual({ error: 'Failed to retrieve open houses.' });
    } finally {
      log.mockRestore();
    }
  });
});

test('parseQuery applies defaults and rejects nonscalar values', () => {
  expect(parseQuery({})).toEqual({
    filters: {},
    limit: 20,
    offset: 0,
    sortBy: 'ListingContractDate',
    sortOrder: 'DESC',
  });
  expect(() => parseQuery({ limit: ['10', '20'] })).toThrow(/single value/);
});
