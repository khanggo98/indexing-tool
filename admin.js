// admin.js - Admin Panel JavaScript
console.log('Admin panel loaded');

// DOM Elements
const totalUsersEl = document.getElementById('totalUsers');
const todaySubmissionsEl = document.getElementById('todaySubmissions');
const activeUsersEl = document.getElementById('activeUsers');
const serverStatusEl = document.getElementById('serverStatus');
const usersTableBody = document.getElementById('usersTableBody');

// API Base URL - Port 3002
const API_BASE = 'http://localhost:3002/api';

// Load all data on page load
document.addEventListener('DOMContentLoaded', function() {
    loadAdminData();
    loadUsers();
});

// Load admin statistics
async function loadAdminData() {
    try {
        // Get server health
        const healthRes = await fetch(`${API_BASE}/health`);
        const healthData = await healthRes.json();
        
        if (healthData.success) {
            serverStatusEl.innerHTML = '🟢 Online';
            serverStatusEl.style.color = 'green';
        } else {
            serverStatusEl.innerHTML = '🟡 Partial';
            serverStatusEl.style.color = 'orange';
        }
        
        // Get admin stats
        const statsRes = await fetch(`${API_BASE}/admin/stats`);
        const statsData = await statsRes.json();
        
        if (statsData.success) {
            totalUsersEl.textContent = statsData.data.totalUsers || 0;
            todaySubmissionsEl.textContent = statsData.data.todaySubmissions || 0;
            activeUsersEl.textContent = statsData.data.activeUsers || 0;
        } else {
            // Fallback agar stats API na ho
            totalUsersEl.textContent = 'N/A';
            todaySubmissionsEl.textContent = 'N/A';
            activeUsersEl.textContent = 'N/A';
        }
        
    } catch (error) {
        console.error('Error loading admin data:', error);
        serverStatusEl.innerHTML = '🔴 Offline';
        serverStatusEl.style.color = 'red';
        totalUsersEl.textContent = 'Error';
        todaySubmissionsEl.textContent = 'Error';
        activeUsersEl.textContent = 'Error';
    }
}

// Load all users from real API
async function loadUsers() {
    try {
        // Clear table
        usersTableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 20px;">Loading users...</td></tr>';
        
        // Real API call to port 3002
        const response = await fetch(`${API_BASE}/admin/users`);
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.message || 'Failed to load users');
        }
        
        const users = result.data.users || [];
        
        // Clear loading message
        usersTableBody.innerHTML = '';
        
        if (users.length === 0) {
            usersTableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 20px;">No users found</td></tr>';
            
            // Update stats with zeros
            totalUsersEl.textContent = '0';
            todaySubmissionsEl.textContent = '0';
            activeUsersEl.textContent = '0';
            return;
        }
        
        // Add users to table with status
        users.forEach(user => {
            const row = document.createElement('tr');
            
            // Status badge
            let statusBadge = '';
            let statusClass = '';
            if (user.status === 'active') {
                statusBadge = 'Active';
                statusClass = 'status-active';
            } else if (user.status === 'suspended') {
                statusBadge = 'Suspended';
                statusClass = 'status-suspended';
            } else if (user.status === 'banned') {
                statusBadge = 'Banned';
                statusClass = 'status-banned';
            } else if (user.status === 'inactive') {
                statusBadge = 'Inactive';
                statusClass = 'status-inactive';
            } else {
                statusBadge = 'Unknown';
                statusClass = 'status-unknown';
            }
            
            row.innerHTML = `
                <td>${user.ip}</td>
                <td>${user.email || 'No email'}</td>
                <td>${user.credits || user.credits_balance || 0}</td>
                <td>${user.daily_used || user.dailyUsed || 0}/5</td>
                <td><span class="status-badge ${statusClass}">${statusBadge}</span></td>
                <td>${user.total_submissions || user.totalSubmissions || 0}</td>
                <td>
                    <div style="display: flex; gap: 5px; flex-wrap: wrap;">
                        <button class="btn btn-sm btn-success" onclick="activateUser('${user.ip}')" 
                                ${user.status === 'active' ? 'disabled' : ''}>
                            <i class="fas fa-check"></i>
                        </button>
                        <button class="btn btn-sm btn-warning" onclick="suspendUser('${user.ip}')" 
                                ${user.status === 'suspended' ? 'disabled' : ''}>
                            <i class="fas fa-pause"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="banUser('${user.ip}')" 
                                ${user.status === 'banned' ? 'disabled' : ''}>
                            <i class="fas fa-ban"></i>
                        </button>
                        <button class="btn btn-sm btn-primary" onclick="addCredits('${user.ip}', 50)">
                            <i class="fas fa-plus"></i> Credits
                        </button>
                        <button class="btn btn-sm btn-info" onclick="resetLimit('${user.ip}')">
                            <i class="fas fa-redo"></i> Reset
                        </button>
                    </div>
                </td>
            `;
            
            usersTableBody.appendChild(row);
        });
        
        // Update stats with real data
        totalUsersEl.textContent = users.length;
        todaySubmissionsEl.textContent = users.reduce((sum, user) => sum + (user.daily_used || user.dailyUsed || 0), 0);
        activeUsersEl.textContent = users.filter(user => (user.daily_used || user.dailyUsed || 0) > 0).length;
        
    } catch (error) {
        console.error('Error loading users:', error);
        usersTableBody.innerHTML = '<tr><td colspan="7">Error loading users. Check console.</td></tr>';
        
        // Agar API fail ho to simulated data show karo for testing
        showSimulatedData();
    }
}

