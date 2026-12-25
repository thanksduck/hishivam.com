import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "@/lib/toast";
import { type FileItem, fetchFile } from "./use-files";

function download(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** The system share sheet with a file in it: phones, Safari and Chrome on Windows. */
const CAN_SHARE = !!navigator.canShare?.({
  files: [new File(["x"], "x.pdf", { type: "application/pdf" })],
});

/** Download, and share where the browser can. */
export function useSaveFile(f: FileItem) {
  // A browser only opens the share sheet right after a tap. When a slow download outlasts it, the next tap
  // shares the file fetched by the first.
  const ready = useRef<File | null>(null);
  useEffect(() => {
    ready.current = null;
    return () => {
      ready.current = null;
    };
  }, [f.name]);

  const save = useMutation({
    mutationFn: async () => download(await fetchFile(f)),
    onError: (e) => toast.error(e),
  });
  const share = useMutation({
    mutationFn: async () => {
      const file = ready.current ?? (await fetchFile(f));
      if (!navigator.canShare({ files: [file] })) {
        download(file);
        return toast.ok(
          "This type can't be shared from here, so it downloads.",
        );
      }
      try {
        await navigator.share({ files: [file] });
        ready.current = null;
      } catch (e) {
        const name = (e as DOMException).name;
        if (name === "AbortError") return;
        if (name !== "NotAllowedError") throw e;
        ready.current = file;
        toast.ok("Ready. Tap Share again.");
      }
    },
    onError: (e) => toast.error(e),
  });
  return { save, share: CAN_SHARE ? share : null };
}
