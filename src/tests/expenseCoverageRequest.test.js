import request from 'supertest';
import mongoose from 'mongoose';
import createApp from '../app.js';
import * as db from './setup.js';

describe('ExpenseCoverageRequest API', () => {
  let app;

  // Helper to register and login a user
  const createUser = async (userData = {}) => {
    const defaultUser = {
      name: 'Test User',
      email: `test-${Date.now()}@example.com`,
      password: 'password123',
      role: 'employee',
      ...userData,
    };

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send(defaultUser);

    return {
      user: response.body.data.user,
      token: response.body.data.token,
    };
  };

  // Sample valid request data factory
  const createValidRequestData = (overrides = {}) => ({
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
  // Authentication Required Tests
  // ─────────────────────────────────────────────────────────────────────────────

  describe('Authentication Required', () => {
    it('should reject unauthenticated requests', async () => {
      const response = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .send(createValidRequestData());

      expect(response.status).toBe(401);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // CREATE Tests
  // ─────────────────────────────────────────────────────────────────────────────

  describe('POST /api/v1/expense-coverage-requests', () => {
    it('should create a new request with valid data', async () => {
      const { token } = await createUser();
      const requestData = createValidRequestData();

      const response = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .set('Authorization', `Bearer ${token}`)
        .send(requestData);

      expect(response.status).toBe(201);
      expect(response.body.data).toHaveProperty('_id');
      expect(response.body.data.status).toBe('draft');
      expect(response.body.data.totalAmountILS).toBe(150);
      expect(response.body.data.items).toHaveLength(2);
    });

    it('should auto-set employeeId from authenticated user', async () => {
      const { user, token } = await createUser();
      const requestData = createValidRequestData();

      const response = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .set('Authorization', `Bearer ${token}`)
        .send(requestData);

      expect(response.status).toBe(201);
      expect(response.body.data.employeeId).toBe(user._id);
    });

    it('should reject request with mismatched totalAmountILS', async () => {
      const { token } = await createUser();
      const requestData = createValidRequestData({
        totalAmountILS: 200, // Wrong - should be 150
      });

      const response = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .set('Authorization', `Bearer ${token}`)
        .send(requestData);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // LIST Tests
  // ─────────────────────────────────────────────────────────────────────────────

  describe('GET /api/v1/expense-coverage-requests', () => {
    it('should only return own requests for employees', async () => {
      const { token: token1 } = await createUser({ email: 'user1@test.com' });
      const { token: token2 } = await createUser({ email: 'user2@test.com' });

      // User 1 creates a request
      await request(app)
        .post('/api/v1/expense-coverage-requests')
        .set('Authorization', `Bearer ${token1}`)
        .send(createValidRequestData());

      // User 2 creates a request
      await request(app)
        .post('/api/v1/expense-coverage-requests')
        .set('Authorization', `Bearer ${token2}`)
        .send(createValidRequestData());

      // User 1 should only see their own request
      const response = await request(app)
        .get('/api/v1/expense-coverage-requests')
        .set('Authorization', `Bearer ${token1}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
    });

    it('should show all requests for head_hr', async () => {
      const { token: employeeToken } = await createUser({ email: 'emp@test.com' });
      const { token: hrToken } = await createUser({ email: 'hr@test.com', role: 'head_hr' });

      // Employee creates a request
      await request(app)
        .post('/api/v1/expense-coverage-requests')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send(createValidRequestData());

      // HR should see all requests
      const response = await request(app)
        .get('/api/v1/expense-coverage-requests')
        .set('Authorization', `Bearer ${hrToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // GET BY ID Tests
  // ─────────────────────────────────────────────────────────────────────────────

  describe('GET /api/v1/expense-coverage-requests/:id', () => {
    it('should allow owner to access their request', async () => {
      const { token } = await createUser();

      const createRes = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .set('Authorization', `Bearer ${token}`)
        .send(createValidRequestData());

      const response = await request(app)
        .get(`/api/v1/expense-coverage-requests/${createRes.body.data._id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
    });

    it('should reject non-owner from accessing request', async () => {
      const { token: ownerToken } = await createUser({ email: 'owner@test.com' });
      const { token: otherToken } = await createUser({ email: 'other@test.com' });

      const createRes = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(createValidRequestData());

      const response = await request(app)
        .get(`/api/v1/expense-coverage-requests/${createRes.body.data._id}`)
        .set('Authorization', `Bearer ${otherToken}`);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('AUTHORIZATION_ERROR');
    });
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // WORKFLOW Tests
  // ─────────────────────────────────────────────────────────────────────────────

  describe('Workflow Actions', () => {
    it('should allow owner to submit draft', async () => {
      const { token } = await createUser();

      const createRes = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .set('Authorization', `Bearer ${token}`)
        .send(createValidRequestData());

      const response = await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/submit`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('submitted');
    });

    it('should allow manager to approve submitted request', async () => {
      const { token: employeeToken } = await createUser({ email: 'emp@test.com' });
      const { token: managerToken } = await createUser({ email: 'mgr@test.com', role: 'manager' });

      // Create and submit as employee
      const createRes = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send(createValidRequestData());

      await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/submit`)
        .set('Authorization', `Bearer ${employeeToken}`);

      // Approve as manager
      const response = await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/approve`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('approved');
    });

    it('should allow manager to return submitted request with note', async () => {
      const { token: employeeToken } = await createUser({ email: 'emp@test.com' });
      const { token: managerToken } = await createUser({ email: 'mgr@test.com', role: 'manager' });

      // Create and submit
      const createRes = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send(createValidRequestData());

      await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/submit`)
        .set('Authorization', `Bearer ${employeeToken}`);

      // Return with note
      const response = await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/return`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ note: 'Missing receipts' });

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('returned');
      expect(response.body.data.notes).toHaveLength(1);
    });

    it('should allow accountant to mark approved as paid', async () => {
      const { token: employeeToken } = await createUser({ email: 'emp@test.com' });
      const { token: managerToken } = await createUser({ email: 'mgr@test.com', role: 'manager' });
      const { token: accountantToken } = await createUser({ email: 'acc@test.com', role: 'accountant' });

      // Create, submit, and approve
      const createRes = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send(createValidRequestData());

      await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/submit`)
        .set('Authorization', `Bearer ${employeeToken}`);

      await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/approve`)
        .set('Authorization', `Bearer ${managerToken}`);

      // Mark as paid
      const response = await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/pay`)
        .set('Authorization', `Bearer ${accountantToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('paid');
    });

    it('should prevent employee from approving', async () => {
      const { token: employeeToken } = await createUser({ email: 'emp@test.com' });
      const { token: employee2Token } = await createUser({ email: 'emp2@test.com' });

      const createRes = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send(createValidRequestData());

      await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/submit`)
        .set('Authorization', `Bearer ${employeeToken}`);

      const response = await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/approve`)
        .set('Authorization', `Bearer ${employee2Token}`);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('AUTHORIZATION_ERROR');
    });

    it('should prevent manager from approving their own request', async () => {
      const { token: managerToken } = await createUser({ email: 'mgr@test.com', role: 'manager' });

      const createRes = await request(app)
        .post('/api/v1/expense-coverage-requests')
        .set('Authorization', `Bearer ${managerToken}`)
        .send(createValidRequestData());

      await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/submit`)
        .set('Authorization', `Bearer ${managerToken}`);

      const response = await request(app)
        .post(`/api/v1/expense-coverage-requests/${createRes.body.data._id}/approve`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(response.status).toBe(403);
      expect(response.body.error.message).toContain('cannot approve your own');
    });
  });
});
