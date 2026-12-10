import { StyleSheet } from "react-native";

import { theme } from "../theme";

export const styles = StyleSheet.create({
  wrap: { gap: theme.spacing.xs },
  label: { color: theme.colors.text, fontFamily: theme.fonts.semibold, fontSize: theme.font.md },
  field: {
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: theme.spacing.sm,
    minHeight: theme.size.touch,
    paddingHorizontal: theme.spacing.md,
  },
  fieldOpen: { borderColor: theme.colors.primary },
  value: { color: theme.colors.text, flex: 1, fontFamily: theme.fonts.regular, fontSize: theme.font.lg },
  calendar: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    gap: theme.spacing.sm,
    padding: theme.spacing.sm,
  },
  monthRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  nav: { alignItems: "center", height: theme.size.touch, justifyContent: "center", width: theme.size.touch },
  month: { color: theme.colors.text, fontFamily: theme.fonts.display, fontSize: theme.font.lg },
  week: { flexDirection: "row" },
  weekday: { flex: 1, color: theme.colors.textMuted, fontFamily: theme.fonts.semibold, fontSize: theme.font.sm, textAlign: "center" },
  cell: { alignItems: "center", flex: 1, height: 44, justifyContent: "center" },
  day: { alignItems: "center", borderRadius: theme.radius.pill, height: 38, justifyContent: "center", width: 38 },
  dayToday: { borderColor: theme.colors.primary, borderWidth: 1 },
  daySelected: { backgroundColor: theme.colors.primary },
  dayText: { color: theme.colors.text, fontFamily: theme.fonts.regular, fontSize: theme.font.md },
  dayTextSelected: { color: theme.colors.white, fontFamily: theme.fonts.semibold },
});
