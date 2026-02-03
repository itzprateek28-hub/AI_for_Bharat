// Configuration - automatically detect the current port
const API_BASE_URL = window.location.origin; // Uses the same origin as the current page

// Global state
let currentUser = null;
let authToken = null;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    createParticleBackground();
});

function initializeApp() {
    // Check for stored auth token
    const storedToken = localStorage.getItem('authToken');
    const storedUser = localStorage.getItem('currentUser');
    
    if (storedToken && storedUser) {
        authToken = storedToken;
        currentUser = JSON.parse(storedUser);
        updateUIForLoggedInUser();
    }
}

function setupEventListeners() {
    // Auth buttons
    document.getElementById('loginBtn').addEventListener('click', () => showModal('loginModal'));
    document.getElementById('registerBtn').addEventListener('click', () => showModal('registerModal'));
    document.getElementById('logoutBtn').addEventListener('click', logout);
    
    // Forms
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('registerForm').addEventListener('submit', handleRegister);
}

// Create animated particle background
function createParticleBackground() {
    const particleContainer = document.getElementById('particlesBg');
    const particleCount = 50;
    
    for (let i = 0; i < particleCount; i++) {
        createParticle(particleContainer);
    }
    
    // Create new particles periodically
    setInterval(() => {
        if (document.querySelectorAll('.particle').length < particleCount) {
            createParticle(particleContainer);
        }
    }, 2000);
}

function createParticle(container) {
    const particle = document.createElement('div');
    particle.className = 'particle';
    particle.style.left = Math.random() * 100 + '%';
    particle.style.animationDuration = (Math.random() * 10 + 8) + 's';
    particle.style.animationDelay = Math.random() * 2 + 's';
    
    container.appendChild(particle);
    
    // Remove particle after animation
    setTimeout(() => {
        if (particle.parentNode) {
            particle.parentNode.removeChild(particle);
        }
    }, 12000);
}

// Modal functions with enhanced animations
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.remove('hidden');
    
    // Add entrance animation
    const modalContent = modal.querySelector('.modal-enter');
    modalContent.style.animation = 'modalEnter 0.3s ease-out';
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    const modalContent = modal.querySelector('.modal-enter');
    
    // Add exit animation
    modalContent.style.animation = 'modalEnter 0.2s ease-in reverse';
    
    setTimeout(() => {
        modal.classList.add('hidden');
    }, 200);
}

