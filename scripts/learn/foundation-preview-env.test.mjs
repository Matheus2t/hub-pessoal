import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const isLearnFoundationBranchPreview = require('./foundation-preview-env.cjs');

test('only the Learn foundation branch in Vercel Preview receives the curriculum preview', () => {
  const base = {
    VERCEL: '1',
    VERCEL_ENV: 'preview',
    VERCEL_GIT_COMMIT_REF: 'codex/learn-foundation-20261210',
  };
  assert.equal(isLearnFoundationBranchPreview(base), true);
  assert.equal(isLearnFoundationBranchPreview({ ...base, VERCEL_ENV: 'production' }), false);
  assert.equal(isLearnFoundationBranchPreview({ ...base, VERCEL_GIT_COMMIT_REF: 'main' }), false);
  assert.equal(isLearnFoundationBranchPreview({ ...base, VERCEL_GIT_COMMIT_REF: 'codex/another-branch' }), false);
  assert.equal(isLearnFoundationBranchPreview({ ...base, VERCEL: undefined }), false);
});