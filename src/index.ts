import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { validate } from './routes/validate.js';
import { batch } from './routes/batch.js';
import { health } from './routes/health.js';
import { createX402Middleware } from './middleware/x402.js';

const app = new Hono();

// Global middleware
app.use('*', cors());
app.use('*', logger());

// x402 payment middleware (only on paid routes)
app.use('/v1/*', createX402Middleware());

// Routes
app.route('/', validate);
app.route('/', batch);
app.route('/', health);

// Root
app.get('/', (c) => {
  return c.json({
    name: 'IBANValidatorAPI',
    version: '1.0.0',
    description: 'IBAN validation + BIC/SWIFT lookup with x402 micropayments',
    endpoints: {
      'POST /v1/validate': '$0.002 USDC — Validate single IBAN',
      'POST /v1/batch': '$0.015 USDC — Validate up to 10 IBANs',
      'GET /health': 'Free — Health check + stats',
    },
    docs: 'https://github.com/cammac-creator/ibanvalidator',
  });
});

const port = parseInt(process.env.PORT ?? '3000', 10);

serve({ fetch: app.fetch, port }, () => {
  console.log(`IBANValidatorAPI running on http://localhost:${port}`);
});