// Backup simulated data agar API na chal rahi ho
function showSimulatedData() {
    const simulatedUsers = [
        { 
            ip: '127.0.0.1', 
            email: 'admin@example.com',
            daily_used: 3, 
            credits: 150,
            total_submissions: 15,
            status: 'active'
        },
        { 
            ip: '192.168.1.100', 
            email: 'user1@example.com',
            daily_used: 5, 
            credits: 20,
            total_submissions: 25,
            status: 'suspended'
        },
        { 
            ip: '192.168.1.101', 
            email: 'user2@example.com',
            daily_used: 1, 
            credits: 300,
            total_submissions: 8,
            status: 'active'
        }
    ];
    
    usersTableBody.innerHTML = '';
    
    simulatedUsers.forEach(user => {
        const row = document.createElement('tr');
        let statusClass = user.status === 'active' ? 'status-active' : 
                         user.status === 'suspended' ? 'status-suspended' : 'status-inactive';
        
        row.innerHTML = `
            <td>${user.ip}</td>
            <td>${user.email}</td>
            <td>${user.credits}</td>
            <td>${user.daily_used}/5</td>
            <td><span class="status-badge ${statusClass}">${user.status}</span></td>
            <td>${user.total_submissions}</td>
            <td>
                <div style="display: flex; gap: 5px; flex-wrap: wrap;">
                    <button class="btn btn-sm btn-success" onclick="activateUser('${user.ip}')" 
                            ${user.status === 'active' ? 'disabled' : ''}>
                        <i class="fas fa-check"></i>
                    </button>
                    <button class="btn btn-sm btn-warning" onclick="suspendUser('${user.ip}')" 
                            ${user.status === 'suspended' ? 'disabled' : ''}>
                        <i class="fas fa-pause"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="banUser('${user.ip}')">
                        <i class="fas fa-ban"></i>
                    </button>
                    <button class="btn btn-sm btn-primary" onclick="addCredits('${user.ip}', 50)">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
            </td>
        `;
        
        usersTableBody.appendChild(row);
    });
    
    totalUsersEl.textContent = simulatedUsers.length;
    todaySubmissionsEl.textContent = simulatedUsers.reduce((sum, user) => sum + user.daily_used, 0);
    activeUsersEl.textContent = simulatedUsers.filter(user => user.status === 'active').length;
    
    showMessage('Using simulated data. API might be down.', 'warning');
}

// ========== ADMIN ACTION FUNCTIONS ==========

function suspendUser(ip) {
    const reason = prompt('Enter suspension reason:', 'Violation of terms');
    if (!reason) return;
    
    const days = prompt('Suspend for how many days? (0 for indefinite)', '7');
    if (days === null) return;
    
    // API call to suspend user
    fetch(`${API_BASE}/admin/suspend`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            ip: ip,
            reason: reason,
            days: parseInt(days) || 0
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showMessage(`User ${ip} suspended. Reason: ${reason}`, 'success');
            loadUsers(); // Refresh the table
        } else {
            showMessage(`Error: ${data.message}`, 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showMessage('Failed to suspend user. Check console.', 'error');
    });
}

