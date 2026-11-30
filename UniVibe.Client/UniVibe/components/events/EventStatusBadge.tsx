import React from "react";
import { useTranslation } from "react-i18next";
import type { StyleProp, ViewStyle } from "react-native";
import { effectiveEventStatus, eventStatusMeta } from "../../utils/eventStatus";
import Badge from "../ui/Badge";

interface EventStatusBadgeProps {
  status?: string | number | null;
  isDeleted?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function EventStatusBadge({
  status,
  isDeleted,
  style,
}: EventStatusBadgeProps) {
  const { t } = useTranslation();
  const { labelKey, tone } = eventStatusMeta(
    effectiveEventStatus({ status, isDeleted }),
  );

  return (
    <Badge tone={tone} style={style}>
      {t(labelKey)}
    </Badge>
  );
}
