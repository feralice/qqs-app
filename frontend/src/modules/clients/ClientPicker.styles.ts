import { StyleSheet } from "react-native";

import { theme } from "../../shared/ui/theme";

export const styles = StyleSheet.create({
  container: { gap: theme.spacing.sm },
  option: {
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: theme.spacing.sm,
    minHeight: 56,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  optionSelected: { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.primary },
  optionText: { flex: 1, gap: theme.spacing.xxs, minWidth: 0 },
  name: { color: theme.colors.text, fontFamily: theme.fonts.semibold, fontSize: theme.font.md },
  address: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.sm },
  hint: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.sm },
});
