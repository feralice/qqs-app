import { StyleSheet } from "react-native";
import { theme } from "../../shared/ui/theme";

export const styles = StyleSheet.create({
  timerCard: {
    backgroundColor: theme.colors.primarySoft,
    borderColor: theme.colors.primarySoft,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    marginTop: theme.spacing.lg,
    padding: theme.spacing.lg,
  },
  timerCardCompleted: {
    backgroundColor: theme.colors.accentSoft,
    borderColor: theme.colors.accentSoft,
  },
  timerHeaderRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  timerIconGroup: {
    alignItems: "center",
    flexDirection: "row",
    gap: theme.spacing.md,
  },
  iconCircle: {
    alignItems: "center",
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
    height: 34,
    justifyContent: "center",
    width: 34,
  },
  iconCircleCompleted: {
    backgroundColor: theme.colors.accent,
  },
  timerLabel: {
    color: theme.colors.text,
    fontSize: theme.font.md,
    fontWeight: "700",
  },
  timerSublabel: {
    color: theme.colors.textMuted,
    fontSize: theme.font.sm,
    marginTop: 1,
  },
  liveBadge: {
    alignItems: "center",
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    flexDirection: "row",
    gap: 5,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 3,
  },
  pulsingDot: {
    backgroundColor: theme.colors.success,
    borderRadius: theme.radius.pill,
    height: 7,
    width: 7,
  },
  liveText: {
    color: theme.colors.primary,
    fontSize: theme.font.xs,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  timeDisplayBox: {
    alignItems: "center",
    backgroundColor: theme.colors.white,
    borderColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    justifyContent: "center",
    marginTop: theme.spacing.md,
    paddingVertical: theme.spacing.md,
  },
  timeText: {
    color: theme.colors.primary,
    fontSize: theme.font.display,
    fontWeight: "800",
    letterSpacing: 1,
  },
  timeTextCompleted: {
    color: theme.colors.text,
  },
});
