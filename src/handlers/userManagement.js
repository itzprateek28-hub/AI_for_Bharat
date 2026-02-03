const { DynamoDBClient, PutItemCommand, GetItemCommand, QueryCommand } = require('@aws-sdk/client-dynamodb');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const dynamodb = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });

/**
 * User Management Handler - Authentication and user profile management
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
  };

  try {
    const { httpMethod, path, body, headers: requestHeaders } = event;
    const requestBody = JSON.parse(body || '{}');

    if (httpMethod === 'OPTIONS') {
      return { statusCode: 200, headers, body: '' };
    }

    switch (path) {
      case '/api/auth/register':
        return await registerUser(requestBody, headers);
      case '/api/auth/login':
        return await loginUser(requestBody, headers);
      case '/api/user/profile':
        return await getUserProfile(requestHeaders, headers);
      default:
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Endpoint not found' })
        };
    }
  } catch (error) {
    console.error('User Management Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Internal server error', details: error.message })
    };
  }
};

/**
 * Register new user
 */
async function registerUser(requestBody, headers) {
  const { 
    email, 
    username, 
    password, 
    learningGoals = [],
    experience = 'beginner',
    interests = [] 
  } = requestBody;

  // Validation
  if (!email || !username || !password) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Email, username, and password are required' })
    };
  }

  if (password.length < 8) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Password must be at least 8 characters long' })
    };
  }

  try {
    // Check if user already exists
    const existingUser = await getUserByEmail(email);
    if (existingUser) {
      return {
        statusCode: 409,
        headers,
        body: JSON.stringify({ error: 'User with this email already exists' })
      };
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user
    const userId = uuidv4();
    const user = {
      userId,
      email,
      username,
      password: hashedPassword,
      learningGoals,
      experience,
      interests,
      createdAt: new Date().toISOString(),
      lastLogin: null,
      profile: {
        skillLevel: experience,
        learningStyle: 'mixed',
        timeCommitment: 'moderate',
        completedTopics: 0,
        totalStudyTime: 0
      }
    };

    await storeUser(user);

    // Generate JWT token
    const token = generateJWT(userId, email);

    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          userId,
          email,
          username,
          token,
          profile: user.profile
        }
      })
    };
  } catch (error) {
    console.error('Registration error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to register user' })
    };
  }
}

/**
 * Login user
 */
async function loginUser(requestBody, headers) {
  const { email, password } = requestBody;

  if (!email || !password) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Email and password are required' })
    };
  }

  try {
    // Get user by email
    const user = await getUserByEmail(email);
    if (!user) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: 'Invalid email or password' })
      };
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: 'Invalid email or password' })
      };
    }

    // Update last login
    await updateLastLogin(user.userId);

    // Generate JWT token
    const token = generateJWT(user.userId, user.email);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          userId: user.userId,
          email: user.email,
          username: user.username,
          token,
          profile: user.profile,
          learningGoals: user.learningGoals,
          experience: user.experience,
          interests: user.interests
        }
      })
    };
  } catch (error) {
    console.error('Login error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to login' })
    };
  }
}

/**
 * Get user profile
 */
async function getUserProfile(requestHeaders, headers) {
  try {
    // Extract and verify JWT token
    const authHeader = requestHeaders.Authorization || requestHeaders.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: 'Authorization token required' })
      };
    }

    const token = authHeader.substring(7);
    const decoded = verifyJWT(token);
    
    if (!decoded) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: 'Invalid or expired token' })
      };
    }

    // Get user data
    const user = await getUserById(decoded.userId);
    if (!user) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'User not found' })
      };
    }

    // Get learning statistics
    const learningStats = await getLearningStatistics(user.userId);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          userId: user.userId,
          email: user.email,
          username: user.username,
          profile: user.profile,
          learningGoals: user.learningGoals,
          experience: user.experience,
          interests: user.interests,
          statistics: learningStats,
          createdAt: user.createdAt,
          lastLogin: user.lastLogin
        }
      })
    };
  } catch (error) {
    console.error('Get profile error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to get user profile' })
    };
  }
}

/**
 * Store user in database
 */
async function storeUser(user) {
  const command = new PutItemCommand({
    TableName: `${process.env.DYNAMODB_TABLE}-users`,
    Item: {
      userId: { S: user.userId },
      email: { S: user.email },
      username: { S: user.username },
      password: { S: user.password },
      learningGoals: { SS: user.learningGoals.length > 0 ? user.learningGoals : ['general'] },
      experience: { S: user.experience },
      interests: { SS: user.interests.length > 0 ? user.interests : ['programming'] },
      createdAt: { S: user.createdAt },
      lastLogin: user.lastLogin ? { S: user.lastLogin } : { NULL: true },
      profile: { S: JSON.stringify(user.profile) }
    }
  });

  await dynamodb.send(command);
}

/**
 * Get user by email
 */
