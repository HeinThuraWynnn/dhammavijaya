# Dhamma Vijaya · ဓမ္မဝိဇယ

A birthday commemorative Dhamma Dana for Dhamma families abroad and people practising Vipassana at home. The project aims to preserve and organize the teachings of Panditarama Shwe Taung Gon Sayadaw U Pandita, with practical guidance as the primary focus.

Proposed tagline · အဝေးရောက်နေသော်လည်း တရားနှင့် မဝေးစေရန်။

## AGD Phase 00

| Deliverable | Record |
|---|---|
| Source inventory | [Candidate sources](content/sources/INVENTORY.md) |
| Editorial workflow and rights | [Content governance](docs/CONTENT_GOVERNANCE.md) |
| Product requirements and Sati reference | [PRD](docs/PRD.md) |
| Technical decisions | [Architecture](docs/ARCHITECTURE.md) |
| Timer feasibility | [Evidence and device protocol](docs/TIMER_FEASIBILITY.md) |
| Birthday release | [Release plan and gates](docs/RELEASE_PLAN.md) |

Discovery baseline dated 1 December 2026. Scope and acceptance thresholds are proposals. The birthday date, intended launch timezone, reviewer, branding permissions, and real-device results remain open.

## Run the practice preview

```sh
npm ci
npm run dev
```

The first development slice includes a Burmese-first React interface, an English switch, sitting and walking countdowns, and local practice history. The bell is intended for foreground sessions. To verify the offline shell, run `npm run build` followed by `npm run preview`, open the preview once online, and then reload offline. Run `npm test` for the timer logic checks.
