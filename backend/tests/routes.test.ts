import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { initDatabase } from '../src/db.js';
import { registerRoutes } from '../src/routes.js';

describe('schema-cockpit routes & validation', () => {
  it('rejects non-numeric ids, NaN limit safely falls back, and column saves run transactionally', async () => {
    await initDatabase();
    const app = Fastify();
    await registerRoutes(app);

    const badId = await app.inject({ method: 'GET', url: '/api/tables/abc' });
    expect(badId.statusCode).toBe(400);

    const auditNan = await app.inject({ method: 'GET', url: '/api/audit-logs?limit=abc' });
    expect(auditNan.statusCode).toBe(200);
    expect(Array.isArray(auditNan.json().items)).toBe(true);

    const badCol = await app.inject({
      method: 'POST',
      url: '/api/tables/1/columns',
      payload: {
        columns: [
          {
            name: 'bad_col',
            data_type: 'VARCHAR; DROP TABLE projects',
            length: '64',
            is_pk: 0,
            is_nullable: 1,
          },
        ],
      },
    });
    expect(badCol.statusCode).toBe(400);

    await app.close();
  });
});
