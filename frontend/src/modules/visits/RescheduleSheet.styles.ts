import { StyleSheet } from "react-native";

import { theme } from "../../shared/ui/theme";

export const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.sm },
  chip: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: theme.size.touch,
    paddingHorizontal: theme.spacing.lg,
  },
  chipSelected: { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.primary },
  chipText: { color: theme.colors.text, fontFamily: theme.fonts.regular, fontSize: theme.font.md },
  chipTextSelected: { color: theme.colors.primary, fontFamily: theme.fonts.semibold },
});
