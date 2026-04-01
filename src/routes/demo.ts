import { Hono } from 'hono';
import { validateIBAN } from '../lib/iban.js';
import { lookupBIC } from '../lib/bic.js';

const demo = new Hono();

const DEMO_IBANS = [
  { iban: 'GB29NWBK60161331926819', label: 'UK — NatWest' },
  { iban: 'DE89370400440532013000', label: 'Germany — Commerzbank' },
  { iban: 'CH5604835012345678009', label: 'Switzerland — Credit Suisse' },
  { iban: 'FR7630006000011234567890189', label: 'France — Crédit Agricole' },
];

demo.get('/v1/demo', (c) => {
  const results = DEMO_IBANS.map(({ iban, label }) => {
    const result = validateIBAN(iban);
    if (result.valid && result.bban?.bank_code) {
      result.bic = lookupBIC(result.country!.code, result.bban.bank_code);
    }
    return { label, ...result };
  });

  return c.json({
    message: 'Demo — these validations are free. Use POST /v1/validate for your own IBANs.',
    results,
  });
});

export { demo };
