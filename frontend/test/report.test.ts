import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeCsvValue } from '../src/utils/report.ts';

test('CSV escaping quotes values and neutralizes formula prefixes', () => {
  assert.equal(escapeCsvValue('Normal'), '"Normal"');
  assert.equal(escapeCsvValue('A "quoted" merchant'), '"A ""quoted"" merchant"');
  assert.equal(escapeCsvValue('=SUM(A1:A2)'), '"\'=SUM(A1:A2)"');
  assert.equal(escapeCsvValue('  +100'), '"\'  +100"');
  assert.equal(escapeCsvValue('@bad'), '"\'@bad"');
  assert.equal(escapeCsvValue('\t=HYPERLINK("bad")'), '"\'\t=HYPERLINK(""bad"")"');
});
