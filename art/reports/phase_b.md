# Phase B — first production movement atlas, 2026-10-24

## Style gate decision — 2026-10-24

Pinz approved the 640×360 Aclaire V4 / Moss Slime / Thorn Beetle / four-tile style comparison. This clears the pre-Phase-C visual style gate. PR #7 remains a draft because Phase B production is still partial and the runtime integration items in section 4 belong to Claude. Phase C production will begin after this Phase B branch is integrated, following the agreed phase order.

## Review correction — idle motion, run proportions and idle_003 blink

Pinz reported head-only jitter in idle, a smaller head on entering run, and an unnatural blink. The previous idle builder applied row-weighted one-pixel offsets to the upper silhouette. Run studies independently fitted each full pose to a target height, so foot alignment alone did not ensure matching head proportions.

- Added `tools/art/build_player_idle_run_revision.py`. Idle now moves the entire upper body together vertically by one physical pixel, with fixed horizontal position and fixed feet. Six frames and 8fps remain unchanged.
- The initial run-size correction was reverted at Pinz's request. The four run frames now match the original production atlas byte-for-byte; idle and the improved blink remain in place.
- Pinz completed a manual edit of `idle_003`; its updated PNG is now the preserved source `art/concept/2026-10-24_aclaire_idle_003_user.png`. The build pipeline uses it for the fourth idle frame and regenerates the production atlas and review images from that file.
- Redrew the closed eyes for `idle_003` using built-in imagegen, then composited only the eye regions into the approved face and quantized to the existing palette. Mouth, head outline and hair remain from V4. Source: `art/concept/2026-10-24_aclaire_blink_revision_source.png`.
- New versioned studies, before/after blink comparison and an idle/run transition APNG are in `art/previews/phase_b/2026-10-24_idle_run_revision/`. Earlier approved study folders are untouched. Production frames and atlas incorporate the requested correction.
- Run frames were restored byte-for-byte from the original production packet (commit `1c94401`). Verification: asset validator PASS; 11 art tests PASS, including fixed idle horizontal eye position and hashes for the restored run frames. All soles remain on row 127. Browser review loads the real atlas at scale 0.5; level 1-1 was checked for movement and grounded return. Combat knockback occurred during a run sample, so that airborne screenshot is not evidence of a floor-anchor defect.
- No changes to game code, manifests/config, protected references or handoff specification. Existing integration notes below still apply. The style approval has since been granted as recorded above.

This delivery follows merged PR #5 and is based on main `6a78a06` (including Claude's player V4 integration, PR #6). It supersedes earlier status notes below. Full Phase B is not complete.

## 1. Files delivered

- `public/assets/sprites/player/player.png` + `player.json`: 1024x262 RGBA atlas, 18 untrimmed/unrotated frames, 2px padding, Phaser JSON Hash. Frames retain physical sourceSize and pivot (0.5, 1); image scale metadata is 1, while runtime handles density 2.
- `public/assets/animations.json`: idle 6 @ 8fps, run 4 @ 8fps, jump_up 2 @ 10fps, jump_peak 2 @ 10fps, fall 2 @ 10fps, land 2 @ 14fps. Only idle/run/fall loop in the game.
- `art/frames/player/`: the 18 individual physical frame PNGs, matching table 5.1 naming.
- `tools/art/build_player_movement_atlas.py`, `tools/art/pack_atlas.py`: reproducible normalization and packing. Existing approved studies and reference images remain unchanged.
- `art/previews/phase_b/2026-10-24_player_movement/`: six APNG motion loops, six nearest-neighbor review boards, and a 640x360 overview.
- `art/previews/phase_b/2026-10-24_player_movement_review.html`: Phaser atlas review at 640x360, scale 0.5, pause/flip/speed controls and the user's requested 16x46 body guide.
- `art/mockups/2026-10-24_aclaire_v4_world1_style_test.png`: pre-Phase-C 640x360 comparison. Aclaire remains 48x64 on screen; enemies and 16px tile samples are displayed at main's new world scale 1.5.
- `art/previews/phase_b/2026-10-24_world1_style_samples/`: two 32x32 enemy samples and four 16x16 tile samples, review only; they are NOT a production World 1 pack.
- Source sheets under `art/concept/2026-10-24_aclaire_movement_batch_source.png` and `2026-10-24_world1_style_samples_source.png`; generation method and prompts in `art/reports/2026-10-24_production_generation_prompts.md`.
- Metrics: `2026-10-24_player_movement_metrics.json`, `2026-10-24_world1_style_metrics.json` in this report directory.
- Validator now accepts the approved 192x128 physical attack contract. Fixed a pre-existing missing-animations check that ran before atlas discovery. Added packet coverage/packing/anchor tests under `tools/art/`.

## 2. Validation and visual results

- `tools/validate_assets.py`: **PASS, 0 errors, exit 0** using bundled Python 3.
- `python -m unittest discover -s tools/art -p 'test_*.py'`: **10 tests passed**. Includes all 18 frame names, counts/timing, lossless atlas extraction, untrimmed metadata, baseline, and unchanged opaque idle-seed pixels.
- All 18 physical frames: binary alpha, soles on row 127. Atlas union: exactly 247 approved V4 colors. Run is 128x128; all other delivered frames are 96x128.
- Horizontal eye-center range within each animation: idle 2.169 physical px (intentional breathing), run 0.574, jump_up 0.007, jump_peak 0.129, fall 0.721, land 0.254. These measurements are anchor diagnostics, not a guarantee of subjective animation quality.
- Phaser review loaded all six animations with no warning/error logs; pause and left-facing flip were checked. Sole baselines stay aligned. The four-key run remains deliberately sparse and should be judged visually by Pinz.
- Dev server: bundled `pnpm run dev --host 127.0.0.1 --port 5174` (same Vite dev script; npm not on PATH). After receiving PR #6, opened `/?lowres` for a 640x360 render, entered World Map -> level 1-1, moved right, jumped, observed fall and returned to idle. Screenshots show correctly sized V4 with soles meeting the floor, without persistent sinking/floating. This is a smoke check, not exhaustive collision/playthrough validation.
- Before PR #6 arrived, the old main rendered V4 oversized. That earlier result is superseded by the check above.
- Style test: Moss Slime 13 colors, Thorn Beetle 12; four tiles use 10/11/12/12 colors, union 19, all from master palette. This mockup is an art comparison, not an engine screenshot or a tile-seam acceptance pass.

## 3. Assumptions and production method

- Reused approved idle, four-frame run and two-frame jump-up sources. Idle frame 000 preserves every opaque seed pixel and alpha; invisible RGB is cleared. Blink colors outside the locked palette are mapped into it.
- Run receives a baseline translation, not a new redraw. Jump-up uses one shared 0.94 nearest-neighbor scale to retain the full ponytail while centering the face/body in a 96px-wide production frame. The old approved preview files are untouched.
- New peak/fall/land poses were generated together in one six-slot sheet using the built-in imagegen tool with approved idle/jump and owner character sheet references. One shared 0.25 nearest-neighbor scale is applied to all six new frames, then binary alpha, V4 palette mapping, common horizontal eye anchor and last-row sole placement. There is no individual fit-to-height resizing.
- APNG review loops intentionally repeat even non-looping game actions. Animation manifest retains their correct non-looping values.
- The pre-Phase-C sample sheet was generated with built-in imagegen from the existing enemy concept sheet, then normalized/quantized and composed using the project's Python/Pillow art workflow. No CLI image generation was used.

