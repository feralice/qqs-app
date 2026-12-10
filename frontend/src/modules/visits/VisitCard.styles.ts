import { StyleSheet } from "react-native";

import { theme } from "../../shared/ui/theme";

export const styles = StyleSheet.create({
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
  pressed: { backgroundColor: theme.colors.surfaceAlt },
  time: {
    alignItems: "center",
    alignSelf: "stretch",
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    justifyContent: "center",
    minWidth: 64,
    paddingHorizontal: theme.spacing.sm,
  },
  timeActive: { backgroundColor: theme.colors.accentSoft },
  timeText: { color: theme.colors.primary, fontFamily: theme.fonts.display, fontSize: theme.font.lg },
  timeTextActive: { color: theme.colors.accent },
  body: { flex: 1, gap: theme.spacing.xs, minWidth: 0 },
  client: { color: theme.colors.text, fontFamily: theme.fonts.display, fontSize: theme.font.lg },
  infoRow: { alignItems: "center", flexDirection: "row", gap: theme.spacing.xs },
  meta: { color: theme.colors.textMuted, flexShrink: 1, fontFamily: theme.fonts.regular, fontSize: theme.font.sm },
  badges: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.xs, marginTop: theme.spacing.xs },
});