// Authentication functions
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            authToken = data.data.token;
            currentUser = data.data;
            
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            updateUIForLoggedInUser();
            closeModal('loginModal');
            showNotification('Login successful!', 'success');
        } else {
            showNotification(data.error || 'Login failed', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showNotification('Login failed. Please try again.', 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    
    const username = document.getElementById('registerUsername').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const experience = document.getElementById('registerExperience').value;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                username, 
                email, 
                password, 
                experience,
                learningGoals: ['programming'],
                interests: ['web-development']
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            authToken = data.data.token;
            currentUser = data.data;
            
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            updateUIForLoggedInUser();
            closeModal('registerModal');
            showNotification('Registration successful!', 'success');
        } else {
            showNotification(data.error || 'Registration failed', 'error');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showNotification('Registration failed. Please try again.', 'error');
    }
}

function logout() {
    authToken = null;
    currentUser = null;
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    
    updateUIForLoggedOutUser();
    hideAllInterfaces();
    showNotification('Logged out successfully', 'success');
}

function updateUIForLoggedInUser() {
    document.getElementById('authButtons').classList.add('hidden');
    document.getElementById('userInfo').classList.remove('hidden');
    document.getElementById('username').textContent = currentUser.username;
}

function updateUIForLoggedOutUser() {
    document.getElementById('authButtons').classList.remove('hidden');
    document.getElementById('userInfo').classList.add('hidden');
}

// Interface functions
function showAITutor() {
    hideAllInterfaces();
    document.getElementById('mainInterface').classList.remove('hidden');
    document.getElementById('aiTutorInterface').classList.remove('hidden');
}

function showCodeExplainer() {
    hideAllInterfaces();
    document.getElementById('mainInterface').classList.remove('hidden');
    document.getElementById('codeExplainerInterface').classList.remove('hidden');
}

function showDevTools() {
    hideAllInterfaces();
    document.getElementById('mainInterface').classList.remove('hidden');
    document.getElementById('devToolsInterface').classList.remove('hidden');
}

function hideAllInterfaces() {
    document.getElementById('aiTutorInterface').classList.add('hidden');
    document.getElementById('codeExplainerInterface').classList.add('hidden');
    document.getElementById('devToolsInterface').classList.add('hidden');
}

function showDevTab(tabName) {
    // Hide all tab contents
    document.getElementById('reviewTabContent').classList.add('hidden');
    document.getElementById('docsTabContent').classList.add('hidden');
    document.getElementById('debugTabContent').classList.add('hidden');
    
    // Reset all tab styles
    const tabs = ['reviewTab', 'docsTab', 'debugTab'];
    tabs.forEach(tab => {
        const tabElement = document.getElementById(tab);
        tabElement.className = 'flex-1 px-6 py-3 font-semibold text-gray-500 hover:text-purple-600 transition-all duration-300';
    });
    
    // Show selected tab content and update style
    if (tabName === 'review') {
        document.getElementById('reviewTabContent').classList.remove('hidden');
        document.getElementById('reviewTab').className = 'flex-1 px-6 py-3 font-semibold text-purple-600 bg-white rounded-lg shadow-sm transition-all duration-300';
    } else if (tabName === 'docs') {
        document.getElementById('docsTabContent').classList.remove('hidden');
        document.getElementById('docsTab').className = 'flex-1 px-6 py-3 font-semibold text-purple-600 bg-white rounded-lg shadow-sm transition-all duration-300';
    } else if (tabName === 'debug') {
        document.getElementById('debugTabContent').classList.remove('hidden');
        document.getElementById('debugTab').className = 'flex-1 px-6 py-3 font-semibold text-purple-600 bg-white rounded-lg shadow-sm transition-all duration-300';
    }
}

async function generateDocs() {
    const code = document.getElementById('docsCodeInput').value.trim();
    const docType = document.getElementById('docType').value;
    const includeExamples = document.getElementById('includeExamples').value === 'true';
    
    if (!code) {
        showNotification('Please enter code to document', 'error');
        return;
    }
    
    const button = document.getElementById('generateDocsBtn');
    const originalText = button.innerHTML;
    button.innerHTML = '<div class="loading"></div> Generating Documentation...';
    button.disabled = true;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/dev/generate-docs`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': authToken ? `Bearer ${authToken}` : ''
            },
            body: JSON.stringify({
                code,
                language: 'javascript',
                docType,
                includeExamples
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayDocsResult(data.data);
            showNotification('Documentation generated successfully!', 'success');
        } else {
            showNotification(data.error || 'Failed to generate documentation', 'error');
        }
    } catch (error) {
        console.error('Documentation generation error:', error);
        showNotification('Failed to generate documentation. Please try again.', 'error');
    } finally {
        button.innerHTML = originalText;
        button.disabled = false;
    }
}

function displayDocsResult(docsData) {
    const resultDiv = document.getElementById('docsResult');
    resultDiv.innerHTML = `
        <div class="prose max-w-none">
            <div class="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
                <h4 class="font-bold text-blue-900 text-lg flex items-center mb-2">
                    <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                    </svg>
                    Generated Documentation
                </h4>
                <div class="flex flex-wrap gap-2 text-sm">
                    <span class="bg-blue-100 text-blue-700 px-3 py-1 rounded-full">
                        📄 ${docsData.docType}
                    </span>
                    <span class="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full">
                        🔤 ${docsData.language}
                    </span>
                    ${docsData.includeExamples ? '<span class="bg-green-100 text-green-700 px-3 py-1 rounded-full">✅ With Examples</span>' : ''}
                </div>
            </div>
            <div class="bg-gray-900 text-gray-100 p-4 rounded-xl font-mono text-sm whitespace-pre-wrap overflow-x-auto">
${docsData.documentation}
            </div>
        </div>
    `;
    
    resultDiv.scrollTop = 0;
    resultDiv.style.animation = 'fadeIn 0.5s ease-in';
}

async function debugAssist() {
    const code = document.getElementById('debugCodeInput').value.trim();
    const error = document.getElementById('errorInput').value.trim();
    const language = document.getElementById('debugLanguage').value;
    const context = document.getElementById('debugContext').value;
    
    if (!code && !error) {
        showNotification('Please enter code or error message', 'error');
        return;
    }
    
    const button = document.getElementById('debugAssistBtn');
    const originalText = button.innerHTML;
    button.innerHTML = '<div class="loading"></div> Analyzing Issue...';
    button.disabled = true;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/dev/debug-assist`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': authToken ? `Bearer ${authToken}` : ''
            },
            body: JSON.stringify({
                code,
                error,
                language,
                context,
                expectedBehavior: 'working code without errors'
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayDebugResult(data.data);
            showNotification('Debug analysis completed successfully!', 'success');
        } else {
            showNotification(data.error || 'Failed to provide debug assistance', 'error');
        }
    } catch (error) {
        console.error('Debug assist error:', error);
        showNotification('Failed to provide debug assistance. Please try again.', 'error');
    } finally {
        button.innerHTML = originalText;
        button.disabled = false;
    }
}

