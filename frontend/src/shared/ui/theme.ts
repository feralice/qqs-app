import { Platform } from "react-native";

export const colors = {
  primary: "#2E60C6",
  primaryDark: "#1C3F8F",
  primarySoft: "#E8EEFB",
  accent: "#2B8A84",
  accentSoft: "#E3F6F4",
  sky: "#43A6EF",
  teal: "#70BFBA",
  aqua: "#B0F1EC",
  text: "#172A4D",
  textMuted: "#5C6378",
  textSubtle: "#87868A",
  background: "#F4F8FC",
  surface: "#FFFFFF",
  surfaceAlt: "#F7F9FD",
  border: "#DCE4F0",
  borderStrong: "#C3CFE3",
  success: "#1E9E6A",
  successSoft: "#E6F6EF",
  warning: "#C98207",
  warningSoft: "#FDF4E3",
  danger: "#D14343",
  dangerSoft: "#FCEBEB",
  white: "#FFFFFF",
  overlay: "rgba(23, 42, 77, 0.45)",
  onPrimaryMuted: "rgba(255, 255, 255, 0.78)",
  onPrimaryGlass: "rgba(255, 255, 255, 0.14)",
  decoration: "rgba(67, 166, 239, 0.32)",
  decorationSoft: "rgba(176, 241, 236, 0.20)",
} as const;

const cardShadow = Platform.select({
  web: { boxShadow: "0 1px 2px rgba(23, 42, 77, 0.06), 0 4px 12px rgba(23, 42, 77, 0.05)" },
  default: {
    elevation: 2,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
}) as object;

export const theme = {
  colors,
  fonts: {
    regular: "Manrope_500Medium",
    semibold: "Manrope_700Bold",
    display: "Manrope_800ExtraBold",
    brand: "Baskervville_400Regular",
  },
  font: {
    xs: 11,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 20,
    display: 26,
  },
  spacing: {
    xxs: 2,
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    pill: 999,
  },
  size: {
    touch: 48,
    icon: 20,
    iconSm: 16,
    avatar: 40,
    fab: 56,
  },
  shadow: {
    card: cardShadow,
  },
} as const;
