# Deploying the documentation site

Public address: https://3d-engine.yoplayground.com

Every push to `main` starts the GitHub Actions workflow [Deploy to Pi](../.github/workflows/deploy.yml). It runs on the Raspberry Pi's own runner, builds a Docker image from `site/`, and restarts the site. 3D-map is deployed the same way.

```
push to main -> GitHub Actions -> runner on the Pi -> docker build -> health check -> live
                                                        | fails          | fails
                                                  old site stays    previous image restored
```

The build fails if a page has a broken link.

## What is set up on the Pi

- Runner `pi5-3d-engine` in `~/actions-runner-3d-engine`, installed as a systemd service. It updates itself.
- Container `3d-engine-web` on `127.0.0.1:8096`.
- The Cloudflare tunnel sends `3d-engine.yoplayground.com` to `http://localhost:8096` (`/etc/cloudflared/config.yml`).

## Safety: this repo is public

A pull request from a stranger must never run on the Pi.

- GitHub is set to require approval for workflow runs from all external contributors (Settings > Actions > General). Keep it that way.
- Do not approve a run from a fork before reading its changes, including those under `.github/`.
- Pull requests are checked by `check.yml`, `package-check.yml` and `site-check.yml` on GitHub's own machines. Do not add a `pull_request` trigger to a workflow that uses the self-hosted runner.

## Day to day

| Task | How |
|---|---|
| Deploy again without a new commit | `gh workflow run "Deploy to Pi"`, or the Run workflow button on GitHub |
| See the last deploys | `gh run list --workflow "Deploy to Pi"` |
| Check the runner | `systemctl status 'actions.runner.kritnambutt-3D-engine.*'` |
