const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('frontend'));

// Serve the main HTML file
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// Mock user storage (in production, this would be a database)
const users = new Map();
const sessions = new Map();

// Add some demo users for easy testing
const demoUsers = [
    {
        userId: 'demo_user_1',
        username: 'demo_user',
        email: 'demo@example.com',
        password: 'demo123',
        experience: 'beginner',
        createdAt: new Date().toISOString(),
        profile: {
            skillLevel: 'beginner',
            learningStyle: 'visual',
            timeCommitment: 'moderate',
            completedTopics: 3,
            totalStudyTime: 120
        }
    },
    {
        userId: 'demo_user_2',
        username: 'advanced_dev',
        email: 'advanced@example.com',
        password: 'advanced123',
        experience: 'advanced',
        createdAt: new Date().toISOString(),
        profile: {
            skillLevel: 'advanced',
            learningStyle: 'kinesthetic',
            timeCommitment: 'intensive',
            completedTopics: 15,
            totalStudyTime: 500
        }
    }
];

// Initialize demo users
demoUsers.forEach(user => {
    users.set(user.email, user);
});

// Mock authentication endpoints
app.post('/api/auth/register', (req, res) => {
    const { username, email, password, experience = 'beginner' } = req.body;
    
    if (!username || !email || !password) {
        return res.status(400).json({
            success: false,
            error: 'Username, email, and password are required'
        });
    }
    
    if (users.has(email)) {
        return res.status(409).json({
            success: false,
            error: 'User with this email already exists'
        });
    }
    
    const userId = 'user_' + Date.now();
    const user = {
        userId,
        username,
        email,
        password, // In production, this should be hashed
        experience,
        createdAt: new Date().toISOString(),
        profile: {
            skillLevel: experience,
            learningStyle: 'mixed',
            timeCommitment: 'moderate',
            completedTopics: 0,
            totalStudyTime: 0
        }
    };
    
    users.set(email, user);
    
    const token = 'token_' + userId + '_' + Date.now();
    sessions.set(token, userId);
    
    res.json({
        success: true,
        data: {
            userId,
            email,
            username,
            token,
            profile: user.profile
        }
    });
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    
    if (!email || !password) {
        return res.status(400).json({
            success: false,
            error: 'Email and password are required'
        });
    }
    
    const user = users.get(email);
    if (!user || user.password !== password) {
        return res.status(401).json({
            success: false,
            error: 'Invalid email or password'
        });
    }
    
    const token = 'token_' + user.userId + '_' + Date.now();
    sessions.set(token, user.userId);
    
    res.json({
        success: true,
        data: {
            userId: user.userId,
            email: user.email,
            username: user.username,
            token,
            profile: user.profile,
            experience: user.experience
        }
    });
});

app.get('/api/user/profile', (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            success: false,
            error: 'Authorization token required'
        });
    }
    
    const token = authHeader.substring(7);
    const userId = sessions.get(token);
    
    if (!userId) {
        return res.status(401).json({
            success: false,
            error: 'Invalid or expired token'
        });
    }
    
    // Find user by userId
    const user = Array.from(users.values()).find(u => u.userId === userId);
    if (!user) {
        return res.status(404).json({
            success: false,
            error: 'User not found'
        });
    }
    
    res.json({
        success: true,
        data: {
            userId: user.userId,
            email: user.email,
            username: user.username,
            profile: user.profile,
            experience: user.experience,
            createdAt: user.createdAt,
            statistics: {
                completedTopics: Math.floor(Math.random() * 10),
                totalTopics: Math.floor(Math.random() * 20) + 10,
                totalStudyTime: Math.floor(Math.random() * 500) + 100,
                averageScore: Math.floor(Math.random() * 30) + 70,
                completionRate: Math.floor(Math.random() * 80) + 20,
                streak: Math.floor(Math.random() * 15) + 1,
                lastActivity: new Date().toISOString()
            }
        }
    });
});

