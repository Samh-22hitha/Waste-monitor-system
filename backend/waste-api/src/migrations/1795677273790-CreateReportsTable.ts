import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateReportsTable1795677273790 implements MigrationInterface {
    name = 'CreateReportsTable1795677273790'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "reports" ("id" SERIAL NOT NULL, "issue_type" character varying(60) NOT NULL, "description" text NOT NULL, "location" character varying(255) NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'new', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_d9013193989303580053c0b5ef6" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "reports"`);
    }

}
