#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { nestedNpmEnv, repoRoot, resolveNpmCommand } from './dev-utils.mjs';

const exceptionsFile = 'scripts/audit-exceptions.json';

/** How long an approved exception counts, so that none is forgotten. */
export const EXCEPTION_DAYS = 30;
const MS_PER_DAY = 86_400_000;

/** A `YYYY-MM-DD` calendar date as a day number, or null when it is none. */
function dayNumber(date) {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(`${date}T00:00:00Z`) : Number.NaN;
  // Date.parse rolls 2027-02-30 over in some engines and rejects it in others.
  return !Number.isNaN(time) && dayText(time / MS_PER_DAY) === date ? time / MS_PER_DAY : null;
}

function dayText(day) {
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
}

/** List every advisory in an `npm audit --json` report, one entry per advisory and package. */
export function collectAdvisories(report) {
  // npm exits with 1 both for findings and for a failed request. Only a real
  // result has `vulnerabilities`, so its absence must never read as clean.
  if (!report?.vulnerabilities || typeof report.vulnerabilities !== 'object') {
    const detail = report?.message || report?.error?.summary;
    throw new Error(`npm audit did not return a result${detail ? `: ${detail}` : ''}`);
  }

  const packages = Object.values(report.vulnerabilities);
  const advisories = new Map();
  for (const { via } of packages) {
    for (const entry of via) {
      // A string names another listed package that carries the advisory itself.
      if (typeof entry === 'string') continue;
      const id = entry.url?.match(/GHSA-[\w-]+/)?.[0] ?? String(entry.source);
      advisories.set(`${id} ${entry.name}`, {
        id,
        packageName: entry.name,
        severity: entry.severity,
        title: entry.title,
        // Only `true` is a fix within the declared ranges. npm describes a downgrade or a breaking update as an object.
        fixAvailable: report.vulnerabilities[entry.name]?.fixAvailable === true,
      });
    }
  }

  if (packages.length > 0 && advisories.size === 0) {
    throw new Error('npm audit reported vulnerable packages without naming an advisory');
  }
  return [...advisories.values()];
}

export function validateExceptions(exceptions, today) {
  if (!Array.isArray(exceptions)) throw new Error(`${exceptionsFile} must contain an array`);

  exceptions.forEach((exception, index) => {
    const missing = ['id', 'reason', 'approvedOn'].filter(
      (field) => typeof exception?.[field] !== 'string' || exception[field].trim() === '',
    );
    if (missing.length > 0) {
      const name = exception?.id ? `"${exception.id}"` : `number ${index + 1}`;
      throw new Error(`Exception ${name} in ${exceptionsFile} is missing: ${missing.join(', ')}`);
    }

    // CI runs in UTC, so the maintainer's date can be a day ahead. Any later date would only postpone the end.
    const approved = dayNumber(exception.approvedOn);
    if (approved === null || approved > dayNumber(today) + 1) {
      throw new Error(`Exception "${exception.id}" in ${exceptionsFile} has no usable approval date: ${exception.approvedOn}`);
    }
  });
}

/**
 * Compare a report with the approved exceptions. An exception covers only the
 * advisory it names. It ends when a fix can be installed, or after
 * `EXCEPTION_DAYS`, and a finding whose exception ended counts as unapproved.
 */
export function evaluateAudit(report, exceptions, today = new Date().toISOString().slice(0, 10)) {
  validateExceptions(exceptions, today);
  const lastDays = new Map(exceptions.map(({ id, approvedOn }) => [id, dayNumber(approvedOn) + EXCEPTION_DAYS]));
  const unapproved = [];
  const approved = [];

  const advisories = collectAdvisories(report);
  for (const { fixAvailable, ...advisory } of advisories) {
    const lastDay = lastDays.get(advisory.id);
    if (lastDay === undefined) {
      unapproved.push(advisory);
    } else if (fixAvailable) {
      unapproved.push({ ...advisory, ended: 'a fix is available' });
    } else if (dayNumber(today) > lastDay) {
      unapproved.push({ ...advisory, ended: `it was valid until ${dayText(lastDay)}` });
    } else {
      approved.push({ ...advisory, validUntil: dayText(lastDay) });
    }
  }

  const reportedIds = new Set(advisories.map(({ id }) => id));
  return { unapproved, approved, unusedExceptions: exceptions.filter(({ id }) => !reportedIds.has(id)) };
}

function runNpmAudit() {
  const npm = resolveNpmCommand(['audit', '--json', '--include=dev']);
  const result = spawnSync(npm.command, npm.args, {
    cwd: repoRoot,
    shell: npm.shell,
    env: nestedNpmEnv(),
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  if (result.error) throw new Error(`Failed to run npm audit: ${result.error.message}`);
  try {
    return JSON.parse(result.stdout);
  } catch {
    throw new Error(`npm audit did not return JSON\n${result.stderr.trim()}`);
  }
}

async function main() {
  const exceptions = JSON.parse(await readFile(join(repoRoot, exceptionsFile), 'utf8'));
  const { unapproved, approved, unusedExceptions } = evaluateAudit(runNpmAudit(), exceptions);

  for (const { id } of unusedExceptions) {
    console.log(`Exception ${id} matches no finding and can be removed from ${exceptionsFile}`);
  }
  for (const { id, packageName, severity, validUntil } of approved) {
    console.log(`Approved exception until ${validUntil}: ${severity} ${packageName} ${id}`);
  }

  if (unapproved.length === 0) {
    console.log('npm audit: no unapproved findings');
    return 0;
  }

  console.error(`npm audit: ${unapproved.length} unapproved finding(s)`);
  for (const { id, packageName, severity, title, ended } of unapproved) {
    console.error(`  ${severity} ${packageName} ${id}: ${title}`);
    if (ended) console.error(`    Its exception ended: ${ended}.`);
  }
  console.error('');
  console.error('Fix them by updating or overriding the package. Where a fix is available, `npm audit fix` installs it.');
  console.error(`Add or renew an exception in ${exceptionsFile} only after the maintainer approves that advisory.`);
  return 1;
}

const isMain = process.argv[1] ? import.meta.url === pathToFileURL(process.argv[1]).href : false;

if (isMain) {
  try {
    process.exitCode = await main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
