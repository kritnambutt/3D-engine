# Docs site design

**Why:** let people see what is in 3D-engine and use it without cloning the repo.
**What:** a documentation site at https://3d-engine.yoplayground.com, updated by GitHub Actions on every push to `main`.

## Decisions
- Look: Astro Starlight, the same theme family as Vehicle Fundamentals. Sidebar, page contents, Ctrl K search, light and dark. All text is our own.
- Language: English first, with a Thai switch. `docs/*.md` stay the only source of the Thai reference pages.
- Pages: introduction, install, first scene, 3D library (the real viewer), assets, vehicles, car detail files, commands, accuracy, credits, support.
- Support page: star, report a problem, share. No payment button until there is a link for it.
- The site lives in `site/` with its own lockfile, so installing the engine never installs Astro.
- Pull requests are built on GitHub's machines only. They never run on the Pi.
- A failed build or health check leaves the previous version online. The 2-minute car check is not part of the deploy.

## Approaches
| Way | Trade-off |
|---|---|
| **Raspberry Pi + Cloudflare tunnel (chosen)** | Same upkeep as 3D-map. Offline when the Pi is. Needs approval rules for outside contributors |
| GitHub Pages + custom domain | No runner at home, but DNS by hand and a second way of hosting |
| Publish only the library page | Simplest, but no documentation |

## Not included
Payments, analytics, versioned docs, translating the viewer.
