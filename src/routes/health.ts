import { Hono } from 'hono';
import { getStats } from '../lib/stats.js';

const health = new Hono();
const startTime = Date.now();

health.get('/health', (c) => {
  const stats = getStats();
  return c.json({
    status: 'ok',
    version: '1.0.0',
    uptime_seconds: Math.floor((Date.now() - startTime) / 1000),
    stats: {
      total_validations: stats.total_validations,
      success_rate: stats.success_rate,
      total_revenue_usdc: stats.total_revenue_usdc,
      top_countries: stats.top_countries,
      last_7_days: stats.last_7_days,
    },
  });
});

export { health };
