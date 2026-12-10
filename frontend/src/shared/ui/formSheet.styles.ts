import { StyleSheet } from "react-native";

import { theme } from "./theme";

// Blocos numerados usados pelas folhas de agendamento e reagendamento.
export const formSheetStyles = StyleSheet.create({
  block: { gap: theme.spacing.sm },
  label: { color: theme.colors.text, fontFamily: theme.fonts.display, fontSize: theme.font.lg },
  help: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.md, lineHeight: 20 },
  row: { flexDirection: "row", gap: theme.spacing.md },
  halfCol: { flex: 1 },
});