function displayDebugResult(debugData) {
    const resultDiv = document.getElementById('debugResult');
    resultDiv.innerHTML = `
        <div class="prose max-w-none">
            <div class="mb-6 p-4 bg-gradient-to-r from-red-50 to-orange-50 rounded-xl border border-red-200">
                <h4 class="font-bold text-red-900 text-lg flex items-center mb-2">
                    <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
                    </svg>
                    Debug Analysis & Solution
                </h4>
                <div class="text-sm text-red-700 bg-white bg-opacity-60 rounded-lg p-2">
                    Language: ${debugData.language} • Context: ${debugData.context}
                </div>
            </div>
            
            <div class="space-y-6">
                ${debugData.analysis.rootCause ? `
                <div class="bg-red-50 border border-red-200 rounded-xl p-4">
                    <h5 class="font-bold text-red-700 mb-3 flex items-center">
                        <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        Root Cause Analysis
                    </h5>
                    <div class="text-sm text-red-700 bg-white bg-opacity-60 rounded p-3">${debugData.analysis.rootCause}</div>
                </div>
                ` : ''}
                
                ${debugData.analysis.solution ? `
                <div class="bg-green-50 border border-green-200 rounded-xl p-4">
                    <h5 class="font-bold text-green-700 mb-3 flex items-center">
                        <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        Solution & Fix
                    </h5>
                    <div class="text-sm text-green-700 bg-white bg-opacity-60 rounded p-3 whitespace-pre-wrap">${debugData.analysis.solution}</div>
                </div>
                ` : ''}
                
                ${debugData.analysis.prevention ? `
                <div class="bg-blue-50 border border-blue-200 rounded-xl p-4">
                    <h5 class="font-bold text-blue-700 mb-3 flex items-center">
                        <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
                        </svg>
                        Prevention Tips
                    </h5>
                    <div class="text-sm text-blue-700 bg-white bg-opacity-60 rounded p-3">${debugData.analysis.prevention}</div>
                </div>
                ` : ''}
                
                ${debugData.analysis.alternatives ? `
                <div class="bg-purple-50 border border-purple-200 rounded-xl p-4">
                    <h5 class="font-bold text-purple-700 mb-3 flex items-center">
                        <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        Alternative Approaches
                    </h5>
                    <div class="text-sm text-purple-700 bg-white bg-opacity-60 rounded p-3">${debugData.analysis.alternatives}</div>
                </div>
                ` : ''}
            </div>
        </div>
    `;
    
    resultDiv.scrollTop = 0;
    resultDiv.style.animation = 'fadeIn 0.5s ease-in';
}

