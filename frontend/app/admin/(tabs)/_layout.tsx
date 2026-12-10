import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppShell } from "../../../src/modules/auth/AppShell";
import { theme } from "../../../src/shared/ui/theme";

type IconName = keyof typeof Ionicons.glyphMap;

const TABS: Array<{ name: string; title: string; icon: IconName; active: IconName }> = [
  { name: "index", title: "Início", icon: "home-outline", active: "home" },
  { name: "agenda", title: "Agenda", icon: "calendar-outline", active: "calendar" },
  { name: "clients", title: "Empresas", icon: "business-outline", active: "business" },
  { name: "employees", title: "Equipe", icon: "people-outline", active: "people" },
];

export default function AdminTabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <AppShell bottomInset={false}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: theme.colors.primary,
          tabBarInactiveTintColor: theme.colors.textSubtle,
          tabBarLabelStyle: { fontFamily: theme.fonts.semibold, fontSize: theme.font.xs },
          tabBarStyle: {
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.colors.border,
            height: 60 + insets.bottom,
            paddingBottom: insets.bottom + theme.spacing.xs,
            paddingTop: theme.spacing.xs,
          },
          sceneStyle: { backgroundColor: theme.colors.background },
        }}
      >
        {TABS.map((tab) => (
          <Tabs.Screen
            key={tab.name}
            name={tab.name}
            options={{
              title: tab.title,
              tabBarAccessibilityLabel: tab.title,
              tabBarIcon: ({ color, focused, size }) => <Ionicons name={focused ? tab.active : tab.icon} size={size} color={String(color)} />,
            }}
          />
        ))}
      </Tabs>
    </AppShell>
  );
}
