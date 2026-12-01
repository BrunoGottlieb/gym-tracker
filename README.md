# Gym Tracker

A personal, offline-first workout tracker with a light interface in Brazilian Portuguese. Built with React, TypeScript, Vite, Tailwind CSS, Dexie (IndexedDB), and a service worker.

## Customizable avatars and team levels

Bruno and Nick start again at level 1 / 0 XP using a shared cutoff of **2026-11-13 10:41:06 UTC** (07:41:06 in São Paulo). Only sessions finalized on or after that point count toward their levels; their histories, loads, assessments, weekly goals and flame records remain intact. Ivan keeps lifetime XP. The same rule applies to local data, restored JSON/cloud backups and teammate levels, without rewriting remote backups. Team metadata uses a fresh cache namespace to avoid showing old lifetime totals. A backdated session before the cutoff still saves normally and reports no new XP.

**Modo sandbox** previews every avatar item independently of the real level. Its control is hidden and the mode is disabled on every device without an explicit private-device grant. Previous automatically enabled desktop preferences no longer grant access. The implementation remains in the code; only the specifically authorized local browser exposes the control. The device grant and preview choices never enter JSON/cloud backups. Preview outfits are isolated per selected profile in a device-local storage key, never placed in training state or JSON/cloud backups. Turning the mode off immediately displays the real avatar and reinstates normal locks. The current member's local preview appears in the profile, header, home level panel and team, while teammate cards remain read-only. The home level panel and team now use larger waist-up crops; real XP and levels remain visible during a preview.

The approved soft miniature visual is used throughout the app as composited transparent images: profile, header, XP portrait, wardrobe and team. The former model renderer, rotation controls and Three.js dependency are removed. Twelve hairstyles, six hair colors and six skin tones are free. Hair and clothing layers share one registered canvas; long hair is split into front/back passes so it sits behind the body naturally. Image assets in `public/avatars/layered-v1/` are precached offline, with exact built-in generation prompts in `assets/avatar-layered-v1/`.

For new garment overlays, follow the explorer vest neckline. The transparent 1254 × 1254 source should include only the visible front collar, lapels and trim. Leave the opening and back of the collar transparent so the avatar's own neck and chin show through. Check the garment on the registered base in at least two skin tones and in the shop thumbnail before shipping. Existing sources with a painted rear collar are trimmed by the shared cutouts in `src/avatarImages.ts`.

**Perfil**, the header portrait, or the portrait beside XP opens only the currently selected profile. Teammates are read-only cards showing their avatar and level; they cannot open a wardrobe or change the selected person. Avatar updates target only `state.selectedPlan`, and malformed attempts to pass another owner in a patch are rejected. Viewing or changing appearance never modifies training history, loads or an active session.

The wardrobe has independent Head, Face, Moustache, Clothing and Extra slots, with 34 items spanning levels 1–24. Basic blue/coral/mint tops and a sports headband are free; premium looks include star glasses, a top hat, leather jacket and crown. The golden top unlocks at level 6, the skull T-shirt at 9 and the lavender hoodie at 12. The watch belongs to Extra. New face and moustache fields are optional so old backups and customized appearances remain valid. Unlocks use existing XP derived from completed personal history. Native SVG viewports frame each transparent equipment image consistently in cards; the full avatar retains registered compositing. The personalizer fills the viewport on phones up to 600px and is centered with a fixed footer on larger screens, independently of the page scroll position.

The second accessory wave adds rabbit ears (8), cowboy hat (20), scar (7), meme sunglasses (13), hoop earrings (5), short beard (6), full beard (15), Peruvian poncho (21), traditional tie (8) and bow tie (14). All use transparent registered image layers; exact built-in prompts are in `assets/avatar-layered-v1/wardrobe-wave2-prompts.md`. Headphones and crown have corrected skull/ear placement. A native SVG foreground pass reuses each original skin's hand pixels, excluding blue fabric, so garments sit behind the hands; the original blue top is unchanged.

Headphone arches and the crown's underside are composited behind the scalp and hair; separate native SVG front passes retain only the ear cushions and curved front circlet. Crown hairstyles keep their natural silhouette rather than being clipped horizontally. The skull T-shirt and leather jacket sit higher to cover the shoulders. `necktie-front-v2.png` contains only the knot/blade, with no visible neck loop; its saved equipment id and unlock level are unchanged. The original tie asset is retained, and the exact edit prompt is in `assets/avatar-layered-v1/necktie-front-v2-prompt.md`. `scripts/avatar-fitting-smoke.cjs` verifies layer depth with four haircuts and renders focused fitting previews using isolated browser data.

The authorized private sandbox also previews every celebration glow at level one. Glows are stored alongside device-local outfit drafts, independently per selected profile. Settings, celebration previews and workout results use the local glow while sandbox is enabled. Real XP, rewards and JSON/cloud backups remain unchanged; unapproved browsers keep normal level locks.

Avatar configuration is stored per routine profile in IndexedDB and JSON/cloud backups. Restoring a profile preserves the other profiles' avatars. Customized cloud avatars prevent an otherwise empty backup from being treated as an untouched seed. Teammates' levels and appearance are read from existing cloud backups, cached for offline use and refreshed on reconnect, every minute while visible, or using the refresh button. Unknown levels are shown explicitly until data exists. Reading team data never imports another person's workout history.

`src/avatars.test.ts` and `src/avatarImages.test.ts` cover free choices, level gates, owner isolation, every image mapping, validation and backup/restore. Browser checks cover the full wardrobe, responsive layout, persistent current-profile edits, read-only teammates and offline image layers without WebGL.

`node scripts/avatar-wardrobe-smoke.cjs` runs these browser checks with isolated, mocked cloud data (no real backups are written), including all new items, combined outfits, centered dialogs after scrolling and full-screen phone layouts at 320/390/600px. Configure `PLAYWRIGHT_MODULE`, `CHROME_PATH` and `APP_URL` as with the other smoke scripts. Exact accessory-generation prompts are in `assets/avatar-layered-v1/accessory-prompts.md`.

`node scripts/avatar-sandbox-smoke.cjs` verifies the XP restart, unchanged Ivan levels, local sandbox persistence and backup isolation, real level locks, waist-up responsive portraits, every matching Nick/Ivan animation and offline rendering. It prepares fictitious history with Vite SSR and mocks all cloud requests.

`src/motionCatalog.ts` makes all existing two-frame exercise demonstrations available across every profile and workout, including unchanged saved plans and temporary exercises. Matching older names reuse the same movement for machine chest press, supported machine row and straight-bar cable curl. Distinct equipment (e.g. machine Scott vs free-bar Scott, unassisted vs assisted pull-ups) retains its own artwork. Catalog/editor/progression/history thumbnails and workout covers resolve from the same shared registry. This changes presentation only; exercise identities, prescribed sets, loads, session snapshots and custom image selections stay intact.

## Ivan and Sunday-first calendars

The saved plan keys remain `original` and `sheet`; only their visible labels change to **Bruno** and **Nick**, preserving installed users' current selection and customized routines. The additive `ivan` plan contains Push Monday, Pull Tuesday, Legs Wednesday, Upper Friday and Lower Saturday. Thursday and Sunday are suggested rest days; browsing and recording any workout remains unrestricted.

