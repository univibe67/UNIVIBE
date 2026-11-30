import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { Colors, Fonts, Radii, Shadows } from "../../constants/theme";
import { CATEGORY_KEYS, type CategoryKey } from "../../utils/categoryLabel";
import { categoryVisualByKey } from "../../utils/categoryVisual";

interface CategoryChipsProps {
  value: CategoryKey | "";
  onChange: (value: CategoryKey | "") => void;
}

export default function CategoryChips({ value, onChange }: CategoryChipsProps) {
  const { t } = useTranslation();

  const options: { key: CategoryKey | ""; label: string }[] = [
    { key: "", label: t("Admin_All") },
    ...CATEGORY_KEYS.map((key) => ({ key, label: t(key) })),
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {options.map(({ key, label }) => {
        const active = value === key;
        const { iconName, from } = categoryVisualByKey(key);

        return (
          <Pressable
            key={key || "all"}
            onPress={() => onChange(key)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [
              styles.chip,
              active ? styles.chipActive : styles.chipInactive,
              pressed && !active && styles.chipPressed,
            ]}
          >
            <Ionicons
              name={key ? iconName : "grid-outline"}
              size={15}
              color={active ? Colors.white : key ? from : Colors.ink[600]}
            />
            <Text style={[styles.label, active && styles.labelActive]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: Radii.full,
  },
  chipActive: {
    backgroundColor: Colors.brand[600],
    ...Shadows.glow,
  },
  chipInactive: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    ...Shadows.card,
  },
  chipPressed: {
    borderColor: Colors.brand[300],
  },
  label: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.ink[700],
  },
  labelActive: {
    color: Colors.white,
  },
});
