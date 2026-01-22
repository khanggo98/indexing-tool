// urlDetector.js
class URLDetector {
    // URL patterns for different types
    static patterns = {
        'Comments': [
            /disqus\.com\/profile\//i,
            /reddit\.com\/r\/\w+\/comments\//i,
            /youtube\.com\/watch\?v=.*&lc=/i
        ],
        'Profiles': [
            /facebook\.com\/[^\/]+\/?$/i,
            /twitter\.com\/[^\/]+\/?$/i,
            /instagram\.com\/[^\/]+\/?$/i,
            /linkedin\.com\/in\/[^\/]+\/?$/i,
            /github\.com\/[^\/]+\/?$/i
        ],
        'Medium': [
            /medium\.com\/@[^\/]+\/[^\/]+/i,
            /medium\.com\/[^\/]+\/[^\/]+/i
        ],
        'Quora': [
            /quora\.com\/.*\/answer\//i,
            /quora\.com\/profile\//i
        ],
        'Web 2.0': [
            /blogspot\.com/i,
            /wordpress\.com/i,
            /weebly\.com/i,
            /wixsite\.com/i,
            /tumblr\.com/i
        ],
        'Forums': [
            /forum\.[^\/]+/i,
            /community\.[^\/]+/i,
            /\bforums\b/i,
            /\bboard\b/i
        ],
        'Social Media': [
            /pinterest\.com\/pin\//i,
            /tiktok\.com\/@[^\/]+\/video\//i
        ]
    };
    
    // Detect URL type
    static detectType(url) {
        const types = [];
        
        for (const [type, patterns] of Object.entries(this.patterns)) {
            for (const pattern of patterns) {
                if (pattern.test(url)) {
                    types.push(type);
                    break;
                }
            }
        }
        
        // Default type if no match
        if (types.length === 0) {
            types.push('General Website');
        }
        
        return types;
    }
    
    // Determine indexing difficulty
    static getDifficulty(urlTypes) {
        // Hard to index URLs
        const hardPatterns = ['Comments', 'Social Media', 'Profiles'];
        
        // Medium difficulty
        const mediumPatterns = ['Quora', 'Forums', 'Web 2.0'];
        
        for (const type of urlTypes) {
            if (hardPatterns.includes(type)) return 'Hard';
            if (mediumPatterns.includes(type)) return 'Medium';
        }
        
        return 'Easy';
    }
    
    // Get estimated indexing time in days
    static getEstimatedTime(difficulty) {
        const times = {
            'Easy': '2-3 days',
            'Medium': '3-5 days',
            'Hard': '5-7 days'
        };
        return times[difficulty] || '3-4 days';
    }
}

module.exports = URLDetector;