Ivan's per-exercise counts are preserved exactly, giving totals **19/19/18/21/21**; the supplied Legs total of 16 and Lower total of 18 disagree with their itemized series. Repetition targets are 12. Confirmed: “flexora / stiff” uses flexora with stiff as an explicit alternative, Upper's unilateral cable raise is lateral, and plank uses 60 seconds. Roman chair is represented as lumbar extension. An idempotent correction upgrades only the identifiable provisional 30-second plank default in installed Ivan routines/saved configurations and unstarted active entries; customized targets, completed entries and history remain intact. Rest defaults to an editable 90 seconds because none was supplied. These assumptions do not modify Bruno or Nick.

The catalog adds missing entries, reuses existing matching images for machine chest/shoulder presses, machine row, hammer curl and stiff, and adds seven independent built-in generated illustrations (58–64) for machine triceps, cable lateral raise, hip thrust, Roman chair extension, conventional deadlift, Smith squat and hip abduction. Original PNGs and exact prompts are in `assets/ivan-catalog/`; optimized WebP files are precached offline.

Both the home weekly strip and monthly history calendar start Sunday. The weekly completed total uses the same Sunday-to-Sunday local date range. `scripts/ivan-smoke.cjs` verifies an actual Sunday/month boundary, exclusion of the previous Saturday, exact series/schedule, original-plan preservation, edited-plan recovery, offline exercise images and phone widths.

## Local choice of training sheet

**Ajustes → Escolher ficha de treino** offers **Bruno** (the existing configuration, unchanged and selected by default), **Nick** (five routines transcribed from the supplied sheet) and **Ivan** (the supplied Push/Pull/Legs/Upper/Lower plan). There are no accounts or shared server records: each device/browser chooses independently and keeps its own loads and history. This is a routine selector for separate devices, not multiple isolated people on one device. Loads, notes and history remain on that device when switching sheets.

Choosing a different sheet requires confirmation and is blocked while a session is active. `src/routinePlans.ts` saves the current workout configuration before switching; returning restores its customized names, order, exercises and targets. The first switch never reseeds an existing user's routine. The selected sheet and saved configurations are included in JSON backups, validated on import and retained in IndexedDB/offline.

The photographed sheet has 8/9/8/7/8 exercises in A/B/C/D/E, with the printed 3/4 series, repetition pyramids, MAX, drop sets, 45-second rest, bi-set/tri-set descriptions and timed holds. Combinations are shown as instructions; the timer is still operated per exercise. The photo does not specify the machine model for “Remada no aparelho”, so that entry has a generic existing illustration and an explicit editable note. Weekdays are editable suggestions. No personal names, registration details or photograph are bundled. Sheet exercises preserve and allow editing their planned series; the original routine still starts each exercise at three.

`node scripts/plans-smoke.cjs` checks two isolated browser contexts, unchanged original routines and loads, sheet confirmation/cancellation, prescribed series, edited configurations, blocked switching during training, history, reload, narrow layouts and offline illustrations. Use the same environment settings as the main smoke checks.

## Searchable exercise catalog

The workout editor has an alphabetical preset catalog with name, illustration, primary muscle, three initial sets, target, repetition/time type and rest. Search ignores accents/case and also matches muscle labels and common aliases from the training sheet. Select a preset to add it or replace an existing exercise, then adjust any details before saving. Exercises already in the draft are disabled to prevent duplicate identities. Custom exercises and a separately alphabetized illustration selector remain available.

`src/exerciseLibrary.ts` is bundled static catalog data. Catalog expansion does not migrate or modify existing routines, loads, active sessions, notes or history. Selection changes only the editor draft until Save; Cancel discards all draft changes. New variants have distinct IDs so machine Scott, barbell Scott, seated/lying curls and calf variations do not share progression accidentally. The full catalog and illustrations are available offline after the updated service worker is installed.

The additions include all missing variants identified from the supplied training sheet, reusing the existing pull-up and articulated chest-press illustrations and adding 21 distinct illustrations (`exercise-37.webp` through `exercise-57.webp`). Source images and exact prompts are in `assets/exercise-catalog/`. The supplied personal training-sheet photograph is excluded from version control and deployment.

Catalog browser checks: `node scripts/catalog-smoke.cjs` using the same `PLAYWRIGHT_MODULE`, `CHROME_PATH` and `APP_URL` settings as the main smoke checks. Covers search, alphabetical order, full metadata, duplicate prevention, cancellation, replacement, saving, unchanged routines/loads/history, narrow screens and offline images.

## Light blue interface

Series completion is cumulative: tapping an uncompleted series marks it and every preceding series complete, for any session count. Tapping a completed series unmarks only that series, allowing corrections. This applies both to an ongoing workout and to the first series action that starts or confirms replacing a session. Batch completion triggers automatic rest once, and existing historical records are not rewritten.

The interface follows the approved minimalist mockup: an almost-white canvas, navy typography, blue primary actions, soft white workout tiles and coral/mint/yellow/lilac identity badges. The weekly blue panel derives its completed-session count from actual local-week history and retains the existing date buttons and muscle markers; no demonstration statistics are shown. Completed exercises and workout tiles remain pale green.

`src/theme.css` applies the shared visual system across training, progression, calendar, settings and dialogs without changing stored routines or data. Exercise illustrations, enlarged viewing, series adjustment, active-session browsing, rest controls and offline behavior remain available. The web page and installable app manifest share the new blue theme color.

## Extra series and rest vibration

**−1** and **+1** are grouped below the horizontally scrolling series buttons, with 44 px touch targets so the controls remain accessible on narrow phones. −1 removes the last uncompleted series only, never a completed entry, and leaves at least one series. Unmark a completed series before removing it. The session may have fewer than the default three series; its count survives reload, backups and history while the next session still starts at three. Removing a series while browsing a different workout uses the existing confirmation before replacing the active session.

Every exercise starts with three planned series. **+1** appends one uncompleted series to the current session only, preserving previous completion, load and timer. The added count survives reload and backup/restore, contributes to progress and remains in finished-session history. New sessions start from the usual three series. A horizontal series scroller keeps the page within the phone width, while the +1 button stays accessible; newly added series scroll into view. Session series are bounded at 100 per exercise for backup validation.

Adding a series while previewing a different workout uses the same explicit replacement confirmation as starting a series. Canceling leaves the original session untouched. Confirming adds the extra series to the new session without marking any series done or starting automatic rest.

Rest completion requests one 180 ms vibration independently of optional sound, guarded for unavailable or blocked browser APIs. Existing end-time deduplication avoids repeated pulses. Physical vibration depends on device/browser support and settings; a web timer cannot guarantee an alarm while the app is closed or suspended. Unsupported devices still get the on-screen completion notice.

## Browsing workouts while training

The app always opens on the workout grid, including after reload or restoring a backup with an active session. Opening a card only previews its routine: it does not create or replace a session. A sticky banner on other pages shows the active workout, completed-series count and a return action. The active session retains its load snapshots, marked series and rest timer while other routines are viewed.

Use **Iniciar treino**, or mark a series, to start a session. When another workout is active, the replacement confirmation appears only on these actions. Canceling preserves the original session. Confirming a series-triggered replacement starts the chosen workout and marks that pending series and all preceding series, including automatic rest when enabled. Updating a remembered load in a different workout preview does not rewrite the active session's load snapshot, even for shared exercise IDs.

