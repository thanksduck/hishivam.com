import { snakeCase } from "drizzle-orm/sqlite-core";
import { vaultKeyKinds } from "$/types/files";
import { timestamps } from "../_columns";

/** The key of the locked files, encrypted once per passkey and once with the recovery code. Neither the key nor
 * what opens it ever reaches the server, so losing every row here loses the locked files. */
export const vaultKeysTable = snakeCase.table("vault_keys", (s) => ({
  id: s.integer().primaryKey({ autoIncrement: true }),
  kind: s.text({ enum: vaultKeyKinds }).notNull(),
  label: s.text().notNull(),
  /** Passkeys only. */
  credentialId: s.text().unique(),
  wrapped: s.text().notNull(),
  ...timestamps(),
}));

export type SelectVaultKey = typeof vaultKeysTable.$inferSelect;
