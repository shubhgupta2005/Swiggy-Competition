# Mess Bunk Mode: Plan to Win Swiggy Food for Thought 2.0

_Last updated: 10 Dec 2026 (aligned with the official brief)_

---

## 0. Do these today (blockers)

| # | Action | Why |
|---|---|---|
| 1 | **Confirm your team is registered.** The official site says registration closed **7 Dec 2026**. Check that you have the confirmation email. | If you aren't registered, nothing else matters. If you missed it, email swiggyforstudents@swiggy.in today (subject: "Food for Thought Challenge"). |
| 2 | **Each member must also register for Swiggy Student Rewards.** This is a separate step and it's required. | Eligibility rule. |
| 3 | **Deadline confirmed: 22 Dec 2026** (official brief). Round 1 results 31 Dec, national finale 15 Jan 2027. | Aim to submit by **20 Dec**, leaving 2 days of buffer. |
| 4 | **Ask the organisers how to get Swiggy MCP access for the competition** (sandbox? test account?). Email both swiggyforstudents@swiggy.in and builders@swiggy.in. | The public docs say `place_food_order` places **real orders**. We will never call it in the demo; see section 5. |
| 5 | **Send the survey today** (`research/survey-v2.md`). | You need responses by about 12 Dec to put real numbers in the slides. |

---

## 1. How we're judged, and what that means for us

From the official site:

| Part | Weight | Judged on |
|---|---|---|
| **Business case** (≤5 slides, PDF) | **70%** | "strength of the insight, quality of the proposed solution, business impact, feasibility and scalability" |
| **Prototype** (video walkthrough, preferably a web app) | **30%** | "how effectively the team brings the proposed solution to working experience, demonstrates the core user journey and leverages the available Swiggy MCP capabilities" |

**Mandatory:** at least one piece of campus-level primary research (survey, interviews, observation, experiment), plus "the key insight and how it shaped the solution."

**So the plan is:**
1. **The insight wins.** "The mess menu predicts when a hostel orders" is our edge. We must **prove** it with our own data. That's the single most valuable thing we can do.
2. **The business case must be numeric.** Delivery cost saved per order, extra orders, and a pilot cost, all with sources.
3. **The prototype must visibly use real Swiggy MCP calls** (search restaurants, menus, build a cart). Judges score MCP usage explicitly.
4. **Don't publish the prototype publicly.** Rule: "must not be published, showcased, or shared on any public platform… without prior approval from Swiggy." Use an **unlisted** video link.

Last year's winners came from IIM Lucknow (winner) and IIM Indore (runner-up), so expect business-school-quality slides. We beat them on **real data plus a working prototype**.

---

## 1b. The brief's four questions, and our answers

The official brief says every team must answer these. Each one needs a clear line in the slides.

| Brief asks | Our answer | Slide |
|---|---|---|
| **Why should Swiggy solve this?** | Only Swiggy has the restaurants, the riders and the order data to turn a predicted demand spike into batched trips. Campus demand is dense, repeat and predictable, which is ideal for Swiggy's batching. A canteen or the mess can't do this. | 1–2 |
| **How does it create value for students?** | Free or ₹10 delivery on bad-mess nights, curated deals under ₹150, one pickup at the gate, and anonymous feedback that can improve the mess itself. | 2–3 |
| **What's the measurable business impact?** | Delivery cost per order ~₹60 → ~₹18 on pool nights, rider supply planned a day ahead ("34 riders, not 181"), more orders per student, and restaurant prep and featuring revenue. | 4 |
| **How can it be piloted and scaled?** | 4-week pilot at our campus (4 hostels), with a pilot cost and success metrics (below). Then other residential campuses: the only per-campus input is a menu photo. | 5 |

**Brief themes we hit:** food ordering & delivery, delivery & fulfilment, student affordability, campus communities/group experiences, AI-led (menu reading + Skip Score). Optional extension worth one line on slide 5: on great-menu nights nobody orders, so Swiggy **Dineout** could push group dining offers for weekend "mess-off" nights.

