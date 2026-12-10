import { StyleSheet } from "react-native";

import { theme } from "../../shared/ui/theme";

export const styles = StyleSheet.create({
  container: { gap: theme.spacing.lg },
  header: { alignItems: "center", flexDirection: "row", gap: theme.spacing.sm, justifyContent: "space-between" },
  headerText: { flex: 1, gap: theme.spacing.xxs },
  title: { color: theme.colors.text, fontFamily: theme.fonts.display, fontSize: theme.font.xl },
  date: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.md },
  updated: { color: theme.colors.textSubtle, fontFamily: theme.fonts.regular, fontSize: theme.font.sm },
  alerts: { gap: theme.spacing.sm },
  alert: {
    alignItems: "center",
    backgroundColor: theme.colors.dangerSoft,
    borderRadius: theme.radius.md,
    flexDirection: "row",
    gap: theme.spacing.md,
    minHeight: 56,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  alertPressed: { opacity: 0.8 },
  alertIcon: {
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.pill,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  alertText: { color: theme.colors.text, flex: 1, fontFamily: theme.fonts.semibold, fontSize: theme.font.md, lineHeight: 20 },
  teamCard: { gap: 0, padding: 0 },
  teamRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: theme.spacing.md,
    minHeight: 60,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  teamRowDivider: { borderTopColor: theme.colors.border, borderTopWidth: 1 },
  teamInfo: { flex: 1, gap: theme.spacing.xxs, minWidth: 0 },
  teamName: { color: theme.colors.text, fontFamily: theme.fonts.semibold, fontSize: theme.font.md },
  teamMeta: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.sm },
  teamToggle: {
    alignItems: "center",
    borderTopColor: theme.colors.border,
    borderTopWidth: 1,
    justifyContent: "center",
    minHeight: 48,
  },
  teamToggleText: { color: theme.colors.primary, fontFamily: theme.fonts.semibold, fontSize: theme.font.md },
});
