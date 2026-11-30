import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { Colors, Fonts } from "../../constants/theme";
import type { PasswordRule } from "../../utils/password";

interface PasswordRulesProps {
  password: string;
  rules: PasswordRule[];
}

export default function PasswordRules({ password, rules }: PasswordRulesProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.grid}>
      {rules.map((rule) => {
        const met = rule.test(password);
        return (
          <View key={rule.labelKey} style={styles.item}>
            <View
              style={[
                styles.dot,
                met ? styles.dotMet : styles.dotUnmet,
              ]}
            >
              {met ? (
                <Ionicons name="checkmark" size={10} color={Colors.emerald[700]} />
              ) : null}
            </View>
            <Text style={[styles.label, met ? styles.labelMet : styles.labelUnmet]}>
              {t(rule.labelKey)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minWidth: "45%",
    flexShrink: 1,
  },
  dot: {
    width: 15,
    height: 15,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  dotMet: {
    backgroundColor: Colors.emerald[100],
  },
  dotUnmet: {
    backgroundColor: Colors.ink[200],
  },
  label: {
    flexShrink: 1,
    fontFamily: Fonts.sans,
    fontSize: 12,
  },
  labelMet: {
    color: Colors.emerald[700],
  },
  labelUnmet: {
    color: Colors.ink[500],
  },
});
