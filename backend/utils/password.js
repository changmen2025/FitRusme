const bcrypt = require('bcryptjs');
require('dotenv').config({ path: './config.env' });

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS) || 12;

/**
 * 加密密码
 * @param {String} password - 原始密码
 * @returns {String} 加密后的密码
 */
async function hashPassword(password) {
    try {
        const salt = await bcrypt.genSalt(BCRYPT_ROUNDS);
        return await bcrypt.hash(password, salt);
    } catch (error) {
        throw new Error('密码加密失败: ' + error.message);
    }
}

/**
 * 验证密码
 * @param {String} password - 原始密码
 * @param {String} hashedPassword - 加密后的密码
 * @returns {Boolean} 密码是否正确
 */
async function comparePassword(password, hashedPassword) {
    try {
        return await bcrypt.compare(password, hashedPassword);
    } catch (error) {
        throw new Error('密码验证失败: ' + error.message);
    }
}

/**
 * 验证密码强度
 * @param {String} password - 密码
 * @returns {Object} 验证结果
 */
function validatePasswordStrength(password) {
    const errors = [];
    
    if (password.length < 6) {
        errors.push('密码长度至少6位');
    }
    
    if (!/(?=.*[a-zA-Z])/.test(password)) {
        errors.push('密码必须包含字母');
    }
    
    if (!/(?=.*\d)/.test(password)) {
        errors.push('密码必须包含数字');
    }
    
    return {
        isValid: errors.length === 0,
        errors: errors
    };
}

module.exports = {
    hashPassword,
    comparePassword,
    validatePasswordStrength
};
