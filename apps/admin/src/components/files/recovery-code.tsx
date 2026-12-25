import { Copy, Download } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";

/** Shows a new recovery code once; `onSaved` runs only after the box is ticked. */
export function RecoveryCode({
  code,
  pending,
  onSaved,
  onCancel,
}: {
  code: string;
  pending: boolean;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [saved, setSaved] = useState(false);
  const text = new Blob(
    [`Recovery code for the locked files in the hishivam admin:\n\n${code}\n`],
    { type: "text/plain" },
  );
  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-semibold">Save your recovery code</h3>
        <p className="mt-1 text-sm text-muted">
          It opens your files if you lose your passkey. It's shown only now, and
          nobody can restore it: without a passkey and this code, the locked
          files are gone. Keep it in your password manager or on paper.
        </p>
      </div>
      <p className="rounded-xl border border-line bg-surface-2 p-4 text-center font-mono text-base leading-relaxed font-semibold tracking-wider break-words select-all">
        {code}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() =>
            navigator.clipboard.writeText(code).then(
              () => toast.ok("Code copied."),
              () => toast.error("Couldn't copy. Select the code instead."),
            )
          }
        >
          <Copy /> Copy
        </Button>
        <Button
          size="sm"
          onClick={() => {
            const url = URL.createObjectURL(text);
            const a = document.createElement("a");
            a.href = url;
            a.download = "hishivam-recovery-code.txt";
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 60_000);
          }}
        >
          <Download /> Download
        </Button>
      </div>
      <label className="flex cursor-pointer items-center gap-2.5 text-sm">
        <input
          type="checkbox"
          checked={saved}
          onChange={(e) => setSaved(e.target.checked)}
          className="size-4 accent-accent"
        />
        I saved the code somewhere safe
      </label>
      <div className="flex gap-2">
        <Button
          variant="primary"
          disabled={!saved}
          pending={pending}
          onClick={onSaved}
        >
          Finish
        </Button>
        <Button variant="ghost" disabled={pending} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
