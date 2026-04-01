import type { MiddlewareHandler } from 'hono';

const USDC_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';

/**
 * x402 payment middleware for Hono.
 * In development mode, payment can be skipped with X-Dev-Skip header.
 */
export function createX402Middleware(): MiddlewareHandler {
  return async (c, next) => {
    // Dev bypass
    if (process.env.NODE_ENV === 'development' && c.req.header('X-Dev-Skip') === 'true') {
      await next();
      return;
    }

    const walletAddress = process.env.WALLET_ADDRESS;
    if (!walletAddress) {
      // No wallet configured — pass through (dev/test)
      await next();
      return;
    }

    try {
      const { paymentMiddlewareFromConfig } = await import('@x402/hono');

      const routes = {
        'POST /v1/validate': {
          accepts: {
            scheme: 'exact',
            network: 'eip155:8453' as const,
            price: { amount: '2000', asset: USDC_BASE },
            payTo: walletAddress,
            maxTimeoutSeconds: 60,
          },
          description: 'IBAN validation + BIC lookup',
        },
        'POST /v1/batch': {
          accepts: {
            scheme: 'exact',
            network: 'eip155:8453' as const,
            price: { amount: '15000', asset: USDC_BASE },
            payTo: walletAddress,
            maxTimeoutSeconds: 60,
          },
          description: 'Batch IBAN validation (up to 10)',
        },
      };

      const middleware = paymentMiddlewareFromConfig(routes);
      return middleware(c, next);
    } catch {
      // x402 not available or misconfigured — pass through
      await next();
    }
  };
}
