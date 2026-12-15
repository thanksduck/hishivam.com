import { useNavigate } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm";
import { useContentWrite } from "@/hooks/use-content";

/** "Delete" with a confirm, then back to the list. */
export function DeleteRow<R extends { data: unknown; error: unknown }>({
  what,
  remove,
  back,
}: {
  what: string;
  remove: () => Promise<R>;
  back: "/experience" | "/skills";
}) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const m = useContentWrite(remove);
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        <Trash2 /> Delete
      </Button>
      <ConfirmDialog
        open={open}
        title={`Delete ${what}?`}
        confirmLabel="Delete"
        pending={m.isPending}
        onClose={() => setOpen(false)}
        onConfirm={() =>
          m.mutate(undefined, { onSuccess: () => void navigate({ to: back }) })
        }
      >
        It's removed from the site with the next build.
      </ConfirmDialog>
    </>
  );
}