// Mock API endpoints for local development
app.post('/api/tutor/explain', (req, res) => {
    setTimeout(() => {
        res.json({
            success: true,
            data: {
                id: 'demo-1',
                concept: req.body.concept || 'Sample Concept',
                explanation: `# ${req.body.concept || 'Sample Concept'} Explained

## What is it?
This is a comprehensive explanation of ${req.body.concept || 'the concept'} tailored for ${req.body.userLevel || 'beginner'} level learners with ${req.body.learningStyle || 'visual'} learning style.

## Key Points:
1. **Definition**: Clear and simple definition
2. **Why it matters**: Practical importance and applications
3. **How it works**: Step-by-step breakdown
4. **Common examples**: Real-world usage scenarios
5. **Best practices**: Tips for effective implementation

## Visual Example:
\`\`\`javascript
// Example code demonstrating the concept
function example() {
    console.log('This is a practical example');
    return 'Understanding achieved!';
}
\`\`\`

## Next Steps:
- Practice with hands-on exercises
- Explore related concepts
- Build a small project using this knowledge

*This explanation is optimized for your learning preferences and skill level.*`,
                userLevel: req.body.userLevel || 'beginner',
                learningStyle: req.body.learningStyle || 'visual',
                clarity_score: Math.floor(Math.random() * 20) + 80
            }
        });
    }, 1500);
});

app.post('/api/code/explain', (req, res) => {
    setTimeout(() => {
        const { code, language = 'javascript', explanationLevel = 'beginner' } = req.body;
        
        // Analyze code complexity
        const lines = code ? code.split('\n').length : 0;
        const functions = extractFunctionNames(code || '');
        const complexity = calculateCodeComplexity(code || '');
        
        res.json({
            success: true,
            data: {
                id: 'demo-2',
                language: language,
                explanation: generateCodeExplanation(code, language, explanationLevel),
                analysis: {
                    lineCount: lines,
                    functions: functions,
                    complexity: complexity,
                    variables: extractVariables(code || ''),
                    imports: extractImports(code || '')
                },
                complexity_score: Math.min(complexity * 5, 100)
            }
        });
    }, 2000);
});

function generateCodeExplanation(code, language, level) {
    if (!code) return 'No code provided for analysis.';
    
    const explanations = {
        beginner: `# 🔍 Code Analysis for Beginners

## 📋 What This Code Does
This ${language} code demonstrates fundamental programming concepts. Let me break it down in simple terms:

## 📝 Line-by-Line Explanation
${code.split('\n').map((line, index) => {
    if (line.trim()) {
        return `**Line ${index + 1}**: \`${line.trim()}\`
- ${getSimpleLineExplanation(line.trim(), language)}`;
    }
    return '';
}).filter(Boolean).join('\n\n')}

## 🎯 Key Programming Concepts
- **Variables**: Store and manage data
- **Functions**: Reusable blocks of code
- **Logic**: Decision-making with conditions
- **Data Flow**: How information moves through the program

## 💡 What You're Learning
This code teaches you:
1. How to structure ${language} programs
2. Basic syntax and conventions
3. Problem-solving approaches
4. Code organization principles

## 🚀 Next Steps
- Try modifying the code to see what happens
- Experiment with different values
- Look up any unfamiliar terms
- Practice writing similar code yourself`,

        intermediate: `# 🔧 Detailed Code Analysis

## 🎯 Code Overview
This ${language} implementation showcases intermediate programming patterns and best practices.

## 🔍 Technical Breakdown
${code.split('\n').map((line, index) => {
    if (line.trim()) {
        return `**Line ${index + 1}**: \`${line.trim()}\`
- ${getTechnicalLineExplanation(line.trim(), language)}`;
    }
    return '';
}).filter(Boolean).join('\n\n')}

## 🏗️ Architecture & Design
- **Code Structure**: Well-organized and modular approach
- **Design Patterns**: Identifies common programming patterns used
- **Performance**: Analyzes efficiency and optimization opportunities
- **Maintainability**: Evaluates code readability and extensibility

## ⚡ Performance Considerations
- Time complexity analysis
- Memory usage optimization
- Best practices implementation
- Potential bottlenecks identification

## 🛠️ Improvement Suggestions
1. Add comprehensive error handling
2. Implement input validation
3. Consider edge cases
4. Add documentation and comments`,

        advanced: `# 🚀 Expert-Level Code Analysis

