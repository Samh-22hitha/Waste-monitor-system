import { MigrationInterface, QueryRunner } from "typeorm";

export class DefaultUserRoleResident1795690063964 implements MigrationInterface {
    name = 'DefaultUserRoleResident1795690063964'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'resident'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'collector'`);
    }

}
