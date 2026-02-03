const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
const { ComprehendClient, DetectSyntaxCommand, DetectEntitiesCommand } = require('@aws-sdk/client-comprehend');
const { DynamoDBClient, PutItemCommand } = require('@aws-sdk/client-dynamodb');
const { v4: uuidv4 } = require('uuid');

const bedrock = new BedrockRuntimeClient({ region: process.env.AWS_REGION || 'us-east-1' });
const comprehend = new ComprehendClient({ region: process.env.AWS_REGION || 'us-east-1' });
const dynamodb = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });

/**
 * Code Explainer Handler - Analyzes and explains code in plain language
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
      case '/api/code/explain':
        return await explainCode(requestBody, headers);
      case '/api/code/analyze':
        return await analyzeCodebase(requestBody, headers);
      default:
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Endpoint not found' })
        };
    }
  } catch (error) {
    console.error('Code Explainer Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Internal server error', details: error.message })
    };
  }
};

/**
 * Explain code with line-by-line breakdown and context
 */
async function explainCode(requestBody, headers) {
  const { 
    code, 
    language = 'javascript', 
    explanationLevel = 'beginner',
    includePatterns = true,
    includeOptimizations = false 
  } = requestBody;

  if (!code) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Code is required' })
    };
  }

  try {
    // Analyze code structure first
    const codeAnalysis = await analyzeCodeStructure(code, language);
    
    // Generate comprehensive explanation
    const explanation = await generateCodeExplanation(code, language, explanationLevel, includePatterns, includeOptimizations);
    
    const result = {
      id: uuidv4(),
      code,
      language,
      explanation,
      analysis: codeAnalysis,
      timestamp: new Date().toISOString(),
      complexity_score: calculateComplexityScore(code, language)
    };

    // Store analysis for learning insights
    await storeCodeAnalysis(result);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: result
      })
    };
  } catch (error) {
    console.error('Code explanation error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to explain code' })
    };
  }
}

/**
 * Analyze entire codebase for patterns and architecture
 */
async function analyzeCodebase(requestBody, headers) {
  const { files, projectType = 'web', analysisDepth = 'medium' } = requestBody;

  if (!files || !Array.isArray(files)) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Files array is required' })
    };
  }

  try {
    const analysis = {
      id: uuidv4(),
      projectType,
      analysisDepth,
      timestamp: new Date().toISOString(),
      files: []
    };

    // Analyze each file
    for (const file of files.slice(0, 10)) { // Limit to 10 files for demo
      const fileAnalysis = await analyzeFile(file);
      analysis.files.push(fileAnalysis);
    }

    // Generate overall architecture insights
    analysis.architecture = await generateArchitectureInsights(analysis.files, projectType);
    analysis.recommendations = await generateImprovementRecommendations(analysis.files);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: analysis
      })
    };
  } catch (error) {
    console.error('Codebase analysis error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to analyze codebase' })
    };
  }
}

/**
 * Generate detailed code explanation using AI
 */
async function generateCodeExplanation(code, language, level, includePatterns, includeOptimizations) {
  const prompt = `Analyze and explain this ${language} code for a ${level} developer:

\`\`\`${language}
${code}
\`\`\`

Provide a comprehensive explanation with:

1. **Overview**: What does this code do in simple terms?
2. **Line-by-line breakdown**: Explain each significant line
3. **Key concepts**: What programming concepts are demonstrated?
4. **Data flow**: How does data move through the code?
${includePatterns ? '5. **Design patterns**: What patterns are used and why?' : ''}
${includeOptimizations ? '6. **Optimizations**: How could this code be improved?' : ''}
7. **Common pitfalls**: What mistakes should be avoided?
8. **Learning resources**: What should someone study next?

Make explanations clear and educational. Use analogies where helpful.`;

  const command = new InvokeModelCommand({
    modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
    body: JSON.stringify({
      anthropic_version: "bedrock-2023-05-31",
      max_tokens: 2000,
      messages: [{
        role: "user",
        content: prompt
      }]
    })
  });

  const response = await bedrock.send(command);
  const responseBody = JSON.parse(new TextDecoder().decode(response.body));
  
  return responseBody.content[0].text;
}

/**
 * Analyze code structure and extract key information
 */
async function analyzeCodeStructure(code, language) {
  const analysis = {
    language,
    lineCount: code.split('\n').length,
    functions: extractFunctions(code, language),
    variables: extractVariables(code, language),
    imports: extractImports(code, language),
    complexity: calculateCyclomaticComplexity(code, language)
  };

  return analysis;
}

/**
 * Extract functions from code based on language
 */
function extractFunctions(code, language) {
  const patterns = {
    javascript: /function\s+(\w+)\s*\(([^)]*)\)|(\w+)\s*=\s*\(([^)]*)\)\s*=>/g,
    python: /def\s+(\w+)\s*\(([^)]*)\):/g,
    java: /(public|private|protected)?\s*(static)?\s*\w+\s+(\w+)\s*\(([^)]*)\)/g,
    csharp: /(public|private|protected)?\s*(static)?\s*\w+\s+(\w+)\s*\(([^)]*)\)/g
  };

  const pattern = patterns[language.toLowerCase()] || patterns.javascript;
  const functions = [];
  let match;

  while ((match = pattern.exec(code)) !== null) {
    functions.push({
      name: match[1] || match[3],
      parameters: match[2] || match[4] || '',
      line: code.substring(0, match.index).split('\n').length
    });
  }

  return functions;
}

/**
 * Extract variable declarations
 */
