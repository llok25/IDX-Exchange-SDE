const express = require('express');
const request = require('supertest');
const requestLogger = require('../middleware/requestLogger');

test('logs each completed request with timestamp, method, URL, status, and duration', async () => {
  const lines = [];
  const app = express();
  app.use(requestLogger((line) => lines.push(line)));
  app.get('/test', (req, res) => res.status(201).json({ ok: true }));

  const response = await request(app).get('/test?query=1');

  expect(response.status).toBe(201);
  expect(lines).toHaveLength(1);
  expect(lines[0]).toMatch(/^\d{4}-\d\d-\d\dT\S+ GET \/test\?query=1 201 \d+\.\d{2}ms$/);
});
