import { StyleSheet } from "react-native";

import { theme } from "../theme";

export const PLACEHOLDER_COLOR = theme.colors.textSubtle;

export const styles = StyleSheet.create({
  wrapper: { gap: theme.spacing.xs },
  label: { color: theme.colors.text, fontFamily: theme.fonts.semibold, fontSize: theme.font.md },
  optional: { color: theme.colors.textSubtle, fontFamily: theme.fonts.regular },
  inputRow: {
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: theme.size.touch,
    paddingHorizontal: theme.spacing.md,
  },
  inputFocused: { borderColor: theme.colors.primary },
  inputError: { borderColor: theme.colors.danger },
  inputDisabled: { backgroundColor: theme.colors.surfaceAlt },
  icon: { marginRight: theme.spacing.sm },
  input: {
    color: theme.colors.text,
    flex: 1,
    fontFamily: theme.fonts.regular,
    fontSize: theme.font.lg,
    minHeight: theme.size.touch - 2,
    minWidth: 0,
    paddingVertical: theme.spacing.sm,
  },
  toggle: { alignItems: "center", height: theme.size.touch - 2, justifyContent: "center", width: 40 },
  hint: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.sm },
  error: { color: theme.colors.danger, fontFamily: theme.fonts.semibold, fontSize: theme.font.sm },
});
