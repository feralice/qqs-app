import { Platform } from "react-native";

// Paleta "Lagoa": azul para ação e navegação, água para destaque, branco nas superfícies.
export const colors = {
  primary: "#0B6FB8",
  primaryDark: "#08528A",
  primarySoft: "#E8F2FB",
  accent: "#12A4A0",
  accentSoft: "#E3F5F4",
  text: "#0F2A3D",
  textMuted: "#5A7084",
  textSubtle: "#93A6B7",
  background: "#F4F8FB",
  surface: "#FFFFFF",
  surfaceAlt: "#F7FAFC",
  border: "#DDE7EF",
  borderStrong: "#C4D3DF",
  success: "#1E9E6A",
  successSoft: "#E6F6EF",
  warning: "#C98207",
  warningSoft: "#FDF4E3",
  danger: "#D14343",
  dangerSoft: "#FCEBEB",
  white: "#FFFFFF",
  overlay: "rgba(15, 42, 61, 0.45)",
  onPrimaryMuted: "rgba(255, 255, 255, 0.78)",
  onPrimaryGlass: "rgba(255, 255, 255, 0.14)",
  decoration: "rgba(18, 164, 160, 0.35)",
  decorationSoft: "rgba(18, 164, 160, 0.18)",
} as const;

const cardShadow = Platform.select({
  web: { boxShadow: "0 1px 2px rgba(15, 42, 61, 0.06), 0 4px 12px rgba(15, 42, 61, 0.05)" },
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
