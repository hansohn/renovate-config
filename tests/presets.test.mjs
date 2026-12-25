// Checks the presets with Renovate's own preset resolver and rule engine.
// These are internal Renovate modules, so a Renovate update can move them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const dist = new URL('../node_modules/renovate/dist/', import.meta.url);
const load = (path) => import(new URL(path, dist));

const { init } = await load('logger/index.js');
await init();
const { resolveConfigPresets } = await load('config/presets/index.js');
const { mergeChildConfig } = await load('config/utils.js');
const { applyPackageRules } = await load('util/package-rules/index.js');

const resolve = async (name) => {
  const url = new URL(`../${name}.json`, import.meta.url);
  const resolved = await resolveConfigPresets(JSON.parse(readFileSync(url)));
  return resolved.config ?? resolved;
};

const base = await resolve('default');
const terraform = await resolve('terraform');
const automerge = mergeChildConfig(base, await resolve('automerge'));

const decide = async (config, [datasource, packageName, updateType, version]) => {
  const result = await applyPackageRules({
    ...config,
    datasource,
    packageName,
    depName: packageName,
    updateType,
    currentVersion: version,
    currentValue: version,
  });
  return {
    automerge: result.automerge ?? false,
    age: result.minimumReleaseAge ?? null,
  };
};

// [datasource, package, update type, current version], automerge, release age
const automergeCases = [
  [['pypi', 'yamllint', 'minor', '1.35.0'], true, '14 days'],
  [['npm', 'eslint', 'minor', '9.0.0'], true, '14 days'],
  [['go', 'github.com/gdamore/tcell/v2', 'minor', 'v2.8.1'], true, '14 days'],
  [['go', 'github.com/rivo/tview', 'minor', 'v0.42.0'], false, '3 days'],
  [['github-releases', 'rhysd/actionlint', 'patch', '1.7.1'], true, '14 days'],
  [['github-tags', 'actions/checkout', 'minor', 'v7.0.1'], true, '14 days'],
  [['docker', 'hansohn/terraform', 'minor', '1.17.3'], true, '14 days'],
  [['docker', 'python', 'patch', '3.12.1'], true, '14 days'],
  [['docker', 'debian', 'digest', '12.5'], true, '14 days'],
  [['github-tags', 'actions/checkout', 'pinDigest', 'v7.0.1'], true, null],
  [['npm', 'eslint', 'pin', '9.0.0'], true, null],
  [['docker', 'python', 'minor', '3.12.1'], false, '14 days'],
  [['docker', 'golang', 'minor', '1.24.1'], false, '14 days'],
  [['github-tags', 'actions/checkout', 'digest', 'v7.0.1'], false, null],
  [['github-tags', 'actions/checkout', 'major', 'v7.0.1'], false, '3 days'],
  [['github-releases', 'terraform-linters/tflint', 'minor', 'v0.66.0'], false, '3 days'],
  [['pypi', 'ruff', 'patch', '0.4.0'], false, '3 days'],
  [['terraform-provider', 'hashicorp/aws', 'major', '5.0.0'], false, null],
  [['docker', 'ghcr.io/a/b', 'minor', '1.2.3'], false, null],
  [['docker', 'quay.io/a/b', 'digest', '1.2.3'], false, null],
  [['docker', 'gcr.io/a/b/c', 'patch', '1.2.3'], false, null],
];

for (const [update, merge, age] of automergeCases) {
  test(`automerge preset: ${update.join(' ')}`, async () => {
    assert.deepEqual(await decide(automerge, update), { automerge: merge, age });
  });
}

test('base preset never automerges', async () => {
  for (const [update] of automergeCases) {
    assert.equal((await decide(base, update)).automerge, false, update.join(' '));
  }
});

test('base preset waits 3 days for npm, PyPI, Go and GitHub releases', async () => {
  for (const datasource of ['npm', 'pypi', 'go', 'golang-version', 'github-releases', 'github-tags']) {
    const { age } = await decide(base, [datasource, 'x', 'minor', '1.0.0']);
    assert.equal(age, '3 days', datasource);
  }
});

test('security fixes and platform merges stay off in the automerge preset', () => {
  assert.equal(automerge.vulnerabilityAlerts.automerge, false);
  assert.equal(automerge.platformAutomerge, false);
});

test('a repo label replaces the base label', () => {
  assert.deepEqual(base.labels, ['dependencies']);
  const repo = mergeChildConfig(base, { labels: ['auto-update'] });
  assert.deepEqual(repo.labels, ['auto-update']);
});

test('base preset turns on pre-commit and go mod tidy', () => {
  assert.equal(base['pre-commit'].enabled, true);
  assert.ok(base.postUpdateOptions.includes('gomodTidy'));
});

test('terraform preset skips generated and example code', () => {
  assert.deepEqual(terraform.terraform.ignorePaths, ['**/context.tf', 'examples/**']);
});
