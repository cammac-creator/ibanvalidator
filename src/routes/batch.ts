import { Hono } from 'hono';
import { validateIBAN } from '../lib/iban.js';
import { lookupBIC } from '../lib/bic.js';
import type { IBANValidationResult } from '../types.js';

const batch = new Hono();

batch.post('/v1/batch', async (c) => {
  const start = performance.now();
  const body = await c.req.json<{ ibans?: string[] }>();

  if (!body.ibans || !Array.isArray(body.ibans)) {
    return c.json({ error: 'Missing or invalid "ibans" array' }, 400);
  }

  if (body.ibans.length > 10) {
    return c.json({ error: 'Maximum 10 IBANs per batch request' }, 400);
  }

  const results: IBANValidationResult[] = body.ibans.map((iban) => {
    const result = validateIBAN(iban);
    if (result.valid && result.bban?.bank_code) {
      result.bic = lookupBIC(result.country!.code, result.bban.bank_code);
    }
    return result;
  });

  // Batch pricing
  const totalCost = 0.015;
  const processingMs = Math.round((performance.now() - start) * 100) / 100;

  return c.json({
    results,
    count: results.length,
    valid_count: results.filter((r) => r.valid).length,
    cost_usdc: totalCost,
    processing_ms: processingMs,
  });
});

export { batch };
