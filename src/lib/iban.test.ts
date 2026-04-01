import assert from 'node:assert/strict';
import { validateIBAN } from './iban.js';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failed++;
    console.log(`  ✗ ${name}`);
    console.log(`    ${(e as Error).message}`);
  }
}

console.log('\nIBAN Validation Tests\n');

// === Valid IBANs ===
console.log('Valid IBANs:');

test('CH valid', () => {
  const r = validateIBAN('CH5604835012345678009');
  assert.equal(r.valid, true);
  assert.equal(r.country?.code, 'CH');
  assert.equal(r.country?.name, 'Switzerland');
  assert.equal(r.check_digits, '56');
  assert.equal(r.bban?.bank_code, '04835');
  assert.equal(r.bban?.account_number, '012345678009');
});

test('DE valid', () => {
  const r = validateIBAN('DE89370400440532013000');
  assert.equal(r.valid, true);
  assert.equal(r.country?.code, 'DE');
  assert.equal(r.bban?.bank_code, '37040044');
  assert.equal(r.bban?.account_number, '0532013000');
});

test('FR valid', () => {
  const r = validateIBAN('FR7630006000011234567890189');
  assert.equal(r.valid, true);
  assert.equal(r.country?.code, 'FR');
  assert.equal(r.bban?.bank_code, '30006');
  assert.equal(r.bban?.branch_code, '00001');
});

test('GB valid', () => {
  const r = validateIBAN('GB29NWBK60161331926819');
  assert.equal(r.valid, true);
  assert.equal(r.country?.code, 'GB');
  assert.equal(r.bban?.bank_code, 'NWBK');
  assert.equal(r.bban?.branch_code, '601613');
  assert.equal(r.bban?.account_number, '31926819');
});

// === Invalid — checksum ===
console.log('\nInvalid — checksum:');

test('CH invalid checksum (last digit modified)', () => {
  const r = validateIBAN('CH5604835012345678000');
  assert.equal(r.valid, false);
  assert.equal(r.error, 'checksum_failed');
});

test('DE invalid checksum (last digit modified)', () => {
  const r = validateIBAN('DE89370400440532013001');
  assert.equal(r.valid, false);
  assert.equal(r.error, 'checksum_failed');
});

// === Invalid — length ===
console.log('\nInvalid — length:');

test('CH too short', () => {
  const r = validateIBAN('CH560483501234567800');
  assert.equal(r.valid, false);
  assert.equal(r.error, 'wrong_length');
});

// === Invalid — unknown country ===
console.log('\nInvalid — unknown country:');

test('ZZ unknown country', () => {
  const r = validateIBAN('ZZ123456789');
  assert.equal(r.valid, false);
  assert.equal(r.error, 'unsupported_country');
});

// === Formatting tolerance ===
console.log('\nFormatting tolerance:');

test('lowercase accepted', () => {
  const r = validateIBAN('ch5604835012345678009');
  assert.equal(r.valid, true);
});

test('spaces accepted', () => {
  const r = validateIBAN('CH56 0483 5012 3456 7800 9');
  assert.equal(r.valid, true);
});

test('hyphens accepted', () => {
  const r = validateIBAN('CH56-0483-5012-3456-7800-9');
  assert.equal(r.valid, true);
});

// === Edge cases ===
console.log('\nEdge cases:');

test('empty string', () => {
  const r = validateIBAN('');
  assert.equal(r.valid, false);
});

test('special characters rejected', () => {
  const r = validateIBAN('CH56!0483@5012');
  assert.equal(r.valid, false);
  assert.equal(r.error, 'invalid_format');
});

test('formatted output correct', () => {
  const r = validateIBAN('CH5604835012345678009');
  assert.equal(r.formatted, 'CH56 0483 5012 3456 7800 9');
});

// === Summary ===
console.log(`\n${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
