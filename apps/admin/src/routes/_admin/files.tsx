import { createFileRoute } from "@tanstack/react-router";
import { Lock, LockOpen } from "lucide-react";
import { useState } from "react";
import { FileList } from "@/components/files/file-list";
import { UploadButton } from "@/components/files/upload-button";
import { VaultKeys } from "@/components/files/vault-keys";
import { VaultSetup } from "@/components/files/vault-setup";
import { VaultUnlock } from "@/components/files/vault-unlock";
import { Page } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Empty, PageHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import {
  filesQuery,
  type StoredFile,
  useFiles,
  useLockedFiles,
  useVault,
  type Vault,
  vaultQuery,
} from "@/hooks/use-files";
import { lockVault, useVaultKey } from "@/lib/vault-session";

export const Route = createFileRoute("/_admin/files")({
  loader: ({ context: { queryClient: qc } }) =>
    Promise.all([qc.prefetchQuery(filesQuery), qc.prefetchQuery(vaultQuery)]),
  component: FilesPage,
});

function FilesPage() {
  const { data } = useFiles();
  const { data: vault } = useVault();
  const [search, setSearch] = useState("");
  const locked = data?.files.filter((f) => f.locked);
  const normal = data?.files.filter((f) => !f.locked);
  return (
    <Page>
      <PageHeader
        title="Files"
        hint="Your documents and scans, ready to download or share from any device. Never on the website."
        actions={
          <Input
            type="search"
            aria-label="Search files"
            placeholder="Search files"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="sm:w-56"
          />
        }
      />
      {data && !data.storage ? (
        <Empty>
          File storage isn't set up on the server yet: it needs the S3 or R2
          keys.
        </Empty>
      ) : (
        <div className="space-y-6">
          {locked && vault ? (
            <LockedFiles files={locked} vault={vault} search={search} />
          ) : (
            <Card>
              <TableSkeleton rows={3} />
            </Card>
          )}
          <Card>
            <CardTitle
              title="Normal files"
              hint="Private to your admin, one tap to download. Not encrypted with your passkey."
              action={<UploadButton locked={false} />}
            />
            {normal ? (
              <FileList
                files={normal.map((f) => ({ ...f, name: f.name!, type: "" }))}
                search={search}
                empty="No files yet."
              />
            ) : (
              <TableSkeleton rows={3} />
            )}
          </Card>
        </div>
      )}
    </Page>
  );
}

function LockedFiles({
  files,
  vault,
  search,
}: {
  files: StoredFile[];
  vault: Vault;
  search: string;
}) {
  const key = useVaultKey();
  const ready = vault.keys.length > 0;
  const Icon = key ? LockOpen : Lock;
  return (
    <Card>
      <CardTitle
        title={
          <span className="flex items-center gap-2">
            <Icon className="size-5 text-accent" /> Locked files
          </span>
        }
        action={
          ready &&
          key && (
            <div className="flex gap-2">
              <Button onClick={lockVault}>
                <Lock /> Lock
              </Button>
              <UploadButton locked />
            </div>
          )
        }
      />
      {!ready ? (
        <VaultSetup vault={vault} />
      ) : key ? (
        <OpenVault files={files} vault={vault} search={search} />
      ) : (
        <VaultUnlock vault={vault} count={files.length} />
      )}
    </Card>
  );
}

function OpenVault({
  files,
  vault,
  search,
}: {
  files: StoredFile[];
  vault: Vault;
  search: string;
}) {
  const { data } = useLockedFiles(files);
  return (
    <>
      {data ? (
        <FileList files={data} search={search} empty="No locked files yet." />
      ) : (
        <TableSkeleton rows={2} />
      )}
      <VaultKeys vault={vault} />
    </>
  );
}
