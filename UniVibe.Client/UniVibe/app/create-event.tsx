import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { EventCard } from "../components/EventCard";
import { SelectionModal } from "../components/SelectionModal";
import StudentHeader from "../components/student/StudentHeader";
import Alert from "../components/ui/Alert";
import AmbientBackdrop from "../components/ui/AmbientBackdrop";
import Button from "../components/ui/Button";
import { Field, Input, Textarea } from "../components/ui/Field";
import { Colors, Fonts, Layout, Radii, Shadows } from "../constants/theme";
import { api } from "../services/api";
import { getErrorMessage } from "../services/errorMessage";
import { eventService } from "../services/eventService";
import type { ItemModel } from "../types/auth.types";
import type { EventCategoryItem, EventItem } from "../types/event";
import { formatCategoryName } from "../utils/categoryLabel";
import { EventStatus } from "../utils/eventStatus";
import { formatDate, localeOf } from "../utils/format";
import { GRADE_OPTIONS, gradeLabelKey } from "../utils/grades";

const MAX_CAPACITY = 50000;

export function CreateEventContent({ inTabs = false }: { inTabs?: boolean }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isTablet = width >= Layout.tabletBreakpoint;

  const [checking, setChecking] = useState(true);
  const [hasActiveEvent, setHasActiveEvent] = useState(false);
  const [categories, setCategories] = useState<EventCategoryItem[]>([]);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [capacity, setCapacity] = useState("");
  const [eventDate, setEventDate] = useState<Date | null>(null);
  const [defaultPickerDate] = useState(() => new Date(Date.now() + 3600000));
  const [categoryId, setCategoryId] = useState<string>("");
  const [minGrade, setMinGrade] = useState<number | null>(null);
  const [maxGrade, setMaxGrade] = useState<number | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);

  const [pickerMode, setPickerMode] = useState<"date" | "time" | null>(null);
  const [selectionModal, setSelectionModal] = useState<
    "category" | "minGrade" | "maxGrade" | null
  >(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    void Promise.allSettled([
      eventService.getMyActiveEvent(),
      eventService.getCategories(),
    ]).then(([activeResult, catResult]) => {
      if (cancelled) return;
      if (activeResult.status === "fulfilled" && activeResult.value?.id) {
        setHasActiveEvent(true);
      }
      if (catResult.status === "fulfilled") {
        setCategories(catResult.value);
      }
      setChecking(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.length) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleDateChange = (
    event: DateTimePickerEvent,
    selected?: Date,
  ) => {
    const currentMode = pickerMode;
    if (Platform.OS === "android") {
      setPickerMode(null);
      if (event.type !== "set" || !selected) return;
    } else if (!selected) {
      return;
    }

    const base = eventDate ? new Date(eventDate) : new Date(defaultPickerDate);
    if (currentMode === "date") {
      base.setFullYear(
        selected.getFullYear(),
        selected.getMonth(),
        selected.getDate(),
      );
    } else if (currentMode === "time") {
      base.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
    }
    setEventDate(base);
  };

  const handleCapacityChange = (rawValue: string) => {
    const digitsOnly = rawValue.replace(/[^0-9]/g, "");
    if (!digitsOnly) {
      setCapacity("");
      return;
    }
    const numericValue = Number(digitsOnly);
    setCapacity(String(Math.min(numericValue, MAX_CAPACITY)));
  };

  const handleSubmit = async () => {
    setError("");

    if (hasActiveEvent) {
      setError(t("Student_AlreadyHasPending"));
      return;
    }
    if (title.trim().length < 3) {
      setError(t("UI_EventTitleLength"));
      return;
    }
    if (!description.trim()) {
      setError(t("Student_FieldDesc"));
      return;
    }
    if (!categoryId) {
      setError(t("Student_SelectCategoryError"));
      return;
    }
    const numericCapacity = Number(capacity);
    if (!capacity || numericCapacity < 1 || numericCapacity > MAX_CAPACITY) {
      setError(
        t("Student_CapacityError", {
          defaultValue: `Kapasite 1 ile ${MAX_CAPACITY} arasında olmalıdır.`,
        }),
      );
      return;
    }
    if (!eventDate || eventDate.getTime() <= Date.now()) {
      setError(t("UI_EventDateFuture"));
      return;
    }
    if (!location.trim()) {
      setError(t("Student_FieldLocation"));
      return;
    }
    if (
      minGrade !== null &&
      maxGrade !== null &&
      minGrade > maxGrade
    ) {
      setError(t("Student_GradeRangeError"));
      return;
    }

    setSubmitting(true);
    try {
      const currentActive = await eventService.getMyActiveEvent();
      if (currentActive?.id) {
        setHasActiveEvent(true);
        setError(t("Student_AlreadyHasPending"));
        return;
      }

      const formData = new FormData();
      formData.append("Title", title.trim());
      formData.append("Description", description.trim());
      formData.append("EventDate", eventDate.toISOString());
      formData.append("Location", location.trim());
      formData.append("CategoryId", categoryId);
      formData.append("Capacity", String(numericCapacity));
      if (minGrade !== null) formData.append("MinGrade", String(minGrade));
      if (maxGrade !== null) formData.append("MaxGrade", String(maxGrade));

      if (imageUri) {
        const filename = imageUri.split("/").pop() || "event_image.jpg";
        const match = /\.(\w+)$/.exec(filename);
        const ext = match ? match[1].toLowerCase() : "jpeg";
        formData.append("ImageFile", {
          uri: imageUri,
          name: filename,
          type: ext === "jpg" ? "image/jpeg" : `image/${ext}`,
        } as any);
      }

      await api.post("/events", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      Toast.show({
        type: "success",
        text1: t("Student_CreateSuccess"),
      });
      router.replace("/(tabs)/profile");
    } catch (err) {
      const msg = getErrorMessage(err) || t("Student_CreateError");
      setError(msg);
      Toast.show({ type: "error", text1: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCategory = categories.find((c) => c.id === categoryId);

  const gradeItems: ItemModel[] = [
    { id: "none", name: t("Student_NoRestriction") },
    ...GRADE_OPTIONS.map((opt) => ({ id: opt.value, name: t(opt.labelKey) })),
  ];

  const categoryItems: ItemModel[] = categories.map((cat) => ({
    id: cat.id,
    name: formatCategoryName(cat.name, t),
  }));

  const previewEvent: EventItem = {
    id: "preview",
    title: title.trim() || t("Student_PlaceholderTitle"),
    description: description.trim() || t("Student_PlaceholderDesc"),
    imageUrl: imageUri,
    location: location.trim() || t("Student_LocationPlaceholder"),
    eventDate: (eventDate ?? defaultPickerDate).toISOString(),
    status: EventStatus.Pending,
    categoryId: categoryId || undefined,
    categoryName: selectedCategory?.name,
    isCreator: true,
    participantCount: capacity ? Number(capacity) : undefined,
  };

  if (checking) {
    return (
      <View style={styles.safeArea}>
        <AmbientBackdrop />
        <StudentHeader />
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color={Colors.brand[600]} />
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={inTabs ? [] : ["bottom"]}
    >
      <AmbientBackdrop />
      <StudentHeader />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          bounces
          overScrollMode="always"
          contentContainerStyle={[
            styles.scrollContent,
            inTabs && styles.scrollContentTabs,
            isTablet && styles.scrollContentTablet,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            onPress={() => router.replace("/(tabs)")}
            style={styles.backBtn}
            hitSlop={8}
          >
            <Ionicons name="arrow-back" size={18} color={Colors.ink[600]} />
            <Text style={styles.backLabel}>{t("Nav_Home")}</Text>
          </Pressable>

          <View style={styles.headerBlock}>
            <Text style={styles.title}>{t("Student_ModalTitleCreate")}</Text>
            <Text style={styles.subtitle}>
              {t("Student_NewEventDescription")}
            </Text>
          </View>

          {hasActiveEvent ? (
            <Alert tone="warning">{t("Student_AlreadyHasPending")}</Alert>
          ) : null}

          <View style={isTablet ? styles.tabletGrid : styles.phoneStack}>
            <View style={isTablet ? styles.formColumn : styles.phoneStack}>
              {/* 1. Temel Bilgiler */}
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <View style={styles.stepBadge}>
                    <Text style={styles.stepBadgeText}>1</Text>
                  </View>
                  <View style={styles.sectionHeaderText}>
                    <Text style={styles.sectionTitle}>
                      {t("Student_BasicInfo")}
                    </Text>
                    <Text style={styles.sectionDesc}>
                      {t("Student_BasicInfoDescription")}
                    </Text>
                  </View>
                </View>

                <Field
                  label={t("Student_FieldTitle")}
                  required
                  counter={{ value: title.length, max: 100 }}
                >
                  <Input
                    maxLength={100}
                    value={title}
                    onChangeText={setTitle}
                    placeholder={t("Student_PlaceholderTitle")}
                    editable={!hasActiveEvent}
                  />
                </Field>

                <Field label={t("Student_FieldDesc")} required>
                  <Textarea
                    numberOfLines={4}
                    value={description}
                    onChangeText={setDescription}
                    placeholder={t("Student_PlaceholderDesc")}
                    editable={!hasActiveEvent}
                  />
                </Field>

                <View style={isTablet ? styles.twoColRow : styles.oneColStack}>
                  <Field
                    label={t("Student_FieldCategory")}
                    required
                    style={isTablet ? styles.colFlex : undefined}
                  >
                    <Pressable
                      disabled={hasActiveEvent}
                      onPress={() => setSelectionModal("category")}
                      style={styles.selectBox}
                    >
                      <Text
                        style={[
                          styles.selectText,
                          !selectedCategory && styles.placeholder,
                        ]}
                      >
                        {selectedCategory
                          ? formatCategoryName(selectedCategory.name, t)
                          : t("Student_SelectCategory")}
                      </Text>
                      <Ionicons
                        name="chevron-down"
                        size={16}
                        color={Colors.ink[400]}
                      />
                    </Pressable>
                  </Field>

                  <Field
                    label={t("Student_FieldCapacity")}
                    required
                    style={isTablet ? styles.colFlex : undefined}
                  >
                    <Input
                      keyboardType="number-pad"
                      value={capacity}
                      onChangeText={handleCapacityChange}
                      placeholder={t("Student_PlaceholderCapacity")}
                      editable={!hasActiveEvent}
                    />
                  </Field>
                </View>
              </View>

              {/* 2. Tarih, Saat & Konum */}
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <View style={styles.stepBadge}>
                    <Text style={styles.stepBadgeText}>2</Text>
                  </View>
                  <View style={styles.sectionHeaderText}>
                    <Text style={styles.sectionTitle}>
                      {t("Student_TimeAndLocation")}
                    </Text>
                    <Text style={styles.sectionDesc}>
                      {t("Student_TimeAndLocationDescription")}
                    </Text>
                  </View>
                </View>

                <View style={isTablet ? styles.twoColRow : styles.oneColStack}>
                  <Field
                    label={t("Student_Date")}
                    required
                    style={isTablet ? styles.colFlex : undefined}
                  >
                    <Pressable
                      disabled={hasActiveEvent}
                      onPress={() => setPickerMode("date")}
                      style={styles.selectBox}
                    >
                      <Text
                        style={[
                          styles.selectText,
                          !eventDate && styles.placeholder,
                        ]}
                      >
                        {eventDate
                          ? formatDate(eventDate.toISOString(), i18n.language)
                          : t("Student_Date")}
                      </Text>
                      <Ionicons
                        name="calendar-outline"
                        size={18}
                        color={Colors.brand[600]}
                      />
                    </Pressable>
                  </Field>

                  <Field
                    label={t("Student_Time")}
                    required
                    style={isTablet ? styles.colFlex : undefined}
                  >
                    <Pressable
                      disabled={hasActiveEvent}
                      onPress={() => setPickerMode("time")}
                      style={styles.selectBox}
                    >
                      <Text
                        style={[
                          styles.selectText,
                          !eventDate && styles.placeholder,
                        ]}
                      >
                        {eventDate
                          ? eventDate.toLocaleTimeString(
                              localeOf(i18n.language),
                              {
                                hour: "2-digit",
                                minute: "2-digit",
                              },
                            )
                          : t("Student_Time")}
                      </Text>
                      <Ionicons
                        name="time-outline"
                        size={18}
                        color={Colors.brand[600]}
                      />
                    </Pressable>
                  </Field>
                </View>

                {pickerMode ? (
                  <View style={styles.pickerContainer}>
                    <DateTimePicker
                      value={eventDate ?? defaultPickerDate}
                      mode={pickerMode}
                      minimumDate={
                        pickerMode === "date" ? defaultPickerDate : undefined
                      }
                      display={Platform.OS === "ios" ? "spinner" : "default"}
                      onChange={handleDateChange}
                    />
                    {Platform.OS === "ios" ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onPress={() => setPickerMode(null)}
                      >
                        {t("Admin_Close")}
                      </Button>
                    ) : null}
                  </View>
                ) : null}

                <Field label={t("Student_FieldLocation")} required>
                  <Input
                    value={location}
                    onChangeText={setLocation}
                    placeholder={t("Student_LocationPlaceholder")}
                    editable={!hasActiveEvent}
                  />
                </Field>
              </View>

              {/* 3. Katılım & Görsel */}
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <View style={styles.stepBadge}>
                    <Text style={styles.stepBadgeText}>3</Text>
                  </View>
                  <View style={styles.sectionHeaderText}>
                    <Text style={styles.sectionTitle}>
                      {t("Student_AttendanceDetails")}
                    </Text>
                    <Text style={styles.sectionDesc}>
                      {t("Student_AttendanceDetailsDescription")}
                    </Text>
                  </View>
                </View>

                <View style={isTablet ? styles.twoColRow : styles.oneColStack}>
                  <Field
                    label={t("Student_MinimumGrade")}
                    style={isTablet ? styles.colFlex : undefined}
                  >
                    <Pressable
                      disabled={hasActiveEvent}
                      onPress={() => setSelectionModal("minGrade")}
                      style={styles.selectBox}
                    >
                      <Text style={styles.selectText}>
                        {minGrade !== null && gradeLabelKey(minGrade)
                          ? t(gradeLabelKey(minGrade)!)
                          : t("Student_NoRestriction")}
                      </Text>
                      <Ionicons
                        name="chevron-down"
                        size={16}
                        color={Colors.ink[400]}
                      />
                    </Pressable>
                  </Field>

                  <Field
                    label={t("Student_MaximumGrade")}
                    style={isTablet ? styles.colFlex : undefined}
                  >
                    <Pressable
                      disabled={hasActiveEvent}
                      onPress={() => setSelectionModal("maxGrade")}
                      style={styles.selectBox}
                    >
                      <Text style={styles.selectText}>
                        {maxGrade !== null && gradeLabelKey(maxGrade)
                          ? t(gradeLabelKey(maxGrade)!)
                          : t("Student_NoRestriction")}
                      </Text>
                      <Ionicons
                        name="chevron-down"
                        size={16}
                        color={Colors.ink[400]}
                      />
                    </Pressable>
                  </Field>
                </View>

                <Field
                  label={`${t("Student_FieldImage")} (${t("Student_Optional")})`}
                  hint={t("UI_ImageHint")}
                >
                  {imageUri ? (
                    <View style={styles.imagePreviewWrap}>
                      <Image
                        source={{ uri: imageUri }}
                        contentFit="cover"
                        style={styles.imagePreview}
                      />
                      <Button
                        variant="dangerSoft"
                        size="sm"
                        onPress={() => {
                          setImageUri(null);
                        }}
                      >
                        {t("UI_RemoveImage")}
                      </Button>
                    </View>
                  ) : (
                    <Pressable
                      disabled={hasActiveEvent}
                      onPress={pickImage}
                      style={styles.uploadBox}
                    >
                      <Ionicons
                        name="image-outline"
                        size={26}
                        color={Colors.brand[600]}
                      />
                      <Text style={styles.uploadText}>
                        {t("Student_ChooseFile")}
                      </Text>
                    </Pressable>
                  )}
                </Field>
              </View>
            </View>

            {/* Sağ / Alt Önizleme ve Yayınlama Alanı */}
            <View style={isTablet ? styles.asideColumn : styles.phoneStack}>
              <View style={styles.previewWrap}>
                <Text style={styles.previewLabel}>{t("UI_Preview")}</Text>
                <EventCard event={previewEvent} onPress={() => {}} />
              </View>

              {error ? <Alert>{error}</Alert> : null}

              <View style={styles.actionsStack}>
                <Button
                  size="lg"
                  fullWidth
                  loading={submitting}
                  disabled={hasActiveEvent}
                  onPress={handleSubmit}
                >
                  <Ionicons name="send-outline" size={16} color={Colors.white} />
                  <Text style={styles.publishBtnText}>
                    {submitting
                      ? t("Student_Creating")
                      : t("Student_PublishEvent")}
                  </Text>
                </Button>

                <Button
                  variant="secondary"
                  size="lg"
                  fullWidth
                  onPress={() => router.replace("/(tabs)")}
                >
                  {t("Student_CancelBtn")}
                </Button>
              </View>

              <Alert tone="info">{t("UI_ApprovalNotice")}</Alert>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <SelectionModal
        open={selectionModal !== null}
        title={
          selectionModal === "category"
            ? t("Student_SelectCategory")
            : selectionModal === "minGrade"
              ? t("Student_MinimumGrade")
              : t("Student_MaximumGrade")
        }
        items={selectionModal === "category" ? categoryItems : gradeItems}
        selectedId={
          selectionModal === "category"
            ? categoryId
            : selectionModal === "minGrade"
              ? (minGrade ?? "none")
              : (maxGrade ?? "none")
        }
        searchable={selectionModal === "category"}
        onClose={() => setSelectionModal(null)}
        onSelect={(item) => {
          if (selectionModal === "category") {
            setCategoryId(String(item.id));
          } else if (selectionModal === "minGrade") {
            setMinGrade(item.id === "none" ? null : Number(item.id));
          } else if (selectionModal === "maxGrade") {
            setMaxGrade(item.id === "none" ? null : Number(item.id));
          }
          setSelectionModal(null);
        }}
      />
    </SafeAreaView>
  );
}

export default function CreateEventScreen() {
  return <CreateEventContent />;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.ink[50],
  },
  flex: {
    flex: 1,
  },
  centerLoading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.ink[50],
  },
  twoColRow: {
    flexDirection: "row",
    gap: 12,
  },
  oneColStack: {
    gap: 14,
  },
  colFlex: {
    flex: 1,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
  },
  backLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.ink[700],
  },
  scrollContent: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    padding: 16,
    paddingBottom: 48,
    gap: 16,
  },
  scrollContentTabs: {
    paddingBottom: 112,
  },
  scrollContentTablet: {
    maxWidth: Layout.maxContentWidth,
    paddingHorizontal: 24,
  },
  tabletGrid: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 24,
  },
  phoneStack: {
    gap: 16,
  },
  formColumn: {
    flex: 7,
    gap: 16,
    minWidth: 0,
  },
  asideColumn: {
    flex: 5,
    gap: 16,
    minWidth: 0,
  },
  headerBlock: {
    gap: 6,
  },
  title: {
    fontFamily: Fonts.displayExtraBold,
    fontSize: 26,
    fontWeight: "800",
    color: Colors.ink[900],
  },
  subtitle: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.ink[500],
  },
  sectionCard: {
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    padding: 16,
    gap: 14,
    ...Shadows.card,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: Radii.sm,
    backgroundColor: Colors.brand[600],
    alignItems: "center",
    justifyContent: "center",
    ...Shadows.glow,
  },
  stepBadgeText: {
    fontFamily: Fonts.displayBold,
    fontSize: 12,
    fontWeight: "700",
    color: Colors.white,
  },
  sectionHeaderText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  sectionTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 17,
    fontWeight: "700",
    color: Colors.ink[900],
  },
  sectionDesc: {
    fontFamily: Fonts.sans,
    fontSize: 12.5,
    color: Colors.ink[500],
  },
  previewWrap: {
    gap: 8,
  },
  previewLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    color: Colors.ink[500],
  },
  actionsStack: {
    gap: 10,
  },
  publishBtnText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 15,
    fontWeight: "600",
    color: Colors.white,
  },
  selectBox: {
    height: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    backgroundColor: Colors.white,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    ...Shadows.card,
  },
  selectText: {
    flex: 1,
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.ink[900],
  },
  placeholder: {
    color: Colors.ink[400],
  },
  uploadBox: {
    height: 110,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: Colors.brand[300],
    backgroundColor: Colors.brand[50],
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  uploadText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.brand[700],
  },
  imagePreviewWrap: {
    gap: 10,
  },
  imagePreview: {
    width: "100%",
    height: 170,
    borderRadius: Radii.md,
  },
  pickerContainer: {
    backgroundColor: Colors.ink[50],
    borderRadius: Radii.md,
    padding: 10,
    gap: 8,
  },
});
