import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { theme } from "../theme";
import { styles } from "./Brand.styles";

export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <View style={[styles.mark, { width: size, height: size, borderRadius: size * 0.3 }]}>
      <Ionicons name="water" size={size * 0.55} color={theme.colors.primary} />
    </View>
  );
}

export function BrandTitle({ subtitle = "Visitas técnicas" }: { subtitle?: string }) {
  return (
    <View style={styles.row}>
      <BrandMark />
      <View style={styles.copy}>
        <Text style={styles.name}>QQS</Text>
        <Text numberOfLines={1} style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

// Formas translúcidas cor de água que decoram as faixas azuis sem depender de imagem.
export function WaterDecoration() {
  return (
    <View pointerEvents="none" style={styles.decoration}>
      <View style={[styles.bubble, styles.bubbleLarge]} />
      <View style={[styles.bubble, styles.bubbleSmall]} />
      <View style={[styles.bubble, styles.bubbleTiny]} />
    </View>
  );
}
