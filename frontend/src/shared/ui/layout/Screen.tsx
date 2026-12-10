import type { ComponentProps, ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View, type StyleProp, type ViewStyle } from "react-native";

import { MAX_CONTENT_WIDTH, useLayout } from "./layout";
import { styles } from "./Screen.styles";

export function Screen({
  children,
  scroll = false,
  keyboard = false,
  footer,
  contentStyle,
  scrollRef,
}: {
  children: ReactNode;
  scroll?: boolean;
  keyboard?: boolean;
  footer?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  scrollRef?: ComponentProps<typeof ScrollView>["ref"];
}) {
  const { gutter } = useLayout();
  const inner = [styles.content, { maxWidth: MAX_CONTENT_WIDTH, paddingHorizontal: gutter }, contentStyle];

  const body = scroll ? (
    <ScrollView
      ref={scrollRef}
      style={styles.fill}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      <View style={inner}>{children}</View>
    </ScrollView>
  ) : (
    <View style={[styles.fill, styles.center]}>
      <View style={[inner, styles.fill]}>{children}</View>
    </View>
  );

  const withFooter = (
    <View style={styles.fill}>
      {body}
      {footer && (
        <View style={styles.footerBar}>
          <View style={[styles.footerInner, { maxWidth: MAX_CONTENT_WIDTH, paddingHorizontal: gutter }]}>{footer}</View>
        </View>
      )}
    </View>
  );

  if (!keyboard) return withFooter;
  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "web" ? undefined : "padding"}>
      {withFooter}
    </KeyboardAvoidingView>
  );
}
