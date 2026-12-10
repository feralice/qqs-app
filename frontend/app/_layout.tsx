import { useEffect } from "react";
import { Manrope_500Medium } from "@expo-google-fonts/manrope/500Medium";
import { Manrope_700Bold } from "@expo-google-fonts/manrope/700Bold";
import { Manrope_800ExtraBold } from "@expo-google-fonts/manrope/800ExtraBold";
import { Baskervville_400Regular } from "@expo-google-fonts/baskervville/400Regular";
import { useFonts } from "expo-font";
import { Stack, useRouter, useSegments } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider, useAuth } from "../src/modules/auth/AuthContext";
import { DeviceDataProvider } from "../src/modules/sync/DeviceDataContext";

function RootNavigator() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const firstSegment: string | undefined = segments[0];
    const onLoginScreen = firstSegment === "login";
    const onRegisterScreen = firstSegment === "register";
    const onAdminScreen = firstSegment === "admin";

    if (!user) {
      if (!onLoginScreen && !onRegisterScreen) router.replace("/login" as never);
      return;
    }

    if (onLoginScreen || onRegisterScreen) {
      router.replace((user.role === "supervisor" ? "/admin" : "/") as never);
      return;
    }

    if (user.role === "supervisor" && !onAdminScreen) {
      router.replace("/admin" as never);
      return;
    }
    if (user.role === "employee" && onAdminScreen) {
      router.replace("/" as never);
    }
  }, [user, loading, segments, router]);

  if (loading) return null;

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Manrope_500Medium, Manrope_700Bold, Manrope_800ExtraBold, Baskervville_400Regular });
  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <DeviceDataProvider>
          <RootNavigator />
        </DeviceDataProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