function activateUser(ip) {
    if (!confirm(`Activate user ${ip}?`)) return;
    
    // API call to activate user
    fetch(`${API_BASE}/admin/activate`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ip: ip })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showMessage(`User ${ip} activated successfully`, 'success');
            loadUsers(); // Refresh the table
        } else {
            showMessage(`Error: ${data.message}`, 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showMessage('Failed to activate user. Check console.', 'error');
    });
}

function banUser(ip) {
    const reason = prompt('Enter ban reason:', 'Serious violation of terms');
    if (!reason) return;
    
    if (!confirm(`🚨 PERMANENTLY BAN USER ${ip}?\n\nThis action cannot be undone!\nReason: ${reason}`)) {
        return;
    }
    
    // API call to ban user
    fetch(`${API_BASE}/admin/ban`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            ip: ip,
            reason: reason
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showMessage(`User ${ip} permanently banned. Reason: ${reason}`, 'success');
            loadUsers(); // Refresh the table
        } else {
            showMessage(`Error: ${data.message}`, 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showMessage('Failed to ban user. Check console.', 'error');
    });
}

function addCredits(ip, amount = 50) {
    const customAmount = prompt(`Add credits to ${ip}:`, amount);
    if (!customAmount || isNaN(customAmount)) return;
    
    fetch(`${API_BASE}/admin/add-credits`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            ip: ip,
            amount: parseInt(customAmount)
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showMessage(`Added ${customAmount} credits to ${ip}`, 'success');
            loadUsers();
        } else {
            showMessage(`Error: ${data.message}`, 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showMessage('Failed to add credits. Check console.', 'error');
    });
}

function resetLimit(ip) {
    if (!confirm(`Reset daily limit for ${ip}?`)) return;
    
    fetch(`${API_BASE}/admin/reset-limit`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ip: ip })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showMessage(`Daily limit reset for ${ip}`, 'success');
            loadUsers();
        } else {
            showMessage(`Error: ${data.message}`, 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showMessage('Failed to reset limit. Check console.', 'error');
    });
}

// User search functionality
let allUsersCache = [];

async function searchUsers(searchTerm) {
    const resultsDiv = document.getElementById('userSearchResults');
    
    if (searchTerm.length < 2) {
        resultsDiv.style.display = 'none';
        return;
    }
    
    // If we don't have users cached, load them
    if (allUsersCache.length === 0) {
        await loadAllUsersForSearch();
    }
    
    const term = searchTerm.toLowerCase();
    const filteredUsers = allUsersCache.filter(user => 
        user.ip.toLowerCase().includes(term) || 
        (user.email && user.email.toLowerCase().includes(term))
    );
    
    if (filteredUsers.length === 0) {
        resultsDiv.innerHTML = '<div style="padding: 15px; color: #94a3b8;">No users found</div>';
        resultsDiv.style.display = 'block';
        return;
    }
    
    let html = '';
    filteredUsers.slice(0, 10).forEach(user => {
        html += `
            <div class="search-result-item" 
                 onclick="selectUser('${user.ip}', '${user.email || 'No email'}', ${user.credits || user.credits_balance || 0})"
                 style="padding: 12px 15px; border-bottom: 1px solid #334155; cursor: pointer; transition: background 0.2s;">
                <div style="font-weight: 500; color: #e2e8f0;">${user.ip}</div>
                <div style="font-size: 13px; color: #94a3b8;">${user.email || 'No email'} • ${user.credits || user.credits_balance || 0} credits</div>
            </div>
        `;
    });
    
    resultsDiv.innerHTML = html;
    resultsDiv.style.display = 'block';
}

async function loadAllUsersForSearch() {
    try {
        const response = await fetch(`${API_BASE}/admin/users`);
        const result = await response.json();
        
        if (result.success) {
            allUsersCache = result.data.users || [];
        }
    } catch (error) {
        console.error('Error loading users for search:', error);
        allUsersCache = [];
    }
}

function selectUser(ip, email, credits) {
    document.getElementById('userSearch').value = `${ip} (${email})`;
    document.getElementById('selectedUserId').value = ip;
    document.getElementById('userSearchResults').style.display = 'none';
    
    showMessage(`Selected: ${ip} | Email: ${email} | Current Credits: ${credits}`, 'success');
}

