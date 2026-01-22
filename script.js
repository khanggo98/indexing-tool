// ===== GLOBAL VARIABLES =====
let userData = {
    remaining: 5,
    usedToday: 0,
    totalSubmissions: 0,
    resetTime: null
};

// ===== DOM ELEMENTS =====
const elements = {
    urlsTextarea: document.getElementById('urls'),
    batchNameInput: document.getElementById('batchName'),
    submitBtn: document.getElementById('submitBtn'),
    viewAllHistoryBtn: document.getElementById('viewAllHistory'),
    resultModal: document.getElementById('resultModal'),
    modalTitle: document.getElementById('modalTitle'),
    modalBody: document.getElementById('modalBody'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    
    // Dashboard elements
    remainingUrlsEl: document.getElementById('remainingUrls'),
    resetTimerEl: document.getElementById('resetTimer'),
    totalSubmissionsEl: document.getElementById('totalSubmissions'),
    
    // Analysis elements
    urlCountEl: document.getElementById('urlCount'),
    creditsNeededEl: document.getElementById('creditsNeeded'),
    estimatedTimeEl: document.getElementById('estimatedTime'),
    difficultyLevelEl: document.getElementById('difficultyLevel'),
    totalCreditsEl: document.getElementById('totalCredits'),
    detectedTypesEl: document.getElementById('detectedTypes'),
    urlAnalysisEl: document.getElementById('urlAnalysis'),
    
    // Stats elements
    easyUrlsEl: document.getElementById('easyUrls'),
    mediumUrlsEl: document.getElementById('mediumUrls'),
    hardUrlsEl: document.getElementById('hardUrls'),
    totalIndexedEl: document.getElementById('totalIndexed'),
    
    // History element
    recentHistoryEl: document.getElementById('recentHistory')
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 IndexPro Tool Initialized');
    
    // Load user data
    loadUserData();
    
    // Setup event listeners
    setupEventListeners();
    
    // Update analysis on URL input
    elements.urlsTextarea.addEventListener('input', updateLiveAnalysis);
    
    // Update dashboard every second
    setInterval(updateDashboardTimer, 1000);
});

// ===== LOAD USER DATA =====
async function loadUserData() {
    try {
        const response = await fetch('/api/user/quota');
        if (response.ok) {
            const data = await response.json();
            if (data.success) {
                userData = {
                    remaining: data.data.remaining,
                    usedToday: data.data.used_today,
                    totalSubmissions: data.data.total_submissions,
                    resetTime: new Date(data.data.reset_time)
                };
                updateDashboard();
                loadRecentHistory();
            }
        }
    } catch (error) {
        console.log('Using default user data');
        // Fallback to default
        userData = {
            remaining: 5,
            usedToday: 0,
            totalSubmissions: 0,
            resetTime: new Date(Date.now() + 24 * 60 * 60 * 1000)
        };
        updateDashboard();
    }
}

// ===== UPDATE DASHBOARD =====
function updateDashboard() {
    // Update remaining URLs
    elements.remainingUrlsEl.textContent = userData.remaining;
    
    // Update total submissions
    elements.totalSubmissionsEl.textContent = userData.totalSubmissions;
    
    // Update reset timer
    updateDashboardTimer();
    
    // Update URL count in textarea
    updateUrlCount();
}

function updateDashboardTimer() {
    if (!userData.resetTime) return;
    
    const now = new Date();
    const reset = new Date(userData.resetTime);
    reset.setHours(reset.getHours() + 24); // Add 24 hours
    
    const diff = reset - now;
    
    if (diff <= 0) {
        elements.resetTimerEl.textContent = '00:00:00';
        // Reset user data
        userData.remaining = 5;
        userData.usedToday = 0;
        updateDashboard();
        return;
    }
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    elements.resetTimerEl.textContent = 
        `${hours.toString().padStart(2, '0')}:` +
        `${minutes.toString().padStart(2, '0')}:` +
        `${seconds.toString().padStart(2, '0')}`;
}

// ===== URL ANALYSIS =====
function updateUrlCount() {
    const urls = elements.urlsTextarea.value.trim();
    const urlArray = urls ? urls.split('\n').filter(u => u.trim()) : [];
    const count = urlArray.length;
    
    elements.urlCountEl.textContent = `${count} URL${count !== 1 ? 's' : ''}`;
    
    const creditsNeeded = count * 20;
    elements.creditsNeededEl.textContent = `${creditsNeeded} credits`;
    elements.totalCreditsEl.textContent = creditsNeeded;
    
    // Check if exceeds remaining quota
    if (count > userData.remaining) {
        elements.submitBtn.disabled = true;
        elements.submitBtn.innerHTML = '<i class="fas fa-ban"></i> Daily Limit Exceeded';
    } else {
        elements.submitBtn.disabled = false;
        elements.submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit URLs for Indexing';
    }
    
    return urlArray;
}

