# Dhamma Vijaya product principles

Product context captured from the CTO and Product Owner review shared on 1 December 2026. Use the principles below to review feature proposals. Release priorities remain subject to user research, content clearance, and the confirmed birthday date.

## Mission and audience

Dhamma Vijaya (ဓမ္မဝိဇယ) is a free birthday commemorative Dhamma Dana that connects the original teachings of Panditarama Shwe Taung Gon Sayadaw U Pandita to daily Vipassana practice. The primary audience is Dhamma families abroad and people continuing their practice at home after a retreat. Validate their day-to-day needs through conversations and demo walkthroughs.

The product should make it easy to find a relevant teaching, put it into practice, and reflect privately. Keep the active practice screen quiet, readable, and usable offline.

## Feature decisions

- Offer the core tools without an account, ads, or subscriptions. Keep practice history and notes on the device and provide user-controlled backup and restore. Use opt-in feedback or analytics and exclude private notes from analytics.
- Aim for readable Burmese, accessible controls, and an English UI option. Use original design and assets. Sati, Insight Timer, Waking Up, and SuttaCentral are research references for interaction and content organization.
- Require a traceable source, clearance for the intended uses, and review before publication. A qualified teacher reviews practice instructions. Respect source rights and obtain authorization before implying affiliation.
- Keep practice tools useful offline and keyword/topic discovery usable without AI. Build AI search around approved passages and cite their source, page, or timestamp. Return an explicit no-evidence result when needed. Prohibit fabricated teachings, teacher impersonation, and automated assessment of insight stages.
- Keep activity summaries descriptive. Exclude leaderboards, XP, and badges that imply spiritual attainment.

## Delivery direction

| Horizon | Proposed priority |
|---|---|
| Birthday release | Reliable offline sitting and walking tools, private history and reflection, a small verified archive with keyword and topic search, and an introductory teacher-reviewed practice guide. Assess custom duration, pause/resume, separate start and end bells, and backup/restore against device evidence and the release date. |
| After source and search validation | Add source-grounded semantic retrieval when it improves results on Burmese and Pali queries. Gate generated explanations on evidence checks and teacher review. |
| Later | Expand structured guidance using Read → Listen → Practise → Reflect. Explore a teacher-reviewed Home Retreat as a signature feature and Dhamma family connection after validating the core experience. |

The React PWA and Cloudflare direction continues. The Android demo provides an additional test surface. The main outcome is whether people learn and practise within the week. Use timer reliability, search success, accessibility, reviewed content coverage, and operating cost as supporting checks.
