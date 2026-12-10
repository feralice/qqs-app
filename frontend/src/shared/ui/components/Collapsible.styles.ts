import { StyleSheet } from "react-native";

import { theme } from "../theme";

export const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: theme.spacing.sm,
    minHeight: 56,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  headerText: { flex: 1, gap: theme.spacing.xxs },
  title: { color: theme.colors.text, fontFamily: theme.fonts.display, fontSize: theme.font.lg },
  summary: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.sm },
  body: {
    borderTopColor: theme.colors.border,
    borderTopWidth: 1,
    gap: theme.spacing.lg,
    padding: theme.spacing.lg,
  },
});
