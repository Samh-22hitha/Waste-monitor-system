import { MigrationInterface, QueryRunner } from "typeorm";

export class AddReportPriorityAndWasteHandoff1796971287687 implements MigrationInterface {
    name = 'AddReportPriorityAndWasteHandoff1796971287687'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "waste_handoffs" ("id" SERIAL NOT NULL, "receiving_facility" character varying(200) NOT NULL, "material_type" character varying(100) NOT NULL, "quantity" double precision NOT NULL, "unit" character varying(20) NOT NULL DEFAULT 'kg', "handoff_at" TIMESTAMP WITH TIME ZONE NOT NULL, "confirmed" boolean NOT NULL DEFAULT false, "confirmation_reference" character varying(120), "confirmed_at" TIMESTAMP WITH TIME ZONE, "notes" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "pickup_id" integer NOT NULL, "recorded_by_id" integer, "confirmed_by_id" integer, CONSTRAINT "REL_2096e1acb59b6cf08ad04dd0ec" UNIQUE ("pickup_id"), CONSTRAINT "PK_49afd88c9211aef04867ec99c54" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "reports" ADD "priority" character varying(20) NOT NULL DEFAULT 'medium'`);
        await queryRunner.query(`ALTER TABLE "reports" ADD "reporter_id" integer`);
        await queryRunner.query(`ALTER TABLE "waste_handoffs" ADD CONSTRAINT "FK_2096e1acb59b6cf08ad04dd0ec2" FOREIGN KEY ("pickup_id") REFERENCES "pickups"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "waste_handoffs" ADD CONSTRAINT "FK_1b3bcf0d0328573a9fd33a82c9f" FOREIGN KEY ("recorded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "waste_handoffs" ADD CONSTRAINT "FK_14df8ed60e6d03d2bd7cc76e4f5" FOREIGN KEY ("confirmed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "reports" ADD CONSTRAINT "FK_9459b9bf907a3807ef7143d2ead" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "reports" DROP CONSTRAINT "FK_9459b9bf907a3807ef7143d2ead"`);
        await queryRunner.query(`ALTER TABLE "waste_handoffs" DROP CONSTRAINT "FK_14df8ed60e6d03d2bd7cc76e4f5"`);
        await queryRunner.query(`ALTER TABLE "waste_handoffs" DROP CONSTRAINT "FK_1b3bcf0d0328573a9fd33a82c9f"`);
        await queryRunner.query(`ALTER TABLE "waste_handoffs" DROP CONSTRAINT "FK_2096e1acb59b6cf08ad04dd0ec2"`);
        await queryRunner.query(`ALTER TABLE "reports" DROP COLUMN "reporter_id"`);
        await queryRunner.query(`ALTER TABLE "reports" DROP COLUMN "priority"`);
        await queryRunner.query(`DROP TABLE "waste_handoffs"`);
    }

}
