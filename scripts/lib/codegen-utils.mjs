#!/usr/bin/env node
/**
 * Shared utilities for codegen scripts (glass-engine.mjs, material-tokens.mjs).
 *
 * Extracted to avoid copy-paste drift: all three functions are used verbatim
 * in both generators; a single source ensures a Biome flag change or
 * writeIfChanged error-handling update lands once.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * Pipe content through Biome's stdin formatter so generated artefacts match
 * repo style. Biome picks the parser from `--stdin-file-path` extension; the
 * path is not opened — only its suffix matters.
 *
 * @param {string} content
 * @param {string} stdinFilePath
 * @param {string} cwd - repo root (passed to execFileSync so pnpm resolves correctly)
 * @returns {string}
 */
export function biomeFormat(content, stdinFilePath, cwd) {
  return execFileSync(
    'pnpm',
    ['exec', 'biome', 'format', `--stdin-file-path=${stdinFilePath}`],
    {
      cwd,
      input: content,
      stdio: ['pipe', 'pipe', 'inherit'],
      encoding: 'utf8',
    },
  );
}

/** @param {string} filePath */
export function ensureDirFor(filePath) {
  mkdirSync(dirname(filePath), { recursive: true });
}

/**
 * Write `content` to `filePath` only when the content differs from what is
 * already on disk. Returns true if the file was written, false if unchanged.
 *
 * @param {string} filePath
 * @param {string} content
 * @returns {boolean}
 */
export function writeIfChanged(filePath, content) {
  if (existsSync(filePath) && readFileSync(filePath, 'utf8') === content) {
    return false;
  }
  ensureDirFor(filePath);
  writeFileSync(filePath, content);
  return true;
}