## 4. Remaining runtime/spec issues for Claude (no src changes made)

1. **Partial player atlas fallback is missing.** Preload only creates placeholders when the entire atlas fails. The 10 undelivered player animations therefore log missing frames: double_jump, cast, dash, glide, ground_slam, attack_1/2/3, hurt, dead. Please supply per-animation placeholder fallback before merging this partial production atlas for normal gameplay. The art request explicitly permits placeholders for those actions; the present code does not yet implement that behavior. Do not treat the successful movement smoke check as acceptance of those actions.
2. **animations.json overrides can be ignored.** In `PreloadScene.preload`, the `else this.failed.add(ANIMATIONS_KEY)` is attached to the map loop's `if (level.map)`, so mapless lab/graybox entries mark animations failed even when the JSON loaded. Current manifest happens to match this packet's counts/fps after PR #6, but future art overrides will not apply reliably. Claude owns the fix.
3. **Hitbox contract differs:** Pinz requested about 16x46 logical. Main's latest ART_HANDOFF now states 21x57 logical, corresponding to 14x38 world units at world scale 1.5. Artwork remains the approved V4 proportions; no game/spec changes were made here. Review page's 16x46 guide represents Pinz's request, not the current gameplay body.
4. The style mockup follows main's latest world scale 1.5 (16px tiles appear 24px; 32px enemy frames appear 48px), with V4 on-screen size unchanged. Source pixel sizes and palette limits are unchanged.

## 5. Review gates and next work

- Review the first six movement animations and the pre-Phase-C style test. V4 is visibly more detailed than the low-color enemies; tiles are denser than the character silhouettes and are samples requiring style approval.
- **Stop before Phase C until Pinz approves the 640x360 comparison.** No World 1 production atlas, tileset/TSX, background or boss was produced.
- Keep this first production delivery as a draft PR until Claude reconciles partial-atlas fallback and the runtime/spec issues above. Full player moveset and other Phase B atlases remain future work.

---

# Phase B — merge handoff, 2026-10-24

This status supersedes the historical notes below. This PR consolidates approved Phase A concept work and Phase B Aclaire studies; it is not completion of all Phase B production assets.

## 1. Files created or changed

- Restored `src/assets/manifest.ts` from `origin/main` as explicitly requested. There is no final diff in `src/`, `tests/`, `docs/`, or project configuration versus main.
- Merged `origin/main` into `art/phase-b` without conflicts. Preserved the main additions for enemies_w1, Bramble King, graybox tiles, world-map nodes and boss bars. Restored main's scope restrictions; retained the existing V4 art additions.
- Updated this report. Existing Phase A concept/palette files, Phase B idle/run/jump previews, build scripts, V4 palette and validator are included in the PR. Approved reference files and seed images are unchanged.
- Full branch file inventory: [2026-10-24_phase_b_changed_files.txt](2026-10-24_phase_b_changed_files.txt).

## 2. Validation results

- Ran `tools/validate_assets.py` with the bundled Python 3 interpreter: **exit 1**, `no production assets to validate`, `Validation: FAILED (1 errors)`.
- `public/assets/` contains only game-owned maps, which are excluded from art validation. No production player atlas or animations.json exists yet. The validator was not weakened to make an empty asset set pass.
- Pinz explicitly chose: open the PR with this failed result disclosed, then wait for merge before producing the atlas.
- Existing validator regression suite: `python -m unittest discover -s tools/art -p test_validate_assets.py`, **5 tests passed**. This is not a production-validation pass.
- Node is installed but npm is absent from PATH. Installed dependencies with bundled pnpm, without changing package.json or lockfiles, and ran the same dev script via `pnpm run dev --host 127.0.0.1 --port 5174`.
- Browser smoke check: Title -> Adventure world map -> level 1-1 rendered successfully. Screenshots were inspected; the game still displays main's placeholders. V4 scale, floor contact and motion/jitter have NOT been verified in Phaser.

## 3. Assumptions and approved production contract

- Aclaire V4 is the chosen style, with the exact approved 247-color palette; other sprites remain at 16 master-palette colors and tilesets at 24.
- Density 2, runtime scale 0.5, bottom-center origin, soles on the last frame row.
- `idle`, `jump_up`, `jump_peak`, `fall`, `land`, `double_jump`, `cast`, `dash`, `glide`, `hurt`, `dead`: 48x64 logical / 96x128 physical.
- `run`: 64x64 logical / 128x128 physical, four frames.
- `attack_1`, `attack_2`, `attack_3`: 96x64 logical / 192x128 physical, replacing the temporary 64x48 allocation. Body stays at the same bottom-center anchor as idle; blade extends at most 40 logical px right of the body center.
- Body artwork should fit approximately 16x46 logical; hair and ponytail may exceed this. Claude owns the corresponding game hitbox changes.
- Names and counts remain table 5.1, except the already approved four-frame run. First production delivery after merge: idle 6, run 4, jump_up 2, jump_peak 2, fall 2, land 2 (18 frames total). Other actions may use game placeholders.
- Production destination: `public/assets/sprites/player/player.png` and `player.json`, Phaser JSON Hash, no trimming or rotation, 2px padding; add matching entries to `public/assets/animations.json`.

## 4. Specification/runtime differences and ownership

- Claude owns `src/assets/manifest.ts` and the player-frame size sections of `ART_HANDOFF.md` in `feat/player-v4`. This cleanup does not implement those new size edits; existing V4 sections retain historical attack dimensions until Claude updates them. The contract above is the user's newer instruction and takes precedence.
- `tools/validate_assets.py` still contains historical 128x96 attack checks; update to 192x128 when production work begins under the new contract. No attack assets are currently shipped.
- GDD/runtime may still describe older player dimensions. Runtime scaling, body offsets, placeholder fallback for missing animations and scene rendering need reconciliation by Claude before V4 gameplay acceptance.
- Full Phase B (`spirits`, `fx`, `objects`, `items`, `ui`, font and complete player moveset) remains unfinished.

## 5. Decisions and next gate

- Wait for the Phase B consolidation PR to merge before beginning production atlas work. Do not merge it automatically.
- After merge, produce the six movement animations above and verify floor contact and jitter in the 640x360 game after Claude's integration.
- Before Phase C, produce one 640x360 style comparison with Aclaire V4, Moss Slime, Thorn Beetle and 3-4 master-palette floor tiles. Stop for Pinz's visual approval before World 1 production.
- No additional style choice is needed now; merge is the current gate. PR #3 is superseded by this branch, which includes its commits.

---

# Historical study notes (superseded where inconsistent)

# Phase B — Aclaire working report (24 October 2026)

## Scope and review state

Pinz approved the Phase A V4 style and explicitly asked to begin Phase B with Aclaire. This commit starts with a six-frame **idle preview**. It does not claim that the full Aclaire animation set or Phase B is finished, and no runtime asset is shipped yet. The approved V4 image remains untouched.

## Files

- Source seed: [`2026-10-23_aclaire_seed_v4_256color_density2.png`](../previews/phase_a/2026-10-23_aclaire_seed_v4_256color_density2.png)
- Six transparent 96×128 frames: [`2026-10-24_aclaire_idle/`](../previews/phase_b/2026-10-24_aclaire_idle/)
- Transparent [horizontal strip](../previews/phase_b/2026-10-24_aclaire_idle_strip_preview.png) and [animated PNG loop](../previews/phase_b/2026-10-24_aclaire_idle_motion.png)
- [2× nearest-neighbor review](../previews/phase_b/2026-10-24_aclaire_idle_x2_review.png) and [640×360 display probe](../previews/phase_b/2026-10-24_aclaire_idle_640x360.png)
- Reproducible build: `tools/art/build_aclaire_idle_phase_b.py`

