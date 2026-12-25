import { PHOTO_SIZE } from "@hishivam/config/app";
import { createFileRoute } from "@tanstack/react-router";
import { Download, Globe, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Page } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Empty, PageHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm";
import { Skeleton } from "@/components/ui/skeleton";
import {
  galleryQuery,
  type Photo,
  photoUrl,
  useDeletePhoto,
  useGallery,
  useSitePhoto,
  useUploadPhotos,
} from "@/hooks/use-gallery";
import { ago, dateTime, fileSize } from "@/lib/format";
import { PHOTO_TYPES } from "@/lib/photo";

export const Route = createFileRoute("/_admin/gallery")({
  loader: ({ context }) => context.queryClient.prefetchQuery(galleryQuery),
  component: GalleryPage,
});

const GRID = "grid gap-4 sm:grid-cols-2 xl:grid-cols-3";

function GalleryPage() {
  const { data: photos } = useGallery();
  const upload = useUploadPhotos();
  const input = useRef<HTMLInputElement>(null);
  return (
    <Page>
      <PageHeader
        title="Gallery"
        hint="Your photos, kept private. Download one anytime, or pick the one the website shows: only its square copy goes public, without location data."
        actions={
          <>
            <input
              ref={input}
              type="file"
              multiple
              accept={PHOTO_TYPES.join(",")}
              aria-label="Photos to upload"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                const files = [...(e.target.files ?? [])];
                e.target.value = "";
                if (files.length) upload.mutate(files);
              }}
            />
            <Button
              variant="primary"
              pending={upload.isPending}
              onClick={() => input.current?.click()}
            >
              {!upload.isPending && <Upload />}
              {upload.isPending ? "Uploading…" : "Upload photos"}
            </Button>
          </>
        }
      />
      {!photos ? (
        <output className={GRID} aria-label="Loading">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="aspect-[4/5] rounded-2xl" />
          ))}
        </output>
      ) : photos.length ? (
        <ul className={GRID}>
          {photos.map((p) => (
            <PhotoCard key={p.id} photo={p} />
          ))}
        </ul>
      ) : (
        <Empty>No photos yet. Upload a JPEG, PNG or WebP.</Empty>
      )}
    </Page>
  );
}

function PhotoCard({ photo: p }: { photo: Photo }) {
  const use = useSitePhoto();
  const remove = useDeletePhoto();
  const [confirm, setConfirm] = useState(false);
  const download = buttonClass("outline", "sm");
  return (
    <li className="overflow-hidden rounded-2xl border border-line bg-surface/80">
      <img
        src={photoUrl(p.id, "web")}
        alt={p.name}
        width={PHOTO_SIZE}
        height={PHOTO_SIZE}
        loading="lazy"
        className="aspect-square w-full bg-surface-2 object-cover"
      />
      <div className="space-y-4 p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h2 className="min-w-0 truncate font-semibold" title={p.name}>
              {p.name}
            </h2>
            {p.onSite && <Badge tone="ok">On website</Badge>}
          </div>
          <p className="mt-1 text-xs text-muted" title={dateTime(p.createdAt)}>
            {p.width} × {p.height} · {fileSize(p.bytes)} · {ago(p.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={photoUrl(p.id, "original", true)}
            download
            className={download}
          >
            <Download /> Original
          </a>
          <a href={photoUrl(p.id, "web", true)} download className={download}>
            <Download /> {PHOTO_SIZE} px square
          </a>
          {!p.onSite && (
            <>
              <Button
                size="sm"
                pending={use.isPending}
                onClick={() => use.mutate(p.id)}
              >
                {!use.isPending && <Globe />} Use on website
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="ml-auto"
                aria-label={`Delete ${p.name}`}
                onClick={() => setConfirm(true)}
              >
                <Trash2 />
              </Button>
            </>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={confirm}
        title={`Delete ${p.name}?`}
        confirmLabel="Delete"
        pending={remove.isPending}
        onClose={() => setConfirm(false)}
        onConfirm={() =>
          remove.mutate(p.id, { onSuccess: () => setConfirm(false) })
        }
      >
        The photo is removed from the gallery. Download it first if you still
        need it.
      </ConfirmDialog>
    </li>
  );
}
