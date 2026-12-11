import { MigrationInterface, QueryRunner } from "typeorm";

export class AddReportLocationAndCameraPhotos1796975624735 implements MigrationInterface {
    name = 'AddReportLocationAndCameraPhotos1796975624735'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "waste_handoffs" ADD "photo_data_url" text`);
        await queryRunner.query(`ALTER TABLE "reports" ADD "latitude" double precision`);
        await queryRunner.query(`ALTER TABLE "reports" ADD "longitude" double precision`);
        await queryRunner.query(`ALTER TABLE "reports" ADD "photo_data_url" text`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "reports" DROP COLUMN "photo_data_url"`);
        await queryRunner.query(`ALTER TABLE "reports" DROP COLUMN "longitude"`);
        await queryRunner.query(`ALTER TABLE "reports" DROP COLUMN "latitude"`);
        await queryRunner.query(`ALTER TABLE "waste_handoffs" DROP COLUMN "photo_data_url"`);
    }

}
