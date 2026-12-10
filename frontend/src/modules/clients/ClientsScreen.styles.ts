import { StyleSheet } from "react-native";

import { theme } from "../../shared/ui/theme";

export const styles = StyleSheet.create({
  loading: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.md, textAlign: "center" },
  header: { alignItems: "flex-start", flexDirection: "row", gap: theme.spacing.md },
  photo: { backgroundColor: theme.colors.surfaceAlt, borderRadius: theme.radius.pill, height: 48, width: 48 },
  headerText: { flex: 1, gap: theme.spacing.xs, minWidth: 0 },
  name: { color: theme.colors.text, fontFamily: theme.fonts.display, fontSize: theme.font.lg },
  addressRow: { alignItems: "center", flexDirection: "row", gap: theme.spacing.xs },
  address: { color: theme.colors.textMuted, flex: 1, fontFamily: theme.fonts.regular, fontSize: theme.font.sm },
  stock: { backgroundColor: theme.colors.accentSoft, borderRadius: theme.radius.md, gap: theme.spacing.sm, padding: theme.spacing.md },
  stockHeader: { alignItems: "center", flexDirection: "row", gap: theme.spacing.sm },
  stockTitle: { color: theme.colors.text, flex: 1, fontFamily: theme.fonts.display, fontSize: theme.font.md },
  systems: { color: theme.colors.textMuted, fontFamily: theme.fonts.semibold, fontSize: theme.font.sm },
  stockEmpty: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.md },
  stockRow: { alignItems: "center", flexDirection: "row", gap: theme.spacing.md, justifyContent: "space-between" },
  productName: { color: theme.colors.text, flex: 1, fontFamily: theme.fonts.regular, fontSize: theme.font.md },
  productLiters: { color: theme.colors.accent, fontFamily: theme.fonts.display, fontSize: theme.font.md },
  stockMore: { color: theme.colors.textMuted, fontFamily: theme.fonts.semibold, fontSize: theme.font.sm },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.sm },
  action: { flexBasis: 140, flexGrow: 1 },
});
