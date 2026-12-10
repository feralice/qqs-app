import { StyleSheet } from "react-native";

import { theme } from "../../shared/ui/theme";

export const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { alignSelf: "center", paddingBottom: 104, paddingTop: theme.spacing.lg, width: "100%" },
  header: { gap: theme.spacing.lg, marginBottom: theme.spacing.lg },
  title: { color: theme.colors.text, fontFamily: theme.fonts.display, fontSize: theme.font.display },
  subtitle: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.md },
  listHeader: { alignItems: "center", flexDirection: "row", gap: theme.spacing.sm, justifyContent: "space-between" },
  listTitle: { color: theme.colors.text, flexShrink: 1, fontFamily: theme.fonts.display, fontSize: theme.font.lg },
  listCount: { color: theme.colors.textMuted, fontFamily: theme.fonts.semibold, fontSize: theme.font.md },
  separator: { height: theme.spacing.md },
  fab: {
    alignItems: "center",
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
    bottom: theme.spacing.lg,
    flexDirection: "row",
    gap: theme.spacing.xs,
    height: theme.size.fab,
    paddingHorizontal: theme.spacing.xl,
    position: "absolute",
    right: theme.spacing.lg,
    ...theme.shadow.card,
  },
  fabPressed: { backgroundColor: theme.colors.primaryDark },
  fabText: { color: theme.colors.white, fontFamily: theme.fonts.semibold, fontSize: theme.font.lg },
});
