const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { generateToken, createUserPayload } = require('../utils/jwt');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

/**
 * 用户注册
 * POST /api/auth/register
 */
router.post('/register', [
    body('username')
        .isLength({ min: 3, max: 50 })
        .withMessage('用户名长度必须在3-50个字符之间')
        .matches(/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/)
        .withMessage('用户名只能包含字母、数字、下划线和中文'),
    body('email')
        .isEmail()
        .withMessage('请输入有效的邮箱地址')
        .normalizeEmail(),
    body('password')
        .isLength({ min: 6 })
        .withMessage('密码长度至少6位')
        .matches(/(?=.*[a-zA-Z])(?=.*\d)/)
        .withMessage('密码必须包含字母和数字')
], async (req, res) => {
    try {
        // 验证输入数据
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: '输入数据验证失败',
                errors: errors.array()
            });
        }
        
        const { username, email, password } = req.body;
        
        // 创建用户
        const user = await User.create({
            username,
            email,
            password
        });
        
        // 生成JWT Token
        const tokenPayload = createUserPayload(user);
        const token = generateToken(tokenPayload);
        
        res.status(201).json({
            success: true,
            message: '注册成功',
            data: {
                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    subscriptionType: user.subscription_type,
                    isActive: user.is_active
                },
                token: token
            }
        });
        
    } catch (error) {
        console.error('注册错误:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});

/**
 * 用户登录
 * POST /api/auth/login
 */
router.post('/login', [
    body('username')
        .notEmpty()
        .withMessage('用户名不能为空'),
    body('password')
        .notEmpty()
        .withMessage('密码不能为空')
], async (req, res) => {
    try {
        // 验证输入数据
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: '输入数据验证失败',
                errors: errors.array()
            });
        }
        
        const { username, password } = req.body;
        
        // 验证用户登录
        const user = await User.validateLogin(username, password);
        
        if (!user) {
            return res.status(401).json({
                success: false,
                message: '用户名或密码错误'
            });
        }
        
        // 生成JWT Token
        const tokenPayload = createUserPayload(user);
        const token = generateToken(tokenPayload);
        
        res.json({
            success: true,
            message: '登录成功',
            data: {
                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    subscriptionType: user.subscription_type,
                    isActive: user.is_active
                },
                token: token
            }
        });
        
    } catch (error) {
        console.error('登录错误:', error);
        res.status(500).json({
            success: false,
            message: '登录失败，请稍后重试'
        });
    }
});

/**
 * 获取当前用户信息
 * GET /api/auth/me
 */
router.get('/me', authenticateToken, async (req, res) => {
    try {
        res.json({
            success: true,
            data: {
                user: {
                    id: req.user.id,
                    username: req.user.username,
                    email: req.user.email,
                    avatarUrl: req.user.avatar_url,
                    subscriptionType: req.user.subscription_type,
                    subscriptionExpiresAt: req.user.subscription_expires_at,
                    dailyGenerationCount: req.user.daily_generation_count,
                    totalGenerationCount: req.user.total_generation_count,
                    isActive: req.user.is_active,
                    emailVerified: req.user.email_verified,
                    createdAt: req.user.created_at
                }
            }
        });
    } catch (error) {
        console.error('获取用户信息错误:', error);
        res.status(500).json({
            success: false,
            message: '获取用户信息失败'
        });
    }
});

/**
 * 更新用户信息
 * PUT /api/auth/profile
 */