## 🎯 Advanced Technical Review
Comprehensive analysis of this ${language} implementation with focus on architecture, performance, and maintainability.

## 🔬 Deep Code Analysis
${code.split('\n').map((line, index) => {
    if (line.trim()) {
        return `**Line ${index + 1}**: \`${line.trim()}\`
- ${getAdvancedLineExplanation(line.trim(), language)}`;
    }
    return '';
}).filter(Boolean).join('\n\n')}

## 🏛️ Architectural Assessment
- **Design Patterns**: Analysis of implemented patterns and their effectiveness
- **SOLID Principles**: Evaluation of adherence to software engineering principles
- **Code Coupling**: Assessment of dependencies and modularity
- **Scalability**: Potential for growth and modification

## ⚡ Performance & Optimization
- **Algorithmic Complexity**: Big O analysis where applicable
- **Memory Management**: Efficient resource utilization
- **Concurrency**: Thread safety and parallel processing considerations
- **Caching Strategies**: Optimization opportunities

## 🔒 Security & Reliability
- **Input Validation**: Security vulnerability assessment
- **Error Handling**: Robustness and fault tolerance
- **Edge Cases**: Comprehensive scenario coverage
- **Testing Strategy**: Recommended testing approaches

## 🎯 Production Readiness
- Code review checklist compliance
- Documentation completeness
- Monitoring and logging considerations
- Deployment and maintenance guidelines`
    };
    
    return explanations[level] || explanations.beginner;
}

function getSimpleLineExplanation(line, language) {
    if (line.includes('function') || line.includes('def ')) return 'Creates a reusable piece of code that can be called later';
    if (line.includes('const') || line.includes('let') || line.includes('var')) return 'Creates a variable to store information';
    if (line.includes('return')) return 'Sends a result back from the function';
    if (line.includes('if')) return 'Makes a decision based on a condition';
    if (line.includes('for') || line.includes('while')) return 'Repeats code multiple times (loop)';
    if (line.includes('console.log') || line.includes('print')) return 'Displays information on the screen';
    if (line.includes('//') || line.includes('#')) return 'A comment that explains what the code does';
    return 'Executes a specific operation in the program';
}

function getTechnicalLineExplanation(line, language) {
    if (line.includes('function') || line.includes('def ')) return 'Function declaration with proper scope and parameter handling';
    if (line.includes('const')) return 'Immutable variable declaration following modern best practices';
    if (line.includes('let')) return 'Block-scoped variable declaration with reassignment capability';
    if (line.includes('return')) return 'Function return statement with value propagation';
    if (line.includes('if')) return 'Conditional logic implementation with boolean evaluation';
    if (line.includes('for')) return 'Iteration control structure with defined bounds';
    if (line.includes('=>')) return 'Arrow function syntax providing lexical this binding';
    return 'Statement execution within the current execution context';
}

function getAdvancedLineExplanation(line, language) {
    if (line.includes('function') || line.includes('def ')) return 'Function declaration with closure scope, hoisting implications, and execution context creation';
    if (line.includes('const')) return 'Immutable binding with temporal dead zone and block scoping semantics';
    if (line.includes('async') || line.includes('await')) return 'Asynchronous operation with Promise-based control flow and event loop integration';
    if (line.includes('class')) return 'ES6 class declaration with prototype chain inheritance and constructor patterns';
    if (line.includes('import') || line.includes('require')) return 'Module dependency resolution with static/dynamic loading implications';
    return 'Statement with specific runtime behavior, memory allocation, and performance characteristics';
}

function calculateCodeComplexity(code) {
    let complexity = 1; // Base complexity
    
    // Count decision points
    const decisionPoints = (code.match(/if|else|switch|case|while|for|catch|\?|&&|\|\|/g) || []).length;
    complexity += decisionPoints;
    
    // Count function definitions
    const functions = (code.match(/function|def |=>/g) || []).length;
    complexity += functions;
    
    // Count nested structures
    const nesting = calculateNestingDepth(code);
    complexity += nesting;
    
    return Math.min(complexity, 20); // Cap at 20 for display
}

function calculateNestingDepth(code) {
    let maxDepth = 0;
    let currentDepth = 0;
    
    for (const char of code) {
        if (char === '{' || char === '(') {
            currentDepth++;
            maxDepth = Math.max(maxDepth, currentDepth);
        } else if (char === '}' || char === ')') {
            currentDepth = Math.max(0, currentDepth - 1);
        }
    }
    
    return maxDepth;
}

function extractVariables(code) {
    const patterns = {
        javascript: /(const|let|var)\s+(\w+)/g,
        python: /(\w+)\s*=/g,
        java: /(int|String|boolean|double|float)\s+(\w+)/g
    };
    
    const pattern = patterns.javascript; // Default to JavaScript
    const variables = [];
    let match;
    
    while ((match = pattern.exec(code)) !== null && variables.length < 10) {
        variables.push({
            name: match[2] || match[1],
            type: match[1] || 'inferred',
            line: code.substring(0, match.index).split('\n').length
        });
    }
    
    return variables;
}

function extractImports(code) {
    const patterns = {
        javascript: /import\s+.*?from\s+['"]([^'"]+)['"]/g,
        python: /import\s+(\w+)|from\s+(\w+)\s+import/g,
        java: /import\s+([\w.]+);/g
    };
    
    const pattern = patterns.javascript; // Default to JavaScript
    const imports = [];
    let match;
    
    while ((match = pattern.exec(code)) !== null && imports.length < 10) {
        imports.push(match[1] || match[2]);
    }
    
    return imports;
}

app.post('/api/dev/review-code', (req, res) => {
    setTimeout(() => {
        const { code, language = 'javascript', reviewType = 'comprehensive', focusAreas = ['quality'] } = req.body;
        
        const issues = generateCodeIssues(code, focusAreas);
        const positives = generatePositiveAspects(code, language);
        const recommendations = generateRecommendations(code, reviewType);
        const score = calculateQualityScore(issues, positives);
        
        res.json({
            success: true,
            data: {
                id: 'demo-3',
                language: language,
                reviewType: reviewType,
                focusAreas: focusAreas,
                review: {
                    issues: issues,
                    positives: positives,
                    recommendations: recommendations,
                    assessment: {
                        summary: `Code quality is ${score >= 80 ? 'excellent' : score >= 60 ? 'good' : 'needs improvement'} with ${issues.length} issues identified and ${positives.length} strengths noted.`
                    }
                },
                overallScore: score
            }
        });
    }, 1800);
});

function generateCodeIssues(code, focusAreas) {
    const issues = [];
    
    if (!code) return ['No code provided for review'];
    
    // Quality issues
    if (focusAreas.includes('quality') || focusAreas.includes('comprehensive')) {
        if (code.includes('var ')) issues.push('Consider using "const" or "let" instead of "var" for better scoping');
        if (!code.includes('//') && !code.includes('/*')) issues.push('Add comments to explain complex logic');
        if (code.split('\n').some(line => line.length > 100)) issues.push('Some lines are too long - consider breaking them up for readability');
        if (code.includes('console.log')) issues.push('Remove console.log statements before production deployment');
    }
    
    // Security issues
    if (focusAreas.includes('security') || focusAreas.includes('comprehensive')) {
        if (code.includes('eval(')) issues.push('SECURITY: Avoid using eval() as it can execute malicious code');
        if (code.includes('innerHTML')) issues.push('SECURITY: Be cautious with innerHTML - consider using textContent or sanitization');
        if (code.includes('document.write')) issues.push('SECURITY: Avoid document.write() as it can be exploited');
    }
    
    // Performance issues
    if (focusAreas.includes('performance') || focusAreas.includes('comprehensive')) {
        if (code.includes('for (') && code.includes('.length')) issues.push('PERFORMANCE: Cache array length in loops for better performance');
        if (code.match(/querySelector.*for|for.*querySelector/)) issues.push('PERFORMANCE: Avoid DOM queries inside loops');
        if (code.includes('setTimeout(') && code.includes('0')) issues.push('PERFORMANCE: Consider using requestAnimationFrame instead of setTimeout(0)');
    }
    
    // Maintainability issues
    if (focusAreas.includes('maintainability') || focusAreas.includes('comprehensive')) {
        if (code.includes('function') && code.split('function').length > 5) issues.push('Consider breaking large functions into smaller, focused functions');
        if (code.match(/\w{20,}/)) issues.push('Some variable/function names are very long - consider shorter, clearer names');
        if (!code.includes('try') && code.includes('JSON.parse')) issues.push('Add error handling for JSON parsing operations');
    }
    
    return issues.slice(0, 6); // Limit to 6 issues for readability
}

function generatePositiveAspects(code, language) {
    const positives = [];
    
    if (!code) return [];
    
    if (code.includes('const ')) positives.push('Good use of const for immutable variables');
    if (code.includes('=>')) positives.push('Modern arrow function syntax used appropriately');
    if (code.includes('//') || code.includes('/*')) positives.push('Code includes helpful comments');
    if (code.includes('try') && code.includes('catch')) positives.push('Proper error handling implemented');
    if (code.match(/function\s+\w+/)) positives.push('Clear function naming convention');
    if (code.includes('return')) positives.push('Functions properly return values');
    if (code.split('\n').every(line => line.length <= 80)) positives.push('Good line length discipline maintained');
    if (code.includes('async') && code.includes('await')) positives.push('Modern asynchronous programming patterns used');
    
    return positives.slice(0, 5); // Limit to 5 positives
}

function generateRecommendations(code, reviewType) {
    const recommendations = [];
    
    const baseRecommendations = [
        'Add comprehensive JSDoc comments for better documentation',
        'Consider implementing unit tests for critical functions',
        'Use TypeScript for better type safety and developer experience',
        'Implement consistent code formatting with Prettier',
        'Add ESLint configuration for automated code quality checks'
    ];
    
    const securityRecommendations = [
        'Implement input validation and sanitization',
        'Use Content Security Policy (CSP) headers',
        'Avoid storing sensitive data in client-side code',
        'Implement proper authentication and authorization'
    ];
    
    const performanceRecommendations = [
        'Implement code splitting for better load times',
        'Use lazy loading for non-critical resources',
        'Optimize images and assets for web delivery',
        'Consider implementing service workers for caching'
    ];
    
    switch (reviewType) {
        case 'security':
            return securityRecommendations.slice(0, 4);
        case 'performance':
            return performanceRecommendations.slice(0, 4);
        default:
            return baseRecommendations.slice(0, 4);
    }
}

function calculateQualityScore(issues, positives) {
    let score = 100;
    
    // Deduct points for issues
    score -= issues.length * 8;
    
    // Add points for positives
    score += positives.length * 3;
    
    // Ensure score is between 0 and 100
    return Math.max(0, Math.min(100, score));
}

app.post('/api/dev/generate-docs', (req, res) => {
    setTimeout(() => {
        const { code, language = 'javascript', docType = 'function', includeExamples = true } = req.body;
        
        const documentation = generateDocumentation(code, language, docType, includeExamples);
        
        res.json({
            success: true,
            data: {
                id: 'demo-4',
                language: language,
                docType: docType,
                includeExamples: includeExamples,
                documentation: documentation
            }
        });
    }, 1200);
});

function generateDocumentation(code, language, docType, includeExamples) {
    if (!code) return '// No code provided for documentation generation';
    
    const functionName = extractMainFunctionName(code) || 'yourFunction';
    const className = extractClassName(code) || 'YourClass';
    
    const docs = {
        function: `/**
 * ${functionName} - Automated Documentation
 * 
 * @description This function performs the main operation defined in the provided code.
 * Generated documentation based on code analysis and best practices.
 * 
 * @param {*} param1 - First parameter (inferred from code analysis)
 * @param {*} param2 - Second parameter (optional, inferred from code analysis)
 * @returns {*} The result of the operation
 * 
 * @throws {Error} When invalid input is provided
 * @throws {TypeError} When parameter types are incorrect
 * 
 * @example
 * // Basic usage
 * const result = ${functionName}(inputData);
 * console.log(result);
 * 
 * @example
 * // Advanced usage with options
 * const advancedResult = ${functionName}({
 *   data: inputData,
 *   options: {
 *     validate: true,
 *     format: 'json'
 *   }
 * });
 * 
 * @example
 * // Error handling
 * try {
 *   const result = ${functionName}(riskyInput);
 *   // Handle success
 * } catch (error) {
 *   console.error('Operation failed:', error.message);
 * }
 * 
 * @since 1.0.0
 * @version 1.0.0
 * @author AI Documentation Generator
 * @see {@link https://developer.mozilla.org/} For more information
 */`,

        class: `/**
 * ${className} - Class Documentation
 * 
 * @class ${className}
 * @description Represents a ${className.toLowerCase()} with comprehensive functionality.
 * This class provides methods for managing and manipulating data.
 * 
 * @example
 * // Create a new instance
 * const instance = new ${className}(initialData);
 * 
 * @example
 * // Use with configuration
 * const configuredInstance = new ${className}({
 *   data: initialData,
 *   options: { strict: true }
 * });
 */
