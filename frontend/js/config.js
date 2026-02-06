/**
 * API 配置
 * 开发环境(localhost:8080)使用完整后端地址，生产环境(Docker/Nginx)使用相对路径
 */
const API_BASE = (typeof window !== 'undefined' && 
    window.location.hostname === 'localhost' && 
    window.location.port === '8080') ? 'http://localhost:3000' : '';
