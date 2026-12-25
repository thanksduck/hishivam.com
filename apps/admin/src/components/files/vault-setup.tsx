import { useMutation } from "@tanstack/react-query";
import { Fingerprint } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useFilesWrite, type Vault, wrapWithCode } from "@/hooks/use-files";
import { api, callMsg } from "@/lib/api";
import { device } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { toast } from "@/lib/toast";
import {
  createPasskey,
  newRecoveryCode,
  newVaultKey,
  type Opener,
  wrap,
} from "@/lib/vault";
import { unlockVault } from "@/lib/vault-session";
import { RecoveryCode } from "./recovery-code";

type Draft = { credentialId: string; opener: Opener; code: string };

/** First use: a passkey, then the recovery code. Nothing is saved until the code is. */
export function VaultSetup({ vault }: { vault: Vault }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const passkey = useMutation({
    mutationFn: () => createPasskey(vault.rpId, []),
    onSuccess: (p) => setDraft({ ...p, code: newRecoveryCode() }),
    onError: (e) => toast.error(e),
  });
  const create = useFilesWrite(async (d: Draft) => {
    const key = await newVaultKey();
    const res = await callMsg(
      api.admin.vault.post({
        passkey: {
          label: device(navigator.userAgent),
          credentialId: d.credentialId,
          wrapped: await wrap(key, d.opener),
        },
        recovery: { wrapped: await wrapWithCode(key, d.code) },
      }),
    );
    unlockVault(key);
    return res;
  }, qk.vault);

  if (draft)
    return (
      <RecoveryCode
        code={draft.code}
        pending={create.isPending}
        onSaved={() => create.mutate(draft)}
        onCancel={() => setDraft(null)}
      />
    );
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="max-w-prose text-sm text-muted">
        For your Aadhaar, PAN, passport and anything private. Each file is
        encrypted on your device before it's uploaded, so the server and the
        storage can't read it. Your fingerprint, face or device PIN opens them.
      </p>
      <Button
        variant="primary"
        pending={passkey.isPending}
        onClick={() => passkey.mutate()}
      >
        {!passkey.isPending && <Fingerprint />} Set up with a passkey
      </Button>
    </div>
  );
}
