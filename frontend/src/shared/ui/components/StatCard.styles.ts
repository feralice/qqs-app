import { StyleSheet } from "react-native";

import { theme } from "../theme";

export const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    gap: theme.spacing.xs,
    padding: theme.spacing.md,
    ...theme.shadow.card,
  },
  topRow: { alignItems: "center", flexDirection: "row", gap: theme.spacing.sm, justifyContent: "space-between" },
  title: { color: theme.colors.textMuted, flexShrink: 1, fontFamily: theme.fonts.semibold, fontSize: theme.font.sm },
  value: { fontFamily: theme.fonts.display, fontSize: theme.font.display },
  placeholder: { backgroundColor: theme.colors.surfaceAlt, borderRadius: theme.radius.sm, height: 32, width: 48 },
  subtitle: { color: theme.colors.textSubtle, fontFamily: theme.fonts.regular, fontSize: theme.font.xs },
});
