import { createFileRoute } from "@tanstack/react-router";
import { Bot, Mail, MailOpen, Phone, Trash2 } from "lucide-react";
import { useState } from "react";
import { Page } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, Empty, PageHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm";
import { Input } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import {
  type Message,
  messagesQuery,
  useDeleteMessage,
  useMarkRead,
  useMessages,
} from "@/hooks/use-messages";
import { ago, dateTime } from "@/lib/format";

export const Route = createFileRoute("/_admin/messages")({
  loader: ({ context }) => context.queryClient.prefetchQuery(messagesQuery),
  component: MessagesPage,
});

function MessagesPage() {
  const { data } = useMessages();
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const shown = data?.filter((m) =>
    [m.name, m.email, m.phone, m.agent, m.text].some((v) =>
      v?.toLowerCase().includes(q),
    ),
  );
  const unread = data?.filter((m) => !m.readAt).length;
  return (
    <Page narrow>
      <PageHeader
        title={unread ? `Messages (${unread} unread)` : "Messages"}
        hint="From the form on your website and from AI agents. Each one also goes to your Telegram."
        actions={
          <Input
            type="search"
            aria-label="Search messages"
            placeholder="Search messages"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="sm:w-56"
          />
        }
      />
      {!shown ? (
        <Card>
          <TableSkeleton rows={3} />
        </Card>
      ) : shown.length ? (
        <ul className="space-y-4">
          {shown.map((m) => (
            <li key={m.id}>
              <MessageCard message={m} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty>{q ? "No message matches." : "No messages yet."}</Empty>
      )}
    </Page>
  );
}

function MessageCard({ message: m }: { message: Message }) {
  const mark = useMarkRead();
  const remove = useDeleteMessage();
  const [confirm, setConfirm] = useState(false);
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="min-w-0 font-semibold break-words">{m.name}</h2>
        {!m.readAt && <Badge tone="ok">New</Badge>}
        {m.agent && (
          <span className="flex min-w-0 items-center gap-1 text-xs text-muted">
            <Bot className="size-3.5 shrink-0" /> sent by {m.agent}
          </span>
        )}
        <span
          className="ml-auto text-xs text-muted"
          title={dateTime(m.createdAt)}
        >
          {ago(m.createdAt)}
        </span>
      </div>
      <p className="mt-3 text-sm leading-relaxed break-words whitespace-pre-wrap">
        {m.text}
      </p>
      {!m.deliveredAt && (
        <p className="mt-3 text-xs text-muted">
          Not on Telegram yet. The server keeps trying.
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {m.email && (
          <a
            href={`mailto:${encodeURIComponent(m.email).replace("%40", "@")}`}
            className={buttonClass("outline", "sm")}
          >
            <Mail /> <span className="break-all">{m.email}</span>
          </a>
        )}
        {m.phone && (
          <a
            href={`tel:${m.phone.replace(/[^+\d]/g, "")}`}
            className={buttonClass("outline", "sm")}
          >
            <Phone /> {m.phone}
          </a>
        )}
        {!m.email && !m.phone && (
          <span className="text-xs text-muted">No email or phone given.</span>
        )}
        <div className="ml-auto flex items-center gap-1">
          <Button
            size="sm"
            variant="ghost"
            pending={mark.isPending}
            onClick={() => mark.mutate({ id: m.id, read: !m.readAt })}
          >
            {!mark.isPending && (m.readAt ? <Mail /> : <MailOpen />)}
            {m.readAt ? "Mark unread" : "Mark read"}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Delete the message from ${m.name}`}
            onClick={() => setConfirm(true)}
          >
            <Trash2 />
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirm}
        title={`Delete the message from ${m.name}?`}
        confirmLabel="Delete"
        pending={remove.isPending}
        onClose={() => setConfirm(false)}
        onConfirm={() =>
          remove.mutate(m.id, { onSuccess: () => setConfirm(false) })
        }
      >
        It's deleted here for good. The copy in Telegram stays.
      </ConfirmDialog>
    </Card>
  );
}
