import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import Toast from "react-native-toast-message";
import { Colors } from "../../constants/theme";
import { getErrorMessage } from "../../services/errorMessage";
import { userService } from "../../services/userService";
import {
  CHANGE_PASSWORD_RULES,
  meetsPasswordRules,
} from "../../utils/password";
import PasswordRules from "../auth/PasswordRules";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import { Field } from "../ui/Field";
import IconTile from "../ui/IconTile";
import Modal from "../ui/Modal";
import PasswordInput from "../ui/PasswordInput";

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ChangePasswordModal({
  open,
  onClose,
}: ChangePasswordModalProps) {
  const { t } = useTranslation();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const resetAndClose = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    onClose();
  };

  const submit = async () => {
    if (!meetsPasswordRules(newPassword, CHANGE_PASSWORD_RULES)) {
      setError(t("UI_PasswordRulesUnmet"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t("Reset_PasswordMismatch"));
      return;
    }

    setSaving(true);
    setError("");
    try {
      await userService.changePassword({
        currentPassword,
        newPassword,
      });
      Toast.show({ type: "success", text1: t("Student_PasswordChanged") });
      resetAndClose();
    } catch (err) {
      setError(getErrorMessage(err) || t("Student_PasswordChangeError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      dismissible={!saving}
      title={t("Student_ChangePassword")}
      description={t("Reset_Description")}
      icon={
        <IconTile>
          <Ionicons
            name="lock-closed-outline"
            size={20}
            color={Colors.brand[600]}
          />
        </IconTile>
      }
      footer={
        <View style={styles.footerRow}>
          <Button
            variant="secondary"
            onPress={resetAndClose}
            disabled={saving}
            style={styles.footerBtn}
          >
            {t("Auth_Cancel")}
          </Button>
          <Button onPress={submit} loading={saving} style={styles.footerBtn}>
            {saving ? t("Student_Saving") : t("Student_Save")}
          </Button>
        </View>
      }
    >
      <View style={styles.form}>
        <Field label={t("Student_CurrentPassword")} required>
          <PasswordInput
            value={currentPassword}
            onChangeText={setCurrentPassword}
            placeholder="••••••••"
          />
        </Field>

        <View>
          <Field label={t("Student_NewPassword")} required>
            <PasswordInput
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="••••••••"
            />
          </Field>
          <PasswordRules
            password={newPassword}
            rules={CHANGE_PASSWORD_RULES}
          />
        </View>

        <Field label={t("Student_ConfirmNewPassword")} required>
          <PasswordInput
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder={t("Student_ConfirmNewPasswordPlaceholder")}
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
