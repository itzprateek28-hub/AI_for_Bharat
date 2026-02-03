// Jest setup file
global.console = {
  ...console,
  // Uncomment to ignore specific log levels during tests
  // log: jest.fn(),
  // debug: jest.fn(),
  // info: jest.fn(),
  // warn: jest.fn(),
  error: jest.fn()
};

// Mock AWS SDK clients
jest.mock('@aws-sdk/client-bedrock-runtime', () => ({
  BedrockRuntimeClient: jest.fn(() => ({
    send: jest.fn().mockResolvedValue({
      body: new TextEncoder().encode(JSON.stringify({
        content: [{
          text: 'Mock AI response for testing'
        }]
      }))
    })
  })),
  InvokeModelCommand: jest.fn()
}));

jest.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn(() => ({
    send: jest.fn().mockResolvedValue({
      Items: [],
      Item: null
    })
  })),
  PutItemCommand: jest.fn(),
  GetItemCommand: jest.fn(),
  QueryCommand: jest.fn()
}));

jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn(() => ({
    send: jest.fn().mockResolvedValue({})
  })),
  PutObjectCommand: jest.fn(),
  GetObjectCommand: jest.fn()
}));

jest.mock('@aws-sdk/client-comprehend', () => ({
  ComprehendClient: jest.fn(() => ({
    send: jest.fn().mockResolvedValue({
      Sentiment: 'POSITIVE',
      SentimentScore: {
        Positive: 0.8,
        Negative: 0.1,
        Neutral: 0.1,
        Mixed: 0.0
      }
    })
  })),
  DetectSentimentCommand: jest.fn(),
  DetectEntitiesCommand: jest.fn()
}));