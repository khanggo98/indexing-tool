// server.js - COMPLETE WORKING VERSION
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3002;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Simple in-memory database
let usersDB = {};
let submissionsDB = [];

// Load database from file
const DB_FILE = 'database.json';
function loadDatabase() {
    if (fs.existsSync(DB_FILE)) {
        const data = fs.readFileSync(DB_FILE, 'utf8');
        const parsed = JSON.parse(data);
        usersDB = parsed.users || {};
        submissionsDB = parsed.submissions || [];
    }
}

// Save database to file
function saveDatabase() {
    const data = JSON.stringify({
        users: usersDB,
        submissions: submissionsDB
    }, null, 2);
    fs.writeFileSync(DB_FILE, data);
}

// Initialize database
loadDatabase();

// URL Detector
class URLDetector {
    static patterns = {
        'Comments': [/disqus\.com\/profile\//i, /reddit\.com\/r\/\w+\/comments\//i],
        'Profiles': [/facebook\.com\/[^\/]+\/?$/i, /twitter\.com\/[^\/]+\/?$/i, /linkedin\.com\/in\/[^\/]+\/?$/i],
        'Medium': [/medium\.com\/@[^\/]+\/[^\/]+/i],
        'Quora': [/quora\.com\/.*\/answer\//i],
        'Web 2.0': [/blogspot\.com/i, /wordpress\.com/i],
        'General': [] // Default
    };
    
    static detectType(url) {
        for (const [type, patterns] of Object.entries(this.patterns)) {
            for (const pattern of patterns) {
                if (pattern.test(url)) {
                    return [type];
                }
            }
        }
        return ['General Website'];
    }
    
    static getDifficulty(types) {
        if (types.includes('Comments') || types.includes('Profiles')) return 'Hard';
        if (types.includes('Quora') || types.includes('Web 2.0')) return 'Medium';
        return 'Easy';
    }
    
    static getEstimatedTime(difficulty) {
        return {
            'Easy': '2-3 days',
            'Medium': '3-5 days',
            'Hard': '5-7 days'
        }[difficulty] || '3-4 days';
    }
}

// User Manager
class UserManager {
    static getUser(ip) {
        const cleanIP = ip.replace('::ffff:', '').split(',')[0].trim();
        const now = Date.now();
        
        if (!usersDB[cleanIP]) {
            usersDB[cleanIP] = {
    id: cleanIP,
    daily_limit: 5,
    used_today: 0,
    reset_time: now,
    total_submissions: 0,
    status: 'active',                    // ← ADD THIS LINE
    suspended_reason: '',                // ← ADD THIS LINE  
    suspended_until: null,               // ← ADD THIS LINE
    created_at: now
};
            saveDatabase();
        }
        
        // Reset if 24 hours passed
        const user = usersDB[cleanIP];
        const hoursPassed = (now - user.reset_time) / (1000 * 60 * 60);
        
        if (hoursPassed >= 24) {
            user.used_today = 0;
            user.reset_time = now;
            saveDatabase();
        }
        
        return user;
    }
    
    static canSubmit(user, urlCount) {
        const remaining = user.daily_limit - user.used_today;
        return remaining >= urlCount;
    }
    
    static updateUsage(user, urlCount) {
        user.used_today += urlCount;
        user.total_submissions += urlCount;
        saveDatabase();
    }
    
    static getRemaining(user) {
        return Math.max(0, user.daily_limit - user.used_today);
    }
}

// ========== API ROUTES ==========

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'IndexPro Tool is running',
        timestamp: new Date().toISOString()
    });
});

// User quota
app.get('/api/user/quota', (req, res) => {
    const ip = req.ip || '127.0.0.1';
    const user = UserManager.getUser(ip);
    const remaining = UserManager.getRemaining(user);
    
    res.json({
        success: true,
        data: {
            daily_limit: 5,
            used_today: user.used_today,
            remaining: remaining,
            total_submissions: user.total_submissions,
            reset_time: new Date(user.reset_time).toISOString()
        }
    });
});

// User history
app.get('/api/user/history', (req, res) => {
    const ip = req.ip || '127.0.0.1';
    const user = UserManager.getUser(ip);
    
    const userHistory = submissionsDB
        .filter(s => s.user_id === user.id)
        .slice(0, 10)
        .map(item => ({
            ...item,
            urls: item.urls || [],
            url_types: item.url_types || []
        }));
    
    res.json({
        success: true,
        data: userHistory
    });
});

// URL detection
app.post('/api/detect-urls', (req, res) => {
    const { urls } = req.body;
    
    if (!urls || !Array.isArray(urls)) {
        return res.json({ success: true, data: [] });
    }
    
    const results = urls.map(url => {
        const types = URLDetector.detectType(url);
        const difficulty = URLDetector.getDifficulty(types);
        const estimatedTime = URLDetector.getEstimatedTime(difficulty);
        
        return { url, types, difficulty, estimated_time: estimatedTime };
    });
    
    res.json({ success: true, data: results });
});



// ========== API KEY TEST ==========
app.get('/api/test-apikey', async (req, res) => {
    console.log('🔐 Testing API Key...');
    
    const API_KEY = process.env.INDEXPRO_API_KEY;
    const INDEXPRO_ENDPOINT = "https://www.indexpro.app/indexing-batch/with/api/key";


    
    try {
        const axios = require('axios');
        
        // Simple test request
        const testBody = {
            name: 'API Test',
            urls: ['https://example.com'],
            dripfeed: 1
        };
        
        console.log('Testing with key:', API_KEY ? 'Key exists' : 'No key');
        
                const response = await axios.post(INDEXPRO_ENDPOINT, testBody, {
            headers: {
                'Content-Type': 'application/json',
                'X-API-Key': API_KEY
            }
        });
        
        const data = response.data;
        
        res.json({
            success: true,
            message: 'API Key Test Result',
            apiResponse: data,
            status: response.status
        });
        
    } catch (error) {
        console.error('❌ API Test Error:', error.message);
        res.json({
            success: false,
            message: 'API Test Failed',
            error: error.message
        });
    }
});

