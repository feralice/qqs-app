import { distanceMeters, isOutsideRadius, type ArrivalLocation, type ClientLocation } from "@qqs/contracts";

const MAX_QUEUED_AGE_MS = 7 * 24 * 60 * 60 * 1000;

// The offline queue may deliver an action days after the device recorded it. A device clock running
// ahead must not lose field data, so a future timestamp is accepted and clamped to the server clock.
// Returns undefined for unparseable or too old timestamps.
export function resolveDeviceTime(at: string, now: Date): string | undefined {
  const time = Date.parse(at);
  if (Number.isNaN(time)) return undefined;
  if (time < now.getTime() - MAX_QUEUED_AGE_MS) return undefined;
  return time > now.getTime() ? now.toISOString() : at;
}

export function isValidArrivalData(
  arrivedAt: string,
  location?: ArrivalLocation,
): boolean {
  if (Number.isNaN(Date.parse(arrivedAt))) {
    return false;
  }

  if (!location) {
    return true;
  }

  return (
    location.latitude >= -90 &&
    location.latitude <= 90 &&
    location.longitude >= -180 &&
    location.longitude <= 180 &&
    (location.accuracy === undefined || location.accuracy >= 0)
  );
}

// An imprecise fix inside the radius is flagged for the supervisor but does not demand a justification:
// old app builds queued such arrivals without one, and rejecting them would lose the whole visit.
export function evaluateRadius(
  client: ClientLocation,
  location?: ArrivalLocation,
): { distanceMeters?: number; outsideRadius: boolean; requiresJustification: boolean } {
  if (!location) {
    return { distanceMeters: undefined, outsideRadius: true, requiresJustification: true };
  }
  const distance = distanceMeters(client, location);
  return {
    distanceMeters: distance,
    outsideRadius: isOutsideRadius(client, location),
    requiresJustification: distance > client.radiusMeters,
  };
}
