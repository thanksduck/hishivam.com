import { Upload } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { useUploadFiles } from "@/hooks/use-files";

/** Any file type. On a phone the picker also offers the camera and, on an iPhone, Scan Documents. */
export function UploadButton({ locked }: { locked: boolean }) {
  const upload = useUploadFiles(locked);
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        aria-label={locked ? "Files to lock" : "Files to upload"}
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
        {upload.isPending ? "Uploading…" : "Add files"}
      </Button>
    </>
  );
}
