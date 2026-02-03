const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
const { DynamoDBClient, PutItemCommand } = require('@aws-sdk/client-dynamodb');
const { v4: uuidv4 } = require('uuid');

const bedrock = new BedrockRuntimeClient({ region: process.env.AWS_REGION || 'us-east-1' });
const dynamodb = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });

/**
 * Developer Productivity Tools Handler
 * Provides code review, documentation generation, and debugging assistance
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
      case '/api/dev/review-code':
        return await reviewCode(requestBody, headers);
      case '/api/dev/generate-docs':
        return await generateDocumentation(requestBody, headers);
      case '/api/dev/debug-assist':
        return await debugAssist(requestBody, headers);
      default:
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Endpoint not found' })
        };
    }
  } catch (error) {
    console.error('Dev Tools Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Internal server error', details: error.message })
    };
  }
};

/**
 * Automated code review with actionable feedback
 */
async function reviewCode(requestBody, headers) {
  const { 
    code, 
    language = 'javascript', 
    reviewType = 'comprehensive',
    focusAreas = ['quality', 'security', 'performance'] 
  } = requestBody;

  if (!code) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Code is required' })
    };
  }

  try {
    const reviewPrompt = createCodeReviewPrompt(code, language, reviewType, focusAreas);
    
    const command = new InvokeModelCommand({
      modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
      body: JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: 2000,
        messages: [{
          role: "user",
          content: reviewPrompt
        }]
      })
    });

    const response = await bedrock.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    
    // Parse and structure the review
    const reviewText = responseBody.content[0].text;
    const structuredReview = parseCodeReview(reviewText);
    
    const review = {
      id: uuidv4(),
      code,
      language,
      reviewType,
      focusAreas,
      review: structuredReview,
      overallScore: calculateOverallScore(structuredReview),
      timestamp: new Date().toISOString()
    };

    // Store review for analytics
    await storeCodeReview(review);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: review
      })
    };
  } catch (error) {
    console.error('Code review error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to review code' })
    };
  }
}

/**
 * Generate comprehensive documentation
 */
async function generateDocumentation(requestBody, headers) {
  const { 
    code, 
    language = 'javascript', 
    docType = 'api',
    includeExamples = true 
  } = requestBody;

  if (!code) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Code is required' })
    };
  }

  try {
    const docPrompt = createDocumentationPrompt(code, language, docType, includeExamples);
    
    const command = new InvokeModelCommand({
      modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
      body: JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: 1500,
        messages: [{
          role: "user",
          content: docPrompt
        }]
      })
    });

    const response = await bedrock.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    
    const documentation = {
      id: uuidv4(),
      code,
      language,
      docType,
      documentation: responseBody.content[0].text,
      includeExamples,
      timestamp: new Date().toISOString()
    };

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: documentation
      })
    };
  } catch (error) {
    console.error('Documentation generation error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to generate documentation' })
    };
  }
}

/**
 * Debugging assistance with root cause analysis
 */
async function debugAssist(requestBody, headers) {
  const { 
    code, 
    error, 
    language = 'javascript',
    context = '',
    expectedBehavior = '' 
  } = requestBody;

  if (!code && !error) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Code or error message is required' })
    };
  }

  try {
    const debugPrompt = createDebugPrompt(code, error, language, context, expectedBehavior);
    
    const command = new InvokeModelCommand({
      modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
      body: JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: 1500,
        messages: [{
          role: "user",
          content: debugPrompt
        }]
      })
    });

    const response = await bedrock.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    
    const debugAnalysis = parseDebugResponse(responseBody.content[0].text);
    
    const result = {
      id: uuidv4(),
      code,
      error,
      language,
      context,
      analysis: debugAnalysis,
      timestamp: new Date().toISOString()
    };

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: result
      })
    };
  } catch (error) {
    console.error('Debug assist error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to provide debug assistance' })
    };
  }
}

/**
 * Create comprehensive code review prompt
 */
function createCodeReviewPrompt(code, language, reviewType, focusAreas) {
  const focusInstructions = {
    quality: "Check code readability, maintainability, and adherence to best practices",
    security: "Identify potential security vulnerabilities and unsafe practices",
    performance: "Analyze performance implications and suggest optimizations",
    testing: "Evaluate testability and suggest testing strategies"
  };

  const selectedFocus = focusAreas.map(area => focusInstructions[area]).join('\n');

  return `Perform a ${reviewType} code review for this ${language} code:

\`\`\`${language}
${code}
\`\`\`

Focus Areas:
${selectedFocus}

Provide a structured review with:

## Issues Found
List specific issues with:
- Line number (if applicable)
- Severity (Critical/High/Medium/Low)
- Description
- Suggested fix

## Positive Aspects
Highlight what's done well

## Recommendations
- Immediate fixes needed
- Long-term improvements
- Best practices to adopt

## Overall Assessment
- Code quality score (1-10)
- Main strengths
- Primary concerns

Be specific, actionable, and constructive. Focus on meaningful improvements.`;
}

