import { INestApplication } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { App } from 'supertest/types';
import { Repository } from 'typeorm';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import { Bin } from './../src/bins/entities/bin.entity';
import { Pickup } from './../src/pickups/entities/pickup.entity';
import { Report } from './../src/reports/entities/report.entity';
import { User } from './../src/users/entities/user.entity';

describe('Waste Monitor API (e2e)', () => {
  let app: INestApplication<App>;
  let tokenService: TokenService;
  let usersRepo: Repository<User>;
  let binsRepo: Repository<Bin>;
  let reportsRepo: Repository<Report>;
  let pickupsRepo: Repository<Pickup>;

  let adminUser: User;
  let collectorUser: User;
  let residentUser: User;
  let otherResidentUser: User;
  let adminToken: string;
  let collectorToken: string;
  let residentToken: string;

  const createdBinIds: number[] = [];
  const createdPickupIds: number[] = [];
  const createdReportIds: number[] = [];
  const createdUserIds: number[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    tokenService = app.get(TokenService);
    usersRepo = app.get(getRepositoryToken(User));
    binsRepo = app.get(getRepositoryToken(Bin));
    reportsRepo = app.get(getRepositoryToken(Report));
    pickupsRepo = app.get(getRepositoryToken(Pickup));

    const suffix = Date.now();
    adminUser = await usersRepo.save(
      usersRepo.create({
        email: `e2e-admin-${suffix}@example.com`,
        passwordHash: 'not-used-in-token-test',
        role: 'admin',
      }),
    );
    collectorUser = await usersRepo.save(
      usersRepo.create({
        email: `e2e-collector-${suffix}@example.com`,
        passwordHash: 'not-used-in-token-test',
        role: 'collector',
      }),
    );
    residentUser = await usersRepo.save(
      usersRepo.create({
        email: `e2e-resident-${suffix}@example.com`,
        passwordHash: 'not-used-in-token-test',
        role: 'resident',
      }),
    );
    otherResidentUser = await usersRepo.save(
      usersRepo.create({
        email: `e2e-resident2-${suffix}@example.com`,
        passwordHash: 'not-used-in-token-test',
        role: 'resident',
      }),
    );
    createdUserIds.push(
      adminUser.id,
      collectorUser.id,
      residentUser.id,
      otherResidentUser.id,
    );

    adminToken = (await tokenService.issue(String(adminUser.id))).accessToken;
    collectorToken = (await tokenService.issue(String(collectorUser.id)))
      .accessToken;
    residentToken = (await tokenService.issue(String(residentUser.id)))
      .accessToken;
  });

  afterAll(async () => {
    for (const id of createdPickupIds) {
      await pickupsRepo.delete(id);
    }
    for (const id of createdReportIds) {
      await reportsRepo.delete(id);
    }
    for (const id of createdBinIds) {
      await binsRepo.delete(id);
    }
    for (const id of createdUserIds) {
      await usersRepo.delete(id);
    }
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('rejects unauthenticated requests to protected endpoints', async () => {
    await request(app.getHttpServer()).get('/dashboard/summary').expect(401);
    await request(app.getHttpServer()).get('/alerts').expect(401);
  });

  it('verifies dashboard summaries and alerts for nearly full bins and overdue pickups', async () => {
    const bin = await binsRepo.save(
      binsRepo.create({
        name: 'E2E Overflow Bin',
        address: '99 Test Blvd',
        capacityLiters: 500,
        fillLevelPercent: 92,
        status: 'full',
      }),
    );
    createdBinIds.push(bin.id);

    const pastDue = new Date(Date.now() - 3600_000);
    const overduePickup = await pickupsRepo.save(
      pickupsRepo.create({
        bin,
        collector: collectorUser,
        scheduledAt: pastDue,
        status: 'scheduled',
        notes: 'E2E overdue pickup',
      }),
    );
    createdPickupIds.push(overduePickup.id);

    const summaryRes = await request(app.getHttpServer())
      .get('/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(summaryRes.body.totalBins).toBeGreaterThanOrEqual(1);
    expect(summaryRes.body.binsNeedingPickup).toBeGreaterThanOrEqual(1);
    expect(summaryRes.body.pickupsDue).toBeGreaterThanOrEqual(1);
    expect(summaryRes.body.reportsByStatus).toHaveProperty('new');
    expect(summaryRes.body.reportsByPriority).toHaveProperty('high');

    const alertsRes = await request(app.getHttpServer())
      .get('/alerts')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const binAlert = alertsRes.body.alerts.find(
      (a: { id: string }) => a.id === `bin-${bin.id}`,
    );
    const pickupAlert = alertsRes.body.alerts.find(
      (a: { id: string }) => a.id === `pickup-${overduePickup.id}`,
    );

    expect(binAlert).toMatchObject({
      type: 'bin_needs_pickup',
      severity: 'high',
      binId: bin.id,
      fillLevelPercent: 92,
    });
    expect(pickupAlert).toMatchObject({
      type: 'pickup_overdue',
      severity: 'high',
      pickupId: overduePickup.id,
    });
  });

  it('supports report priority, resident report scoping, and report search/filters', async () => {
    const otherReport = await reportsRepo.save(
      reportsRepo.create({
        issueType: 'missed_pickup',
        description: 'Other resident issue',
        location: 'Private Lane',
        priority: 'low',
        reporter: otherResidentUser,
      }),
    );
    createdReportIds.push(otherReport.id);

    const createRes = await request(app.getHttpServer())
      .post('/reports')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        issueType: 'illegal_dumping',
        description: 'Hazardous debris blocking alley',
        location: 'Cedar Sector 4',
        priority: 'high',
      })
      .expect(201);

    createdReportIds.push(createRes.body.id);
    expect(createRes.body.priority).toBe('high');
    expect(createRes.body.reporterId).toBe(residentUser.id);

    const residentList = await request(app.getHttpServer())
      .get('/reports')
      .set('Authorization', `Bearer ${residentToken}`)
      .expect(200);

    expect(
      residentList.body.data.every(
        (r: { reporterId: number }) => r.reporterId === residentUser.id,
      ),
    ).toBe(true);

    await request(app.getHttpServer())
      .get(`/reports/${otherReport.id}`)
      .set('Authorization', `Bearer ${residentToken}`)
      .expect(404);

    const today = new Date().toISOString().slice(0, 10);
    const adminFiltered = await request(app.getHttpServer())
      .get('/reports')
      .query({
        priority: 'high',
        status: 'new',
        date: today,
        location: 'Cedar Sector',
        search: 'Hazardous',
        sort: 'priority',
      })
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(
      adminFiltered.body.data.some(
        (r: { id: number }) => r.id === createRes.body.id,
      ),
    ).toBe(true);

    await request(app.getHttpServer())
      .post('/reports')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        issueType: 'overflow',
        description: 'Bad priority',
        location: 'Main',
        priority: 'urgent',
      })
      .expect(400);
  });

  it('supports pickup filters and verified waste handoff', async () => {
    const bin = await binsRepo.save(
      binsRepo.create({
        name: 'E2E Handoff Bin',
        address: '42 Recycle Way',
        capacityLiters: 400,
        fillLevelPercent: 85,
        status: 'active',
      }),
    );
    createdBinIds.push(bin.id);

    const scheduledIso = new Date().toISOString();
    const scheduledDate = scheduledIso.slice(0, 10);

    const createPickupRes = await request(app.getHttpServer())
      .post('/pickups')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        binId: bin.id,
        collectorId: collectorUser.id,
        scheduledAt: scheduledIso,
        notes: 'Collect recyclables',
      })
      .expect(201);

    const pickupId = createPickupRes.body.id;
    createdPickupIds.push(pickupId);

    const filteredPickups = await request(app.getHttpServer())
      .get('/pickups')
      .query({
        status: 'scheduled',
        date: scheduledDate,
        collectorId: String(collectorUser.id),
      })
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(
      filteredPickups.body.data.some((p: { id: number }) => p.id === pickupId),
    ).toBe(true);

    await request(app.getHttpServer())
      .patch(`/pickups/${pickupId}`)
      .set('Authorization', `Bearer ${collectorToken}`)
      .send({ status: 'completed' })
      .expect(200);

    const handoffRes = await request(app.getHttpServer())
      .post(`/pickups/${pickupId}/handoff`)
      .set('Authorization', `Bearer ${collectorToken}`)
      .send({
        receivingFacility: 'Metro Recycling Facility',
        materialType: 'mixed_recyclables',
        quantity: 210.5,
        unit: 'kg',
        handoffAt: new Date().toISOString(),
        confirmed: true,
        confirmationReference: 'MRF-9981',
        notes: 'Weighed and signed off',
      })
      .expect(201);

    expect(handoffRes.body.handoff).toMatchObject({
      receivingFacility: 'Metro Recycling Facility',
      materialType: 'mixed_recyclables',
      quantity: 210.5,
      unit: 'kg',
      confirmed: true,
      confirmationReference: 'MRF-9981',
    });

    const getHandoffRes = await request(app.getHttpServer())
      .get(`/pickups/${pickupId}/handoff`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(getHandoffRes.body.receivingFacility).toBe(
      'Metro Recycling Facility',
    );
  });
});
