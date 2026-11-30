import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { Colors, Fonts, Radii, Shadows } from "../../constants/theme";

interface PasswordInputProps extends Omit<TextInputProps, "secureTextEntry"> {
  invalid?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

export default function PasswordInput({
  invalid = false,
  editable = true,
  containerStyle,
  style,
  onFocus,
  onBlur,
  ...props
}: PasswordInputProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);

  const label = visible ? t("Auth_HidePassword") : t("Auth_ShowPassword");

  return (
    <View
      style={[
        styles.container,
        focused && styles.focused,
        invalid && styles.invalid,
        !editable && styles.disabled,
        containerStyle,
      ]}
    >
      <TextInput
        secureTextEntry={!visible}
        editable={editable}
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColor={Colors.ink[400]}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[styles.input, style]}
        {...props}
      />
      <Pressable
        onPress={() => setVisible((prev) => !prev)}
        disabled={!editable}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: visible }}
        hitSlop={6}
        style={({ pressed }) => [
          styles.eyeButton,
          pressed && styles.eyePressed,
          !editable && styles.eyeDisabled,
        ]}
      >
        <Ionicons
          name={visible ? "eye-off-outline" : "eye-outline"}
          size={19}
          color={Colors.ink[400]}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    height: 44,
    width: "100%",
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    backgroundColor: Colors.white,
    paddingLeft: 14,
    paddingRight: 6,
    ...Shadows.card,
  },
  focused: {
    borderColor: Colors.brand[500],
  },
  invalid: {
    borderColor: Colors.coral[500],
  },
  disabled: {
    backgroundColor: Colors.ink[100],
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: "100%",
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.ink[900],
    ...Platform.select({
      web: {
        outlineStyle: "none",
        outlineWidth: 0,
      } as any,
    }),
  },
  eyeButton: {
    width: 34,
    height: 34,
    borderRadius: Radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  eyePressed: {
    backgroundColor: Colors.ink[100],
  },
  eyeDisabled: {
    opacity: 0.4,
  },
});
