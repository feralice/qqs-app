import { StyleSheet } from "react-native";

import { theme } from "../../shared/ui/theme";

export const styles = StyleSheet.create({
  screen: { backgroundColor: theme.colors.background, flex: 1 },
  header: {
    alignItems: "center",
    backgroundColor: theme.colors.primaryDark,
    overflow: "hidden",
    paddingBottom: theme.spacing.lg,
  },
  headerRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: theme.spacing.md,
    justifyContent: "space-between",
    width: "100%",
  },
  avatarButton: { borderRadius: theme.radius.pill },
  content: { flex: 1 },
  welcomeBox: { padding: theme.spacing.xl },
  title: { color: theme.colors.text, fontFamily: theme.fonts.display, fontSize: theme.font.display },
  description: {
    color: theme.colors.textMuted,
    fontFamily: theme.fonts.regular,
    fontSize: theme.font.lg,
    lineHeight: 22,
    marginTop: theme.spacing.sm,
  },
  accountRow: { alignItems: "center", flexDirection: "row", gap: theme.spacing.md },
  accountText: { flex: 1, gap: theme.spacing.xxs },
  accountName: { color: theme.colors.text, fontFamily: theme.fonts.display, fontSize: theme.font.lg },
  roleRow: { alignItems: "center", flexDirection: "row", gap: theme.spacing.xs },
  accountRole: { color: theme.colors.textMuted, fontFamily: theme.fonts.semibold, fontSize: theme.font.md },
});
