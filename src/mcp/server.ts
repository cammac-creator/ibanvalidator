import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { validateIBAN } from '../lib/iban.js';
import { lookupBIC } from '../lib/bic.js';

const server = new McpServer({
  name: 'iban-validator',
  version: '1.0.0',
});

server.tool(
  'validate_iban',
  `Validate an IBAN number and retrieve the associated BIC/SWIFT code and bank information.
Returns: validity status, country, bank code, BIC, bank name.
Supports 75+ countries including all SEPA countries.
Cost: $0.002 USDC per call via x402 micropayment on Base L2.`,
  {
    iban: z.string().describe(
      "IBAN to validate. Spaces and hyphens are accepted and stripped automatically. Example: 'CH56 0483 5012 3456 7800 9'"
    ),
  },
  async ({ iban }) => {
    const result = validateIBAN(iban);
    if (result.valid && result.bban?.bank_code) {
      result.bic = lookupBIC(result.country!.code, result.bban.bank_code);
    }
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  'batch_validate_iban',
  `Validate up to 10 IBANs in a single call. More economical than 10 individual calls ($0.015 vs $0.020).
Useful for validating supplier lists, payment batches, or KYC workflows.`,
  {
    ibans: z.array(z.string()).max(10).describe('Array of IBANs to validate'),
  },
  async ({ ibans }) => {
    const results = ibans.map((iban) => {
      const result = validateIBAN(iban);
      if (result.valid && result.bban?.bank_code) {
        result.bic = lookupBIC(result.country!.code, result.bban.bank_code);
      }
      return result;
    });
    return {
      content: [{ type: 'text', text: JSON.stringify(results, null, 2) }],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('IBAN Validator MCP Server running on stdio');
}

main().catch(console.error);
