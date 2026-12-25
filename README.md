<div align="center">
  <!-- Logo (optional): uncomment and add images under .github/assets/ -->
  <!--
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="renovate-config" src=".github/assets/logo-light.svg" width="120">
  </picture>
  -->
  <h1>renovate-config</h1>
  <p>Shareable Renovate config presets for Docker, Terraform and GitHub Actions repositories.</p>
  <p>
    <!-- CI -->
    <a href="https://github.com/hansohn/renovate-config/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/hansohn/renovate-config/ci.yml?branch=main&label=CI&style=for-the-badge"></a>
    <!-- Tag -->
    <a href="https://github.com/hansohn/renovate-config/tags"><img alt="Tag" src="https://img.shields.io/github/v/tag/hansohn/renovate-config?sort=semver&style=for-the-badge"></a>
    <!-- License -->
    <a href="LICENSE"><img alt="License" src="https://img.shields.io/github/license/hansohn/renovate-config?style=for-the-badge"></a>
  </p>
  <p>
    <a href="#quick-start">Quick Start</a> •
    <a href="#usage">Usage</a> •
    <a href="#development">Development</a> •
    <a href="#contributing">Contributing</a>
  </p>
</div>

## Overview

Shared [Renovate](https://docs.renovatebot.com/) presets for `hansohn`
repositories. Each repo extends the presets it needs, so an update policy
changes in one place.

## Highlights

- **Maintainer best practices** // Builds on `config:best-practices`, which pins image and action digests and flags abandoned packages
- **Annotated versions** // Updates `_VERSION` values marked with a `# renovate:` comment in Dockerfiles, Makefiles and workflows
- **Release-age wait** // Holds npm, PyPI, Go and GitHub releases for 3 days, so bad releases can surface first
- **Cautious automerge** // Opt-in, waits 14 days, and leaves risky updates for review
- **Security alerts** // Raises fixes for known vulnerabilities without waiting for the weekly schedule
- **Tested in CI** // Presets pass the strict config validator and tests that run Renovate's own rule engine

## Prerequisites

To use the presets:

- The [Mend Renovate app](https://github.com/apps/renovate), or a self-hosted Renovate

To develop them:

- Make
- Git
- [yamllint](https://yamllint.readthedocs.io/)
- [actionlint](https://github.com/rhysd/actionlint)
- [zizmor](https://docs.zizmor.sh/)
- [Node.js](https://nodejs.org/) 24.22.3 or later, for `renovate-config-validator`

## Quick Start

Add this `renovate.json` to a repository:

```json
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": [
    "github>hansohn/renovate-config"
  ],
  "enabledManagers": [
    "github-actions",
    "custom.regex"
  ]
}
```

## Usage

| Preset | Extend with | Purpose |
| ------ | ----------- | ------- |
| `default.json` | `github>hansohn/renovate-config` | Base for every repo |
| `terraform.json` | `github>hansohn/renovate-config:terraform` | Keeps version ranges, skips `context.tf` and `examples/` |
| `automerge.json` | `github>hansohn/renovate-config:automerge` | Automerges low-risk updates |

List `automerge` last. Later rules win, and its 14-day wait must override the
3-day wait in the base preset.

### Base preset

`default.json` extends `config:best-practices` and adds:

- A weekly schedule, semantic commits and the `dependencies` label. A repo that sets `labels` replaces that label.
- A 3-day wait for PyPI packages, Go modules and toolchains, and GitHub releases and tags, which include Actions. npm already has one. Go modules pinned to an untagged commit can skip the wait.
- Updates for annotated versions, pre-commit hooks and `go mod tidy`.

A repo with an `enabledManagers` list gets only the managers on that list, so
add `pre-commit`, `gomod` or `custom.regex` where the repo needs them.

### Automerge policy

| Update | Action |
| ------ | ------ |
| Minor and patch, version 1.0 or later | Automerge 14 days after release |
| Version pins and new digest pins | Automerge |
| Docker Hub image digests | Automerge after 14 days |
| Minor versions of Go, PHP, Python and Ruby | Review |
| Major versions and `0.x` versions | Review |
| Changed GitHub Action digests | Review, because a moved tag can pass the age check |
| Images from other registries, such as GHCR | Review, because Renovate gets no release date |
| Security fixes | Review, raised at once |

> [!IMPORTANT]
> Use `automerge` only where a real build or test runs on every pull request.
> Renovate merges when the checks it sees pass, and `pr-title` alone counts as
> a check. Do not use it for repos that deploy live infrastructure.

The preset turns off `platformAutomerge`, because GitHub can merge a failing
pull request in a repo without required status checks.

### Annotated versions

Put a comment above any variable that ends in `_VERSION`:

```dockerfile
# renovate: datasource=github-releases depName=hashicorp/terraform extractVersion=^v(?<version>.+)$
ARG TERRAFORM_VERSION=1.17.3
```

This works in Dockerfiles, Makefiles and GitHub workflows.

### Move an existing repo

1. Replace the `extends` list with the presets above.
2. Remove `customManagers` that only match `# renovate:` comments. The base preset covers them.
3. Keep `enabledManagers`, `packageRules` and other settings that are specific to the repo.

> [!WARNING]
> Do not enable the `dockerfile` manager when an `ARG` sets both a `FROM` tag
> and a `# renovate:` version. Renovate adds the digest to the `ARG`, which
> breaks other uses of that value.

### Pin a release

Repos follow the default branch, so a change reaches all of them on the next
run. To control that, extend a tag: `github>hansohn/renovate-config#v1.0.0`.

### Files

| Path | Purpose |
| ---- | ------- |
| `default.json`, `terraform.json`, `automerge.json` | Shared presets |
| `tests/` | Preset tests |
| `renovate.json` | Renovate config for this repo |
| `package.json`, `package-lock.json` | Pinned Renovate version for validation |
| `.github/` | Code owners, release-note categories |
| `.github/workflows/` | `ci` lints the repo; `pr-title` checks Conventional Commit PR titles |
| `Makefile`, `Makefile.helpers` | Project targets and the `help` target |
| `.editorconfig`, `.gitattributes`, `.yamllint` | Editor, Git and YAML lint settings |

## Development

```bash
npm ci       # install the Renovate validator
make help    # list targets
make lint    # run yamllint, actionlint, zizmor and the Renovate validator
make test    # test the preset rules
```

> [!TIP]
> Add a `## Help text` comment above a target to list it in `make help`.

## Security

To report a vulnerability, see the [Security Policy](https://github.com/hansohn/.github/blob/HEAD/SECURITY.md).
Do not open a public issue.

## Contributing

Contributions are welcome. See the [Contributing Guide](https://github.com/hansohn/.github/blob/HEAD/CONTRIBUTING.md)
for the full workflow.

- Report bugs via [Bug Reports](https://github.com/hansohn/renovate-config/issues/new?template=bug-report.yml)
- Request features via [Feature Requests](https://github.com/hansohn/renovate-config/issues/new?template=feature-request.yml)
- Ask for help via [Support Requests](https://github.com/hansohn/renovate-config/issues/new?template=support-request.yml)
- Follow the [Code of Conduct](https://github.com/hansohn/.github/blob/HEAD/CODE_OF_CONDUCT.md)

## License

MIT. See [LICENSE](LICENSE).