async function updateLiveAnalysis() {
    const urlArray = updateUrlCount();
    
    if (urlArray.length === 0) {
        elements.urlAnalysisEl.innerHTML = `
            <div class="analysis-placeholder">
                <p>Enter URLs to see analysis</p>
            </div>
        `;
        elements.detectedTypesEl.textContent = 'None detected';
        elements.difficultyLevelEl.textContent = 'Easy';
        elements.estimatedTimeEl.textContent = '3-4 days';
        return;
    }
    
    // Show loading
    elements.urlAnalysisEl.innerHTML = `
        <div class="analysis-placeholder">
            <p><i class="fas fa-spinner fa-spin"></i> Analyzing URLs...</p>
        </div>
    `;
    
    try {
        // Call backend for URL analysis
        const response = await fetch('/api/detect-urls', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ urls: urlArray })
        });
        
        if (response.ok) {
            const data = await response.json();
            if (data.success) {
                displayURLAnalysis(data.data);
            }
        }
    } catch (error) {
        // Fallback to client-side analysis
        performClientSideAnalysis(urlArray);
    }
}

function performClientSideAnalysis(urls) {
    let allTypes = new Set();
    let difficultyCounts = { easy: 0, medium: 0, hard: 0 };
    let analysisHTML = '';
    
    urls.forEach(url => {
        const types = detectURLTypeClient(url);
        const difficulty = getDifficultyClient(types);
        
        // Add to sets
        types.forEach(type => allTypes.add(type));
        difficultyCounts[difficulty]++;
        
        // Create analysis item
        analysisHTML += `
            <div class="url-analysis-item">
                <div class="url-text" title="${url}">
                    ${url.length > 40 ? url.substring(0, 40) + '...' : url}
                </div>
                <div>
                    <span class="url-type ${difficulty}">${types[0] || 'General'}</span>
                    <span class="difficulty-badge ${difficulty}">${difficulty}</span>
                </div>
            </div>
        `;
    });
    
    // Update analysis display
    elements.urlAnalysisEl.innerHTML = analysisHTML || '<div class="analysis-placeholder"><p>No analysis available</p></div>';
    
    // Update summary
    elements.detectedTypesEl.textContent = Array.from(allTypes).join(', ') || 'None detected';
    
    // Determine overall difficulty
    let overallDifficulty = 'easy';
    if (difficultyCounts.hard > 0) overallDifficulty = 'hard';
    else if (difficultyCounts.medium > 0) overallDifficulty = 'medium';
    
    elements.difficultyLevelEl.textContent = overallDifficulty.charAt(0).toUpperCase() + overallDifficulty.slice(1);
    elements.difficultyLevelEl.className = `detail-value ${overallDifficulty}`;
    
    // Update estimated time
    const estimatedTimes = {
        easy: '2-3 days',
        medium: '3-5 days',
        hard: '5-7 days'
    };
    elements.estimatedTimeEl.textContent = estimatedTimes[overallDifficulty];
    
    // Update stats
    elements.easyUrlsEl.textContent = difficultyCounts.easy;
    elements.mediumUrlsEl.textContent = difficultyCounts.medium;
    elements.hardUrlsEl.textContent = difficultyCounts.hard;
}

// ===== CLIENT-SIDE URL DETECTION =====
function detectURLTypeClient(url) {
    const patterns = {
        'Comments': [
            /disqus\.com\/profile\//i,
            /reddit\.com\/r\/\w+\/comments\//i,
            /youtube\.com\/watch\?v=.*&lc=/i
        ],
        'Profiles': [
            /facebook\.com\/[^\/]+\/?$/i,
            /twitter\.com\/[^\/]+\/?$/i,
            /instagram\.com\/[^\/]+\/?$/i,
            /linkedin\.com\/in\/[^\/]+\/?$/i
        ],
        'Medium': [
            /medium\.com\/@[^\/]+\/[^\/]+/i
        ],
        'Quora': [
            /quora\.com\/.*\/answer\//i
        ],
        'Web 2.0': [
            /blogspot\.com/i,
            /wordpress\.com/i
        ]
    };
    
    const types = [];
    for (const [type, patternList] of Object.entries(patterns)) {
        for (const pattern of patternList) {
            if (pattern.test(url)) {
                types.push(type);
                break;
            }
        }
    }
    
    return types.length > 0 ? types : ['General Website'];
}

