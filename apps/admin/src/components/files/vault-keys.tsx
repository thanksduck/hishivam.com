import { Fingerprint, KeyRound, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm";
import { useFilesWrite, type Vault, wrapWithCode } from "@/hooks/use-files";
import { api, callMsg } from "@/lib/api";
import { ago, dateTime, device } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { createPasskey, newRecoveryCode, wrap } from "@/lib/vault";
import { vaultKey } from "@/lib/vault-session";
import { RecoveryCode } from "./recovery-code";

/** What opens the locked files. Shown only while they are unlocked: adding one needs the open key. */
export function VaultKeys({ vault }: { vault: Vault }) {
  const [code, setCode] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Vault["keys"][number] | null>(null);
  const passkeys = vault.keys.filter((k) => k.kind === "passkey");
  const add = useFilesWrite(async () => {
    const { credentialId, opener } = await createPasskey(
      vault.rpId,
      passkeys.map((k) => k.credentialId!),
    );
    return callMsg(
      api.admin.vault.passkeys.post({
        label: device(navigator.userAgent),
        credentialId,
        wrapped: await wrap(vaultKey(), opener),
      }),
    );
  }, qk.vault);
  const remove = useFilesWrite(
    (id: number) => callMsg(api.admin.vault.passkeys({ id }).delete()),
    qk.vault,
  );
  const replace = useFilesWrite(
    async (c: string) =>
      callMsg(
        api.admin.vault.recovery.put({
          wrapped: await wrapWithCode(vaultKey(), c),
        }),
      ),
    qk.vault,
  );

  return (
    <details className="mt-5 border-t border-line pt-4">
      <summary className="cursor-pointer text-sm font-semibold text-muted hover:text-fg">
        Passkeys and recovery code
      </summary>
      <div className="mt-4 space-y-4">
        <p className="max-w-prose text-sm text-muted">
          A passkey usually syncs to your other devices through iCloud Keychain
          or Google Password Manager. If a device doesn't have it, unlock there
          with the recovery code once, then add a passkey for it here.
        </p>
        <ul className="divide-y divide-line/60">
          {passkeys.map((k) => (
            <li key={k.id} className="flex items-center gap-3 py-2 text-sm">
              <Fingerprint className="size-4 shrink-0 text-muted" />
              <span className="min-w-0 flex-1">
                {k.label}{" "}
                <span className="text-muted" title={dateTime(k.createdAt)}>
                  · added {ago(k.createdAt)}
                </span>
              </span>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Remove the passkey from ${k.label}`}
                onClick={() => setRemoving(k)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
        {code ? (
          <RecoveryCode
            code={code}
            pending={replace.isPending}
            onSaved={() =>
              replace.mutate(code, { onSuccess: () => setCode(null) })
            }
            onCancel={() => setCode(null)}
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              pending={add.isPending}
              onClick={() => add.mutate(undefined)}
            >
              {!add.isPending && <Plus />} Add a passkey
            </Button>
            <Button size="sm" onClick={() => setCode(newRecoveryCode())}>
              <KeyRound /> New recovery code
            </Button>
          </div>
        )}
      </div>
      <ConfirmDialog
        open={!!removing}
        title="Remove this passkey?"
        confirmLabel="Remove"
        pending={remove.isPending}
        onClose={() => setRemoving(null)}
        onConfirm={() =>
          removing &&
          remove.mutate(removing.id, { onSuccess: () => setRemoving(null) })
        }
      >
        It stops opening the locked files on every device it synced to.
        {passkeys.length === 1 &&
          " It's the last one: only the recovery code will open them."}
      </ConfirmDialog>
    </details>
  );
}
