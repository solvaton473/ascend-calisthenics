# ASCEND v2.0.0-beta.9

Personal calisthenics and volleyball training dashboard. Open index.html in a browser. The site includes guided.js for 36 exercise demonstrations, timers and set logging; cloud.js and cloud-config.js provide optional Google OAuth and Appwrite synchronization. See APPWRITE-SETUP.md.

## Publish
In Settings → Pages, select Deploy from a branch, main, /(root), then Save. Expected URL: https://solvaton473.github.io/ascend-calisthenics/ after publication.

## Privacy
Training data is stored in localStorage on the current browser profile and origin, not in GitHub. It is not encrypted or synchronized. Use JSON backup and restore to migrate devices or origins. Do not commit personal backups. CSV session minutes repeat per exercise; group by session before totaling.

Progress at your own pace and account for volleyball workload. Advanced skills may take years.

## Guided training
Select Guided workout to run a full phase or a single exercise. Illustrations are simplified schematics, not real-time form analysis. Record actual reps/seconds and save the completed session to your journal.

## Motion Lab
Cel-shaded anime-inspired vector exercise demonstrations, adjustable pacing, 15-second breaks between different exercises, longer adjustable between-set rests, pause or extend recovery, and automatic next-set starts. Confirm actual repetitions and holds; the player does not detect physical movement. Short breaks are optional and can be extended for demanding movements.

## Camera rep counter (beta)
In a supported guided rep exercise, choose Enable camera and grant browser permission. MediaPipe Pose Landmarker downloads its pinned runtime and lite model from public CDNs, then processes video on device. No frames or landmarks are persisted or uploaded by ASCEND. The camera stops during breaks, when the workout closes, on sign-out and when the page is hidden. Enable it again per set. Side-view positioning, good lighting and full relevant joint visibility are required. Confirm or manually correct counts before saving. Supported: incline, standard and pike push-ups; bodyweight, assisted pistol, pistol and Bulgarian split squats; assisted/strict pull-ups, chin-ups, dips, inverted rows, glute bridges, hanging knee and leg raises. Other movements and timed holds use manual controls. The counter is experimental and does not assess form or injury risk. HTTPS and camera permission required. Real-device calibration and browser testing are still needed.

## v1.7.0 — Reliability and voice coaching
Optional local English speech synthesis announces paced repetitions, exercise changes and recovery countdowns. Voice availability depends on device/browser; no microphone or remote speech service is used. Hidden tabs pause workout/rest timers and stop the camera. Camera tracking requires higher landmark visibility. Cloud sync validates snapshots and offers local/cloud backup exports before an explicitly confirmed conflicting overwrite. This is not an atomic cross-device conflict-resolution system. Real browser, Google OAuth, cross-device synchronization, camera calibration and installed PWA tests remain outstanding.

## Evolution release
- v1.8 scope: rule-based assessment, daily readiness check-in, conservative adapted sessions, equipment filtering, adjustable rest, custom workouts. No generative AI or medical recommendations.
- v1.9 scope: seven ranks, derived XP capped per training day, six achievement badges, 28-day comparison and CSV. No standardized athletic performance index or avatar customization yet.
- v2.0 beta: specialized session templates and cached guest-mode workout shell after successful service-worker installation. Account access after offline reload is not supported; guest records are separate, and can be imported on a new cloud profile with confirmation. No native store builds, paid subscriptions or billing.
- v3.0 foundation: private coach workspace (aliases, session planning, attendance selections, JSON export). Not shared accounts, a multi-user team system, public community, challenges, or wearable integration.
All new profile data uses the existing private snapshot row. Do not enter sensitive third-party information. Real-device, OAuth, cloud conflict, offline install, and browser acceptance tests remain necessary.

## Account consistency update
Google sign-in uses a same-tab, one-time OAuth token callback with random state and expiry checking. Callback credentials are removed from the address bar before loading the SDK. A successful account session replaces the sign-in button with a SolvaHub-style circular avatar/name account chip, account dialog, email, profile, sync and logout controls. Appwrite Avatars provides the provider image where available; custom profile images and initials remain fallbacks. Login requires network access. Real Google consent and cross-device testing are still required.

## beta.3 — event and illustration integration
Featured Impeccable Fitness six-week personal tracker with self-selected date, six private reflections, optional guided suggestions and export. No purchase requirement or official enrollment. Optional progress photos stay outside this tracker. The six original high-resolution illustrations and supplied event flyer are loaded from assets/illustrations/{push-up,squat,pull-up,foundation,volleyball,recovery,impeccable}.webp. Missing assets are hidden; existing animations remain functional. Optional images cache only after a successful fetch. All seven WebP assets are committed to main. Existing OAuth and private account storage preserved.

