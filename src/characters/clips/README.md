# Motion clips

These clips are converted from the example motions in [NVIDIA Kimodo](https://github.com/nv-tlabs/kimodo), © 2026 NVIDIA, licensed under Apache-2.0 (see `LICENSE` in this folder). The `from` field of each file names its source and prompt.

Changes from the originals: only the joint rotations, hip path and foot contacts are kept, rounded and packed by `tools/kimodo.mjs`.

`run.js` is one running step of `leap.json` (frames 47 to 58), mirrored into a loop by `tools/kimodo-loop.mjs`.