## Method and visual review

The `game-studio:sprite-pipeline` workflow was tried with the approved seed on a six-slot transparent reference canvas. Image generation produced a redesigned figure and opaque backdrop, so that result was rejected and never added as an asset. A second targeted image-generation blink edit changed the figure proportions; it was also rejected as a direct frame. The final preview is derived from the approved V4 pixels with controlled one-pixel upper-silhouette movement and a manually composed blink on frame 4. Frame 1 is byte-identical to V4. Feet remain anchored at the bottom of every frame. The face, orange ponytail, pink tie, costume, boots and single sheathed sword remain recognisable at native and 640×360 display size. The sword position retains Pinz's accepted V4 imperfection and has not been silently redesigned.

The final image-generation prompt for the attempted strip asked for six evenly spaced transparent idle frames matching V4, screen-right facing, tiny breathing and ponytail sway, blink in frame 4, one straight sheathed sword, and fixed feet. The attempted blink prompt asked to change only V4's two blue eyes to closed eyes while preserving all other pixels. Neither generated bitmap was used as the final asset because visual inspection showed unacceptable drift. The Python build is the final source of the preview.

## Technical checks and assumptions

The six frames and strip are RGBA PNGs with binary alpha. Frames are 96×128 physical pixels, representing the Phase A-approved 48×64 logical size at density 2. Five frames use 247 opaque RGB colors; blink uses 243. APNG contains six frames at 125 ms each (8 fps), matching the old idle timing. The first frame's bytes match the V4 seed. The 640×360 probe is a static illustration of downsampled display size, not an in-engine screenshot.

This is still incompatible with the unchanged `ART_HANDOFF.md` production rules (32×48 player frame, master 35-color palette, at most 16 colors per sprite) and the current runtime manifest. The user approved the V4 visual direction, but `AGENTS.md` forbids changing `ART_HANDOFF.md` or `src/`. The code/spec owner must reconcile frame size, color budget, texture scaling, atlas coordinates and manifest entries before this can be placed in `public/assets/`. `tools/validate_assets.py` does not exist yet and is a Phase B deliverable, so no production validation pass is claimed. The idle preview does not establish the final sword position or motion language for run/attack; those need visual review at their own game scale.

## Next Aclaire work

Continue from this locked V4 seed with run and movement key poses, then normalize their frames to the same anchor and density. Keep one sheathed sword in movement/cast/hurt/dead poses; attacks must show one sword in hand and an empty sheath. Review each motion before atlas packing. The full Phase B phase report and production validation remain open.

## Run key pose proposal (24 October 2026)

After the idle preview, a single [run key pose](../previews/phase_b/2026-10-24_aclaire_run_key_64x64_density2.png) was generated from the approved V4 sprite and the owner's v2 sheet, then normalized and capped at 256 colors by `tools/art/build_aclaire_run_key_phase_b.py`. The image-generation prompt requested one isolated right-facing mid-stride pose, bright readable face, V4 outfit and proportions, one straight sheathed sword, no cape and transparent background. The [2× size comparison](../previews/phase_b/2026-10-24_aclaire_run_key_scale_review.png) and [640×360 probe](../previews/phase_b/2026-10-24_aclaire_run_key_640x360.png) show it beside V4 idle.

The wide stride occupies 110×124 physical pixels. Preserving V4's height therefore requires a **128×128 physical / 64×64 logical run frame**, wider than V4 idle's 96×128 / 48×64. Pinz explicitly selected 64×64 logical px for the run animation after seeing the scale comparison. The normalized key uses 247 opaque colors and binary alpha. The generator source is stored at `art/concept/2026-10-24_aclaire_run_key_source.png`, outside `public/assets/`.

## Eight-frame run motion study

The full-strip image-generation pass was rejected: it drew fewer than eight well-separated figures and drifted in proportion and placement. Four individually reviewed source poses (contact, compression, passing and airborne flight), plus an alternate contact, were normalized by `tools/art/build_aclaire_run_phase_b.py` into [eight 128×128 RGBA preview frames](../previews/phase_b/2026-10-24_aclaire_run_study/), a [nearest-neighbor review sheet](../previews/phase_b/2026-10-24_aclaire_run_study_x2.png) and an [APNG loop](../previews/phase_b/2026-10-24_aclaire_run_study_motion.png). All frames use binary alpha. The approved run-key frame retains its own 247-color quantization; frames 2–8 are mapped to V4's 247-color family, so the full study does not yet share one exact palette. The APNG uses 83 ms/frame, approximately 12 fps.

**Review limitation:** this is a timing/size study, not the final production run strip. Passing and flight artwork is reused in the second stride, so the near/far leg exchange and hair lag are not yet convincing. The first and alternate contacts also still need closer sword-axis cleanup. The torso and face are recognizable at 1:1 and 2×, but motion should be redrawn or substantially refined before atlas packing. The source PNGs are kept under `art/concept/` for reproducibility. No `public/assets/` files or runtime code were changed.

## Run V2 refinement after Pinz's review

Pinz selected the run study as the base and asked to refine the remaining frames. V2 keeps its approved 64×64 logical frame but replaces the repeated second-half passing and flight artwork with new key poses and gives frame 6 its own revised source. Eight distinct pose bitmaps are in [`2026-10-24_aclaire_run_v2_study/`](../previews/phase_b/2026-10-24_aclaire_run_v2_study/), with a [2× review sheet](../previews/phase_b/2026-10-24_aclaire_run_v2_study_x2.png), [physical-size APNG](../previews/phase_b/2026-10-24_aclaire_run_v2_study_motion.png), [logical-size APNG](../previews/phase_b/2026-10-24_aclaire_run_v2_study_logical_motion.png) and [640×360 static probe](../previews/phase_b/2026-10-24_aclaire_run_v2_study_640x360.png). The V1 study remains available for comparison.

`tools/art/build_aclaire_run_v2_phase_b.py` maps all eight physical frames, including the first, to colors sampled from the approved V4 seed. Each physical frame is 128×128 with binary alpha; opaque color counts range from 139 to 223, all within the V4 247-color set. Both APNGs contain eight frames at 83 ms/frame. The resized logical APNG is a soft display preview and is not subject to the physical-frame palette/alpha assertion. The source prompts asked image generation to preserve the approved big face, orange ponytail, v2 costume, one sheathed sword and right-facing run action while changing the second-stride legs and hair lag; attempted outputs that shrank the character were rejected. Three accepted source images are stored under `art/concept/` with `_compression_v3_source`, `_passing_alt_source` and `_flight_alt_source` suffixes.

Visual review at 2× and 640×360 shows improved frame-to-frame scale and hair movement. The opposite leg phase is still subtle because the socks and boots are symmetric, and the sword axis varies slightly across independently drawn poses. V2 is the current review candidate, not a finished production animation. It still cannot move into `public/assets/` until the spec/runtime changes listed above are resolved and the full asset validator exists.

## Run V3 motion stabilization after feedback