// Close search results when clicking outside
document.addEventListener('click', function(event) {
    const resultsDiv = document.getElementById('userSearchResults');
    const searchInput = document.getElementById('userSearch');
    
    if (!searchInput.contains(event.target) && !resultsDiv.contains(event.target)) {
        resultsDiv.style.display = 'none';
    }
});

// Utility function to show messages
function showMessage(message, type = 'info') {
    // Pehle koi existing message ho to hatao
    const existingMsg = document.querySelector('.custom-message');
    if (existingMsg) {
        existingMsg.remove();
    }
    
    const messageDiv = document.createElement('div');
    messageDiv.className = 'custom-message';
    messageDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 9999;
        animation: slideIn 0.3s ease-out;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    
    if (type === 'success') {
        messageDiv.style.background = '#10b981';
    } else if (type === 'error') {
        messageDiv.style.background = '#ef4444';
    } else if (type === 'warning') {
        messageDiv.style.background = '#f59e0b';
    } else {
        messageDiv.style.background = '#3b82f6';
    }
    
    messageDiv.textContent = message;
    document.body.appendChild(messageDiv);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        messageDiv.style.animation = 'slideOut 0.3s ease-in';
        setTimeout(() => {
            if (messageDiv.parentNode) {
                document.body.removeChild(messageDiv);
            }
        }, 300);
    }, 5000);
}

// Add CSS for animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .status-badge {
        padding: 4px 10px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 600;
        display: inline-block;
    }
    
    .status-active {
        background: rgba(16, 185, 129, 0.2);
        color: #10b981;
        border: 1px solid rgba(16, 185, 129, 0.3);
    }
    
    .status-suspended {
        background: rgba(245, 158, 11, 0.2);
        color: #f59e0b;
        border: 1px solid rgba(245, 158, 11, 0.3);
    }
    
    .status-banned {
        background: rgba(239, 68, 68, 0.2);
        color: #ef4444;
        border: 1px solid rgba(239, 68, 68, 0.3);
    }
    
    .status-inactive {
        background: rgba(148, 163, 184, 0.2);
        color: #94a3b8;
        border: 1px solid rgba(148, 163, 184, 0.3);
    }
    
    .status-unknown {
        background: rgba(139, 92, 246, 0.2);
        color: #8b5cf6;
        border: 1px solid rgba(139, 92, 246, 0.3);
    }
    
    .btn {
        padding: 6px 12px;
        border-radius: 6px;
        border: none;
        cursor: pointer;
        font-size: 12px;
        font-weight: 500;
        transition: all 0.2s;
    }
    
    .btn-sm {
        padding: 4px 8px;
        font-size: 11px;
    }
    
    .btn-success {
        background: #10b981;
        color: white;
    }
    
    .btn-warning {
        background: #f59e0b;
        color: white;
    }
    
    .btn-danger {
        background: #ef4444;
        color: white;
    }
    
    .btn-primary {
        background: #3b82f6;
        color: white;
    }
    
    .btn-info {
        background: #06b6d4;
        color: white;
    }
    
    .btn:hover {
        opacity: 0.9;
        transform: translateY(-1px);
    }
    
    .btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        transform: none;
    }
    
    .search-result-item:hover {
        background: rgba(148, 163, 184, 0.1);
    }
`;
document.head.appendChild(style);

// Global refresh function for buttons
function refreshAllData() {
    loadAdminData();
    loadUsers();
    showMessage('Data refreshed successfully', 'success');
}

// Auto refresh every 30 seconds
setInterval(() => {
    if (!document.hidden) {
        loadAdminData();
        loadUsers();
    }
}, 30000);

// Export users to CSV
function exportUsersCSV() {
    if (!confirm('Export all users to CSV file?')) return;
    
    fetch(`${API_BASE}/admin/export-users`)
    .then(response => response.json())
    .then(data => {
        if (data.success && data.data.csvUrl) {
            window.open(data.data.csvUrl, '_blank');
            showMessage('CSV export started', 'success');
        } else {
            showMessage('Export failed: ' + (data.message || 'Unknown error'), 'error');
        }
    })
    .catch(error => {
        console.error('Export error:', error);
        showMessage('Export failed. Check console.', 'error');
    });
}