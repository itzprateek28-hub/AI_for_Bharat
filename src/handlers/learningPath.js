const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
const { DynamoDBClient, PutItemCommand, GetItemCommand, QueryCommand } = require('@aws-sdk/client-dynamodb');
const { v4: uuidv4 } = require('uuid');

const bedrock = new BedrockRuntimeClient({ region: process.env.AWS_REGION || 'us-east-1' });
const dynamodb = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });

/**
 * Learning Path Handler - Creates personalized learning journeys
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
  };

  try {
    const { httpMethod, path, queryStringParameters, body } = event;
    const requestBody = JSON.parse(body || '{}');

    if (httpMethod === 'OPTIONS') {
      return { statusCode: 200, headers, body: '' };
    }

    switch (path) {
      case '/api/learning/path':
        if (httpMethod === 'GET') {
          return await getLearningPath(queryStringParameters, headers);
        } else if (httpMethod === 'POST') {
          return await createLearningPath(requestBody, headers);
        }
        break;
      case '/api/learning/progress':
        return await updateProgress(requestBody, headers);
      default:
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Endpoint not found' })
        };
    }
  } catch (error) {
    console.error('Learning Path Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Internal server error', details: error.message })
    };
  }
};

/**
 * Create personalized learning path
 */
async function createLearningPath(requestBody, headers) {
  const { 
    userId,
    goals = [],
    currentSkills = [],
    timeCommitment = 'moderate',
    learningStyle = 'mixed',
    experience = 'beginner'
  } = requestBody;

  if (!userId) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'User ID is required' })
    };
  }

  try {
    // Get user's learning history
    const learningHistory = await getUserLearningHistory(userId);
    
    // Generate personalized learning path
    const learningPath = await generateLearningPath(
      goals, currentSkills, timeCommitment, learningStyle, experience, learningHistory
    );
    
    // Store the learning path
    const pathId = uuidv4();
    const pathData = {
      pathId,
      userId,
      goals,
      currentSkills,
      timeCommitment,
      learningStyle,
      experience,
      path: learningPath,
      createdAt: new Date().toISOString(),
      progress: 0
    };

    await storeLearningPath(pathData);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: pathData
      })
    };
  } catch (error) {
    console.error('Create learning path error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to create learning path' })
    };
  }
}

/**
 * Get existing learning path
 */
async function getLearningPath(queryParams, headers) {
  const { userId, pathId } = queryParams || {};

  if (!userId) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'User ID is required' })
    };
  }

  try {
    let learningPath;
    
    if (pathId) {
      learningPath = await getLearningPathById(pathId);
    } else {
      learningPath = await getLatestLearningPath(userId);
    }

    if (!learningPath) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'Learning path not found' })
      };
    }

    // Get current progress
    const progress = await getLearningProgress(userId, learningPath.pathId);
    learningPath.currentProgress = progress;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: learningPath
      })
    };
  } catch (error) {
    console.error('Get learning path error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to get learning path' })
    };
  }
}

/**
 * Update learning progress
 */
async function updateProgress(requestBody, headers) {
  const { 
    userId, 
    pathId, 
    topicId, 
    completed = false, 
    timeSpent = 0,
    score = null 
  } = requestBody;

  if (!userId || !pathId || !topicId) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'User ID, path ID, and topic ID are required' })
    };
  }

  try {
    const progressData = {
      userId,
      pathId,
      topicId,
      completed,
      timeSpent,
      score,
      updatedAt: new Date().toISOString()
    };

    await updateLearningProgress(progressData);

    // Calculate overall progress
    const overallProgress = await calculateOverallProgress(userId, pathId);
    
    // Generate next recommendations
    const nextRecommendations = await generateNextRecommendations(userId, pathId, topicId);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          progress: progressData,
          overallProgress,
          nextRecommendations
        }
      })
    };
  } catch (error) {
    console.error('Update progress error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to update progress' })
    };
  }
}

/**
 * Generate personalized learning path using AI
 */
