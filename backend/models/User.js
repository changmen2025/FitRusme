const { query, transaction } = require('../config/database');
const { hashPassword, comparePassword, validatePasswordStrength } = require('../utils/password');

class User {
    /**
     * 创建新用户
     * @param {Object} userData - 用户数据
     * @returns {Object} 创建的用户信息
     */
    static async create(userData) {
        const { username, email, password } = userData;
        
        // 验证密码强度
        const passwordValidation = validatePasswordStrength(password);
        if (!passwordValidation.isValid) {
            throw new Error('密码不符合要求: ' + passwordValidation.errors.join(', '));
        }
        
        // 检查用户名是否已存在
        const existingUser = await this.findByUsername(username);
        if (existingUser) {
            throw new Error('用户名已存在');
        }
        
        // 检查邮箱是否已存在
        const existingEmail = await this.findByEmail(email);
        if (existingEmail) {
            throw new Error('邮箱已被注册');
        }
        
        // 加密密码
        const passwordHash = await hashPassword(password);
        
        // 插入用户数据
        const sql = `
            INSERT INTO users (username, email, password_hash, subscription_type, is_active, email_verified, created_at, updated_at)
            VALUES (?, ?, ?, 'free', TRUE, FALSE, NOW(), NOW())
        `;
        
        const result = await query(sql, [username, email, passwordHash]);
        
        // 返回用户信息（不包含密码）
        return await this.findById(result.insertId);
    }
    
    /**
     * 根据ID查找用户
     * @param {Number} id - 用户ID
     * @returns {Object|null} 用户信息
     */
    static async findById(id) {
        const sql = `
            SELECT id, username, email, avatar_url, subscription_type, subscription_expires_at,
                   daily_generation_count, daily_generation_reset_date, total_generation_count,
                   is_active, email_verified, created_at, updated_at
            FROM users 
            WHERE id = ? AND is_active = TRUE
        `;
        
        const users = await query(sql, [id]);
        return users.length > 0 ? users[0] : null;
    }
    
    /**
     * 根据用户名查找用户
     * @param {String} username - 用户名
     * @returns {Object|null} 用户信息
     */
    static async findByUsername(username) {
        const sql = `
            SELECT id, username, email, password_hash, avatar_url, subscription_type, subscription_expires_at,
                   daily_generation_count, daily_generation_reset_date, total_generation_count,
                   is_active, email_verified, created_at, updated_at
            FROM users 
            WHERE username = ? AND is_active = TRUE
        `;
        
        const users = await query(sql, [username]);
        return users.length > 0 ? users[0] : null;
    }
    
    /**
     * 根据邮箱查找用户
     * @param {String} email - 邮箱
     * @returns {Object|null} 用户信息
     */
    static async findByEmail(email) {
        const sql = `
            SELECT id, username, email, password_hash, avatar_url, subscription_type, subscription_expires_at,
                   daily_generation_count, daily_generation_reset_date, total_generation_count,
                   is_active, email_verified, created_at, updated_at
            FROM users 
            WHERE email = ? AND is_active = TRUE
        `;
        
        const users = await query(sql, [email]);
        return users.length > 0 ? users[0] : null;
    }
    
    /**
     * 验证用户登录
     * @param {String} username - 用户名或邮箱
     * @param {String} password - 密码
     * @returns {Object|null} 用户信息
     */
    static async validateLogin(username, password) {
        // 支持用户名或邮箱登录
        const sql = `
            SELECT id, username, email, password_hash, avatar_url, subscription_type, subscription_expires_at,
                   daily_generation_count, daily_generation_reset_date, total_generation_count,
                   is_active, email_verified, created_at, updated_at
            FROM users 
            WHERE (username = ? OR email = ?) AND is_active = TRUE
        `;
        
        const users = await query(sql, [username, username]);
        
        if (users.length === 0) {
            return null;
        }
        
        const user = users[0];
        const isPasswordValid = await comparePassword(password, user.password_hash);
        
        if (!isPasswordValid) {
            return null;
        }
        
        // 移除密码哈希，返回用户信息
        delete user.password_hash;
        return user;
    }
    
    /**
     * 更新用户信息
     * @param {Number} id - 用户ID
     * @param {Object} updateData - 更新数据
     * @returns {Object} 更新后的用户信息
     */
    static async update(id, updateData) {
        const allowedFields = ['username', 'email', 'avatar_url', 'subscription_type', 'subscription_expires_at'];
        const updateFields = [];
        const updateValues = [];
        
        for (const [key, value] of Object.entries(updateData)) {
            if (allowedFields.includes(key) && value !== undefined) {
                updateFields.push(`${key} = ?`);
                updateValues.push(value);
            }
        }
        
        if (updateFields.length === 0) {
            throw new Error('没有有效的更新字段');
        }
        
        updateFields.push('updated_at = NOW()');
        updateValues.push(id);
        
        const sql = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;
        await query(sql, updateValues);
        
        return await this.findById(id);
    }
    
    /**
     * 更新用户密码
     * @param {Number} id - 用户ID
     * @param {String} newPassword - 新密码
     * @returns {Boolean} 更新是否成功
     */
    static async updatePassword(id, newPassword) {
        // 验证密码强度
        const passwordValidation = validatePasswordStrength(newPassword);
        if (!passwordValidation.isValid) {
            throw new Error('密码不符合要求: ' + passwordValidation.errors.join(', '));
        }
        
        // 加密新密码
        const passwordHash = await hashPassword(newPassword);
        
        const sql = 'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?';
        const result = await query(sql, [passwordHash, id]);
        
        return result.affectedRows > 0;
    }
    
    /**
     * 软删除用户（设置为非活跃状态）
     * @param {Number} id - 用户ID
     * @returns {Boolean} 删除是否成功
     */
    static async delete(id) {
        const sql = 'UPDATE users SET is_active = FALSE, updated_at = NOW() WHERE id = ?';
        const result = await query(sql, [id]);
        
        return result.affectedRows > 0;
    }
    
    /**
     * 更新用户生成次数
     * @param {Number} id - 用户ID
     * @param {Number} count - 增加次数
     * @returns {Boolean} 更新是否成功
     */
    static async updateGenerationCount(id, count = 1) {
        const sql = `
            UPDATE users 
            SET daily_generation_count = daily_generation_count + ?,
                total_generation_count = total_generation_count + ?,
                updated_at = NOW()
            WHERE id = ?
        `;
        
        const result = await query(sql, [count, count, id]);
        return result.affectedRows > 0;
    }
    
    /**
     * 重置每日生成次数
     * @param {Number} id - 用户ID
     * @returns {Boolean} 重置是否成功
     */
    static async resetDailyGenerationCount(id) {
        const sql = `
            UPDATE users 
            SET daily_generation_count = 0,
                daily_generation_reset_date = CURDATE(),
                updated_at = NOW()
            WHERE id = ?
        `;
        
        const result = await query(sql, [id]);
        return result.affectedRows > 0;
    }
}

module.exports = User;
