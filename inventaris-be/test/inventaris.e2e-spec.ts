import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Auth + Inventaris (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  // Semua data unik per-run agar test bisa diulang tanpa bentrok @unique,
  // dan agar cleanup hanya menyentuh data milik test ini.
  const runId = randomUUID();
  const email = `e2e-${runId}@example.com`;
  const password = 'password123';
  const categoryName = `e2e-kategori-${runId}`;
  const sku = `E2E-${runId}`;

  let accessToken: string;
  let categoryId: string;
  let productId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    // PENTING: konfigurasi global di main.ts TIDAK ikut otomatis, pasang ulang
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();

    prisma = moduleFixture.get(PrismaService);
  });

  afterAll(async () => {
    // Bersihkan HANYA data milik test ini (dicari lewat nilai unik per-run).
    // Urutan: produk dulu (relasi Restrict), baru kategori, lalu user.
    await prisma.product.deleteMany({ where: { sku } });
    await prisma.category.deleteMany({ where: { name: categoryName } });
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  describe('proteksi & autentikasi', () => {
    it('GET /products tanpa token -> 401', async () => {
      await request(app.getHttpServer()).get('/products').expect(401);
    });

    it('GET /categories tanpa token -> 401', async () => {
      await request(app.getHttpServer()).get('/categories').expect(401);
    });

    it('POST /auth/register -> 201 berisi accessToken (tanpa passwordHash)', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email, password })
        .expect(201);

      expect(res.body.accessToken).toEqual(expect.any(String));
      expect(res.body.user.email).toBe(email);
      expect(res.body.user).not.toHaveProperty('passwordHash');
    });

    it('POST /auth/register email duplikat -> 409', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email, password })
        .expect(409);

      // bentuk error dari HttpExceptionFilter yang dibaca frontend (api.ts)
      expect(res.body.message.message).toBe('Email sudah terdaftar');
    });

    it('POST /auth/register password pendek -> 400', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: `short-${runId}@example.com`, password: '123' })
        .expect(400);
    });

    it('POST /auth/login password salah -> 401', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email, password: 'wrong-password' })
        .expect(401);

      expect(res.body.message.message).toBe('Email atau password salah');
    });

    it('POST /auth/login kredensial benar -> 200 berisi accessToken', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email, password })
        .expect(200);

      expect(res.body.accessToken).toEqual(expect.any(String));
      accessToken = res.body.accessToken; // dipakai request berikutnya
    });

    it('GET /products dengan token yang diubah -> 401', async () => {
      await request(app.getHttpServer())
        .get('/products')
        .set('Authorization', `Bearer ${accessToken}x`)
        .expect(401);
    });
  });

  describe('categories', () => {
    it('POST /categories nama kosong -> 400', async () => {
      await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: '' })
        .expect(400);
    });

    it('POST /categories body valid + token -> 201', async () => {
      const res = await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: categoryName })
        .expect(201);

      expect(res.body.id).toEqual(expect.any(String));
      expect(res.body.name).toBe(categoryName);
      categoryId = res.body.id;
    });

    it('POST /categories nama sama -> 409', async () => {
      await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: categoryName })
        .expect(409);
    });
  });

  describe('products', () => {
    it('POST /products stok negatif -> 400', async () => {
      await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Uji', sku, price: 1000, stock: -1, categoryId })
        .expect(400);
    });

    it('POST /products field asing -> 400 (forbidNonWhitelisted)', async () => {
      await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Uji', sku, price: 1000, foo: 1, categoryId })
        .expect(400);
    });

    it('POST /products kategori tidak ada -> 400', async () => {
      await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Uji',
          sku,
          price: 1000,
          categoryId: '11111111-1111-4111-8111-111111111111',
        })
        .expect(400);
    });

    it('POST /products body valid + token -> 201', async () => {
      const res = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Teh Botol E2E', sku, price: 5000, stock: 3, categoryId })
        .expect(201);

      expect(res.body.id).toEqual(expect.any(String));
      expect(res.body.sku).toBe(sku);
      expect(res.body.category.id).toBe(categoryId);
      productId = res.body.id;
    });

    it('POST /products SKU sama -> 409', async () => {
      await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Duplikat', sku, price: 1000, categoryId })
        .expect(409);
    });

    it('GET /products dengan token -> 200 dan memuat produk yang dibuat', async () => {
      const res = await request(app.getHttpServer())
        .get('/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      // kontrak Modul 9: array JSON langsung, bukan dibungkus objek
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.some((p: { id: string }) => p.id === productId)).toBe(
        true,
      );
    });

    it('GET /products?lowStock=true memuat produk dengan stok menipis (3 <= 5)', async () => {
      const res = await request(app.getHttpServer())
        .get('/products?lowStock=true')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.some((p: { id: string }) => p.id === productId)).toBe(
        true,
      );
    });

    it('PATCH /products/:id mengubah stok -> 200', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/products/${productId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ stock: 50 })
        .expect(200);

      expect(res.body.stock).toBe(50);
    });

    it('GET /products?lowStock=true setelah stok 50 -> produk tidak ikut', async () => {
      const res = await request(app.getHttpServer())
        .get('/products?lowStock=true')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.some((p: { id: string }) => p.id === productId)).toBe(
        false,
      );
    });
  });

  describe('pagination (skip/take)', () => {
    it('GET /products?take=1 -> paling banyak 1 baris', async () => {
      const res = await request(app.getHttpServer())
        .get('/products?take=1')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveLength(1);
    });

    it('GET /products?categoryId=...&take=1 -> produk milik kategori test', async () => {
      const res = await request(app.getHttpServer())
        .get(`/products?categoryId=${categoryId}&skip=0&take=1`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveLength(1);
      expect(res.body[0].id).toBe(productId);
    });

    it('GET /products?categoryId=...&skip=1 -> kosong (hanya ada 1 produk)', async () => {
      const res = await request(app.getHttpServer())
        .get(`/products?categoryId=${categoryId}&skip=1`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toEqual([]);
    });

    it('GET /products?take=101 -> 400 (melebihi @Max(100))', async () => {
      await request(app.getHttpServer())
        .get('/products?take=101')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });

    it('GET /products?skip=-1 -> 400', async () => {
      await request(app.getHttpServer())
        .get('/products?skip=-1')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });

    it('GET /products?take=abc -> 400 (bukan angka)', async () => {
      await request(app.getHttpServer())
        .get('/products?take=abc')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });
  });

  describe('penghapusan', () => {
    it('DELETE /categories/:id saat masih dipakai produk -> 409', async () => {
      await request(app.getHttpServer())
        .delete(`/categories/${categoryId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(409);
    });

    it('DELETE /products/:id -> 204', async () => {
      await request(app.getHttpServer())
        .delete(`/products/${productId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(204);
    });

    it('GET /products/:id setelah dihapus -> 404', async () => {
      await request(app.getHttpServer())
        .get(`/products/${productId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });

    it('DELETE /categories/:id setelah tidak dipakai -> 204', async () => {
      await request(app.getHttpServer())
        .delete(`/categories/${categoryId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(204);
    });

    it('GET /categories/:id setelah dihapus -> 404', async () => {
      await request(app.getHttpServer())
        .get(`/categories/${categoryId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });
  });
});

