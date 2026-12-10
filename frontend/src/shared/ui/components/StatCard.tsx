import { Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { theme } from "../theme";
import { styles } from "./StatCard.styles";

export function StatCard({
  title,
  value,
  subtitle,
  iconName,
  accentColor = theme.colors.primary,
  loading = false,
  style,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  iconName: keyof typeof Ionicons.glyphMap;
  accentColor?: string;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View accessible accessibilityLabel={`${title}: ${loading ? "carregando" : value}`} style={[styles.card, style]}>
      <View style={styles.topRow}>
        <Text numberOfLines={1} style={styles.title}>{title}</Text>
        <Ionicons name={iconName} size={theme.size.iconSm} color={accentColor} />
      </View>
      {loading ? (
        <View testID="stat-placeholder" style={styles.placeholder} />
      ) : (
        <Text maxFontSizeMultiplier={1.3} style={[styles.value, { color: accentColor }]}>{value}</Text>
      )}
      {subtitle && <Text numberOfLines={1} style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}
