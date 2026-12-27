CREATE TABLE `area` (
	`uuid` text PRIMARY KEY,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`created` text,
	CONSTRAINT `fk_area_uuid_type_object_uuid_type_fk` FOREIGN KEY (`uuid`,`type`) REFERENCES `object`(`uuid`,`type`) ON DELETE CASCADE,
	CONSTRAINT "area_type" CHECK("type" in ('area'))
);
--> statement-breakpoint
CREATE TABLE `object` (
	`uuid` text PRIMARY KEY,
	`type` text NOT NULL,
	CONSTRAINT `object_uuid_type_unique` UNIQUE(`uuid`,`type`)
);
--> statement-breakpoint
CREATE TABLE `person` (
	`uuid` text PRIMARY KEY,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`role` text,
	`org` text,
	`email` text,
	`phone` text,
	`created` text,
	CONSTRAINT `fk_person_uuid_type_object_uuid_type_fk` FOREIGN KEY (`uuid`,`type`) REFERENCES `object`(`uuid`,`type`) ON DELETE CASCADE,
	CONSTRAINT "person_type" CHECK("type" in ('person', 'you'))
);
--> statement-breakpoint
CREATE TABLE `project` (
	`uuid` text PRIMARY KEY,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`created` text,
	CONSTRAINT `fk_project_uuid_type_object_uuid_type_fk` FOREIGN KEY (`uuid`,`type`) REFERENCES `object`(`uuid`,`type`) ON DELETE CASCADE,
	CONSTRAINT "project_type" CHECK("type" in ('project'))
);
--> statement-breakpoint
CREATE TABLE `action` (
	`number` integer PRIMARY KEY AUTOINCREMENT,
	`uuid` text NOT NULL UNIQUE,
	`time` text NOT NULL,
	`name` text NOT NULL,
	`target` integer,
	`undone_by` integer
);
--> statement-breakpoint
CREATE TABLE `column_change` (
	`action` integer NOT NULL,
	`position` integer NOT NULL,
	`column_name` text NOT NULL,
	`before` blob,
	`after` blob,
	CONSTRAINT `column_change_pk` PRIMARY KEY(`action`, `position`, `column_name`),
	CONSTRAINT `fk_column_change_action_position_row_change_action_position_fk` FOREIGN KEY (`action`,`position`) REFERENCES `row_change`(`action`,`position`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `row_change` (
	`action` integer NOT NULL,
	`position` integer NOT NULL,
	`kind` text NOT NULL,
	`table_name` text NOT NULL,
	`row_uuid` text NOT NULL,
	CONSTRAINT `row_change_pk` PRIMARY KEY(`action`, `position`),
	CONSTRAINT `fk_row_change_action_action_number_fk` FOREIGN KEY (`action`) REFERENCES `action`(`number`) ON DELETE CASCADE,
	CONSTRAINT "row_change_kind" CHECK("kind" in ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE `project_in_area` (
	`uuid` text PRIMARY KEY,
	`from` text NOT NULL,
	`to` text NOT NULL,
	CONSTRAINT `fk_project_in_area_from_project_uuid_fk` FOREIGN KEY (`from`) REFERENCES `project`(`uuid`) ON DELETE CASCADE,
	CONSTRAINT `fk_project_in_area_to_area_uuid_fk` FOREIGN KEY (`to`) REFERENCES `area`(`uuid`) ON DELETE CASCADE,
	CONSTRAINT `project_in_area_from_to_unique` UNIQUE(`from`,`to`)
);
--> statement-breakpoint
CREATE TABLE `project_person` (
	`uuid` text PRIMARY KEY,
	`from` text NOT NULL,
	`to` text NOT NULL,
	CONSTRAINT `fk_project_person_from_project_uuid_fk` FOREIGN KEY (`from`) REFERENCES `project`(`uuid`) ON DELETE CASCADE,
	CONSTRAINT `fk_project_person_to_person_uuid_fk` FOREIGN KEY (`to`) REFERENCES `person`(`uuid`) ON DELETE CASCADE,
	CONSTRAINT `project_person_from_to_unique` UNIQUE(`from`,`to`)
);
--> statement-breakpoint
CREATE TABLE `project_related_to` (
	`uuid` text PRIMARY KEY,
	`from` text NOT NULL,
	`to` text NOT NULL,
	CONSTRAINT `fk_project_related_to_from_project_uuid_fk` FOREIGN KEY (`from`) REFERENCES `project`(`uuid`) ON DELETE CASCADE,
	CONSTRAINT `fk_project_related_to_to_area_uuid_fk` FOREIGN KEY (`to`) REFERENCES `area`(`uuid`) ON DELETE CASCADE,
	CONSTRAINT `project_related_to_from_to_unique` UNIQUE(`from`,`to`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `person_only_one_you` ON `person` (`type`) WHERE "person"."type" = 'you';