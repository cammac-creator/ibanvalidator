import { Hono } from 'hono';
import { validateIBAN } from '../lib/iban.js';
import { lookupBIC } from '../lib/bic.js';
import { recordValidation } from '../lib/stats.js';
import type { IBANValidationResult } from '../types.js';

const validate = new Hono();

validate.post('/v1/validate', async (c) => {
  const start = performance.now();
  const body = await c.req.json<{ iban?: string }>();

  if (!body.iban || typeof body.iban !== 'string') {
    return c.json({ error: 'Missing or invalid "iban" field' }, 400);
  }

  const result = validateIBAN(body.iban);

  // Lookup BIC if valid
  if (result.valid && result.bban?.bank_code) {
    const bic = lookupBIC(result.country!.code, result.bban.bank_code);
    result.bic = bic;
  }

  result.processing_ms = Math.round((performance.now() - start) * 100) / 100;

  recordValidation(result.country?.code ?? null, result.valid, !!result.bic, result.cost_usdc);

  return c.json(result);
});

export { validate };
