import { MigrationInterface, QueryRunner } from "typeorm";

export class AddBinsTable1795679811696 implements MigrationInterface {
    name = 'AddBinsTable1795679811696'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "bins" ("id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "address" text NOT NULL, "latitude" double precision, "longitude" double precision, "capacityLiters" integer NOT NULL, "fillLevelPercent" integer NOT NULL DEFAULT '0', "status" character varying(20) NOT NULL DEFAULT 'active', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_d482036ffdac74713eaea719338" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "bins"`);
    }

}
