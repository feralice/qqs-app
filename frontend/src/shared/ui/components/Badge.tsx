import { Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { theme } from "../theme";
import { styles } from "./Badge.styles";

export type BadgeVariant = "info" | "success" | "warning" | "danger" | "neutral" | "accent";

export const badgeColors: Record<BadgeVariant, { fg: string; bg: string }> = {
  info: { fg: theme.colors.primary, bg: theme.colors.primarySoft },
  accent: { fg: theme.colors.accent, bg: theme.colors.accentSoft },
  success: { fg: theme.colors.success, bg: theme.colors.successSoft },
  warning: { fg: theme.colors.warning, bg: theme.colors.warningSoft },
  danger: { fg: theme.colors.danger, bg: theme.colors.dangerSoft },
  neutral: { fg: theme.colors.textMuted, bg: theme.colors.surfaceAlt },
};

export function Badge({
  label,
  variant = "info",
  iconName,
  showDot = false,
  style,
}: {
  label: string;
  variant?: BadgeVariant;
  iconName?: keyof typeof Ionicons.glyphMap;
  showDot?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { fg, bg } = badgeColors[variant];
  return (
    <View style={[styles.base, { backgroundColor: bg }, style]}>
      {showDot && <View style={[styles.dot, { backgroundColor: fg }]} />}
      {iconName && <Ionicons name={iconName} size={12} color={fg} />}
      <Text numberOfLines={1} style={[styles.text, { color: fg }]}>{label}</Text>
    </View>
  );
}
