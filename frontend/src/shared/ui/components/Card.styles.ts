import { StyleSheet } from "react-native";

import { theme } from "../theme";

export const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
    ...theme.shadow.card,
  },
  pressed: { backgroundColor: theme.colors.surfaceAlt },
  section: { gap: theme.spacing.md },
  sectionHeader: { alignItems: "center", flexDirection: "row", gap: theme.spacing.sm, justifyContent: "space-between" },
  sectionTitleRow: { alignItems: "center", flexDirection: "row", flexShrink: 1, gap: theme.spacing.sm },
  step: {
    alignItems: "center",
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.pill,
    height: 24,
    justifyContent: "center",
    width: 24,
  },
  stepText: { color: theme.colors.primary, fontFamily: theme.fonts.display, fontSize: theme.font.sm },
  sectionTitle: { color: theme.colors.text, flexShrink: 1, fontFamily: theme.fonts.display, fontSize: theme.font.lg },
  sectionDescription: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.md, lineHeight: 20 },
});