The framing fixes in `assets/lateral-raise-corrected.png`, `assets/reverse-fly-corrected.png` and `assets/bar-pushdown-corrected.png` replace `public/images/exercise-19.webp`, `exercise-20.webp` and `exercise-23.webp`. Each now has a complete subject with clean edges, also in zoom and history. They were edited with the built-in image generation tool.

Shared edit prompt (exercise name and subject substituted per image): “Edit this exercise illustration: [exercise name]. Correct the broken atlas crop: REMOVE the stray fragments from a different illustration at the BOTTOM edge. Reframe with the ENTIRE athlete, full head, both feet, both hands, relevant equipment and machine completely inside the picture with generous clean margins, nothing cut off at top or bottom. Subject: [subject]. Preserve the same single adult man, sage green tank top, dark green shorts, thin dark outlines, cream background and flat illustrated gym app style. No text, borders, diagrams, extra objects, duplicated body parts or fragments from other exercises. Keep its exercise unmistakable and make the corrected asset suitable for a rectangular app thumbnail.”

Exact substitutions: “Standing dumbbell lateral raise” / “man facing front, both arms out sideways at shoulder height holding one complete dumbbell in each hand, both feet visible”; “Seated reverse pec deck rear delt fly” / “rear three-quarter view of man seated facing the machine chest pad, arms out gripping the two machine handles, full machine and both feet visible”; “Standing straight bar cable triceps pushdown” / “side view of man facing a cable machine, upper arms beside torso, both hands holding a complete straight bar near hips, taut high-pulley cable attached to middle of bar, full body including both feet visible”.

## Included

- Five editable workouts seeded from the supplied routine.
- Local illustrated exercise library, bundled for offline access.
- One load per exercise, with independent set completion buttons on one row.
- Load memory between sessions, resumable active workout, progress and session history.
- Clickable exercise illustrations in the workout, progression and history, with an enlarged viewer and additional zoom. Workout covers always open the workout directly.
- Named primary muscle group badges, editable in each exercise.
- A weekly calendar on the home screen and monthly calendar in history show the actual workouts performed on each local date, with chest/back/legs/shoulders markers and clickable daily records. Suggested weekdays never restrict which workout can be completed.
- Load progression per exercise: current remembered load, last completed session, personal maximum, date-based graph and session list. Unperformed exercises are excluded from progression.
- Personal machine/bank setup notes in the illustration viewer, saved per exercise and included in backups.
- Rest timer with 60/90/120/180 second presets, pause, resume, restart, and +30 seconds. A timestamp is used so backgrounding or reloading does not reset the countdown.
- Optional automatic rest after completing a set and an optional sound when the open app notices the timer has ended.
- Editing workout names, weekdays, exercise order, targets, rest times, exercise type, muscle group and illustration. Every exercise starts with three series; extra series can be added within a session. New exercises can be added and removed.
- Versioned JSON backup export, strict validation, and confirmed replacement on import.
- Installable PWA, with local images and application assets cached after the first successful online visit.
- GitHub Actions workflow for free GitHub Pages hosting, including repository subdirectory paths.

Per-set weights and actual repetition entry are intentionally omitted in favor of the approved simplified design. Targets remain visible; timed calisthenics exercises show their target in seconds. Body measurements are outside this version. Progress graphs show recorded loads, not estimated strength or training recommendations.

## Development

No development software is required on the user's phone. Development/build commands can be run in GitHub Codespaces or another cloud environment. This checkout was built with the runtime already provided by Codex; no system-wide Node or editor installation is needed.

```sh
pnpm install
pnpm dev
pnpm test
pnpm build
pnpm preview
```

Use Node 24 and pnpm 11. `pnpm-lock.yaml` pins the resolved dependency graph. Only the esbuild build script is allowed by `pnpm-workspace.yaml`.

`BASE_PATH` defaults to `/`. Set it to `/repository-name/` when building for a GitHub Pages project URL. Application images, service worker scope, manifest, icons, and generated assets use this base. The Pages workflow computes it automatically.

## GitHub Pages deployment

1. Put this project in a dedicated GitHub repository.
2. In **Settings → Pages**, choose **GitHub Actions** as the build/deployment source.
3. Push to `main` or `master`, or dispatch **Deploy Gym Tracker to GitHub Pages**.
4. Open the URL returned by the deployment. On Android Chrome, use **Install app** or **Add to Home screen**.

Repository: https://github.com/BrunoGottlieb/gym-tracker

Public application URL: https://brunogottlieb.github.io/gym-tracker/

The Pages workflow publishes the current `main` branch after its tests and build pass. No paid service, account system, or backend is used. Personal loads and session history stay in the device's IndexedDB and are not committed to the repository.

## Data and offline behavior

Data lives in IndexedDB under the origin of the installed app. New workouts begin with **0 kg**, since initial loads have not been supplied. Zero can also represent bodyweight with no additional load. The last entered load is reused the next time an exercise is opened. Completing a partial workout saves only the sets actually marked; unmarked sets stay visible as incomplete in history.

Writes are queued in order and persistence failures are displayed. The app keeps the in-memory state available for backup export when a write fails. Finishing a session preserves snapshots of exercise names and loads, so editing a routine later does not rewrite historical records.

Changing the hosting origin, clearing browser data, uninstalling in some browsers, or device storage pressure can remove access to local data. Export regular JSON backups from **Ajustes → Seus dados**. Import validates the full schema and asks before replacing existing records. A backup includes the current session and rest timer.

Service worker activation is offered as an explicit update. Offline assets become available after the worker finishes its first cache. Sound is optional and subject to browser policies; an OS notification or alarm while the app is closed is not guaranteed. Countdown timing is recomputed on reopening.

## Validation

`pnpm test` checks timer timestamps, completion/snapshot behavior, corrupt or incompatible backups, and IndexedDB persistence with fake-indexeddb. `pnpm build` typechecks and produces the production PWA.

`scripts/smoke-test.cjs` exercises the production app in a real browser: mobile layout, one load per exercise, completion persistence, reload, timer pause/resume, history, backup restoration and offline reload. It expects a preview at `http://127.0.0.1:4173` (override `APP_URL`) and an existing Playwright Chromium installation. `PLAYWRIGHT_MODULE` and `CHROME_PATH` can point to an already-provided runtime/browser, without installing a new browser.

## Illustrations

`assets/exercise-atlas.png` is the source illustration sheet generated with the built-in image generation tool for this project. `public/images/` contains the individual optimized WebP tiles. No remote images are needed at runtime. The illustrations are visual identifiers, not technical instruction for exercise execution.

Generation brief: “A six-column, five-row exercise illustration atlas, consistent sage green sportswear, cream background, thin charcoal outlines, one illustrated exercise per tile, no labels or photos; exercises in the same order as the seeded five-day routine.”

Source responsibilities: `data.ts` seeds editable routines; `domain.ts` handles validation, timing and session snapshots; `storage.ts` owns IndexedDB; `App.tsx` renders the application and queues state changes; `styles.css` controls the responsive light design.

## Version 1.1 updates

The corrected routine uses barbell incline bench press, pulley instead of pullups, chest-supported Hammer row, and a low-cable rope curl instead of dumbbell hammer curls. Tuesday and Friday pulley entries share a canonical exercise ID and remembered load. Replacing a distinct exercise does not import the old exercise's weight automatically. Archived exercise records remain browsable in **Evolução**.