class ${className} {
  /**
   * Creates an instance of ${className}
   * @param {Object} config - Configuration object
   * @param {*} config.data - Initial data
   * @param {Object} config.options - Additional options
   * @memberof ${className}
   */
  constructor(config) {
    // Implementation details
  }

  /**
   * Main processing method
   * @param {*} input - Input data to process
   * @returns {Promise<*>} Processed result
   * @memberof ${className}
   * 
   * @example
   * const result = await instance.process(inputData);
   */
  async process(input) {
    // Implementation details
  }
}`,

        api: `# API Documentation

## Overview
This API provides functionality for data processing and management.

## Base URL
\`\`\`
https://api.example.com/v1
\`\`\`

## Authentication
All API requests require authentication via API key:
\`\`\`
Authorization: Bearer YOUR_API_KEY
\`\`\`

## Endpoints

### POST /process
Processes the provided data according to specified parameters.

**Request Body:**
\`\`\`json
{
  "data": "Input data to process",
  "options": {
    "format": "json",
    "validate": true
  }
}
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "result": "Processed data",
  "metadata": {
    "processedAt": "2024-01-01T00:00:00Z",
    "version": "1.0.0"
  }
}
\`\`\`

**Error Response:**
\`\`\`json
{
  "success": false,
  "error": {
    "code": "INVALID_INPUT",
    "message": "The provided input is invalid"
  }
}
\`\`\`

## Rate Limiting
- 1000 requests per hour per API key
- Rate limit headers included in all responses

## Error Codes
- \`400\` - Bad Request
- \`401\` - Unauthorized
- \`429\` - Rate Limited
- \`500\` - Internal Server Error`,

        module: `# Module Documentation

## ${extractModuleName(code) || 'YourModule'}

### Description
This module provides comprehensive functionality for data processing and management.
It exports several utility functions and classes for common operations.

### Installation
\`\`\`bash
npm install your-module
\`\`\`

### Usage
\`\`\`javascript
// ES6 Import
import { ${functionName}, ${className} } from 'your-module';

// CommonJS
const { ${functionName}, ${className} } = require('your-module');
\`\`\`

### Exports

#### Functions
- \`${functionName}(data, options)\` - Main processing function
- \`validate(input)\` - Input validation utility
- \`format(data, type)\` - Data formatting utility

#### Classes
- \`${className}\` - Main class for data management

### Examples
\`\`\`javascript
// Basic usage
const result = ${functionName}(inputData);

// Advanced usage
const processor = new ${className}(config);
const result = await processor.process(data);
\`\`\`

### Configuration
The module accepts various configuration options:
- \`strict\`: Enable strict mode validation
- \`format\`: Output format (json, xml, csv)
- \`timeout\`: Operation timeout in milliseconds

### License
MIT License - see LICENSE file for details`
    };
    
    return docs[docType] || docs.function;
}

