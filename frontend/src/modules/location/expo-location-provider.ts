import { LIMITS } from "@qqs/contracts";

import type { LocationProvider, LocationResult } from "./location-provider";

export function sanitizeAccuracy(accuracy: number | null | undefined): number | undefined {
  return typeof accuracy === "number" && Number.isFinite(accuracy) && accuracy >= 0 && accuracy <= LIMITS.accuracyMeters
    ? accuracy
    : undefined;
}

export class ExpoLocationProvider implements LocationProvider {
  async getArrivalLocation(): Promise<LocationResult> {
    const ExpoLocation = await import("expo-location");
    const permission = await ExpoLocation.requestForegroundPermissionsAsync();
    if (permission.status !== ExpoLocation.PermissionStatus.GRANTED) {
      return { status: "denied" };
    }

    try {
      const position = await ExpoLocation.getCurrentPositionAsync({
        accuracy: ExpoLocation.Accuracy.Balanced,
      });
      return {
        status: "granted",
        location: {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: sanitizeAccuracy(position.coords.accuracy),
        },
      };
    } catch {
      return { status: "unavailable" };
    }
  }
}
