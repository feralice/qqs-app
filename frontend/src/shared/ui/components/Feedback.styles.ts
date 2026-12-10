import { StyleSheet } from "react-native";

import { theme } from "../theme";

export const styles = StyleSheet.create({
  empty: { alignItems: "center", gap: theme.spacing.sm, paddingHorizontal: theme.spacing.xl, paddingVertical: theme.spacing.xxl },
  emptyIcon: {
    alignItems: "center",
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.pill,
    height: 64,
    justifyContent: "center",
    marginBottom: theme.spacing.xs,
    width: 64,
  },
  emptyTitle: { color: theme.colors.text, fontFamily: theme.fonts.display, fontSize: theme.font.lg, textAlign: "center" },
  emptyDescription: {
    color: theme.colors.textMuted,
    fontFamily: theme.fonts.regular,
    fontSize: theme.font.md,
    lineHeight: 20,
    textAlign: "center",
  },
  banner: {
    alignItems: "center",
    borderRadius: theme.radius.md,
    flexDirection: "row",
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  bannerText: { color: theme.colors.text, flex: 1, fontFamily: theme.fonts.regular, fontSize: theme.font.md, lineHeight: 20 },
  bannerAction: { justifyContent: "center", minHeight: 40, paddingHorizontal: theme.spacing.xs },
  bannerActionText: { fontFamily: theme.fonts.semibold, fontSize: theme.font.md },
});
