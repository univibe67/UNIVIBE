import { Ionicons } from "@expo/vector-icons";
import { getCategoryKey, type CategoryKey } from "./categoryLabel";

export interface CategoryVisual {
  iconName: keyof typeof Ionicons.glyphMap;
  from: string;
  to: string;
  glow: string;
}

const visuals: Record<CategoryKey, CategoryVisual> = {
  Category_ArtsCulture: {
    iconName: "color-palette-outline",
    from: "#ef3653",
    to: "#ff8a4c",
    glow: "#ffd166",
  },
  Category_Academic: {
    iconName: "book-outline",
    from: "#1559ac",
    to: "#3d8bff",
    glow: "#7dd3fc",
  },
  Category_MusicEntertainment: {
    iconName: "musical-notes-outline",
    from: "#5b4dff",
    to: "#b57bff",
    glow: "#ef3653",
  },
  Category_ClubsSocial: {
    iconName: "people-outline",
    from: "#f59e0b",
    to: "#ef3653",
    glow: "#fde68a",
  },
  Category_Sports: {
    iconName: "trophy-outline",
    from: "#059669",
    to: "#34d399",
    glow: "#d9f99d",
  },
  Category_Technology: {
    iconName: "hardware-chip-outline",
    from: "#1f62d6",
    to: "#06b6d4",
    glow: "#a5f3fc",
  },
};

const fallback: CategoryVisual = {
  iconName: "sparkles-outline",
  from: "#1559ac",
  to: "#6a5cff",
  glow: "#ef3653",
};

export function categoryVisual(categoryName?: string): CategoryVisual {
  const key = getCategoryKey(categoryName);
  return key ? visuals[key] : fallback;
}

export function categoryVisualByKey(key: CategoryKey | ""): CategoryVisual {
  return key ? visuals[key] : fallback;
}