router.put('/profile', [
    authenticateToken,
    body('username')
        .optional()
        .isLength({ min: 3, max: 50 })
        .withMessage('用户名长度必须在3-50个字符之间')
        .matches(/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/)
        .withMessage('用户名只能包含字母、数字、下划线和中文'),
    body('email')
        .optional()
        .isEmail()
        .withMessage('请输入有效的邮箱地址')
        .normalizeEmail()
], async (req, res) => {
    try {
        // 验证输入数据
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: '输入数据验证失败',
                errors: errors.array()
            });
        }
        
        const updateData = {};
        
        // 只更新提供的字段
        if (req.body.username) {
            // 检查用户名是否已被其他用户使用
            const existingUser = await User.findByUsername(req.body.username);
            if (existingUser && existingUser.id !== req.user.id) {
                return res.status(400).json({
                    success: false,
                    message: '用户名已被使用'
                });
            }
            updateData.username = req.body.username;
        }
        
        if (req.body.email) {
            // 检查邮箱是否已被其他用户使用
            const existingUser = await User.findByEmail(req.body.email);
            if (existingUser && existingUser.id !== req.user.id) {
                return res.status(400).json({
                    success: false,
                    message: '邮箱已被使用'
                });
            }
            updateData.email = req.body.email;
        }
        
        if (req.body.avatarUrl) {
            updateData.avatar_url = req.body.avatarUrl;
        }
        
        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                success: false,
                message: '没有提供有效的更新数据'
            });
        }
        
        // 更新用户信息
        const updatedUser = await User.update(req.user.id, updateData);
        
        res.json({
            success: true,
            message: '用户信息更新成功',
            data: {
                user: {
                    id: updatedUser.id,
                    username: updatedUser.username,
                    email: updatedUser.email,
                    avatarUrl: updatedUser.avatar_url,
                    subscriptionType: updatedUser.subscription_type,
                    subscriptionExpiresAt: updatedUser.subscription_expires_at,
                    dailyGenerationCount: updatedUser.daily_generation_count,
                    totalGenerationCount: updatedUser.total_generation_count,
                    isActive: updatedUser.is_active,
                    emailVerified: updatedUser.email_verified,
                    updatedAt: updatedUser.updated_at
                }
            }
        });
        
    } catch (error) {
        console.error('更新用户信息错误:', error);
        res.status(500).json({
            success: false,
            message: '更新用户信息失败'
        });
    }
});

/**
 * 修改密码
 * PUT /api/auth/password
 */
router.put('/password', [
    authenticateToken,
    body('currentPassword')
        .notEmpty()
        .withMessage('当前密码不能为空'),
    body('newPassword')
        .isLength({ min: 6 })
        .withMessage('新密码长度至少6位')
        .matches(/(?=.*[a-zA-Z])(?=.*\d)/)
        .withMessage('新密码必须包含字母和数字')
], async (req, res) => {
    try {
        // 验证输入数据
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: '输入数据验证失败',
                errors: errors.array()
            });
        }
        
        const { currentPassword, newPassword } = req.body;
        
        // 验证当前密码
        const userWithPassword = await User.findByUsername(req.user.username);
        const { comparePassword } = require('../utils/password');
        
        const isCurrentPasswordValid = await comparePassword(currentPassword, userWithPassword.password_hash);
        if (!isCurrentPasswordValid) {
            return res.status(400).json({
                success: false,
                message: '当前密码错误'
            });
        }
        
        // 更新密码
        const success = await User.updatePassword(req.user.id, newPassword);
        
        if (success) {
            res.json({
                success: true,
                message: '密码修改成功'
            });
        } else {
            res.status(500).json({
                success: false,
                message: '密码修改失败'
            });
        }
        
    } catch (error) {
        console.error('修改密码错误:', error);
        res.status(500).json({
            success: false,
            message: error.message || '密码修改失败'
        });
    }
});

/**
 * 用户退出登录
 * POST /api/auth/logout
 */
router.post('/logout', authenticateToken, async (req, res) => {
    try {
        // 在实际应用中，这里可以将Token加入黑名单
        // 目前JWT是无状态的，所以只需要返回成功响应
        
        res.json({
            success: true,
            message: '退出登录成功'
        });
        
    } catch (error) {
        console.error('退出登录错误:', error);
        res.status(500).json({
            success: false,
            message: '退出登录失败'
        });
    }
});

/**
 * 删除用户账户
 * DELETE /api/auth/account
 */
router.delete('/account', [
    authenticateToken,
    body('password')
        .notEmpty()
        .withMessage('密码不能为空')
], async (req, res) => {
    try {
        // 验证输入数据
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: '输入数据验证失败',
                errors: errors.array()
            });
        }
        
        const { password } = req.body;
        
        // 验证密码
        const userWithPassword = await User.findByUsername(req.user.username);
        const { comparePassword } = require('../utils/password');
        
        const isPasswordValid = await comparePassword(password, userWithPassword.password_hash);
        if (!isPasswordValid) {
            return res.status(400).json({
                success: false,
                message: '密码错误'
            });
        }
        
        // 软删除用户账户
        const success = await User.delete(req.user.id);
        
        if (success) {
            res.json({
                success: true,
                message: '账户删除成功'
            });
        } else {
            res.status(500).json({
                success: false,
                message: '账户删除失败'
            });
        }
        
    } catch (error) {
        console.error('删除账户错误:', error);
        res.status(500).json({
            success: false,
            message: '删除账户失败'
        });
    }
});

module.exports = router;
