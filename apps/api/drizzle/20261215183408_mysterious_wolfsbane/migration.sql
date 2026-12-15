CREATE TABLE `experience` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`company` text NOT NULL,
	`role` text NOT NULL,
	`place` text NOT NULL,
	`period` text NOT NULL,
	`current` integer DEFAULT false NOT NULL,
	`points` text NOT NULL,
	`tags` text NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `profile_links` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`label` text NOT NULL,
	`href` text NOT NULL UNIQUE,
	`sort` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `profile` (
	`id` integer PRIMARY KEY DEFAULT 1,
	`name` text NOT NULL,
	`first_name` text NOT NULL,
	`last_name` text NOT NULL,
	`title` text NOT NULL,
	`site_name` text NOT NULL,
	`aliases` text NOT NULL,
	`roles` text NOT NULL,
	`location` text NOT NULL,
	`tagline` text NOT NULL,
	`summary` text NOT NULL,
	`email` text NOT NULL,
	`whatsapp` text NOT NULL,
	`twitter` text NOT NULL,
	`about` text NOT NULL,
	`approach` text NOT NULL,
	`facts` text NOT NULL,
	`education` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL,
	CONSTRAINT "profile_single_row" CHECK("id" = 1)
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`slug` text PRIMARY KEY,
	`title` text NOT NULL,
	`kicker` text NOT NULL,
	`summary` text NOT NULL,
	`description` text NOT NULL,
	`highlights` text NOT NULL,
	`stack` text NOT NULL,
	`role` text NOT NULL,
	`year` text,
	`accent` text NOT NULL,
	`image` text,
	`cover` text,
	`path` text,
	`links` text NOT NULL,
	`phone` text,
	`app_category` text,
	`featured` integer DEFAULT false NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `skill_groups` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`title` text NOT NULL,
	`cmd` text NOT NULL UNIQUE,
	`items` text NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `projects_status_sort_idx` ON `projects` (`status`,`sort`);