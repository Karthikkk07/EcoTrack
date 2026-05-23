// Carbon emission constants (kg CO2)
export const FACTORS = {
  drivePerMile: 0.4,
  transitSavingPerMile: 0.35, // saved vs driving
  meatMeal: 2.5,
  plantSavingVsMeat: 2.0,
  streamingPerHour: 0.036,
  ecoModeSaving: 1.5,
};

export type Category = "transport" | "diet" | "digital" | "home";

export const CATEGORY_META: Record<Category, { label: string; color: string }> = {
  transport: { label: "Transport", color: "var(--sky)" },
  diet: { label: "Diet", color: "var(--amber)" },
  digital: { label: "Digital", color: "var(--violet)" },
  home: { label: "Home", color: "var(--eco)" },
};

export const QUESTS = [
  { id: "meatless", title: "Go Meatless Today", desc: "Skip all meat-based meals for the day.", points: 50, saved: 2.5, icon: "Salad" },
  { id: "detox", title: "Digital Detox", desc: "Stream under 1 hour of HD video today.", points: 30, saved: 0.5, icon: "Smartphone" },
  { id: "human", title: "Human Powered", desc: "Bike or walk instead of driving.", points: 100, saved: 4.0, icon: "Bike" },
] as const;
