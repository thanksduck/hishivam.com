import { LIMITS } from "@hishivam/api/types/limits";
import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { ApiError, api, call, callMsg } from "@/lib/api";
import { qk } from "@/lib/query-keys";
import { toast } from "@/lib/toast";
import {
  askPasskey,
  type Meta,
  openFile,
  openMeta,
  recoveryOpener,
  sealFile,
  sealMeta,
  unwrap,
  wrap,
} from "@/lib/vault";
import { unlockVault, useVaultKey, vaultKey } from "@/lib/vault-session";

export const filesQuery = queryOptions({
  queryKey: qk.files,
  queryFn: () => call(api.admin.files.get()),
});
export const vaultQuery = queryOptions({
  queryKey: qk.vault,
  queryFn: () => call(api.admin.vault.get()),
});
export const useFiles = () => useQuery(filesQuery);
export const useVault = () => useQuery(vaultQuery);
export type StoredFile = NonNullable<
  ReturnType<typeof useFiles>["data"]
>["files"][number];
export type Vault = NonNullable<ReturnType<typeof useVault>["data"]>;
/** A file ready to show: a locked one with its name decrypted. */
export type FileItem = Pick<
  StoredFile,
  "id" | "key" | "locked" | "bytes" | "createdAt"
> &
  Meta;

/** The locked files with their names, while the vault is open. Never kept once it locks (gcTime 0). */
export function useLockedFiles(files: StoredFile[] | undefined) {
  const key = useVaultKey();
  return useQuery({
    queryKey: ["vault-names", files?.map((f) => f.meta)],
    enabled: !!key && !!files,
    gcTime: 0,
    placeholderData: keepPreviousData,
    queryFn: () =>
      Promise.all(
        files!.map(async (f): Promise<FileItem> => {
          // One damaged name must not hide the others.
          const meta = await openMeta(key!, f.key, f.meta!).catch(() => ({
            name: "Unreadable file",
            type: "",
          }));
          return { ...f, ...meta };
        }),
      ),
  });
}

/** A write that toasts the server's message and refreshes the list it changed. */
export function useFilesWrite<V>(
  write: (v: V) => Promise<{ message: string }>,
  queryKey: readonly string[] = qk.files,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: write,
    onSuccess: ({ message }) => {
      toast.ok(`${message}.`);
      return qc.invalidateQueries({ queryKey });
    },
    onError: (e) => toast.error(e),
  });
}

/** One at a time; a file that fails is toasted and the rest still upload. */
export function useUploadFiles(locked: boolean) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (files: File[]) => {
      let added = 0;
      for (const file of files)
        try {
          if (file.size > LIMITS.files.file)
            throw new Error(
              `${file.name} is larger than ${LIMITS.files.file / 1_000_000} MB.`,
            );
          if (!file.size) throw new Error(`${file.name} is empty.`);
          await (locked
            ? call(
                api.admin.files.locked.post(await sealFile(vaultKey(), file)),
              )
            : call(api.admin.files.post({ file })));
          added++;
        } catch (e) {
          toast.error(e);
        }
      return added;
    },
    onSuccess: (added) => {
      if (added)
        toast.ok(
          `${added === 1 ? "File" : `${added} files`} ${locked ? "locked and added" : "added"}.`,
        );
      return qc.invalidateQueries({ queryKey: qk.files });
    },
  });
}

export const useRenameFile = () =>
  useFilesWrite(async ({ file: f, name }: { file: FileItem; name: string }) =>
    callMsg(
      api.admin.files({ id: f.id }).put(
        f.locked
          ? {
              meta: await sealMeta(vaultKey(), f.key, { name, type: f.type }),
            }
          : { name },
      ),
    ),
  );

export const useDeleteFile = () =>
  useFilesWrite((id: number) => callMsg(api.admin.files({ id }).delete()));

/** The file itself, decrypted when it is a locked one. */
export async function fetchFile(f: FileItem) {
  const key = f.locked ? vaultKey() : null;
  let res: Response;
  try {
    res = await fetch(`/api/v1/admin/files/${f.id}/content`, {
      credentials: "same-origin",
    });
  } catch {
    throw new ApiError("Can't reach the server. Try again.", 0);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(
      body?.message ?? `Download failed (${res.status}).`,
      res.status,
    );
  }
  let bytes = await res.arrayBuffer();
  if (key)
    bytes = await openFile(key, f.key, bytes).catch(() => {
      throw new Error(`${f.name} is damaged and can't be opened.`);
    });
  return new File([bytes], f.name, { type: f.type });
}

export function useUnlock(vault: Vault) {
  const passkeys = vault.keys.filter((k) => k.kind === "passkey");
  const passkey = useMutation({
    mutationFn: async () => {
      const { credentialId, opener } = await askPasskey(
        vault.rpId,
        passkeys.map((k) => k.credentialId!),
      );
      const row = passkeys.find((k) => k.credentialId === credentialId);
      if (!row) throw new Error("This passkey was removed. Use another one.");
      unlockVault(await unwrap(row.wrapped, opener));
    },
    onError: (e) => toast.error(e),
  });
  /** False for a wrong code. */
  const withCode = async (code: string) => {
    const row = vault.keys.find((k) => k.kind === "recovery");
    try {
      unlockVault(await unwrap(row!.wrapped, recoveryOpener(code)));
      return true;
    } catch {
      return false;
    }
  };
  return { passkey, withCode, hasPasskey: passkeys.length > 0 };
}

export const wrapWithCode = (vault: CryptoKey, code: string) =>
  wrap(vault, recoveryOpener(code));