### Pilot cost (slide 5): fill in with your numbers

| Item | Estimate | Note |
|---|---|---|
| Delivery subsidy until batching savings kick in | ~₹30 × pool orders in week 1–2 | Falls as pools fill (saving per order ~₹40 covers it) |
| Restaurant onboarding (3–5 partners) | Swiggy campus team time | Featured-combo listing |
| Gate drop point (shelf/table, signage) | ~₹5–10k one-time | Needs college permission |
| Campus ambassadors (2–4 students) | Stipend / Swiggy Student Rewards | Push the pool link in hostel groups |
| Tech | Built on existing Swiggy app + MCP | Skip Score is a light model |

**Success metrics:** pool fill rate (% of pools reaching 10), orders per rider trip, delivery cost per order, repeat use (% of students who join 2+ pools), forecast error (predicted vs actual orders), mess dish ratings collected.

## 2. The winning story (one sentence)

> **"Every hostel's mess menu is a demand forecast nobody reads. We read it, predict the bad-menu nights a day ahead, and turn 60 scattered hostel orders into 6–8 batched trips: cheaper for Swiggy, free delivery for students, and a heads-up for restaurants."**

The structure of the 5 slides:

| Slide | Title | Must contain |
|---|---|---|
| 1 | **Campus insight** | The "proof chart": Skip Score vs real skips/orders by night (survey + gate log). One quote from a student. Sample size. |
| 2 | **Solution: Mess Bunk Mode** | Five-step flow: Menu → Skip Score → Hostel Pool → Batched Gate Drop → Restaurant Forecast. Explain why **curating 3–5 restaurants** is what makes batching possible. |
| 3 | **User journey** | The student's evening (5:30 pm alert → 8:32 pm OTP pickup), plus one line each for restaurant, rider and mess committee. Prototype screenshots. |
| 4 | **Business impact** | Unit economics (section 4), extra orders, a "per campus per month" number, and a scale-up to India (section 4). |
| 5 | **Execution plan** | 4-week one-campus pilot, cost, dependencies (college gate permission, restaurant partners), risks and answers, success metrics. |

---

## 3. Primary research (the most important work)

All templates are in `research/`.

### 3a. Survey (`research/survey-v2.md`)
- Target **≥100 responses** across ≥3 hostels. Post it in hostel WhatsApp groups, ask hostel reps to forward it, and repost at 9 pm.
- **The key questions:** "Which dinners did you skip last week? (Mon–Sun)" and "Name up to 3 dishes that make you skip."
- These give us (1) **skip rate by night** and (2) **dish aversion scores**, which seed the Skip Score.

### 3b. Gate log (`research/gate-log-template.csv`)
- On **4–5 nights** (include at least 2 "bad-menu" nights and 2 "good-menu" nights), one person stands at the main gate from 7:00 to 10:30 pm.
- Tally delivery riders in 30-minute slots. Note the app (Swiggy, Zomato, other) and the restaurant name if the bag shows it.
- This gives us **real orders per night** to compare with the Skip Score, plus the **top restaurants** students order from.

### 3c. Mess menu
- Photograph this week's menu, plus past weeks if anyone has them. Many hostels pin the menu as a WhatsApp image.

### 3d. Five quick interviews (10 minutes each)
- 3 students, 1 mess committee member or warden, 1 delivery rider at the gate.
- Rider question: "How long do you wait at this gate? How many orders do you bring here in a night?" This gives us a strong quote for the delivery-partner pain point.

### 3e. The proof chart (slide 1)
For each night: **Skip Score (predicted)** vs **% who skipped (survey)** vs **riders at gate (log)**. If the correlation is strong, state it ("r = 0.8 across 7 nights"). If it's weak, say so honestly and fall back to "pool every dinner, push harder on bad nights." Being honest still scores well on feasibility.

The prototype's dashboard computes this chart automatically once you enter the data.

---

## 4. Business impact model (numbers with sources)

Use **conservative**, sourced inputs. Replace the campus numbers with your own data.

