import { StyleSheet } from "react-native";

import { theme } from "../../shared/ui/theme";

export const styles = StyleSheet.create({
  list: { gap: theme.spacing.sm },
  item: {
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: theme.spacing.md,
    minHeight: 56,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  itemSelected: { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.primary },
  info: { alignItems: "flex-start", flex: 1, gap: theme.spacing.xs, minWidth: 0 },
  name: { color: theme.colors.text, fontFamily: theme.fonts.semibold, fontSize: theme.font.md },
  checkbox: {
    alignItems: "center",
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius.sm / 2,
    borderWidth: 2,
    height: 24,
    justifyContent: "center",
    width: 24,
  },
  checkboxSelected: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
});
