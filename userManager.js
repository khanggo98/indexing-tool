// userManager.js
const Database = require('better-sqlite3');
const db = new Database('indexpro.db');

class UserManager {
    // Get or create user by IP
    static getUserByIP(ip) {
        try {
            // Clean IP address
            const cleanIP = ip.replace('::ffff:', '').split(',')[0].trim();
            
            console.log(`🔍 Looking for user with IP: ${cleanIP}`);
            
            // Check if user exists
            let user = db.prepare('SELECT * FROM users WHERE ip_address = ?').get(cleanIP);
            
            if (!user) {
                console.log(`➕ Creating new user for IP: ${cleanIP}`);
                // Create new user
                const stmt = db.prepare(`
                    INSERT INTO users (ip_address, daily_limit, used_today, reset_time) 
                    VALUES (?, 5, 0, ?)
                `);
                const result = stmt.run(cleanIP, new Date().toISOString());
                
                user = {
                    id: result.lastInsertRowid,
                    ip_address: cleanIP,
                    daily_limit: 5,
                    used_today: 0,
                    reset_time: new Date().toISOString(),
                    total_submissions: 0
                };
                
                console.log(`✅ New user created with ID: ${user.id}`);
            } else {
                console.log(`✅ Found existing user ID: ${user.id}`);
                
                // Reset daily limit if 24 hours passed
                const now = new Date();
                const resetTime = new Date(user.reset_time);
                const hoursPassed = (now - resetTime) / (1000 * 60 * 60);
                
                if (hoursPassed >= 24) {
                    console.log(`🔄 Resetting daily limit for user ${user.id}`);
                    db.prepare(`
                        UPDATE users 
                        SET used_today = 0, reset_time = ? 
                        WHERE id = ?
                    `).run(new Date().toISOString(), user.id);
                    user.used_today = 0;
                }
            }
            
            return user;
            
        } catch (error) {
            console.error('❌ Error in getUserByIP:', error);
            // Return default user object
            return {
                id: 1,
                ip_address: ip,
                daily_limit: 5,
                used_today: 0,
                reset_time: new Date().toISOString(),
                total_submissions: 0
            };
        }
    }
    
    // Update user's usage
    static updateUsage(userId, urlCount) {
        try {
            console.log(`📈 Updating usage for user ${userId}: +${urlCount} URLs`);
            const result = db.prepare(`
                UPDATE users 
                SET used_today = used_today + ?, 
                    total_submissions = total_submissions + ? 
                WHERE id = ?
            `).run(urlCount, urlCount, userId);
            
            console.log(`✅ Usage updated. Rows affected: ${result.changes}`);
            return true;
        } catch (error) {
            console.error('❌ Error updating usage:', error);
            return false;
        }
    }
    
    // Get user's remaining quota
    static getRemainingQuota(userId) {
        try {
            const user = db.prepare('SELECT daily_limit, used_today FROM users WHERE id = ?').get(userId);
            if (!user) {
                console.log(`❌ User ${userId} not found for quota check`);
                return 0;
            }
            
            const remaining = user.daily_limit - user.used_today;
            const result = remaining > 0 ? remaining : 0;
            console.log(`📊 User ${userId} quota: ${user.used_today}/${user.daily_limit}, Remaining: ${result}`);
            return result;
        } catch (error) {
            console.error('❌ Error getting remaining quota:', error);
            return 0;
        }
    }
    
    // Get updated user data
    static getUpdatedUser(userId) {
        try {
            const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
            if (!user) {
                console.log(`❌ User ${userId} not found`);
                return null;
            }
            return user;
        } catch (error) {
            console.error('❌ Error getting updated user:', error);
            return null;
        }
    }
}

module.exports = UserManager;