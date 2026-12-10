import { StyleSheet } from "react-native";

import { theme } from "../theme";

export const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: theme.radius.pill,
    flexDirection: "row",
    flexShrink: 0,
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs + 1,
  },
  dot: { borderRadius: theme.radius.pill, height: 6, width: 6 },
  text: { fontFamily: theme.fonts.semibold, fontSize: theme.font.sm },
});