async function getUserByEmail(email) {
  try {
    const command = new QueryCommand({
      TableName: `${process.env.DYNAMODB_TABLE}-users`,
      IndexName: 'EmailIndex',
      KeyConditionExpression: 'email = :email',
      ExpressionAttributeValues: {
        ':email': { S: email }
      }
    });

    const response = await dynamodb.send(command);
    if (!response.Items || response.Items.length === 0) {
      return null;
    }

    const item = response.Items[0];
    return {
      userId: item.userId.S,
      email: item.email.S,
      username: item.username.S,
      password: item.password.S,
      learningGoals: item.learningGoals.SS,
      experience: item.experience.S,
      interests: item.interests.SS,
      createdAt: item.createdAt.S,
      lastLogin: item.lastLogin?.S || null,
      profile: JSON.parse(item.profile.S)
    };
  } catch (error) {
    console.error('Error getting user by email:', error);
    return null;
  }
}

/**
 * Get user by ID
 */
async function getUserById(userId) {
  try {
    const command = new GetItemCommand({
      TableName: `${process.env.DYNAMODB_TABLE}-users`,
      Key: {
        userId: { S: userId }
      }
    });

    const response = await dynamodb.send(command);
    if (!response.Item) {
      return null;
    }

    const item = response.Item;
    return {
      userId: item.userId.S,
      email: item.email.S,
      username: item.username.S,
      learningGoals: item.learningGoals.SS,
      experience: item.experience.S,
      interests: item.interests.SS,
      createdAt: item.createdAt.S,
      lastLogin: item.lastLogin?.S || null,
      profile: JSON.parse(item.profile.S)
    };
  } catch (error) {
    console.error('Error getting user by ID:', error);
    return null;
  }
}

/**
 * Update last login timestamp
 */
async function updateLastLogin(userId) {
  try {
    const command = new PutItemCommand({
      TableName: `${process.env.DYNAMODB_TABLE}-users`,
      Key: {
        userId: { S: userId }
      },
      UpdateExpression: 'SET lastLogin = :lastLogin',
      ExpressionAttributeValues: {
        ':lastLogin': { S: new Date().toISOString() }
      }
    });

    await dynamodb.send(command);
  } catch (error) {
    console.error('Error updating last login:', error);
  }
}

/**
 * Generate JWT token
 */
function generateJWT(userId, email) {
  const payload = {
    userId,
    email,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 hours
  };

  return jwt.sign(payload, process.env.JWT_SECRET || 'your-secret-key');
}

/**
 * Verify JWT token
 */
function verifyJWT(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
  } catch (error) {
    console.error('JWT verification error:', error);
    return null;
  }
}

/**
 * Get learning statistics for user
 */
async function getLearningStatistics(userId) {
  try {
    // Get learning progress
    const command = new QueryCommand({
      TableName: `${process.env.DYNAMODB_TABLE}-learning-progress`,
      KeyConditionExpression: 'userId = :userId',
      ExpressionAttributeValues: {
        ':userId': { S: userId }
      }
    });

    const response = await dynamodb.send(command);
    const progressItems = response.Items || [];

    const completedTopics = progressItems.filter(item => item.completed?.BOOL).length;
    const totalStudyTime = progressItems.reduce((total, item) => {
      return total + (item.timeSpent?.N ? parseInt(item.timeSpent.N) : 0);
    }, 0);

    const averageScore = progressItems.length > 0 
      ? progressItems.reduce((total, item) => {
          return total + (item.score?.N ? parseInt(item.score.N) : 0);
        }, 0) / progressItems.length
      : 0;

    return {
      completedTopics,
      totalTopics: progressItems.length,
      totalStudyTime, // in minutes
      averageScore: Math.round(averageScore),
      completionRate: progressItems.length > 0 
        ? Math.round((completedTopics / progressItems.length) * 100) 
        : 0,
      streak: calculateLearningStreak(progressItems),
      lastActivity: getLastActivity(progressItems)
    };
  } catch (error) {
    console.error('Error getting learning statistics:', error);
    return {
      completedTopics: 0,
      totalTopics: 0,
      totalStudyTime: 0,
      averageScore: 0,
      completionRate: 0,
      streak: 0,
      lastActivity: null
    };
  }
}

/**
 * Calculate learning streak (consecutive days with activity)
 */
function calculateLearningStreak(progressItems) {
  if (progressItems.length === 0) return 0;

  // Sort by date
  const sortedItems = progressItems
    .filter(item => item.updatedAt?.S)
    .sort((a, b) => new Date(b.updatedAt.S) - new Date(a.updatedAt.S));

  if (sortedItems.length === 0) return 0;

  let streak = 1;
  let currentDate = new Date(sortedItems[0].updatedAt.S);
  
  for (let i = 1; i < sortedItems.length; i++) {
    const itemDate = new Date(sortedItems[i].updatedAt.S);
    const daysDiff = Math.floor((currentDate - itemDate) / (1000 * 60 * 60 * 24));
    
    if (daysDiff === 1) {
      streak++;
      currentDate = itemDate;
    } else if (daysDiff > 1) {
      break;
    }
  }

  return streak;
}

/**
 * Get last activity date
 */
function getLastActivity(progressItems) {
  if (progressItems.length === 0) return null;

  const lastItem = progressItems.reduce((latest, item) => {
    if (!item.updatedAt?.S) return latest;
    if (!latest || new Date(item.updatedAt.S) > new Date(latest.updatedAt.S)) {
      return item;
    }
    return latest;
  }, null);

  return lastItem?.updatedAt?.S || null;
}