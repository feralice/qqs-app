import { StyleSheet } from "react-native";

import { theme } from "../../shared/ui/theme";

export const styles = StyleSheet.create({
  dayHeader: { alignItems: "center", flexDirection: "row", gap: theme.spacing.sm, justifyContent: "space-between" },
  dayTitle: { color: theme.colors.text, flexShrink: 1, fontFamily: theme.fonts.display, fontSize: theme.font.lg },
  dayCount: { color: theme.colors.textMuted, fontFamily: theme.fonts.semibold, fontSize: theme.font.md },
  card: {
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    ...theme.shadow.card,
  },
  cardPressed: { backgroundColor: theme.colors.surfaceAlt },
  time: {
    alignItems: "center",
    alignSelf: "stretch",
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    justifyContent: "center",
    minWidth: 64,
    paddingHorizontal: theme.spacing.sm,
  },
  timeText: { color: theme.colors.primary, fontFamily: theme.fonts.display, fontSize: theme.font.lg },
  cardBody: { flex: 1, gap: theme.spacing.xs, minWidth: 0 },
  client: { color: theme.colors.text, fontFamily: theme.fonts.display, fontSize: theme.font.lg },
  address: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.sm },
  cardFooter: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.sm },
  systems: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.sm },
});