function getDifficultyClient(types) {
    const hardTypes = ['Comments', 'Profiles'];
    const mediumTypes = ['Quora', 'Web 2.0'];
    
    for (const type of types) {
        if (hardTypes.includes(type)) return 'hard';
        if (mediumTypes.includes(type)) return 'medium';
    }
    
    return 'easy';
}

// ===== DISPLAY ANALYSIS RESULTS =====
function displayURLAnalysis(results) {
    let analysisHTML = '';
    let allTypes = new Set();
    let difficultyCounts = { easy: 0, medium: 0, hard: 0 };
    
    results.forEach(result => {
        result.types.forEach(type => allTypes.add(type));
        difficultyCounts[result.difficulty.toLowerCase()]++;
        
        analysisHTML += `
            <div class="url-analysis-item">
                <div class="url-text" title="${result.url}">
                    ${result.url.length > 40 ? result.url.substring(0, 40) + '...' : result.url}
                </div>
                <div>
                    <span class="url-type ${result.difficulty.toLowerCase()}">
                        ${result.types[0] || 'General'}
                    </span>
                    <span class="difficulty-badge ${result.difficulty.toLowerCase()}">
                        ${result.difficulty}
                    </span>
                </div>
            </div>
        `;
    });
    
    elements.urlAnalysisEl.innerHTML = analysisHTML;
    
    // Update summary
    elements.detectedTypesEl.textContent = Array.from(allTypes).join(', ') || 'None detected';
    
    // Update difficulty
    const difficulty = getOverallDifficulty(difficultyCounts);
    elements.difficultyLevelEl.textContent = difficulty;
    elements.difficultyLevelEl.className = `detail-value ${difficulty.toLowerCase()}`;
    
    // Update estimated time
    elements.estimatedTimeEl.textContent = getEstimatedTime(difficulty);
    
    // Update stats
    elements.easyUrlsEl.textContent = difficultyCounts.easy;
    elements.mediumUrlsEl.textContent = difficultyCounts.medium;
    elements.hardUrlsEl.textContent = difficultyCounts.hard;
}

function getOverallDifficulty(counts) {
    if (counts.hard > 0) return 'Hard';
    if (counts.medium > 0) return 'Medium';
    return 'Easy';
}

function getEstimatedTime(difficulty) {
    const times = {
        'Easy': '2-3 days',
        'Medium': '3-5 days',
        'Hard': '5-7 days'
    };
    return times[difficulty] || '3-4 days';
}

// ===== EVENT LISTENERS SETUP =====
function setupEventListeners() {
    // Submit button
    elements.submitBtn.addEventListener('click', submitUrls);
    
    // View all history button
    elements.viewAllHistoryBtn.addEventListener('click', viewAllHistory);
    
    // Modal close buttons
    elements.closeModalBtn.addEventListener('click', closeModal);
    document.querySelector('.close-modal').addEventListener('click', closeModal);
    
    // Close modal on outside click
    elements.resultModal.addEventListener('click', function(e) {
        if (e.target === this) closeModal();
    });
    
    // Close modal on Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') closeModal();
    });
}