async function generateLearningPath(goals, currentSkills, timeCommitment, learningStyle, experience, history) {
  const prompt = `Create a personalized learning path for a ${experience} level learner.

Goals: ${goals.join(', ')}
Current Skills: ${currentSkills.join(', ')}
Time Commitment: ${timeCommitment} (light: 1-2 hours/week, moderate: 3-5 hours/week, intensive: 6+ hours/week)
Learning Style: ${learningStyle}
${history.length > 0 ? `Previous Learning: ${history.map(h => h.topic).join(', ')}` : ''}

Create a structured learning path with:

1. **Foundation Phase** (if needed)
   - Essential prerequisites
   - Basic concepts to master first

2. **Core Learning Phase**
   - Main topics aligned with goals
   - Progressive difficulty
   - Practical projects

3. **Advanced Phase**
   - Specialized topics
   - Real-world applications
   - Portfolio projects

For each topic, include:
- Title and description
- Estimated time to complete
- Prerequisites
- Learning resources (types: video, article, practice, project)
- Success criteria
- Practical exercises

Format as JSON with this structure:
{
  "phases": [
    {
      "name": "Foundation",
      "topics": [
        {
          "id": "topic-1",
          "title": "Topic Title",
          "description": "What you'll learn",
          "estimatedHours": 4,
          "prerequisites": [],
          "resources": [
            {"type": "video", "title": "Resource Title", "duration": "30 min"},
            {"type": "practice", "title": "Exercise Title", "duration": "1 hour"}
          ],
          "successCriteria": ["Can explain X", "Can implement Y"],
          "practicalExercise": "Build a simple X"
        }
      ]
    }
  ],
  "totalEstimatedHours": 40,
  "milestones": ["Complete Foundation", "Build First Project", "Master Advanced Concepts"]
}

Make it practical, achievable, and aligned with the learner's goals and constraints.`;

  try {
    const command = new InvokeModelCommand({
      modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
      body: JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: 3000,
        messages: [{
          role: "user",
          content: prompt
        }]
      })
    });

    const response = await bedrock.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    
    // Parse the JSON response
    const content = responseBody.content[0].text;
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    } else {
      // Fallback structure if JSON parsing fails
      return createFallbackLearningPath(goals, experience);
    }
  } catch (error) {
    console.error('Learning path generation error:', error);
    return createFallbackLearningPath(goals, experience);
  }
}

/**
 * Create fallback learning path structure
 */
function createFallbackLearningPath(goals, experience) {
  return {
    phases: [
      {
        name: "Foundation",
        topics: [
          {
            id: "foundation-1",
            title: "Getting Started",
            description: "Introduction to core concepts",
            estimatedHours: 4,
            prerequisites: [],
            resources: [
              { type: "article", title: "Introduction Guide", duration: "30 min" },
              { type: "practice", title: "Basic Exercises", duration: "2 hours" }
            ],
            successCriteria: ["Understand basic concepts", "Complete introductory exercises"],
            practicalExercise: "Build your first simple project"
          }
        ]
      },
      {
        name: "Core Learning",
        topics: [
          {
            id: "core-1",
            title: "Main Concepts",
            description: "Deep dive into core topics",
            estimatedHours: 8,
            prerequisites: ["foundation-1"],
            resources: [
              { type: "video", title: "Core Concepts Tutorial", duration: "2 hours" },
              { type: "project", title: "Hands-on Project", duration: "4 hours" }
            ],
            successCriteria: ["Master core concepts", "Complete practical project"],
            practicalExercise: "Build an intermediate project"
          }
        ]
      }
    ],
    totalEstimatedHours: 12,
    milestones: ["Complete Foundation", "Master Core Concepts", "Build Portfolio Project"]
  };
}

/**
 * Get user's learning history
 */
async function getUserLearningHistory(userId) {
  try {
    const command = new QueryCommand({
      TableName: `${process.env.DYNAMODB_TABLE}-learning-progress`,
      KeyConditionExpression: 'userId = :userId',
      ExpressionAttributeValues: {
        ':userId': { S: userId }
      },
      Limit: 20
    });

    const response = await dynamodb.send(command);
    return response.Items?.map(item => ({
      topic: item.topicId?.S,
      completed: item.completed?.BOOL,
      score: item.score?.N ? parseInt(item.score.N) : null,
      timeSpent: item.timeSpent?.N ? parseInt(item.timeSpent.N) : 0
    })) || [];
  } catch (error) {
    console.error('Error getting learning history:', error);
    return [];
  }
}

/**
 * Store learning path
 */
async function storeLearningPath(pathData) {
  const command = new PutItemCommand({
    TableName: `${process.env.DYNAMODB_TABLE}-learning-paths`,
    Item: {
      pathId: { S: pathData.pathId },
      userId: { S: pathData.userId },
      goals: { SS: pathData.goals },
      currentSkills: { SS: pathData.currentSkills },
      timeCommitment: { S: pathData.timeCommitment },
      learningStyle: { S: pathData.learningStyle },
      experience: { S: pathData.experience },
      path: { S: JSON.stringify(pathData.path) },
      createdAt: { S: pathData.createdAt },
      progress: { N: pathData.progress.toString() }
    }
  });

  await dynamodb.send(command);
}

