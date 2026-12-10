import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "./AuthContext";
import { Avatar } from "../../shared/ui/components/Avatar";
import { BottomSheet } from "../../shared/ui/components/BottomSheet";
import { BrandTitle, WaterDecoration } from "../../shared/ui/components/Brand";
import { Button } from "../../shared/ui/components/Button";
import { MAX_CONTENT_WIDTH, useLayout } from "../../shared/ui/layout/layout";
import { theme } from "../../shared/ui/theme";
import { styles } from "./AppShell.styles";

export function AppShell({ children, bottomInset = true }: { children?: ReactNode; bottomInset?: boolean }) {
  const insets = useSafeAreaInsets();
  const { gutter } = useLayout();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const roleLabel = user?.role === "supervisor" ? "Supervisor" : "Técnico";

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + theme.spacing.md }]}>
        <WaterDecoration />
        <View style={[styles.headerRow, { maxWidth: MAX_CONTENT_WIDTH, paddingHorizontal: gutter }]}>
          <BrandTitle subtitle={roleLabel === "Supervisor" ? "Painel do supervisor" : "Visitas técnicas"} />
          {user && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Abrir menu da conta"
              hitSlop={6}
              onPress={() => setMenuOpen(true)}
              style={styles.avatarButton}
            >
              <Avatar name={user.name} inverted />
            </Pressable>
          )}
        </View>
      </View>
      <View style={[styles.content, { paddingBottom: bottomInset ? insets.bottom : 0 }]}>
        {children ?? (
          <View style={styles.welcomeBox}>
            <Text style={styles.title}>Bem-vindo ao QQS</Text>
            <Text style={styles.description}>Gerencie visitas técnicas em tempo real, mesmo sem internet.</Text>
          </View>
        )}
      </View>
      {user && (
        <BottomSheet visible={menuOpen} title="Sua conta" onClose={() => setMenuOpen(false)}>
          <View style={styles.accountRow}>
            <Avatar name={user.name} size={48} />
            <View style={styles.accountText}>
              <Text numberOfLines={1} style={styles.accountName}>{user.name}</Text>
              <View style={styles.roleRow}>
                <Ionicons name="shield-checkmark-outline" size={14} color={theme.colors.accent} />
                <Text style={styles.accountRole}>{roleLabel}</Text>
              </View>
            </View>
          </View>
          <Button
            label="Sair da conta"
            variant="danger"
            icon="log-out-outline"
            onPress={() => {
              setMenuOpen(false);
              void logout();
            }}
          />
        </BottomSheet>
      )}
    </View>
  );
}
