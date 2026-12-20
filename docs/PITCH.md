# Team Aura — Hackathon Pitch Deck & Demo Script

**Track:** PS-3 — *The Unproven Talent*  
**Event:** CodeBharat 2026 | **Team ID:** `CB26-020`

---

## Slide 1 — Title & Vision (20 sec)
- **Team Aura: AI-Powered Global Talent Intelligence Ecosystem**
- **One line:** One platform connecting **Students** (learn & prove), **Industries** (discover & hire blindly), and **Professionals** (mentor, refer, grow).
- Recognition comes from **verified ability** — never college name, marks, or connections.

## Slide 2 — The Problem (30 sec)
- Capable learners are filtered out by proxies: college tier, CGPA, resume polish.
- Recruiters cannot cheaply verify claimed skills, so they fall back on those same proxies.
- Rejections give learners zero useful feedback on which exact skills separate them from a job.

## Slide 3 — Our 5 Non-Negotiable Principles (30 sec)
1. **Evidence over claims:** Nothing earns points or trust without verified evidence.
2. **Explain everything:** Every level (0–4), status, rank, and match shows its exact "why".
3. **No automatic accusations:** Statuses are `Verified`, `Provisional`, `Needs live verification`, or `Invalid`. Fast/pasted items are down-weighted and listed — never called "cheating" or "fake".
4. **Protected attributes never score:** College, marks, name, gender, country, and language are never inputs to scoring, ranking, or matching.
5. **Honest scope:** Demo ranks are explicitly labelled *"within the seeded cohort"*, and EdDSA signatures prove a record is unchanged — not infallible.

## Slide 4 — How It Works: Three Ecosystems (45 sec)
- **Student:** Adaptive Rasch tests + 3-challenge sandbox + project AST checks + EdDSA signed credentials (with verify page & revocation) + explainable points + prerequisite-ordered roadmap.
- **Industry:** Create jobs (or pick a kit role) → Blind ranked candidate list → Evidence & "claimed but not demonstrated" detail → Interview invites → Structured feedback reason codes that update the student's roadmap.
- **Professional:** Browse blind verified students → Signed referrals pointing to credential IDs (**0 points, 0 level change**) → Mentoring sessions → Verified transition when selected.

## Slide 5 — Live Demo Script (90 sec)
1. **Landing & Login (`static/index.html`):** Highlight plain HTML/CSS/JS (zero CDNs, works at 360 px on slow networks) and alias-first accounts. Click **Try Industry Demo**.
2. **Create Job (I1):** In **Jobs & Create**, pick the kit role *"Junior Backend Engineer (Python & SQL)"* and publish.
3. **Blind Ranked Cohort (I2):** Show `aura-dev-104`, `aura-dev-219`, `aura-dev-408`, `aura-dev-312` ranked purely by `proven level × weight × confidence` — zero names, colleges, or marks shown. Point out the signed referral badge on `aura-dev-104`: *"0 points / 0 level change"*.
4. **Evidence Detail (I3):** Click **View Evidence & Why** on `aura-dev-312` to show the calm integrity note (`<3s` down-weighted), registry status (*"Needs live verification"*, never *"fake"*), and *"Claimed but not demonstrated"* skills.
5. **Invite & Feedback Loop (I4–I5):** Send an invite to `#1`, then record structured feedback (`SQL_BELOW_LEVEL`) on a candidate with a gap — show how it maps directly to the student's roadmap.

## Slide 6 — Fairness, Privacy & Security (30 sec)
- Probe pairs verify identical levels, points, and match scores across different protected attributes.
- Low-end phone ready: plain HTML/CSS/JS, zero external CDNs, usable at 360 px, under 100 KB/page.
- Fictional cohort data only; alias-first until consent.

## Slide 7 — Honest Roadmap (`SLIDE` items) (20 sec)
- Global multi-country rankings and competitions
- Official certificate-issuer partnerships
- Deeper repository analysis & Pyodide/no-network container sandboxing
- Full W3C Verifiable Credential conformance
