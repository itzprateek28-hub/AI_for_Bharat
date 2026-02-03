const { DynamoDBClient, PutItemCommand } = require('@aws-sdk/client-dynamodb');

const dynamodb = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });
const stage = process.env.STAGE || 'dev';
const tablePrefix = `ai-learning-platform-${stage}`;

async function createSampleData() {
    console.log('Creating sample data...');
    
    try {
        // Sample learning topics
        const sampleTopics = [
            {
                topicId: 'javascript-basics',
                title: 'JavaScript Fundamentals',
                description: 'Learn the basics of JavaScript programming',
                difficulty: 'beginner',
                estimatedHours: 8,
                category: 'programming'
            },
            {
                topicId: 'react-intro',
                title: 'Introduction to React',
                description: 'Build modern web applications with React',
                difficulty: 'intermediate',
                estimatedHours: 12,
                category: 'web-development'
            },
            {
                topicId: 'aws-basics',
                title: 'AWS Cloud Fundamentals',
                description: 'Understanding cloud computing with AWS',
                difficulty: 'beginner',
                estimatedHours: 10,
                category: 'cloud'
            },
            {
                topicId: 'python-data-science',
                title: 'Python for Data Science',
                description: 'Data analysis and visualization with Python',
                difficulty: 'intermediate',
                estimatedHours: 15,
                category: 'data-science'
            }
        ];

        // Create topics table entries
        for (const topic of sampleTopics) {
            const command = new PutItemCommand({
                TableName: `${tablePrefix}-topics`,
                Item: {
                    topicId: { S: topic.topicId },
                    title: { S: topic.title },
                    description: { S: topic.description },
                    difficulty: { S: topic.difficulty },
                    estimatedHours: { N: topic.estimatedHours.toString() },
                    category: { S: topic.category },
                    createdAt: { S: new Date().toISOString() }
                }
            });
            
            try {
                await dynamodb.send(command);
                console.log(`✅ Created topic: ${topic.title}`);
            } catch (error) {
                console.log(`⚠️  Topic table might not exist yet: ${topic.title}`);
            }
        }

        // Sample code examples
        const sampleCodeExamples = [
            {
                exampleId: 'js-function-basic',
                title: 'Basic JavaScript Function',
                code: `function greetUser(name) {
    if (!name) {
        return 'Hello, Guest!';
    }
    return \`Hello, \${name}!\`;
}

// Usage
console.log(greetUser('Alice'));
console.log(greetUser());`,
                language: 'javascript',
                difficulty: 'beginner',
                explanation: 'A simple function that demonstrates parameters, conditionals, and template literals'
            },
            {
                exampleId: 'python-list-comprehension',
                title: 'Python List Comprehension',
                code: `# Traditional approach
numbers = [1, 2, 3, 4, 5]
squares = []
for num in numbers:
    squares.append(num ** 2)

# List comprehension approach
squares = [num ** 2 for num in numbers]

# With condition
even_squares = [num ** 2 for num in numbers if num % 2 == 0]

print(squares)        # [1, 4, 9, 16, 25]
print(even_squares)   # [4, 16]`,
                language: 'python',
                difficulty: 'intermediate',
                explanation: 'Demonstrates list comprehensions as a concise way to create lists'
            }
        ];

        for (const example of sampleCodeExamples) {
            const command = new PutItemCommand({
                TableName: `${tablePrefix}-code-examples`,
                Item: {
                    exampleId: { S: example.exampleId },
                    title: { S: example.title },
                    code: { S: example.code },
                    language: { S: example.language },
                    difficulty: { S: example.difficulty },
                    explanation: { S: example.explanation },
                    createdAt: { S: new Date().toISOString() }
                }
            });
            
            try {
                await dynamodb.send(command);
                console.log(`✅ Created code example: ${example.title}`);
            } catch (error) {
                console.log(`⚠️  Code examples table might not exist yet: ${example.title}`);
            }
        }

        console.log('✅ Sample data creation completed!');
        
    } catch (error) {
        console.error('❌ Error creating sample data:', error);
        process.exit(1);
    }
}

// Run if called directly
if (require.main === module) {
    createSampleData();
}

module.exports = { createSampleData };