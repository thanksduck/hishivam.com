import { t } from "elysia";
import { LIMITS, SEALED_OVERHEAD } from "$/types/limits";

const { files: F, vault: V } = LIMITS;
const base64url = (min: number, max = min) =>
  t.String({ pattern: `^[A-Za-z0-9_-]{${min},${max}}$` });

export const fileUploadBody = t.Object({ file: t.File({ maxSize: F.file }) });

/** `key` is picked by the browser: it is bound into the encryption, so files can't be swapped. */
const meta = base64url(40, 2000);
export const lockedUploadBody = t.Object({
  file: t.File({ minSize: SEALED_OVERHEAD, maxSize: F.file + SEALED_OVERHEAD }),
  key: t.String({ format: "uuid" }),
  meta,
});
export type LockedUploadBody = typeof lockedUploadBody.static;

/** `name` for a normal file, `meta` for a locked one. */
export const fileRenameBody = t.Union([
  t.Object({ name: t.String({ minLength: 1, maxLength: F.name }) }),
  t.Object({ meta }),
]);
export type FileRenameBody = typeof fileRenameBody.static;

/** IV + 32-byte key + tag. */
const wrapped = base64url(80);
export const passkeyBody = t.Object({
  label: t.String({ minLength: 1, maxLength: V.label }),
  credentialId: base64url(16, 1400),
  wrapped,
});
export type PasskeyBody = typeof passkeyBody.static;
export const recoveryBody = t.Object({ wrapped });
export const vaultCreateBody = t.Object({
  passkey: passkeyBody,
  recovery: recoveryBody,
});
export type VaultCreateBody = typeof vaultCreateBody.static;
