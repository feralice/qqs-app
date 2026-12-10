import { StyleSheet } from "react-native";

import { theme } from "../theme";

export const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    borderRadius: theme.radius.md,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: theme.size.touch,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  compact: { minHeight: 40, paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm },
  fullWidth: { alignSelf: "stretch" },
  inline: { alignSelf: "flex-start" },
  primary: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  secondary: { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderStrong },
  ghost: { backgroundColor: "transparent", borderColor: "transparent" },
  danger: { backgroundColor: theme.colors.surface, borderColor: theme.colors.dangerSoft },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.8 },
  content: { alignItems: "center", flexDirection: "row", gap: theme.spacing.sm, maxWidth: "100%" },
  label: { flexShrink: 1, fontFamily: theme.fonts.semibold, fontSize: theme.font.lg },
});
