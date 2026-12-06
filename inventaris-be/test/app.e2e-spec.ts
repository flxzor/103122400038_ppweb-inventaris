import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter.js';

describe('App (e2e smoke)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    // main.ts TIDAK ikut dijalankan: pasang ulang konfigurasi globalnya
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('aplikasi berhasil start & rute yang tidak ada -> 404 berformat filter', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(404);

    expect(res.body.statusCode).toBe(404);
    expect(res.body.path).toBe('/');
    expect(res.body.timestamp).toEqual(expect.any(String));
  });
});
