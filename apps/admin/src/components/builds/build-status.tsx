import { Badge, type Tone } from "@/components/ui/badge";

const tone: Record<string, Tone> = {
  ok: "ok",
  failed: "danger",
  running: "info",
};
const label: Record<string, string> = {
  ok: "built",
  failed: "failed",
  running: "building",
};

export function BuildStatus({
  status,
  rollback,
}: {
  status: string;
  rollback?: boolean;
}) {
  return (
    <Badge tone={rollback ? "warn" : (tone[status] ?? "muted")}>
      {status === "running" && (
        <span className="size-1.5 animate-pulse rounded-full bg-current" />
      )}
      {rollback ? "rollback" : (label[status] ?? status)}
    </Badge>
  );
}
