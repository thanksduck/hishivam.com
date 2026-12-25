CREATE TABLE `posts` (
	`slug` text PRIMARY KEY,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`body` text NOT NULL,
	`tags` text NOT NULL,
	`project_slug` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`publish_at` integer,
	`created_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL,
	CONSTRAINT `fk_posts_project_slug_projects_slug_fk` FOREIGN KEY (`project_slug`) REFERENCES `projects`(`slug`) ON DELETE SET NULL
);
--> statement-breakpoint
CREATE INDEX `posts_project_idx` ON `posts` (`project_slug`);