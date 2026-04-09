import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthModule } from '../src/auth/auth.module';
import { UsersModule } from '../src/users/users.module';
import { CompaniesModule } from '../src/companies/companies.module';
import { ApplicationsModule } from '../src/applications/applications.module';
import { RemindersModule } from '../src/reminders/reminders.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';

jest.setTimeout(30000);

describe('Job Application Tracker (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;
  let companyId: string;
  let applicationId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        TypeOrmModule.forRootAsync({
          imports: [ConfigModule],
          useFactory: (configService: ConfigService) => ({
            type: 'postgres' as const,
            host: configService.get<string>('DB_HOST', 'localhost'),
            port: configService.get<number>('DB_PORT', 5432),
            username: configService.get<string>('DB_USERNAME', 'postgres'),
            password: configService.get<string>('DB_PASSWORD', 'postgres'),
            database: configService.get<string>('DB_NAME', 'job_tracker'),
            autoLoadEntities: true,
            synchronize: true,
            dropSchema: true, // Fresh DB each E2E run
          }),
          inject: [ConfigService],
        }),
        AuthModule,
        UsersModule,
        CompaniesModule,
        ApplicationsModule,
        RemindersModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ transform: true, whitelist: true }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  // 1. Register
  it('POST /auth/register — should register a new user', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: `e2e-test-${Date.now()}@example.com`,
        password: 'password123',
        name: 'E2E Test User',
      })
      .expect(201);

    expect(res.body.access_token).toBeDefined();
    expect(res.body.user.email).toBeDefined();
    accessToken = res.body.access_token as string;
  });

  // 2. Login
  it('POST /auth/login — should login and return JWT', async () => {
    const email = `e2e-login-${Date.now()}@example.com`;
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password: 'password123', name: 'Login User' })
      .expect(201);

    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: 'password123' })
      .expect(201);

    expect(res.body.access_token).toBeDefined();
  });

  // 3. Create Company
  it('POST /companies — should create a company', async () => {
    const res = await request(app.getHttpServer())
      .post('/companies')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Google',
        industry: 'Technology',
        location: 'Mountain View',
      })
      .expect(201);

    expect(res.body.id).toBeDefined();
    expect(res.body.name).toBe('Google');
    companyId = res.body.id as string;
  });

  // 4. Create Application
  it('POST /applications — should create an application', async () => {
    const res = await request(app.getHttpServer())
      .post('/applications')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        jobTitle: 'Software Engineer',
        companyId,
        tags: ['javascript', 'nestjs'],
      })
      .expect(201);

    expect(res.body.id).toBeDefined();
    expect(res.body.jobTitle).toBe('Software Engineer');
    expect(res.body.status).toBe('wishlist');
    applicationId = res.body.id as string;
  });

  // 5. Change Status Twice
  it('POST /applications/:id/status — should change status (1st)', async () => {
    const res = await request(app.getHttpServer())
      .post(`/applications/${applicationId}/status`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'applied', note: 'Submitted application' })
      .expect(201);

    expect(res.body.status).toBe('applied');
    expect(res.body.statusHistory).toBeDefined();
    expect(res.body.statusHistory.length).toBe(1);
  });

  it('POST /applications/:id/status — should change status (2nd)', async () => {
    const res = await request(app.getHttpServer())
      .post(`/applications/${applicationId}/status`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'interview', note: 'Got interview call' })
      .expect(201);

    expect(res.body.status).toBe('interview');
    expect(res.body.statusHistory).toBeDefined();
    expect(res.body.statusHistory.length).toBe(2);
  });

  // 6. Upload Resume (PDF)
  it('POST /applications/:id/resume — should upload a resume file', async () => {
    const res = await request(app.getHttpServer())
      .post(`/applications/${applicationId}/resume`)
      .set('Authorization', `Bearer ${accessToken}`)
      .attach('file', Buffer.from('fake pdf content'), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      })
      .expect(201);

    expect(res.body.message).toBe('Resume uploaded');
    expect(res.body.filePath).toBeDefined();
  });

  // 7. Reject non-PDF file
  it('POST /applications/:id/resume — should reject non-PDF file', async () => {
    await request(app.getHttpServer())
      .post(`/applications/${applicationId}/resume`)
      .set('Authorization', `Bearer ${accessToken}`)
      .attach('file', Buffer.from('fake image content'), {
        filename: 'image.png',
        contentType: 'image/png',
      })
      .expect(400);
  });

  // 8. Get Stats
  it('GET /applications/stats — should return dashboard statistics', async () => {
    const res = await request(app.getHttpServer())
      .get('/applications/stats')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.total).toBeDefined();
    expect(res.body.byStatus).toBeDefined();
    expect(res.body.responseRate).toBeDefined();
    expect(res.body.offerRate).toBeDefined();
    expect(res.body.upcomingReminders).toBeDefined();
    expect(res.body.recentActivity).toBeDefined();
    expect(typeof res.body.total).toBe('number');
    expect(typeof res.body.responseRate).toBe('number');
    expect(typeof res.body.offerRate).toBe('number');
  });

  // 9. Get Application with status history + reminders
  it('GET /applications/:id — should return application with statusHistory', async () => {
    const res = await request(app.getHttpServer())
      .get(`/applications/${applicationId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.statusHistory).toBeDefined();
    expect(Array.isArray(res.body.statusHistory)).toBe(true);
    expect(res.body.statusHistory.length).toBe(2);
    expect(res.body.reminders).toBeDefined();
  });

  // 10. List applications with filters
  it('GET /applications — should list applications with filters', async () => {
    const res = await request(app.getHttpServer())
      .get('/applications?status=interview&page=1&limit=10')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data).toBeDefined();
    expect(res.body.total).toBeDefined();
    expect(res.body.page).toBe(1);
    expect(res.body.limit).toBe(10);
  });

  // 11. Create and list reminders
  it('POST /reminders — should create a reminder', async () => {
    const res = await request(app.getHttpServer())
      .post('/reminders')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Follow up on interview',
        remindAt: new Date(Date.now() + 86400000).toISOString(),
        applicationId,
      })
      .expect(201);

    expect(res.body.id).toBeDefined();
    expect(res.body.title).toBe('Follow up on interview');
    expect(res.body.sent).toBe(false);
  });

  it('GET /reminders — should list upcoming reminders', async () => {
    const res = await request(app.getHttpServer())
      .get('/reminders')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });
});
