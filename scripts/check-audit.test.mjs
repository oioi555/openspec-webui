import assert from 'node:assert/strict';
import test from 'node:test';

import { evaluateAudit } from './check-audit.mjs';

const advisory = (name, id, severity = 'high') => ({
  source: 1,
  name,
  title: `${name} problem`,
  url: `https://github.com/advisories/${id}`,
  severity,
});
const report = (vulnerabilities) => ({ auditReportVersion: 2, vulnerabilities });
const exception = (id, extra = {}) => ({ id, reason: 'No fix yet', approvedOn: '2026-01-31', ...extra });

const tarA = advisory('tar', 'GHSA-aaaa-aaaa-aaaa');
const tarB = advisory('tar', 'GHSA-bbbb-bbbb-bbbb');

test('a report without findings passes', () => {
  assert.deepEqual(evaluateAudit(report({}), []), { unapproved: [], approved: [], unusedExceptions: [] });
});

test('an unapproved advisory is reported once with its package and severity', () => {
  const result = evaluateAudit(
    report({ tar: { via: [tarA] }, pacote: { via: ['tar'] }, other: { via: [tarA] } }),
    [],
  );
  assert.deepEqual(result.unapproved, [
    { id: 'GHSA-aaaa-aaaa-aaaa', packageName: 'tar', severity: 'high', title: 'tar problem' },
  ]);
});

test('an approved advisory passes', () => {
  const result = evaluateAudit(report({ tar: { via: [tarA] } }), [exception('GHSA-aaaa-aaaa-aaaa')]);
  assert.deepEqual(result.unapproved, []);
  assert.deepEqual(result.approved.map(({ id }) => id), ['GHSA-aaaa-aaaa-aaaa']);
});

test('a new advisory for a package with an exception still fails', () => {
  const result = evaluateAudit(report({ tar: { via: [tarA, tarB] } }), [exception('GHSA-aaaa-aaaa-aaaa')]);
  assert.deepEqual(result.unapproved.map(({ id }) => id), ['GHSA-bbbb-bbbb-bbbb']);
});

test('an incomplete exception fails and is named', () => {
  const evaluate = (entry) => () => evaluateAudit(report({}), [entry]);
  assert.throws(evaluate(exception('GHSA-aaaa-aaaa-aaaa', { reason: ' ' })), /"GHSA-aaaa-aaaa-aaaa".*missing: reason/);
  assert.throws(evaluate(exception('GHSA-aaaa-aaaa-aaaa', { approvedOn: undefined })), /missing: approvedOn/);
  assert.throws(evaluate({ reason: 'No fix yet', approvedOn: '2026-01-31' }), /number 1.*missing: id/);
  assert.throws(() => evaluateAudit(report({}), {}), /must contain an array/);
});

test('an unused exception passes and is reported', () => {
  const result = evaluateAudit(report({}), [exception('GHSA-aaaa-aaaa-aaaa')]);
  assert.deepEqual(result.unapproved, []);
  assert.deepEqual(result.unusedExceptions.map(({ id }) => id), ['GHSA-aaaa-aaaa-aaaa']);
});

test('a failed audit is never a clean result', () => {
  assert.throws(() => evaluateAudit({ message: 'connect ECONNREFUSED', error: {} }, []), /did not return a result: connect ECONNREFUSED/);
  assert.throws(() => evaluateAudit({ error: { code: 'EUSAGE', summary: 'Bad option' } }, []), /did not return a result: Bad option/);
  assert.throws(() => evaluateAudit(null, []), /did not return a result/);
  assert.throws(() => evaluateAudit(report({ tar: { via: ['pacote'] } }), []), /without naming an advisory/);
});
