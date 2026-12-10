import { StyleSheet } from "react-native";

import { theme } from "../theme";

export const styles = StyleSheet.create({
  track: {
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    flexDirection: "row",
    gap: theme.spacing.xs,
    padding: theme.spacing.xs,
  },
  segment: {
    alignItems: "center",
    borderRadius: theme.radius.sm,
    flex: 1,
    justifyContent: "center",
    minHeight: 40,
    paddingHorizontal: theme.spacing.sm,
  },
  selected: { backgroundColor: theme.colors.surface, ...theme.shadow.card },
  label: { color: theme.colors.textMuted, fontFamily: theme.fonts.semibold, fontSize: theme.font.md },
  labelSelected: { color: theme.colors.primary },
});
