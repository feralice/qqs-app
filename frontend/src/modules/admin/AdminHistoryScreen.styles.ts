import { StyleSheet } from "react-native";

import { theme } from "../../shared/ui/theme";

export const styles = StyleSheet.create({
  row: { alignItems: "center", flexDirection: "row", gap: theme.spacing.md },
  halfCol: { flex: 1 },
  info: { flex: 1, gap: theme.spacing.xxs, minWidth: 0 },
  heading: { color: theme.colors.text, fontFamily: theme.fonts.display, fontSize: theme.font.lg },
  muted: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.md },
});
