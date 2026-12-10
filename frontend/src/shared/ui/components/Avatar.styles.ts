import { StyleSheet } from "react-native";

import { theme } from "../theme";

export const styles = StyleSheet.create({
  circle: { alignItems: "center", backgroundColor: theme.colors.accentSoft, flexShrink: 0, justifyContent: "center" },
  inverted: { backgroundColor: theme.colors.onPrimaryGlass },
  image: { backgroundColor: theme.colors.surfaceAlt, flexShrink: 0 },
  text: { color: theme.colors.accent, fontFamily: theme.fonts.display },
  textInverted: { color: theme.colors.white },
});