Pinz reported that V2 looks jerky. Reproduction and measurements with `tools/art/diagnose_aclaire_run_v2.py` showed the blue-eye center swinging **14.8 physical pixels horizontally** across the eight V2 frames, including a nearly 14-pixel jump from frame 2 to 3. The old normalizer fit each independently generated full-body image to the same frame height but did not anchor the face; passing frames also had visibly smaller heads. This is a measurable cause of perceived jitter, separate from the intended arm/leg motion.

`tools/art/build_aclaire_run_v3_phase_b.py` preserves V2 and creates a new [V3 eight-frame review](../previews/phase_b/2026-10-24_aclaire_run_v3_study_x2.png), [V2/V3 comparison](../previews/phase_b/2026-10-24_aclaire_run_v2_v3_comparison.png), [physical APNG](../previews/phase_b/2026-10-24_aclaire_run_v3_study_motion.png), [logical display APNG](../previews/phase_b/2026-10-24_aclaire_run_v3_study_logical_motion.png) and [640×360 probe](../previews/phase_b/2026-10-24_aclaire_run_v3_study_640x360.png). V3 moves each image to one shared face anchor, enlarges only the two undersized passing poses' upper half by 12% while fitting their legs inside the existing frame, and gives frames 3/7/8 a controlled vertical running bob. The eye center's horizontal range falls to **1.2 physical pixels**; detailed per-frame values are in [`2026-10-24_aclaire_run_v3_metrics.json`](2026-10-24_aclaire_run_v3_metrics.json).

All eight V3 physical frames remain 128×128 RGBA with binary alpha, 139–223 opaque colors per frame, and colors drawn only from the V4 seed palette. APNG timing remains eight frames at approximately 12 fps. Visual review of the stills and 640×360 probe confirms the face no longer hops across the slot. Because each pose still came from separate illustrations, ponytail volume, sword angle and leg overlap vary; the new APNG is a **review candidate**, not a claim that the run loop is production-ready or that its playback was verified in Phaser. No approved image was overwritten and no `public/assets/` or runtime code changed.

## Run V4 redrawn leg-cycle study after Pinz's review

Pinz found that V3 still stutters and requested **newly drawn poses**, a slower run, and a clear alternating-leg beat. The V3 frame translations were not reused. A new four-pose image-generation sheet was drawn from the approved Aclaire V4 seed, owner character sheet and accepted run key. Its lower row repeated the same leg silhouette, so it was rejected as a direct cycle. Two additional transparent key poses were redrawn: one with the right boot planted and left boot trailing, and one with the left boot planted and right boot lifted forward. The three raw generator sources remain in `art/concept/` with the `2026-10-24_aclaire_run_v4_*_source.png` names.

`tools/art/build_aclaire_run_v4_phase_b.py` selects four new keys and builds [four 128×128 transparent physical frames](../previews/phase_b/2026-10-24_aclaire_run_v4_redraw/), a [2× nearest-neighbor review](../previews/phase_b/2026-10-24_aclaire_run_v4_redraw_x2.png), [physical APNG loop](../previews/phase_b/2026-10-24_aclaire_run_v4_redraw_motion.png), [64×64 logical display APNG](../previews/phase_b/2026-10-24_aclaire_run_v4_redraw_logical_motion.png), and [640×360 size probe](../previews/phase_b/2026-10-24_aclaire_run_v4_redraw_640x360.png). The ordering shows the two contact boots alternating through recoil and wide stride. Playback is **8 fps / 125 ms per frame**, down from V3's approximately 12 fps. One four-key cycle is 500 ms.

The new physical frames use binary alpha, with 197–212 opaque colors each, mapped to the approved V4 seed's 247-color family. Their measured blue-eye centers align at x=72 physical pixels, with y ranging 39–42. Visual still review shows consistent large blue eyes, high orange ponytail, pink shirt, compact silver chest armor, tan shorts, dark socks, black boots and one sheathed sword. At 640×360, the raised versus planted boot is readable. **The four-key loop has not yet been approved or tested in Phaser**; slower timing and clearer leg order are testable changes, not proof that perceived stutter is gone. The older V2/V3 studies remain for comparison. No runtime atlas, manifest or handoff spec was changed.

Pinz provisionally accepted this run study and chose to revisit its motion later. Treat the run as **deferred for polish**, not a locked or production-ready animation; retain the V2/V3 comparisons and do not silently pack it into an atlas.

## Jump-up key proposal

The next Aclaire motion in the handoff list is `jump_up`. One new transparent [source pose](../concept/2026-10-24_aclaire_jump_up_key_source.png) was drawn from the approved V4 appearance and the owner v2 sheet's jump reference. `tools/art/build_aclaire_jump_up_key_phase_b.py` normalizes it to a [96×128 physical / 48×64 logical key](../previews/phase_b/2026-10-24_aclaire_jump_up_key_48x64_density2.png), maps it to V4's color family and produces a [2× idle/jump comparison](../previews/phase_b/2026-10-24_aclaire_jump_up_key_x2_review.png) and [640×360 display probe](../previews/phase_b/2026-10-24_aclaire_jump_up_key_640x360.png). The physical key has binary alpha and 220 opaque colors drawn from the V4 247-color set.

The jump silhouette, face and costume read at display size. **The hilt and black sheath are still not perfectly collinear**, so this is a pose proposal for review, not an approved seed or production frame. A targeted image-generation sword correction was inspected but did not sufficiently fix the axis and was rejected. No `jump_up` strip was made pending seed review and sword cleanup.

### Jump-up sword-axis correction (V2)

After Pinz asked for a correction, the original jump key was retained and a second targeted image edit moved the pommel and grip directly above the sheath mouth. The [V1/V2 4× comparison](../previews/phase_b/2026-10-24_aclaire_jump_up_key_v1_v2_comparison.png) makes the change visible: V1's grip ran diagonally across the sheath axis; V2's pommel, grip, guard and sheath follow one near-vertical line behind the body. The jump pose, face, clothing and boots stay close to V1. A previous sword-only edit that left the bend visible was rejected; its image is not part of the study.

The new [V2 source](../concept/2026-10-24_aclaire_jump_up_key_v2_source.png) builds with `--version v2` into a separate [96×128 transparent key](../previews/phase_b/2026-10-24_aclaire_jump_up_key_v2_48x64_density2.png), [2× review](../previews/phase_b/2026-10-24_aclaire_jump_up_key_v2_x2_review.png), and [640×360 display probe](../previews/phase_b/2026-10-24_aclaire_jump_up_key_v2_640x360.png). The physical PNG uses binary alpha and 222 colors from the approved V4 family; V1 stays reproducible with `--version v1`. Visual inspection at 4× and display size finds the sword substantially straighter and still sheathed. This is still a **pose review candidate**, not an approved `jump_up` animation strip or a runtime asset.

### Jump-up pose V3 — both arms raised

Pinz supplied the Aclaire v2 character sheet again and asked to use its bottom-row JUMP pose with **both arms raised**. The V2 pose had one arm extended down/back. V3 redraws that arm so both bent arms and clenched fists are above shoulder height, while retaining the tucked-leg jump, cheerful face, orange ponytail, V4 costume and single near-vertical sheathed sword. The attached sheet is a visual reference; its labels are not asset instructions. The V2 image remains available.

