import Elysia from "elysia";
import { vaultService } from "$/lib/services";
import { ok } from "$/lib/utils";
import {
  idParams,
  passkeyBody,
  recoveryBody,
  vaultCreateBody,
} from "$/lib/validations";
import { protectedAdmin } from "$/pre-processor";

/** What the browser needs to open the locked files: useless without a passkey or the recovery code. */
export const vaultController = new Elysia({
  name: "admin_vault_controller",
  prefix: "/vault",
})
  .use(protectedAdmin)
  .get("/", () => ok(vaultService.get()))
  .post(
    "/",
    ({ body }) => {
      vaultService.create(body);
      return ok(null, "Locked files are set up");
    },
    { body: vaultCreateBody },
  )
  .post(
    "/passkeys",
    ({ body }) => {
      vaultService.addPasskey(body);
      return ok(null, "Passkey added");
    },
    { body: passkeyBody },
  )
  .delete(
    "/passkeys/:id",
    ({ params }) => {
      vaultService.removePasskey(params.id);
      return ok(null, "Passkey removed");
    },
    { params: idParams },
  )
  .put(
    "/recovery",
    ({ body }) => {
      vaultService.replaceRecovery(body.wrapped);
      return ok(null, "Recovery code replaced");
    },
    { body: recoveryBody },
  );