// AI Tutor functions
async function explainConcept() {
    const concept = document.getElementById('conceptInput').value.trim();
    const userLevel = document.getElementById('userLevel').value;
    const learningStyle = document.getElementById('learningStyle').value;
    
    if (!concept) {
        showNotification('Please enter a concept to explain', 'error');
        return;
    }
    
    const button = document.getElementById('explainBtn');
    const originalText = button.textContent;
    button.innerHTML = '<div class="loading"></div> Explaining...';
    button.disabled = true;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/tutor/explain`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': authToken ? `Bearer ${authToken}` : ''
            },
            body: JSON.stringify({
                concept,
                userLevel,
                learningStyle,
                context: 'web learning platform'
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayExplanation(data.data);
        } else {
            showNotification(data.error || 'Failed to generate explanation', 'error');
        }
    } catch (error) {
        console.error('Explanation error:', error);
        showNotification('Failed to generate explanation. Please try again.', 'error');
    } finally {
        button.textContent = originalText;
        button.disabled = false;
    }
}

function displayExplanation(explanationData) {
    const resultDiv = document.getElementById('explanationResult');
    resultDiv.innerHTML = `
        <div class="prose max-w-none">
            <div class="mb-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-200">
                <div class="flex justify-between items-center mb-3">
                    <h4 class="font-bold text-blue-900 text-lg flex items-center">
                        <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
                        </svg>
                        AI Explanation
                    </h4>
                    <div class="flex items-center space-x-2">
                        <span class="text-sm text-blue-600 bg-blue-100 px-3 py-1 rounded-full font-medium">
                            Clarity: ${explanationData.clarity_score}/100
                        </span>
                        <div class="w-16 h-2 bg-blue-200 rounded-full overflow-hidden">
                            <div class="h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-full transition-all duration-1000" 
                                 style="width: ${explanationData.clarity_score}%"></div>
                        </div>
                    </div>
                </div>
                <div class="flex flex-wrap gap-2 text-sm">
                    <span class="bg-blue-100 text-blue-700 px-3 py-1 rounded-full">
                        📚 ${explanationData.userLevel} level
                    </span>
                    <span class="bg-purple-100 text-purple-700 px-3 py-1 rounded-full">
                        🎯 ${explanationData.learningStyle} learning
                    </span>
                    <span class="bg-green-100 text-green-700 px-3 py-1 rounded-full">
                        ⚡ AI-powered
                    </span>
                </div>
            </div>
            <div class="whitespace-pre-wrap text-gray-800 leading-relaxed">${explanationData.explanation}</div>
        </div>
    `;
    
    // Add smooth scroll animation
    resultDiv.scrollTop = 0;
    resultDiv.style.animation = 'fadeIn 0.5s ease-in';
}

// Code Explainer functions
async function explainCode() {
    const code = document.getElementById('codeInput').value.trim();
    const language = document.getElementById('codeLanguage').value;
    const analysisLevel = document.getElementById('analysisLevel').value;
    
    if (!code) {
        showNotification('Please enter code to explain', 'error');
        return;
    }
    
    const button = document.getElementById('explainCodeBtn');
    const originalText = button.innerHTML;
    button.innerHTML = '<div class="loading"></div> Analyzing Code...';
    button.disabled = true;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/code/explain`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': authToken ? `Bearer ${authToken}` : ''
            },
            body: JSON.stringify({
                code,
                language,
                explanationLevel: analysisLevel,
                includePatterns: true,
                includeOptimizations: analysisLevel === 'advanced'
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayCodeExplanation(data.data);
            showNotification('Code analysis completed successfully!', 'success');
        } else {
            showNotification(data.error || 'Failed to explain code', 'error');
        }
    } catch (error) {
        console.error('Code explanation error:', error);
        showNotification('Failed to explain code. Please try again.', 'error');
    } finally {
        button.innerHTML = originalText;
        button.disabled = false;
    }
}

function displayCodeExplanation(explanationData) {
    const resultDiv = document.getElementById('codeExplanationResult');
    resultDiv.innerHTML = `
        <div class="prose max-w-none">
            <div class="mb-6 p-4 bg-gradient-to-r from-green-50 to-teal-50 rounded-xl border border-green-200">
                <div class="flex justify-between items-center mb-3">
                    <h4 class="font-bold text-green-900 text-lg flex items-center">
                        <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"></path>
                        </svg>
                        Code Analysis Results
                    </h4>
                    <div class="flex items-center space-x-2">
                        <span class="text-sm text-green-600 bg-green-100 px-3 py-1 rounded-full font-medium">
                            Complexity: ${explanationData.complexity_score.toFixed(1)}
                        </span>
                        <div class="w-16 h-2 bg-green-200 rounded-full overflow-hidden">
                            <div class="h-full bg-gradient-to-r from-green-400 to-green-600 rounded-full transition-all duration-1000" 
                                 style="width: ${Math.min(explanationData.complexity_score * 2, 100)}%"></div>
                        </div>
                    </div>
                </div>
                <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div class="bg-white bg-opacity-60 rounded-lg p-3 text-center">
                        <div class="font-semibold text-green-800">${explanationData.analysis.lineCount}</div>
                        <div class="text-green-600">Lines of Code</div>
                    </div>
                    <div class="bg-white bg-opacity-60 rounded-lg p-3 text-center">
                        <div class="font-semibold text-green-800">${explanationData.analysis.functions.length}</div>
                        <div class="text-green-600">Functions</div>
                    </div>
                    <div class="bg-white bg-opacity-60 rounded-lg p-3 text-center">
                        <div class="font-semibold text-green-800">${explanationData.language}</div>
                        <div class="text-green-600">Language</div>
                    </div>
                    <div class="bg-white bg-opacity-60 rounded-lg p-3 text-center">
                        <div class="font-semibold text-green-800">${explanationData.analysis.complexity || 'Low'}</div>
                        <div class="text-green-600">Complexity</div>
                    </div>
                </div>
            </div>
            <div class="whitespace-pre-wrap text-gray-800 leading-relaxed">${explanationData.explanation}</div>
        </div>
    `;
    
    resultDiv.scrollTop = 0;
    resultDiv.style.animation = 'fadeIn 0.5s ease-in';
}

