const { verifyToken, extractTokenFromHeader } = require('../utils/jwt');
const User = require('../models/User');

/**
 * JWT认证中间件
 * @param {Object} req - Express请求对象
 * @param {Object} res - Express响应对象
 * @param {Function} next - 下一个中间件函数
 */
async function authenticateToken(req, res, next) {
    console.log('=== authenticateToken中间件被调用 ===', req.method, req.path);
    try {
        const token = extractTokenFromHeader(req);
        
        if (!token) {
            return res.status(401).json({
                success: false,
                message: '访问令牌缺失'
            });
        }
        
        // 验证Token
        const decoded = verifyToken(token);
        
        // 检查用户是否存在且活跃
        const user = await User.findById(decoded.userId);
        if (!user) {
            return res.status(401).json({
                success: false,
                message: '用户不存在或已被禁用'
            });
        }
        
        // 将用户信息添加到请求对象
        req.user = user;
        req.token = token;
        
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: '访问令牌无效: ' + error.message
        });
    }
}

/**
 * 可选的JWT认证中间件（不强制要求Token）
 * @param {Object} req - Express请求对象
 * @param {Object} res - Express响应对象
 * @param {Function} next - 下一个中间件函数
 */
async function optionalAuthenticateToken(req, res, next) {
    try {
        const token = extractTokenFromHeader(req);
        
        if (token) {
            const decoded = verifyToken(token);
            const user = await User.findById(decoded.userId);
            
            if (user) {
                req.user = user;
                req.token = token;
            }
        }
        
        next();
    } catch (error) {
        // 可选认证失败时不阻止请求继续
        next();
    }
}

/**
 * 检查用户订阅权限
 * @param {String} requiredType - 需要的订阅类型
 * @returns {Function} 中间件函数
 */
function requireSubscription(requiredType = 'free') {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: '需要登录'
            });
        }
        
        const subscriptionLevels = {
            'free': 0,
            'basic': 1,
            'premium': 2
        };
        
        const userLevel = subscriptionLevels[req.user.subscription_type] || 0;
        const requiredLevel = subscriptionLevels[requiredType] || 0;
        
        if (userLevel < requiredLevel) {
            return res.status(403).json({
                success: false,
                message: `需要${requiredType}订阅权限`
            });
        }
        
        next();
    };
}

/**
 * 检查用户生成次数限制
 * @param {Number} maxCount - 最大生成次数
 * @returns {Function} 中间件函数
 */
function checkGenerationLimit(maxCount = 2) {
    return async (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: '需要登录'
            });
        }
        
        // 检查是否需要重置每日生成次数
        const today = new Date().toISOString().split('T')[0];
        if (req.user.daily_generation_reset_date !== today) {
            await User.resetDailyGenerationCount(req.user.id);
            req.user.daily_generation_count = 0;
        }
        
        if (req.user.daily_generation_count >= maxCount) {
            return res.status(429).json({
                success: false,
                message: `今日生成次数已达上限(${maxCount}次)`,
                limit: maxCount,
                used: req.user.daily_generation_count
            });
        }
        
        next();
    };
}

module.exports = {
    authenticateToken,
    optionalAuthenticateToken,
    requireSubscription,
    checkGenerationLimit
};
