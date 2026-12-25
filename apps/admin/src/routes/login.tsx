import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";
import { z } from "zod";
import { TelegramLogin } from "@/components/auth/telegram-login";
import { meQuery } from "@/hooks/use-auth";
import { lockVault } from "@/lib/vault-session";

/** Only same-app paths: never send someone to another site after sign-in. */
const zRedirect = z
  .string()
  .regex(/^\/(?!\/)/)
  .optional()
  .catch(undefined);

export const Route = createFileRoute("/login")({
  validateSearch: z.object({ redirect: zRedirect }),
  beforeLoad: async ({ context, search }) => {
    lockVault();
    const me = await context.queryClient
      .ensureQueryData(meQuery)
      .catch(() => null);
    if (me) throw redirect({ href: search.redirect ?? "/" });
  },
  component: LoginPage,
});

function LoginPage() {
  const { redirect: to } = Route.useSearch();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const done = useCallback(async () => {
    // the cached `me` is null (signed out) and inactive: fetch it fresh, or the guard bounces back here
    await qc.fetchQuery({ ...meQuery, staleTime: 0 });
    await navigate({ href: to ?? "/" });
  }, [qc, navigate, to]);

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-[#07090d] font-mono text-lg font-bold text-[#c6ff3d] ring-1 ring-line">
            S_
          </span>
          <div>
            <h1 className="font-display text-xl font-bold">
              Sign in to the admin
            </h1>
            <p className="text-sm text-muted">
              hishivam.com content, builds and releases
            </p>
          </div>
        </div>
        <section className="rounded-2xl border border-line bg-surface/90 p-5 shadow-2xl sm:p-7">
          <TelegramLogin onSignedIn={done} />
        </section>
        <p className="mt-4 text-center text-xs text-muted">
          Only Shivam's Telegram account can confirm a sign-in.
        </p>
      </div>
    </main>
  );
}