Every current exercise has exactly three series, including custom exercises. An exercise row turns pale green as soon as all three are marked, and returns to normal when one is unmarked. A workout cover turns green and shows **Concluído** after a fully completed session is finalized on that local date; finishing a partial session does not mark the whole workout complete.

The chest day also includes **Supino articulado na máquina**, a seated chest press with independent machine levers. The leg day contains four leg exercises followed by **Abdominal no banco declinado** (head below feet, lying on the back) and **Abdominal militar (TAF)** (traditional bent-knee sit-up with feet on the floor). Stiff and hanging knee raises are removed from the current leg plan. Historical performed exercises and their recorded loads are retained.

The Thursday workout replaces the machine shoulder press with **Dips livres nas paralelas**. Dips are labeled as triceps, use three series, and store additional external load (0 kg means bodyweight alone). The old shoulder press load remains in storage and historical records; it is not copied to the dips load. The workout cover uses the new dips illustration.

Friday is now **Costas + bíceps**, with pulley, Hammer row, low cable row, straight-arm pulldown and two biceps exercises. Front lever and L-sit are removed from the current gym routine; no new home routine is created automatically. Historical calisthenics sessions remain available. Back exercises reused on different days share their existing load memory and progression.

The Friday cover intentionally uses the dips illustration, as requested, without adding dips to Friday's exercise list. In the shoulders/chest/triceps workout, dips and bar triceps pushdown are consecutive at the end, after the shoulder and chest movements. Existing active session logs are reordered by identity without changing load or completed-series data; historical session ordering is retained.

Primary muscle markers use custom local anatomical SVGs for chest, back, legs and shoulders, with the relevant muscle regions filled. The same markers are reused in exercise badges, the weekly strip, monthly calendar and legend. Text labels remain alongside the icons.

The home weekday is a suggestion only. Any selected workout can be completed on any day. Calendar records are derived from each saved session's actual local finish date and historical exercise snapshots, so editing the weekly plan does not move previous records. Multiple sessions on a date remain separately accessible. Completed whole-workout green states are independent of the suggested weekday. Partial sessions appear in the calendar with their actual completed set count.

`migrations.ts` upgrades existing installations and old version-1 backups without resetting loads or historical session snapshots. Known original entries are renamed; custom names remain untouched. Current plans and active sessions are normalized to three series; the past series counts in history remain unchanged. Already performed replaced exercises in an active session retain their snapshot, while unstarted removed exercises are replaced. New exercises are added to an ongoing matching session. The incline and Hammer corrections keep their existing identities because they clarify the exercise the user already intended. Tuesday and Friday Hammer rows share the same remembered load, notes and progression; the older Friday identifier remains readable.

`catalog.ts` supplies named muscle groups and the image catalog. `progression.ts` derives chronologically ordered session loads; `ProgressionView.tsx` draws the graph and current load library. A current load is saved immediately, even when that session has not been completed. Historical graph points are added only when a session is finished with at least one completed series for that exercise.

Additional local illustration sources: `assets/incline-barbell.png`, `assets/hammer-row.png`, `assets/rope-curl.png`. Optimized, offline-cached versions are `public/images/exercise-30.webp`, `exercise-31.webp`, and `exercise-32.webp`.

Further local sources: `assets/articulated-chest-press.png`, `assets/decline-situp.png`, `assets/military-situp.png`, optimized to `public/images/exercise-33.webp`, `exercise-34.webp`, and `exercise-35.webp`.

`assets/parallel-bar-dips.png` is optimized to `public/images/exercise-36.webp`. Prompt: “Free bodyweight triceps dips, adult athlete in sage sportswear supported on two simple parallel bars, near-upright torso, elbows around 90 degrees, knees bent behind with feet off the floor, complete station visible, flat illustration with cream background, no labels or photos.”

The incomplete preacher-curl bar illustration was replaced in `public/images/exercise-10.webp`, so the correction also appears when viewing previous session images. Source: `assets/preacher-curl-corrected.png`. Built-in image editing prompt: “Front three-quarter preacher curl, both upper arms on the pad, complete symmetrical EZ bar centered in both hands, both ends fully visible with matching round weight plates on the left and right, preserve the sage/cream flat illustration style.”

These illustrations were made with the built-in image generation tool. Shared prompt: “One full-body flat editorial fitness illustration matching the original sage sportswear, charcoal equipment and cream backdrop, thin outlines, no text or photographs, all equipment in frame.” Individual prompts: “Incline free-barbell bench press, visible 30-degree backrest and barbell rack”; “Seated plate-loaded Hammer row with chest supported and elbows drawn backward”; “Standing low-cable rope biceps curl at a crossover station, cable rising from floor to hands.”

## Navigation and illustration corrections (routine revision 10)

The **Treinos** navigation button always opens the home workout grid, including when a session is active. The resume banner returns to that session with its loads and marked series intact.

Workout A replaces articulated chest press with parallel-bar dips, after the voador and immediately before the two cable triceps exercises. It still has six exercises of three series. Dips share remembered additional load with workout D, and never inherit the machine chest-press load. History is preserved. A machine press already performed in the active session retains its snapshot; the replacement applies fully to the next session. The wider routine proposal discussed in chat is not applied.

The known overhead cable extension name is now **Tríceps francês na polia**. Its identity, remembered load and personal notes are unchanged; custom names and historical text remain intact.

Corrected local source assets, edited with the built-in image generation tool, are `assets/french-triceps-corrected.png` and `assets/calf-raise-cleaned.png`. The optimized app assets replace `public/images/exercise-4.webp` and `public/images/exercise-16.webp`, respectively, so old sessions also display the corrected artwork. Images are cached offline with revised precache fingerprints.

French triceps edit prompt: “Edit target: the attached exercise illustration. Create a corrected flat gym exercise illustration matching its cream background, sage tank top, dark green shorts, fine dark outlines. Show a clear full body SIDE PROFILE of an adult male performing standing rope overhead cable triceps extension (French press on cable), facing RIGHT into empty space, with the cable machine BEHIND his back on the LEFT. His face and eyes point to the RIGHT, away from the machine. Low pulley behind him at shin height; taut cable runs diagonally upward behind his back to the rope ends held just BEHIND his head. Both upper arms point upward beside ears, elbows bent, hands gripping both ends of one rope. Split stance, stable torso. Complete feet, head, hands, cable path and compact weight stack visible with generous margins. No cable crossing through body. Anatomically coherent two arms and two hands. No text, arrows, labels, borders, artifacts or other exercises. Keep the established simple illustrated app style, no photo.”

Calf illustration edit prompt: “Precise object removal edit of this seated calf raise gym illustration. Remove ONLY the stray black marks / cropped fragments along the TOP edge above the man's head and the stray fragments at the bottom border, replacing these with the same smooth pale cream background. Preserve the seated man, exact pose, sage clothes, complete seated calf raise machine with thigh pads and weights, outlines, shadows, framing, colors and style. Do not add text or objects. Keep the entire image otherwise identical.”

Additional prompts: “Seated articulated chest press, pushing two independent machine handles forward at chest height”; “Supine decline-bench abdominal sit-up with feet secured at the high end and head at the low end”; “Traditional military sit-up, feet planted, knees bent, arms across chest, torso lifting toward knees.”

## Approved application icon

