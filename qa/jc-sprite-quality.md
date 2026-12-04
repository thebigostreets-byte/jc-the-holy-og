# JC sprite quality audit

The v6 runtime atlas tier preserves the existing photographic character, outfit, pose ordering, and transparent cutouts. It is compiled from the lossless PNG source sheets at 384 pixels per padded cell and WebP quality 0.98. This is 2.25 times the cell pixels of the previous desktop 256 tier and four times the 192 tier. This retains more source detail; it does not invent detail beyond the originals.

`jc-detail-atlases.json` is the machine-readable output list with dimensions, counts, and decoded-image verification. Add every `assets[].file` to the public asset manifest. Total: nine files, 122 authored frame slots, approximately 4.37 MB compressed.

| Group | Front slots | Rear slots | Runtime tier |
| --- | --- | --- | --- |
| Actions | 0–13 | 0–13 | 384 v6 |
| Flight | 14–22 | 14–22 | 384 v6 |
| Walking/running | 23–38 | 23–38 | 384 v6 |
| Weapons | 39–54 | 39–54 | 384 v6 |
| Combat | Articulated character fallback | 55–66 | Rear 384 v6 |
| Four-direction reference rig atlases | Existing 67-frame data per direction | Existing 67-frame data per direction | Withheld by existing visual rejection |
| Legacy individual poses | 0–38 | Existing fallback behavior | Load only on demand; retain up to 1024px of original detail |

The four `jc-reference-*-v5.json` atlases explicitly have `validation.runtimeApproved:false` because of clipped silhouettes, neighboring pose fragments, and backdrop contamination. Their rejection remains intact; they are not promoted to production. The articulated character remains the correct fallback for unapproved directions and front combat. No 3D rig or gameplay pose mappings were changed.

The high-detail compiler recovers 12% above and below non-flight source rows before connected-component isolation. This fixes the visibly clipped shoes in the first two front locomotion rows. Flight retains its wider existing extraction margins. Padding remains six pixels at the foot with at least four clear pixels on all edges. Compilation, component isolation, and WebP encoding happen once during authoring, never during gameplay. Runtime loads sequentially with asynchronous image decoding.

Validation: `node scripts/compile-jc-detail.mjs` opens a local headless browser, compiles the PNG originals, then loads all nine files through the real `loadMaskedPoseSheets` runtime loader. It checks dimensions, every one of the 122 nonempty silhouettes, and all four atlas borders for safe padding. The async atlas callback is awaited so the final output is not dropped. Representative front locomotion, rear combat, and rear flight sheets were visually inspected; full shoes, hands, and detached halos are present. `node tests/rig-sprite-deadline.mjs` also passes.

Recommended gameplay wiring: pass `cell:384` for both JC flight and optional action loaders. Retain the rejected-rig guard regardless of `maxCell`. Legacy `cleanPoseImage` may use `maxDimension:1024`; it already clamps to original dimensions and only loads a legacy frame on demand. Serialize optional artwork loading to avoid concurrent image decoding bursts. Real-device GPU and animation QA remain necessary; the asset check does not establish FPS or approve the rejected reference atlases.
