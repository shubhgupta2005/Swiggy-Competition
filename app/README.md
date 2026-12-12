# Mess Bunk Mode: prototype

A working web app for the Food for Thought 2.0 video walkthrough.

## Run it

```bash
cd app
npm run setup     # first time only
npm run dev       # starts the server (5174) and the web app (5173)
```

Open **http://localhost:5173**.

To read menu photos with AI, the app uses **Ollama** (free, runs on this laptop, no API key):
install it from ollama.com (or `winget install Ollama.Ollama`), then run `ollama pull qwen2.5vl:3b` once (~3 GB).
The 3B model fits a 4 GB GPU; on a machine with 16 GB+ RAM you can set `OLLAMA_MODEL=qwen2.5vl:7b` in `server/.env` for better accuracy.
A photo takes about 20 s to 2 min to read. Without Ollama, everything else works and you can use the sample menu.
(Optional: `MENU_READER=claude` with `ANTHROPIC_API_KEY` uses Claude instead.)

Set your campus location in `server/.env` (`CAMPUS_LAT`, `CAMPUS_LNG`) so the Swiggy search returns restaurants near your hostel.

## Connect the real Swiggy MCP (live mode)

1. Click **Connect Swiggy** (top right).
2. Log in with your Swiggy phone number + OTP on Swiggy's page.
3. You're sent back to the app, and the badge turns green: **Swiggy MCP: LIVE**.

In live mode the app calls these Swiggy MCP Food tools:

| Screen | Tool | What it does |
|---|---|---|
| Everywhere | `get_addresses` | Picks your saved address tagged "college"/"hostel" (Swiggy's menu and cart tools need an address, not coordinates). Override with `SWIGGY_ADDRESS_ID` in `server/.env` |
| Hostel pool | `search_restaurants` | Real restaurants near your college for rolls, biryani, fried rice, thali, dosa… |
| Hostel pool | `get_restaurant_menu` | Real menu items and prices; the app keeps cart-ready dinners within budget and diet |
| Cart | `update_food_cart` | Builds a **real Swiggy cart** and shows Swiggy's own pricing and delivery fee |
| Cart | `fetch_food_coupons` | Real offers Swiggy has for that restaurant at your address |
| Demo controls | `flush_food_cart` | Empties your real Swiggy cart after a recording |

**Rate limits:** Swiggy limits how often one account can call its tools. The app keeps the last good live results on disk (`server/.swiggy-cache.json`, 1 hour) and serves them if Swiggy is busy, so the demo doesn't break. **Load the pool screen once a few minutes before you record.** If the startup connection is rate-limited, the app retries every 30 s on its own. Run only **one** copy of the server: two copies renewing the same login can make Swiggy cancel it.

**Safety:** the app never calls `place_food_order` or `confirm_order` (both are blocked in code), so no real order is ever placed. Payment, other pool members and the gate drop are simulated and labelled as such. Your Swiggy cart will hold the test item afterwards; clear it in the Swiggy app.

If the login fails (for example, Swiggy hasn't allow-listed localhost for this competition), the app stays in **mock mode** with sample restaurants and labels everything "Mock data". Email swiggyforstudents@swiggy.in / builders@swiggy.in for competition access.

## Swiggy data sweep (Dashboards › Swiggy data)

One button reads everything useful from Swiggy MCP around campus, with **read-only tools only**
(`search_restaurants`, `search_menu`, `get_restaurant_menu`, `fetch_food_coupons`), about 1 call per second:

- **Sweep our campus (~1 min):** 14 cuisine searches, 12 dish-price searches, full menus of the 8 best
  candidates, and their coupons. Uses your saved Swiggy address.
- **Compare all campuses (~3 min):** a lighter sweep of every campus in the list, by latitude/longitude.
  Edit the list in the same tab. These rows give real numbers for the "Room to scale" slide.

The result is saved in `server/swiggy-data/` (git-ignored). The Hostel pool reads its restaurants and
deals from this snapshot: it loads instantly, avoids Swiggy rate limits, and still shows real Swiggy
data if the login expires during recording. The cart still calls Swiggy live when connected.
**Run a fresh sweep just before recording.**

## Screens (= video order)

| # | Screen | What it shows | Shortcut URL |
|---|---|---|---|
| 1 | Menu | Menu photo → structured weekly menu (AI) | `/?screen=menu` |
| 2 | Skip Score | Heatmap, "why this score", forecast, exam-eve/rain toggles | `/?screen=score` |
| 3 | Hostel pool | Notification, live count, countdown, budget/diet deals from Swiggy | `/?screen=pool` |
| 4 | Cart | Real Swiggy cart pricing, ₹0 pool delivery, live coupons | via a deal |
| 5 | Gate drop | Batch status, pickup OTP, next-morning 👍/👎 that updates the dish's skip rating | via checkout |
| 6 | Rider | Batched trips, bag list (your bag highlighted, others masked), earnings per hour | `/?screen=rider` |
| 7 | Dashboards | Restaurant forecast + **prep tickets**, **Swiggy ops** (campus riders needed), mess report, **proof chart**, unit economics | `/?screen=dash` |

**Demo controls** (bottom of every page, collapsed): reset the pool and countdown before each take, clear ratings, and clear your real Swiggy cart.

The pool counter starts at 6 and climbs by one every 3 seconds, so "Free delivery unlocked" happens on camera about 12 seconds after you open the pool.

## Load your research data

Dashboards → **Proof: does it predict?**
- **Import survey CSV:** Google Forms → Responses → Download CSV (survey v2). The app finds the questions by their wording. Dish ratings from Q4/Q5 then feed the Skip Score (dishes named by 5+ people).
- **Import gate log CSV:** fill in `research/gate-log-template.csv`. The forecast is then calibrated on your real counts.

The proof chart shows only your real data. It never shows sample numbers.

## How the Skip Score works (`server/skipScore.js`)

```
score = 70 × aversion(worst main dish) + 20 × avg aversion(other dishes)
        − 15 if a special dish is on the menu (paneer, chicken, biryani…)
        + 8 weekend, + 6 exam eve, + 5 rain        (clamped 0–100)
pool opens at score ≥ 70
orders = hostel size × (base + (max − base) × (score/100)²)
```

Dish aversion starts from a seed list and is replaced by survey data. `base`/`max` are fitted to the gate log.
