import { StyleSheet } from "react-native";

import { theme } from "../../shared/ui/theme";

export const styles = StyleSheet.create({
  fill: { backgroundColor: theme.colors.background, flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: theme.spacing.xxl },
  hero: {
    alignItems: "center",
    backgroundColor: theme.colors.primaryDark,
    overflow: "hidden",
    paddingBottom: 72,
  },
  heroInner: { gap: theme.spacing.sm, width: "100%" },
  heroTitle: {
    color: theme.colors.white,
    fontFamily: theme.fonts.display,
    fontSize: theme.font.display,
    marginTop: theme.spacing.xl,
  },
  heroSubtitle: { color: theme.colors.onPrimaryMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.md, lineHeight: 20 },
  cardWrap: { alignSelf: "center", gap: theme.spacing.lg, marginTop: -48, width: "100%" },
  card: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    gap: theme.spacing.lg,
    padding: theme.spacing.xl,
    ...theme.shadow.card,
  },
  footer: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.xs, justifyContent: "center" },
  footerText: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.md },
  footerLink: { justifyContent: "center", minHeight: 44, paddingHorizontal: theme.spacing.xs },
  footerLinkText: { color: theme.colors.primary, fontFamily: theme.fonts.semibold, fontSize: theme.font.md },
});
