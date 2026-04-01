import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { validate } from './routes/validate.js';
import { batch } from './routes/batch.js';
import { health } from './routes/health.js';
import { demo } from './routes/demo.js';
import { landing } from './routes/landing.js';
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
app.route('/', demo);

// Landing page (must be last — catches GET /)
app.route('/', landing);

const port = parseInt(process.env.PORT ?? '3000', 10);

serve({ fetch: app.fetch, port }, () => {
  console.log(`IBANValidatorAPI running on http://localhost:${port}`);
});
