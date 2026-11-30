import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Colors, Fonts, Radii } from "../../constants/theme";

interface EmailSentNoticeProps {
  title: string;
  text: string;
}

export default function EmailSentNotice({ title, text }: EmailSentNoticeProps) {
  return (
    <View style={styles.container} accessibilityRole="summary">
      <View style={styles.iconCircle}>
        <Ionicons name="mail-open-outline" size={22} color={Colors.emerald[700]} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.emerald[200],
    backgroundColor: Colors.emerald[50],
    padding: 20,
    alignItems: "center",
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.emerald[100],
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  title: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 15,
    fontWeight: "600",
    color: Colors.emerald[800],
    textAlign: "center",
  },
  text: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.emerald[800],
    textAlign: "center",
    marginTop: 6,
  },
});
