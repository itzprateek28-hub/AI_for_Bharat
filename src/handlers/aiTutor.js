const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
const { DynamoDBClient, PutItemCommand, GetItemCommand } = require('@aws-sdk/client-dynamodb');
const { v4: uuidv4 } = require('uuid');

const bedrock = new BedrockRuntimeClient({ region: process.env.AWS_REGION || 'us-east-1' });
const dynamodb = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });

/**
 * AI Tutor Handler - Provides personalized explanations and learning assistance
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
  };

  try {
    const { httpMethod, path, body } = event;
    const requestBody = JSON.parse(body || '{}');

    if (httpMethod === 'OPTIONS') {
      return { statusCode: 200, headers, body: '' };
    }

    switch (path) {
      case '/api/tutor/explain':
        return await explainConcept(requestBody, headers);
      case '/api/tutor/generate-examples':
        return await generateExamples(requestBody, headers);
      default:
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Endpoint not found' })
        };
    }
  } catch (error) {
    console.error('AI Tutor Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Internal server error', details: error.message })
    };
  }
};

/**
 * Explain complex concepts in simple, adaptive language
 */
async function explainConcept(requestBody, headers) {
  const { concept, userLevel = 'beginner', learningStyle = 'visual', context = '' } = requestBody;

  if (!concept) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Concept is required' })
    };
  }

  // Create adaptive prompt based on user level and learning style
  const prompt = createAdaptivePrompt(concept, userLevel, learningStyle, context);

  try {
    const command = new InvokeModelCommand({
      modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
      body: JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: 1000,
        messages: [{
          role: "user",
          content: prompt
        }]
      })
    });

    const response = await bedrock.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    
    const explanation = {
      id: uuidv4(),
      concept,
      explanation: responseBody.content[0].text,
      userLevel,
      learningStyle,
      timestamp: new Date().toISOString(),
      clarity_score: calculateClarityScore(responseBody.content[0].text)
    };

    // Store explanation for learning analytics
    await storeExplanation(explanation);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: explanation
      })
    };
  } catch (error) {
    console.error('Bedrock API Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to generate explanation' })
    };
  }
}

/**
 * Generate interactive examples and analogies
 */
async function generateExamples(requestBody, headers) {
  const { concept, exampleType = 'code', difficulty = 'beginner' } = requestBody;

  if (!concept) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Concept is required' })
    };
  }

  const prompt = `Generate 3 practical ${exampleType} examples for "${concept}" at ${difficulty} level.
  
  Requirements:
  - Make examples progressively more complex
  - Include clear explanations for each example
  - Add real-world use cases
  - Format as JSON with structure: {examples: [{title, code, explanation, useCase}]}
  
  Focus on clarity and practical application.`;

  try {
    const command = new InvokeModelCommand({
      modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
      body: JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: 1500,
        messages: [{
          role: "user",
          content: prompt
        }]
      })
    });

    const response = await bedrock.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    
    // Parse the generated examples
    let examples;
    try {
      const content = responseBody.content[0].text;
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      examples = jsonMatch ? JSON.parse(jsonMatch[0]) : { examples: [] };
    } catch (parseError) {
      examples = { examples: [{ title: "Example", code: responseBody.content[0].text, explanation: "Generated example", useCase: "Learning" }] };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          concept,
          exampleType,
          difficulty,
          ...examples,
          timestamp: new Date().toISOString()
        }
      })
    };
  } catch (error) {
    console.error('Example Generation Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to generate examples' })
    };
  }
}

/**
 * Create adaptive prompt based on user characteristics
 */
function createAdaptivePrompt(concept, userLevel, learningStyle, context) {
  const levelInstructions = {
    beginner: "Explain in very simple terms, avoid jargon, use analogies from everyday life",
    intermediate: "Use some technical terms but explain them, provide practical examples",
    advanced: "Use technical language appropriately, focus on nuances and edge cases"
  };

  const styleInstructions = {
    visual: "Use diagrams, flowcharts, or visual metaphors in text form",
    auditory: "Use conversational tone, rhythm, and verbal explanations",
    kinesthetic: "Focus on hands-on examples, step-by-step processes, and practical applications",
    reading: "Provide detailed written explanations with clear structure"
  };

  return `You are an expert AI tutor. Explain "${concept}" to a ${userLevel} learner who prefers ${learningStyle} learning.

${levelInstructions[userLevel] || levelInstructions.beginner}
${styleInstructions[learningStyle] || styleInstructions.visual}

${context ? `Additional context: ${context}` : ''}

Structure your explanation with:
1. Simple definition
2. Why it matters
3. How it works (step by step)
4. Common examples
5. Common mistakes to avoid
6. Next steps for learning

Make it engaging, clear, and actionable. Focus on understanding over memorization.`;
}

/**
 * Calculate clarity score based on explanation characteristics
 */
function calculateClarityScore(text) {
  const sentences = text.split('.').length;
  const words = text.split(' ').length;
  const avgWordsPerSentence = words / sentences;
  
  // Simple heuristic: shorter sentences and common words = higher clarity
  let score = 100;
  if (avgWordsPerSentence > 20) score -= 20;
  if (avgWordsPerSentence > 30) score -= 20;
  
  // Check for jargon indicators
  const jargonWords = ['algorithm', 'implementation', 'instantiation', 'polymorphism'];
  const jargonCount = jargonWords.filter(word => text.toLowerCase().includes(word)).length;
  score -= jargonCount * 5;
  
  return Math.max(score, 0);
}

/**
 * Store explanation for analytics and improvement
 */
async function storeExplanation(explanation) {
  try {
    const command = new PutItemCommand({
      TableName: `${process.env.DYNAMODB_TABLE}-explanations`,
      Item: {
        explanationId: { S: explanation.id },
        concept: { S: explanation.concept },
        explanation: { S: explanation.explanation },
        userLevel: { S: explanation.userLevel },
        learningStyle: { S: explanation.learningStyle },
        clarityScore: { N: explanation.clarity_score.toString() },
        timestamp: { S: explanation.timestamp }
      }
    });
    
    await dynamodb.send(command);
  } catch (error) {
    console.error('Failed to store explanation:', error);
    // Don't fail the request if storage fails
  }
}