// Developer Tools functions
async function reviewCode() {
    const code = document.getElementById('reviewCodeInput').value.trim();
    const focus = document.getElementById('reviewFocus').value;
    const language = document.getElementById('reviewLanguage').value;
    
    if (!code) {
        showNotification('Please enter code to review', 'error');
        return;
    }
    
    const button = document.getElementById('reviewCodeBtn');
    const originalText = button.innerHTML;
    button.innerHTML = '<div class="loading"></div> Reviewing Code...';
    button.disabled = true;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/dev/review-code`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': authToken ? `Bearer ${authToken}` : ''
            },
            body: JSON.stringify({
                code,
                language,
                reviewType: focus,
                focusAreas: getFocusAreas(focus)
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayReviewResult(data.data);
            showNotification('Code review completed successfully!', 'success');
        } else {
            showNotification(data.error || 'Failed to review code', 'error');
        }
    } catch (error) {
        console.error('Code review error:', error);
        showNotification('Failed to review code. Please try again.', 'error');
    } finally {
        button.innerHTML = originalText;
        button.disabled = false;
    }
}

function getFocusAreas(focus) {
    const focusMap = {
        'comprehensive': ['quality', 'security', 'performance', 'maintainability'],
        'security': ['security', 'vulnerabilities'],
        'performance': ['performance', 'optimization'],
        'maintainability': ['quality', 'maintainability', 'readability']
    };
    return focusMap[focus] || ['quality'];
}

function displayReviewResult(reviewData) {
    const resultDiv = document.getElementById('reviewResult');
    const scoreColor = reviewData.overallScore >= 80 ? 'green' : reviewData.overallScore >= 60 ? 'yellow' : 'red';
    
    resultDiv.innerHTML = `
        <div class="prose max-w-none">
            <div class="mb-6 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border border-purple-200">
                <div class="flex justify-between items-center mb-3">
                    <h4 class="font-bold text-purple-900 text-lg flex items-center">
                        <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        Code Review Results
                    </h4>
                    <div class="flex items-center space-x-2">
                        <span class="text-sm text-${scoreColor}-600 bg-${scoreColor}-100 px-3 py-1 rounded-full font-medium">
                            Score: ${reviewData.overallScore}/100
                        </span>
                        <div class="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div class="h-full bg-gradient-to-r from-${scoreColor}-400 to-${scoreColor}-600 rounded-full transition-all duration-1000" 
                                 style="width: ${reviewData.overallScore}%"></div>
                        </div>
                    </div>
                </div>
                <div class="text-sm text-purple-700 bg-white bg-opacity-60 rounded-lg p-2">
                    Review Type: ${reviewData.reviewType} • Language: ${reviewData.language}
                </div>
            </div>
            
            <div class="space-y-6">
                ${reviewData.review.issues && reviewData.review.issues.length > 0 ? `
                <div class="bg-red-50 border border-red-200 rounded-xl p-4">
                    <h5 class="font-bold text-red-700 mb-3 flex items-center">
                        <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
                        </svg>
                        Issues Found (${reviewData.review.issues.length})
                    </h5>
                    <ul class="space-y-2">
                        ${reviewData.review.issues.map(issue => `<li class="text-sm text-red-700 bg-white bg-opacity-60 rounded p-2">• ${issue}</li>`).join('')}
                    </ul>
                </div>
                ` : ''}
                
                ${reviewData.review.positives && reviewData.review.positives.length > 0 ? `
                <div class="bg-green-50 border border-green-200 rounded-xl p-4">
                    <h5 class="font-bold text-green-700 mb-3 flex items-center">
                        <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        Positive Aspects (${reviewData.review.positives.length})
                    </h5>
                    <ul class="space-y-2">
                        ${reviewData.review.positives.map(positive => `<li class="text-sm text-green-700 bg-white bg-opacity-60 rounded p-2">• ${positive}</li>`).join('')}
                    </ul>
                </div>
                ` : ''}
                
                ${reviewData.review.recommendations && reviewData.review.recommendations.length > 0 ? `
                <div class="bg-blue-50 border border-blue-200 rounded-xl p-4">
                    <h5 class="font-bold text-blue-700 mb-3 flex items-center">
                        <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        Recommendations (${reviewData.review.recommendations.length})
                    </h5>
                    <ul class="space-y-2">
                        ${reviewData.review.recommendations.map(rec => `<li class="text-sm text-blue-700 bg-white bg-opacity-60 rounded p-2">• ${rec}</li>`).join('')}
                    </ul>
                </div>
                ` : ''}
            </div>
        </div>
    `;
    
    resultDiv.scrollTop = 0;
    resultDiv.style.animation = 'fadeIn 0.5s ease-in';
}

async function generateDocs() {
    const code = document.getElementById('docsCodeInput').value.trim();
    
    if (!code) {
        showNotification('Please enter code to document', 'error');
        return;
    }
    
    const button = document.getElementById('generateDocsBtn');
    const originalText = button.textContent;
    button.innerHTML = '<div class="loading"></div> Generating...';
    button.disabled = true;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/dev/generate-docs`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': authToken ? `Bearer ${authToken}` : ''
            },
            body: JSON.stringify({
                code,
                language: 'javascript',
                docType: 'function',
                includeExamples: true
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayDocsResult(data.data);
        } else {
            showNotification(data.error || 'Failed to generate documentation', 'error');
        }
    } catch (error) {
        console.error('Documentation generation error:', error);
        showNotification('Failed to generate documentation. Please try again.', 'error');
    } finally {
        button.textContent = originalText;
        button.disabled = false;
    }
}

