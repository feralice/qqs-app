import { Badge } from "../../shared/ui/components/Badge";

export function LateSyncBadge({ lateSync }: { lateSync?: boolean }) {
  if (!lateSync) return null;
  return <Badge label="Sincronizada com atraso" variant="warning" iconName="time-outline" />;
}
