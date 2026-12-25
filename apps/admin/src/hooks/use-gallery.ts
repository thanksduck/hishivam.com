import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api, call, callMsg } from "@/lib/api";
import { preparePhoto } from "@/lib/photo";
import { qk } from "@/lib/query-keys";
import { toast } from "@/lib/toast";

export const galleryQuery = queryOptions({
  queryKey: qk.gallery,
  queryFn: () => call(api.admin.gallery.get()),
});
export const useGallery = () => useQuery(galleryQuery);
export type Photo = NonNullable<ReturnType<typeof useGallery>["data"]>[number];

export const photoUrl = (
  id: number,
  kind: "original" | "web",
  download = false,
) => `/api/v1/admin/gallery/${id}/file/${kind}${download ? "?download=1" : ""}`;

/** One at a time; a photo that fails is toasted and the rest still upload. */
export function useUploadPhotos() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (files: File[]) => {
      let added = 0;
      for (const f of files)
        try {
          await call(api.admin.gallery.post(await preparePhoto(f)));
          added++;
        } catch (e) {
          toast.error(e);
        }
      return added;
    },
    onSuccess: (added) => {
      if (added)
        toast.ok(added === 1 ? "Photo added." : `${added} photos added.`);
      void qc.invalidateQueries({ queryKey: qk.gallery });
    },
  });
}

export function useSitePhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => callMsg(api.admin.gallery({ id }).site.put()),
    onSuccess: ({ message }) => {
      toast.ok(`${message}. The site rebuilds in a few seconds.`);
      void qc.invalidateQueries({ queryKey: qk.gallery });
      void qc.invalidateQueries({ queryKey: qk.builds });
    },
    onError: (e) => toast.error(e),
  });
}

export function useDeletePhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => callMsg(api.admin.gallery({ id }).delete()),
    onSuccess: ({ message }) => {
      toast.ok(`${message}.`);
      void qc.invalidateQueries({ queryKey: qk.gallery });
    },
    onError: (e) => toast.error(e),
  });
}
