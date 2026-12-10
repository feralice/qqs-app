import { StyleSheet } from "react-native";

import { theme } from "../theme";

export const styles = StyleSheet.create({
  backdrop: { backgroundColor: theme.colors.overlay, flex: 1, justifyContent: "flex-end" },
  dismissArea: { flex: 1 },
  sheet: {
    alignSelf: "center",
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    maxHeight: "92%",
    paddingTop: theme.spacing.sm,
    width: "100%",
  },
  handle: {
    alignSelf: "center",
    backgroundColor: theme.colors.borderStrong,
    borderRadius: theme.radius.pill,
    height: 4,
    marginBottom: theme.spacing.sm,
    width: 40,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.sm,
  },
  title: { color: theme.colors.text, flex: 1, fontFamily: theme.fonts.display, fontSize: theme.font.xl },
  close: { alignItems: "center", height: 44, justifyContent: "center", width: 44 },
  body: { flexGrow: 0 },
  bodyContent: { gap: theme.spacing.lg, paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.sm },
  footer: { gap: theme.spacing.sm, paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.md },
});
