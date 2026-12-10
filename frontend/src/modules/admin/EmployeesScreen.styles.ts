import { StyleSheet } from "react-native";

import { theme } from "../../shared/ui/theme";

export const styles = StyleSheet.create({
  loading: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.md, textAlign: "center" },
  row: { alignItems: "center", flexDirection: "row", gap: theme.spacing.md },
  info: { flex: 1, gap: theme.spacing.xxs, minWidth: 0 },
  name: { color: theme.colors.text, fontFamily: theme.fonts.display, fontSize: theme.font.lg },
  email: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.md, lineHeight: 20 },
  sheetActions: { gap: theme.spacing.md },
});
