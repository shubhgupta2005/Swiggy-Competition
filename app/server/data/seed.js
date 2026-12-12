// Seed data for Mess Bunk Mode.
// Replace SAMPLE_MENU with your real mess menu (or upload a photo in the app),
// and replace DISH_AVERSION by importing your survey CSV in the dashboard.

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// A typical North-Indian hostel mess week (sample, not a real hostel).
export const SAMPLE_MENU = {
  source: "sample",
  hostel: "Hostel C",
  days: [
    { day: "Mon", meals: [
      { meal: "lunch", dishes: ["Rajma", "Jeera Rice", "Roti", "Salad"] },
      { meal: "dinner", dishes: ["Aloo Gobhi", "Dal Tadka", "Roti", "Rice"] },
    ] },
    { day: "Tue", meals: [
      { meal: "lunch", dishes: ["Kadhi Pakora", "Rice", "Roti", "Boondi Raita"] },
      { meal: "dinner", dishes: ["Mix Veg", "Moong Dal", "Roti", "Rice", "Kheer"] },
    ] },
    { day: "Wed", meals: [
      { meal: "lunch", dishes: ["Chole", "Bhature", "Rice", "Onion Salad"] },
      { meal: "dinner", dishes: ["Paneer Butter Masala", "Dal Makhani", "Naan", "Jeera Rice"] },
    ] },
    { day: "Thu", meals: [
      { meal: "lunch", dishes: ["Arhar Dal", "Rice", "Roti", "Bhindi"] },
      { meal: "dinner", dishes: ["Lauki Chana", "Masoor Dal", "Roti", "Rice"] },
    ] },
    { day: "Fri", meals: [
      { meal: "lunch", dishes: ["Rajma", "Rice", "Roti", "Curd"] },
      { meal: "dinner", dishes: ["Tinda", "Dal Fry", "Roti", "Rice"] },
    ] },
    { day: "Sat", meals: [
      { meal: "lunch", dishes: ["Veg Biryani", "Raita", "Papad"] },
      { meal: "dinner", dishes: ["Soya Chunks", "Dal", "Roti", "Rice"] },
    ] },
    { day: "Sun", meals: [
      { meal: "lunch", dishes: ["Chicken Curry", "Paneer Do Pyaza", "Rice", "Roti", "Gulab Jamun"] },
      { meal: "dinner", dishes: ["Khichdi", "Kadhi", "Papad", "Pickle"] },
    ] },
  ],
};

// How much a dish makes students skip: 0 = never skip, 1 = everyone skips.
// Seed values are a reasonable prior; the survey import (Q4 "dishes that make
// you skip" vs Q5 "dishes you never skip") overwrites them with real data.
export const DISH_AVERSION = {
  lauki: 0.92, "bottle gourd": 0.92, tinda: 0.88, tori: 0.85, turai: 0.85,
  "soya": 0.7, kaddu: 0.8, pumpkin: 0.8, khichdi: 0.72, karela: 0.95,
  "aloo gobhi": 0.45, "mix veg": 0.55, "kadhi": 0.6, "moong dal": 0.5,
  "masoor": 0.55, "arhar": 0.4, "dal fry": 0.4, "dal tadka": 0.35, dal: 0.45,
  bhindi: 0.35, rajma: 0.25, chole: 0.2, "aloo": 0.4, "chana": 0.5,
  paneer: 0.08, "dal makhani": 0.15, biryani: 0.1, chicken: 0.05, egg: 0.25,
  bhature: 0.1, naan: 0.15, "butter masala": 0.08,
  // staples, mostly neutral
  roti: 0.3, rice: 0.3, "jeera rice": 0.25, salad: 0.3, curd: 0.3, raita: 0.25,
  papad: 0.3, pickle: 0.3, kheer: 0.15, "gulab jamun": 0.1, halwa: 0.15,
};

// Dishes that make a meal "special" (big pull factor, lowers skip score).
export const SPECIAL_KEYWORDS = ["paneer", "chicken", "biryani", "egg", "butter masala", "mutton", "fish", "dal makhani"];

// Staples that don't decide whether someone skips.
export const STAPLE_KEYWORDS = ["roti", "rice", "chapati", "salad", "pickle", "papad", "curd", "raita", "naan", "puri", "paratha"];
