---
authority_schema: tavernweave/creative-authority/v1
project_id: xenoblade-world
title: XenobladeWorld 异度之刃全系列大世界角色卡
status: automated-evidence
target_card_type: mvu_zod
target_host: SillyTavern (version unresolved; Tavern Helper required)
updated: 2026-12-08
next_gate: Import dist/XenobladeWorld-v0.14.0.png into real SillyTavern (reload once with F5) to verify the v0.14.0 Feixun-style Aether Link Phone Terminal (以太终端 button / /xbw-phone / floating ball), multi-bubble XML chat & rich media cards, inline mainline <xbw_msg>/<xbw_log> hydration + ghost reconciliation, dual theme, and authentic XB2 Core Crystal Resonance gacha + status-bar/story deployment, alongside prior v0.11.1/v0.12.0 gates.
---

# Creative authority

`XenobladeWorld` is authored and continuously iterated by its original creator (the driver), reconstructed into a maintainable source workspace from the author's earlier single-file `v0.60` baseline (`../XenobladeWorld-v0.60.png`, preserved locally outside the public Git tree).

## Goal and exclusions

- Goal: Maintain a clean, lossless, guardrail-protected source workspace (`xenoblade-world/`) from `XenobladeWorld-v0.60.png`, run all 7 works on Route A Chapter Sandbox Cards, isolate Class A cross-era characters via era-authentic entries with automatic Console mutual exclusion, govern Class B within-work evolving characters via parser-safe single-ID stage difference tables, and preserve old saves and the locked MVU status bar layout.
- Exclusions: Do not modify `../XenobladeWorld-v0.60.png`; do not convert `MVU` to multi-source; do not alter the MVU status bar layout (`01-status-ui.html` or Console status pane markup).

## Confirmed

