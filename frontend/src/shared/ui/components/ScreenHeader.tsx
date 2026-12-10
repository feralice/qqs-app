import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { theme } from "../theme";
import type { IconName } from "./Button";
import { styles } from "./ScreenHeader.styles";

export type HeaderAction = { label: string; icon: IconName; onPress: () => void; disabled?: boolean };

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  backLabel = "Voltar",
  action,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  action?: HeaderAction;
}) {
  return (
    <View style={styles.container}>
      {onBack && (
        <Pressable accessibilityRole="button" accessibilityLabel={backLabel} hitSlop={8} onPress={onBack} style={styles.back}>
          <Ionicons name="arrow-back" size={22} color={theme.colors.text} />
        </Pressable>
      )}
      <View style={styles.titles}>
        <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>{title}</Text>
        {subtitle && <Text numberOfLines={2} style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {action && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.label}
          disabled={action.disabled}
          onPress={action.onPress}
          style={({ pressed }) => [styles.action, pressed && styles.actionPressed, action.disabled && styles.actionDisabled]}
        >
          <Ionicons name={action.icon} size={18} color={theme.colors.white} />
          <Text numberOfLines={1} style={styles.actionText}>{action.label}</Text>
        </Pressable>
      )}
    </View>
  );
}
