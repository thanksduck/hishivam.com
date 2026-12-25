import {
  Download,
  File,
  FileText,
  Image,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm";
import { type FileItem, useDeleteFile } from "@/hooks/use-files";
import { useSaveFile } from "@/hooks/use-save-file";
import { ago, dateTime, fileSize } from "@/lib/format";
import { RenameDialog } from "./rename-dialog";

export function FileList({
  files,
  search,
  empty,
}: {
  files: FileItem[];
  search: string;
  empty: string;
}) {
  const q = search.trim().toLowerCase();
  const shown = files.filter((f) => f.name.toLowerCase().includes(q));
  if (!shown.length) return <Empty>{q ? "No file matches." : empty}</Empty>;
  return (
    <ul className="divide-y divide-line/60">
      {shown.map((f) => (
        <FileRow key={f.id} file={f} />
      ))}
    </ul>
  );
}

function FileRow({ file: f }: { file: FileItem }) {
  const { save, share } = useSaveFile(f);
  const remove = useDeleteFile();
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const close = () => setDialog(null);
  const Icon = /\.(jpe?g|png|webp|heic|gif)$/i.test(f.name)
    ? Image
    : /\.(pdf|docx?|txt|md)$/i.test(f.name)
      ? FileText
      : File;
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
      <Icon className="size-5 shrink-0 text-muted" />
      <div className="min-w-0 flex-1 basis-40">
        <p className="truncate font-medium" title={f.name}>
          {f.name}
        </p>
        <p className="text-xs text-muted" title={dateTime(f.createdAt)}>
          {fileSize(f.bytes)} · {ago(f.createdAt)}
        </p>
      </div>
      <div className="ml-auto flex items-center gap-1">
        {share && (
          <Button
            size="sm"
            pending={share.isPending}
            onClick={() => share.mutate()}
          >
            {!share.isPending && <Share2 />} Share
          </Button>
        )}
        <Button
          size="sm"
          pending={save.isPending}
          onClick={() => save.mutate()}
        >
          {!save.isPending && <Download />} Download
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label={`Rename ${f.name}`}
          onClick={() => setDialog("rename")}
        >
          <Pencil />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label={`Delete ${f.name}`}
          onClick={() => setDialog("delete")}
        >
          <Trash2 />
        </Button>
      </div>
      {dialog === "rename" && <RenameDialog file={f} onClose={close} />}
      <ConfirmDialog
        open={dialog === "delete"}
        title={`Delete ${f.name}?`}
        confirmLabel="Delete"
        pending={remove.isPending}
        onClose={close}
        onConfirm={() => remove.mutate(f.id, { onSuccess: close })}
      >
        It's deleted for good. Download it first if you still need it.
      </ConfirmDialog>
    </li>
  );
}
