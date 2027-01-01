# Cashio Arms Atlas

114 interactive drawings of military aircraft, ships, missiles and vehicles from 20 countries and three joint programs.

**Open it: https://cashio.us/atlas/**

Each sheet has a live 3D model you can turn, scaled drawings, dimensions in imperial and metric units, sound effects and a list of sources. Everything is drawn from public sources. Figures that no one has published are marked as estimates, and the shapes are schematic.

## Studio and films

Choose **Watch film** for a 60-second tour. On the [F-35B](https://cashio.us/atlas/a-10/?study=museum&room=feature&film=1), scrub to 10 seconds for the illustrated cutaway, 20 for the lift fan or 40 for the ship landing. Drag to pause and look around. Press Play to rejoin the moving camera. The 16-second feature and 24-second opening remain available.

Studio shares playback speed and inspection position with the feature viewer. Live scene keeps its own mission timing. In **Follow**, select a moving component or, on rigid exhibits, a section of the model. **Then & now** can turn two exhibits together at the same scale and play their dated milestones. **Collections** opens the guided playlists. **Wallpaper** fills the screen with the model and offers optional music. Press Escape to leave.

### Reproducing the Phase XV checks

The [per-exhibit checks](tools/quality15.csv) cover all 114 models. The counts describe the rendered geometry, pigment values, vertices with image coordinates, named motion tracks and selectable follow targets. A rigid model can have follow targets without moving joints. Size is the compressed scene in KiB. The tests compare a frame before and after seeking, switch lighting and exercise the controls. The local Chrome time in milliseconds includes page startup and concurrent testing. It varies by machine. These checks cannot establish real-world dimensional accuracy.

With Chrome and Playwright available, run these commands from the repository root.

```sh
node tools/build_scenes.cjs
node tools/check_finish.cjs
node tools/check_movie.cjs
node tools/check_handoff.cjs
node tools/check_hangar.cjs --all
node tools/check_pegasus.cjs --all
node tools/check_phase15.cjs --all --report
```

## What is in here

| Path | What it is |
| --- | --- |
| `index.html` | The register: every sheet, search, size ladder and comparisons |
| `a-01/` to `x-04/` | One folder for each sheet |
| `img/`, `loop/`, `sfx/` | Card pictures, short preview clips and sound effects |
| `og/` | Pictures shown when a sheet is shared |
| `hall/` | The 3D front hall: six models from the sheets as plain geometry, and the code that draws them |
| `vendor/` | Three.js 0.185.1, used to draw the models |
| `tools/safety_check.py` | Checks every file for private data and broken links before it is published |
| `sheet.js` | Browser narration, playback timing, model finishes and wing outlines shared by the sheets |

## Spoken captions

Open the sheet menu and switch on **Spoken captions**. The browser remembers the setting. A demo opened from a link may ask for a tap on **Hear narration**. Sound effects have their own switch.

Pause keeps the current chapter in place. Resume continues it and Replay starts that chapter again. In **Study → Chapters**, select a caption to start there.

Each guided section waits for both the animation and the last spoken sentence, followed by a short pause. Replays hold at the next caption when needed. Skipping or stopping a tour interrupts the current voice. If the browser has no working voice, the original timed captions continue.

`tools/check_wide.cjs` runs before every publish. It opens the front page and three sheets in Chrome at 3440, 2560 and 1440 pixels and on a phone, and stops the publish if the model is off center, a control leaves the screen, the page scrolls sideways, the layout moves after it appears, a sheet has no play bar, plain word searches miss their sheet or the narration button covers the caption. Add `--all` for every sheet. It needs Chrome, `playwright-core` and the built scenes.

`tools/boot.py` adds the first paint block to each page in the Pages build: the stylesheets, the script preloads and the title card that covers the page while the layout is assembled. The versions come from `study.js`. It also adds `rollout.js`, a small ground crew that stands on the title card, then on a sheet's loading screen while the model is built, and answers when a visitor sends for a sheet on a slow line. It moves by transform and opacity only, and stands still for a visitor who prefers reduced motion. `tools/register_index.py` adds plain words to the search index from the cards and `study/register-words.json`.

Run `node --test tools/check_narration.cjs` from the repo root to check timing and sheet integration without playing audio. When editing `sheet.js`, update its query string on each sheet to the first 12 characters of its SHA-256 digest. The test checks that every sheet loads the same revision.

## Study a sheet

The title strip keeps the name and three reference figures above the live model. Use **Camera** for the sheet's own viewpoints, **Parts** for numbered labels and **Data** for telemetry. The quick switches remember your choice in this browser. Choose **3D studio** in the title strip to inspect the simplified comparison model. From the sheet’s Compare section, **Compare in 3D** opens both subjects together.

In the studio, choose **Focus** to expand the canvas. On a phone, use the expand icon. Escape returns to the controls. Use **Fit** to center the view, or double-click to reset the angle. Zoom with the wheel, a pinch or the plus and minus keys. While zoomed in, pan with Shift and a drag, Shift and the arrow keys, or two fingers. Saved views and shared links retain that offset.

The fitted Side and Plan views show model length. Front shows width. The dimension line appears when there is enough space for it. It goes away on a free rotation, section, overlay or zoom. Amber values indicate estimates. The scale bar works in all views. [Open an example with KAAN and F-22A](https://cashio.us/atlas/p-17/?study=compare&with=a-01&view=side).

Press **/** on a sheet or choose **Study → Explore** to find a neighboring or related exhibit. Use the star to save a favorite. **Save view** keeps one camera setup in this browser. **Copy link** shares the view without sharing your history. Feet are the default. Changing units also updates the sheet.

In **Drawings**, select an original drawing or the dimensioned model views. Use **+** and **−** to zoom, the arrow keys to pan and **0** to fit. Drag a zoomed drawing or scroll it by touch. Where a registration is available, **3D outline** projects the comparison model over the drawing.

See [Phase III comparisons, measurements and verification](docs/phase-iii.md).

## Pegasus studio

Open the [F-35B](https://cashio.us/atlas/a-10/) and drag the model to turn it. Pinch or scroll to zoom. Use the view dock for side, top, X-ray and exploded views. Select a surface to inspect it. The graphics selector shares the museum’s Auto, High, Ultra and Light settings. The compact model stays available on browsers without WebGL.

Choose **Live scene** to see the original setting. The demo, camera, parts and data controls also open that scene. **Compare** opens the paired view. **Museum** opens the gallery with Explore, Watch, Engineer and Compare on its floating dock. The panel button gives the model more room. The original sheet links, drawings, references and spoken chapters remain accessible.

Run `node tools/check_pegasus.cjs --all` for the desktop and phone fallback layouts. Run `node tools/check_pegasus.cjs --gpu` for the five detailed flagships. The studio uses the cAshIo artwork and locally hosted [Figtree](study/figtree-OFL.txt).

## Phase XII · Motion and close inspection

Try [the F-35B lift fan door](https://cashio.us/atlas/a-10/?study=museum&room=engineer&at=6.4&joint=Lift+fan+door&track=1). **Play part** cycles the selected assembly through its authored motion while the rest of the film stays at the same time. **Pause part** holds the pose. **Rejoin film** restores coordinated movement. The ten rigid exhibits remain turntable studies.

- **Watch** and **Engineer** now share one scene. Save a before view, move a part, then orbit or zoom. **Link angles** keeps the saved pose at the new camera angle. Switch it off to freeze the left image, or use **Swap sides** to reverse the comparison. A comparison lasts until you clear it or leave the player.
- In **Cinema**, use **Settings** for the camera, speed, graphics and audio channels. Press **C** for captions, **K** for playback, **J** or **L** to move a tenth of the film in either direction. Speech resumes from the last reported word when the browser provides word boundaries. Without that support the passage may restart.
- The [collection shelf](https://cashio.us/atlas/) links to the flagship films, moving parts and 17 illustrated galleries. The latest six include the F-22A, B-52J, Growler, Virginia, Fujian and River class. The spaces and controls are schematic. [Search for an interior](https://cashio.us/atlas/a-10/?study=museum&room=search&q=wheelhouse) or open [a bridge](https://cashio.us/atlas/p-29/?study=museum&room=inside). Playback position and caption preference stay in browser storage.
- In **Evidence**, drag the [split view](https://cashio.us/atlas/a-10/?study=museum&room=sources&review=1&outline=split&divider=43) or open a [region of disagreement](https://cashio.us/atlas/a-14/?study=museum&room=sources&review=1&outline=differences&region=1). The viewer reports pixel counts in nine regions. Switch between plan and side views on the [X-76](https://cashio.us/atlas/a-14/?study=museum&room=sources&review=1) and [L-05 carrier](https://cashio.us/atlas/l-05/?study=museum&room=sources&review=1&projection=side).

Run `node tools/check_studio.cjs` for the five featured mechanisms and fullscreen controls. Use `node tools/check_interiors.cjs`, `node tools/check_audit.cjs --all`, `node tools/check_finder.cjs` and `node tools/check_flight_effects.cjs` for gallery, comparison, search and film checks after building scenes.

## Living Machines · Phase XI

Start with the [F-35B arrival](https://cashio.us/atlas/a-10/?study=museum&room=feature&intro=1) or [follow its lift fan door](https://cashio.us/atlas/a-10/?study=museum&room=engineer&at=6.4&joint=Lift+fan+door&track=1). The four main study modes are **Explore**, **Watch**, **Engineer** and **Compare**. The second row opens Search, drawings, evidence, tours and the rest of the collection.

- **Watch** offers a 24-second opening for every exhibit. The five featured films add landing, wing and rotor motion, atmospheric reentry or deck activity. The other prologues use the individual feature scripts and camera paths. **Cinema** fills the window, requests fullscreen where available and hides controls after inactivity. Move the pointer or tap to bring them back. **Narrated ½×** uses the browser voice and holds the film at a passage boundary until speech finishes. Music and effects remain opt-in.
- **Engineer** offers illustrative flow, thermal and force diagrams. The colors and arrows are teaching aids. They do not represent measured values or a simulation. **Track assembly** follows a moving part in the detailed model. **Save before view** captures a temporary image in memory. Move the film, drag the comparison divider, then choose **Clear comparison**. Changing the camera changes the right side only.
- **Explore** retains the original dimensions and source geometry. Close inspection refines rounded faces on supported detailed meshes within a vertex budget. The Auto setting samples real frames during activity and can reuse a conservative starting resolution for this browser session. Explicit graphics choices take priority.
- Eleven illustrated galleries are available from **Inside**. The original five are joined by the X-59, C-130J, landing ship bow, frigate hangar, F-110 and EagleEye headset. Other subjects open sectional models. Interiors and moving details are interpretive.
- [Search](https://cashio.us/atlas/a-10/?study=museum&room=search&q=lift%20fan) includes the component and table index generated with the scenes. [Origins](https://cashio.us/atlas/a-10/?study=museum&room=map) offers a globe and flat map. [Quiz](https://cashio.us/atlas/a-10/?study=museum&room=quiz) includes local achievements. Suggestions use the recent history on this device.
- The four low-overlap comparisons keep their original flags and show measured extents and photographic context. Of six exhibits without matched silhouettes, three have a one-dimensional cross-check. The other three link to visual references. Perspective photos never count as measured projections.

### Verification

Build the scenes with `node tools/build_scenes.cjs`. Run `node tools/check_living.cjs` for the featured WebGL exhibits and add `--all` for the 114 software views. `node tools/check_motion.cjs --all` checks moving centers against assembly bounds, large disconnects, sampled full-view clipping and exact rewind. The departing deck aircraft can leave the shot. These checks screen for visible regressions and cannot certify every contact or viewing angle. Run the companion tests in `tools/` for the flight effects, interiors, finder, globe and quiz, followed by `python -B tools/safety_check.py --visual`.

## Engineering in Motion · Phase X

Start with the [F-35B engineering lab](https://cashio.us/atlas/a-10/?study=museum&room=feature&lab=1&at=6.4). **Watch → Engineering lab** opens the same controls on any exhibit.

- Drag the top slider to move through the coordinated sequence. Pick an independent assembly and drag its travel slider to pose just that assembly and its children. Select **Ghost poses** to compare several points on its path. **Rejoin film** or **Play** restores the original choreography. Poses are illustrations, and independent settings can combine positions that would never occur together.
- Try the [B-21 flying wing](https://cashio.us/atlas/a-02/?study=museum&room=feature&lab=1&at=9), [MV-75 conversion](https://cashio.us/atlas/l-04/?study=museum&room=feature&lab=1&at=8), [X-37B return](https://cashio.us/atlas/x-04/?study=museum&room=feature&lab=1&at=2.8) and [Ford elevator](https://cashio.us/atlas/s-05/?study=museum&room=feature&lab=1&at=2.5). Detailed WebGL supports independent controls on 104 exhibits. Ten rigid models have a turntable instead. Compact graphics and software rendering retain the illustrated feature, separation and sectional views.
- Slide the assemblies apart, select a cut plane and reverse it. Use **Reassemble** to close the gaps. For a picture, choose scene, day, sunset or night lighting, set exposure and select **Save clean 4K**. The PNG is rendered at 3840 × 2160 without navigation, labels or the exhibit footer. Compact views have less source detail. Automatic graphics adjusts resolution as demand changes. The lab shows render size and frame rate during movement.
- Select a sentence in **Transcript** to jump to its moment. The [documentary](https://cashio.us/atlas/a-10/?study=museum&room=documentary) offers 48 playlists, including origin, technology, era and engineering themes. Era uses the earliest milestone in each Atlas record. Music, effects and browser narration are optional.
- [Generations](https://cashio.us/atlas/a-10/?study=museum&room=generations) pairs drawings at a common scale with a shared, interactive chronology and links to synchronized 3D playback. Ten curated pairs and custom comparisons are available. Themed pairings do not establish a family tree.
- [Passport](https://cashio.us/atlas/a-10/?study=museum&room=passport) keeps visits, completed films and tour progress on the device. Resetting visits leaves completed films and tours intact.
- In [Evidence](https://cashio.us/atlas/a-14/?study=museum&room=sources&review=1), switch layers and enlarge the area of greatest disagreement. The compact X-76 matches the earlier drawing’s rotor angle but retains the shorter blades in the current model. L-11 uses the drawing’s side pose. A-16 projects the fin roots and tips around the same centerline. L-05 selects the carrier by its scene properties because drawing the silhouette can change the order of the trucks. X-03, L-06, E-02, E-03 and C-08 explain why an overlap percentage would be misleading.

## Explore the museum · Phase IX

- Start on the [museum floor](https://cashio.us/atlas/a-10/?study=museum&room=floor) to search all 114 exhibits across nine wings. Choose **Walk** and **Life size** to compare model dimensions with a 1.8 m person and 3 m building stories in WebGL. Estimates carry through to the comparison.
- The F-35B, B-21, MV-75, X-37B and Gerald R. Ford have [24-second openings](https://cashio.us/atlas/a-10/?study=museum&room=feature&intro=1) alongside their 16-second feature films. Choose the weather for applicable settings, slow playback to one-eighth speed or select a part and choose **Macro**. Music and effects remain optional with separate levels.
- **Inside** has three camera stops per flagship with adjustable lighting, bay covers or a moving hangar elevator. The [orbital bay](https://cashio.us/atlas/x-04/?study=museum&room=inside), cockpits, cabin and hangar are explanatory illustrations. The other exhibits and the software renderer use model sections.
- Select a hotspot in **Engineering** and open **Drawings**. The plan and side markers show the approximate position on the resting model. Tap a drawing to select the nearest part. **Copy moment** preserves the time, camera, focus, section and visual settings. Audio preferences stay on the device.
- The [curator](https://cashio.us/atlas/a-10/?study=museum&room=curator) answers questions from local exhibit material. Explore the feature, dimensions and outline evidence. Use the linked chapter, cited entry or sheet bibliography to check the context.

## Inside the Machine · Phase VIII

[Open the F-35B lift system](https://cashio.us/atlas/a-10/?study=museum&room=feature&at=7.2&director=engineering). In **Watch**, choose a Director mode. The selected time stays on the same 16-second timeline.

- **Cinematic** follows the feature with a directed camera. The five flagship sequences include the lift system, flying wing, proprotor conversion, spaceplane landing and flight deck. Flow and thermal effects are explanatory illustrations.
- **Engineering** lets you adjust **Skin reveal** while the model moves. Select a pin or use the component list, choose **Isolate** and press **Play** to follow one assembly. **Restore** brings the surrounding structure back.
- **X-ray** shows the surrounding surfaces as a translucent shell. **Free explore** hands over the camera. Drag to orbit, then resume playback to keep your angle.
- **Comparison** opens [Side by side](https://cashio.us/atlas/a-10/?study=museum&room=duet&with=a-02). Two models share rotation, zoom, timeline, frame stepping and playback speed. Each is framed separately. Use **Scale** for a common scale. The paired view is silent.
- **[Documentary](https://cashio.us/atlas/a-10/?study=museum&room=documentary)** plays the five flagships or all 114 chapters. Select **Listen** for browser narration. Each spoken caption can finish before the next begins. Optional music and stereo effects have separate controls.
- **Graphics check** measures rendered frames, then recommends Light, Auto, High or Ultra. The recommendation stays in the browser for up to seven days. **Apply** changes the preference. No benchmark is uploaded.
- **[Evidence → Drawing review](https://cashio.us/atlas/l-04/?study=museum&room=sources&review=1)** compares model silhouettes with registered Atlas drawings. An overlap below 90% is flagged for review. A drop exceeding three percentage points from its baseline fails the visual check. Unmatched exhibits have no score. The comparison measures agreement between illustrations.

All 114 detailed exhibits have time-based 3D motion. Of the 22 formerly static models, the [EagleEye headset](https://cashio.us/atlas/e-03/?study=museum&room=feature&at=7.2&director=engineering) and seven exterior studies separate parts for illustration. One exhibit shows the movement of the optics, three show hull or mooring motion and ten rotate as complete objects under a moving light. These are schematic views. Exploded spacing is illustrative. Software and compact modes use simplified sections. A network connection is needed for uncached exhibits and the soundtrack.

### Drawing registration

The review measures agreement between two Atlas illustrations. The scale, pixel thresholds and overlap calculation are unchanged. Schematic projections use the same illustrated root for A-22 surfaces and the same parked rotor orientation for L-04. A-04 excludes a clipped inset from the main silhouette. Its exterior ellipses and the appropriate rectangles and blade layers on A-05, S-13, P-12 and L-04 count toward the drawing.

The plan overlays for A-17, P-06, P-11 and P-12 use the center of the visible extents relative to each drawing origin, as do the S-13 side and front views. The plan-only offsets for P-16 and P-17 account for the aft fairings. P-18's deck elevators put the center of its visible envelope four metres to one side of the deck datum. These offsets preserve the drawing scale. 109 comparisons have baselines. They comprise 97 drawing comparisons, 11 projections from the same CAD source and one shared-profile comparison. Shared geometry can establish consistency only. Five exhibits lack a suitable matched outline and remain unscored.

## Watch and Inspect · Phase VII

Open [the F-35B lift fan](https://cashio.us/atlas/a-10/?study=museum&room=feature&at=6.7) and choose **Play**. The other four flagship films show the [B-21 wing](https://cashio.us/atlas/a-02/?study=museum&room=feature), [MV-75 conversion](https://cashio.us/atlas/l-04/?study=museum&room=feature), [X-37B return](https://cashio.us/atlas/x-04/?study=museum&room=feature) and [Ford flight deck](https://cashio.us/atlas/s-05/?study=museum&room=feature).

- **Watch** highlights a distinctive feature of each of the 114 subjects. Choose a shot, turn the model, play at half, quarter or one-eighth speed or advance by 1/30 second. Open **Inspect** to examine a pose and use **Back** to return. The detailed WebGL models have moving assemblies where the source geometry allows them. Other highlights use a moving camera, captions and illustrative overlays. Motion, cockpit perspectives, flow, heat and energy views are explanatory illustrations.
- Open **Settings** in the lobby or **Volume** in Watch to set music, effects and narration levels. Start **Music** and **Effects** separately. The score is [The Midnight Watch, take 2](https://suno.com/song/44179def-29d1-49d1-9c29-f30e7f79bce7), an original Suno instrumental. The browser loads it on demand and lowers the mix for narration. Settings are local to this browser.
- **Graphics** offers adaptive **Auto**, **High** for extra detail, **Ultra** for higher resolution on capable devices and **Light** for compact geometry. The lobby, Watch and Inspect share this setting. Without WebGL the viewer uses software projections.
- **Scale** offers six suggested pairs and room for up to four subjects. **Discover** lets you build a personal tour and resume it later. On small screens, **All tools** opens the full list of views.

## Signature features · Phase VI

On any of the 114 original 3D sheets, select **Feature**. Each 16-second sequence introduces a particular design choice, then explains why it matters. The camera, moving gold highlight, annotations and captions share a timeline. Try the [F-35B in transition](https://cashio.us/atlas/a-10/?study=museum&room=feature), [B-21 flying wing](https://cashio.us/atlas/a-02/?study=museum&room=feature) or [X-37B return](https://cashio.us/atlas/x-04/?study=museum&room=feature). The highlights reflect editorial choices. Concept shapes and visual effects are illustrative.

- **Listen** uses the browser’s voice and holds the next caption until speech finishes. Voice and room sound are opt-in. Reduced motion opens a still view with manual controls.
- **Play original scene** starts the corresponding chapter. The same feature badge appears at that point during a guided demo. **Copy moment** pauses the film and links to that second. **Report visual issue** lets you save or copy a local report with the exhibit, screen dimensions and camera pose. No report is uploaded.
- [Walk](https://cashio.us/atlas/a-01/?study=museum&room=hall) streams nearby displays. Focus the canvas and use WASD, arrows or touch controls to move. Drag to look. Choose **Walk around** to view the full-size model from an eye height of 1.65 m. The software gallery uses individual projections. **View in AR** offers a rotating preview, scale presets and a USDZ export. Placing a model requires compatible hardware and browser support.
- [Scale](https://cashio.us/atlas/a-01/?study=museum&room=scale&with=p-17) compares two to four model envelopes, with a common ruler in all three projections. The 3D divider opens the first pair. [Evolution](https://cashio.us/atlas/x-04/?study=museum&room=evolution) includes 914 dated records from the sheets, 11 interactive program diagrams and links to related designs. Plans and forecasts reflect the dates of the individual sheets.
- The [Curator](https://cashio.us/atlas/a-10/?study=museum&room=curator) searches the current exhibit locally for relevant passages, feature notes, milestones and sources. Questions stay in the browser. The register includes a daily exhibit, a return link, visual categories and optional room sound.
- WebGL supports six additional surface finishes for aircraft, ships, submersibles, vehicles, equipment and flight systems. The model geometry comes from the existing exhibits. Only drawings with a compatible subject, pose and scale get overlays. The other 14 sheets retain the separate drawing and dimensioned model views.

## Museum · Phase V

[Open the F-22A](https://cashio.us/atlas/a-01/?study=museum) or select **Museum** on any of the 114 sheets. The compact subject loads first. WebGL can then use a separate copy of the detailed exhibit geometry. The F-22A, B-21, F-35B, KAAN and X-37B have custom groupings, finishes and notes. Other exhibits group surfaces by their position and extent. The original animations and comparison plates remain available.

- **Exhibit** lets you rotate, change lighting, select a layer and magnify it. Use Auto, High or Light detail. Choose [Exploded](https://cashio.us/atlas/p-17/?study=museum&mode=explode) or [X-ray](https://cashio.us/atlas/x-04/?study=museum&mode=xray) to inspect the display layers. Separation, finishes and internal shapes are illustrative. **Eye level** places the WebGL camera 1.65 m above the model base. Software mode uses a low-angle projection.
- **Blueprint** moves to a dimensioned plan. **Drawing** opens the original illustration with the model outline where available. **4K photo** saves a branded 3840 × 2160 PNG. **Kiosk** cycles through compact models. Pause, step through subjects or exit to restore the original view.
- [Tours](https://cashio.us/atlas/a-01/?study=museum&room=tours) include all five signature exhibits, the evolution of stealth, flight to orbit and ship silhouettes. Each stop pairs a camera angle and gold highlight with a caption. Browser speech finishes before the next stop. If voice playback fails, captions continue on a timer.
- [Origins](https://cashio.us/atlas/a-01/?study=museum&room=map) groups exhibits by country or joint program. The year filter uses the 32 events in the timeline. The approximate markers describe program origins.
- [Evidence](https://cashio.us/atlas/a-01/?study=museum&room=sources) separates estimates, illustrations, published figures, model checks and other sheet entries. When a direct citation is ambiguous, follow the original entry and use the bibliography. On 109 sheets, compare a projected mesh with a matching plan or elevation and check the origin of the reference. The score is the intersection of the two filled outlines divided by their union at the registered scale. It measures consistency within Atlas. External evidence is needed to establish real dimensions.
- [My collection](https://cashio.us/atlas/a-01/?study=museum&room=shelf) stores lists, favorites and progress in this browser. Use **Save favorites** or save one exhibit to open its model, text and drawings offline. **Install Atlas** uses the browser’s installation prompt where available. External links, streaming media and network voices require a connection. Clearing browser data removes local saves.

## Study controls

- Select a numbered part on a sheet to focus it and read its description. Follow the link to its drawing when a match is available. Use the chapter camera for gentle moves during browser narration. Reduced motion is respected.
- [Compare KAAN and the F-22A](https://cashio.us/atlas/p-17/?study=compare&with=a-01&view=plan&wipe=47&ref=car). Drag the divider or focus it and use the arrow keys. Add a 6 ft person, 15 ft car or 120 yd football field including both end zones at the model scale.
- Use **Match drawing** to project the model over a registered view. There are 142 registered drawings across 111 sheets. The overlay uses the drawing scale, so differences in the schematic shapes remain visible. All 114 sheets have dimensioned model views.
- [Start the gallery](https://cashio.us/atlas/a-01/?study=compare&gallery=1) or [browse the timeline](https://cashio.us/atlas/a-01/?study=timeline). The timeline links 32 selected events to exhibits and comparisons. A family milestone can predate the illustrated variant.
- In the studio, **View in AR** uses subject A. Select a 40 cm tabletop model, a 1 m floor model or actual model scale. Compatible devices can place it with WebXR or Apple Quick Look. The browser can also save the generated USDZ. Physical placement depends on the device and its tracking.

## On a phone

Phones get the same page with less work for the browser: sections far from the screen are set aside until you reach them, a picture stands in while the model is built, and parts of the model too small to see are skipped. Larger screens are not affected. To see the full page on a phone, add `?full` to the address.

## Run it on your own machine

The pages expect to live at `/atlas/`. Clone this repo into a folder named `atlas`, then from the folder above it run:

```
python -m http.server 8000
```

Open http://localhost:8000/atlas/

## Study

Open Study from the featured model, the sheet header or the phone dock to browse drawings, print a view, read or replay a chapter, or find a related sheet. The current chapter, recent sheet codes and Study unit preference stay in this browser. Clear recent sheets from Explore or the register.

The 3D studio loads simplified comparison models on demand. Each sheet has a named subject. For scenes with several objects, the picker identifies the individual object used. X-02 uses a schematic based on the GBI profile from its lineup drawing. Both subjects share a scale and camera. Model views use the same geometry for plan, side and front, with an independently fitted angled inset. The dimensions include protrusions. These are illustrations. Only drawings with a known registration and scale offer a projected outline. The original sheets keep their own models and tours.

Switching tabs and reopening Study preserves the comparison on that page. Copy study link captures the subjects, overlay, surface, viewing angle, zoom and section plane. A lightweight software renderer supports rotation and printable views in Study if WebGL is unavailable. Automatic orbit uses WebGL.

Example links include [paired models](/atlas/p-17/?study=compare&with=a-01), [drawings](/atlas/a-01/?study=draw), [model views](/atlas/p-17/?study=plate) and [chapters](/atlas/x-04/?study=tour).

## Building the secondary models

Run `node tools/build_scenes.cjs` before detailed Documentary or Side by side tests. Chrome and Node are required. Windows also uses Playwright. For a quick preview, pass the desired exhibit IDs as arguments. The Pages build runs this automatically as part of `python -B tools/version_study.py --write` in its disposable checkout.

The exporter reads the local exhibit geometry and motion, runs a decode check, and writes compressed data files under `scenes/`. Those generated files are published by the build and excluded from version control. A linked view loads only the model data that it needs, keeping the site's restriction on embedding pages intact. A compact view is available while a model loads or when a secondary asset is unavailable.

## Model and navigation checks

- Run `node tools/check_director.cjs --all` to exercise engineering, component selection, isolation, X-ray, camera modes and phone layouts.
- Run `node tools/check_documentary.cjs` and `node tools/check_duet.cjs` for the two players. Use `--all` for their complete collection runs. Set the environment variable `CPU=1` to exercise software rendering.
- Run `node tools/check_calibration.cjs` and `node tools/check_audit.cjs --all` to check graphics recommendations and drawing review.
- Run `node tools/check_lab.cjs --all` for the engineering controls and `node tools/check_finishes.cjs --all` for lighting and cutting planes. Use `node tools/check_generations.cjs`, `node tools/check_passport.cjs` and `node tools/check_programmes.cjs --all` for the paired timelines, visit record and playlists.
- Run `node tools/check_openings.cjs`, `node tools/check_galleries.cjs`, `node tools/check_floor.cjs` and `node tools/check_guide.cjs --all` for the openings, interiors, shared views, museum map and curator. Set `CPU=1` for the software gallery checks.
- Run `node tools/check_cinema.cjs` for playback, sound levels, camera controls, graphics quality and responsive layout in muted Chrome.
- Run `node tools/check_motion.cjs --all` to check the motion of the detailed assemblies and verify that the original models stay intact.
- Run `node tools/check_personal_tours.cjs` for tour building, resume, the Back button and same-scale comparisons.

The Pages build runs `tools/version_study.py --write` in its temporary checkout before testing. All 115 entry pages receive the same content-based Study script URL. Run `python -B tools/version_study.py` without arguments to check every script tag without changing the source pages.

- Run `node tools/check_signature.cjs` to check all 114 feature animations in Chrome with Playwright. Set `CPU=1` for software mode. Pass individual sheet IDs to review a selection. Set `SHOTS` to a local directory to save frames for review.
- Run `node tools/check_phase6.cjs` to exercise the new museum rooms, original scene handoff, delayed narration, saved moments, private reports and AR export. It uses a controlled voice for reproducible timing.

- The existing publish check runs `python -B tools/safety_check.py`. It checks Study references, catalog coverage, file sizes, mesh dimensions and triangle indices.
- Run `node --test tools/check_narration.cjs` for narration timing checks.
- Run `node tools/check_collection.cjs` in Playwright with Chrome to exercise the detailed Museum, view controls, phone layout, origins and evidence for every exhibit. Set `CPU=1` to check the software fallback.
- Run `node tools/check_visits.cjs` for lighting, photo dimensions, kiosk recovery, guided visits, map filters, evidence links and offline storage in a disposable browser context. The test simulates speech completion to verify sequencing.
- Run `node tools/check_exhibits.cjs` to test every live sheet at desktop and phone widths, including quick controls and the position of the model, title and sidebar. Append sheet codes to limit the run.
- Run `node tools/check_museum.cjs` with Playwright and Chrome to exercise the divider, guides, gallery, AR file, timeline, synchronized drawings and chapter transitions.
- Run `python -B tools/safety_check.py --visual` with Node and Chrome to check four projections per model, both unit systems, all registered overlays and 109 outline comparisons. A drop of more than three percentage points in a silhouette score stops publication. Windows also uses Playwright. The publish workflow runs these checks automatically. After reviewing intentional geometry changes, update the reference projections locally with `node tools/check_visual.cjs --record` and inspect the diff.
- Run `node tools/check_navigation.cjs` for touch controls, saved views, drawing navigation, unit persistence, the camera menu and direct comparison entry.
- Run `node tools/check_study.cjs` with Playwright and Chrome for the WebGL and software paths. It tests every comparison subject, restoring a shared view, switching tabs, loading a printable plate and reopening Study.
- With Playwright and Chrome available, run `node tools/inspect.cjs` for the mobile layout, drawing jumps, chapters, geometry and four camera angles per sheet. Append sheet codes for a targeted run. Set `SHOTS` to a directory outside this repository to save the four-view contact sheets for visual review. A nonblank render alone cannot verify accuracy.
- If the source model changes, review the subject path, metres per source unit, facing and excluded child paths in `tools/subjects.json`. Named options also support selecting a scene, removing pose rotations and turning upright objects into a side view. Rebuild affected files with `node tools/bake.cjs p-17` using the relevant sheet codes. Check orientation, dimensions and separation from staging objects before publishing.

## Credits

Made by Doug Cashio, https://cashio.us

The origins map uses simplified [Natural Earth land outlines at 1:110 million](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson), [public domain](https://github.com/nvkelso/natural-earth-vector/blob/master/LICENSE.md).

Three.js is copyright its authors and used under the MIT license in `vendor/three@0.185.1/LICENSE`.