The [V3 source](../concept/2026-10-24_aclaire_jump_up_key_v3_source.png) builds with `--version v3` into a separate [96×128 transparent key](../previews/phase_b/2026-10-24_aclaire_jump_up_key_v3_48x64_density2.png). The [V2/V3 4× comparison](../previews/phase_b/2026-10-24_aclaire_jump_up_key_v2_v3_comparison.png), [2× idle/jump view](../previews/phase_b/2026-10-24_aclaire_jump_up_key_v3_x2_review.png) and [640×360 size probe](../previews/phase_b/2026-10-24_aclaire_jump_up_key_v3_640x360.png) were inspected visually. Both raised fists are legible at sprite size; face, ponytail, outfit and sheathed sword remain identifiable. The physical PNG has binary alpha and 219 opaque colors from V4's palette family. V3 is a **new pose candidate awaiting visual review**, not a two-frame animation or runtime atlas entry.

Pinz clarified that this interpretation was insufficient: the **whole JUMP pose** in the owner sheet, not just raised arms, must be the model. V3's fists sit too high and its rear leg extends backward, so V3 is rejected as the final jump-up seed.

### Jump-up pose V4 — owner sheet pose study

V4 uses the bottom-row JUMP sprite of `art/reference/aclaire_character_sheet_v2.png` as a direct pose blueprint. Compared with V3, both fists are beside the head at about shoulder height, the arms spread outward, the torso stays compact and upright, and both knees tuck together in front with the boots clustered beneath. The orange ponytail moves behind the head. A first edit reproduced the pose but bent the sword; a targeted second edit kept the pose and moved the pommel, grip, guard and black sheath onto a nearly vertical axis behind her body, consistent with the handoff's side-view sword rule.

The new [V4 source](../concept/2026-10-24_aclaire_jump_up_key_v4_source.png) builds with `--version v4` into a separate [96×128 transparent key](../previews/phase_b/2026-10-24_aclaire_jump_up_key_v4_48x64_density2.png). Review files include a [direct sheet-pose/V4 comparison](../previews/phase_b/2026-10-24_aclaire_jump_up_key_v4_reference_pose_comparison.png), [V3/V4 4× comparison](../previews/phase_b/2026-10-24_aclaire_jump_up_key_v3_v4_comparison.png), [2× idle/jump comparison](../previews/phase_b/2026-10-24_aclaire_jump_up_key_v4_x2_review.png) and [640×360 display probe](../previews/phase_b/2026-10-24_aclaire_jump_up_key_v4_640x360.png). The physical PNG has binary alpha and 215 opaque colors from V4's approved color family. Visual inspection finds the requested arm, knee and boot arrangement readable at display size. This is a pose study awaiting Pinz's visual review; no `jump_up` strip or runtime atlas was created.

Pinz subsequently approved the V4 jump pose ("โอเคแล้ว"). Treat V4 as the approved jump-up seed. The older V1–V3 proposals remain for comparison but should not be used as animation anchors.

### Jump-up two-frame motion preview

Using the approved V4 pose, a two-slot image-generation pass supplied subtle ascent motion. `tools/art/build_aclaire_jump_up_phase_b.py` locks frame 01 pixel-for-pixel to the approved [V4 key](../previews/phase_b/2026-10-24_aclaire_jump_up_key_v4_48x64_density2.png) and normalizes the second pose to the same 96×128 physical / 48×64 logical frame, palette family and face x anchor, with a deliberate two-physical-pixel ascent. The transparent [source sheet](../concept/2026-10-24_aclaire_jump_up_two_frame_source.png), [two physical frames](../previews/phase_b/2026-10-24_aclaire_jump_up_v4_study/), [4× nearest-neighbor review](../previews/phase_b/2026-10-24_aclaire_jump_up_v4_study_x4.png), [physical APNG](../previews/phase_b/2026-10-24_aclaire_jump_up_v4_study_motion.png), [logical display APNG](../previews/phase_b/2026-10-24_aclaire_jump_up_v4_study_logical_motion.png) and [640×360 static size probe](../previews/phase_b/2026-10-24_aclaire_jump_up_v4_study_640x360.png) are available for review.

Both physical frames have binary alpha and colors from the approved V4 jump key's 215-color set. APNG preview timing is 100 ms per frame (10 fps); the preview loops for inspection, while `jump_up` itself is non-looping in the handoff. Visual still review shows both arms beside the head, knees tucked together and one nearly vertical sheathed sword in both frames. Frame 02 varies hair, knees and body rise slightly. Pinz approved this two-frame visual preview ("โอเค"); its pose and timing may be used as the basis for subsequent Aclaire airborne motions. It has not been tested in Phaser. No runtime atlas or manifest was changed.

## Phase B production contract update (24 October 2026)

At Pinz's explicit request, `ART_HANDOFF.md` and `src/assets/manifest.ts` now specify Aclaire at density 2: idle/jump/default 48×64 logical (96×128 texture pixels), run 64×64 logical (128×128 texture pixels). The manifest uses the provisional V4 run study's four frames at 8 fps; the run motion still needs polish before production. Attack remains a **provisional legacy** 64×48 logical (128×96 physical) allocation pending its own pose review. The approved idle and jump preview PNGs have not been overwritten or placed in `public/assets/`.

The Aclaire-only palette exception is the exact 247-color opaque RGB set exported from the approved V4 idle seed into `art/palette/2026-10-24_aclaire_v4_palette.hex` by `tools/art/export_v4_palette.py`. Other assets remain on the 35-color master palette with their prior color caps. `tools/validate_assets.py` checks production PNG alpha/palette, atlas bounds/naming/padding, Aclaire frame sizes and animation references; it returns nonzero while `public/assets/` is absent. No production validation pass is claimed.

**Runtime integration still needed by the game-code owner:** `Player` and `TitleScene` render texture pixels at their existing scale, so a density-2 atlas would appear twice the intended logical size. `Player.syncBodyToFrame()` also derives its Arcade body offset directly from the physical frame size. The placeholder Aclaire painter still uses old sprite proportions. Those runtime files are outside this art-spec/manifest request and must be reconciled before the first real atlas is shipped. `docs/GDD.md` still lists the old 32×48 player size. The validator does not judge sprite aesthetics or run-loop smoothness; it checks tileset dimensions and edge extrusion but does not yet parse TSX metadata.

## Sword combo production follow-up (25 October 2026)

Pinz approved the three 192×128 physical attack key poses after requesting a consistent third-pose height and removal of the extra red ball near the blade. This follow-up uses those approved poses as frame 002 in each action. The earlier provisional attack size and runtime caveats above describe the historical Phase B state; the current handoff and manifest specify 96×64 logical attack frames at density 2, and the game now renders the V4 atlas at its intended size.

1. **Files:** Added 13 `art/frames/player/attack_[1-3]_NNN.png` frames, three retained source strips in `art/concept/`, three review GIFs and strips plus frame metrics in [`2026-10-25_attack_motion`](../previews/phase_b/2026-10-25_attack_motion/), and the reproducible builders `tools/art/build_player_attack_motion_review.py` and `tools/art/build_player_attack_atlas.py`. Repacked `public/assets/sprites/player/player.png` and `player.json`, and added `player_attack_1`, `player_attack_2`, `player_attack_3` to `public/assets/animations.json`. The 18 previously approved movement frame files remain byte-identical.
2. **Validation:** `tools/validate_assets.py` passed with 0 errors. `pnpm run build` and `git diff --check` passed. Vite loaded the title and World 1 scene at 640×360 logical resolution (1280×720 browser display) without browser console errors. The fast 16 fps attack animation was reviewed through the generated strips and GIFs; the browser screenshot captured the resting frame after the one-shot attack had ended.
3. **Assumptions:** Each attack plays once at 16 fps with 4, 4, and 5 frames. Review GIFs loop only for inspection. The body keeps the same bottom anchor; the rightmost painted blade pixel stays within physical x=175, corresponding to 40 logical pixels from the frame center. `attack_2_000` is byte-identical to `attack_1_003` for the combo handoff.
4. **Spec differences:** None in the current `ART_HANDOFF.md` and manifest. The GDD's older player-size discussion remains under the code/document owner.
5. **Next decision:** Pinz should review the three GIFs for timing and silhouette before this follow-up is merged. The remaining Aclaire actions still use placeholders until their poses and strips are approved.

