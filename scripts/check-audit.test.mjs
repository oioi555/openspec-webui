import assert from 'node:assert/strict';
import test from 'node:test';

import { evaluateAudit as evaluate, EXCEPTION_DAYS } from './check-audit.mjs';

const advisory = (name, id, severity = 'high') => ({
  source: 1,
  name,
  title: `${name} problem`,
  url: `https://github.com/advisories/${id}`,
  severity,
});
const report = (vulnerabilities) => ({ auditReportVersion: 2, vulnerabilities });
const exception = (id, extra = {}) => ({ id, reason: 'No fix yet', approvedOn: '2026-01-31', ...extra });

/** Evaluate ten days after the approval date used in `exception()`. */
const evaluateAudit = (audit, exceptions, today = '2026-02-10') => evaluate(audit, exceptions, today);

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
  const withEntry = (entry) => () => evaluateAudit(report({}), [entry]);
  assert.throws(withEntry(exception('GHSA-aaaa-aaaa-aaaa', { reason: ' ' })), /"GHSA-aaaa-aaaa-aaaa".*missing: reason/);
  assert.throws(withEntry(exception('GHSA-aaaa-aaaa-aaaa', { approvedOn: undefined })), /missing: approvedOn/);
  assert.throws(withEntry({ reason: 'No fix yet', approvedOn: '2026-01-31' }), /number 1.*missing: id/);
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

test('an exception ends when npm can install a fix, and only then', () => {
  const evaluateFix = (fixAvailable) =>
    evaluateAudit(report({ tar: { via: [tarA], fixAvailable } }), [exception('GHSA-aaaa-aaaa-aaaa')]);

  const fixed = evaluateFix(true);
  assert.deepEqual(fixed.approved, []);
  assert.equal(fixed.unapproved[0].id, 'GHSA-aaaa-aaaa-aaaa');
  assert.match(fixed.unapproved[0].ended, /fix is available/);

  // npm names a downgrade or a breaking update this way.
  for (const other of [false, { name: 'pacote', version: '1.0.0', isSemVerMajor: true }]) {
    assert.deepEqual(evaluateFix(other).unapproved, []);
  }
});

test('a fix for another package does not end an exception', () => {
  const result = evaluateAudit(
    report({ tar: { via: [tarA], fixAvailable: false }, pacote: { via: ['tar'], fixAvailable: true } }),
    [exception('GHSA-aaaa-aaaa-aaaa')],
  );
  assert.deepEqual(result.unapproved, []);
});

test('an exception counts for 30 days and can be approved again', () => {
  assert.equal(EXCEPTION_DAYS, 30);
  const audit = report({ glob: { via: [advisory('glob', 'GHSA-aaaa-aaaa-aaaa')], fixAvailable: false } });
  const on = (today, approvedOn = '2027-01-02') =>
    evaluateAudit(audit, [exception('GHSA-aaaa-aaaa-aaaa', { approvedOn })], today);

  assert.deepEqual(on('2027-02-01').approved.map(({ validUntil }) => validUntil), ['2027-02-01']);
  assert.deepEqual(on('2027-02-01').unapproved, []);
  assert.match(on('2027-02-02').unapproved[0].ended, /2027-02-01/);
  assert.deepEqual(on('2027-02-02', '2027-02-02').unapproved, []);
});

test('an approval date must be a calendar date that is not ahead by more than a day', () => {
  const withDate = (approvedOn) => () =>
    evaluateAudit(report({}), [exception('GHSA-aaaa-aaaa-aaaa', { approvedOn })], '2027-01-01');
  // CI in UTC on 1 January, approved on 2 January in Japan.
  assert.doesNotThrow(withDate('2027-01-02'));
  for (const date of ['2027-01-03', '2030-01-01', '2026-02-30', 'January 2', '2026-1-2']) {
    assert.throws(withDate(date), /"GHSA-aaaa-aaaa-aaaa".*no usable approval date/, date);
  }
});
