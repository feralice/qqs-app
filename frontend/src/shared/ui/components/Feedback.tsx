import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { theme } from "../theme";
import { badgeColors } from "./Badge";
import type { IconName } from "./Button";
import { styles } from "./Feedback.styles";

export function EmptyState({ icon, title, description }: { icon: IconName; title: string; description?: string }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={28} color={theme.colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {description && <Text style={styles.emptyDescription}>{description}</Text>}
    </View>
  );
}

export type BannerTone = "info" | "success" | "warning" | "danger";

const bannerIcons: Record<BannerTone, IconName> = {
  info: "cloud-upload-outline",
  success: "checkmark-circle-outline",
  warning: "alert-circle-outline",
  danger: "close-circle-outline",
};

export function Banner({
  tone = "info",
  message,
  icon,
  actionLabel,
  onAction,
}: {
  tone?: BannerTone;
  message: string;
  icon?: IconName;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { fg, bg } = badgeColors[tone];
  return (
    <View accessibilityRole="alert" style={[styles.banner, { backgroundColor: bg }]}>
      <Ionicons name={icon ?? bannerIcons[tone]} size={theme.size.icon} color={fg} />
      <Text style={styles.bannerText}>{message}</Text>
      {actionLabel && onAction && (
        <Pressable accessibilityRole="button" accessibilityLabel={actionLabel} hitSlop={8} onPress={onAction} style={styles.bannerAction}>
          <Text style={[styles.bannerActionText, { color: fg }]}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}
