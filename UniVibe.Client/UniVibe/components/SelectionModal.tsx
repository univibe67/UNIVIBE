import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Colors, Fonts, Radii } from "../constants/theme";
import type { ItemModel } from "../types/auth.types";
import { SearchInput } from "./ui/Field";
import Modal from "./ui/Modal";

interface SelectionModalProps {
  open: boolean;
  title: string;
  items: ItemModel[];
  selectedId?: string | number | null;
  searchable?: boolean;
  onSelect: (item: ItemModel) => void;
  onClose: () => void;
}

export function SelectionModal({
  open,
  title,
  items,
  selectedId,
  searchable = true,
  onSelect,
  onClose,
}: SelectionModalProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => item.name.toLowerCase().includes(q));
  }, [items, query]);

  const handleClose = () => {
    setQuery("");
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose} title={title} size="md">
      {searchable && items.length > 6 ? (
        <View style={styles.searchWrap}>
          <SearchInput
            value={query}
            onChangeText={setQuery}
            placeholder={t("UI_Search")}
          />
        </View>
      ) : null}

      <View style={styles.list}>
        {filtered.length === 0 ? (
          <Text style={styles.emptyText}>{t("UI_NoResults")}</Text>
        ) : (
          filtered.map((item) => {
            const active =
              selectedId !== undefined &&
              selectedId !== null &&
              String(item.id) === String(selectedId);

            return (
              <Pressable
                key={String(item.id)}
                onPress={() => {
                  setQuery("");
                  onSelect(item);
                }}
                style={({ pressed }) => [
                  styles.item,
                  active && styles.itemActive,
                  pressed && !active && styles.itemPressed,
                ]}
              >
                <Text
                  style={[styles.itemText, active && styles.itemTextActive]}
                >
                  {item.name}
                </Text>
                {active ? (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={Colors.brand[600]}
                  />
                ) : null}
              </Pressable>
            );
          })
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    marginBottom: 12,
  },
  list: {
    gap: 6,
  },
  emptyText: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.ink[500],
    textAlign: "center",
    paddingVertical: 24,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.ink[200],
    backgroundColor: Colors.white,
  },
  itemActive: {
    borderColor: Colors.brand[500],
    backgroundColor: Colors.brand[50],
  },
  itemPressed: {
    backgroundColor: Colors.ink[50],
  },
  itemText: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
    color: Colors.ink[800],
  },
  itemTextActive: {
    fontFamily: Fonts.sansSemiBold,
    color: Colors.brand[800],
  },
});
