# API Documentation

## Base URL
```
https://your-api-gateway-url.amazonaws.com/dev
```

## Authentication
Most endpoints require authentication via JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

## Response Format
All responses follow this format:
```json
{
  "success": true|false,
  "data": {...},
  "error": "error message if applicable"
}
```

## Endpoints

### Authentication

#### Register User
```http
POST /api/auth/register
```

**Request Body:**
```json
{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "securepassword123",
  "experience": "beginner|intermediate|advanced",
  "learningGoals": ["programming", "web-development"],
  "interests": ["javascript", "python"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "userId": "uuid",
    "email": "john@example.com",
    "username": "johndoe",
    "token": "jwt-token",
    "profile": {
      "skillLevel": "beginner",
      "learningStyle": "mixed",
      "timeCommitment": "moderate"
    }
  }
}
```

#### Login User
```http
POST /api/auth/login
```

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "securepassword123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "userId": "uuid",
    "email": "john@example.com",
    "username": "johndoe",
    "token": "jwt-token",
    "profile": {...},
    "learningGoals": [...],
    "experience": "beginner",
    "interests": [...]
  }
}
```

#### Get User Profile
```http
GET /api/user/profile
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "userId": "uuid",
    "email": "john@example.com",
    "username": "johndoe",
    "profile": {...},
    "statistics": {
      "completedTopics": 5,
      "totalTopics": 10,
      "totalStudyTime": 120,
      "averageScore": 85,
      "completionRate": 50,
      "streak": 7,
      "lastActivity": "2024-01-15T10:30:00Z"
    }
  }
}
```

### AI Tutor

#### Explain Concept
```http
POST /api/tutor/explain
```

**Request Body:**
```json
{
  "concept": "JavaScript closures",
  "userLevel": "beginner|intermediate|advanced",
  "learningStyle": "visual|auditory|kinesthetic|reading",
  "context": "additional context (optional)"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "concept": "JavaScript closures",
    "explanation": "Detailed explanation text...",
    "userLevel": "beginner",
    "learningStyle": "visual",
    "timestamp": "2024-01-15T10:30:00Z",
    "clarity_score": 85
  }
}
```

#### Generate Examples
```http
POST /api/tutor/generate-examples
```

**Request Body:**
```json
{
  "concept": "Array methods",
  "exampleType": "code|visual|practical",
  "difficulty": "beginner|intermediate|advanced"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "concept": "Array methods",
    "exampleType": "code",
    "difficulty": "beginner",
    "examples": [
      {
        "title": "Basic Array Map",
        "code": "const numbers = [1, 2, 3];\nconst doubled = numbers.map(n => n * 2);",
        "explanation": "Map creates a new array by transforming each element",
        "useCase": "Data transformation"
      }
    ],
    "timestamp": "2024-01-15T10:30:00Z"
  }
}
```

### Code Explainer

#### Explain Code
```http
POST /api/code/explain
```

**Request Body:**
```json
{
  "code": "function example() { return 'hello'; }",
  "language": "javascript|python|java|csharp|cpp",
  "explanationLevel": "beginner|intermediate|advanced",
  "includePatterns": true,
  "includeOptimizations": false
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "code": "function example() { return 'hello'; }",
    "language": "javascript",
    "explanation": "Detailed code explanation...",
    "analysis": {
      "lineCount": 1,
      "functions": [
        {
          "name": "example",
          "parameters": "",
          "line": 1
        }
      ],
      "variables": [],
      "imports": [],
      "complexity": 1
    },
    "complexity_score": 5,
    "timestamp": "2024-01-15T10:30:00Z"
  }
}
```

#### Analyze Codebase
```http
POST /api/code/analyze
```

**Request Body:**
```json
{
  "files": [
    {
      "name": "app.js",
      "content": "file content...",
      "language": "javascript"
    }
  ],
  "projectType": "web|mobile|backend|data",
  "analysisDepth": "shallow|medium|deep"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "projectType": "web",
    "analysisDepth": "medium",
    "files": [
      {
        "name": "app.js",
        "language": "javascript",
        "analysis": {...},
        "summary": "Main application entry point..."
      }
    ],
    "architecture": "Overall architecture analysis...",
    "recommendations": {
      "high_priority": ["Add error handling..."],
      "medium_priority": ["Consider using..."],
      "low_priority": ["Improve naming..."]
    },
    "timestamp": "2024-01-15T10:30:00Z"
  }
}
```

### Developer Tools

#### Review Code
```http
POST /api/dev/review-code
```

**Request Body:**
```json
{
  "code": "function example() { ... }",
  "language": "javascript|python|java|csharp|cpp",
  "reviewType": "quick|comprehensive|security",
  "focusAreas": ["quality", "security", "performance", "testing"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "code": "function example() { ... }",
    "language": "javascript",
    "reviewType": "comprehensive",
    "focusAreas": ["quality", "security", "performance"],
    "review": {
      "issues": [
        "Line 5: Variable 'x' is never used",
        "Line 10: Missing error handling"
      ],
      "positives": [
        "Good function naming convention",
        "Proper code structure"
      ],
      "recommendations": [
        "Add input validation",
        "Consider using const instead of let"
      ],
      "assessment": {
        "summary": "Code quality is good with minor improvements needed"
      }
    },
    "overallScore": 78,
    "timestamp": "2024-01-15T10:30:00Z"
  }
}
```

#### Generate Documentation
```http
POST /api/dev/generate-docs
```

**Request Body:**
```json
{
  "code": "function calculateTotal(items) { ... }",
  "language": "javascript",
  "docType": "api|function|class|module",
  "includeExamples": true
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "code": "function calculateTotal(items) { ... }",
    "language": "javascript",
    "docType": "function",
    "documentation": "/**\n * Calculates the total...\n * @param {Array} items - Array of items\n * @returns {number} Total amount\n */",
    "includeExamples": true,
    "timestamp": "2024-01-15T10:30:00Z"
  }
}
```

#### Debug Assist
```http
POST /api/dev/debug-assist
```

**Request Body:**
```json
{
  "code": "function buggyFunction() { ... }",
  "error": "TypeError: Cannot read property 'length' of undefined",
  "language": "javascript",
  "context": "React component",
  "expectedBehavior": "Should display list of items"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "code": "function buggyFunction() { ... }",
    "error": "TypeError: Cannot read property 'length' of undefined",
    "language": "javascript",
    "context": "React component",
    "analysis": {
      "rootCause": "The variable is undefined when accessed...",
      "solution": "Add null check before accessing property...",
      "prevention": "Always validate data before use...",
      "alternatives": "Consider using optional chaining...",
      "fullAnalysis": "Complete analysis text..."
    },
    "timestamp": "2024-01-15T10:30:00Z"
  }
}
```

### Learning Paths

#### Get Learning Path
```http
GET /api/learning/path?userId=<userId>&pathId=<pathId>
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "pathId": "uuid",
    "userId": "uuid",
    "goals": ["web-development", "javascript"],
    "currentSkills": ["html", "css"],
    "timeCommitment": "moderate",
    "learningStyle": "visual",
    "experience": "beginner",
    "path": {
      "phases": [
        {
          "name": "Foundation",
          "topics": [
            {
              "id": "topic-1",
              "title": "JavaScript Basics",
              "description": "Learn fundamental concepts",
              "estimatedHours": 4,
              "prerequisites": [],
              "resources": [...],
              "successCriteria": [...],
              "practicalExercise": "Build a calculator"
            }
          ]
        }
      ],
      "totalEstimatedHours": 40,
      "milestones": ["Complete Foundation", "Build First Project"]
    },
    "progress": 25,
    "currentProgress": [
      {
        "topicId": "topic-1",
        "completed": true,
        "timeSpent": 240,
        "score": 85,
        "updatedAt": "2024-01-15T10:30:00Z"
      }
    ]
  }
}
```

#### Create Learning Path
```http
POST /api/learning/path
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "userId": "uuid",
  "goals": ["web-development", "react"],
  "currentSkills": ["javascript", "html", "css"],
  "timeCommitment": "moderate|light|intensive",
  "learningStyle": "visual|auditory|kinesthetic|mixed",
  "experience": "beginner|intermediate|advanced"
}
```

#### Update Progress
```http
POST /api/learning/progress
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "userId": "uuid",
  "pathId": "uuid",
  "topicId": "topic-1",
  "completed": true,
  "timeSpent": 240,
  "score": 85
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "progress": {
      "userId": "uuid",
      "pathId": "uuid",
      "topicId": "topic-1",
      "completed": true,
      "timeSpent": 240,
      "score": 85,
      "updatedAt": "2024-01-15T10:30:00Z"
    },
    "overallProgress": 30,
    "nextRecommendations": [
      {
        "type": "next_topic",
        "title": "Continue with the next topic in your learning path",
        "priority": "high"
      }
    ]
  }
}
```

## Error Codes

| Status Code | Description |
|-------------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Invalid or missing token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource doesn't exist |
| 409 | Conflict - Resource already exists |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error |

## Rate Limits

- **Default**: 100 requests per minute per IP
- **Authenticated**: 200 requests per minute per user
- **AI Endpoints**: 20 requests per minute per user (due to processing time)

## CORS

All endpoints support CORS with the following configuration:
- **Origins**: `*` (configurable)
- **Methods**: `GET, POST, PUT, DELETE, OPTIONS`
- **Headers**: `Content-Type, Authorization`