function displayDocsResult(docsData) {
    const resultDiv = document.getElementById('docsResult');
    resultDiv.innerHTML = `
        <div class="prose max-w-none">
            <div class="mb-4 p-3 bg-blue-50 rounded-lg">
                <h4 class="font-semibold text-blue-900">Generated Documentation</h4>
                <p class="text-sm text-blue-700">Type: ${docsData.docType} | Language: ${docsData.language}</p>
            </div>
            <div class="whitespace-pre-wrap text-gray-800 font-mono text-sm">${docsData.documentation}</div>
        </div>
    `;
}

async function debugAssist() {
    const code = document.getElementById('debugCodeInput').value.trim();
    const error = document.getElementById('errorInput').value.trim();
    
    if (!code && !error) {
        showNotification('Please enter code or error message', 'error');
        return;
    }
    
    const button = document.getElementById('debugAssistBtn');
    const originalText = button.textContent;
    button.innerHTML = '<div class="loading"></div> Analyzing...';
    button.disabled = true;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/dev/debug-assist`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': authToken ? `Bearer ${authToken}` : ''
            },
            body: JSON.stringify({
                code,
                error,
                language: 'javascript',
                context: 'web development',
                expectedBehavior: 'working code'
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayDebugResult(data.data);
        } else {
            showNotification(data.error || 'Failed to provide debug assistance', 'error');
        }
    } catch (error) {
        console.error('Debug assist error:', error);
        showNotification('Failed to provide debug assistance. Please try again.', 'error');
    } finally {
        button.textContent = originalText;
        button.disabled = false;
    }
}

function displayDebugResult(debugData) {
    const resultDiv = document.getElementById('debugResult');
    resultDiv.innerHTML = `
        <div class="prose max-w-none">
            <div class="mb-4 p-3 bg-red-50 rounded-lg">
                <h4 class="font-semibold text-red-900">Debug Analysis</h4>
                <p class="text-sm text-red-700">Language: ${debugData.language}</p>
            </div>
            
            <div class="space-y-4">
                <div>
                    <h5 class="font-semibold text-red-700 mb-2">Root Cause:</h5>
                    <p class="text-sm text-gray-700">${debugData.analysis.rootCause}</p>
                </div>
                
                <div>
                    <h5 class="font-semibold text-green-700 mb-2">Solution:</h5>
                    <p class="text-sm text-gray-700">${debugData.analysis.solution}</p>
                </div>
                
                <div>
                    <h5 class="font-semibold text-blue-700 mb-2">Prevention:</h5>
                    <p class="text-sm text-gray-700">${debugData.analysis.prevention}</p>
                </div>
                
                ${debugData.analysis.alternatives ? `
                <div>
                    <h5 class="font-semibold text-purple-700 mb-2">Alternative Approaches:</h5>
                    <p class="text-sm text-gray-700">${debugData.analysis.alternatives}</p>
                </div>
                ` : ''}
            </div>
        </div>
    `;
}

// Utility functions
function showNotification(message, type = 'info') {
    // Remove any existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(n => n.remove());
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification fixed top-4 right-4 p-4 rounded-md shadow-lg z-50 transition-all duration-300 ${
        type === 'success' ? 'bg-green-500 text-white' :
        type === 'error' ? 'bg-red-500 text-white' :
        'bg-blue-500 text-white'
    }`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
        notification.style.opacity = '1';
    }, 100);
    
    // Remove after 4 seconds
    setTimeout(() => {
        notification.style.transform = 'translateX(100%)';
        notification.style.opacity = '0';
        setTimeout(() => {
            if (notification.parentNode) {
                document.body.removeChild(notification);
            }
        }, 300);
    }, 4000);
}

