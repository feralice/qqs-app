import { StyleSheet } from "react-native";

import { theme } from "../theme";

export const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: "center" },
  scrollContent: { alignItems: "center", paddingBottom: theme.spacing.xxl, paddingTop: theme.spacing.lg },
  content: { alignSelf: "center", gap: theme.spacing.lg, width: "100%" },
  footerBar: {
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderTopColor: theme.colors.border,
    borderTopWidth: 1,
    paddingVertical: theme.spacing.md,
  },
  footerInner: { gap: theme.spacing.sm, width: "100%" },
});