/**
 * Create documentation generation prompt
 */
function createDocumentationPrompt(code, language, docType, includeExamples) {
  const docTypeInstructions = {
    api: "Generate API documentation with endpoints, parameters, and responses",
    function: "Document functions with parameters, return values, and usage",
    class: "Document classes with methods, properties, and usage patterns",
    module: "Document module purpose, exports, and integration guide"
  };

  return `Generate ${docType} documentation for this ${language} code:

\`\`\`${language}
${code}
\`\`\`

${docTypeInstructions[docType] || docTypeInstructions.function}

Include:
1. Clear description of purpose
2. Parameters/inputs with types and descriptions
3. Return values/outputs
4. Error handling
${includeExamples ? '5. Usage examples' : ''}
6. Notes about dependencies or requirements

Format as clean, professional documentation that developers can easily understand and use.`;
}

/**
 * Create debugging assistance prompt
 */
function createDebugPrompt(code, error, language, context, expectedBehavior) {
  return `Help debug this ${language} issue:

${code ? `Code:\n\`\`\`${language}\n${code}\n\`\`\`` : ''}

${error ? `Error: ${error}` : ''}

${context ? `Context: ${context}` : ''}

${expectedBehavior ? `Expected Behavior: ${expectedBehavior}` : ''}

Provide debugging assistance with:

## Root Cause Analysis
- What's causing the issue
- Why it's happening

## Step-by-Step Solution
1. Immediate fixes
2. Code changes needed
3. Testing approach

## Prevention
- How to avoid this in the future
- Best practices to follow

## Alternative Approaches
- Different ways to solve the problem
- Trade-offs to consider

Be specific with code examples and clear explanations.`;
}

/**
 * Parse code review response into structured format
 */
function parseCodeReview(reviewText) {
  const sections = {
    issues: [],
    positives: [],
    recommendations: [],
    assessment: {}
  };

  // Simple parsing - in production, use more sophisticated NLP
  const lines = reviewText.split('\n');
  let currentSection = '';
  
  for (const line of lines) {
    if (line.includes('Issues Found') || line.includes('## Issues')) {
      currentSection = 'issues';
    } else if (line.includes('Positive') || line.includes('## Positive')) {
      currentSection = 'positives';
    } else if (line.includes('Recommendations') || line.includes('## Recommendations')) {
      currentSection = 'recommendations';
    } else if (line.includes('Assessment') || line.includes('## Overall')) {
      currentSection = 'assessment';
    }
    
    if (line.trim() && !line.startsWith('#') && currentSection) {
      if (currentSection === 'assessment') {
        sections.assessment.summary = line.trim();
      } else {
        sections[currentSection].push(line.trim());
      }
    }
  }

  return sections;
}

/**
 * Parse debug response into structured format
 */
function parseDebugResponse(debugText) {
  return {
    rootCause: extractSection(debugText, 'Root Cause'),
    solution: extractSection(debugText, 'Solution'),
    prevention: extractSection(debugText, 'Prevention'),
    alternatives: extractSection(debugText, 'Alternative'),
    fullAnalysis: debugText
  };
}

/**
 * Extract section from text
 */
function extractSection(text, sectionName) {
  const regex = new RegExp(`## ${sectionName}[^#]*`, 'i');
  const match = text.match(regex);
  return match ? match[0].replace(`## ${sectionName}`, '').trim() : '';
}

/**
 * Calculate overall code quality score
 */
function calculateOverallScore(review) {
  const criticalIssues = review.issues.filter(issue => 
    issue.toLowerCase().includes('critical')).length;
  const highIssues = review.issues.filter(issue => 
    issue.toLowerCase().includes('high')).length;
  const positives = review.positives.length;
  
  let score = 100;
  score -= criticalIssues * 20;
  score -= highIssues * 10;
  score += positives * 5;
  
  return Math.max(0, Math.min(100, score));
}

/**
 * Store code review for analytics
 */
async function storeCodeReview(review) {
  try {
    const command = new PutItemCommand({
      TableName: `${process.env.DYNAMODB_TABLE}-code-reviews`,
      Item: {
        reviewId: { S: review.id },
        language: { S: review.language },
        reviewType: { S: review.reviewType },
        overallScore: { N: review.overallScore.toString() },
        issueCount: { N: review.review.issues.length.toString() },
        timestamp: { S: review.timestamp }
      }
    });
    
    await dynamodb.send(command);
  } catch (error) {
    console.error('Failed to store code review:', error);
  }
}