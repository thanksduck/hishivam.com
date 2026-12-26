import type { LucideIcon } from "lucide-react";
import {
  Blocks,
  Briefcase,
  Files,
  FolderKanban,
  Hammer,
  Images,
  LayoutDashboard,
  Link2,
  MessageSquare,
  MonitorSmartphone,
  PenLine,
  UserRound,
} from "lucide-react";
import type { FileRouteTypes } from "@/routeTree.gen";

export type MenuItem = {
  id: string;
  label: string;
  /** Shorter label for the phone tab bar. */
  short?: string;
  icon: LucideIcon;
  path: FileRouteTypes["to"];
  /** In the phone tab bar (the rest go under "More"). */
  tab?: boolean;
};

export const menu: MenuItem[] = [
  {
    id: "overview",
    label: "Overview",
    short: "Home",
    icon: LayoutDashboard,
    path: "/",
    tab: true,
  },
  {
    id: "messages",
    label: "Messages",
    icon: MessageSquare,
    path: "/messages",
    tab: true,
  },
  {
    id: "projects",
    label: "Projects",
    icon: FolderKanban,
    path: "/projects",
    tab: true,
  },
  { id: "posts", label: "Posts", icon: PenLine, path: "/posts" },
  {
    id: "profile",
    label: "Profile",
    icon: UserRound,
    path: "/profile",
  },
  { id: "gallery", label: "Gallery", icon: Images, path: "/gallery" },
  { id: "files", label: "Files", icon: Files, path: "/files", tab: true },
  {
    id: "links",
    label: "Profile links",
    short: "Links",
    icon: Link2,
    path: "/links",
  },
  {
    id: "experience",
    label: "Experience",
    icon: Briefcase,
    path: "/experience",
  },
  { id: "skills", label: "Skills", icon: Blocks, path: "/skills" },
  { id: "builds", label: "Builds", icon: Hammer, path: "/builds", tab: true },
  {
    id: "sessions",
    label: "Sessions",
    icon: MonitorSmartphone,
    path: "/sessions",
  },
];
