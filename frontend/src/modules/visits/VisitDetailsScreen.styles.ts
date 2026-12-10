import { StyleSheet } from "react-native";

import { theme } from "../../shared/ui/theme";

export const styles = StyleSheet.create({
  header: { gap: theme.spacing.xs },
  title: { color: theme.colors.text, fontFamily: theme.fonts.display, fontSize: theme.font.display },
  address: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.md },
  badges: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.xs, marginTop: theme.spacing.xs },
  systemRow: {
    alignItems: "center",
    borderBottomColor: theme.colors.border,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.md,
  },
  systemRowLast: { borderBottomWidth: 0 },
  systemDot: { backgroundColor: theme.colors.primary, borderRadius: theme.radius.pill, height: 8, width: 8 },
  systemDotCompleted: { backgroundColor: theme.colors.success },
  system: { color: theme.colors.text, flex: 1, fontFamily: theme.fonts.regular, fontSize: theme.font.md },
});