Option A (white geometric dumbbell with mint accent on blue) is the installed PWA, browser tab and Apple home-screen icon. The approved source is `assets/app-icon-source.png`; its built-in image generation prompt is `assets/app-icon-prompt.txt`. PNG exports are 192/512 px for the manifest, 180 px for Apple and 32 px for the favicon. Versioned icon filenames make the artwork change discoverable by browser/launcher caches. No training data or application behavior changes.

## Seated leg curl illustration correction

`public/images/exercise-14.webp` now depicts a seated hamstring curl in side view: lap restraint above the thighs, legs extended forward in the starting position, with posterior calf/Achilles resting on top of the moving ankle roller. This replaces the ambiguous extension-like illustration for all existing references, including Ivan Legs/Lower and the catalog, without modifying exercise identities, series, loads, active sessions or history. Built-in generated source and final correction prompt: `assets/seated-leg-curl-straight.png` and `assets/seated-leg-curl-straight-prompt.txt` (earlier bent-knee artwork is retained as a source variant).

## Automatic completion prompt

Marking the last outstanding series opens the existing finish confirmation automatically when all exercises are complete, including cumulative taps, extra series, a one-series routine started by its first tap, and an explicitly confirmed session switch. Removing the final unfinished extra series also opens it. The session is saved to history only after **Salvar e finalizar**. Dismissing/continuing does not repeatedly reopen the dialog on timer ticks, load edits, navigation or reload; making the routine incomplete and completing it again can prompt again. Hydration and backup restoration do not trigger this prompt. `scripts/auto-finish-smoke.cjs` verifies these transitions in Chrome.

## Editing recorded sessions and Bruno Wednesday machines

Open a completed/partial record from History, calendar or progression and choose **Editar este treino**. The draft supports workout/exercise names, start/end local date and time, snapshot loads and targets, cumulative series completion, 1–100 series per exercise, and adding/replacing/removing exercises through the predefined catalog. Save validates the historical snapshot, retains session/workout identity, sorts history by corrected finish time and updates progression and calendar from the revised record. Cancel discards the draft. The current workout plans, remembered loads and ongoing session are kept unchanged. Dates retain their original seconds when their displayed minute inputs were not edited. A saved record must contain at least one completed series. Backups include the corrected history; this works offline.

Bruno's Wednesday routine now has six leg exercises. The default decline and military sit-ups are replaced by **Leg press horizontal com banco móvel** (fixed vertical footplate, moving seat) and **Agachamento no squat articulado** (pivoting lever with shoulder pads, distinct from sliding hack squat), each initially three series of 8–12. Both new exercises are also in the alphabetic catalog with distinct load identities and new images 65/66. The idempotent upgrade also updates an inactive saved Bruno plan; Nick/Ivan plans and active/finished session snapshots are preserved. The abdominals remain in the catalog. Only the known default name “Pernas + abdômen” changes to “Pernas”.

Source PNGs and built-in image generation prompts are in `assets/leg-machines/`. Unit checks cover record identity/validation, load isolation, progression/date corrections, backups and preservation during the Bruno migration. `scripts/history-edit-smoke.cjs` exercises cancellation, validation, editing, catalog selection, reload, calendar/progression updates, offline saving, image loading and 320/390/1280 px layouts.

## Clear cable movement illustrations and Friday Scott

The images for straight-arm pulldown (9) and bar triceps pushdown (23) show distinct starting poses and blue movement arrows. Pulldown reaches forward with nearly straight elbows and a shoulder-centered sweep toward the thighs; pushdown keeps upper arms near the torso and bends the elbows before extending the forearms downward. New built-in edited PNG sources and exact prompts are in `assets/pulley-movements/`; the existing WebP image indices are retained so all exercise/history references and offline caches receive the clearer artwork.

Bruno Friday replaces incline dumbbell curls with the same bar/EZ-bar Scott exercise used Tuesday (`preacher-curl`, image 10), and its cover is now Scott. The existing Scott load is shared, never copied from incline curls. Retired incline curls remain selectable in the catalog and archived history. A one-time `brunoFridayRevision: 1` upgrade also covers saved inactive Bruno routines, avoids duplicate Scott entries, preserves active/finished session snapshots and all stored loads, and leaves Nick/Ivan routines untouched. Subsequent custom cover edits are not overwritten.

`src/fridayUpdate.test.ts` verifies default/reloaded/saved-plan migrations, load identities, duplicates and preservation. `scripts/friday-scott-smoke.cjs` verifies installation upgrades from a legacy backup, correct cover/exercise/load, intact active and historical snapshots, image zoom and offline access.

## Weekly muscle overview and actual completed-series chart

Below the home workout grid, **Sua semana por grupo muscular** counts primary-muscle exercise appearances across every workout in the current plan. Repeated exercises on different workout days count each time; this is an exercise count, independent of planned/completed series. Existing anatomical icons are reused. All seven named groups are shown, including zeroes; custom/unknown exercises add an Other group when needed. Counts react to plan changes and edits.

Below the history calendar, **Séries realizadas por dia da semana** stacks actual completed-series averages by primary muscle, Sunday through Saturday, across the entire saved history. Only true `done` entries count, including extra series and partial sessions. The denominator is the number of distinct recorded local calendar dates for that weekday, not sessions, calendar weeks or scheduled workout days. Multiple sessions on the same date are summed first. Each group's sum is divided by the same weekday date count, including zeroes when that group wasn't performed on a recorded date. Days without records are excluded and displayed as dashes. Active/unfinished sessions are excluded. An explicitly recorded zero-series day counts as a zero observation. Historical snapshot muscle metadata is used; current plan edits cannot reclassify past sessions.

Tap/click or keyboard-activate a weekday bar to see total mean, each muscle's mean and the recorded-date sample size. Colors match the new home summary, with a labeled icon legend. Historical edits recalculate values and move observations between weekdays when finish dates change. These are read-only derived views; no database schema, workout, weight, timer or history changes are introduced. Calculations are memoized on plan/history references to avoid rescanning on rest timer ticks. Empty history, narrow phones, desktop and offline loading are supported.

Implementation: `src/trainingStats.ts`, `src/TrainingOverview.tsx`. Unit checks cover repeat exercise counts, completed flags, sample denominators, multiple sessions per date, snapshots, empty/zero records, immutability and historical corrections. `scripts/training-stats-smoke.cjs` checks placement, icons, means/segments/colors, details, live edits, saved-data preservation, 320–1280 px layouts and offline reload.


## Shared cloud streaks

The home screen automatically shares streaks between Bruno, Nick and Ivan, without login or room-code entry. The selected routine identifies the person. At the owner's explicit request, the group key is embedded in `src/streakConfig.ts`; it is a public group identifier, not a private secret or proof of identity. Anybody inspecting the app can use it to read or submit completion dates for all three profiles. Do not put a GitHub credential or third-party admin/API secret in this field.

Only new, identified, finished session snapshots whose entire `done` array is true qualify. New sessions retain the routine identity they started with. Untagged legacy history is excluded to avoid attributing somebody else's old workouts. Partial identified sessions send a removal event, so changing completion/date in the historical editor corrects the cloud record. Loads, exercises and complete history stay local; the API stores session ID, routine identity, completion date, server update time and weekly training-day configuration.

Counts use Brasília dates. Multiple qualifying sessions on a date count as one training day. Scheduled rest days preserve the sequence without incrementing it; training on a rest day increments it. Missing a past scheduled training day resets the current sequence. Today stays open until midnight. The selected routine's scheduled weekdays are uploaded; other people use their last synchronized schedule. Schedule changes apply to recalculation across the saved dates.

