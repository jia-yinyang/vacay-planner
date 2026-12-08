import {
  Bed,
  Utensils,
  MapPin,
  Mountain,
  Sparkles,
  Compass,
  Plane,
  Car,
  Waves,
  Building2,
  Tent,
} from "lucide-react";

export const TRIP_ACCENT_COLORS = [
  { hex: "#d97745", name: "Terracotta" },
  { hex: "#6ca67c", name: "Pine" },
  { hex: "#7aa2c4", name: "Slate Blue" },
  { hex: "#d4a259", name: "Ochre" },
  { hex: "#c47a8a", name: "Clay Rose" },
  { hex: "#8f9779", name: "Olive" },
  { hex: "#a39e93", name: "Stone" },
  { hex: "#b88a68", name: "Canyon" },
];

export const TRIP_ICONS = [
  { key: "Compass", icon: Compass, label: "Explore" },
  { key: "Mountain", icon: Mountain, label: "Outdoors" },
  { key: "Plane", icon: Plane, label: "Flight" },
  { key: "Car", icon: Car, label: "Road Trip" },
  { key: "Waves", icon: Waves, label: "Coast" },
  { key: "Building2", icon: Building2, label: "City" },
  { key: "Tent", icon: Tent, label: "Camp" },
  { key: "Utensils", icon: Utensils, label: "Dining" },
];

export const TRIP_TAG_PRESETS = [
  "Road Trip",
  "Outdoors",
  "City Break",
  "Family",
  "Work",
  "Solo",
];

export function getTripIcon(iconKey) {
  const found = TRIP_ICONS.find((item) => item.key === iconKey);
  return found ? found.icon : Compass;
}

export const CATEGORY_LIST = [
  { key: "Hotel", icon: Bed, label: "Stay" },
  { key: "Restaurant", icon: Utensils, label: "Dining" },
  { key: "POI", icon: MapPin, label: "Stop" },
  { key: "Trail", icon: Mountain, label: "Trail" },
  { key: "Misc", icon: Sparkles, label: "Note" },
];

export const CATEGORY_STYLES = {
  Hotel: {
    icon: Bed,
    label: "Stay",
    dot: "#7aa2c4",
    badge: "bg-[#7aa2c4]/10 text-[#9fc0dc] border-[#7aa2c4]/25",
    activePill: "bg-[#7aa2c4]/15 text-[#c1d9ec] border-[#7aa2c4]/45",
  },
  Restaurant: {
    icon: Utensils,
    label: "Dining",
    dot: "#d4a259",
    badge: "bg-[#d4a259]/10 text-[#e3bc82] border-[#d4a259]/25",
    activePill: "bg-[#d4a259]/15 text-[#efd2a5] border-[#d4a259]/45",
  },
  POI: {
    icon: MapPin,
    label: "Stop",
    dot: "#d97745",
    badge: "bg-[#d97745]/10 text-[#e8956a] border-[#d97745]/25",
    activePill: "bg-[#d97745]/15 text-[#f2b391] border-[#d97745]/45",
  },
  Trail: {
    icon: Mountain,
    label: "Trail",
    dot: "#6ca67c",
    badge: "bg-[#6ca67c]/10 text-[#8ec49d] border-[#6ca67c]/25",
    activePill: "bg-[#6ca67c]/15 text-[#b1dbbd] border-[#6ca67c]/45",
  },
  Misc: {
    icon: Sparkles,
    label: "Note",
    dot: "#9a958b",
    badge: "bg-[#9a958b]/10 text-[#c4bfb4] border-[#9a958b]/25",
    activePill: "bg-[#9a958b]/15 text-[#dedad0] border-[#9a958b]/45",
  },
};

export function getCategoryStyle(category) {
  return CATEGORY_STYLES[category] || CATEGORY_STYLES.POI;
}

export function getLinkLabel(url) {
  if (!url) return "Link";
  const lower = url.toLowerCase();
  if (lower.includes("alltrails.com")) return "AllTrails";
  if (
    lower.includes("google.com/maps") ||
    lower.includes("maps.google.com") ||
    lower.includes("maps.app.goo.gl") ||
    lower.includes("goo.gl/maps")
  ) {
    return "Maps";
  }
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return host.split(".")[0] || "Link";
  } catch {
    return "Link";
  }
}

export function sanitizeActivityTitle(raw) {
  if (!raw || typeof raw !== "string") return "";
  return raw
    .replace(/\s+https?:\/\/\S*/gi, "")
    .replace(/\s+https?:?$/gi, "")
    .replace(/\s+www\.\S*/gi, "")
    .replace(/\s*[-–|]\s*(Google Maps|AllTrails)\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatTimeDisplay(time24) {
  if (!time24) return "";
  const match = /^(\d{1,2}):(\d{2})$/.exec(time24.trim());
  if (!match) return time24;
  let hours = parseInt(match[1], 10);
  const minutes = match[2];
  const suffix = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${suffix}`;
}
