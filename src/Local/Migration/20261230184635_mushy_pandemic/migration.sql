CREATE TABLE `Area` (
	`uuid` text PRIMARY KEY,
	`title` text NOT NULL,
	`created` text,
	CONSTRAINT `fk_Area_uuid_Concept_uuid_fk` FOREIGN KEY (`uuid`) REFERENCES `Concept`(`uuid`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `Concept` (
	`uuid` text PRIMARY KEY,
	`conceptName` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `Person` (
	`uuid` text PRIMARY KEY,
	`title` text NOT NULL,
	`created` text,
	`role` text,
	`org` text,
	`email` text,
	`phone` text,
	CONSTRAINT `fk_Person_uuid_Concept_uuid_fk` FOREIGN KEY (`uuid`) REFERENCES `Concept`(`uuid`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `Project` (
	`uuid` text PRIMARY KEY,
	`title` text NOT NULL,
	`created` text,
	CONSTRAINT `fk_Project_uuid_Concept_uuid_fk` FOREIGN KEY (`uuid`) REFERENCES `Concept`(`uuid`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `Transaction` (
	`txid` integer PRIMARY KEY,
	`name` text NOT NULL,
	`txDate` text NOT NULL,
	`undone_by` integer
);
--> statement-breakpoint
CREATE TABLE `TransactionStep` (
	`txid` integer NOT NULL,
	`step` integer NOT NULL,
	`kind` text NOT NULL,
	`tableName` text NOT NULL,
	`uuid` text NOT NULL,
	`before` text,
	`after` text,
	CONSTRAINT `TransactionStep_pk` PRIMARY KEY(`txid`, `step`),
	CONSTRAINT `fk_TransactionStep_txid_Transaction_txid_fk` FOREIGN KEY (`txid`) REFERENCES `Transaction`(`txid`) ON DELETE CASCADE
);
