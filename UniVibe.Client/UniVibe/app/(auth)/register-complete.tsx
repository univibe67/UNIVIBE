import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SelectionModal } from "../../components/SelectionModal";
import AuthShell from "../../components/auth/AuthShell";
import PasswordRules from "../../components/auth/PasswordRules";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import { Field, Input } from "../../components/ui/Field";
import PasswordInput from "../../components/ui/PasswordInput";
import { Colors, Fonts, Radii, Shadows } from "../../constants/theme";
import { useRegistrationData } from "../../hooks/useRegistrationData";
import { authService } from "../../services/authService";
import { getErrorMessage } from "../../services/errorMessage";
import { useAuthStore } from "../../store/useAuthStore";
import type { ModalType } from "../../types/auth.types";
import {
  REGISTER_PASSWORD_RULES,
  meetsPasswordRules,
} from "../../utils/password";

const EMPTY_GUID = "00000000-0000-0000-0000-000000000000";

type ValidatableField =
  | "department"
  | "firstName"
  | "lastName"
  | "username"
  | "password";

interface PickerFieldProps {
  label: string;
  value?: string;
  placeholder: string;
  disabled?: boolean;
  locked?: boolean;
  required?: boolean;
  error?: string;
  onPress: () => void;
}

function PickerField({
  label,
  value,
  placeholder,
  disabled,
  locked,
  required,
  error,
  onPress,
}: PickerFieldProps) {
  return (
    <View style={styles.pickerWrap}>
      <Text style={styles.pickerLabel}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      <Pressable
        disabled={disabled}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ?? placeholder}`}
        style={({ pressed }) => [
          styles.pickerControl,
          disabled && styles.pickerDisabled,
          Boolean(error) && styles.pickerError,
          pressed && !disabled && styles.pickerPressed,
        ]}
      >
        <Text
          numberOfLines={1}
          style={[styles.pickerValue, !value && styles.pickerPlaceholder]}
        >
          {value ?? placeholder}
        </Text>
        <Ionicons
          name={locked ? "lock-closed-outline" : "chevron-down"}
          size={16}
          color={Colors.ink[400]}
        />
      </Pressable>
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

export default function RegisterCompleteScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ token?: string }>();
  const token = typeof params.token === "string" ? params.token : "";

  const login = useAuthStore((state) => state.login);
  const loadProfile = useAuthStore((state) => state.loadProfile);

  const [isTokenValid, setIsTokenValid] = useState<boolean | null>(null);
  const [tokenErrorMessage, setTokenErrorMessage] = useState("");

  const [isUniLocked, setIsUniLocked] = useState(false);
  const [isFacLocked, setIsFacLocked] = useState(false);
  const [isTeacher, setIsTeacher] = useState(false);

  const [username, setUsername] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [title, setTitle] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<ValidatableField, string>>
  >({});

  const {
    selectedUni,
    selectedFac,
    selectedDep,
    grade,
    modalType,
    isModalOpen,
    setSelectedUni,
    setSelectedFac,
    setModalType,
    setIsModalOpen,
    getModalData,
    handleSelectModalItem,
  } = useRegistrationData(t);

  useEffect(() => {
    let isMounted = true;

    const fetchRegistrationDetails = async () => {
      if (!token) {
        setIsTokenValid(false);
        setTokenErrorMessage(t("RegComplete_InvalidLinkMessage"));
        return;
      }

      try {
        const details = await authService.getRegistrationDetails(token);
        if (!isMounted) return;

        setIsTokenValid(true);

        const roleVal = (
          details?.role ||
          details?.userType ||
          ""
        ).toLowerCase();
        const teacherCheck =
          details?.isTeacher === true ||
          roleVal === "teacher" ||
          roleVal === "instructor" ||
          roleVal === "academic" ||
          roleVal === "ogretmen";
        setIsTeacher(teacherCheck);

        if (details?.universityId && details.universityId !== EMPTY_GUID) {
          setSelectedUni({
            id: details.universityId,
            name: details.universityName || "",
          });
          setIsUniLocked(true);
        }

        if (details?.facultyId && details.facultyId !== EMPTY_GUID) {
          setSelectedFac({
            id: details.facultyId,
            name: details.facultyName || "",
          });
          setIsFacLocked(true);
        }
      } catch (err: any) {
        if (!isMounted) return;
        setIsTokenValid(false);
        if (err?.response?.status === 429) {
          setTokenErrorMessage(t("Error_TooManyRequests"));
        } else {
          setTokenErrorMessage(t("RegComplete_InvalidLinkMessage"));
        }
      }
    };

    void fetchRegistrationDetails();

    return () => {
      isMounted = false;
    };
  }, [token, setSelectedFac, setSelectedUni, t]);

  const clearFieldError = (field: ValidatableField) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const openSelection = (type: Exclude<ModalType, null>) => {
    setModalType(type);
    setIsModalOpen(true);
  };

  const modalTitle = (() => {
    switch (modalType) {
      case "uni":
        return t("RegComplete_SelectUni");
      case "fac":
        return t("RegComplete_SelectFac");
      case "dep":
        return t("RegComplete_SelectDep");
      case "grade":
        return t("RegComplete_SelectGrade");
      default:
        return "";
    }
  })();

  const selectedModalId = (() => {
    switch (modalType) {
      case "uni":
        return selectedUni?.id;
      case "fac":
        return selectedFac?.id;
      case "dep":
        return selectedDep?.id;
      case "grade":
        return grade?.id;
      default:
        return null;
    }
  })();

  const handleComplete = async () => {
    const cleanFirstName = firstName.trim();
    const cleanLastName = lastName.trim();
    const cleanUsername = username.trim();

    const errors: Partial<Record<ValidatableField, string>> = {};
    const fieldOrder: ValidatableField[] = [
      "department",
      "firstName",
      "lastName",
      "username",
      "password",
    ];

    if (!selectedDep) errors.department = t("RegComplete_ErrorValidation");
    if (!cleanFirstName) errors.firstName = t("RegComplete_ErrorValidation");
    if (!cleanLastName) errors.lastName = t("RegComplete_ErrorValidation");
    if (!cleanUsername) errors.username = t("RegComplete_ErrorValidation");

    if (!password) {
      errors.password = t("RegComplete_ErrorValidation");
    } else if (!meetsPasswordRules(password, REGISTER_PASSWORD_RULES)) {
      errors.password = t("UI_PasswordRulesUnmet");
    }

    const firstInvalidField = fieldOrder.find((key) => Boolean(errors[key]));
    if (firstInvalidField) {
      setFieldErrors(errors);
      setErrorMessage(
        errors[firstInvalidField] || t("RegComplete_ErrorValidation"),
      );
      return;
    }

    setFieldErrors({});
    setErrorMessage("");
    setIsLoading(true);

    try {
      const response = await authService.completeRegistration({
        token,
        username: cleanUsername,
        password,
        firstName: cleanFirstName,
        lastName: cleanLastName,
        phoneNumber: phoneNumber.trim(),
        departmentId: String(selectedDep?.id || ""),
        grade: grade ? Number(grade.id) : null,
        title: isTeacher ? title.trim() || null : null,
      });

      const accessToken = response?.token || response?.accessToken;
      const refreshToken = response?.refreshToken;

      if (accessToken) {
        await login(
          accessToken,
          refreshToken,
          cleanFirstName,
          cleanLastName,
          response?.role,
        );
        void loadProfile();
        router.replace("/(tabs)");
      } else {
        router.replace("/(auth)/login");
      }
    } catch (err) {
      const finalMessage = getErrorMessage(err)
        .split(" • ")
        .map((part) => {
          const key = part.trim();
          const translated = t(key);
          return translated !== key ? translated : key;
        })
        .join(" • ");
      setErrorMessage(finalMessage || t("RegComplete_DefaultError"));
    } finally {
      setIsLoading(false);
    }
  };

  if (isTokenValid === null) {
    return (
      <AuthShell>
        <View style={styles.stateBox}>
          <ActivityIndicator size="large" color={Colors.brand[600]} />
          <Text style={styles.stateDesc}>{t("RegComplete_Checking")}</Text>
        </View>
      </AuthShell>
    );
  }

  if (isTokenValid === false) {
    return (
      <AuthShell>
        <View style={styles.stateBox}>
          <View style={styles.invalidIcon}>
            <Ionicons
              name="shield-outline"
              size={28}
              color={Colors.coral[600]}
            />
          </View>
          <Text style={styles.stateTitle}>
            {t("RegComplete_InvalidLinkTitle")}
          </Text>
          <Text style={styles.stateDesc}>{tokenErrorMessage}</Text>
          <Button
            size="lg"
            fullWidth
            style={styles.stateButton}
            onPress={() => router.replace("/(auth)/login")}
          >
            {t("RegComplete_BackToLogin")}
          </Button>
        </View>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      wide
      title={t("RegComplete_Title")}
      description={t("RegComplete_Desc")}
      backTo={{
        label: t("RegComplete_Back"),
        onPress: () => router.replace("/(auth)/login"),
      }}
    >
      <View style={styles.form}>
        {errorMessage ? <Alert>{errorMessage}</Alert> : null}

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{t("RegComplete_EduInfo")}</Text>

          <PickerField
            label={t("Student_University")}
            value={selectedUni?.name}
            placeholder={t("RegComplete_SelectUni")}
            disabled={isUniLocked}
            locked={isUniLocked}
            required
            onPress={() => openSelection("uni")}
          />

          <PickerField
            label={t("Student_Faculty")}
            value={selectedFac?.name}
            placeholder={t("RegComplete_SelectFac")}
            disabled={!selectedUni || isFacLocked}
            locked={isFacLocked}
            required
            onPress={() => openSelection("fac")}
          />

          <PickerField
            label={t("Student_Department")}
            value={selectedDep?.name}
            placeholder={t("RegComplete_SelectDep")}
            disabled={!selectedFac}
            required
            error={fieldErrors.department}
            onPress={() => openSelection("dep")}
          />

          {isTeacher ? (
            <Field label={t("RegComplete_AcademicTitle")}>
              <Input
                value={title}
                onChangeText={setTitle}
                placeholder={t("RegComplete_AcademicTitlePlaceholder")}
              />
            </Field>
          ) : (
            <PickerField
              label={t("UI_Grade")}
              value={grade?.name}
              placeholder={t("RegComplete_SelectGrade")}
              onPress={() => openSelection("grade")}
            />
          )}
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{t("RegComplete_BasicInfo")}</Text>

          <Field
            label={t("RegComplete_FirstName")}
            required
            error={fieldErrors.firstName}
          >
            <Input
              invalid={Boolean(fieldErrors.firstName)}
              value={firstName}
              onChangeText={(text) => {
                setFirstName(text);
                clearFieldError("firstName");
              }}
              placeholder={t("RegComplete_FirstNamePlaceholder")}
            />
          </Field>

          <Field
            label={t("RegComplete_LastName")}
            required
            error={fieldErrors.lastName}
          >
            <Input
              invalid={Boolean(fieldErrors.lastName)}
              value={lastName}
              onChangeText={(text) => {
                setLastName(text);
                clearFieldError("lastName");
              }}
              placeholder={t("RegComplete_LastNamePlaceholder")}
            />
          </Field>

          <Field
            label={t("RegComplete_Username")}
            required
            error={fieldErrors.username}
          >
            <Input
              autoCapitalize="none"
              autoCorrect={false}
              invalid={Boolean(fieldErrors.username)}
              value={username}
              onChangeText={(text) => {
                setUsername(text);
                clearFieldError("username");
              }}
              placeholder="kullanici_adi"
            />
          </Field>

          <Field label={t("RegComplete_Phone")}>
            <Input
              keyboardType="phone-pad"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              placeholder="5XX XXX XX XX"
            />
          </Field>

          <View>
            <Field
              label={t("RegComplete_Password")}
              required
              error={fieldErrors.password}
            >
              <PasswordInput
                invalid={Boolean(fieldErrors.password)}
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  clearFieldError("password");
                }}
                placeholder={t("RegComplete_PasswordPlaceholder")}
              />
            </Field>
            <PasswordRules
              password={password}
              rules={REGISTER_PASSWORD_RULES}
            />
          </View>
        </View>

        <Button
          size="lg"
          fullWidth
          loading={isLoading}
          onPress={handleComplete}
        >
          {isLoading ? t("RegComplete_Loading") : t("RegComplete_SubmitBtn")}
        </Button>
      </View>

      <SelectionModal
        open={isModalOpen}
        title={modalTitle}
        items={getModalData()}
        selectedId={selectedModalId}
        searchable={modalType !== "grade"}
        onSelect={(item) => {
          handleSelectModalItem(item);
          if (modalType === "dep") {
            clearFieldError("department");
          }
        }}
        onClose={() => setIsModalOpen(false)}
      />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
  },
  sectionCard: {
    backgroundColor: Colors.white,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    padding: 16,
    gap: 14,
    ...Shadows.card,
  },
  sectionTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 16,
    fontWeight: "700",
    color: Colors.ink[900],
  },
  pickerWrap: {
    width: "100%",
  },
  pickerLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.ink[700],
    marginBottom: 6,
  },
  required: {
    color: Colors.coral[600],
  },
  pickerControl: {
    height: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    backgroundColor: Colors.white,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    ...Shadows.card,
  },
  pickerDisabled: {
    backgroundColor: Colors.ink[100],
  },
  pickerError: {
    borderColor: Colors.coral[500],
  },
  pickerPressed: {
    borderColor: Colors.brand[400],
  },
  pickerValue: {
    flex: 1,
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.ink[900],
  },
  pickerPlaceholder: {
    color: Colors.ink[400],
  },
  fieldError: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    fontWeight: "500",
    color: Colors.coral[600],
    marginTop: 6,
  },
  stateBox: {
    alignItems: "center",
    paddingVertical: 20,
  },
  invalidIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.coral[50],
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  stateTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 20,
    fontWeight: "700",
    color: Colors.ink[900],
    textAlign: "center",
  },
  stateDesc: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.ink[500],
    textAlign: "center",
    marginTop: 8,
  },
  stateButton: {
    marginTop: 22,
  },
});
