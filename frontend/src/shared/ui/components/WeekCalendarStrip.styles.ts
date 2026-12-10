import { StyleSheet } from "react-native";
import { theme } from "../theme";

export const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: theme.spacing.sm,
  },
  monthTitle: {
    fontSize: theme.font.lg,
    fontFamily: theme.fonts.semibold,
    color: theme.colors.text,
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
  },
  navButton: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceAlt,
  },
  todayButton: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.primarySoft,
  },
  todayText: {
    fontSize: theme.font.sm,
    fontFamily: theme.fonts.semibold,
    color: theme.colors.primary,
  },
  daysRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dayCol: {
    flex: 1,
    alignItems: "center",
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xxs,
    borderRadius: theme.radius.sm,
    marginHorizontal: 2,
  },
  dayColSelected: {
    backgroundColor: theme.colors.primary,
  },
  dayColToday: {
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  dayOfWeek: {
    fontSize: theme.font.xs,
    fontFamily: theme.fonts.semibold,
    color: theme.colors.textMuted,
    textTransform: "uppercase",
    marginBottom: theme.spacing.xs,
  },
  dayOfWeekSelected: {
    color: theme.colors.white,
  },
  dayNumber: {
    fontSize: theme.font.lg,
    fontFamily: theme.fonts.semibold,
    color: theme.colors.text,
  },
  dayNumberSelected: {
    color: theme.colors.white,
  },
  countBadge: {
    position: "absolute",
    top: 2,
    right: 2,
    backgroundColor: theme.colors.text,
    borderRadius: theme.radius.sm,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  countBadgeSelected: {
    backgroundColor: theme.colors.white,
  },
  countText: {
    fontSize: theme.font.xs,
    fontFamily: theme.fonts.semibold,
    color: theme.colors.white,
  },
  countTextSelected: {
    color: theme.colors.primary,
  },
  monthNote: { color: theme.colors.textMuted, fontSize: theme.font.xs },
  monthGrid: { flexDirection: "row", flexWrap: "wrap", padding: theme.spacing.xs },
  monthDay: { alignItems: "center", borderRadius: theme.radius.sm, minWidth: "14.28%", paddingVertical: theme.spacing.sm },
  monthDaySelected: { backgroundColor: theme.colors.primary },
  monthDayText: { color: theme.colors.text, fontFamily: theme.fonts.semibold },
  monthDayTextSelected: { color: theme.colors.white },
  monthCount: { color: theme.colors.primary, fontSize: theme.font.xs },
  monthCountSelected: { color: theme.colors.white },
});