function extractMainFunctionName(code) {
    const match = code.match(/function\s+(\w+)|const\s+(\w+)\s*=|(\w+)\s*:/);
    return match ? (match[1] || match[2] || match[3]) : null;
}

function extractClassName(code) {
    const match = code.match(/class\s+(\w+)/);
    return match ? match[1] : null;
}

function extractModuleName(code) {
    const match = code.match(/module\.exports\s*=\s*(\w+)|export\s+.*?(\w+)/);
    return match ? (match[1] || match[2]) : null;
}

app.post('/api/dev/debug-assist', (req, res) => {
    setTimeout(() => {
        res.json({
            success: true,
            data: {
                id: 'demo-5',
                language: req.body.language || 'javascript',
                analysis: {
                    rootCause: `The error "${req.body.error || 'Unknown error'}" typically occurs when there's an issue with variable access or function execution. Based on the code provided, this might be related to undefined variables or incorrect function calls.`,
                    solution: `To fix this issue:
1. Check that all variables are properly declared before use
2. Verify function parameters are correctly passed
3. Add null/undefined checks where appropriate
4. Use try-catch blocks for error handling

Here's a corrected version:
\`\`\`javascript
try {
    // Your corrected code here
    if (variable !== undefined) {
        // Safe to use variable
        return processVariable(variable);
    }
} catch (error) {
    console.error('Error occurred:', error);
    return defaultValue;
}
\`\`\``,
                    prevention: `To prevent similar issues in the future:
- Always initialize variables before use
- Use strict mode ('use strict') to catch common errors
- Implement proper error handling throughout your code
- Use linting tools like ESLint to catch potential issues
- Write unit tests to verify function behavior`,
                    alternatives: `Alternative approaches you could consider:
1. Use optional chaining (?.) for safer property access
2. Implement default parameters in functions
3. Use TypeScript for better type checking
4. Consider using a functional programming approach with proper error handling`
                }
            }
        });
    }, 2200);
});

