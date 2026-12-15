import { useMutation, useQuery } from "@tanstack/react-query";
import {
  CircleAlert,
  Loader2,
  RotateCcw,
  Send,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { QrCode } from "@/components/ui/qr-code";
import { api, call } from "@/lib/api";

function useSecondsLeft(until: Date | string | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [until]);
  return until
    ? Math.max(0, Math.round((new Date(until).getTime() - now) / 1000))
    : 0;
}
const mmss = (s: number) =>
  `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/**
 * Sign-in through @hishivambot: a one-time t.me link (QR on desktop), confirmed with a tap in Telegram.
 * This page polls; the poll secret is an http-only cookie, so only this browser can finish the sign-in.
 */
export function TelegramLogin({ onSignedIn }: { onSignedIn: () => void }) {
  const start = useMutation({
    mutationFn: () => call(api.auth.telegram.start.post()),
  });
  const req = start.data;
  const secondsLeft = useSecondsLeft(req?.expiresAt);
  const started = useRef(false);

  const poll = useQuery({
    queryKey: ["auth", "poll", req?.link],
    queryFn: () => call(api.auth.telegram.poll.post()),
    enabled: !!req && secondsLeft > 0,
    refetchInterval: (q) =>
      q.state.data?.status === "pending" || !q.state.data ? 1500 : false,
    refetchIntervalInBackground: true,
    gcTime: 0,
    staleTime: 0,
  });
  const status = poll.data?.status ?? "pending";

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    start.mutate();
  }, [start]);

  useEffect(() => {
    if (status === "signed_in") onSignedIn();
  }, [status, onSignedIn]);

  const restart = () => start.mutate();

  if (start.isPending || (!req && !start.error))
    return (
      <div className="grid place-items-center gap-3 py-12 text-sm text-muted">
        <Loader2 className="size-6 animate-spin text-accent" />
        Preparing a sign-in link…
      </div>
    );

  const failed = start.error ?? poll.error;
  const over =
    status === "expired" ||
    status === "denied" ||
    (status === "pending" && secondsLeft === 0);
  if (failed || over || !req)
    return (
      <div className="space-y-4">
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-danger" />
          {failed?.message ??
            (status === "denied"
              ? "You tapped “Not me” in Telegram, so nothing happened."
              : "That request expired. Start a fresh one.")}
        </p>
        <Button
          variant="primary"
          className="w-full"
          onClick={restart}
          pending={start.isPending}
        >
          <RotateCcw /> Start again
        </Button>
      </div>
    );

  if (status === "signed_in")
    return (
      <div className="grid place-items-center gap-3 py-12 text-sm">
        <ShieldCheck className="size-8 text-accent" />
        Signed in. Opening the admin…
      </div>
    );

  return (
    <div className="space-y-6">
      <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
        <QrCode
          value={req.link}
          label={`QR code that opens @${req.bot} in Telegram`}
          className="mx-auto hidden size-40 rounded-xl sm:block"
        />
        <ol className="space-y-4 text-sm">
          <li>
            <span className="font-semibold">
              1. Open <span className="font-mono text-accent">@{req.bot}</span>
            </span>
            <span className="block text-muted">
              <span className="hidden sm:inline">
                Scan the code with your phone, or use the button.{" "}
              </span>
              Telegram opens the bot; press <b>Start</b>.
            </span>
          </li>
          <li>
            <span className="font-semibold">
              2. Check the code, then tap “Sign in”
            </span>
            <span className="block text-muted">
              The bot shows this code with the request. Only confirm if it
              matches.
            </span>
          </li>
        </ol>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-bg/60 px-4 py-3">
        <span className="text-xs font-semibold tracking-wide text-muted uppercase">
          Code
        </span>
        <span
          className="font-mono text-2xl font-bold tracking-[0.3em] text-accent"
          aria-live="off"
        >
          {req.code}
        </span>
      </div>

      <a
        href={req.link}
        target="_blank"
        rel="noreferrer"
        className={buttonClass("primary", "md", "h-12 w-full text-base")}
      >
        <Send /> Open Telegram
      </a>

      <p
        className="flex items-center justify-center gap-2 text-xs text-muted"
        aria-live="polite"
      >
        <Loader2 className="size-3.5 animate-spin" /> Waiting for your tap ·
        expires in {mmss(secondsLeft)}
      </p>
    </div>
  );
}
