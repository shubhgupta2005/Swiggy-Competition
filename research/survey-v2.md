# Hostel Food Survey (2 minutes), v2

Copy this into Google Forms. **Bold** = required. Changes from v1 are marked ✱.

**Form title:** Hostel Food Survey (2 minutes)
**Description:** Quick anonymous survey for a college project on campus food habits. No names or phone numbers collected.

---

**1. Which hostel do you live in?** ✱ *Dropdown* (list every hostel name exactly, plus "Day scholar / not in hostel")

**2. How many mess dinners did you skip last week?** *Multiple choice:* 0 / 1–2 / 3–5 / 6 or more

**3. Which dinners did you skip last week? (tick all)** ✱ *Checkboxes:* Mon / Tue / Wed / Thu / Fri / Sat / Sun / None
> This is the question that proves the core claim. Keep it right after Q2.

**4. Name up to 3 mess dishes that make you skip the meal.** *Short answer*, **required**
> Seeds the Skip Score. Tell people "e.g. lauki, rajma, kadhi".

**5. Name up to 3 mess dishes you never skip.** ✱ *Short answer*
> Gives the "good" end of the scale.

**6. When you skip the mess, what do you usually do?** *Multiple choice:* Order on a delivery app / Campus canteen / Go out / Instant noodles or snacks / Don't eat / Other

**7. How many times did you order food delivery last month?** *Multiple choice:* 0 / 1–3 / 4–8 / More than 8

**8. What time do you usually order dinner?** ✱ *Multiple choice:* Before 8 pm / 8–9 pm / 9–10 pm / After 10 pm

**9. How much do you usually spend per delivery order (including fees)?** ✱ *Multiple choice:* Under ₹150 / ₹150–250 / ₹250–400 / Over ₹400

**10. Biggest annoyance when ordering to your hostel?** *Multiple choice:* Delivery fee / Walking to the gate / Late delivery / High prices or minimum order ✱ / Gate closing time or rules ✱ / Other

---

*Section text above Q11–13:*

> "Imagine an app that reads your mess menu and, on nights with a bad menu, opens a hostel group order. If 10+ people from your hostel order, delivery is free and everything arrives together at the gate at a fixed time. Each person orders and pays for their own food."

**11. Would you join a group order with hostel-mates you don't know, if delivery became free?** *Multiple choice:* Yes / Maybe / No
> Our main signal. Moved before the 1–5 scale so it's answered fresh.

**12. Would a fixed drop time (e.g. 8:30 pm) work for you?** ✱ *Multiple choice:* Yes / Depends on the night / No, I need flexibility

**13. How likely are you to use this?** *Linear scale 1–5*

**14. Anything else about mess food or ordering to campus?** ✱ *Paragraph, optional*
> Source of quotes for slide 1.

---

## Distribution checklist
- [ ] Post in every hostel WhatsApp group at about 9 pm (people are on their phones after dinner)
- [ ] Ask one rep per hostel to forward it and remind people the next day
- [ ] Target ≥100 responses and ≥25 per hostel
- [ ] Close it on **Fri 12 Dec, 11 pm**, export to CSV, and save as `research/survey-responses.csv`

## How the answers are used
| Question | Used for |
|---|---|
| Q3 | Skip rate by night → **proof chart** (slide 1) |
| Q4, Q5 | Dish aversion scores → **Skip Score** engine + **mess report** |
| Q7, Q8, Q9 | Order frequency, timing, basket → **business impact** (slide 4) and deal filtering |
| Q10 | Pain points → slide 1 |
| Q11, Q12, Q13 | Adoption → slide 4/5 (use **Q11 "Yes"** as the headline; Q13 is inflated by the description) |
| Q14 | Student quotes |
