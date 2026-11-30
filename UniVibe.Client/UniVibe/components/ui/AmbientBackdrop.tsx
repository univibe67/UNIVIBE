import React from "react";
import { StyleSheet, View } from "react-native";

export default function AmbientBackdrop() {
  return (
    <View style={[styles.container, { pointerEvents: "none" }]}>
      <View style={styles.icyBlueGlow} />
      <View style={styles.icySkyGlow} />
      <View style={styles.pinkPeachGlow} />
      <View style={styles.roseGlow} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 440,
    overflow: "hidden",
  },
  icyBlueGlow: {
    position: "absolute",
    top: -110,
    left: -90,
    width: 360,
    height: 320,
    borderRadius: 180,
    backgroundColor: "#EFF6FF",
    opacity: 0.95,
  },
  icySkyGlow: {
    position: "absolute",
    top: -70,
    left: -30,
    width: 240,
    height: 220,
    borderRadius: 120,
    backgroundColor: "#E0F2FE",
    opacity: 0.75,
  },
  pinkPeachGlow: {
    position: "absolute",
    top: -100,
    right: -80,
    width: 340,
    height: 300,
    borderRadius: 170,
    backgroundColor: "#FCE7F3",
    opacity: 0.9,
  },
  roseGlow: {
    position: "absolute",
    top: -50,
    right: -30,
    width: 220,
    height: 200,
    borderRadius: 110,
    backgroundColor: "#FFE4E6",
    opacity: 0.75,
  },
});
