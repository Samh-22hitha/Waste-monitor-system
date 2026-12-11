import { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePickupsTable1795701114499 implements MigrationInterface {
    name = 'CreatePickupsTable1795701114499'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "pickups" ("id" SERIAL NOT NULL, "scheduledAt" TIMESTAMP WITH TIME ZONE NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'scheduled', "completedAt" TIMESTAMP WITH TIME ZONE, "notes" text, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "bin_id" integer NOT NULL, "collector_id" integer, CONSTRAINT "PK_e1151cd3c046633d96998376f28" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "pickups" ADD CONSTRAINT "FK_e513a15242424e996300ace4c15" FOREIGN KEY ("bin_id") REFERENCES "bins"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "pickups" ADD CONSTRAINT "FK_ff99aa5e3e7eb750e9d301097bc" FOREIGN KEY ("collector_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "pickups" DROP CONSTRAINT "FK_ff99aa5e3e7eb750e9d301097bc"`);
        await queryRunner.query(`ALTER TABLE "pickups" DROP CONSTRAINT "FK_e513a15242424e996300ace4c15"`);
        await queryRunner.query(`DROP TABLE "pickups"`);
    }

}
