# Cashio Arms Atlas · Phase III

[Open the register](https://cashio.us/atlas/) · [Compare P-17 with A-01](https://cashio.us/atlas/p-17/?study=compare&with=a-01) · [Inspect the X-04 overlay](https://cashio.us/atlas/x-04/?study=draw&drawing=ga&outline=1)

![Paired browser captures of the KAAN and Raptor comparison and X-37B drawing before and after this revision](phase-iii.jpg)

Each pair uses the same 1420 × 930 browser viewport. The left column comes from [09e375d](https://github.com/jamescashio/atlas/commit/09e375d4dfa854eef7c23571cd45a2ebb342ffca). The right column shows the revised Study tools. The change to X-04 is a change of pose. The animated sheet retains the orbital configuration.

## Findings by priority

| Priority | Finding | Action |
| --- | --- | --- |
| P0 | No widespread failure to load the sheets or comparison meshes in the baseline sweep. An interrupted voice could lose its place. | Protect active narration from stale events, retry an interruption once and retain the caption if speech fails. |
| P1 | Partial frames during shader setup, an obstructed rear angle on A-09, and gear moving through opening doors on P-14 through P-17. | Hold the loading cover through warm-up, temporarily hide foreground scenery when it blocks the subject, and open the doors ahead of gear movement. Guard zero-area views on A-01 and A-02. |
| P1 | X-04's orbital attachments changed the comparison envelope relative to the landing drawing. | Bake the landing pose and project its plan, side and front onto the general arrangement. |
| P2 | Searching across sheets, recovering a view and changing drawing units required extra steps. | Add in-sheet search, neighbors, favorites shared with the register, a local camera bookmark, drawing links, zoom, pan, synchronized units and chapter controls. |
| P3 | Coarse curved surfaces and unnecessarily small comparison pairs. | Retain hard edges while smoothing adjacent faces, adapt the layout to the projected pair, and reduce resolution while dragging. |

**15 comparison meshes rebuilt** with a tighter packing pass that removes repeated triangles and unused vertices. The affected sheets were A-01, A-02, A-06, A-10, A-17, A-19, A-20, A-23, P-07, P-11, P-14, P-15, P-16, P-17 and X-04. A-09 received a separate live camera fix. Shared presentation and playback changes reach all 114 sheets.

## What the dimensions establish

The first two values in each cell below are length and span. The third is height. The checks allow 0.05 m variation for simplified visible fittings and rounding. This is a regression threshold for three overall envelopes. Shapes, internal geometry, cross-sections and motion remain illustrative. A printed scale bar applies to the orthographic views at their printed size. The angled inset is fitted separately.

| Reference | Published dimensions | Comparison envelope, m |
| --- | --- | --- |
| [US Air Force · F-22A](https://www.af.mil/About-Us/Fact-Sheets/Display/Article/104506/f-22-raptor/) | 62 ft 1 in × 44 ft 6 in × 16 ft 8 in | 18.922 × 13.564 × 5.095 |
| [Turkish Aerospace · KAAN](https://www.tusas.com/urunler/ucak/ozgun-gelistirme/kaan) | 20.3 × 13.4 × 5 m | 20.298 × 13.400 × 5.010 |
| [Air Force · X-37B](https://www.dvidshub.net/news/232877/x-37b-orbital-test-vehicle-fact-sheet) | 29 ft 3 in × 14 ft 11 in × 9 ft 6 in | 8.920 × 4.550 × 2.914 |

The drawing inventory includes 606 SVGs. Of those, 398 carry an explicit metres-per-unit attribute. Diagrams and charts can lack a physical scale. The audit did not independently verify every callout, label or dimension. Use the cited source when exact measurements matter.

## Drawing follow-up

After the initial [Phase III deployment](https://github.com/jamescashio/atlas/actions/runs/52379565355), a second pass measured horizontal label bounds in feet and metres. It identified text outside drawing frames, section indicators over dimension labels, overlapping timeline captions and callouts for objects outside the illustrated view. Changes to 45 sheets address these issues. Selected examples include [A-01 callout 18](https://cashio.us/atlas/a-01/?study=draw&drawing=detail), [A-10 program timeline](https://cashio.us/atlas/a-10/?study=draw&drawing=upg), [P-02 framing](https://cashio.us/atlas/p-02/?study=draw&drawing=ga), [P-17 dimension spacing](https://cashio.us/atlas/p-17/?study=draw&drawing=ga) and [X-04 mission labels](https://cashio.us/atlas/x-04/?study=draw&drawing=missions).

The drawing checker compares bounding boxes in SVG coordinates. It skips hidden variants and permits intentionally masked detail crops. It flags substantial text overlaps and edge clipping. Small tangencies, leader lines, rotated text, transitions and alternative configurations still need a visual check. Run it after changing a font, scale, translation or callout.

## Browser measurements

One paired local Chrome run at 1440 × 900 measured animation frame intervals over 1.6 seconds per mode after initial loading. The last column counts attempted renders of the covered scene while Study was open. A frame interval includes browser scheduling. It cannot isolate GPU time. Repeat measurements on the same hardware before drawing conclusions about small differences.

| Sheet | Main median, ms | Study median, ms | Study 95th percentile, ms | Covered scene renders |
| --- | --- | --- | --- | --- |
| P-17 | 9.3 → 9.2 | 7.7 → 6.9 | 11.4 → 7.2 | 388 → 0 |
| A-01 | 14.2 → 13.9 | 8.9 → 7.0 | 12.0 → 7.1 | 348 → 0 |
| X-04 | 8.6 → 9.1 | 9.1 → 6.9 | 11.2 → 7.1 | 352 → 0 |

The largest comparison file fell from 159,532 to 158,944 bytes. The full set increased from 13,891,282 to 14,089,206 bytes as more geometry was retained. Study loads comparison files on demand. The shared player and Study entry scripts grew by 5,650 bytes combined before compression. A-01 emitted 256 WebGL warnings in the baseline timing run and zero in its paired retest.

## Verification and repeatable checks

The local sweep covered 114 mobile sheets at 390 × 844, four camera angles each, and 114 desktop tours at 1240 × 820, three sampled chapter positions each. Image comparisons ranked changes across 456 angled views and 342 tour frames. Review the largest changes visually. Camera settling, lighting and secondary-view initialization can affect frame differences. A raw canvas capture omits the HTML loading cover over the secondary view.

All 1,542 chapter entries were exercised with explicit seeks and a simulated native speech queue. There were no mismatched transcripts, lost utterances or overlaps in that run. The clock tests cover slow speech, interruptions, stale callbacks, page restoration, pause, resume and the last chapter. Browser voice quality, every frame of continuous playback, Safari and physical-device speech remain outside this run. All 114 comparison subjects rendered in both WebGL and the software viewer. A separate 820 × 1050 touch test checked search, saved views, favorites, unit persistence, keyboard controls, printing and overlays.

Run from the checkout with Python 3, Node.js, Chrome and Playwright available. Set the SHOTS environment variable to a different directory outside the repository for each capture pass. Use the same versions of the capture scripts on both revisions. A clean baseline checkout is optional for the benchmark.

```sh
python -B tools/safety_check.py
node --test tools/check_narration.cjs
node tools/check_navigation.cjs
node tools/check_study.cjs
STRICT=1 node tools/check_drawings.cjs
node tools/bench.cjs ../atlas-baseline
SHOTS=../angles-after node tools/inspect.cjs
SHOTS=../tours-after node tools/audit.cjs
node tools/compare_strips.cjs ../angles-before ../angles-after 4
node tools/compare_strips.cjs ../tours-before ../tours-after 3
```

For a geometry change, rebuild only the intended subjects with a command such as `node tools/bake.cjs x-04` in a working branch. Inspect the resulting plate and re-run the size, source and visual checks. The release limit is 160,000 bytes including the header.

## Rollback

Start a recovery branch from the latest main. Identify the Phase III commits after 09e375d in the repository history. Revert only those commits, newest first. Keep intervening work when resolving conflicts. Run the checks above and review the public diff before merging the recovery branch. Wait for the check and publish jobs. In a clean browser, verify the register, A-01, P-17 and X-04, including the script and model revisions. Keep the existing history intact.