## Remaining Aclaire moveset production follow-up (25 October 2026)

Pinz approved the seven [key poses and initial four motion studies](2026-10-25_aclaire_moveset_keys.md). This follow-up adds `double_jump` (4), `cast` (4), `dash` (3), `glide` (4), `ground_slam` (5), `hurt` (2), and `dead` (6): 28 new physical 96×128 frames at density 2. The accepted ground-contact, recoil, and collapsed keys are locked as `ground_slam_002`, `hurt_001`, and `dead_005`. All 31 previously approved player frame files were checked byte-for-byte before repacking.

1. **Files:** Seven selected source images for the key studies and three new multi-frame source sheets are under `art/concept/`. `tools/art/build_player_moveset_key_review.py`, `build_player_moveset_motion_review.py`, and `build_player_moveset_atlas.py` reproduce the 28 new frames, 7 review GIFs, and the 59-frame `public/assets/sprites/player/player.png`/`player.json` atlas. `public/assets/animations.json` now has all seven action keys at the frame counts, fps, and loop values in handoff table 5.1. The [640×360 animation review page](../previews/phase_b/2026-10-25_aclaire_moveset_animations.html) shows every action at logical size and physical size.
2. **Validation:** `tools/validate_assets.py` passed with 0 errors, `pnpm run build` passed, and `git diff --check` passed. Vite loaded the title and World 1 scene at 640×360 logical resolution (1280×720 display) with no browser console warnings or errors. Idle feet stayed on the floor, movement remained grounded, and Burnil's cast projectile appeared after the cast input. Several later-world actions cannot be triggered in the current World 1 state; their alignment and timing were reviewed with the GIFs and the 640×360 preview page.
3. **Assumptions:** Review GIFs loop for inspection even for one-shot game actions. Every frame uses a bottom anchor, binary alpha, and colors from the exact approved V4 palette. The blue-eye x anchor is 57 physical pixels when an eye is visible. The final dead pose has closed eyes and uses the approved centered key; its prior frames transition into a compact kneel within the 48×64 logical allocation.
4. **Spec differences:** None in the current handoff or manifest. The standing attack/movement artwork, game source, maps, audio, tests, docs, and config were not edited.
5. **Next decision:** Pinz reviews the seven action GIFs at game scale before this follow-up is merged.

## Approved combat revision production — 29 October 2026

Pinz approved all reviewed movesets and authorized production. This follow-up replaces 35 frames (Idle 6, Run 4, Attack 1–3 13, Cast 4, Hurt 2, Dead 6) in the existing 59-frame atlas. The other 24 frames remain byte-identical.

1. **Files:** Revised `art/frames/player/` and `public/assets/sprites/player/player.png`; added versioned concept sources, strip/APNG previews and metrics under `art/previews/phase_b/2026-10-29_combat_production/`, interactive `2026-10-29_combat_production_review.html`, `tools/art/build_player_combat_revision.py`, and `tools/art/test_player_combat_revision.py`. Existing atlas JSON and animations.json remain byte-identical because names, dimensions, packing positions, counts and timing did not change.
2. **Validation:** `python tools/validate_assets.py` PASS (0 errors); `python tools/art/test_player_combat_revision.py` PASS (2 tests covering all 59 frames, palette/binary alpha, packing roundtrip, baseline, dimensions, attack reach, idle eye-anchor stability and identical Hurt frames). Browser loaded the actual atlas in the 640×360 logical comparison page and game. In-game screenshots inspected title Idle, grounded Idle and airborne pose after jump input; movement and sword input exercised. No console warnings/errors were captured. This was an art smoke test, not an exhaustive gameplay or combo-timing test. Cast/Dead are additionally available in the atlas review selector; not all states were triggered through gameplay.
3. **Assumptions:** Built-in imagegen supplies complete strips from approved keys; nearest-neighbor scaling, binary alpha cleanup and V4 palette mapping are deterministic. One scale per action avoids individual frame stretching. Closed-eye Idle uses the preceding frame's horizontal anchor. Hurt uses the original v2 rightmost pose twice, without invisible frames, per the final user correction. Cast has a foreshortened forward arm to fit 96×128 while keeping the body/head size; hand is forward from frame 1. The lower legs in Run and Hurt and smaller Dead head follow the approved revisions.
4. **Spec/runtime notes:** No src/tests/docs/config/reference changes. Existing 250 ms Cast gameplay lock is outside art scope. Art cannot shorten it; Claude can review if still desired. Existing historical `test_player_atlas.py` targets the old 18-frame movement packet and original hashes; use the new 59-frame contract check for this revision. No new palette colors, animation keys or frame dimensions are required.
5. **Next decision:** Review the production atlas in the game before merge. No new world/phase started.

### Image-generation prompt record

Built-in imagegen only. All source PNGs are versioned in `art/concept/` with the `2026-10-29_aclaire_` prefix; approved 28 October key and proportions sheets remain intact.

- Idle: six frames in a 3×2 sheet, calm whole-body breathing with planted feet; frame 4 closes both eyes, no extra black eyebrows; preserve the approved top-left Idle proportions, clothing, hair and dark vivid palette.
- Attack 1: four frames in a 2×2 sheet; draw from behind the shoulder, bring the short sword forward, horizontal impact, downward follow-through. A targeted second pass removes the red pommel below the second pose's fist.
- Attack 2: four frames in a 2×2 sheet; low forward sword, rising diagonal, approved raised impact, forward recovery. Same body/head size, short blade.
- Attack 3: five frames in a 3×2 sheet with empty sixth cell; forward blade, windup, downward strike, follow-through, recovery. Keep finisher body/head size stable and blade short.
- Cast: four frames in a 2×2 sheet; hand already forward on frame 1, slight push/hold/recovery, slightly open mouth and wide stance. Compact edit foreshortens the extended arm and modestly narrows stance without changing head/body size to fit the standard frame.
- Run: remove only background and text from the approved five-pose comparison, retaining the four running poses and open-mouth expressions; transparent output.
- All generated strips: same right-facing Aclaire, orange ponytail, pink armor, brown shorts, black boots, crisp pixel clusters, no captions or effects, genuine transparency. Hurt and Dead use their approved source sheets without another redraw.

### Cast right-hand follow-up — 29 October 2026

At Pinz's request, all four Cast frames now use the anatomical right (near-side) arm extending across the chest, with the other fist held close to the torso. The pose remains compact inside 96×128, with the hand forward from frame 1. Head/body scale and animation timing are unchanged. Source: `art/concept/2026-10-29_aclaire_cast_right_hand_source.png`; built-in imagegen prompt: switch casting to the near-side right arm, keep a natural compact forward palm, preserve the head/body/legs, four-frame layout and transparency. A second targeted pass corrected the last frame to use the same arm. Validator and both current atlas tests pass after rebuilding. Only the four Cast production frames and their packed pixels changed.

### Cast cancellation — 29 October 2026

