import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

/** "← Projects" above an edit page's title. */
export function BackLink({
  to,
  label,
}: {
  to: "/projects" | "/posts" | "/experience" | "/skills";
  label: string;
}) {
  return (
    <Link
      to={to}
      className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg"
    >
      <ArrowLeft className="size-4" /> {label}
    </Link>
  );
}
