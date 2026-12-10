import { StyleSheet } from "react-native";

import { theme } from "../theme";

export const styles = StyleSheet.create({
  container: { alignItems: "center", flexDirection: "row", gap: theme.spacing.md },
  back: {
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  titles: { flex: 1, gap: theme.spacing.xxs, minWidth: 0 },
  title: { color: theme.colors.text, fontFamily: theme.fonts.display, fontSize: theme.font.display - 4 },
  subtitle: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.md },
  action: {
    alignItems: "center",
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    flexDirection: "row",
    flexShrink: 0,
    gap: theme.spacing.xs,
    minHeight: 44,
    paddingHorizontal: theme.spacing.md,
  },
  actionPressed: { backgroundColor: theme.colors.primaryDark },
  actionDisabled: { opacity: 0.5 },
  actionText: { color: theme.colors.white, fontFamily: theme.fonts.semibold, fontSize: theme.font.md },
});
