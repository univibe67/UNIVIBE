import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import Toast from "react-native-toast-message";
import { Colors } from "../../constants/theme";
import { authService } from "../../services/authService";
import { getErrorMessage } from "../../services/errorMessage";
import { userService } from "../../services/userService";
import { useAuthStore } from "../../store/useAuthStore";
import type { UserProfile } from "../../types/user";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import { Field } from "../ui/Field";
import IconTile from "../ui/IconTile";
import Modal from "../ui/Modal";
import PasswordInput from "../ui/PasswordInput";

interface DeleteAccountModalProps {
  open: boolean;
  profile: UserProfile | null;
  onClose: () => void;
}

export default function DeleteAccountModal({
  open,
  profile,
  onClose,
}: DeleteAccountModalProps) {
  const { t } = useTranslation();
  const logout = useAuthStore((state) => state.logout);

  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const resetAndClose = () => {
    setPassword("");
    setError("");
    onClose();
  };

  const submit = async () => {
    if (!password.trim()) {
      setError(t("UI_PasswordRequired"));
      return;
    }

    setDeleting(true);
    setError("");
    try {
      const identifier = profile?.email || profile?.username;
      if (identifier) {
        try {
          await authService.login({ email: identifier, password }, true);
        } catch {
          setError(t("Auth_InvalidPassword"));
          setDeleting(false);
          return;
        }
      }

      await userService.deleteAccount();
      Toast.show({ type: "success", text1: t("Auth_DeleteAccountSuccess") });
      await logout();
      onClose();
      router.replace("/(auth)/login");
    } catch (err) {
      setError(getErrorMessage(err) || t("Student_DeleteAccountError"));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      dismissible={!deleting}
      title={t("Auth_DeleteAccountTitle")}
      description={t("Auth_DeleteAccountSubtitle")}
      icon={
        <IconTile tone="danger">
          <Ionicons name="trash-outline" size={20} color={Colors.coral[600]} />
        </IconTile>
      }
      footer={
        <View style={styles.footerRow}>
          <Button
            variant="secondary"
            onPress={resetAndClose}
            disabled={deleting}
            style={styles.footerBtn}
          >
            {t("Auth_Cancel")}
          </Button>
          <Button
            variant="danger"
            disabled={!password.trim()}
            loading={deleting}
            onPress={submit}
            style={styles.footerBtn}
          >
            {deleting
              ? t("Auth_DeletingAccount")
              : t("Auth_DeleteAccountConfirmBtn")}
          </Button>
        </View>
      }
    >
      <View style={styles.form}>
        <Alert tone="warning" title={t("Auth_DeleteAccountNoticeTitle")}>
          {t("Auth_DeleteAccountNotice")}
        </Alert>

        <Field
          label={t("Auth_DeleteAccountPasswordLabel")}
          hint={t("Auth_DeleteAccountPasswordHint")}
          required
        >
          <PasswordInput
            value={password}
            placeholder={t("Auth_DeleteAccountPasswordPlaceholder")}
            onChangeText={(text) => {
              setPassword(text);
              if (error) setError("");
            }}
          />
        </Field>

        {error ? <Alert>{error}</Alert> : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
  },
  footerRow: {
    flexDirection: "row",
    gap: 10,
  },
  footerBtn: {
    flex: 1,
  },
});