Pinz cancelled the right-hand revision. Production Cast is restored to the original compact source (2026-10-29_aclaire_cast_compact_source.png), exactly as shipped in c82edd6. The right-hand source remains an unused study. Validator and current atlas checks pass.

### Final artwork selection and closeout — 30 October 2026

Pinz rejected the pixel-cleanup experiment and chose the original approved combat artwork. All 59 production frames, the player atlas and animations.json are byte-identical to c82edd6; the experiment never entered production or PR #13. Rejected study files and helpers are preserved in a local untracked archive. Asset validator: PASS (0 errors). Current combat atlas tests: PASS (2 tests). No spec conflict or further art decision remains for this revision. See [closeout report](2026-10-30_aclaire_art_closeout.md).

## Core asset completion — 4 November 2026

The remaining core sprite set is delivered: 281 frames across spirits, objects, items, FX and UI plus the HUD bitmap font. See [completion report](2026-11-04_core_assets_complete.md) for coverage, validation, integration notes and review links. Earlier pending-core statements are superseded by this report. World 2–5 and title art are separate phases.

## 2026-12-12 — Aclaire Run V3 · Agile Sprint

Pinz approved option A for Run. [Animation comparison](../previews/phase_b/2026-12-12_agile_sprint.gif) shows main at left and Agile Sprint at right. [Right](../previews/phase_b/2026-12-12_run_v3_d.png) and [left](../previews/phase_b/2026-12-12_run_v3_a.png) captures are from the branch in Chrome.

- Replaced the four run frames and added twelve in art/frames/player. Repacked public/assets/sprites/player/player.png and player.json with 71 frames and changed only player_run in public/assets/animations.json.
- Run uses 16 frames at 32 fps with a 500 ms loop, 128×128 frames and the original bottom-center pivot. The two steps alternate every eight frames. All 16 frames match the approved sprint prototype pixel for pixel. The other 55 match main dd8e335, including Idle and Dash.
- Updated the two tools/art player tests to check approved pixel hashes, the full atlas count and both ground contact and airborne phases. The earlier movement-only checks used a superseded Idle seed and assumed the player atlas contained movement frames alone.
- All 13 tools/art tests passed. Asset validation passed with 0 errors. Chrome on the dev server loaded the production files for 1-1 and switched between Idle, Run right, Idle, Run left and Idle.
- Scope assumption: approval covers only Run. The former four-frame run remains in Git at dd8e335. No changes to physics, hitboxes or game code.
- Integration note: src/assets/manifest.ts still has the four-frame fallback at 8 fps. The game uses the validated JSON override. Claude can align that fallback if desired. No open art decisions for this change.

## 2026-12-13 Aclaire motion and spirit reactions

This delivery expands the earlier Run V3 scope after preview approval. The 71-frame count and Run-only comparison above describe the previous commit.

### Delivered assets

- Repacked public/assets/sprites/player/player.png and its JSON with 190 frames, including the approved 16-frame Agile Sprint. Updated the existing movement, combat, hurt and defeat clips. The atlas includes 80 frames reserved for new triggers.
- Added four expressions for each of Burnil, Wata, Valvaliz and Eathy. The spirits and spirits/hd atlases retain their respective 32 and 64 px frame sizes. Both render at 32 px in the game. Idle loops at 6 frames at 8 fps. Cast plays 4 frames at 12 fps.
- Updated the fx atlas for three slash clips (6 frames each at 32, 32 and 24 fps) and four switch auras (5 frames at 20 fps). Updated public/assets/animations.json and PNG sources in art/frames. The validator now checks both spirit atlases independently.
- Serve the repository root over HTTP and open art/previews/phase_b/2026-12-13_motion/index.html for ten simulated interactions. The folder includes a reaction sheet, a victory preview and gameplay captures.

### Runtime handoff for Claude

Existing keys use the animation overrides. New keys require registration in src/assets/manifest.ts and new triggers in the player and companion logic. Extend SpiritAction in src/assets/spirits.ts. No source code, collision or damage changes in this delivery.

- Suggested idle thresholds in seconds are 5 for player_idle_look, 10 for player_idle_tilt, 15 for player_idle_stretch and 30 for player_idle_yawn. Each plays 10 frames at 8 fps. Interrupt on player input.
- Play player_victory (16 frames at 12 fps) on stage clear. Select player_cast_water, player_cast_wind or player_cast_earth by active element. The current player_cast is the fire animation for all elements. Each cast takes 250 ms.
- Use spirits_{burnil,wata}_ or spirits_hd_{valvaliz,eathy}_ with curious during idle, cheer on victory, surprise on impact and worry on low health or defeat. These are proposed event mappings. Each reaction plays once for 6 frames at 12 fps. Return to idle afterwards.

### Verification

- All 15 tools/art tests passed including source comparisons for spirit frames. tools/validate_assets.py passed with 0 errors.
- Chrome on npm run dev loaded 1-1 and Elements Lab. Checked movement, landing, all three attack effects, element switching and casting. Used the damage hook for hurt and defeat. Confirmed all four companions in the lab. No JavaScript errors observed.
- The standalone preview passed 101 timeline positions per scenario across ten scenarios. Special idle, victory, per-element player casting and companion reactions were verified in preview only.

### 2026-12-13 Standing proportions

Aligned idle_tilt, idle_look, idle_stretch and idle_yawn with the existing Idle. The four 10-frame sequences now use idle_000 at both ends and an intermediate stance while bringing the feet together. The ground line stays at y=127. All 150 other atlas frames retain their original RGBA values. Timing and triggers are unchanged.

[Comparison, original above and adjusted below](../previews/phase_b/2026-12-13_motion/2026-12-13_standing_comparison.png)

Chrome preview sampled 101 positions in each of the four poses and base Idle without script errors. The special poses still require gameplay triggers.

### 2026-12-13 Gameplay integration of standing poses

The four special idle triggers described above are now implemented through player_idle. No separate gameplay triggers are needed for these four poses. Victory, per-element casts and spirit reactions remain separate handoff items.

- After repacking the player atlas, run `python tools/art/build_idle_cycle.py` before validation. The script adds 256 timeline references to existing atlas rectangles without duplicating pixels. The validator requires identical original Idle metadata for every reference.
- The 32-second loop plays look, tilt, stretch and yawn at seconds 5, 10, 15 and 30. Leaving Idle interrupts the sequence. Returning starts at the beginning.
- Verified in Chrome on 1-1 Ember Trail. Captured idle_cycle_043, 083, 123 and 243. Pressing Right during yawn switched to player_run and releasing it restarted player_idle. No script errors.
- [Gameplay captures in timeline order](../previews/phase_b/2026-12-13_motion/2026-12-13_idle_ingame.png)

### 2026-12-13 Runtime integration of reactions, casting and victory

Pinz approved a scoped exception for these three features in src/ and tests/. This supersedes the earlier handoff for these features.

- Companion reactions follow the Idle cycle. Looking and tilting trigger curiosity. Stretching triggers cheering. Yawning triggers a sleepy nod with the existing Idle face. Damage triggers surprise, followed by worry at 40% HP or lower. Casting and surprise take priority over idle reactions.
- The power initiating a cast selects the player's animation for 250 ms. Wind dash, earth slam and shield keep their original movement logic.
- At the goal the companion moves beside the player and cheers. StageClearScene waits for player_victory to finish. Clearing without a companion also works.
- Chrome, 1-1 Ember Trail, local test profile. Used ?unlock and keys 1–4 and K for all four casts. Observed all four timed idle interactions. Used the damage hook and moved the player to the goal for repeatable checks. Repeated without unlock by walking into the flag from nearby. No JavaScript errors. This was a targeted integration run, not a full campaign playthrough.
- npm run check passed with 174 tests and a successful production build. All 15 art tests passed. Asset validation reported 0 errors.
- [Gameplay captures](../previews/phase_b/2026-12-13_motion/2026-12-13_interactions.png)

