// Seed data for Mess Bunk Mode.
// Replace SAMPLE_MENU with your real mess menu (or upload a photo in the app),
// and replace DISH_AVERSION by importing your survey CSV in the dashboard.

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Real menu: VIT veg mess, Nov–Dec 2026 (transcribed from the photo on the mess notice board).
// The same week repeats every 7 days. Replace it with your own menu or upload a photo in the app.
export const SAMPLE_MENU = {
  source: "sample",
  hostel: "VIT Veg Mess",
  days: [
    { day: "Mon", meals: [
      { meal: "breakfast", dishes: ["Potato Onion Paratha", "Mix Veg Upma", "Coconut Chutney", "Curd", "BBJ"] },
      { meal: "lunch", dishes: ["Ajwain Chapati", "Dal Ajwain", "White Rice", "Mixed Veg Sambar", "Rasam", "Keerai Kothu", "Curd", "Onion Rings", "Veg Jalfrezi", "Watermelon"] },
      { meal: "snacks", dishes: ["Veg Cutlet", "Tea", "Coffee", "Milk"] },
      { meal: "dinner", dishes: ["Roti", "Dhal", "White Rice", "Soya Chunk Gravy", "Onion Uttappam", "Sambar", "Coconut Chutney", "Rasam", "Boondi Laddu"] },
    ] },
    { day: "Tue", meals: [
      { meal: "breakfast", dishes: ["Idly", "Andhra Bonda", "Semiya Kichdi", "Sambar", "Kara Chutney", "BBJ"] },
      { meal: "lunch", dishes: ["Phulka", "Dal Tadka", "Veg Jalfrezi", "White Rice", "Kalyana Sambar", "Rasam", "Potato Chips", "Bisibella Bath", "Watermelon", "Curd"] },
      { meal: "snacks", dishes: ["Veg Samosa", "Imli Sauce", "Tea", "Coffee", "Milk"] },
      { meal: "dinner", dishes: ["Chapathi", "Dhal", "White Rice", "Rasam", "Sambar", "Butter Milk", "Mix Veg Poriyal", "Thai Veg Fried Rice", "Veg Manchurian"] },
    ] },
    { day: "Wed", meals: [
      { meal: "breakfast", dishes: ["Thin Masala Dosa", "Poha", "Sambar", "Peanut Chutney", "BBJ"] },
      { meal: "lunch", dishes: ["Phulka", "Dal Punjabi", "White Rice", "Kalyana Sambar", "Rasam", "Lemon Juice", "Fryums", "Paneer Makhani", "Poriyal", "Banana"] },
      { meal: "snacks", dishes: ["Veg Sandwich", "Tea", "Coffee", "Milk"] },
      { meal: "dinner", dishes: ["Phulka", "Rajma Masala", "White Rice", "Vegetable Rava Kitchadi", "Rasam", "Coconut Chutney", "Aloo Capsicum Masala", "Milk Shake"] },
    ] },
    { day: "Thu", meals: [
      { meal: "breakfast", dishes: ["Paneer Paratha", "Curd", "Veg White Upma", "Tomato Chutney", "BBJ"] },
      { meal: "lunch", dishes: ["Phulka", "Green Gram Dal", "White Rice", "Tamarind Rice", "Sambar", "Rasam", "Curd", "Papad", "Beetroot Poriyal", "Veg Navratan Korma", "Muskmelon"] },
      { meal: "snacks", dishes: ["Dahi Vada", "Tea", "Coffee", "Milk"] },
      { meal: "dinner", dishes: ["Bhature", "Chole Masala", "White Rice", "Rasam", "Sambar", "Jeera Rice", "Cabbage Poriyal", "Lassi"] },
    ] },
    { day: "Fri", meals: [
      { meal: "breakfast", dishes: ["Podi Dosa", "Pav Bhaji", "Sambar", "Chutney", "BBJ"] },
      { meal: "lunch", dishes: ["Phulka", "Dal Rajasthani", "White Rice", "Lemon Rice", "Aravai Sambar", "Rasam", "Papad", "Kadai Paneer", "Urulai Varuval", "Lemon Juice", "Watermelon"] },
      { meal: "snacks", dishes: ["Sweet Corn Chat", "Tea", "Coffee", "Milk"] },
      { meal: "dinner", dishes: ["Phulka", "Idly", "Black Chana Masala", "White Rice", "Curd", "Rasam", "Sambar", "Peanut Chutney", "Snake Gourd Poriyal", "Gulab Jamun"] },
    ] },
    { day: "Sat", meals: [
      { meal: "breakfast", dishes: ["Aloo Onion Paratha", "Curd", "Pickle", "Semiya Upma", "Coconut Chutney", "Sambar", "BBJ"] },
      { meal: "lunch", dishes: ["Phulka", "Dal Tadka", "White Rice", "Curd Rice", "Rasam", "Aloo Jeera", "Papad", "Vathakuzhambu", "Keerai Kootu", "Butter Milk", "Banana"] },
      { meal: "snacks", dishes: ["Sambar Vada", "Chutney", "Tea", "Coffee", "Milk"] },
      { meal: "dinner", dishes: ["Pulka", "Dal Makhani", "Plain Dosa", "Chutney", "Sambar", "White Rice", "Rasam", "Aloo Bhindi Fry", "Loose Curd"] },
    ] },
    { day: "Sun", meals: [
      { meal: "breakfast", dishes: ["Pongal", "Vada", "Pav Bhaji", "Sambar", "Tomato Chutney", "BBJ"] },
      { meal: "lunch", dishes: ["Phulka", "White Rice", "Rasam", "Veg Biryani", "Paneer Butter Masala", "Aloo Gobi Fry", "Onion Raita", "Lemon Juice", "Banana"] },
      { meal: "snacks", dishes: ["Dahi Papdi Chat", "Channa Chat", "Tea", "Coffee", "Milk"] },
      { meal: "dinner", dishes: ["Phulka", "Dhal Thoor", "White Rice", "Rasam", "Sambar", "Butter Milk", "Veg Korma", "Ice Cream"] },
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
  // South Indian / VIT mess dishes (starting guesses until the survey replaces them)
  "soya chunk": 0.75, dhal: 0.45, "dhal thoor": 0.45, uttappam: 0.35, uttapam: 0.35, idly: 0.45, idli: 0.45,
  "plain dosa": 0.3, dosa: 0.25, poriyal: 0.5, "mix veg poriyal": 0.55, "cabbage poriyal": 0.65, "beetroot poriyal": 0.6,
  "snake gourd": 0.88, "black chana": 0.6, "chole masala": 0.2, "rajma masala": 0.25, "rava kitchadi": 0.65,
  kitchadi: 0.65, "aloo capsicum": 0.4, "aloo bhindi": 0.4, "veg korma": 0.5, korma: 0.5, kootu: 0.6,
  "fried rice": 0.12, manchurian: 0.12, "ice cream": 0.05, laddu: 0.15, "milk shake": 0.1, lassi: 0.15,
};

// Dishes that make a meal "special" (big pull factor, lowers skip score).
export const SPECIAL_KEYWORDS = ["paneer", "chicken", "biryani", "egg", "butter masala", "mutton", "fish", "dal makhani", "fried rice", "manchurian", "bhature", "ice cream"];

// Staples that don't decide whether someone skips.
export const STAPLE_KEYWORDS = ["roti", "rice", "chapati", "chapathi", "phulka", "pulka", "salad", "pickle", "papad", "curd", "raita", "naan", "puri", "paratha", "rasam", "sambar", "chutney", "buttermilk", "milk"];
