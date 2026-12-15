import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Moves one item and returns the full new order (what the API's /order endpoints take). */
export function moved<T>(xs: T[], from: number, to: number) {
  const next = [...xs];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x as T);
  return next;
}

/** Up / down buttons for a row of an ordered list. */
export function ReorderButtons({
  index,
  count,
  onMove,
  disabled,
  label,
}: {
  index: number;
  count: number;
  onMove: (to: number) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <span className="inline-flex gap-0.5">
      <Button
        size="icon"
        variant="ghost"
        aria-label={`Move ${label} up`}
        disabled={disabled || index === 0}
        onClick={() => onMove(index - 1)}
      >
        <ArrowUp />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        aria-label={`Move ${label} down`}
        disabled={disabled || index === count - 1}
        onClick={() => onMove(index + 1)}
      >
        <ArrowDown />
      </Button>
    </span>
  );
}