## 2026-12-13 Air Attack, Double Jump and ground combo

Pinz approved the scoped game and test changes for these actions on top of main d1bacc2. The previous idle, casting, victory and companion work stays intact.

- Replaced the 26 ground attack frames (8, 8, 10) at 32 fps and added the approved 8-frame airborne opener with the quieter breathing expression. Player selects the opener at the start of step 1. Steps 2 and 3 continue to use the shared combo poses. Damage, input windows, movement, physics and collision sizes are unchanged.
- The 16-frame Double Jump uses the existing 260 ms window. The separate 8-frame green wind ring stays at the launch point for 360 ms. The game renders its 144 × 80 source at player density in the FX atlas.
- Source PNGs are in art/frames/player and art/frames/fx. The player atlas has 210 physical frames plus 256 idle aliases. Regenerate the aliases with tools/art/build_idle_cycle.py after packing the player atlas. Updated public/assets/animations.json and both atlas pairs. Preserve the center origin of the FX frames.
- npm run check passed (174 tests, TypeScript and production build). The 16 art tests include decoded pixel comparisons against the six preview strips. Asset validation passed with 0 errors.
- Playwright for Node with Chrome on 1-1, normal and low resolution, using ?unlock in a test profile. Verified Space then J, Double Jump then J, landing, ground combo steps 1–3, 11 × 31 body size and wind cleanup. Python Playwright was unavailable, so the modified Python E2E suite was not run directly. The new keyboard sequences were exercised through Node.
- [Gameplay captures from 1-1](../previews/phase_b/2026-12-13_air_attack/2026-12-13_actions.png)

## 2026-12-13 Dash, Glide, Ground Slam and Landing

Built on the Air Attack branch at f2b1356 (PR #38). Pinz approved the four actions and scoped runtime and test changes.

- Integrated eight approved poses per action. Dash runs for 170 ms with a fading ribbon and afterimages. Glide loops over 1.2 seconds between wind and leaf layers.
- Ground Slam holds pose 4 until contact and plays poses 5-8 during the 180 ms recovery. The two Landing anticipation poses depend on the distance to the surface. Contact triggers dust and the remaining six poses over 90 ms. Short drops can skip anticipation poses. No changes to energy costs, movement speed or damage.
- Player atlas contains 226 frames plus 256 idle aliases. FX contains 185 frames. Pack both at width 2048, omit the pivot on FX, then run tools/art/build_idle_cycle.py.
- Asset validation passed with zero errors. TypeScript, 174 Vitest tests, production build and 16 art tests passed. Chrome via Node Playwright exercised keyboard input on 1-1 with unlock at normal and low resolution. Verified the 11 x 31 body, Glide looping, dash transition, slam contact on a longer drop and FX cleanup. Python E2E was updated but was not run directly.
- [In-game captures of the four actions](../previews/phase_b/2026-12-13_mobility/2026-12-13_game.png)

## 2026-12-13 Fire and Water

Pinz approved the two elemental casts, their companion and projectile effects, and the corresponding runtime and test changes on main 1304377.

- Aclaire uses 12 frames at 48 fps for each 250 ms cast. Burnil and Wata use 8 frames at 24 fps. Wind and earth retain their original timing.
- Added a fire tail, launch sparks, glow, small trailing bubbles and bounce droplets. Each projectile loops over 8 frames. Fire burst, splash, bounce and shatter use 10 frames each. Burning loops through 8 frames and the 6-frame ice overlay holds until thaw.
- The new projectile frames are 48 pixels wide in a mixed-density atlas. Both shots display at 16 by 16 world pixels and keep a 10 by 10 collision body. Damage, costs, cooldowns and trajectories were unchanged.
- Source PNGs are in art/frames. Repack player and fx at width 2048 and spirits at width 512. Preserve the player foot pivot, center the spirits and omit FX pivots. Rebuild the idle aliases after packing. Unrelated frame pixels were compared against main.
- TypeScript, all 175 Vitest tests, production build, 16 art tests and asset validation passed. Node Playwright in Chrome on level 1-1 tested right-facing casts at normal resolution and left-facing casts at low resolution. A stationary slime with extra HP in the test session allowed inspection of burn, freezing and thaw. No projectile or FX sprites remained after the tests.
- [In-game captures](../previews/phase_b/2026-12-13_fire_water/2026-12-13_game.png)

## 2026-12-16 Wind and Earth

Pinz approved the Wind and Earth previews and scoped runtime and test changes against main 855c13c.

- Aclaire casts in 12 frames over 250 ms. Valvaliz and Eathy cast in 8 frames at 24 fps. A gust shows 12 frames with a 65 ms visual lead-in while its existing push still applies immediately.
- On a tap, the earth block is solid immediately. A faint footprint shows the collision area before the 10-frame crack and block effects. The block is 32 by 32 world pixels. On a hold, the guard uses four raise poses, eight walk poses and a reversed lowering motion. The shield uses eight assembly frames, eight looping rune frames and ten break frames.
- The 111 decoded preview frames match their packed rectangles. Unrelated frames are pixel-identical to main. Pack player at 2048 with idle aliases, spirits/hd at 512 with centered pivots and fx at 2048 with --by-height and no pivots. The FX sheet is 2048 by 2026, close to the 2048 limit.
- Validation passed with no errors. TypeScript, 176 Vitest tests, production build and 16 art tests passed. Node Playwright with Chrome exercised level 1-1 in normal and low resolution, including movement in both directions, changing elements, short holds, depletion, repeated block placement and cleanup. Test setup repositioned the player and adjusted energy for edge cases. The player body remained 11 by 31.
- [In-game captures](../previews/phase_b/2026-12-16_wind_earth/2026-12-16_game.png)

## 2026-12-17 Sword combat and ground motion

- Integrated the three approved v2 clips and Sword Combat from the December 16 previews. Run Stop lasts 240 ms, Turn Around 168 ms and Edge Balance 1,095 ms. The ledge reaction plays once and yields to input. The unfinished Idle Master experiment is excluded.
- The original ground attacks and aerial opener retain their existing art. Airborne steps two and three add 18 frames. Slashes follow the facing direction, sparks use the target centre and contact holds the pose for 35, 45 or 75 ms. Damage, combo windows and physics are unchanged.
- All 140 new frames match their source strips after accounting for Turn Around's horizontal reflection. It uses the destination direction for mirroring. Repack art/frames/motion into sprites/player/motion at width 1536 and art/frames/sword into sprites/fx/sword at 2048, both with --by-height. Omit pivots from sword.json so hit sparks stay centred while skid and slash origins are set in the scene.
- Asset validation, 16 art tests, TypeScript, 184 Vitest tests and the production build passed. Chrome on 1-1 exercised stop, reversal after neutral input, ledge recovery, grounded and aerial combos. The test repositioned the player and held a target in range for all three hits. HP went from 12 to 8, all 24 spark frames played, the body remained 11 by 31 and no sword effects remained.
- [In-game captures](../previews/phase_b/2026-12-17_sword_motion/2026-12-17_game.png)
