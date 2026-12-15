import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { LogOut, MonitorSmartphone } from "lucide-react";
import { useState } from "react";
import { Page } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm";
import { type Column, DataTable } from "@/components/ui/data-table";
import { api, call, callMsg } from "@/lib/api";
import { ago, dateTime, device } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { toast } from "@/lib/toast";

export const Route = createFileRoute("/_admin/sessions")({
  component: SessionsPage,
});

const sessionsQuery = {
  queryKey: qk.sessions,
  queryFn: () => call(api.admin.sessions.get()),
};
type Session = Awaited<ReturnType<typeof sessionsQuery.queryFn>>[number];

function SessionsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery(sessionsQuery);
  const [confirmOthers, setConfirmOthers] = useState(false);
  const done = ({ message }: { message: string }) => {
    toast.ok(message);
    void qc.invalidateQueries({ queryKey: qk.sessions });
  };
  const revoke = useMutation({
    mutationFn: (id: number) => callMsg(api.admin.sessions({ id }).delete()),
    onSuccess: done,
    onError: (e) => toast.error(e),
  });
  const others = useMutation({
    mutationFn: () => callMsg(api.admin.sessions["revoke-others"].post()),
    onSuccess: (r) => {
      done(r);
      setConfirmOthers(false);
    },
    onError: (e) => toast.error(e),
  });
  const otherCount = data?.filter((s) => !s.current).length ?? 0;

  const columns: Column<Session>[] = [
    {
      id: "device",
      header: "Device",
      cell: (s) => (
        <span className="flex items-center gap-3">
          <MonitorSmartphone className="size-4 shrink-0 text-muted" />
          <span className="min-w-0">
            <span className="flex items-center gap-2 font-medium">
              {device(s.userAgent)}{" "}
              {s.current && <Badge tone="ok">this one</Badge>}
            </span>
            <span className="block font-mono text-xs text-muted">
              {s.ip ?? "IP unknown"}
            </span>
          </span>
        </span>
      ),
    },
    {
      id: "seen",
      header: "Last active",
      cell: (s) => (
        <span title={dateTime(s.lastSeenAt)}>{ago(s.lastSeenAt)}</span>
      ),
    },
    {
      id: "since",
      header: "Signed in",
      className: "hidden md:table-cell",
      cell: (s) => <span className="text-muted">{dateTime(s.createdAt)}</span>,
    },
    {
      id: "expires",
      header: "Expires",
      className: "hidden md:table-cell",
      cell: (s) => <span className="text-muted">{ago(s.expiresAt)}</span>,
    },
    {
      id: "act",
      header: <span className="sr-only">Actions</span>,
      className: "text-right",
      cell: (s) =>
        s.current ? null : (
          <Button
            size="sm"
            variant="danger"
            onClick={() => revoke.mutate(s.id)}
            pending={revoke.isPending && revoke.variables === s.id}
          >
            <LogOut /> Sign out
          </Button>
        ),
    },
  ];

  return (
    <Page>
      <PageHeader
        title="Sessions"
        hint="Signed-in browsers. A session ends after 7 days without use, and 30 days after sign-in at the latest."
        actions={
          <Button
            variant="danger"
            onClick={() => setConfirmOthers(true)}
            disabled={!otherCount}
          >
            <LogOut /> Sign out all others
          </Button>
        }
      />
      <Card>
        <DataTable
          columns={columns}
          rows={data}
          isLoading={isLoading}
          rowKey={(s) => s.id}
        />
      </Card>
      <ConfirmDialog
        open={confirmOthers}
        title={`Sign out ${otherCount} other session${otherCount === 1 ? "" : "s"}?`}
        confirmLabel="Sign them out"
        pending={others.isPending}
        onClose={() => setConfirmOthers(false)}
        onConfirm={() => others.mutate()}
      >
        Every browser but this one is signed out at once.
      </ConfirmDialog>
    </Page>
  );
}
