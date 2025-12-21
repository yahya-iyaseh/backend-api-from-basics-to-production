import {
  parsePagination,
  parseSort,
  parseFilters,
  buildMongoQuery,
  buildPaginationMeta,
} from '../utils/queryParser.js';

describe('Query Parser Utilities', () => {
  // ─────────────────────────────────────────────────────────────────────────────
  // parsePagination
  // ─────────────────────────────────────────────────────────────────────────────

  describe('parsePagination', () => {
    it('should return default values when no query params provided', () => {
      const result = parsePagination({});

      expect(result).toEqual({
        page: 1,
        limit: 10,
        skip: 0,
      });
    });

    it('should parse valid page and limit', () => {
      const result = parsePagination({ page: '2', limit: '25' });

      expect(result).toEqual({
        page: 2,
        limit: 25,
        skip: 25,
      });
    });

    it('should calculate correct skip value', () => {
      const result = parsePagination({ page: '3', limit: '10' });

      expect(result.skip).toBe(20); // (3-1) * 10
    });

    it('should enforce maximum limit', () => {
      const result = parsePagination({ page: '1', limit: '500' });

      expect(result.limit).toBe(100); // Default max
    });

    it('should use custom maxLimit when provided', () => {
      const result = parsePagination({ page: '1', limit: '50' }, { maxLimit: 25 });

      expect(result.limit).toBe(25);
    });

    it('should throw error for negative page', () => {
      expect(() => parsePagination({ page: '-1' })).toThrow('Page must be a positive integer');
    });

    it('should throw error for invalid page string', () => {
      expect(() => parsePagination({ page: 'abc' })).toThrow('Page must be a positive integer');
    });

    it('should throw error for negative limit', () => {
      expect(() => parsePagination({ limit: '-5' })).toThrow('Limit must be a positive integer');
    });

    it('should throw error for invalid limit string', () => {
      expect(() => parsePagination({ limit: 'xyz' })).toThrow('Limit must be a positive integer');
    });

    it('should use default values for empty strings', () => {
      const result = parsePagination({ page: '', limit: '' });

      expect(result).toEqual({
        page: 1,
        limit: 10,
        skip: 0,
      });
    });
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // parseSort
  // ─────────────────────────────────────────────────────────────────────────────

  describe('parseSort', () => {
    const allowedFields = ['createdAt', 'name', 'status'];

    it('should return empty object when no sort provided', () => {
      const result = parseSort({}, allowedFields);

      expect(result).toEqual({});
    });

    it('should parse single ascending field', () => {
      const result = parseSort({ sort: 'createdAt' }, allowedFields);

      expect(result).toEqual({ createdAt: 1 });
    });

    it('should parse single descending field', () => {
      const result = parseSort({ sort: '-createdAt' }, allowedFields);

      expect(result).toEqual({ createdAt: -1 });
    });

    it('should parse multiple sort fields', () => {
      const result = parseSort({ sort: '-createdAt,name' }, allowedFields);

      expect(result).toEqual({
        createdAt: -1,
        name: 1,
      });
    });

    it('should throw error for non-allowlisted field', () => {
      expect(() => parseSort({ sort: 'password' }, allowedFields)).toThrow(
        'Invalid sort field: "password"'
      );
    });

    it('should throw error for mixed valid/invalid fields', () => {
      expect(() => parseSort({ sort: 'createdAt,-invalid' }, allowedFields)).toThrow(
        'Invalid sort field: "invalid"'
      );
    });

    it('should handle whitespace in sort parameter', () => {
      const result = parseSort({ sort: 'createdAt, -name' }, allowedFields);

      expect(result).toEqual({
        createdAt: 1,
        name: -1,
      });
    });
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // parseFilters
  // ─────────────────────────────────────────────────────────────────────────────

  describe('parseFilters', () => {
    const allowedFields = ['status', 'type', 'employeeId'];

    it('should return empty object when no filters provided', () => {
      const result = parseFilters({}, allowedFields);

      expect(result).toEqual({});
    });

    it('should parse filter object format', () => {
      const result = parseFilters(
        { filter: { status: 'active', type: 'expense' } },
        allowedFields
      );

      expect(result).toEqual({
        status: 'active',
        type: 'expense',
      });
    });

    it('should parse bracket notation format', () => {
      const result = parseFilters(
        { 'filter[status]': 'active', 'filter[type]': 'expense' },
        allowedFields
      );

      expect(result).toEqual({
        status: 'active',
        type: 'expense',
      });
    });

    it('should throw error for non-allowlisted field in object format', () => {
      expect(() =>
        parseFilters({ filter: { password: 'secret' } }, allowedFields)
      ).toThrow('Invalid filter field: "password"');
    });

    it('should throw error for non-allowlisted field in bracket format', () => {
      expect(() =>
        parseFilters({ 'filter[password]': 'secret' }, allowedFields)
      ).toThrow('Invalid filter field: "password"');
    });

    it('should ignore non-filter query params', () => {
      const result = parseFilters(
        { status: 'active', 'filter[type]': 'expense', other: 'value' },
        allowedFields
      );

      expect(result).toEqual({ type: 'expense' });
    });
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // buildMongoQuery
  // ─────────────────────────────────────────────────────────────────────────────

  describe('buildMongoQuery', () => {
    it('should return empty object for empty filters', () => {
      const result = buildMongoQuery({});

      expect(result).toEqual({});
    });

    it('should pass through string values by default', () => {
      const result = buildMongoQuery({ status: 'active' });

      expect(result).toEqual({ status: 'active' });
    });

    it('should convert number type', () => {
      const result = buildMongoQuery({ amount: '100' }, { amount: 'number' });

      expect(result).toEqual({ amount: 100 });
    });

    it('should convert boolean type', () => {
      const result = buildMongoQuery({ active: 'true' }, { active: 'boolean' });

      expect(result).toEqual({ active: true });
    });

    it('should handle false boolean', () => {
      const result = buildMongoQuery({ active: 'false' }, { active: 'boolean' });

      expect(result).toEqual({ active: false });
    });

    it('should convert date type', () => {
      const result = buildMongoQuery(
        { createdAt: '2024-01-01T00:00:00.000Z' },
        { createdAt: 'date' }
      );

      expect(result.createdAt).toBeInstanceOf(Date);
    });

    it('should convert array type to $in operator', () => {
      const result = buildMongoQuery(
        { status: 'active,pending' },
        { status: 'array' }
      );

      expect(result).toEqual({ status: { $in: ['active', 'pending'] } });
    });

    it('should skip empty/null values', () => {
      const result = buildMongoQuery({ status: '', type: null, name: 'test' });

      expect(result).toEqual({ name: 'test' });
    });
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // buildPaginationMeta
  // ─────────────────────────────────────────────────────────────────────────────

  describe('buildPaginationMeta', () => {
    it('should build correct pagination meta', () => {
      const result = buildPaginationMeta(2, 10, 55);

      expect(result).toEqual({
        page: 2,
        limit: 10,
        totalItems: 55,
        totalPages: 6,
        hasNextPage: true,
        hasPrevPage: true,
      });
    });

    it('should return hasNextPage false on last page', () => {
      const result = buildPaginationMeta(3, 10, 30);

      expect(result.hasNextPage).toBe(false);
      expect(result.hasPrevPage).toBe(true);
    });

    it('should return hasPrevPage false on first page', () => {
      const result = buildPaginationMeta(1, 10, 50);

      expect(result.hasPrevPage).toBe(false);
      expect(result.hasNextPage).toBe(true);
    });

    it('should handle empty results', () => {
      const result = buildPaginationMeta(1, 10, 0);

      expect(result).toEqual({
        page: 1,
        limit: 10,
        totalItems: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
      });
    });
  });
});
