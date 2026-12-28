#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { nestedNpmEnv, repoRoot, resolveNpmCommand } from './dev-utils.mjs';

const exceptionsFile = 'scripts/audit-exceptions.json';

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
      });
    }
  }

  if (packages.length > 0 && advisories.size === 0) {
    throw new Error('npm audit reported vulnerable packages without naming an advisory');
  }
  return [...advisories.values()];
}

export function validateExceptions(exceptions) {
  if (!Array.isArray(exceptions)) throw new Error(`${exceptionsFile} must contain an array`);

  exceptions.forEach((exception, index) => {
    const missing = ['id', 'reason', 'approvedOn'].filter(
      (field) => typeof exception?.[field] !== 'string' || exception[field].trim() === '',
    );
    if (missing.length > 0) {
      const name = exception?.id ? `"${exception.id}"` : `number ${index + 1}`;
      throw new Error(`Exception ${name} in ${exceptionsFile} is missing: ${missing.join(', ')}`);
    }
  });
}

/** Compare a report with the approved exceptions. An exception covers only the advisory it names. */
export function evaluateAudit(report, exceptions) {
  validateExceptions(exceptions);
  const advisories = collectAdvisories(report);
  const approvedIds = new Set(exceptions.map(({ id }) => id));
  const reportedIds = new Set(advisories.map(({ id }) => id));
  return {
    unapproved: advisories.filter(({ id }) => !approvedIds.has(id)),
    approved: advisories.filter(({ id }) => approvedIds.has(id)),
    unusedExceptions: exceptions.filter(({ id }) => !reportedIds.has(id)),
  };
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
  for (const { id, packageName, severity } of approved) {
    console.log(`Approved exception: ${severity} ${packageName} ${id}`);
  }

  if (unapproved.length === 0) {
    console.log('npm audit: no unapproved findings');
    return 0;
  }

  console.error(`npm audit: ${unapproved.length} unapproved finding(s)`);
  for (const { id, packageName, severity, title } of unapproved) {
    console.error(`  ${severity} ${packageName} ${id}: ${title}`);
  }
  console.error('');
  console.error('Fix them by updating or overriding the package.');
  console.error(`Add an exception to ${exceptionsFile} only after the maintainer approves that advisory.`);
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
