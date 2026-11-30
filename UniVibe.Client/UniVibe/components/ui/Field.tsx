import { Ionicons } from "@expo/vector-icons";
import React, { useState, type ReactNode } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { Colors, Fonts, Radii, Shadows } from "../../constants/theme";

interface FieldProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  counter?: { value: number; max: number };
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export function Field({
  label,
  hint,
  error,
  required,
  counter,
  style,
  children,
}: FieldProps) {
  return (
    <View style={[styles.fieldWrapper, style]}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
        {counter ? (
          <Text style={styles.counter}>
            {counter.value}/{counter.max}
          </Text>
        ) : null}
      </View>

      {children}

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hintText}>{hint}</Text>
      ) : null}
    </View>
  );
}

interface AppInputProps extends TextInputProps {
  invalid?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

export function Input({
  invalid = false,
  editable = true,
  style,
  onFocus,
  onBlur,
  ...props
}: AppInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      editable={editable}
      placeholderTextColor={Colors.ink[400]}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={[
        styles.control,
        styles.inputHeight,
        focused && styles.controlFocused,
        invalid && styles.controlInvalid,
        !editable && styles.controlDisabled,
        style,
      ]}
      {...props}
    />
  );
}

export function Textarea({
  invalid = false,
  editable = true,
  style,
  onFocus,
  onBlur,
  ...props
}: AppInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      multiline
      textAlignVertical="top"
      editable={editable}
      placeholderTextColor={Colors.ink[400]}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={[
        styles.control,
        styles.textarea,
        focused && styles.controlFocused,
        invalid && styles.controlInvalid,
        !editable && styles.controlDisabled,
        style,
      ]}
      {...props}
    />
  );
}

export function SearchInput({
  invalid = false,
  containerStyle,
  style,
  onFocus,
  onBlur,
  ...props
}: AppInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View
      style={[
        styles.searchContainer,
        styles.control,
        styles.inputHeight,
        focused && styles.controlFocused,
        invalid && styles.controlInvalid,
        containerStyle,
      ]}
    >
      <Ionicons
        name="search"
        size={17}
        color={Colors.ink[400]}
        style={styles.searchIcon}
      />
      <TextInput
        returnKeyType="search"
        clearButtonMode="while-editing"
        placeholderTextColor={Colors.ink[400]}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[styles.searchInput, style]}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fieldWrapper: {
    width: "100%",
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 6,
  },
  label: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.ink[700],
  },
  required: {
    color: Colors.coral[600],
  },
  counter: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.ink[500],
  },
  control: {
    width: "100%",
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    backgroundColor: Colors.white,
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.ink[900],
    ...Shadows.card,
    ...Platform.select({
      web: {
        outlineStyle: "none",
        outlineWidth: 0,
      } as any,
    }),
  },
  inputHeight: {
    height: 44,
    paddingHorizontal: 14,
  },
  textarea: {
    minHeight: 100,
    paddingHorizontal: 14,
    paddingVertical: 12,
    lineHeight: 20,
  },
  controlFocused: {
    borderColor: Colors.brand[500],
  },
  controlInvalid: {
    borderColor: Colors.coral[500],
  },
  controlDisabled: {
    backgroundColor: Colors.ink[100],
    color: Colors.ink[500],
  },
  errorText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    fontWeight: "500",
    color: Colors.coral[700],
    marginTop: 6,
  },
  hintText: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.ink[500],
    marginTop: 6,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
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
});
