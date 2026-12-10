import type { ReactNode } from "react";
import { Pressable, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { styles } from "./Card.styles";

export function Card({
  children,
  onPress,
  accessibilityLabel,
  style,
}: {
  children: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  if (!onPress) return <View style={[styles.card, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
    >
      {children}
    </Pressable>
  );
}

export function Section({
  title,
  step,
  description,
  action,
  children,
}: {
  title: string;
  step?: number;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          {step !== undefined && (
            <View style={styles.step}>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          )}
          <Text accessibilityRole="header" numberOfLines={2} style={styles.sectionTitle}>{title}</Text>
        </View>
        {action}
      </View>
      {description && <Text style={styles.sectionDescription}>{description}</Text>}
      {children}
    </View>
  );
}
