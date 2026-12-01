# Product requirements

Dhamma Vijaya (ဓမ္မဝိဇယ) helps Dhamma families abroad and people practising Vipassana at home establish a routine and find practical, source-linked guidance from the tradition of Sayadaw U Pandita. The proposed experience is a free, responsive installable PWA with no ads, subscriptions or required account.

| Area | Proposed birthday scope | Acceptance |
|---|---|---|
| Today | Sitting and walking countdowns and a daily total | Start and end either session offline after first setup. Resume accurately after reload and save one history record per session. Daily totals use the session start’s local calendar date. |
| Journal | Private session history, optional notes, backup and restore | Create and edit entries offline. A versioned export round-trips session history and notes. A malformed import leaves existing records intact. Private data stays on device unless deliberately exported. |
| Path | One introductory sitting and walking path | Publish once each lesson has traceable citations, use clearance and teacher approval. Offline reading requires offline rights. |
| Dhamma | Small curated collection, source links and optional approved embeds | Every published record identifies its source. Play requires connectivity. Released entries are findable by exact title and tested Burmese and English queries. |
| Navigation and accessibility | Burmese-first interface with an English option, subject to review | Check both scripts, language labels, text scaling, keyboard and screen-reader flow, and visual completion feedback. |

Bookmarks, daily quotations, broader practice programs, self-service admin, community, native distribution and source-grounded search are later candidates. Product metrics are proposed as release checks through moderated walkthroughs and test devices. Spiritual scores, leaderboards and automated assessments of insight are outside scope.

## Sati reference audit

The supplied project URL could not be loaded during the desk review. The developer’s store listing describes a Today summary, posture-specific sessions, interval bells, history, private on-device storage, backups, and lock-screen ambient playback. This was a listing review with no hands-on device observations. [Developer-authored Sati listing](https://apps.apple.com/mm/app/sati-meditation-tracker/id6817559907?platform=ipad)

Adopt the low-friction session start, simple history and explicit backup affordance as interaction goals. Use original layouts and assets. Treat Sati’s iOS audio behavior as a separate platform capability. The proposed Dhamma Vijaya PWA has its own device acceptance tests.

## Splash screen and first-use onboarding

The three-second splash screen displays the emblem, Sayadaw U Pandita’s portrait, the bilingual app name, and the dedication. The preview displays it on each app load, with the contribution credit. Asset and credit approvals remain release gates.

Reserve a separate first-use onboarding flow for a later writing and design discussion. Its copy should introduce available features and give short, actionable instructions, such as how to start a practice session. Adding a home-screen widget is a candidate walkthrough once widget support and the steps for each supported platform are confirmed. Onboarding copy, screen order, and widget implementation remain open.


## Preview status as of 1 December 2026

The preview has Today, Merit, Dhamma and Journal tabs. The Merit tab records private activities and lotus milestones, with optional image export. Review its terminology and progression before launch in light of the product’s boundary against spiritual scoring. Dhamma contains a local PDF reader, book and talk catalogs, and a separate teaching search index. Journal currently shows practice history. Notes, backup and restore, and the introductory practice path remain open. See the [handoff](HANDOFF.md) for verification and release dependencies.

## Account and private records follow-up

The web and Expo implementations support optional Google and Facebook sign-in. Expo offers guest entry and keeps practice and Merit in separate guest and account-local SQLite records. Web practice history remains shared within the browser origin. The bundled Android WebView demo uses local practice without the web login panel. Define consent for importing guest records, provider linking, shared-browser account switching and cross-device sync before extending the account promise. See the [handoff by workstream](HANDOFF.md#handoff-by-workstream).
