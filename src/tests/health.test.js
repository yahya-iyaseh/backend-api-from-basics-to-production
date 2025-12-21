import request from 'supertest';
import createApp from '../app.js';

describe('Health Endpoint', () => {
  let app;

  beforeAll(() => {
    app = createApp();
  });

  describe('GET /health', () => {
    it('should return 200 with health status', async () => {
      const response = await request(app).get('/health');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('meta');
      expect(response.body).toHaveProperty('error', null);
    });

    it('should return correct health data structure', async () => {
      const response = await request(app).get('/health');

      expect(response.body.data).toHaveProperty('status', 'healthy');
      expect(response.body.data).toHaveProperty('uptime');
      expect(response.body.data).toHaveProperty('timestamp');
      expect(typeof response.body.data.uptime).toBe('number');
    });

    it('should include requestId in meta', async () => {
      const response = await request(app).get('/health');

      expect(response.body.meta).toHaveProperty('requestId');
      expect(response.body.meta).toHaveProperty('timestamp');
    });

    it('should use provided X-Request-ID header', async () => {
      const customRequestId = 'test-request-id-123';
      const response = await request(app)
        .get('/health')
        .set('X-Request-ID', customRequestId);

      expect(response.body.meta.requestId).toBe(customRequestId);
    });
  });

  describe('404 Handler', () => {
    it('should return 404 for undefined routes', async () => {
      const response = await request(app).get('/undefined-route');

      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('data', null);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toHaveProperty('code', 'NOT_FOUND');
      expect(response.body.error).toHaveProperty('message');
    });
  });
});
