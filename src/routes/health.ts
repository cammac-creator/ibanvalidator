import { Hono } from 'hono';

const health = new Hono();

let totalValidations = 0;
let successfulValidations = 0;
const startTime = Date.now();

export function trackValidation(valid: boolean) {
  totalValidations++;
  if (valid) successfulValidations++;
}

health.get('/health', (c) => {
  return c.json({
    status: 'ok',
    version: '1.0.0',
    uptime_seconds: Math.floor((Date.now() - startTime) / 1000),
    stats: {
      total_validations: totalValidations,
      success_rate: totalValidations > 0
        ? Math.round((successfulValidations / totalValidations) * 10000) / 100
        : 0,
    },
  });
});

export { health };
