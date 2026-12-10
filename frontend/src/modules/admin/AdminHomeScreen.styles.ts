import { StyleSheet } from "react-native";

import { theme } from "../../shared/ui/theme";

export const styles = StyleSheet.create({
  greeting: { gap: theme.spacing.xxs },
  title: { color: theme.colors.text, fontFamily: theme.fonts.display, fontSize: theme.font.display },
  subtitle: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.md },
  shortcut: {
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    gap: theme.spacing.sm,
    minHeight: 56,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  shortcutPressed: { backgroundColor: theme.colors.surfaceAlt },
  shortcutIcon: {
    alignItems: "center",
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.sm,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  shortcutLabel: { color: theme.colors.text, flex: 1, fontFamily: theme.fonts.semibold, fontSize: theme.font.md },
});
