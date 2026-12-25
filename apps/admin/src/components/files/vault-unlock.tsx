import { Fingerprint } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { useAppForm } from "@/components/forms/app-form";
import { Button } from "@/components/ui/button";
import { useUnlock, type Vault } from "@/hooks/use-files";
import { cleanRecoveryCode } from "@/lib/vault";

const zCode = z
  .string()
  .refine(
    (s) => cleanRecoveryCode(s).length === 32,
    "The code has 32 letters and digits.",
  );

export function VaultUnlock({ vault, count }: { vault: Vault; count: number }) {
  const { passkey, withCode, hasPasskey } = useUnlock(vault);
  const [code, setCode] = useState(!hasPasskey);
  const form = useAppForm({
    defaultValues: { code: "" },
    onSubmit: async ({ value, formApi }) => {
      if (!(await withCode(value.code)))
        formApi.setErrorMap({
          onSubmit: { form: "That isn't your recovery code.", fields: {} },
        });
    },
  });
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted">
        {count === 1 ? "1 locked file." : `${count} locked files.`} Unlocking
        lasts until you reload, or 10 minutes without use.
      </p>
      <div className="flex flex-wrap gap-2">
        {hasPasskey && (
          <Button
            variant="primary"
            pending={passkey.isPending}
            onClick={() => passkey.mutate()}
          >
            {!passkey.isPending && <Fingerprint />} Unlock with passkey
          </Button>
        )}
        {!code && (
          <Button variant="ghost" onClick={() => setCode(true)}>
            Use recovery code
          </Button>
        )}
      </div>
      {code && (
        <form
          noValidate
          className="max-w-md space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
        >
          <form.AppField name="code" validators={{ onSubmit: zCode }}>
            {(x) => (
              <x.TextField
                label="Recovery code"
                type="password"
                autoComplete="current-password"
                spellCheck={false}
              />
            )}
          </form.AppField>
          <form.AppForm>
            <form.FormError />
            <form.SubmitButton pendingLabel="Unlocking…">
              Unlock
            </form.SubmitButton>
          </form.AppForm>
        </form>
      )}
    </div>
  );
}
