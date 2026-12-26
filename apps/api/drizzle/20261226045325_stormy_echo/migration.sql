CREATE TABLE `messages` (
	`id` text PRIMARY KEY,
	`name` text NOT NULL,
	`contact` text NOT NULL,
	`agent` text,
	`text` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL
);
--> statement-breakpoint
ALTER TABLE `profile` DROP COLUMN `whatsapp`;