// Demo mode for testing without backend
function enableDemoMode() {
    console.log('Demo mode enabled - using mock responses');
    
    // Override API calls with mock responses
    window.fetch = async function(url, options) {
        await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate network delay
        
        if (url.includes('/api/tutor/explain')) {
            return {
                json: async () => ({
                    success: true,
                    data: {
                        id: 'demo-1',
                        concept: 'JavaScript Closures',
                        explanation: `# JavaScript Closures Explained

## What is a Closure?
A closure is a function that has access to variables from its outer (enclosing) scope even after the outer function has finished executing.

## Why Closures Matter
Closures are fundamental to JavaScript and enable:
- Data privacy and encapsulation
- Function factories
- Callback functions
- Module patterns

## How Closures Work
When a function is created, it "closes over" its surrounding scope, creating a closure. This means the function remembers the environment in which it was created.

## Simple Example
\`\`\`javascript
function outerFunction(x) {
    // This is the outer function's scope
    
    function innerFunction(y) {
        // This inner function has access to 'x'
        return x + y;
    }
    
    return innerFunction;
}

const addFive = outerFunction(5);
console.log(addFive(3)); // Output: 8
\`\`\`

## Common Use Cases
1. **Data Privacy**: Creating private variables
2. **Function Factories**: Generating specialized functions
3. **Event Handlers**: Maintaining state in callbacks

## Key Points to Remember
- Closures "remember" their lexical environment
- They can access outer variables even after the outer function returns
- They're created every time a function is created
- They can lead to memory leaks if not handled properly`,
                        userLevel: 'beginner',
                        learningStyle: 'visual',
                        clarity_score: 85
                    }
                })
            };
        }
        
        if (url.includes('/api/code/explain')) {
            return {
                json: async () => ({
                    success: true,
                    data: {
                        id: 'demo-2',
                        language: 'javascript',
                        explanation: `# Code Analysis

## Overview
This code demonstrates a simple function that processes user input and returns a formatted result.

## Line-by-Line Breakdown
- **Line 1**: Function declaration with parameter
- **Line 2**: Input validation check
- **Line 3**: Data processing logic
- **Line 4**: Return formatted result

## Key Concepts
- Function parameters and arguments
- Conditional logic
- String manipulation
- Return statements

## Suggestions for Improvement
- Add error handling for edge cases
- Consider input sanitization
- Add JSDoc comments for documentation`,
                        analysis: {
                            lineCount: 10,
                            functions: [{ name: 'processInput', parameters: 'input' }],
                            complexity: 3
                        },
                        complexity_score: 25
                    }
                })
            };
        }
        
        // Default mock response
        return {
            json: async () => ({
                success: true,
                data: { message: 'Demo response' }
            })
        };
    };
}

// Uncomment the line below to enable demo mode for testing
// enableDemoMode();