import type { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { theme } from "../theme";
import { MAX_CONTENT_WIDTH } from "../layout/layout";
import { styles } from "./BottomSheet.styles";

export function BottomSheet({
  visible,
  title,
  onClose,
  children,
  footer,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === "web" ? undefined : "padding"}>
        <Pressable accessibilityLabel="Fechar" style={styles.dismissArea} onPress={onClose} />
        <View style={[styles.sheet, { maxWidth: MAX_CONTENT_WIDTH, paddingBottom: insets.bottom + theme.spacing.lg }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text accessibilityRole="header" numberOfLines={2} style={styles.title}>{title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={8} onPress={onClose} style={styles.close}>
              <Ionicons name="close" size={22} color={theme.colors.textMuted} />
            </Pressable>
          </View>
          <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer && <View style={styles.footer}>{footer}</View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
