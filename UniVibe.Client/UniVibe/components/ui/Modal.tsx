import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal as RNModal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors, Fonts, Layout, Radii, Shadows } from "../../constants/theme";

const SIZE_MAX_WIDTH = {
  sm: 384,
  md: 448,
  lg: 576,
  xl: 672,
} as const;

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  size?: keyof typeof SIZE_MAX_WIDTH;
  footer?: ReactNode;
  bare?: boolean;
  centered?: boolean;
  scrollable?: boolean;
  dismissible?: boolean;
  children: ReactNode;
}

export default function Modal({
  open,
  onClose,
  title,
  description,
  icon,
  size = "md",
  footer,
  bare = false,
  centered,
  scrollable = true,
  dismissible = true,
  children,
}: ModalProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isTablet = width >= Layout.tabletBreakpoint;
  const isCentered = centered ?? (isTablet || bare);
  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!open) return;
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [anim, open]);

  return (
    <RNModal
      visible={open}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={dismissible ? onClose : undefined}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={[
          styles.backdropWrapper,
          isCentered ? styles.backdropTablet : styles.backdropPhone,
        ]}
      >
        <Animated.View style={[styles.backdrop, { opacity: anim }]}>
          <Pressable
            style={styles.backdropPress}
            onPress={dismissible ? onClose : undefined}
            accessibilityLabel={t("Admin_Close")}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.dialog,
            bare && styles.dialogBare,
            {
              opacity: anim,
              transform: isCentered
                ? [
                    {
                      scale: anim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.95, 1],
                      }),
                    },
                  ]
                : [
                    {
                      translateY: anim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [36, 0],
                      }),
                    },
                  ],
            },
            isCentered
              ? [
                  styles.dialogTablet,
                  {
                    maxWidth: SIZE_MAX_WIDTH[size],
                    maxHeight: height * 0.88,
                  },
                ]
              : [
                  styles.dialogPhone,
                  {
                    maxHeight: height * 0.92,
                  },
                ],
          ]}
        >
          {dismissible && (
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t("Admin_Close")}
              style={({ pressed }) => [
                styles.closeButton,
                bare ? styles.closeButtonBare : styles.closeButtonDefault,
                pressed && styles.closeButtonPressed,
              ]}
            >
              <Ionicons
                name="close"
                size={20}
                color={bare ? Colors.white : Colors.ink[500]}
              />
            </Pressable>
          )}

          {title ? (
            <View style={styles.header}>
              {icon}
              <View style={styles.headerText}>
                {typeof title === "string" ? (
                  <Text style={styles.title}>{title}</Text>
                ) : (
                  title
                )}
                {description ? (
                  typeof description === "string" ? (
                    <Text style={styles.description}>{description}</Text>
                  ) : (
                    description
                  )
                ) : null}
              </View>
            </View>
          ) : null}

          {scrollable ? (
            <ScrollView
              bounces
              overScrollMode="always"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                bare ? undefined : styles.bodyContent,
                !footer &&
                  !isTablet && { paddingBottom: Math.max(insets.bottom, 20) },
              ]}
            >
              {children}
            </ScrollView>
          ) : (
            <View
              style={[
                bare ? undefined : styles.bodyContent,
                !footer &&
                  !isTablet && { paddingBottom: Math.max(insets.bottom, 20) },
              ]}
            >
              {children}
            </View>
          )}

          {footer ? (
            <View
              style={[
                styles.footer,
                !isTablet && { paddingBottom: Math.max(insets.bottom, 16) },
              ]}
            >
              {footer}
            </View>
          ) : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  backdropWrapper: {
    flex: 1,
  },
  backdropPhone: {
    justifyContent: "flex-end",
  },
  backdropTablet: {
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(13, 27, 51, 0.55)",
  },
  backdropPress: {
    flex: 1,
  },
  dialog: {
    width: "100%",
    backgroundColor: Colors.white,
    overflow: "hidden",
    ...Shadows.pop,
  },
  dialogBare: {
    backgroundColor: Colors.ink[900],
  },
  dialogPhone: {
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
  },
  dialogTablet: {
    borderRadius: Radii.xl,
  },
  closeButton: {
    position: "absolute",
    top: 12,
    right: 12,
    zIndex: 10,
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  closeButtonDefault: {
    backgroundColor: Colors.transparent,
  },
  closeButtonBare: {
    backgroundColor: "rgba(13, 27, 51, 0.55)",
  },
  closeButtonPressed: {
    backgroundColor: Colors.ink[100],
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingRight: 52,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink[100],
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: Fonts.displayBold,
    fontSize: 19,
    lineHeight: 24,
    fontWeight: "700",
    color: Colors.ink[900],
  },
  description: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.ink[500],
    marginTop: 4,
  },
  bodyContent: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: Colors.ink[100],
    backgroundColor: Colors.white,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 16,
    gap: 10,
  },
});
