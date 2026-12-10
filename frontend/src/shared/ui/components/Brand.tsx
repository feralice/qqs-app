import { Image, Text, View } from "react-native";

import logoMark from "../../../../assets/brand/logo-mark-small.png";
import { styles } from "./Brand.styles";

export function BrandMark({ size = 44 }: { size?: number }) {
  return (
    <View style={[styles.mark, { width: size, height: size, borderRadius: size * 0.3 }]}>
      <Image accessibilityLabel="Logo Quimi Quality" source={logoMark} resizeMode="contain" style={{ width: size * 0.78, height: size * 0.78 }} />
    </View>
  );
}

export function BrandTitle({ subtitle = "Visitas técnicas" }: { subtitle?: string }) {
  return (
    <View style={styles.row}>
      <BrandMark />
      <View style={styles.copy}>
        <Text numberOfLines={1} style={styles.name}>QUIMI QUALITY</Text>
        <Text numberOfLines={1} style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

export function WaterDecoration() {
  return (
    <View pointerEvents="none" style={styles.decoration}>
      <View style={[styles.bubble, styles.bubbleLarge]} />
      <View style={[styles.bubble, styles.bubbleSmall]} />
      <View style={[styles.bubble, styles.bubbleTiny]} />
    </View>
  );
}
