import { StyleSheet } from "react-native";

import { theme } from "../theme";

export const styles = StyleSheet.create({
  mark: { alignItems: "center", backgroundColor: theme.colors.white, justifyContent: "center" },
  row: { alignItems: "center", flexDirection: "row", flexShrink: 1, gap: theme.spacing.md },
  copy: { flexShrink: 1 },
  name: { color: theme.colors.white, fontFamily: theme.fonts.display, fontSize: theme.font.xl, letterSpacing: 1 },
  subtitle: { color: theme.colors.onPrimaryMuted, fontFamily: theme.fonts.regular, fontSize: theme.font.sm },
  decoration: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  bubble: { borderRadius: theme.radius.pill, position: "absolute" },
  bubbleLarge: { backgroundColor: theme.colors.decoration, height: 220, right: -70, top: -110, width: 220 },
  bubbleSmall: { backgroundColor: theme.colors.decorationSoft, height: 120, right: 90, top: -60, width: 120 },
  bubbleTiny: { backgroundColor: theme.colors.decorationSoft, bottom: -30, height: 70, left: -20, width: 70 },
});