| Input | Value | Source |
|---|---|---|
| Delivery cost on a ~₹200 order | **₹60–65** | Redseer analyst quoted by Inc42 / Business Today |
| Platform earns on a ~₹200 order | ₹45–50 | same |
| Rider earnings per food order | ₹50–70 (₹100–120 at peak) | news report, Jan 2026 |
| Swiggy platform fee | ₹17.58/order (Mar 2026) | Business Today |
| Higher-education enrolment, India | **4.5 crore** students, 48k colleges | AISHE 2023-24 (released Jul 2026) |
| Students in one hostel | **← our campus** | warden / hostel office |
| Bad-menu nights per week | **← survey + menu** | our data |
| Orders per hostel on a bad night | **← gate log** | our data |

**Per-order saving logic (state it this way on slide 4):**
- Today: 60 orders → ~60 rider trips, each with a separate wait at the gate.
- Batched: a rider carries ~6–8 bags, and orders are concentrated on 3–5 curated restaurants → **~8–10 trips**.
- If the last-mile cost is ~₹60 per trip, batching 6 orders per trip cuts last-mile cost per order to **~₹15–20** (allowing a bigger payout per batched trip so riders earn **more per trip**).
- Saving per order ≈ **₹40**. That pays for free delivery (₹25–40) and still leaves margin.

**Campus → India:**
- One hostel × 2 bad nights/week × 60 orders × 4 weeks = **~480 pooled orders/month/hostel**.
- Scale with a stated assumption (e.g. "top 2,000 residential colleges × 5 hostels"), and always label it as an assumption.

The prototype's **Restaurant & Swiggy dashboard** recomputes these numbers live from editable inputs, so the slide and the demo always match.

**Answers to the hard questions:**
- *"Swiggy already batches orders."* Yes, at dispatch, on orders that already exist. We create batch-able demand **a day ahead** and concentrate it onto a few restaurants. That's why the batch rate is far higher.
- *"Will students pool with strangers?"* Only counts are shown, never names, and everyone pays separately. Survey Q11 gives the real %.
- *"Will the college allow it?"* The mess report makes the mess committee a partner: anonymous dish-level feedback it never had.
- *"Food gets cold with a fixed drop time?"* Restaurants are told the slot a day ahead, so they cook to the slot. The survey asks whether a fixed time works.
- *"What if the prediction is wrong?"* The pool runs whenever ≥10 people join, so a wrong forecast only costs a notification.

---

## 5. Prototype (30%) — `app/`

A web app (React + Node). Run it with `npm run dev` inside `app/` (see `app/README.md`).

| # | Screen | What's real |
|---|---|---|
| 1 | **Menu upload** | A real photo is read by an AI model into a structured weekly menu (falls back to a sample menu without an API key) |
| 2 | **Skip Score calendar** | Real scoring engine (dish aversion + context), heatmap, pool nights flagged |
| 3 | **Hostel pool** | **Live Swiggy MCP `search_restaurants`** near the hostel, filtered by budget and diet; live pool counter and countdown |
| 4 | **Cart** | **Live Swiggy MCP `get_restaurant_menu` + `update_food_cart`**, showing the real Swiggy pricing and delivery charge. Pool discount and checkout are **simulated**. **We never call `place_food_order`**, because it places a real order. |
| 5 | **Gate drop** | Pickup OTP, "your food is at Gate 2", batch status |
| 6 | **Dashboards** | Restaurant forecast for tomorrow, mess report (dish skip ranking), the proof chart, unit economics |

If MCP access isn't available, the app switches to **mock mode** (realistic sample restaurants) and labels it on screen, so the demo never breaks. For the final video we want **live mode**.

### Video (2:30–3:00 min, unlisted link)
1. **0:00–0:20:** Hook. Film the real mess menu board: "It's lauki-chana again. 60 people in this hostel are about to order separately."
2. **0:20–0:50:** Upload the menu photo → the week appears as a heatmap → Thursday is flagged.
3. **0:50–1:50:** The student's journey: pool notification → real Swiggy restaurants (point out "live from Swiggy MCP") → cart → pool unlocks free delivery → gate OTP.
4. **1:50–2:30:** Dashboards: restaurant forecast, mess report, proof chart from **our** campus data.
5. **2:30–2:50:** Economics in one line, then close.

