import { SITE_DOMAIN, SITE_URL } from "@hishivam/config/app";
import { Link, useRouterState } from "@tanstack/react-router";
import { Ellipsis, ExternalLink, LogOut, Moon, Sun, X } from "lucide-react";
import { type ReactNode, Suspense, useEffect, useRef, useState } from "react";
import { GlobalProgressBar, PageSkeleton } from "@/components/ui/skeleton";
import { type MenuItem, menu } from "@/config/menu";
import { useLogout } from "@/hooks/use-auth";
import { useRoutePreload } from "@/hooks/use-route-preload";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

/** "/" is only active on itself; other items also on their sub-pages (/projects/x). */
function useIsActive() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (item: MenuItem) =>
    item.path === "/"
      ? path === "/"
      : path === item.path || path.startsWith(`${item.path}/`);
}

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Admin home">
      <span className="grid size-9 place-items-center rounded-xl bg-[#07090d] font-mono text-base font-bold text-[#c6ff3d] ring-1 ring-line">
        S_
      </span>
      <span className="leading-tight">
        <span className="block font-display text-sm font-bold">Hi Shivam</span>
        <span className="block font-mono text-[10px] tracking-widest text-muted uppercase">
          admin
        </span>
      </span>
    </Link>
  );
}

function ThemeButton({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={
        theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
      }
      className={cn(
        "grid size-9 cursor-pointer place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg",
        className,
      )}
    >
      {theme === "dark" ? (
        <Sun className="size-4" />
      ) : (
        <Moon className="size-4" />
      )}
    </button>
  );
}

function LogoutButton({ withLabel }: { withLabel?: boolean }) {
  const { logout, isLoggingOut } = useLogout();
  return (
    <button
      type="button"
      onClick={logout}
      disabled={isLoggingOut}
      aria-label="Sign out"
      className="flex h-9 cursor-pointer items-center gap-2 rounded-lg px-2.5 text-sm font-semibold text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-50"
    >
      <LogOut className="size-4" />
      {withLabel && "Sign out"}
    </button>
  );
}

/** Sidebar from lg; top bar + bottom tabs below. The document scrolls. */
export function AppShell({ children }: { children: ReactNode }) {
  const preload = useRoutePreload(menu);
  const isActive = useIsActive();
  return (
    <div className="min-h-dvh lg:flex">
      <GlobalProgressBar />
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-surface/70 backdrop-blur lg:flex">
        <div className="flex h-16 items-center px-5">
          <Brand />
        </div>
        <nav
          aria-label="Main"
          className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3"
        >
          {menu.map((item) => (
            <Link
              key={item.id}
              to={item.path}
              onPointerEnter={() => preload(item)}
              onPointerDown={() => preload(item)}
              onFocus={() => preload(item)}
              aria-current={isActive(item) ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                isActive(item)
                  ? "bg-accent text-accent-ink"
                  : "text-muted hover:bg-surface-2 hover:text-fg",
              )}
            >
              <item.icon className="size-[18px] shrink-0" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="space-y-1 border-t border-line p-3">
          <a
            href={SITE_URL}
            target="_blank"
            rel="noreferrer"
            className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-sm font-semibold text-muted hover:bg-surface-2 hover:text-fg"
          >
            <ExternalLink className="size-4" /> {SITE_DOMAIN}
          </a>
          <div className="flex items-center justify-between">
            <LogoutButton withLabel />
            <ThemeButton />
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-bg/80 px-4 backdrop-blur lg:hidden">
          <Brand />
          <div className="flex items-center gap-1">
            <ThemeButton />
            <LogoutButton />
          </div>
        </header>
        <main className="flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-10">
          <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
        </main>
        <BottomBar onPreload={preload} isActive={isActive} />
      </div>
    </div>
  );
}

function BottomBar({
  onPreload,
  isActive,
}: {
  onPreload: (i: MenuItem) => void;
  isActive: (i: MenuItem) => boolean;
}) {
  const tabs = menu.filter((m) => m.tab);
  const more = menu.filter((m) => !m.tab);
  const [open, setOpen] = useState(false);
  const sheet = useRef<HTMLDialogElement>(null);
  const path = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    const d = sheet.current;
    if (open && d && !d.open) d.showModal();
    if (!open && d?.open) d.close();
  }, [open]);
  useEffect(() => setOpen(false), [path]);
  const moreActive = more.some(isActive);
  const tabCls = (active: boolean) =>
    cn(
      "flex flex-1 cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-semibold",
      active ? "text-accent" : "text-muted",
    );
  return (
    <>
      <nav
        aria-label="Tabs"
        className="fixed inset-x-0 bottom-0 z-30 flex h-[calc(4rem+env(safe-area-inset-bottom))] border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        {tabs.map((item) => (
          <Link
            key={item.id}
            to={item.path}
            onPointerDown={() => onPreload(item)}
            aria-current={isActive(item) ? "page" : undefined}
            className={tabCls(isActive(item))}
          >
            <item.icon className="size-5" />
            {item.short ?? item.label}
          </Link>
        ))}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={tabCls(moreActive)}
          aria-haspopup="dialog"
        >
          <Ellipsis className="size-5" />
          More
        </button>
      </nav>
      <dialog
        ref={sheet}
        onClose={() => setOpen(false)}
        aria-label="More pages"
        className="mt-auto mb-0 w-full max-w-none rounded-t-3xl border border-line bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-fg"
      >
        <div className="mb-3 flex items-center justify-between">
          <p className="font-display font-semibold">More</p>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            className="grid size-9 cursor-pointer place-items-center rounded-lg text-muted hover:bg-surface-2"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {more.map((item) => (
            <Link
              key={item.id}
              to={item.path}
              onPointerDown={() => onPreload(item)}
              className={cn(
                "flex items-center gap-3 rounded-xl border px-3 py-3 text-sm font-semibold",
                isActive(item) ? "border-accent text-accent" : "border-line",
              )}
            >
              <item.icon className="size-5" /> {item.label}
            </Link>
          ))}
          <a
            href={SITE_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-xl border border-line px-3 py-3 text-sm font-semibold"
          >
            <ExternalLink className="size-5" /> {SITE_DOMAIN}
          </a>
        </div>
      </dialog>
    </>
  );
}

/** Centred page container shared by every page (the skeleton uses the same paddings). */
export function Page({
  children,
  narrow,
}: {
  children: ReactNode;
  narrow?: boolean;
}) {
  return (
    <div
      className={cn(
        "mx-auto p-4 sm:p-6 lg:p-8",
        narrow ? "max-w-3xl" : "max-w-6xl",
      )}
    >
      {children}
    </div>
  );
}