The hook retries when local history/plan changes, the browser becomes visible or reconnects, and every 60 seconds while visible. Offline history acts as a durable queue. Signatures are acknowledged after API confirmation; replay is idempotent. Cached friend status remains visible offline and is labeled accordingly. Database version 2 adds a separate `sync` table, preserving all existing workout data. This synchronizes completion dates, not workout history or remembered loads. Old devices must update before contributing.

The independent Sites/Vinext+D1 backend checkout is `streak-cloud/`, excluded from this GitHub repository. Project ID: `appgprj_6ae56c8635c881919835b7a045efa44d`. Its URL is public as explicitly requested by the owner for no-login access. Runtime `STREAK_ROOM_CODE` must match the public group key. GET and POST require that group identifier; it is not individual authorization. POST validates dates, routine IDs, payload size and batch size. Parameterized SQL and primary-key upserts prevent duplicate session events.

`src/streaks.test.ts` covers rest rules, missed days, duplicate dates, Brasília midnight, legacy exclusion and completion revocation. Storage tests cover a version-1 upgrade without data loss. With the backend on port 5180 and `.dev.vars` configured, `scripts/streak-api-test.cjs` checks the D1 contract; `scripts/streak-smoke.cjs` checks automatic two-device sharing, historical correction, offline finish/reload/retry, acknowledgement persistence and 320–1280 px layouts. Use only the local test database for these scripts.


## One group flame and animated daily celebration

The sequence is shared: any member's qualifying saved workout covers that Brasília calendar date for everyone. Multiple people/sessions on a date increment the group once. A group rest day is a weekday when **all three** saved schedules are resting; the existing default schedules therefore require Monday–Saturday and preserve Sunday. A missed past required day resets the shared count. The home panel displays one current/best count and badges for today's contributors, with accurate singular/plural names.

A full-screen blue native dialog celebrates the first available completion seen each day on this device. It waits for other dialogs to close and the page to be visible; cloud/cache and local completed records can trigger it, including a workout finished during the current visit. Its last automatic display date lives in the separate IndexedDB `sync` record `streak-celebration-seen`, not in workout backups. Reloading, switching routines and replaying don't reset the daily marker. Multiple known contributors are named together; the API exposes dates rather than timestamps, so the UI does not claim who finished first.

**Ver animação da chama** on home/settings opens a labeled preview, including on an empty/offline installation without creating workout records. **Repetir animação** restarts the entrance inside the dialog. The flat SVG flame uses a spring-like scale/rotation entrance, delayed inner ignition, a fading ring/brief sparks, staged title/counter and a subtle idle sway. CSS animations use transforms/opacity; reduced-motion preference removes all animation. The native modal traps focus, restores it on close, supports Escape, scrolls on short landscape screens and honors mobile safe areas. The compact Continue button stays near the bottom.

`src/streaks.test.ts` checks alternating contributors, once-per-date counts and collective rest. `scripts/celebration-smoke.cjs` uses a mocked cloud (never production writes) to check attribution, actual replay animation, daily suppression/new-day display, multiple people, preview without records, offline loading, unchanged workout data, reduced motion and 320 px/landscape/desktop layouts.


The flame entrance now lasts 2.6 seconds: a close-camera arrival from the upper left, perspective banking and a full spiral, followed by a damped landing. Eighteen staggered gold/cream embers trace the flight; twenty radial sparks and two offset rings mark arrival. The title enters at 2.15 s, the counter at 2.4 s; all transient particles have faded by the resting state. Reduced motion hides the trails and bursts and displays the final layout immediately. Replay remounts the whole choreography. The celebration smoke test seeks real browser animation timelines at 300/950/1900/3400 ms, checks distinct flight poses, live/faded particles and delayed text, and saves screenshots of those phases.


## Header flame and gentle idle fire

The home sequence card is replaced by a flame button beside the Gym Tracker wordmark on every page. It is gray with a zero when nobody has a qualifying completion today, and orange/yellow with the number of **distinct people** who completed today (0–3), independent of the total streak count. Clicking it opens **Quem manteve a chama?**, with today's named contributors, current/best group sequence, week markers, sync state and animation preview. The automatic daily celebration and the settings preview remain available; settings stay above personal data.

The existing flyby now banks gently between −24° and +12°, without flipping the flat artwork in 3D or spinning it upside down. After landing the SVG continuously varies its width/height while a warm radial aura softly pulses. Reduced motion disables movement and keeps a static subtle glow. `scripts/streak-header-smoke.cjs` checks the gray/lit states, duplicate-person counts, popup names, reload suppression/new-day celebration, header layouts at 320–1280 px, replay, reduced motion and actual continuing idle animation. The legacy celebration-smoke command delegates to this updated entry-point coverage.


## Minimal flame popup and personal completion message

The header badge now uses its own rounded, shaded flame mark on a soft tile, with the distinct-person count at its base. Its blue popup shows only group flame days and the names of people who trained today (or an empty state), plus Close. Sync and animation preview stay in settings. The counter label is now days of flame throughout the celebration UI.

When saving a fully completed session, the app makes a fresh, bounded read of today's cloud dates before saving. If that response and local history both show no completion today, the existing full-screen animation says **Você manteve a chama acesa!**. An old empty cache cannot by itself grant that message. If a fresh read is unavailable, the workout still saves and follows the regular named celebration flow; the app does not claim that this device was first. The first-completion decision uses the cloud read immediately before saving; simultaneous finishes on different devices are not serialized by the API. It is a cooperative streak rather than a competitive first-place ranking. Partial and repeated same-day workouts do not get a new personal first-completion screen. Opening the app continues to list all known contributors for today, with singular/plural grammar. The daily seen marker and manual replay behavior are preserved.

`scripts/streak-minimal-smoke.cjs` checks the minimal blue popup, unique people versus day count, personal first-finisher copy, a new remote completion missing from the old device cache, multiple names on opening, repeat/reload suppression and narrow/desktop layouts. Header/celebration smoke commands delegate to this updated test.


## Bruno balanced routine and muscle drill-down

The new five-day Bruno plan has six exercises per workout and the agreed series totals: Monday 13, Tuesday 15, Wednesday 18, Thursday 12, Friday 14. It retains one leg day and dips, replaces pulley with **Barra fixa assistida**, adds face-pull twice, and removes the French extension and straight-arm pulldown from Bruno's schedule. Thursday includes the TAF sit-up and timed plank. Saturday was discussed as optional and is not included in these five gym workouts.

`brunoPlanRevision: 1` applies the explicitly requested plan once on reload/import, including an inactive saved Bruno routine. It preserves remembered loads, exercise notes, timer, active-session snapshots and finished history. Nick/Ivan routines remain intact. Later edits to the new Bruno routine are not overwritten. Variable planned series are now supported by Bruno's editor and validated backups. Historical migration checks use the retained legacy seed and legacy migration layer, while `src/brunoPlan.test.ts` covers the complete old-to-new upgrade. Retired exercises remain in the alphabetic catalog.