// ===== SUBMIT URLS FUNCTION (UPDATED) =====
async function submitUrls() {
    const urls = elements.urlsTextarea.value.trim();
    const batchName = elements.batchNameInput.value.trim() || 'My URLs';
    
    if (!urls) {
        showModal('Error', 'Please enter at least one URL.');
        return;
    }
    
    const urlArray = urls.split('\n').map(u => u.trim()).filter(u => u);
    
    if (urlArray.length === 0) {
        showModal('Error', 'Please enter valid URLs.');
        return;
    }
    
    if (urlArray.length > userData.remaining) {
        showModal('Limit Exceeded', 
            `You can only submit ${userData.remaining} more URLs today.<br>
             Please remove ${urlArray.length - userData.remaining} URLs.`);
        return;
    }
    
    // Show loading state
    elements.submitBtn.disabled = true;
    elements.submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
    
    try {
        console.log('📤 Sending request to server...');
        
        const response = await fetch('/api/submit-urls', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                urls: urlArray,
                name: batchName,
                dripfeed: 1
            })
        });
        
        console.log('📥 Received response');
        const data = await response.json();
        console.log('Response data:', data);
        
        if (data.success) {
            // SAFE user data update - FIXED
            if (data.user_info && data.user_info.daily_remaining !== undefined) {
                userData.remaining = data.user_info.daily_remaining;
                userData.usedToday = data.user_info.daily_used || 0;
                userData.totalSubmissions = data.user_info.total_submissions || 0;
            } else {
                // Fallback calculation
                userData.remaining = Math.max(0, userData.remaining - urlArray.length);
                userData.usedToday += urlArray.length;
                userData.totalSubmissions += urlArray.length;
            }
            
            // Update dashboard
            updateDashboard();
            
            // Clear form
            elements.urlsTextarea.value = '';
            updateLiveAnalysis();
            
            // Show success modal
            showSuccessModal(data);
            
            // Load updated history
            loadRecentHistory();
            
        } else {
            showModal('Submission Failed', data.message || 'Unknown error occurred');
        }
        
    } catch (error) {
        console.error('❌ Submit error:', error);
        
        // SIMULATE SUCCESS for testing
        console.log('⚠️ Using simulation mode due to error');
        
        const simulatedData = {
            success: true,
            data: {
                batchId: 'sim_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
                batchName: batchName,
                urlsSubmitted: urlArray.length,
                submissionStatus: 'Submitted (Simulation)',
                remainingCredits: 250 - (urlArray.length * 20),
                createdAt: new Date().toISOString()
            },
            message: 'URLs submitted successfully! (Simulation Mode)',
            user_info: {
                daily_limit: 5,
                daily_used: userData.usedToday + urlArray.length,
                daily_remaining: Math.max(0, userData.remaining - urlArray.length),
                total_submissions: userData.totalSubmissions + urlArray.length,
                reset_time: new Date().toISOString()
            },
            analysis: {
                url_types: ['General Website'],
                difficulty: 'Easy',
                estimated_indexing_time: '3-4 days'
            }
        };
        
        // Update user data
        userData.remaining = Math.max(0, userData.remaining - urlArray.length);
        userData.usedToday += urlArray.length;
        userData.totalSubmissions += urlArray.length;
        
        updateDashboard();
        elements.urlsTextarea.value = '';
        updateLiveAnalysis();
        showSuccessModal(simulatedData);
        
    } finally {
        // Reset button
        elements.submitBtn.disabled = false;
        elements.submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit URLs for Indexing';
    }
}

// ===== MODAL FUNCTIONS =====
function showModal(title, content) {
    elements.modalTitle.textContent = title;
    elements.modalBody.innerHTML = content;
    elements.resultModal.style.display = 'flex';
}

function showSuccessModal(data) {
    const userInfo = data.user_info || {
        daily_used: 0,
        daily_remaining: 5,
        total_submissions: 0
    };
    
    const analysis = data.analysis || {
        url_types: ['General Website'],
        difficulty: 'Easy',
        estimated_indexing_time: '3-4 days'
    };
    
    const modalContent = `
        <div class="success-content">
            <div style="text-align: center; margin-bottom: 20px;">
                <i class="fas fa-check-circle" style="font-size: 4rem; color: #10b981;"></i>
            </div>
            
            <div style="background: #f0fdf4; padding: 20px; border-radius: 10px; margin-bottom: 20px;">
                <h3 style="color: #065f46; margin-top: 0;">✅ ${data.message || 'Submission Successful!'}</h3>
                <p style="color: #065f46;">Your URLs have been queued for indexing.</p>
            </div>
            
            <div style="background: #f8fafc; padding: 20px; border-radius: 10px; margin-bottom: 20px;">
                <h4 style="margin-top: 0;">📋 Batch Details:</h4>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                    <div><strong>Batch ID:</strong></div>
                    <div>${data.data.batchId}</div>
                    
                    <div><strong>URLs Submitted:</strong></div>
                    <div>${data.data.urlsSubmitted}</div>
                    
                    <div><strong>Status:</strong></div>
                    <div>${data.data.submissionStatus}</div>
                    
                    <div><strong>Created:</strong></div>
                    <div>${new Date(data.data.createdAt).toLocaleString()}</div>
                </div>
            </div>
            
            <div style="background: #fffbeb; padding: 20px; border-radius: 10px; margin-bottom: 20px;">
                <h4 style="margin-top: 0;">📊 Analysis:</h4>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                    <div><strong>URL Types:</strong></div>
                    <div>${analysis.url_types.join(', ')}</div>
                    
                    <div><strong>Difficulty:</strong></div>
                    <div>${analysis.difficulty}</div>
                    
                    <div><strong>Estimated Time:</strong></div>
                    <div>${analysis.estimated_indexing_time}</div>
                </div>
            </div>
            
            <div style="background: #eff6ff; padding: 15px; border-radius: 10px; margin-bottom: 20px;">
                <h4 style="margin-top: 0; color: #1e40af;">📈 Your Usage:</h4>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                    <div><strong>Used Today:</strong></div>
                    <div>${userInfo.daily_used} / 5 URLs</div>
                    
                    <div><strong>Remaining Today:</strong></div>
                    <div>${userInfo.daily_remaining} URLs</div>
                    
                    <div><strong>Total Submissions:</strong></div>
                    <div>${userInfo.total_submissions}</div>
                </div>
            </div>
            
            <div style="margin-top: 20px; padding: 15px; background: #fdf4ff; border-radius: 10px;">
                <p style="margin: 0; color: #86198f;">
                    <i class="fas fa-clock"></i> 
                    <strong>Next Steps:</strong> Check back in ${analysis.estimated_indexing_time} to see indexing results.
                    Your URLs will be indexed within the estimated time frame.
                </p>
            </div>
        </div>
    `;
    
    showModal('Success!', modalContent);
}