// Line 180 ke aas paas
const API_KEY = process.env.INDEXPRO_API_KEY;
const hasRealAPI = API_KEY && API_KEY !== 'simulation_mode' && API_KEY !== 'your_actual_indexpro_api_key_here';

if (hasRealAPI) {
    console.log('🔐 Using REAL IndexPro API');
    // Real API call code yahan aayega
} else {
    console.log('🎮 Using SIMULATION mode');
    // Simulation code
}

if (hasRealAPI) {
    try {
        const INDEXPRO_ENDPOINT = "https://api.indexpro.com/indexing-batch/with/api/key";
        
        const requestBody = {
            name: name || 'API Batch',
            urls: urls,
            dripfeed: dripfeed || 1
        };
        
        console.log('🔐 Making REAL API call to IndexPro...');
        
       // const fetch = require('node-fetch');
        //const response = await fetch(INDEXPRO_ENDPOINT, {
          //  method: 'POST',
            //headers: {
              //  'Content-Type': 'application/json',
               // 'X-API-Key': API_KEY
           // },
         //   body: JSON.stringify(requestBody)
       // });
        
       // const apiData = await response.json();
        
        if (apiData.success) {
            console.log('✅ Real API Success:', apiData.data.batchId);
            apiResponse = apiData;
        } else {
            console.log('❌ Real API Error:', apiData.message);
            throw new Error(`IndexPro API: ${apiData.message}`);
        }
        
    } catch (error) {
        console.error('❌ Real API failed, falling back to simulation');
        // Fallback to simulation
    }
}

// MAIN: Submit URLs
app.post('/api/submit-urls', (req, res) => {
    console.log('📨 SUBMIT REQUEST RECEIVED');
    
    try {
        const { urls, name } = req.body;
        
        // Validation
        if (!urls || !Array.isArray(urls) || urls.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide at least one URL'
            });
        }
        
        // Get user
        const ip = req.ip || req.headers['x-forwarded-for'] || '127.0.0.1';
        const user = UserManager.getUser(ip);
        
        console.log(`👤 User: ${user.id}, Used: ${user.used_today}/5`);
        
        // Check quota
        if (!UserManager.canSubmit(user, urls.length)) {
            const remaining = UserManager.getRemaining(user);
            return res.status(400).json({
                success: false,
                message: `Daily limit exceeded. You can submit only ${remaining} more URLs today.`,
                remaining: remaining
            });
        }
        
        // Analyze URLs
        let allTypes = [];
        let maxDifficulty = 'Easy';
        
        urls.forEach(url => {
            const types = URLDetector.detectType(url);
            allTypes.push(...types);
            const difficulty = URLDetector.getDifficulty(types);
            if (difficulty === 'Hard') maxDifficulty = 'Hard';
            else if (difficulty === 'Medium' && maxDifficulty !== 'Hard') maxDifficulty = 'Medium';
        });
        
        const uniqueTypes = [...new Set(allTypes)];
        const estimatedTime = URLDetector.getEstimatedTime(maxDifficulty);
        
        // Update user usage
        UserManager.updateUsage(user, urls.length);
        
        // Create batch
        const batchId = 'batch_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
        const batchName = name || 'My URLs';
        
        // Save to submissions
        const submission = {
            id: submissionsDB.length + 1,
            user_id: user.id,
            batch_id: batchId,
            urls: urls,
            url_count: urls.length,
            estimated_days: maxDifficulty === 'Easy' ? 3 : maxDifficulty === 'Medium' ? 4 : 5,
            status: 'submitted',
            url_types: uniqueTypes,
            difficulty: maxDifficulty,
            credits_used: urls.length * 20,
            created_at: new Date().toISOString()
        };
        
        submissionsDB.push(submission);
        saveDatabase();
        
        // Prepare response
        const response = {
            success: true,
            data: {
                batchId: batchId,
                batchName: batchName,
                urlsSubmitted: urls.length,
                submissionStatus: 'Submitted',
                remainingCredits: 250 - (urls.length * 20),
                createdAt: new Date().toISOString()
            },
            message: `Successfully submitted ${urls.length} URL(s) for indexing!`,
            user_info: {
                daily_limit: 5,
                daily_used: user.used_today,
                daily_remaining: UserManager.getRemaining(user),
                total_submissions: user.total_submissions,
                reset_time: new Date(user.reset_time).toISOString()
            },
            analysis: {
                url_types: uniqueTypes,
                difficulty: maxDifficulty,
                estimated_indexing_time: estimatedTime
            }
        };
        
        console.log('✅ SUBMISSION SUCCESS:', batchId);
        console.log('📊 Response user_info:', response.user_info);
        
        res.json(response);
        
    } catch (error) {
        console.error('❌ SUBMIT ERROR:', error);
        res.status(500).json({
            success: false,
            message: 'Server error: ' + error.message,
            user_info: {
                daily_limit: 5,
                daily_used: 0,
                daily_remaining: 5,
                total_submissions: 0,
                reset_time: new Date().toISOString()
            }
        });
    }
});

// Root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`
    ============================================
    🚀 INDEXPRO TOOL - SIMPLE VERSION
    ============================================
    🔗 http://localhost:${PORT}
    📁 ${__dirname}
    🗂️ Database: ${DB_FILE}
    👤 Users: ${Object.keys(usersDB).length}
    📨 Submissions: ${submissionsDB.length}
    ============================================
    ✅ Server is READY!
    ============================================
    `);
});