Assisted pullups have their own load identity and image 68; they never inherit pulley or free-pullup weight. The input is labeled **Assistência** and explains that lower assistance is harder. Face-pull uses image 67. Images 3 and 29 now show start/end poses and directional arrows: high-pulley downward rope triceps extension versus low-pulley upward straight-bar biceps curl. Built-in imagegen source PNGs and exact prompts are in `assets/bruno-balanced-plan/`; WebP derivatives are served by the app and cached offline.

The weekly muscle tiles are buttons that open a list of actual exercises grouped by workout/day, with illustrations and planned series/metas. Selecting a row opens that workout. Counts use the same primary-muscle rule as the existing summary, including repeat appearances. Every workout displays a compact anatomical-icon count strip near the top. For an ongoing session it reads the preserved session snapshot, so the strip accurately describes the exercises currently displayed after an upgrade.

`pnpm test:e2e` now runs `scripts/bruno-plan-smoke.cjs` against the preview on port 4174 (or APP_URL); it prepares its legacy backup fixture through `scripts/prepare-bruno-fixture.mjs`. It verifies all five schedules and series totals, all seven group lists, navigation, active-snapshot counts, image decoding/zoom, assistance-load isolation, data preservation during old-backup restoration, responsive layouts and offline access. Earlier routine-specific smoke scripts contain historical layout/plan expectations and are retained as references.


## Optional Saturday at home

Bruno now has an **Em casa** workout on Saturday, explicitly marked optional: two sets of **Tuck front lever** (5–10 s, controlled technical holds) and two sets of **Elevação de pernas na barra fixa** (6–12 controlled repetitions, bent knees allowed). Existing illustrations 24 and 49 are reused; tuck has its own load identity and primary back classification. The five gym workouts are untouched by this additive update.

`brunoHomeRevision: 1` appends the optional home workout once to active/inactive Bruno plans, preserving weekday customizations, sessions and remembered data. Nick/Ivan remain unchanged. `Workout.optional` is validated, retained in backups and editable through a checkbox. Cards and the workout page identify optional status. Weekly muscle summaries include the optional exercises and disclose that inclusion.

The cloud schedule and local group calculation both use `scheduledTrainingDays`, which excludes optional workouts. Finishing a home workout still credits the actual completion date normally. This does not change other people's schedules: Saturday can remain a required **group** day because Ivan has a regular Saturday workout. `src/optionalHome.test.ts` covers additive migrations, other profiles, backup validation, optional schedule exclusion and completion credit. `scripts/optional-home-smoke.cjs` checks the card/editor, timed versus repetition targets, image loading, full completion and simulated cloud schedule/event payloads, history and offline reload.


## Bruno minimum of three sets and dumbbell incline

A follow-up request changes every planned Bruno exercise, including optional Saturday, to **at least three sets** and replaces barbell incline press with **Supino inclinado com halteres** (existing image 21). Gym series totals are now 18/18/19/18/18, with six optional sets at home. The four calf sets remain four. Bruno's editor enforces a three-set minimum; Nick/Ivan retain their own prescribed set counts. Session-only series removal still works independently of the planned prescription.

`brunoSeriesRevision: 1` applies the update once to active/inactive Bruno plans without changing current-session/finished snapshots, notes or remembered loads. Dumbbell incline uses `incline-dumbbell`, never copies the barbell load, and reuses its own saved load if present. Existing exercises with four or more sets are preserved. Unit coverage in `src/brunoMinSeries.test.ts` checks both load identities, snapshots, higher-set customizations and other profiles; browser checks verify the dumbbell image/name, all new totals and the editor minimum.


## Requested Wednesday/Thursday/Friday additions and clearer tuck image

Bruno adds **Cadeira abdutora** on Wednesday, **Abdominal no banco declinado** on Thursday and **Rosca corda no crossover** on Friday, three planned series each. Friday's biceps exercises are contiguous. Monday and Tuesday are unchanged; Monday dips remain three planned series, with +1 available for additional sets during a session. No Monday crossover or Tuesday low row is added by this request.

`brunoAdditionsRevision: 1` inserts each exercise once in the current/saved Bruno routine without replacing customizations, remembered loads, current/finished snapshots or Nick/Ivan plans. Existing manually added matching exercises retain their series and are not duplicated. Rope curls share their existing load identity across Tuesday/Friday. The gym exercise counts are 6/6/7/7/7 and planned series 18/18/22/21/21; optional Saturday remains two exercises, six series.

After the user confirmed **tuck front lever on the bar**, image 24 is replaced by a clearer built-in imagegen illustration: horizontal suspended torso, straight arms, a matched pronated grip like a normal pull-up, tucked knees and feet visibly clear of the support posts. The existing image index is retained so the home cover, catalog and exercise zoom use it consistently offline. Source PNG and exact prompt are in `assets/tuck-front-lever-v2/`.

`src/brunoAdditions.test.ts` covers additive/idempotent migration, manual duplicates, stored rope loads, session-only six-set dips, archived history and other profiles. The routine browser check verifies updated quantities, muscle drilldowns, images, backup upgrade preservation and offline access.


## Tuck front lever perspective revision

Image 24 is recomposed in an oblique three-quarter view with foreshortened knees/shoes in the foreground, torso suspended behind them, straight arms and horizontal parallel neutral-grip handles on an ordinary pullup rack. This replaces the earlier flat side view; the user explicitly permitted neutral grip to clarify the posture. No routine, load, series or session data changes. Built-in imagegen source and exact prompt/reference URLs are in `assets/tuck-front-lever-perspective/`. Real-photo references were inspected from Calisteniapp (basic tuck pose), Worked Out Fitness (suspension perspective) and Exercises.com.au (neutral-grip hardware). Reference photos remain in ignored local artifacts and are not distributed with the app. The existing image index keeps exercise zoom, Saturday cover and offline asset mapping intact.


## Avatar coin shop and headphone perspective

Equipment now uses coins rather than level locks. Each finalized workout awards `floor(sessionXP / 10)` coins including extra-set XP, separately from level XP. Rebalanced prices are about one third lower overall: basic pieces start at 3 coins and the crown is capped at 175 (about seven complete Bruno gym workouts at 23–27 coins). The blue cap is the cheapest paid Head item (3). Face prices strictly follow scar (15), earrings (20), eyepatch (35), monocle (50), star glasses (70), sunglasses (90), and Turn Down for What glasses (100). Existing purchases retain their original spending and ownership; changing catalog prices never charges them again. Starter tank tops, hairstyles, hair colors and skin tones remain free. Celebration light rewards still follow their existing levels.

The customizer is a full-outfit draft: every piece is previewable regardless of level or balance. Cancel/close discards the entire draft. **Comprar e usar** atomically purchases only unowned selected pieces and saves the look, after rechecking the latest wallet. Owned pieces are reusable without charge. Sandbox saving remains device-local and never spends coins. Other teammates remain read-only.

Per-profile `avatarWallets` store frozen workout-ID awards, purchases keyed by slot/item, and legacy outfit gifts. Migration credits eligible historical workouts once using the existing XP fresh-start dates and retains already legitimately equipped items. Editing/deleting a past workout cannot duplicate or reclaim awarded coins. Wallets and ownership are validated, persist offline and are included in local backups and profile-scoped cloud backups. Restoring one profile preserves the other wallets. New purchases render on teammate previews even at level one.

