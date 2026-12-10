import { Image, Text, View } from "react-native";

import { styles } from "./Avatar.styles";

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0]![0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]![0] ?? "") : "";
  return (first + last).toUpperCase();
}

export function Avatar({ name, photo, size = 40, inverted = false }: { name: string; photo?: string | null; size?: number; inverted?: boolean }) {
  const box = { width: size, height: size, borderRadius: size / 2 };
  if (photo) return <Image source={{ uri: photo }} accessibilityLabel={`Foto de ${name}`} style={[styles.image, box]} />;
  return (
    <View style={[styles.circle, inverted && styles.inverted, box]}>
      <Text style={[styles.text, inverted && styles.textInverted, { fontSize: size * 0.38 }]}>{initials(name)}</Text>
    </View>
  );
}
