CREATE TABLE `edits` (
	`id` int AUTO_INCREMENT NOT NULL,
	`generationId` int NOT NULL,
	`userId` int NOT NULL,
	`prompt` text NOT NULL,
	`imageUrl` varchar(2048) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `edits_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `edits` ADD CONSTRAINT `edits_generationId_generations_id_fk` FOREIGN KEY (`generationId`) REFERENCES `generations`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `edits` ADD CONSTRAINT `edits_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;