// Helper functions
function getLineExplanation(line, index) {
    if (line.trim().startsWith('function')) return 'Function declaration - defines a reusable block of code';
    if (line.trim().startsWith('const') || line.trim().startsWith('let') || line.trim().startsWith('var')) return 'Variable declaration - creates a new variable';
    if (line.trim().startsWith('return')) return 'Return statement - exits function and returns a value';
    if (line.trim().startsWith('if')) return 'Conditional statement - executes code based on a condition';
    if (line.trim().startsWith('//')) return 'Comment - provides explanation for the code';
    if (line.trim().includes('console.log')) return 'Console output - displays information for debugging';
    return 'Code execution - performs the specified operation';
}

function extractFunctionNames(code) {
    const functionRegex = /function\s+(\w+)/g;
    const functions = [];
    let match;
    while ((match = functionRegex.exec(code)) !== null) {
        functions.push({ name: match[1], parameters: '', line: 1 });
    }
    return functions;
}

const PORT = process.env.PORT || 3002;

// Helper function to find available port
async function findAvailablePort(startPort) {
    const net = require('net');
    
    return new Promise((resolve) => {
        const server = net.createServer();
        server.listen(startPort, () => {
            const port = server.address().port;
            server.close(() => resolve(port));
        });
        server.on('error', () => {
            resolve(findAvailablePort(startPort + 1));
        });
    });
}

// Start server with available port
async function startServer() {
    try {
        const availablePort = await findAvailablePort(PORT);
        
        app.listen(availablePort, () => {
            console.log('📝 Demo accounts available:');
            console.log('   Email: demo@example.com, Password: demo123 (Beginner)');
            console.log('   Email: advanced@example.com, Password: advanced123 (Advanced)');
            console.log('   Or register a new account!');
            console.log(`🚀 AI Learning Platform running at http://localhost:${availablePort}`);
            console.log(`📚 Open your browser and navigate to the URL above`);
            console.log(`🤖 All AI features are working with mock responses for demo`);
            console.log(`⚡ Ready to test the platform!`);
            
            if (availablePort !== PORT) {
                console.log(`⚠️  Note: Port ${PORT} was busy, using port ${availablePort} instead`);
            }
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error.message);
        process.exit(1);
    }
}

startServer();