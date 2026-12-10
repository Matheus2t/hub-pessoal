'use strict';

const LEARN_FOUNDATION_BRANCH = 'codex/learn-foundation-20261210';

function isLearnFoundationBranchPreview(env = process.env) {
  return env.VERCEL === '1' &&
    env.VERCEL_ENV === 'preview' &&
    env.VERCEL_GIT_COMMIT_REF === LEARN_FOUNDATION_BRANCH;
}

module.exports = isLearnFoundationBranchPreview;