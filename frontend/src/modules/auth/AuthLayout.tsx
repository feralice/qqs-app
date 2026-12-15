import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BrandTitle, WaterDecoration } from "../../shared/ui/components/Brand";
import { MAX_CONTENT_WIDTH, useLayout } from "../../shared/ui/layout/layout";
import { styles } from "./LoginScreen.styles";

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { gutter } = useLayout();
  const width = { maxWidth: MAX_CONTENT_WIDTH, paddingHorizontal: gutter };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "web" ? undefined : "padding"} style={styles.fill}>
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={[styles.hero, { paddingTop: insets.top + 32 }]}>
          <WaterDecoration />
          <View style={[styles.heroInner, width]}>
            <BrandTitle />
            <Text style={styles.heroTitle}>{title}</Text>
            <Text style={styles.heroSubtitle}>{subtitle}</Text>
          </View>
        </View>
        <View style={[styles.cardWrap, width]}>
          <View style={styles.card}>{children}</View>
          {footer && <View style={styles.footer}>{footer}</View>}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
