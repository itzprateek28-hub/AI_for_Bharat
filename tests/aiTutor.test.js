const { handler } = require('../src/handlers/aiTutor');

// Mock AWS SDK
jest.mock('@aws-sdk/client-bedrock-runtime');
jest.mock('@aws-sdk/client-dynamodb');

describe('AI Tutor Handler', () => {
  beforeEach(() => {
    process.env.DYNAMODB_TABLE = 'test-table';
    process.env.AWS_REGION = 'us-east-1';
  });

  test('should handle explain concept request', async () => {
    const event = {
      httpMethod: 'POST',
      path: '/api/tutor/explain',
      body: JSON.stringify({
        concept: 'JavaScript closures',
        userLevel: 'beginner',
        learningStyle: 'visual'
      })
    };

    const result = await handler(event);
    
    expect(result.statusCode).toBe(200);
    expect(result.headers['Content-Type']).toBe('application/json');
  });

  test('should handle missing concept', async () => {
    const event = {
      httpMethod: 'POST',
      path: '/api/tutor/explain',
      body: JSON.stringify({
        userLevel: 'beginner'
      })
    };

    const result = await handler(event);
    
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body);
    expect(body.error).toBe('Concept is required');
  });

  test('should handle OPTIONS request', async () => {
    const event = {
      httpMethod: 'OPTIONS',
      path: '/api/tutor/explain'
    };

    const result = await handler(event);
    
    expect(result.statusCode).toBe(200);
    expect(result.headers['Access-Control-Allow-Origin']).toBe('*');
  });

  test('should handle generate examples request', async () => {
    const event = {
      httpMethod: 'POST',
      path: '/api/tutor/generate-examples',
      body: JSON.stringify({
        concept: 'Array methods',
        exampleType: 'code',
        difficulty: 'intermediate'
      })
    };

    const result = await handler(event);
    
    expect(result.statusCode).toBe(200);
  });
});