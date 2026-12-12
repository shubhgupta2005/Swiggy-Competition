// Mock restaurants used only when Swiggy MCP isn't connected.
// The app labels this "MOCK DATA" on screen. In the final video, use live mode.

export const MOCK_RESTAURANTS = [
  { id: "mock_1", name: "Rolls Mania", cuisines: ["Rolls", "Fast Food"], rating: 4.2, etaMin: 28, distanceKm: 1.8, open: true },
  { id: "mock_2", name: "Dum Biryani House", cuisines: ["Biryani", "Mughlai"], rating: 4.3, etaMin: 35, distanceKm: 2.6, open: true },
  { id: "mock_3", name: "Campus Pizza Co.", cuisines: ["Pizza", "Italian"], rating: 4.0, etaMin: 30, distanceKm: 2.1, open: true },
  { id: "mock_4", name: "Punjabi Tadka Dhaba", cuisines: ["North Indian", "Thali"], rating: 4.1, etaMin: 32, distanceKm: 1.5, open: true },
  { id: "mock_5", name: "Momo Junction", cuisines: ["Chinese", "Momos"], rating: 4.1, etaMin: 25, distanceKm: 1.2, open: true },
];

export const MOCK_MENUS = {
  mock_1: [
    { id: "m1_1", name: "Paneer Tikka Roll", price: 129, isVeg: true, isBestseller: true },
    { id: "m1_2", name: "Double Egg Chicken Roll", price: 149, isVeg: false, isBestseller: true },
    { id: "m1_3", name: "Aloo Tikki Roll", price: 89, isVeg: true },
    { id: "m1_4", name: "Paneer Roll + Coke Combo", price: 159, isVeg: true },
  ],
  mock_2: [
    { id: "m2_1", name: "Veg Dum Biryani (Half)", price: 149, isVeg: true },
    { id: "m2_2", name: "Chicken Dum Biryani (Half)", price: 179, isVeg: false, isBestseller: true },
    { id: "m2_3", name: "Paneer Biryani (Half)", price: 169, isVeg: true },
  ],
  mock_3: [
    { id: "m3_1", name: "Margherita Pizza (7\")", price: 119, isVeg: true },
    { id: "m3_2", name: "Farmhouse Pizza (7\")", price: 179, isVeg: true, isBestseller: true },
    { id: "m3_3", name: "Chicken Tikka Pizza (7\")", price: 199, isVeg: false },
  ],
  mock_4: [
    { id: "m4_1", name: "Rajma Chawal Bowl", price: 109, isVeg: true },
    { id: "m4_2", name: "Paneer Thali", price: 149, isVeg: true, isBestseller: true },
    { id: "m4_3", name: "Butter Chicken Thali", price: 189, isVeg: false },
  ],
  mock_5: [
    { id: "m5_1", name: "Veg Steamed Momos (6)", price: 99, isVeg: true, isBestseller: true },
    { id: "m5_2", name: "Chicken Fried Momos (6)", price: 129, isVeg: false },
    { id: "m5_3", name: "Veg Hakka Noodles", price: 119, isVeg: true },
  ],
};
