CREATE TABLE `person` (
	`id` text PRIMARY KEY,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`created` text,
	`role` text,
	`org` text,
	`email` text,
	`phone` text,
	CONSTRAINT `fk_person_id_type_object_id_type_fk` FOREIGN KEY (`id`,`type`) REFERENCES `object`(`id`,`type`) ON DELETE CASCADE,
	CONSTRAINT "person_id_not_null" CHECK("id" IS NOT NULL),
	CONSTRAINT "person_id_format" CHECK("id" GLOB 'PE-[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]-[0-9][0-9][0-9][0-9][0-9][0-9]-[a-z0-9][a-z0-9][a-z0-9]'),
	CONSTRAINT "person_type" CHECK("type" in ('person', 'you')),
	CONSTRAINT "person_title_not_blank" CHECK(trim("title") <> '')
);
--> statement-breakpoint
CREATE TABLE `object` (
	`id` text PRIMARY KEY,
	`type` text NOT NULL,
	CONSTRAINT `object_id_type_unique` UNIQUE(`id`,`type`),
	CONSTRAINT "object_id_not_null" CHECK("id" IS NOT NULL)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `person_only_one_you` ON `person` (`type`) WHERE "person"."type" = 'you';