- [DEC-001] This document is the project creative authority for iteratively refactoring and extending the author's own `XenobladeWorld` card from its `v0.60` baseline (continuous evolution, not a derivative reboot).
- [DEC-002] Preserve `../XenobladeWorld-v0.60.png` byte-for-byte untouched and maintain all editable source under `xenoblade-world/src/`.
- [DEC-003] Keep `src/scripts/00-MVU.js` single-source (`testingcf.jsdelivr.net/.../MagVarUpdate/artifact/bundle.js`); multi-source MVU loaders are forbidden due to known runtime bugs.
- [DEC-004] Treat the MVU status bar layout (`src/regex/01-status-ui.html` and status pane markup in `src/scripts/02-XBW_Console.js`) as final and locked.
- [DEC-005] Completed Direction C baseline (`0.6.0`): lossless disassembly/pack/validate/roundtrip tooling, version alignment, and fixing `01-XBW_Opening.js` `schema版本` downgrade from `1` to `2`.
- [DEC-006] Retain current worldbook static `enabled` flags as-is after verifying they are the exact output of `XBW_Console`'s `autoSwitchWorldbook()` on default `[InitVar]`.
- [DEC-008] Completed Option 2 Scheme 1 (`0.6.1`): leave `system_prompt` and `post_history_instructions` empty to avoid preset override conflicts; consolidate plot hosting and worldbook boundaries into `[mvu_plot]` (`id=3`); deduplicate `description` and `[mvu_update]` entries (`id=0`, `id=2`).
- [DEC-016] Adopted Route A (Chapter Sandbox Cards + flexible event/node stage text while keeping MVU variable field names and status bar layout unchanged) and completed XB2 flagship (`0.7.0` + `0.7.1`).
- [DEC-018] Completed full 7-work Route A rollout and 6-work character refinement (`0.8.0`); driver reported no issues after testing `v0.8.0`.
- [DEC-019] Completed Class A cross-era character splits & Console era-exclusivity rules (`0.8.1`): stripped FR merge from `XB2-CHAR-REX-001`, added 11 era-authentic character pairs (22 entries, IDs `1332..1353`), enforced 15-group `ERA_VARIANT_GROUPS` + `WORK_NATIVE_SHARED_CHARACTERS` + work-scoped `characterProfileFor` + portrait bindings + `PROTAGONIST_BY_WORK.fc` fix.
- [DEC-020] Completed Class B within-work single-ID stage difference tables (`0.8.2`): added concise, parser-safe Markdown stage tables to 18 multi-stage characters across all 7 works (36 Pro+Lite files, 0 new IDs so single-playthrough affection and relationship history stay continuous) and aligned `[mvu_plot]` (`0003`) & `[mvu_update]` (`0002`) for stage-bound portrayal and same-ID MVU transitions.
- [DEC-022] Completed `v0.8.3` bug fix for verbose `核心水晶` and infinite `外貌` proliferation: added explicit concise shape-and-position `- 核心水晶：` fields (`<= 28` chars across all 110 Pro profiles) to all 61 non-XB2 Pro profiles; fixed punctuation-mismatch duplication, core-to-appearance ping-pong, accessory mounting-frame mis-extraction (`XB2-CHAR-DOLMES-001`), and non-Alrest `affinityLinkable` scope in `02-XBW_Console.js`; added automatic old-save self-healing (`isLeakedCoreLoreSegment` cleanup + `shouldShrinkVerboseCore`). Driver verified fresh game works in SillyTavern.
- [DEC-023] Completed `v0.8.4` old-chat self-healing lifecycle fix in `02-XBW_Console.js`: sanitized polluted `核心特征`/`外貌` on the render path (`buildCharacterModels`) for frame-1 clean display, fixed `CHAT_CHANGED` skipped/raced hydration via `scheduleProfileRefresh([0, 350, 1200])`, added `needsCharacterProfileHealing`/`maybeScheduleProfileAutoHeal` fallback on `renderStatusBars`, cleared stale chat cache + re-rendered immediately after MVU commit, and pinned exact numeric `message_id` in `findMvuData()`.
- [DEC-024] Completed `v0.8.5` custom visuals feature per driver request (applies card-wide across all conversations; image-host URLs sync across devices; local uploads stored locally without third-party config): injected `自定义图` quick-action button and `.xbw-status-bg-stage` backdrop layer dynamically in `02-XBW_Console.js` while keeping `01-status-ui.html` and locked status pane markup untouched; persisted URL-only config across `extensionSettings`, Tavern Helper character variables (capability-probed), `chatMetadata`, and `localStorage` fallback without touching MVU `stat_data`; added offscreen canvas compression + `IndexedDB` local storage and `/xbw-visuals` command.
- [DEC-025] Completed `v0.8.6` Console UI fix & visual overhaul: fixed stale `#xbw-console-style` caching bug in `ensureStyles()` (now hot-updates whenever `CONSOLE_CSS` changes and runs on `openOverlay()`), isolated all modal inputs/selects/switches under `#xbw-console-overlay .xbw-console-modal` against SillyTavern global form leaks, unified all three Console modals (visuals/plot/worldbook) to the Status Bar's obsidian-violet + emerald palette, and redesigned `openVisualsConsole` with a character preview hero, 2-column avatar/portrait layout, pill toggle switches, and a live background scrim preview stage.
- [DEC-026] Completed `v0.8.7` status-bar polish & gender fix: adapted status-bar height to the standing portrait/background aspect ratio when `[data-ui-visible="false"]` (`syncStatusUiHiddenHeight`), added fullscreen zoomable multi-image lightbox (`openImageLightbox`) on avatar click and UI-hidden portrait/background click, fixed `性别：未记录` across all 110 characters via placeholder-aware `hasUsefulGenderValue()` fallback + MVU hydration, and added frame-1 embedded worldbook profile cache prewarm (`prewarmEmbeddedCharacterProfiles` + `mergeEntriesWithEmbeddedFallback`).
- [DEC-027] Completed `v0.8.8` native Tavern Helper script button migration: replaced manual `#send_form`/`#qr--bar` DOM button injection (`#xbw-console-entry-bar`, `[data-xbw-native-console]`) and its `MutationObserver` fallback with native Tavern Helper script button declarations (`button.enabled = true`, `剧情控制台` + `世界书控制` with `visible: true`) in `src/scripts/index.json` and `registerTavernHelperButtons()` (`appendInexistentScriptButtons` + `eventOn(getButtonEvent(label), ...)` + `eventOnButton` fallback) plus `removeLegacyManualConsoleButtons()` and `installConsoleUnloadCleanup()` in `02-XBW_Console.js` so buttons unmount cleanly on chat exit and interoperate with third-party Tavern Helper button-folding plugins. Driver verified native buttons fixed on `v0.8.8`.
- [DEC-028] Completed `v0.8.9` MVU native `重新处理变量` button enablement and cache-safe reprocess refresh: toggled MVU's existing built-in script button `{ name: "重新处理变量", visible: true }` in `src/scripts/index.json` (keeping locked single-source `00-MVU.js` byte-for-byte untouched and other 5 MVU buttons hidden) and added `{ replaceCache: true }` refresh handling to `renderStatusBars`/`refreshStatusBars`/`scheduleStatusRefresh` on `VARIABLE_UPDATE_ENDED`, `VARIABLE_INITIALIZED`, and `MESSAGE_UPDATED` in `02-XBW_Console.js` so manual edits and deletions immediately appear in the status bar without stale merged ghost keys. Driver verified `v0.8.9` works in SillyTavern.
- [DEC-029] Completed `v0.9.0` original-protagonist overhaul (resolving prior `[DEC-009]`): protected all female leads (`XB3-CHAR-MIO-001`, `XB1-CHAR-MELIA-001`, `TORNA-CHAR-LORA-001`, etc.) from ever being mis-hidden; enforced cross-work hiding of all 8 male protagonist IDs (including `FR-CHAR-SHULK-001`, `FR-CHAR-REX-001`, and `TORNA-CHAR-ADDAM-001`) in replace/absent modes; simplified `01-XBW_Opening.js` into a 4-mode selector with native `扮演原著主角` mode (15 male/female playable presets with one-click autofill and automatic same-identity NPC hiding across eras via `扮演原著主角ID`); removed all 1,818 machine placeholders (`主角位承担者`/`旧时代主角位承担者`/`原著主角位`) and redundant/conflicting `[原著主角边界]` boilerplates across 209 worldbook files, restoring canon natural names and consolidating worldline governance in `0003_mvu_plot世界书变量联动.md`.
- [DEC-030] Completed `v0.9.1` Opening Character Creator visual overhaul, flow reorder, and canon debut auto-fill in `01-XBW_Opening.js`: restyled the entire Opening UI to match the Status Bar and Console modals' obsidian-violet + emerald palette with isolated dark form controls, numbered step badges (`01`–`07`), and a live 3-chip header summary ribbon (`作品` / `世界线` / `起点`); moved `作品版本` ahead of `原著主角处理方式` in Section `01` with `02 · 开局章节与初始场景` directly below; added per-work canon debut `openingByWork` (`chapter`, `location`, `scene`) across all 15 playable protagonists (18 work combinations, e.g. XB2 Mythra -> Chapter 4 Garfont camp, Torna Mythra/Addam -> Chapter 3 Aletta training grounds, XB1 Melia -> Chapter 7 Makna Forest, FC Melia -> Chapter 1) with smart user-edit preservation and clean auto-reset when leaving `play_original` mode.
- [DEC-031] Completed `v0.9.2` canon protagonist starter kits (initial abilities, items/weapons, and canonical-ID relationships/affection) and round-trip parser fix in `01-XBW_Opening.js`: populated spoiler-safe `abilities` (36), `items` (36), and verified worldbook-ID `relationships` (56, all matching the 110 Pro entries with zero self-references; XB1 Ch 7 Melia intentionally 0 pre-met party entries) across all 15 playable protagonists x 18 work combinations; fixed Nia's Blade typo (`多尔梅斯` -> `多罗马克` / `XB2-CHAR-DROMARCH-001`); added `syncAutoDynamicList()` with `data-xbw-auto-preset` tracking so protagonist switches and mode exits replace/clean auto rows while preserving manual edits; updated `applyOpeningState()` with `extractRelationshipTarget()` for canonical stable-ID keys, `显示名`, `性别`, and self-mirroring exclusion; fixed legacy `buildOpeningText()`/`parseRelationship()`/`parseItem()`/`parseAbility()` parser bugs that previously dropped `关系`/`已知信息` and truncated semicolon-containing limits.
- [DEC-032] Completed `v0.9.3` mobile MVU status-bar topbar responsive polish purely via `CONSOLE_CSS` in `02-XBW_Console.js` (keeping locked `01-status-ui.html`, locked status pane markup, and desktop `> 720px` layout completely untouched): restructured expanded mobile (`max-width: 720px`, `:not([data-xbw-collapsed="true"])`, dual `.xbw-*`/`.custom-xbw-*` selectors) into 3 crisp bands — full-width location row, hairline-separated meta row (`minmax(0,1fr) auto` Grid with compact `tabular-nums` time pill on left and mode badge on right), and full-width single-row equal-width quick-actions bar (`自定义图` / `折叠` / `UI 隐藏界面`, cleanly splitting 50/50 when `toggle-ui` is hidden) — plus a `max-width: 360px` narrow-screen fallback and explicit collapsed-state single-row preservation.
- [DEC-033] Completed `v0.9.4` mobile UI-hidden cascade fix in `02-XBW_Console.js` (`CONSOLE_CSS`): fixed the equal-specificity `(0,3,0)` override where the `v0.9.3` mobile topbar `display:flex` rule overrode `[data-ui-visible="false"]>.xbw-status-topbar { display:none }` and overlapped character portraits in UI-hidden mode; hardened `[data-ui-visible="false"]` topbar/scroll/footer hiding to `display:none!important`, excluded `:not([data-ui-visible="false"])` on the mobile expanded topbar rule, normalized mobile quick-button `margin:0!important; align-self:stretch` for flush horizontal alignment, and added permanent validator/test guards.
- [DEC-034] Completed `v0.9.5` concise character subtitle & mobile first-screen inner-thought visibility in `02-XBW_Console.js` (per driver's chosen design, leaving desktop layout and all 4 locked red lines untouched): removed the 46–108-char worldbook `profile.identity` bio from `characterSubtitle` (it remains intact in `牵绊 -> 当前角色已知信息 -> 身份资料`), added `compactSubtitleTag()` and `buildConciseCharacterSubtitle()` so in-scene characters show concise `身份 · 阵营` without repeating the topbar's 6-level location while off-scene characters retain location tracking, and compacted the mobile (`max-width: 720px`) character header & single-line horizontal `.xbw-status-affection` bar with a 2-line subtitle clamp so `心里话` appears directly on the mobile first screen.
- [DEC-035] Updated the maintained card cover to the driver-supplied 700x1024 Nia artwork saved cleanly as `src/cover.png` (leaving `snapshot/avatar-shell.png` and `../XenobladeWorld-v0.60.png` immutable), updated `tools/build.mjs` to prefer `src/cover.png` with `snapshot/avatar-shell.png` fallback, and repacked `dist/XenobladeWorld-v0.9.5.png` with byte-identical `v0.9.5` JSON payload and dual `chara`+`ccv3` chunks.
- [DEC-036] Completed `v0.9.6` real-playtest fixes per driver feedback while keeping all 4 locked red lines and context/worldbook narrative intact: (1) fixed mobile holdings row wrapping (desktop `max-width:46%` + mobile `<=720px` single-column stack + `holdingRows()` non-object primitive fallback + `renderStatusList()` signature dirty-skip); (2) added mainline chapter-exit readiness detection (`剧情状态.章节可推进` + `章节推进依据` in `03-Zod.js`/`0004`, visible-story `chapter exit` analysis in `0000`/`0002`/`0003` explicitly forbidding auto-advancing `/世界/章节号`, plus status-bar story tab dot, advance banner CTA, deduplicated `toastr` toast, and Plot Console banner + clean reset on manual advance); (3) eliminated mobile UI render lag and post-lock storms (`01-XBW_Opening.js` post-lock early bail + observer disconnect; `02-XBW_Console.js` mobile `backdrop-filter:none!important` + `contain:layout style`, single-root `{ targetRoot }` clicks, `renderSig` + `cachedCharacterModels` dirty-skip, `IntersectionObserver` lazy rendering for historical bars, rAF coalescing, `#chat`-scoped debounced observer, 2.5s `readWorldbookCached` TTL cache, single batched `runPostUpdateHousekeeping`, and debounced `scheduleAutoSwitchWorldbook`). Driver reported no issues after testing `v0.9.6`.
- [DEC-037] Completed `v0.9.7` Trust (`信任度`) and Desire (`情欲度`) MVU system per driver-confirmed 4-part design while keeping all 4 locked red lines untouched: (1) added `信任度` (`0~100`, derived read-only `信任阶段` 6-tier) and `情欲度` (`0~100`, derived read-only `情欲阶段` 6-tier) to `03-Zod.js` and `02-XBW_Console.js` with 100% old-save default `0/0`, `__player__` field stripping, and a 1:1 synced 34-ID `DESIRE_LOCKED_CHARACTER_IDS` + dynamic profile/body lock forcing minors/Nopons/Titans/non-humanoids to `情欲度=0`, `情欲阶段='不适用'`, `即时状态.性爱进行中=false`; (2) updated `0000`/`0002`/`0003` with plot trust triggers (`40/60/80` + asymmetric betrayal drop), natural desire decay on leaving intimate scenes/afterglow/rest, and the three-dimensional consent gate (`好感度 ≥ 60` + `信任度 ≥ 50` + `情欲度 ≥ 60`, with `好感度 > 80` + `信任度 ≥ 60` proactive confession line); (3) added canon initial `trust` across all 56 starter-kit relationships (18 combos, desire `0`) plus Opening UI trust input & backward-compatible round-trip parser in `01-XBW_Opening.js`; (4) dynamically injected `.xbw-status-td-strip` below `.xbw-status-badges` in `02-XBW_Console.js` (hiding desire on locked characters and entire strip on player) and added 3D metrics to `牵绊 -> 已记录关系`.
- [DEC-038] Updated `v0.9.8` per driver's explicit playtest instruction to completely decouple Desire (`情欲度`) rise/fall and consent triggers from Affection (`好感度`) and Trust (`信任度`): removed all affection/trust prerequisites from `情欲度` across `0000`/`0002`/`0003`, explicitly allowed gentle physical/sensory contact (headpats, touching hair/cat ears/ears/neck/waist, holding hands, hugging, close whispers) on eligible adult NPCs to raise `情欲度` directly (`+4~+12`, sensitive spots/visible blush or tremble `+8~+15`, flirting/intimacy `+10~+20`) while retaining the 34-ID + dynamic minor/non-romantic safety lock; updated `0000` to recommend `"op": "add"` for `信任度`/`情欲度` and updated `normalizeCommittedMvuState` in `02-XBW_Console.js` to idempotently backfill missing `信任度`/`情欲度` keys on older saved NPC records.
- [DEC-039] Updated `v0.9.9` per driver's explicit direction ("第三类没必要，直接去掉就好，而且兽形也没必要卡那么死，留个状态栏开关，默认关闭就好"): completely removed Category 3 locks on 7 adult humanoid/deity characters (`XB1-CHAR-ALVIS-001`, `XB1-CHAR-ZANZA-001`, `XB1-CHAR-EGIL-001`, `XB3-CHAR-Z-001`, `FR-CHAR-ALPHA-001`, `XB2-CHAR-GALEA-001`, `XB2-CHAR-PADRAIG-001`) so they unlock by default like all other adults; split remaining locks 1:1 across `03-Zod.js` and `02-XBW_Console.js` into Tier 1 permanent minor hard locks (9 static IDs + dynamic minor regex + `__player__`, non-toggleable) and Tier 2 toggleable non-human/beast/Titan/Nopon/mechanical locks (18 static IDs + dynamic non-human regex) controlled by MVU boolean `/控制/兽形情欲启用` (default `false`, forbidden for model edits in `0000`/`0002`/`0003`); added an inline status-bar toggle button on Tier 2 non-human character cards and a mirrored global toggle button in `剧情控制台` while keeping all 4 locked red lines untouched.
- [DEC-040] Completed `v0.10.0` Hybrid EJS architecture upgrade, universal pending-event bus (`/剧情状态/待处理事件`), and Desire=100 forced climax loop per driver's explicit approval of `ST-Prompt-Template` as a required host plugin (Route A, compatible with both main-API MVU output and separate update-model workflows): kept all 606 content worldbook entries native & Console-managed; upgraded system entries `0000`/`0002`/`0003` to block-scoped read-only EJS with `$meta` filtering and missing-state defaults (trimming inactive worldline modes, non-Alrest Blade affinity rules, non-mainline chapter exits, and idle heavy intimacy details); added 2 zero-token-when-idle system EJS entries (`id=1354` `0005_mvu_plot动态状态监视器.md` for present-character Trust/Confession/Desire-tier scene & affection-contrast cues, and `id=1355` `0006_mvu_plot待处理事件导演.md` for high-priority forced climax & extensible future events, both recursion-disabled); added `DESIRE_STAGES` `100 = 高潮爆发` + `.is-desire-climax` status-bar highlight, `私密档案.总高潮次数`, and `reconcilePendingClimaxEvents` + `findPreviousFloorMvuStatData` in `02-XBW_Console.js` (auto-queueing eligible `情欲度 >= 100`, enforcing minor/beast locks, settling `remove` receipts on `VARIABLE_UPDATE_ENDED` with F5 idempotency and manual-cooldown fallback to `35` in-sex / `15` non-sex) while keeping all 4 locked red lines byte-identical.
- [DEC-041] Updated `v0.10.1` per driver's explicit rule change ("情欲值规则改为只增加不降低，性高潮后再回落到低位"): removed all non-climax natural Desire decay rules across `0000`/`0002`/`0003`, changed post-climax low-level reset targets to `10` (non-sex/ended) and `25` (still in active sex) across `0002`/`0006`/`02-XBW_Console.js`, and added a deterministic monotonic anti-decay guard in `reconcilePendingClimaxEvents` (on `VARIABLE_UPDATE_ENDED`, blocks non-climax Desire decreases on eligible characters by restoring previous-floor Desire while permitting queued climax receipts and same-turn `性爱日志` orgasm entries to reset cleanly to low level).
- [DEC-042] Fixed live playtest bug in `v0.10.2` where reaching Desire=100 left `/剧情状态/待处理事件` empty and omitted the climax director from the prompt inspector: upgraded `02-XBW_Console.js` to mutate `variables.stat_data` synchronously inside `VARIABLE_UPDATE_ENDED(variables, variablesBeforeUpdate)`, decoupled retryable `installMvuLifecycleListeners()` from `globalThis.tavern_events`, added `prevDesire >= 100 && currDesire <= 50` failsafe settlement, upgraded all 5 EJS system entries (`0000`/`0002`/`0003`/`0005`/`0006`) to multi-scope `_readStatData()` (`scope: 'message'` -> default -> `scope: 'local'`), upgraded `0006` to dual-source detection (`待处理事件` OR any eligible alive NPC with `情欲度 >= 100`) with hard `SYSTEM OVERRIDE` directives, and moved `0005`/`0006` to `depth: 0`, `role: 1` (User), `insertion_order: 998/999`.
- [DEC-043] Hotfixed `v0.10.3` Console bootstrap crash introduced in `v0.10.2` (mutual infinite recursion between `ensureMvuInstance()` and `installMvuLifecycleListeners()` threw `RangeError: Maximum call stack size exceeded` during `boot()`, leaving rerolled status bars blank and all floor status bars non-interactive): broke the cycle by passing `candidate` directly into `installMvuLifecycleListeners(mvu)` and moving `mvuLifecycleListenersBound` next to `mvuHostBridgeInstalled`, added a static anti-recursion guard in `tools/validate.mjs`, and added live extracted execution tests of `ensureMvuInstance()` + `installMvuLifecycleListeners()` + synchronous `VARIABLE_UPDATE_ENDED(wrapper, prevWrapper)` in `test-ejs-climax-loop.mjs`. Driver tested `v0.10.3` and confirmed the prior issue did not recur.
- [DEC-044] Completed `v0.11.0` universal per-character exclusive event engine and Batch 1 (Scope A + Option A Tiers) covering the 7 core XB2 heroines (`XB2-CHAR-PYRA-001`, `XB2-CHAR-MYTHRA-001`, `XB2-CHAR-NIA-001`, `XB2-CHAR-MORAG-001`, `XB2-CHAR-BRIGHID-001`, `XB2-CHAR-PANDORIA-001`, `XB2-CHAR-PNEUMA-001`) with 28 canon-accurate, zero-AI-cliche scenes: added one-time completion ledger `/剧情状态/已完成角色事件` across `03-Zod.js`, `0004`, `01-XBW_Opening.js`, `02-XBW_Console.js`, and `0002`; extended `reconcilePendingClimaxEvents` with `CHARACTER_EVENT_REGISTRY`, max-1-per-turn anti-collision queueing, absolute Climax-100 priority, and automatic completion recording upon `角色事件::*` receipt removal; added zero-token-when-idle system EJS director `id=1356` (`0007_mvu_plot角色专属事件导演.md`, `order=1000`, `depth=0`, `role=1`, recursion-disabled) for the 21 one-time `aff_60`/`aff_85`/`des_50` milestones with chapter-aware spoiler guards (Pyra C01–C03 no Mythra leak & C01–C06 no premature Elysium suicide dump; Nia C01–C06 strict Flesh Eater/red-core ban; Pandoria Zeke worldline continuity; Pneuma unified Pyra+Mythra presence-only); integrated the 7 bespoke repeatable `climax_100` performance profiles into `0006` (skipping `角色事件::*` to prevent duplication) and protected deferred `角色事件::*` receipts in `0002` during climax turns; added automated zero-cliche regex auditing and 28-scene live EJS render tests in `tools/validate.mjs` and `test-ejs-climax-loop.mjs` while keeping all 4 locked red lines byte-identical.
- [DEC-045] Fixed live playtest issue in `v0.11.1` where manually editing character values in Tavern Helper's Variable Manager did not inject events until after a natural AI reply wrote variables: (1) added synchronous `reconcileLiveHostStatDataInPlace()` in `02-XBW_Console.js` hooked to `GENERATION_AFTER_COMMANDS`, `GENERATION_STARTED`, `MESSAGE_SENT`, and `MESSAGE_UPDATED` with `settleReceipts: false` (queueing newly qualifying climax/milestone events and clearing manually-lowered stale events before prompt build without double-counting or blocking manual decreases); (2) upgraded `_readStatData()` across all 6 EJS templates (`0000`/`0002`/`0003`/`0005`/`0006`/`0007`) to read live `SillyTavern.getContext().chat` backward using exact `swipe_id` (skipping empty new swipes so swipe 0 never leaks) with `chatMetadata.variables.stat_data` and `noCache: true` multi-scope `getvar` fallbacks; (3) unified presence checks across `02-XBW_Console.js`, `0005`, `0006`, and `0007` (supporting string booleans and same-location opening companions while excluding sleeping/sealed/departed characters like C01 sleeping Mythra) plus XB2 heroine alias resolution in `0006`/`0007`.
- [DEC-046] Completed `v0.12.0` Batch 2 expansion covering ALL remaining 18 adult major heroines across the other 6 works (`XB1`: Fiora, Sharla, Melia [shared with FC]; `XB3`: Mio, Eunie, Sena, Queen Melia, Queen Nia; `XBX`: Elma, Irina; `Torna`: Lora, Haze, Torna Mythra, Torna Brighid; `FC`: Tyrea; `FR`: A, Glimmer, Na'el) with 72 new canon-accurate, zero-AI-cliche scenes (total across all 7 works: 25 adult heroines x 4 Option A tiers = 100 bespoke scenes: 75 one-time milestones in `0007` + 25 repeatable climax profiles in `0006`, retaining 0-byte idle output); explicitly excluded Tier-1 hard-locked minors (`XBX-CHAR-LIN-001`, `FC-CHAR-NENE-001`) and Tier-2 Nopon (`XB3-CHAR-MANANA-001`); embedded dynamic `_workId`/`_chapter` spoiler, era, and consent guards (Fiora C01–C03 human-only, Mio C01–C05 no M-swap leak, Eunie C01–C03 no Old Cana husk leak, XB3 fake-Queen boundary, Elma C01–C05/C01–C12 mimeosome & alien guards, Torna 500-year era locks forbidding Pyra/Morag/death spoilers, Na'el strict Alpha-possession non-consent guard); upgraded `_HEROINE_ALIASES` in `0006`/`0007` for work-aware era disambiguation (`光`/`邦蒂` in `torna` vs `xb2`, `梅里亚`/`尼娅` in `xb3` vs `xb1`/`fc`/`xb2`); expanded `tools/validate.mjs` and `test-ejs-climax-loop.mjs` to exhaustively render and verify all 100 bespoke scenes with 0 AI cliche hits while keeping all 4 locked red lines byte-identical.
- [DEC-047] Completed `v0.13.0` Aether Link Phone Terminal (`04-XBW_Phone.js`, native Tavern Helper button `以太终端`, `/xbw-phone` & `/xbw-gacha` slash commands) + authentic *Xenoblade Chronicles 2* Core Crystal Resonance Gacha & Cross-Work Origin Resonance system while keeping all 4 locked red lines byte-identical and scoring 0 high/medium/low findings on `audit-rolecard-security.mjs`: (1) built zero-`innerHTML` defensive DOM/SVG terminal UI (responsive desktop side-panel & mobile `100dvh` sheet, IME-safe local filtering) with 3-mode LLM invocation (`raw_main` via `TavernHelper.generateRaw`, `preset_main` via `TavernHelper.generate` + `getPresetNames()`, and `custom_api` with OpenAI-compatible fetch fallback and `localStorage`-only redacted API keys); (2) added zero-token-when-idle EJS sync entry `id=1357` (`0008_mvu_plot小手机与抽卡同步.md`, `order=1001`, `depth=0`, `role=1`, recursion-disabled) bridging phone chats/groups/forum clues and newly awakened gacha Blades into main story with automatic settlement on `MESSAGE_RECEIVED`, plus story-to-phone incoming contact messages and Alrest-gated Core Crystal holding sync in `0002`; (3) implemented Contacts & Add-Contact (MVU discovered one-click/batch import, searchable 110+ 7-work worldbook roster with pre-debut spoiler warning, custom NPCs), 3-tier avatars (per-contact URL -> shared Console custom visuals/portraits -> work-themed SVG emblems), 24 built-in Xenoblade SVG stickers + custom sticker manager with `[sticker:tag]` AI calling, multi-character group chats with live member management, and work-adaptive regional lore forums with lore-accurate background-gated character comment permissions (`canCharacterUseForum`); (4) implemented authentic XB2 Core Crystal Resonance (Common/Rare/Legendary crystals, 4 Idea Boosters with canon dual-element skew, 5-group save seed, 100-point pity guarantee, zero duplicate Rare Blades across 22 official-Chinese Rare Blades, Common Blade release-for-booster loop, 3-silhouette animation with reduced-motion skip, optional Cross-Work Origin Hero pool, and 1-click deploy to MVU Status Bar + story awakening + Phone friend); synced minor Rare Blades (`XB2-BLADE-ELECTRA-001`, `XB2-BLADE-URSULA-001`) into Tier-1 permanent locks (11 total) and `XB2-BLADE-BOREAS-001` into Tier-2 non-human locks (19 total) 1:1 across Console, Zod, `0005`, `0006`, and `0007`.

## Proposed

- None currently open beyond post-playtest polish.

## Open decisions

- [DEC-010] Old-save compatibility policy for future variable/worldbook edits (currently conservatively preserved 100% compatible).
- [DEC-011] Target SillyTavern and Tavern Helper exact versions for real-host testing.
- [DEC-012] Post-`v0.8.2` direction after live SillyTavern testing: whether to tackle Option 3 (`characterVisible`) or targeted playtest polish.

## Rejected

- [DEC-013] Adding multi-mirror CDN fallback to `src/scripts/00-MVU.js` (explicitly rejected by driver: causes runtime bugs).
- [DEC-014] Modifying or redesigning the MVU status bar layout (explicitly rejected by driver: current layout is final).
- [DEC-015] Retaining plot hosting rules inside `system_prompt` / `post_history_instructions` with `{{original}}` (Scheme 2 not chosen; driver selected Scheme 1).
- [DEC-017] Route B (preserving rigid 1:1 standalone event/node rails across all works) and Route C (rewriting MVU plot schema and breaking status bar layout) were not chosen; driver adopted Route A.
- [DEC-021] Splitting within-work single-playthrough evolving characters (Class B) into separate character IDs (rejected to preserve continuous MVU affection and relationship records within one playthrough).

## Material index

```twa-materials
{
  "schemaVersion": 1,
  "materials": [
    {
      "id": "MAT-ORIG-PNG",
      "kind": "historical_baseline",
      "path": "../XenobladeWorld-v0.60.png",
      "sha256": "06d5da866b0256757dc7c8e802681f1f2858dac48904440dade2614b13b9d52e",
      "bytes": 15759131,
      "status": "immutable-original"
    },
    {
      "id": "MAT-SNAPSHOT",
      "kind": "snapshot_evidence",
      "path": "snapshot/snapshot-manifest.json",
      "status": "read-only-evidence"
    },
    {
      "id": "MAT-SRC-TREE",
      "kind": "extracted_working_source",
      "path": "src/",
      "status": "maintained-source"
    },
    {
      "id": "MAT-DIST-081",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.8.1.png",
      "sha256": "04fb265444c8d0155cb5682d50993d77fec24f24bf58441e612f70634068b797",
      "bytes": 11600723,
      "status": "superseded-by-0.8.2"
    },
    {
      "id": "MAT-DIST-082",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.8.2.png",
      "sha256": "43601b8af299aafaf4e5f40488cdc152f1ef3977f5b1d61302eef6dff132c720",
      "bytes": 11697531,
      "status": "superseded-by-0.8.3"
    },
    {
      "id": "MAT-DIST-083",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.8.3.png",
      "sha256": "8b603c493848c5d44d25738c737478fd8e26f7798cbfebecf7f467f0eb68e8b1",
      "bytes": 11711003,
      "status": "superseded-by-0.8.4"
    },
    {
      "id": "MAT-DIST-084",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.8.4.png",
      "sha256": "ef5658519ce89825d663150552a074386f188597a2522475d0ff611d59955d3c",
      "bytes": 11721683,
      "status": "superseded-by-0.8.5"
    },
    {
      "id": "MAT-DIST-085",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.8.5.png",
      "sha256": "051321cb11c57baa864e359924627200d40d7ed893b9f1ebde21181f05454bf3",
      "bytes": 11935539,
      "status": "superseded-by-0.8.6"
    },
    {
      "id": "MAT-DIST-086",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.8.6.png",
      "sha256": "4ca8a0e29f60be6d4f697106baf3971d1a7e34e718096f8f3394086df86f087a",
      "bytes": 11987331,
      "status": "superseded-by-0.8.7"
    },
    {
      "id": "MAT-DIST-087",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.8.7.png",
      "sha256": "4dc8838435d9d8af8407718949cd4989b5188d1e3937eaca597405524ac2fdf6",
      "bytes": 12039075,
      "status": "superseded-by-0.8.8"
    },
    {
      "id": "MAT-DIST-088",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.8.8.png",
      "sha256": "24ce8b220217562e3cbec0946f36b7c1aa0d7c6298a182ad422f2549e12b7de7",
      "bytes": 12037947,
      "status": "superseded-by-0.8.9"
    },
    {
      "id": "MAT-DIST-089",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.8.9.png",
      "sha256": "7a744de790140df5ed1b0d838ce04f01b801d8a7ed086a0ad6dbf349f92176df",
      "bytes": 12039163,
      "status": "superseded-by-0.9.0"
    },
    {
      "id": "MAT-DIST-090",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.9.0.png",
      "sha256": "d9a82a39f48810c82758f8e39c28e6b7223058af59ac26a2958938cc67a068cd",
      "bytes": 11861531,
      "status": "superseded-by-0.9.1"
    },
    {
      "id": "MAT-DIST-091",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.9.1.png",
      "sha256": "ca8dbc7b20735ce39311f14a40147b49a460bff7a7e6d46ec06eadb704f4ae89",
      "bytes": 11914523,
      "status": "superseded-by-0.9.2"
    },
    {
      "id": "MAT-DIST-092",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.9.2.png",
      "sha256": "c671d0767c152a1b55a120a193d5c82f685666dc1cea38e7ae5387494e553b64",
      "bytes": 12005795,
      "status": "superseded-by-0.9.3"
    },
    {
      "id": "MAT-DIST-093",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.9.3.png",
      "sha256": "1a4b61614cce1f5acbed9062aba237aba7378063d7f7cb6c5e7f9cbe752829e4",
      "bytes": 12016643,
      "status": "superseded-by-0.9.4"
    },
    {
      "id": "MAT-DIST-094",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.9.4.png",
      "sha256": "a944171179fbc6da98138bf5f48a9bc00b2799be87a1efb3351542ef7fae56fb",
      "bytes": 12016995,
      "status": "superseded-by-0.9.5"
    },
    {
      "id": "MAT-DIST-095",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.9.5.png",
      "sha256": "1c8c62c333781433ed1b835e92ef666c3df22fd534919fd10970434c869e9986",
      "bytes": 12852021,
      "status": "superseded-by-0.9.6"
    },
    {
      "id": "MAT-DIST-096",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.9.6.png",
      "sha256": "5ef539d4f04ef9c950fc6d0090fc65fc69c2b47a69d8bc4bf436d878bba4e83f",
      "bytes": 12941189,
      "status": "superseded-by-0.9.7"
    },
    {
      "id": "MAT-DIST-097",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.9.7.png",
      "sha256": "8e8e8167510b3441af2f037a033087eb4342dffec420529870322fb51d0eeeac",
      "bytes": 13006405,
      "status": "superseded-by-0.9.8"
    },
    {
      "id": "MAT-DIST-098",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.9.8.png",
      "sha256": "5468d496d0c2d05b90c35b2625aedc9fc70b87394caef7eb96f4ccead5315369",
      "bytes": 13007773,
      "status": "superseded-by-0.9.9"
    },
    {
      "id": "MAT-DIST-099",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.9.9.png",
      "sha256": "5a3aaa1d16bc61b97c10eee45faf146a65d62938a6a89a463982169f4393707e",
      "bytes": 13029797,
      "status": "superseded-by-0.10.0"
    },
    {
      "id": "MAT-DIST-100",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.10.0.png",
      "sha256": "d37b52c6fed8549e9e52de7ca580b2cb36dd05c7501866e5d386e588aef945e7",
      "bytes": 13109085,
      "status": "superseded-by-0.10.1"
    },
    {
      "id": "MAT-DIST-101",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.10.1.png",
      "sha256": "9e57f8f2964495fd15901d2ea543c9058eace8238317c00fb6e80088ef71b0de",
      "bytes": 13117117,
      "status": "superseded-by-0.10.2"
    },
    {
      "id": "MAT-DIST-102",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.10.2.png",
      "sha256": "7734c6741f7b6490c1d4b5ecc6ce7a4f2fa06b28a7d62f7b01fdc8a9183480c9",
      "bytes": 13134021,
      "status": "superseded-by-0.10.3"
    },
    {
      "id": "MAT-DIST-103",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.10.3.png",
      "sha256": "5bc1848861a147d88f0618a0d6568c30b301fe1dcdef3c9703441ff9ff562790",
      "bytes": 13134173,
      "status": "superseded-by-0.11.0"
    },
    {
      "id": "MAT-DIST-104",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.11.0.png",
      "sha256": "cf25d2a0d49f019d10c80026dc5b0d6b686a9b5d0d31d59d0613ad413b154883",
      "bytes": 13252741,
      "status": "superseded-by-0.11.1"
    },
    {
      "id": "MAT-DIST-105",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.11.1.png",
      "sha256": "4dd0e8ac5943b6b3a22c7eda0f50afedb320843e076339fcc03e594d104a9a42",
      "bytes": 13291813,
      "status": "superseded-by-0.12.0"
    },
    {
      "id": "MAT-DIST-106",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.12.0.png",
      "sha256": "c317af78e41e1ba9bc4cb08b9f299bd56c6f95bbec4687c7c1f181c0703525c3",
      "bytes": 13488189,
      "status": "superseded-by-0.13.0"
    },
    {
      "id": "MAT-DIST-107",
      "kind": "test_export",
      "path": "dist/XenobladeWorld-v0.13.0.png",
      "sha256": "26d03fd79d647fbcdcc744e00c302dbc8fcdf98663605f11934be5970dd574aa",
      "bytes": 14052141,
      "status": "automated-evidence"
    }
  ]
}
```

## Entry and component map

```twa-entries
{
  "schemaVersion": 1,
  "entries": [
    {
      "id": "COMP-GREETING",
      "kind": "greeting_opening_shell",
      "path": "src/fields/first_mes.html",
      "owner": "XBW_Opening + regex",
      "status": "present"
    },
    {
      "id": "COMP-PLOT-RULES",
      "kind": "mvu_plot_worldbook_entry",
      "path": "src/worldbook/system/0003_mvu_plot世界书变量联动.md",
      "owner": "plot prompt (EJS dynamic worldline/work/mode pruning)",
      "status": "updated-v0.10.0"
    },
    {
      "id": "COMP-UPDATE-RULES",
      "kind": "mvu_update_worldbook_entries",
      "path": "src/worldbook/system/0000_mvu_update变量输出格式.md + 0002_mvu_update变量更新规则.md",
      "owner": "MVU update rules (EJS conditional trimming + dynamic pending-event receipts)",
      "status": "updated-v0.10.0"
    },
    {
      "id": "COMP-EJS-EVENT-BUS",
      "kind": "ejs_monitor_and_event_director",
      "path": "src/worldbook/system/0005_mvu_plot动态状态监视器.md + 0006_mvu_plot待处理事件导演.md + 0007_mvu_plot角色专属事件导演.md + 0008_mvu_plot小手机与抽卡同步.md",
      "ids": [1354, 1355, 1356, 1357],
      "owner": "ST-Prompt-Template read-only EJS + 02-XBW_Console.js + 04-XBW_Phone.js",
      "status": "updated-v0.13.0"
    },
    {
      "id": "COMP-ALL-WORKS-SANDBOX",
      "kind": "route_a_chapter_sandbox_cards",
      "path": "src/worldbook/{xb1,xb2,xb3,xbx,torna,fc,fr}/chapters/",
      "works": 7,
      "chapters": 67,
      "pooledEventAnchors": 374,
      "prunedStandaloneEntries": 743,
      "status": "migrated-v0.8.0"
    },
    {
      "id": "COMP-CLASS-A-ERA-SPLITS",
      "kind": "cross_era_character_pairs",
      "path": "src/worldbook/{fr,torna,xb3}/char-{pro,lite}/",
      "newPairs": 11,
      "newEntries": 22,
      "eraVariantGroupsEnforced": 15,
      "status": "added-v0.8.1"
    },
    {
      "id": "COMP-CLASS-B-STAGES",
      "kind": "single_id_stage_difference_tables",
      "path": "src/worldbook/{xb1,xb2,xb3,xbx,torna,fc,fr}/char-{pro,lite}/",
      "characters": 18,
      "filesUpdated": 36,
      "status": "added-v0.8.2"
    },
    {
      "id": "COMP-WORLDBOOK",
      "kind": "character_book",
      "path": "src/worldbook/book.meta.json",
      "binding": "XenobladeWorld",
      "entryCount": 615,
      "status": "present"
    },
    {
      "id": "COMP-REGEX-SUITE",
      "kind": "regex_scripts",
      "path": "src/regex/index.json",
      "count": 6,
      "lockedFiles": ["src/regex/01-status-ui.html"],
      "status": "present"
    },
    {
      "id": "COMP-HELPER-SCRIPTS",
      "kind": "tavern_helper_scripts",
      "path": "src/scripts/index.json",
      "count": 5,
      "lockedFiles": ["src/scripts/00-MVU.js"],
      "status": "updated-v0.13.0"
    }
  ]
}
```

## Runtime dependency ledger

- Embedded (`已随卡封装，无需另行安装`): 6 scoped regex scripts (`src/regex/*`), 5 Tavern Helper scripts (`00-MVU.js`, `01-XBW_Opening.js`, `02-XBW_Console.js`, `03-Zod.js`, `04-XBW_Phone.js`), and 615-entry bound worldbook (`XenobladeWorld`, 606 native content entries + 9 system entries including 7 EJS templates).
- Host-required (`需要在宿主中安装或启用`): SillyTavern host + Tavern Helper (JS-Slash-Runner) + `ST-Prompt-Template` (with worldbook EJS parsing enabled, confirmed accepted by driver in `[DEC-040]`); supports both main-API MVU output and separate update-model routing for `[mvu_update]` / `[mvu_plot]`.
- Remote runtime (`运行时从远程地址加载`): `00-MVU.js` loads single-source `https://testingcf.jsdelivr.net/gh/MagicalAstrogy/MagVarUpdate/artifact/bundle.js` (locked by driver); `03-Zod.js` loads `StageDog/tavern_resource@0.3.451/dist/util/mvu_zod.js` via 5 jsDelivr mirrors; `02-XBW_Console.js` optionally loads 10 character portrait sets (mapped to 13 era-scoped IDs) via `images.weserv.nl` + `static.wikia.nocookie.net`.
- Development-only (`仅开发环境需要`): Node.js >= 20 built-ins for `tools/*.mjs` (zero third-party packages).
- Library route receipts (snapshot `2026-08-18`): `sillytavern-card-components` (`ST-A0`, `ST-A2`, `ST-A6`), `tavern-card-builder` (`ST-A0`, `ST-A2`, `ST-A3`, `ST-A4`, `ST-A6`, `ST-B1`, `ST-C10`), `worldbook-design-and-writing` (`ST-A0`, `ST-A3`, `ST-A4`), `sillytavern-card-pipeline` (`ST-A0`, `ST-A2`, `ST-D1`, `ST-D4`).

## Acceptance ledger

```twa-acceptance
{
  "schemaVersion": 1,
  "items": [
    {
      "id": "ACC-BASELINE-ROUNDTRIP",
      "gate": "automated-evidence",
      "status": "passed",
      "evidence": "Baseline extract->build->reextract produced bit-for-bit identical SHA-256 06d5da866b0256757dc7c8e802681f1f2858dac48904440dade2614b13b9d52e with 0 JSON diffs."
    },
    {
      "id": "ACC-ALL-7-WORKS-ROUTE-A",
      "gate": "automated-evidence",
      "status": "passed",
      "evidence": "v0.8.0 passed 20/20 guardrail checks and 0-diff round-trip; driver reported no issues after testing v0.8.0."
    },
    {
      "id": "ACC-CLASS-A-ERA-SPLITS",
      "gate": "automated-evidence",
      "status": "passed",
      "evidence": "v0.8.1 passed 21/21 guardrail checks, 0-diff round-trip, 12-character affinityLinkable verification, and 15-group x 7-work (105 combinations) era-exclusivity verification."
    },
    {
      "id": "ACC-CLASS-B-STAGE-TABLES",
      "gate": "automated-evidence",
      "status": "passed",
      "evidence": "v0.8.2 passed 22/22 guardrail checks (18/18 Pro+Lite Class B stage tables, parser-safe placement verified, plot+update prompt rules aligned) and 0-diff lossless round-trip."
    },
    {
      "id": "ACC-CORE-CRYSTAL-AND-SELFHEAL",
      "gate": "automated-evidence",
      "status": "passed",
      "evidence": "v0.8.5 re-verified 110 Pro profiles (max core length 28 chars, 0 loops, 0 non-Alrest affinityLinkable false positives, 61/61 verbose saves shrunk, 4/4 proliferated saves healed and 10-tick idempotent, plus frame-1 render-path cleanup). Driver already verified fresh game works on v0.8.3."
    },
    {
      "id": "ACC-CUSTOM-VISUALS-SYNC",
      "gate": "automated-evidence",
      "status": "passed",
      "evidence": "v0.9.5 passed 26/26 guardrail checks (including all 4 locked red-line hashes, conciseSubtitleAndMobileHeader, UI-hidden !important guard, lightbox, adaptive hidden-UI height, gender fix, and mobileTopbarPolish), 0-diff lossless round-trip, and 5 extracted source simulations (including buildConciseCharacterSubtitle in-scene/off-scene/dedupe/truncation assertions, horizontal mobile affection bar CSS, UI-hidden topbar exclusion, 110/110 genders, cross-device URL sync, and 10-tick old-chat self-heal)."
    },
    {
      "id": "ACC-TH-NATIVE-BUTTONS",
      "gate": "automated-evidence",
      "status": "passed",
      "evidence": "v0.8.9 passed 25/25 guardrail checks (including ui.tavernHelperNativeButtons covering MVU 重新处理变量 visibility, XBW_Console native buttons, replaceCache refresh, and all 4 locked red-line hashes), 0-diff lossless round-trip, and 4 extracted Console-source simulations (native script button metadata, event binding & idempotency, unload cleanup, replaceCache deletion/fallback behavior, plus v0.8.7/visuals/self-heal regressions)."
    },
    {
      "id": "ACC-PROTAGONIST-OVERHAUL",
      "gate": "automated-evidence",
      "status": "passed",
      "evidence": "v0.9.2 passed 26/26 guardrail checks (including starter-kit auto-sync, extractRelationshipTarget, Dromarch typo fix, work-before-protagonist ordering, Opening theme/ribbon, 0 machine-placeholder leaks across 611 worldbook entries, and all 4 locked red-line hashes), 0-diff lossless round-trip, and 5 direct-source simulation suites (18 protagonist x work combos, 36 abilities, 36 items, 56 verified canonical-ID relationships against 110 Pro entries, full buildOpeningText->parseOpeningMessage->applyOpeningState round-trip, and syncAutoDynamicList manual-row preservation)."
    },
    {
      "id": "ACC-MOBILE-HOLDINGS-CHAPTER-PERF",
      "gate": "automated-evidence",
      "status": "passed",
      "evidence": "v0.9.6 passed 27/27 guardrail checks (including runtime.mobileHoldingsChapterExitAndPerf and all 4 locked red-line hashes), 0-diff lossless round-trip, and 5 extracted source simulation suites covering holdingRows structured+primitive fallback & mobile stacked CSS, isChapterReadyToAdvance mode/final-chapter boundaries & deduplicated manual-advance toast, renderStatusBars dirty-skip & cachedCharacterModels reuse, unload observer/rAF/timer cleanup, and Opening post-lock short-circuit guards."
    },
    {
      "id": "ACC-TRUST-DESIRE-SYSTEM",
      "gate": "automated-evidence",
      "status": "passed",
      "evidence": "v0.9.9 passed 28/28 guardrail checks (including 2-tier Desire lock split, Category-3 removal, /控制/兽形情欲启用 switch, decoupled Desire rules, and all 4 locked red-line hashes), 0-diff lossless round-trip, and 5 extracted source simulation suites verifying 9 hard minors + 18 toggleable non-human IDs synced 1:1 across Zod & Console, all 7 former Category-3 adult humanoids unlocked, OFF->ON->OFF toggle commit switching, permanent minor hard lock even when toggle ON, idempotent old-save backfill, 56/56 starter-kit initial trust values, and 11/11 mirrored dynamic UI CSS classes."
    },
    {
      "id": "ACC-EJS-CLIMAX-BUS",
      "gate": "automated-evidence",
      "status": "passed",
      "evidence": "v0.10.3 passed 29/29 guardrail checks (including static anti-recursion check on installMvuLifecycleListeners, synchronous VARIABLE_UPDATE_ENDED handler, multi-scope EJS getvar message/default/local fallback, dual-source 0006 failsafe for Desire>=100 even when 待处理事件 is {}, depth 0 / role 1 / order 998-999 placement, monotonicIncreaseOnlyDesire rules & guard, and all 4 locked red-line hashes), 0-diff lossless round-trip across 613 entries, and 6/6 direct-source simulation suites verifying live ensureMvuInstance() + installMvuLifecycleListeners() non-recursive idempotent binding, synchronous in-place wrapper climax queueing, empty-pending + message-scope-only failsafe climax injection, full-to-low failsafe settlement, non-climax drop interception, F5 reload idempotency, and strict minor/beast lock enforcement. Driver verified v0.10.3 without recurrence of the prior issue."
    },
    {
      "id": "ACC-ALL-7-WORKS-EXCLUSIVE-EVENTS",
      "gate": "automated-evidence",
      "status": "passed",
      "evidence": "v0.12.0 passed 30/30 guardrail checks (including ejs.all7WorksExclusiveHeroineEvents verifying entry 1356 config, liveHostReaderAndNoCacheAcrossAll6Ejs, preGenManualEditReconcileWired, /剧情状态/已完成角色事件 wiring, all 25 adult heroines across all 7 works in Registry/0006/0007, Tier-1 minor exclusion for Rex/Lin/Nene, automated zero-AI-cliche regex scan across all 100 scenes in 0006+0007, zero-token idle output, all 6 newly added works spoiler/era/consent guards and work-aware era alias disambiguation, plus all 4 locked red-line hashes), 0-diff lossless round-trip across 614 entries, and 6/6 direct-source simulation suites verifying renderedBespokeCount=100, era alias disambiguation, minor exclusion, manual Variable Manager live sync bypassing stale getvar cache, swipe-safe previous-floor fallback, manual-decrease unqueueing, and deferred receipt protection in 0002."
    },
    {
      "id": "ACC-AETHER-PHONE-AND-GACHA",
      "gate": "automated-evidence",
      "status": "passed",
      "evidence": "v0.13.0 passed 32/32 guardrail checks (including runtime.aetherPhoneAndCoreCrystalGacha verifying 04-XBW_Phone.js ESM syntax, native 以太终端 button, zero innerHTML/eval/new Function, 22 authentic XB2 Rare Blades + 24 Xenoblade SVG stickers, 1:1 minor/non-human lock sync across Console/Zod/0005/0006/0007, 0008 EJS id=1357 zero-token idle & active sync rendering, and all 4 locked red-line hashes), 0-diff lossless round-trip across 615 entries, 0 high/medium/low findings on audit-rolecard-security.mjs for both 04-XBW_Phone.js and 0008, and 7/7 direct-source simulation suites (test-phone-and-gacha.mjs verified 22 unique Rare Blades with 0 duplicates under 100-point pity, Common Blade release refund, canonical 显示名+数量或完整程度 MVU inventory sync, C 级（50） MVU status-bar deploy, live private chat/group chat/forum/preset LLM execution, blocked-villain forum comment stripping, API key redaction/isolation, and 0008 auto-settlement)."
    },
    {
      "id": "ACC-REAL-ST-SMOKE",
      "gate": "real-host-evidence",
      "status": "pending",
      "evidence": "Driver verified v0.8.3, v0.8.8, v0.8.9, v0.9.6, and v0.10.3; pending live SillyTavern verification of v0.13.0 (Aether Link Phone Terminal UI/API/preset/contacts/stickers/groups/forum/story sync, Core Crystal Resonance gacha + status-bar/story awakening, plus v0.11.1 manual Variable Manager live sync and v0.12.0 all-7-works 100 exclusive heroine scenes)."
    },
    {
      "id": "ACC-DRIVER-ACCEPT",
      "gate": "driver-accepted",
      "status": "pending",
      "evidence": "Driver acceptance required after real SillyTavern verification of v0.13.0."
    }
  ]
}
```

## Next gate

Import `dist/XenobladeWorld-v0.13.0.png` into SillyTavern (reload once with F5) to test the new `以太终端` Phone & Core Crystal Gacha system end-to-end (API/preset connection, contacts/avatars/stickers, group chats, regional lore forum with character comments, Core Crystal Resonance + status-bar/story integration, and bidirectional story sync), along with manual Variable Manager live edits and 7-work exclusive heroine scenes.
