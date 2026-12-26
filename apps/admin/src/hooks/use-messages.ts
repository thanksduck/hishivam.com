import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api, call, callMsg } from "@/lib/api";
import { qk } from "@/lib/query-keys";
import { toast } from "@/lib/toast";

export const messagesQuery = queryOptions({
  queryKey: qk.messages,
  queryFn: () => call(api.admin.messages.get()),
  refetchInterval: 60_000,
});
export const useMessages = () => useQuery(messagesQuery);
export type Message = NonNullable<
  ReturnType<typeof useMessages>["data"]
>[number];

function useMessageWrite<V>(write: (v: V) => Promise<{ message: string }>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: write,
    onSuccess: ({ message }) => {
      toast.ok(`${message}.`);
      return qc.invalidateQueries({ queryKey: qk.messages });
    },
    onError: (e) => toast.error(e),
  });
}

export const useMarkRead = () =>
  useMessageWrite(({ id, read }: { id: string; read: boolean }) =>
    callMsg(api.admin.messages({ id }).read.put({ read })),
  );
export const useDeleteMessage = () =>
  useMessageWrite((id: string) => callMsg(api.admin.messages({ id }).delete()));
