import request from 'supertest';
import mongoose from 'mongoose';
import createApp from '../app.js';
import * as db from './setup.js';

describe('ExpenseCoverageRequest API', () => {
  let app;

  // Sample valid request data factory
  const createValidRequestData = (overrides = {}) => ({
    employeeId: new mongoose.Types.ObjectId().toString(),
    projectId: new mongoose.Types.ObjectId().toString(),
    totalAmountILS: 150,
    totalAmountILSText: 'One hundred fifty shekels',
    items: [
      {
        statement: 'Office supplies',
        invoiceNumber: 'INV-001',
        invoiceDate: '2024-01-15',
        invoiceType: 'Receipt',
        supplier: 'Office Depot',
        amountILS: 100,
      },
      {
        statement: 'Travel expenses',
        invoiceNumber: 'INV-002',
        invoiceDate: '2024-01-16',
        invoiceType: 'Invoice',
        supplier: 'Taxi Company',
        amountILS: 50,
      },
    ],
    ...overrides,
  });

  beforeAll(async () => {
    await db.connect();
    app = createApp();
  });

  afterAll(async () => {
    await db.closeDatabase();
  });

  afterEach(async () => {
    await db.clearDatabase();
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // CREATE Tests
  // ─────────────────────────────────────────────────────────────────────────────

  describe('POST /api/v1/expense-coverage-requests', () => {
    it('should create a new request with valid data', async () => {
      const requestData = createValidRequestData();

      const response = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .send(requestData);

      expect(response.status).toBe(201);
      expect(response.body.data).toHaveProperty('_id');
      expect(response.body.data.status).toBe('draft');
      expect(response.body.data.totalAmountILS).toBe(150);
      expect(response.body.data.items).toHaveLength(2);
    });

    it('should reject request with mismatched totalAmountILS', async () => {
      const requestData = createValidRequestData({
        totalAmountILS: 200, // Wrong - should be 150
      });

      const response = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .send(requestData);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toContain('does not match sum of items');
    });

    it('should reject request with future invoice date', async () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 1);

      const requestData = createValidRequestData({
        items: [
          {
            statement: 'Future item',
            invoiceDate: futureDate.toISOString(),
            invoiceType: 'Invoice',
            supplier: 'Test',
            amountILS: 150,
          },
        ],
      });

      const response = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .send(requestData);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toContain('cannot be in the future');
    });

    it('should force status to draft on creation', async () => {
      const requestData = createValidRequestData({ status: 'submitted' });

      const response = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .send(requestData);

      expect(response.status).toBe(201);
      expect(response.body.data.status).toBe('draft');
    });
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // LIST Tests
  // ─────────────────────────────────────────────────────────────────────────────

  describe('GET /api/v1/expense-coverage-requests', () => {
    it('should return empty list when no requests exist', async () => {
      const response = await request(app).get('/api/v1/expense-coverage-requests');

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([]);
      expect(response.body.meta.pagination.totalItems).toBe(0);
    });

    it('should return paginated list of requests', async () => {
      // Create 3 requests
      for (let i = 0; i < 3; i++) {
        await request(app)
          .post('/api/v1/expense-coverage-requests')
          .send(createValidRequestData());
      }

      const response = await request(app)
        .get('/api/v1/expense-coverage-requests')
        .query({ page: 1, limit: 2 });

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.meta.pagination.totalItems).toBe(3);
      expect(response.body.meta.pagination.totalPages).toBe(2);
      expect(response.body.meta.pagination.hasNextPage).toBe(true);
    });

    it('should filter by status', async () => {
      // Create a request, then submit it
      const createRes = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .send(createValidRequestData());

      await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/submit`);

      // Create another draft request
      await request(app)
        .post('/api/v1/expense-coverage-requests')
        .send(createValidRequestData());

      // Filter for draft only
      const response = await request(app)
        .get('/api/v1/expense-coverage-requests')
        .query({ 'filter[status]': 'draft' });

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].status).toBe('draft');
    });

    it('should sort by createdAt descending', async () => {
      // Create requests with slight delay
      const req1 = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .send(createValidRequestData());

      const req2 = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .send(createValidRequestData());

      const response = await request(app)
        .get('/api/v1/expense-coverage-requests')
        .query({ sort: '-createdAt' });

      expect(response.status).toBe(200);
      expect(response.body.data[0]._id).toBe(req2.body.data._id);
      expect(response.body.data[1]._id).toBe(req1.body.data._id);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // GET BY ID Tests
  // ─────────────────────────────────────────────────────────────────────────────

  describe('GET /api/v1/expense-coverage-requests/:id', () => {
    it('should return a request by ID', async () => {
      const createRes = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .send(createValidRequestData());

      const response = await request(app)
        .get(`/api/v1/expense-coverage-requests/${createRes.body.data._id}`);

      expect(response.status).toBe(200);
      expect(response.body.data._id).toBe(createRes.body.data._id);
    });

    it('should return 404 for non-existent ID', async () => {
      const fakeId = new mongoose.Types.ObjectId().toString();

      const response = await request(app)
        .get(`/api/v1/expense-coverage-requests/${fakeId}`);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // UPDATE Tests
  // ─────────────────────────────────────────────────────────────────────────────

  describe('PATCH /api/v1/expense-coverage-requests/:id', () => {
    it('should update a draft request', async () => {
      const createRes = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .send(createValidRequestData());

      const response = await request(app)
        .patch(`/api/v1/expense-coverage-requests/${createRes.body.data._id}`)
        .send({ totalAmountILSText: 'Updated text' });

      expect(response.status).toBe(200);
      expect(response.body.data.totalAmountILSText).toBe('Updated text');
    });

    it('should reject update to non-draft request', async () => {
      // Create and submit a request
      const createRes = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .send(createValidRequestData());

      await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/submit`);

      // Try to update submitted request
      const response = await request(app)
        .patch(`/api/v1/expense-coverage-requests/${createRes.body.data._id}`)
        .send({ totalAmountILSText: 'Should fail' });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_STATUS');
    });

    it('should not allow status change via update', async () => {
      const createRes = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .send(createValidRequestData());

      const response = await request(app)
        .patch(`/api/v1/expense-coverage-requests/${createRes.body.data._id}`)
        .send({ status: 'submitted' });

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('draft'); // Status unchanged
    });
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // SUBMIT Tests
  // ─────────────────────────────────────────────────────────────────────────────

  describe('POST /api/v1/expense-coverage-requests/:id/submit', () => {
    it('should submit a draft request', async () => {
      const createRes = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .send(createValidRequestData());

      const response = await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/submit`);

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('submitted');
    });

    it('should reject submitting already submitted request', async () => {
      const createRes = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .send(createValidRequestData());

      // Submit once
      await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/submit`);

      // Try to submit again
      const response = await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/submit`);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_STATUS');
    });

    it('should return 404 for non-existent ID', async () => {
      const fakeId = new mongoose.Types.ObjectId().toString();

      const response = await request(app)
        .post(`/api/v1/expense-coverage-requests/${fakeId}/submit`);

      expect(response.status).toBe(404);
    });
  });
});