function extractVariables(code, language) {
  const patterns = {
    javascript: /(let|const|var)\s+(\w+)/g,
    python: /(\w+)\s*=/g,
    java: /(int|String|boolean|double|float)\s+(\w+)/g,
    csharp: /(int|string|bool|double|float)\s+(\w+)/g
  };

  const pattern = patterns[language.toLowerCase()] || patterns.javascript;
  const variables = [];
  let match;

  while ((match = pattern.exec(code)) !== null) {
    variables.push({
      name: match[2] || match[1],
      type: match[1],
      line: code.substring(0, match.index).split('\n').length
    });
  }

  return variables.slice(0, 20); // Limit for performance
}

/**
 * Extract import statements
 */
function extractImports(code, language) {
  const patterns = {
    javascript: /import\s+.*?from\s+['"]([^'"]+)['"]/g,
    python: /import\s+(\w+)|from\s+(\w+)\s+import/g,
    java: /import\s+([\w.]+);/g,
    csharp: /using\s+([\w.]+);/g
  };

  const pattern = patterns[language.toLowerCase()] || patterns.javascript;
  const imports = [];
  let match;

  while ((match = pattern.exec(code)) !== null) {
    imports.push(match[1] || match[2]);
  }

  return imports;
}

/**
 * Calculate basic complexity score
 */
function calculateComplexityScore(code, language) {
  const lines = code.split('\n').length;
  const functions = extractFunctions(code, language).length;
  const conditionals = (code.match(/if|else|switch|case|while|for/g) || []).length;
  const nesting = calculateNestingDepth(code);
  
  // Simple complexity formula
  return Math.min(100, (lines * 0.1) + (functions * 2) + (conditionals * 3) + (nesting * 5));
}

/**
 * Calculate cyclomatic complexity
 */
function calculateCyclomaticComplexity(code, language) {
  const decisionPoints = (code.match(/if|else if|while|for|case|catch|\?|&&|\|\|/g) || []).length;
  return decisionPoints + 1; // Base complexity is 1
}

/**
 * Calculate maximum nesting depth
 */
function calculateNestingDepth(code) {
  let maxDepth = 0;
  let currentDepth = 0;
  
  for (const char of code) {
    if (char === '{') {
      currentDepth++;
      maxDepth = Math.max(maxDepth, currentDepth);
    } else if (char === '}') {
      currentDepth--;
    }
  }
  
  return maxDepth;
}

/**
 * Analyze individual file
 */
async function analyzeFile(file) {
  const { name, content, language } = file;
  
  return {
    name,
    language: language || detectLanguage(name),
    analysis: await analyzeCodeStructure(content, language || detectLanguage(name)),
    summary: await generateFileSummary(content, name)
  };
}

/**
 * Detect programming language from filename
 */
function detectLanguage(filename) {
  const extensions = {
    '.js': 'javascript',
    '.ts': 'typescript',
    '.py': 'python',
    '.java': 'java',
    '.cs': 'csharp',
    '.cpp': 'cpp',
    '.c': 'c',
    '.php': 'php',
    '.rb': 'ruby',
    '.go': 'go'
  };
  
  const ext = filename.substring(filename.lastIndexOf('.'));
  return extensions[ext] || 'text';
}

/**
 * Generate file summary
 */
async function generateFileSummary(content, filename) {
  const prompt = `Summarize what this file does in 2-3 sentences:

File: ${filename}
\`\`\`
${content.substring(0, 1000)}${content.length > 1000 ? '...' : ''}
\`\`\`

Focus on the main purpose and key functionality.`;

  try {
    const command = new InvokeModelCommand({
      modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
      body: JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: 200,
        messages: [{
          role: "user",
          content: prompt
        }]
      })
    });

    const response = await bedrock.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    
    return responseBody.content[0].text;
  } catch (error) {
    return `File: ${filename} - Analysis unavailable`;
  }
}

/**
 * Generate architecture insights
 */
async function generateArchitectureInsights(files, projectType) {
  const fileList = files.map(f => `${f.name}: ${f.summary}`).join('\n');
  
  const prompt = `Analyze this ${projectType} project architecture:

Files:
${fileList}

Provide insights on:
1. Overall architecture pattern
2. Code organization
3. Dependencies and coupling
4. Strengths and potential issues

Keep it concise and actionable.`;

  try {
    const command = new InvokeModelCommand({
      modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
      body: JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: 500,
        messages: [{
          role: "user",
          content: prompt
        }]
      })
    });

    const response = await bedrock.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    
    return responseBody.content[0].text;
  } catch (error) {
    return 'Architecture analysis unavailable';
  }
}

/**
 * Generate improvement recommendations
 */
async function generateImprovementRecommendations(files) {
  const complexFiles = files.filter(f => f.analysis.complexity > 10);
  
  return {
    high_priority: [
      'Consider breaking down complex functions into smaller, focused functions',
      'Add comprehensive error handling and input validation',
      'Implement consistent code formatting and documentation'
    ],
    medium_priority: [
      'Add unit tests for critical functions',
      'Consider using design patterns for better code organization',
      'Optimize performance-critical sections'
    ],
    low_priority: [
      'Add more descriptive variable and function names',
      'Consider adding type annotations where applicable',
      'Review and update dependencies'
    ]
  };
}

/**
 * Store code analysis for learning insights
 */
async function storeCodeAnalysis(analysis) {
  try {
    const command = new PutItemCommand({
      TableName: `${process.env.DYNAMODB_TABLE}-code-analysis`,
      Item: {
        analysisId: { S: analysis.id },
        language: { S: analysis.language },
        complexityScore: { N: analysis.complexity_score.toString() },
        lineCount: { N: analysis.analysis.lineCount.toString() },
        functionCount: { N: analysis.analysis.functions.length.toString() },
        timestamp: { S: analysis.timestamp }
      }
    });
    
    await dynamodb.send(command);
  } catch (error) {
    console.error('Failed to store code analysis:', error);
  }
}