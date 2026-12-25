/**
 * Locked files: encrypted here, in the browser, before anything is sent. The server and the storage only hold
 * ciphertext, so changing anything below makes existing files unreadable.
 *
 *   vault key   random AES-256-GCM key; encrypts every file and its name
 *   wrapping    the vault key encrypted once per passkey (key from the passkey's PRF output) and once with
 *               the recovery code (160 random bits); both through HKDF
 *   sealed      12-byte IV + ciphertext + tag, bound (AAD) to the file's key and to what it is
 */
type Bytes = Uint8Array<ArrayBuffer>;
const text = new TextEncoder();
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const AES = { name: "AES-GCM", length: 256 } as const;
const PRF_INPUT = text.encode("hishivam locked files v1");

export function toBase64url(b: Uint8Array | ArrayBuffer) {
  const bytes = new Uint8Array(b);
  let s = "";
  for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function fromBase64url(s: string): Bytes {
  const raw = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function seal(key: CryptoKey, data: BufferSource, bound: string) {
  const iv = random(12);
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: text.encode(bound) },
    key,
    data,
  );
  return new Blob([iv, ct]);
}
const sealText = async (key: CryptoKey, data: BufferSource, bound: string) =>
  toBase64url(await (await seal(key, data, bound)).arrayBuffer());

/** Throws when the key is wrong or a single bit was changed. */
const open = (key: CryptoKey, sealed: Bytes, bound: string) =>
  crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: sealed.subarray(0, 12),
      additionalData: text.encode(bound),
    },
    key,
    sealed.subarray(12),
  );

// ── files ────────────────────────────────────────────────────────────────────

export type Meta = { name: string; type: string };

export const sealMeta = (vault: CryptoKey, key: string, meta: Meta) =>
  sealText(vault, text.encode(JSON.stringify(meta)), `${key}:meta`);
export const openMeta = async (vault: CryptoKey, key: string, meta: string) =>
  JSON.parse(
    new TextDecoder().decode(
      await open(vault, fromBase64url(meta), `${key}:meta`),
    ),
  ) as Meta;

export async function sealFile(vault: CryptoKey, file: File) {
  const key = crypto.randomUUID();
  const [sealed, meta] = await Promise.all([
    seal(vault, await file.arrayBuffer(), `${key}:data`),
    sealMeta(vault, key, { name: file.name, type: file.type }),
  ]);
  return { file: new File([sealed], "locked"), key, meta };
}
export const openFile = (vault: CryptoKey, key: string, sealed: ArrayBuffer) =>
  open(vault, new Uint8Array(sealed), `${key}:data`);

// ── the vault key and what opens it ──────────────────────────────────────────

/** Extractable: adding a passkey has to encrypt it again. */
export const newVaultKey = () =>
  crypto.subtle.generateKey(AES, true, ["encrypt", "decrypt"]);

/** What a passkey or the recovery code gives: enough to wrap and unwrap the vault key. */
export type Opener = { kind: "passkey" | "recovery"; secret: BufferSource };

async function wrappingKey({ kind, secret }: Opener) {
  const ikm = await crypto.subtle.importKey("raw", secret, "HKDF", false, [
    "deriveKey",
  ]);
  const hkdf = { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(32) };
  return crypto.subtle.deriveKey(
    { ...hkdf, info: text.encode(`vault:${kind}`) },
    ikm,
    AES,
    false,
    ["encrypt", "decrypt"],
  );
}
export const wrap = async (vault: CryptoKey, opener: Opener) =>
  sealText(
    await wrappingKey(opener),
    await crypto.subtle.exportKey("raw", vault),
    "vault",
  );
export const unwrap = async (wrapped: string, opener: Opener) =>
  crypto.subtle.importKey(
    "raw",
    await open(await wrappingKey(opener), fromBase64url(wrapped), "vault"),
    AES,
    true,
    ["encrypt", "decrypt"],
  );

// ── recovery code ────────────────────────────────────────────────────────────

/** Crockford's base32: no I, L, O or U to misread. */
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** 32 characters (160 bits) in groups of four. */
export const newRecoveryCode = () =>
  Array.from(random(32), (b) => ALPHABET[b & 31])
    .join("")
    .replace(/.{4}(?=.)/g, "$&-");

export const cleanRecoveryCode = (code: string) =>
  code
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
export const recoveryOpener = (code: string): Opener => ({
  kind: "recovery",
  secret: text.encode(cleanRecoveryCode(code)),
});

// ── passkeys ─────────────────────────────────────────────────────────────────

const NO_PRF =
  "This device's passkeys can't open locked files. Use another device or the recovery code.";

const prf = { prf: { eval: { first: PRF_INPUT } } };
const secretOf = (c: PublicKeyCredential) =>
  c.getClientExtensionResults().prf?.results?.first;
const descriptors = (ids: string[]) =>
  ids.map((id) => ({ type: "public-key" as const, id: fromBase64url(id) }));

async function prompt(ask: () => Promise<Credential | null>) {
  if (!window.PublicKeyCredential) throw new Error(NO_PRF);
  try {
    return (await ask()) as PublicKeyCredential;
  } catch (e) {
    const name = (e as DOMException).name;
    if (name === "NotAllowedError")
      throw new Error("The passkey request was cancelled. Try again.");
    if (name === "InvalidStateError")
      throw new Error("This device already has a passkey for these files.");
    throw e;
  }
}

/** Asks for the fingerprint, face or PIN. The server checks nothing: without the right passkey there is no key. */
export async function askPasskey(rpId: string, credentialIds: string[]) {
  const c = await prompt(() =>
    navigator.credentials.get({
      publicKey: {
        rpId,
        challenge: random(32),
        allowCredentials: descriptors(credentialIds),
        userVerification: "required",
        extensions: prf,
      },
    }),
  );
  const secret = secretOf(c);
  if (!secret) throw new Error(NO_PRF);
  return {
    credentialId: toBase64url(c.rawId),
    opener: { kind: "passkey", secret } as Opener,
  };
}

export async function createPasskey(rpId: string, existing: string[]) {
  const c = await prompt(() =>
    navigator.credentials.create({
      publicKey: {
        rp: { id: rpId, name: "Hi Shivam admin" },
        // A new id each time: the same one would replace the passkey a synced keychain already has.
        user: {
          id: random(16),
          name: "Locked files",
          displayName: "Locked files",
        },
        challenge: random(32),
        pubKeyCredParams: [-7, -8, -257].map((alg) => ({
          type: "public-key" as const,
          alg,
        })),
        excludeCredentials: descriptors(existing),
        authenticatorSelection: {
          residentKey: "required",
          userVerification: "required",
        },
        extensions: prf,
      },
    }),
  );
  const credentialId = toBase64url(c.rawId);
  const secret = secretOf(c);
  if (secret)
    return { credentialId, opener: { kind: "passkey", secret } as Opener };
  if (!c.getClientExtensionResults().prf?.enabled) throw new Error(NO_PRF);
  // Many authenticators only answer on a sign-in, so ask once more.
  return askPasskey(rpId, [credentialId]);
}
