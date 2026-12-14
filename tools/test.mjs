import assert from 'node:assert/strict';
import { nextVersion } from './bump.mjs';
import { isNewer } from '../js/updater.js';

assert.equal(nextVersion('v0.0.1'), 'v0.0.2');
assert.equal(nextVersion('v0.0.9'), 'v0.1.0');
assert.equal(nextVersion('v0.9.9'), 'v1.0.0');
assert.equal(nextVersion('v1.2.9'), 'v1.3.0');
assert.equal(isNewer('v0.1.0', 'v0.0.9'), true);
assert.equal(isNewer('v0.0.1', 'v0.0.1'), false);
assert.equal(isNewer('v0.0.1', 'v0.1.0'), false);
assert.equal(isNewer('v1.0.0', 'v0.9.9'), true);
console.log('ok');
