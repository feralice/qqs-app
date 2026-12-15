import { distanceMeters, isOutsideRadius, type ArrivalLocation, type ClientLocation } from "@qqs/contracts";

import type { LocationProvider, LocationResult } from "../location/location-provider";

export type ArrivalEvaluation = {
  location?: ArrivalLocation;
  locationStatus: LocationResult["status"];
  distanceMeters?: number;
  outsideRadius: boolean;
};

export async function evaluateArrival(
  provider: LocationProvider,
  clientLocation: ClientLocation | undefined,
): Promise<ArrivalEvaluation> {
  const result: LocationResult = await provider.getArrivalLocation().catch(() => ({ status: "unavailable" as const }));
  const location = result.location;
  if (!clientLocation) {
    return { location, locationStatus: result.status, distanceMeters: undefined, outsideRadius: false };
  }
  if (!location) {
    return { location: undefined, locationStatus: result.status, distanceMeters: undefined, outsideRadius: true };
  }
  return {
    location,
    locationStatus: result.status,
    distanceMeters: distanceMeters(clientLocation, location),
    outsideRadius: isOutsideRadius(clientLocation, location),
  };
}

export function describeArrivalIssue(
  measure: { distanceMeters?: number; accuracyMeters?: number } | undefined,
  radiusMeters: number | undefined,
): string {
  if (measure?.distanceMeters === undefined) return "Localização indisponível";
  const radius = radiusMeters ?? 0;
  if (measure.distanceMeters <= radius && measure.accuracyMeters !== undefined && measure.accuracyMeters > radius) {
    return `Sinal de GPS impreciso: margem de ${Math.round(measure.accuracyMeters)} m para um raio de ${radius} m`;
  }
  return `Você está a ${measure.distanceMeters} m da empresa (raio de ${radiusMeters} m)`;
}