/**
 * Get learning path by ID
 */
async function getLearningPathById(pathId) {
  try {
    const command = new GetItemCommand({
      TableName: `${process.env.DYNAMODB_TABLE}-learning-paths`,
      Key: {
        pathId: { S: pathId }
      }
    });

    const response = await dynamodb.send(command);
    if (!response.Item) return null;

    return {
      pathId: response.Item.pathId.S,
      userId: response.Item.userId.S,
      goals: response.Item.goals.SS,
      currentSkills: response.Item.currentSkills.SS,
      timeCommitment: response.Item.timeCommitment.S,
      learningStyle: response.Item.learningStyle.S,
      experience: response.Item.experience.S,
      path: JSON.parse(response.Item.path.S),
      createdAt: response.Item.createdAt.S,
      progress: parseInt(response.Item.progress.N)
    };
  } catch (error) {
    console.error('Error getting learning path:', error);
    return null;
  }
}

/**
 * Get latest learning path for user
 */
async function getLatestLearningPath(userId) {
  try {
    const command = new QueryCommand({
      TableName: `${process.env.DYNAMODB_TABLE}-learning-paths`,
      IndexName: 'UserIndex',
      KeyConditionExpression: 'userId = :userId',
      ExpressionAttributeValues: {
        ':userId': { S: userId }
      },
      ScanIndexForward: false,
      Limit: 1
    });

    const response = await dynamodb.send(command);
    if (!response.Items || response.Items.length === 0) return null;

    const item = response.Items[0];
    return {
      pathId: item.pathId.S,
      userId: item.userId.S,
      goals: item.goals.SS,
      currentSkills: item.currentSkills.SS,
      timeCommitment: item.timeCommitment.S,
      learningStyle: item.learningStyle.S,
      experience: item.experience.S,
      path: JSON.parse(item.path.S),
      createdAt: item.createdAt.S,
      progress: parseInt(item.progress.N)
    };
  } catch (error) {
    console.error('Error getting latest learning path:', error);
    return null;
  }
}

/**
 * Update learning progress
 */
async function updateLearningProgress(progressData) {
  const command = new PutItemCommand({
    TableName: `${process.env.DYNAMODB_TABLE}-learning-progress`,
    Item: {
      userId: { S: progressData.userId },
      topicId: { S: progressData.topicId },
      pathId: { S: progressData.pathId },
      completed: { BOOL: progressData.completed },
      timeSpent: { N: progressData.timeSpent.toString() },
      score: progressData.score ? { N: progressData.score.toString() } : { NULL: true },
      updatedAt: { S: progressData.updatedAt }
    }
  });

  await dynamodb.send(command);
}

/**
 * Get learning progress
 */
async function getLearningProgress(userId, pathId) {
  try {
    const command = new QueryCommand({
      TableName: `${process.env.DYNAMODB_TABLE}-learning-progress`,
      KeyConditionExpression: 'userId = :userId',
      FilterExpression: 'pathId = :pathId',
      ExpressionAttributeValues: {
        ':userId': { S: userId },
        ':pathId': { S: pathId }
      }
    });

    const response = await dynamodb.send(command);
    return response.Items?.map(item => ({
      topicId: item.topicId.S,
      completed: item.completed.BOOL,
      timeSpent: parseInt(item.timeSpent.N),
      score: item.score?.N ? parseInt(item.score.N) : null,
      updatedAt: item.updatedAt.S
    })) || [];
  } catch (error) {
    console.error('Error getting learning progress:', error);
    return [];
  }
}

/**
 * Calculate overall progress percentage
 */
async function calculateOverallProgress(userId, pathId) {
  const progress = await getLearningProgress(userId, pathId);
  const completedTopics = progress.filter(p => p.completed).length;
  const totalTopics = progress.length;
  
  return totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
}

/**
 * Generate next learning recommendations
 */
async function generateNextRecommendations(userId, pathId, completedTopicId) {
  // Simple recommendation logic - in production, use more sophisticated AI
  const recommendations = [
    {
      type: "next_topic",
      title: "Continue with the next topic in your learning path",
      priority: "high"
    },
    {
      type: "practice",
      title: "Practice what you've learned with additional exercises",
      priority: "medium"
    },
    {
      type: "review",
      title: "Review previous topics to reinforce learning",
      priority: "low"
    }
  ];

  return recommendations;
}