## beta.4 — 3D avatar coach
Optional procedural three-dimensional mesh with depth-sorted, shaded canvas rendering, rotatable view, selectable skin tone/hair/kit, optional local uploaded profile-photo decal, and idle motion with reduced-motion support. This is not 3D reconstruction from a photo or a body scan. Opt-in reported height/weight scaling is available for adults with age recorded; age also informs conservative coaching. Minors and users without a recorded adult age retain neutral proportions. The model does not infer body fat or muscle, and visual size is not linked to XP or fitness success. Settings and profile use existing private progress storage; no new external service or photo analysis. The coach uses the current assessment, recovery, journal and XP rules, offers preset questions and optional local English speech. It is not a generative AI model. Real-device visual quality, performance, accessibility and authentication testing remain outstanding.

## beta.5 — profile and coach upgrades
Centered circular profile photo with silhouette fallback; click photo in My Profile or the account dialog to change/remove/restore Google photo. Removal persists across sessions. Metric and imperial profile input, dashboard, weight history and distance benchmark displays convert to canonical cm/kg for storage. Avatar shape continues using canonical values. Photo-fitted face preview is experimental, local landmark-based, not a complete photorealistic head. Online chat UI is integrated, but its private Appwrite function is disabled pending API key, allowlist, budget and live testing. No provider call made.

## beta.6 — realistic model preview and AI pilot build
Private GLB viewer under Avatar coach accepts bounded, self-contained glTF 2.0 models with embedded images and supported material extensions. External model resource references rejected. Renderer downloads on demand; model kept in memory and cleared on account change or page exit. Imported models are not reconstructed, reshaped or lip-synced automatically. Local front-face fitting remains separate. AI function build ready, disabled and not activated; API key, approved users, budget and live tests required.

## beta.7 — release hardening
Illustration images load even while their containers are hidden. The standard procedural avatar has a simple speech-driven mouth motion while local speech plays (not phoneme-accurate lip synchronization); reduced motion and disabled motion remain respected. Six-view local reference kit supports preparing images for an external full-head reconstruction; no reconstruction or upload occurs. Imported GLB models and photo-fitted surfaces remain separate. Online AI remains disabled, owner-only permissions and secret exist; manual console redeployment and authenticated provider testing remain required. Physical-device and GitHub Pages visual tests pending.

## beta.8 — one-frame full-body avatar fitting
Adult opt-in camera or local photo capture uses MediaPipe Pose Landmarker IMAGE mode. Requires one complete front-facing upright pose with visible head, hands and feet. Frames are processed locally; camera stops after capture and on cancellation, page hiding, navigation or account change. Only two bounded unitless rig factors are saved after explicit apply, with existing private progress sync. Existing height/weight and avatar preferences remain intact. The rig adjusts estimated arm length and leg/torso proportions. It is not an exact body measurement, medical assessment, body-composition estimator or photorealistic full-body reconstruction. Device camera and model inference require live testing.

## beta.9 — approved five-tab layout and live-scan-only coach
Primary tabs are Training, Coach, Home (center), Progress, Menu. Logo centered on desktop and mobile. Home uses real journal data and a compact daily summary; detailed existing routes remain accessible from training, progress and Menu. Coach creates the stylized 3D fit exclusively from live camera frames; no file picker, face decal, photo-reference kit, alternate GLB import or manual appearance controls are loaded. Previous unmarked fits need a new live scan; account profile images and workout illustrations remain unchanged. Live fit saves two bounded rig factors plus a live-source marker; camera frames never saved or uploaded. Local training and voice coaching retained. Online AI remains disabled; no paid API calls made. Physical camera, signed-in browser and GitHub Pages publication still require verification.

## beta.10 — approved profile redesign
Reference-inspired centered circular photo, labeled profile rows, individual edit dialogs, metric/imperial preference, and collapsible weight history. Existing profile schema and records retained. No phone number collected or copied from the reference. Approved for release; automated regression checks passed. Actual signed-in browser and mobile device tests remain outstanding.

## beta.11 — birth date, birthday greetings and measurement pickers
Optional date of birth replaces age editing. Age is derived from the local calendar, while older age-only records remain compatible; no inferred birth date. Birthday greeting appears on Home on the recorded month/day while the app is open; Feb 29 greetings appear in leap years only. Optional birthday greeting preference. No push or email notification delivery. Height uses cm or separate feet/inches selectors and weight uses kg/lb selection; canonical cm/kg remain unchanged when switching units. Existing exact measurement values are included in selectors. Date of birth uses existing private profile sync and is not included in the AI coach context. Approved for release; automated regression checks passed. Signed-in browser and physical-device tests remain outstanding.

## beta.11-art.1 preview — upgraded guided artwork
Six new WebP images (approximately 1.08 MiB total), replacing push-up, bodyweight squat, strict pull-up reference, Foundation Strength, Volleyball Performance, and Recovery & Mobility. Matching technique guides appear first with expandable animation and a full-size artwork link. Programme covers appear on the corresponding guided routine cards, recovery artwork is optional during rest. Other exercises retain their animated diagrams; no exercise is mislabeled with unrelated artwork. The six images are included in the offline installation cache. Existing workout logging, pacing, coaching and notification-disabled configuration retained. Preview branch only; actual browser and coach review pending.