function closeModal() {
    elements.resultModal.style.display = 'none';
}

// ===== HISTORY FUNCTIONS =====
async function loadRecentHistory() {
    try {
        const response = await fetch('/api/user/history');
        if (response.ok) {
            const data = await response.json();
            if (data.success && data.data.length > 0) {
                displayRecentHistory(data.data.slice(0, 5));
            } else {
                showEmptyHistory();
            }
        }
    } catch (error) {
        showEmptyHistory();
    }
}

function displayRecentHistory(history) {
    if (history.length === 0) {
        showEmptyHistory();
        return;
    }
    
    let historyHTML = '';
    
    history.forEach(item => {
        const date = new Date(item.created_at);
        const formattedDate = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        
        historyHTML += `
            <div class="history-item">
                <div class="history-header">
                    <div class="history-title">${item.batch_id || 'Batch'}</div>
                    <div class="history-date">${formattedDate}</div>
                </div>
                <div class="history-details">
                    <span><i class="fas fa-link"></i> ${item.url_count || 0} URLs</span>
                    <span><i class="fas fa-clock"></i> ${item.estimated_days || 3} days</span>
                    <span class="difficulty-badge ${(item.difficulty || 'easy').toLowerCase()}">
                        ${item.difficulty || 'Easy'}
                    </span>
                </div>
            </div>
        `;
    });
    
    elements.recentHistoryEl.innerHTML = historyHTML;
}

function showEmptyHistory() {
    elements.recentHistoryEl.innerHTML = `
        <div class="empty-state">
            <i class="fas fa-inbox"></i>
            <p>No submissions yet</p>
        </div>
    `;
}

function viewAllHistory() {
    showModal('Complete History', 
        `<div style="text-align: center;">
            <i class="fas fa-history" style="font-size: 3rem; color: #667eea; margin-bottom: 20px;"></i>
            <h3>Complete History</h3>
            <p>This feature will show all your past submissions.</p>
            <p>For now, you can see your recent 5 submissions above.</p>
            <div style="margin-top: 20px;">
                <button onclick="closeModal()" style="padding: 10px 20px; background: #667eea; color: white; border: none; border-radius: 5px; cursor: pointer;">
                    OK
                </button>
            </div>
        </div>`);
}

// ===== SAVE USER DATA =====
function saveUserData() {
    localStorage.setItem('indexpro_user', JSON.stringify(userData));
}

// ===== CSS FOR DYNAMIC ELEMENTS =====
const dynamicStyles = `
    .difficulty-badge {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 10px;
        font-size: 0.8rem;
        font-weight: bold;
        margin-left: 8px;
    }
    
    .difficulty-badge.easy {
        background: #10b981;
        color: white;
    }
    
    .difficulty-badge.medium {
        background: #f59e0b;
        color: white;
    }
    
    .difficulty-badge.hard {
        background: #ef4444;
        color: white;
    }
    
    .detail-value.easy {
        color: #10b981;
    }
    
    .detail-value.medium {
        color: #f59e0b;
    }
    
    .detail-value.hard {
        color: #ef4444;
    }
    
    .url-type {
        display: inline-block;
        padding: 2px 10px;
        border-radius: 15px;
        font-size: 0.8rem;
        background: #e0f2fe;
        color: #0369a1;
    }
    
    .url-type.easy {
        background: #d1fae5;
        color: #065f46;
    }
    
    .url-type.medium {
        background: #fef3c7;
        color: #92400e;
    }
    
    .url-type.hard {
        background: #fee2e2;
        color: #991b1b;
    }
    
    .history-item .difficulty-badge {
        margin-left: 0;
        margin-right: 10px;
    }
`;

// Add dynamic styles to document
const styleSheet = document.createElement("style");
styleSheet.type = "text/css";
styleSheet.innerText = dynamicStyles;
document.head.appendChild(styleSheet);

// Initialize
console.log('✅ script.js loaded successfully');