`headphones-perspective-v3.png` is an unchanged built-in imagegen edit on the registered 1254px transparent canvas. The near left earcup shows its outer shell with padding turned toward the ear; the far cup composites behind the scalp/hair and the headband composites in front. Crown, shirt and tie fitting remain unchanged. Exact prompt: `assets/avatar-layered-v1/headphones-perspective-v3-prompt.md`.

Validation: `src/avatarShop.test.ts` covers earnings, extra XP, atomic purchase/insufficient balance, free choices, reuse, immutable awards, migration and isolated cloud/local backups. `scripts/avatar-shop-smoke.cjs` exercises real workout finalization, cancelable outfit preview, checkout, owned-item reuse, persistence/offline and 320–1280px layouts against mocked APIs. Set `APP_URL`, `PLAYWRIGHT_MODULE` and `CHROME_PATH` as needed. `scripts/avatar-fitting-smoke.cjs` verifies current headgear depth across four haircuts and creates visual galleries. Earlier wardrobe scripts retain the superseded level-lock/autosave expectations and are historical references.


## Private whole-app sandbox on the authorized PC

The private browser/device marker used for avatar previews now also selects a full app sandbox before state loading or effects run. `gym-tracker-sandbox` is a separate IndexedDB database; all default state and synchronization writes target it. First use seeds it from a read-only native transaction on the existing `gym-tracker` database. The original database is never upgraded or migrated during this copy; an absent source is not created. Copies migrate only in memory. Existing private `#avatar-sandbox-local` activation reloads an already open real app before the boundary changes. This is scoped to that browser; ordinary phones/browsers keep their real mode and receive no sandbox toggle/banner.

Workouts, history edits, loads, coins, purchases, assessments and preferences can be exercised freely in the separate copy and survive reloads there. The header always identifies **Sandbox neste PC**. **Reiniciar testes** replaces only sandbox data with a fresh local real-data copy. Avatar's separate **Liberar equipamentos para teste** toggle still bypasses shop costs for preview, and turning it off enables normal simulated purchases without disabling the whole-app isolation. Sandbox exports are named `gym-tracker-sandbox-...json`.

No cloud backup component is mounted; team refresh and streak sync are disabled. A shared `cloudFetch` boundary also refuses all API requests in sandbox mode. `checkToday` supplies a local-only snapshot, allowing completion/chama UI tests without posting events. Daily seen markers and cached sync data use only the sandbox database. There is no export/promotion of sandbox events into real mode.

The existing completion popup displays the final earned XP and coins, workout statistics, records and level-up/weekly goal notices. It does not animate a numeric XP count-up. These awarded totals remain separate from the animated level-progress bar described below.

`src/appSandbox.test.ts` covers private mode selection, no real-DB creation/upgrade/write, guarded reset and fail-closed network access. `scripts/app-sandbox-smoke.cjs` completes a workout, buys equipment, reloads and resets in a disposable browser while asserting the real database's state and sync rows are byte-for-byte unchanged and no cloud request occurs. It also verifies ordinary devices remain in real mode and the banner works at 320–1280px.


## Workout result avatar and animated XP bar

The workout summary now shows the current profile's equipped avatar (including local sandbox preview) using the existing waist-up crop. The XP meter animates from the exact pre-workout XP to the final value. At a level boundary it visibly fills to 500, pauses, advances the level and fills the remaining XP. Unusually large multi-level rewards show a bounded sequence ending at the correct level; no reward data changes. A zero-XP result is static. Reduced-motion preferences show the final value immediately, including when changed while animating; closing the popup cancels its animation frame. Only the result meter disables the shared CSS width transition so its fill and numeric label stay aligned.

`WorkoutResult.xpBefore/xpAfter` snapshot totals at finalization; XP and coins are still awarded exactly once by the existing domain logic. `scripts/workout-result-smoke.cjs` checks current equipment/waist framing, same-level fill, intermediate 500/full state, rollover/remainder, reduced-motion exact-level completion, unchanged reward/history records and 320–1280px layout. It uses an isolated full-app sandbox and refuses all cloud calls. Visual artifacts are saved under ignored `artifacts/workout-result/`.


## Independent avatar sharing and weekly exercise comparison

The previous team view read appearance only from whole-profile backups. Production backups inspected during this fix had no avatar for Bruno or Nick, so a blocked/stale backup also blocked their shared look. The existing Sites service now has an additive `team_avatars` table and `/api/avatars` endpoint (published as version 3). It stores only person, equipped appearance, XP, edit timestamp and server timestamp. The existing backup/history/event tables and endpoints are untouched. Source/migration live in the separately managed `streak-cloud` checkout, built and published with the Sites workflow.

`useSharedAvatars` publishes a real, explicitly saved current-profile avatar independently of whole-backup readiness, retries after reconnect and every 15 seconds while visible, and caches receipts/teammates in the existing local sync store. Opening an updated phone also sends a previously saved legacy look if there is no newer direct edit. An implicit default is never published. `avatarChangedAt` timestamps new outfit saves; older legacy timestamp-0 or stale edits cannot overwrite a newer avatar on the server. Backups scope/restore edit timestamps per profile. Dedicated shared appearance takes precedence over backup appearance even if an old queued whole backup arrives later; a newer backup may still supply the latest XP. In-flight older reads cannot replace newer shared edits. The profile shows sharing/offline/error status and a retry action. All calls still pass through the full-PC-sandbox network guard; sandbox appearances remain local.

Below the existing planned-muscle cards, **O que saiu do papel** follows the selected third concept: a white list with muscle icons and **Grupo / Ficha / Feitos** columns, a blue **Esta semana** badge, green completed counts and gray zeroes. Counts now compare training volume: each three planned/performed sets equals one exercise-equivalent, including fractions. Finalized sessions from Sunday through now for the current profile contribute every set marked done, including partially completed exercises. Future/old-week records, duplicate session IDs and other profiles are excluded. Repeated sessions, optional workouts, temporary exercises and saved snapshot muscle classifications count as actually performed; the number can exceed the current plan. Weekly boundaries and history edits update the list without mutating training data.

Checks: `src/sharedAvatars.test.ts`, weekly-count cases in `src/trainingStats.test.ts`, local-only `scripts/shared-avatar-api-test.cjs`, and `scripts/team-weekly-smoke.cjs` with two isolated phones and mocked APIs. The browser check covers mutual updates despite blocked full backups, offline edits/retry, weekly counts/partial exclusion/profile boundaries/week rollover and 320–1280px layouts. No simulated avatar or history was sent to production.


### Weekly volume drill-down

The main planned-exercise cards retain their original appearance counts. In **O que saiu do papel**, both **Ficha** and **Feitos** use sets / 3 and show the exact number of sets underneath, so a four-set planned calf exercise contributes 1.33 equivalents. Selecting any row opens a group comparison with total planned/performed sets and every planned or performed exercise. Repeated occurrences of one canonical exercise are aggregated across days. Each row identifies not-yet-performed exercises, remaining sets, extra sets and exercises outside the current plan. Expand **Ver sessões** to see the actual date/workout and completed sets. Optional planned entries remain labeled optional; historical primary-muscle snapshots and temporary substitutions are respected. Extra volume in one exercise can balance the group total without hiding the other skipped exercises in the detail view. The calculation is read-only and does not change history or earned rewards.

`weeklyMuscleVolume` and its tests cover exact sets, fractions, skipped items, temporary extras, canonical row aliases and repeated sessions. The two-phone browser test also exercises the clickable series comparison, extra/missing labels and per-session details.
