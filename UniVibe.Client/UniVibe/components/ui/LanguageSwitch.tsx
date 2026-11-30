import React from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Colors, Fonts, Radii, Shadows } from "../../constants/theme";
import { changeAppLanguage, type AppLanguage } from "../../services/i18n";

interface LanguageSwitchProps {
  tone?: "light" | "dark";
  style?: StyleProp<ViewStyle>;
}

const LANGUAGES: readonly AppLanguage[] = ["tr", "en"];

export default function LanguageSwitch({
  tone = "light",
  style,
}: LanguageSwitchProps) {
  const { i18n, t } = useTranslation();
  const current: AppLanguage = (i18n.language || "tr")
    .toLowerCase()
    .startsWith("en")
    ? "en"
    : "tr";
  const dark = tone === "dark";

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t("UI_Language")}
      style={[
        styles.group,
        dark ? styles.groupDark : styles.groupLight,
        style,
      ]}
    >
      {LANGUAGES.map((language) => {
        const active = current === language;
        return (
          <Pressable
            key={language}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            onPress={() => void changeAppLanguage(language)}
            style={({ pressed }) => [
              styles.button,
              active && (dark ? styles.buttonActiveDark : styles.buttonActiveLight),
              pressed && !active && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.label,
                active
                  ? dark
                    ? styles.labelActiveDark
                    : styles.labelActiveLight
                  : dark
                    ? styles.labelInactiveDark
                    : styles.labelInactiveLight,
              ]}
            >
              {language.toUpperCase()}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: Radii.sm,
    padding: 2,
    borderWidth: 1,
  },
  groupLight: {
    backgroundColor: Colors.ink[100],
    borderColor: Colors.ink[200],
  },
  groupDark: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  button: {
    height: 28,
    minWidth: 34,
    paddingHorizontal: 8,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonActiveLight: {
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  buttonActiveDark: {
    backgroundColor: Colors.white,
  },
  pressed: {
    opacity: 0.75,
  },
  label: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  labelActiveLight: {
    color: Colors.brand[700],
  },
  labelActiveDark: {
    color: Colors.brand[800],
  },
  labelInactiveLight: {
    color: Colors.ink[700],
  },
  labelInactiveDark: {
    color: "rgba(255, 255, 255, 0.7)",
  },
});
