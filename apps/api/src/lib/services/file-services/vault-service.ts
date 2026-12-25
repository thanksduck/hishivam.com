import { asc, eq } from "drizzle-orm";
import type { DB } from "$/db";
import { type SelectVaultKey, vaultKeysTable } from "$/db/schema";
import { RP_ID } from "$/env";
import { AppError } from "$/lib/errors";
import type { PasskeyBody, VaultCreateBody } from "$/lib/validations";
import { LIMITS } from "$/types/limits";

const RECOVERY = { kind: "recovery", label: "Recovery code" } as const;

/** Keeps the encrypted copies of the locked files' key. All the encryption is in the browser. */
class VaultService {
  #db: DB | null = null;
  #keys: SelectVaultKey[] = [];

  initialize(db: DB) {
    this.#db = db;
    this.#load();
  }

  get #conn() {
    if (!this.#db) throw new Error("vaultService.initialize() was not called");
    return this.#db;
  }

  #load() {
    this.#keys = this.#conn
      .select()
      .from(vaultKeysTable)
      .orderBy(asc(vaultKeysTable.id))
      .all();
  }

  exists = () => this.#keys.length > 0;

  get() {
    return { rpId: RP_ID, keys: this.#keys };
  }

  /** Once only: a second key would make the files locked with the first unreadable. */
  create({ passkey, recovery }: VaultCreateBody) {
    if (this.exists())
      throw new AppError(409, "Locked files are already set up.");
    this.#conn
      .insert(vaultKeysTable)
      .values([
        { kind: "passkey", ...passkey },
        { ...RECOVERY, ...recovery },
      ])
      .run();
    this.#load();
  }

  addPasskey(passkey: PasskeyBody) {
    if (!this.exists()) throw new AppError(409, "Set up locked files first.");
    const passkeys = this.#keys.filter((k) => k.kind === "passkey");
    if (passkeys.length >= LIMITS.vault.passkeys)
      throw new AppError(409, "Too many passkeys. Remove one first.");
    if (passkeys.some((k) => k.credentialId === passkey.credentialId))
      throw new AppError(409, "This passkey is already added.");
    this.#conn
      .insert(vaultKeysTable)
      .values({ kind: "passkey", ...passkey })
      .run();
    this.#load();
  }

  /** The recovery code always stays, so there is a way in without any passkey. */
  removePasskey(id: number) {
    const k = this.#keys.find((r) => r.id === id && r.kind === "passkey");
    if (!k) throw new AppError(404, "No such passkey.");
    this.#conn.delete(vaultKeysTable).where(eq(vaultKeysTable.id, id)).run();
    this.#load();
  }

  replaceRecovery(wrapped: string) {
    if (!this.exists()) throw new AppError(409, "Set up locked files first.");
    this.#conn
      .update(vaultKeysTable)
      .set({ wrapped })
      .where(eq(vaultKeysTable.kind, "recovery"))
      .run();
    this.#load();
  }
}

export const vaultService = new VaultService();