---

## 6. Timeline (submit by 20 Dec; hard deadline 22 Dec)

| Date | Research & business | Prototype | Pitch |
|---|---|---|---|
| **9–10 Dec** | Survey out, menu photos | Full prototype built ✅ (7 screens, live Swiggy MCP) | — |
| **11–13 Dec** | Gate log (3–4 nights incl. 2 bad-menu nights), 5 interviews | Install Ollama, read the real menu photo; live cart test | Slide skeleton |
| **14 Dec** | **Close survey**, import CSV + gate log into the app | Check proof chart with real data | Draft slides 1–3 |
| **15–16 Dec** | Analyse: proof chart, economics, pilot cost | Polish | Draft slides 4–5 |
| **17–18 Dec** | — | Final demo run in live mode | **Record video**, finish PDF |
| **19 Dec** | Team review, fix weak spots | | Re-record if needed |
| **20 Dec** | | | **Submit** |
| 21–22 Dec | Buffer | | |

### Roles (team of 2–4)
- **Research lead:** survey, gate log, interviews, proof chart.
- **Builder:** prototype (with Claude), MCP access.
- **Pitch lead:** slides, numbers, video script, rehearsals.
- (4th member: helps with the gate log and records/edits the video.)

---

## 7. Definition of done (checklist before submitting)

- [ ] Slide 1 has a chart from **our own** data, with the sample size stated
- [ ] Every number on slide 4 has a source or says "assumption"
- [ ] Slide 5 has the pilot cost, the success metrics (pool fill rate, orders per trip, cost per order, % of students who use it twice), and risks
- [ ] The video shows at least two **live** Swiggy MCP calls, labelled on screen
- [ ] The video is ≤3 min, uses an unlisted link, and works in an incognito window
- [ ] The PDF is ≤5 slides
- [ ] Submitted at least one day before the deadline

---

## Sources

- Official competition site (rules, judging, dates): https://www.foodforthoughtchallenge.in/
- Internshala listing (conflicting dates): https://internshala.com/competitions/food-for-thought-2-0-swiggy/
- Swiggy MCP docs: https://mcp.swiggy.com/builders/docs/start/developer/ · tool reference: https://mcp.swiggy.com/builders/docs/reference/food/ · auth: https://mcp.swiggy.com/builders/docs/start/authenticate/ · rate limits: https://mcp.swiggy.com/builders/docs/operate/rate-limits/
- Delivery cost vs earning on a ₹200 order (Redseer): https://www.businesstoday.in/amp/magazine/deep-dive/story/why-food-delivery-companies-are-targeting-value-conscious-consumers-508731-2025-12-30
- Swiggy cost per order trend: https://www.swiggy.com/corporate/wp-content/uploads/2026/05/Q4-FY2026-Shareholder-letter.pdf
- Rider earnings per order: https://www.lokmattimes.com/technology/swiggy-zomato-hike-delivery-incentives-amid-nationwide-gig-workers-strike-call-1/amp
- Platform fee ₹17.58: https://www.businesstoday.in/technology/story/swiggy-hikes-platform-fee-to-rs-1758-per-order-follows-zomatos-recent-increase-522031-2026-03-24
- AISHE 2023-24 enrolment: https://news.careers360.com/aishe-2023-24-higher-education-enrolment-reaches-4-50-crore-female-enrolment-rises-42-percentage-since-2014-15/amp
- Academic support, "attitude towards mess food drives meal skipping" (Pune hostel study, Int. J. of Adolescence and Youth, 2025): https://doaj.org/article/5c921c1cab804fb1886eab9af9d24e1d
- Hostel food-quality complaints (Careers360): https://news.careers360.com/ladies-hostel-life-public-private-university-college-fees-mess-food-dirty-toilet-women-security-higher-ed-student-mental-health
