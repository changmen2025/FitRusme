const jwt = require('jsonwebtoken');
require('dotenv').config({ path: './config.env' });

const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_jwt_key_here';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * 生成JWT Token
 * @param {Object} payload - 载荷数据
 * @returns {String} JWT Token
 */
function generateToken(payload) {
    return jwt.sign(payload, JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN,
        issuer: 'fitresume',
        audience: 'fitresume-users'
    });
}

/**
 * 验证JWT Token
 * @param {String} token - JWT Token
 * @returns {Object} 解码后的载荷数据
 */
function verifyToken(token) {
    try {
        return jwt.verify(token, JWT_SECRET, {
            issuer: 'fitresume',
            audience: 'fitresume-users'
        });
    } catch (error) {
        throw new Error('Token验证失败: ' + error.message);
    }
}

/**
 * 从请求头中提取Token
 * @param {Object} req - Express请求对象
 * @returns {String|null} JWT Token
 */
function extractTokenFromHeader(req) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return null;
    }
    return authHeader.substring(7);
}

/**
 * 生成用户Token载荷
 * @param {Object} user - 用户信息
 * @returns {Object} Token载荷
 */
function createUserPayload(user) {
    return {
        userId: user.id,
        email: user.email,
        username: user.username,
        subscriptionType: user.subscription_type,
        isActive: user.is_active
    };
}

module.exports = {
    generateToken,
    verifyToken,
    extractTokenFromHeader,
    createUserPayload
};
