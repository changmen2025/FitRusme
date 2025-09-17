/**
 * FitResume 主要JavaScript功能
 * 包含语言切换、文件上传、表单交互、模态框等功能
 */

// 全局变量
let currentLang = 'zh';
let isProcessing = false;

// DOM元素引用 - 延迟初始化
let elements = {};

// 初始化DOM元素引用
function initElements() {
    elements = {
        // 移动端菜单
        mobileMenuBtn: document.querySelector('.mobile-menu-btn'),
        mobileMenu: document.querySelector('.mobile-menu'),
        
        // 标签页
        jdTextTab: document.getElementById('jdTextTab'),
        jdFileTab: document.getElementById('jdFileTab'),
        jdTextContent: document.getElementById('jdTextContent'),
        jdFileContent: document.getElementById('jdFileContent'),
        
        // 输入框
        jdTextarea: document.getElementById('jdTextarea'),
        previewBtn: document.getElementById('previewBtn'),
        
        // 文件上传
        jdFileBtn: document.getElementById('jdFileBtn'),
        jdFileInput: document.getElementById('jdFileInput'),
        resumeBtn: document.getElementById('resumeBtn'),
        resumeInput: document.getElementById('resumeInput'),
        
        // 生成按钮
        generateCoverLetterBtn: document.getElementById('generateCoverLetterBtn'),
        generateResumeBtn: document.getElementById('generateResumeBtn'),
        
        // 模态框
        jdPreviewModal: document.getElementById('jdPreviewModal'),
        closePreviewBtn: document.getElementById('closePreviewBtn'),
        previewTextarea: document.getElementById('previewTextarea'),
        charCount: document.getElementById('charCount'),
        clearBtn: document.getElementById('clearBtn'),
        saveBtn: document.getElementById('saveBtn'),
        
        // 加载提示
        loadingOverlay: document.getElementById('loadingOverlay')
    };
}

// 工具函数
const utils = {
    // 显示加载提示
    showLoading: (text = '正在处理中...') => {
        if (!elements.loadingOverlay) return;
        const loadingText = elements.loadingOverlay.querySelector('.loading-text');
        if (loadingText) {
            loadingText.innerHTML = `
                ${text}
                
            `;
        }
        elements.loadingOverlay.classList.remove('hidden');
        elements.loadingOverlay.classList.add('show');
    },
    
    // 隐藏加载提示
    hideLoading: () => {
        if (!elements.loadingOverlay) return;
        elements.loadingOverlay.classList.remove('show');
        setTimeout(() => {
            elements.loadingOverlay.classList.add('hidden');
        }, 300);
    },
    
    // 显示通知
    showNotification: (message, type = 'info') => {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <span class="notification-icon">${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</span>
                <span class="notification-message">${message}</span>
            </div>
        `;
        
        // 添加样式
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 0.5rem;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
            z-index: 4000;
            transform: translateX(100%);
            transition: transform 0.3s ease;
        `;
        
        document.body.appendChild(notification);
        
        // 显示动画
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);
        
        // 自动隐藏
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    },
    
    // 验证文件类型
    validateFileType: (file, allowedTypes) => {
        const fileExtension = file.name.split('.').pop().toLowerCase();
        return allowedTypes.includes(fileExtension);
    },
    
    // 验证文件大小
    validateFileSize: (file, maxSizeMB) => {
        const maxSizeBytes = maxSizeMB * 1024 * 1024;
        return file.size <= maxSizeBytes;
    },
    
    // 格式化文件大小
    formatFileSize: (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
};

// 语言切换功能
const languageManager = {
    init: () => {
        // 语言切换功能已移除
    },
    
    switchLanguage: () => {
        currentLang = currentLang === 'zh' ? 'en' : 'zh';
        
        // 更新页面语言属性
        document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : 'en';
        document.documentElement.classList.toggle('lang-en', currentLang === 'en');
        
        // 更新所有语言元素
        const zhElements = document.querySelectorAll('.lang-zh');
        const enElements = document.querySelectorAll('.lang-en');
        
        zhElements.forEach(el => {
            el.classList.toggle('hidden', currentLang === 'en');
        });
        
        enElements.forEach(el => {
            el.classList.toggle('hidden', currentLang === 'zh');
        });
        
        // 更新输入框占位符
        
        // 保存语言偏好
        localStorage.setItem('preferredLanguage', currentLang);
    },
    
    updatePlaceholders: () => {
        const textareas = document.querySelectorAll('[data-placeholder-zh][data-placeholder-en]');
        textareas.forEach(textarea => {
            const placeholder = currentLang === 'zh' 
                ? textarea.getAttribute('data-placeholder-zh')
                : textarea.getAttribute('data-placeholder-en');
            textarea.placeholder = placeholder;
        });
    },
    
    loadSavedLanguage: () => {
        const savedLang = localStorage.getItem('preferredLanguage');
        if (savedLang && (savedLang === 'zh' || savedLang === 'en')) {
            currentLang = savedLang;
        }
    }
};

// 用户状态管理
const userManager = {
    init: () => {
        userManager.checkLoginStatus();
        userManager.bindEvents();
    },
    
    checkLoginStatus: () => {
        const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
        const userData = localStorage.getItem('user');
        const token = localStorage.getItem('token');
        
        if (isLoggedIn && userData && token) {
            try {
                const user = JSON.parse(userData);
                userManager.showLoggedInState(user);
            } catch (error) {
                console.error('解析用户数据失败:', error);
                userManager.showLoggedOutState();
            }
        } else {
            userManager.showLoggedOutState();
        }
    },
    
    showLoggedInState: (user) => {
        // 隐藏登录按钮，显示用户信息
        const loginSection = document.getElementById('loginSection');
        const userSection = document.getElementById('userSection');
        const mobileLoginSection = document.getElementById('mobileLoginSection');
        const mobileUserSection = document.getElementById('mobileUserSection');
        
        if (loginSection) loginSection.classList.add('hidden');
        if (userSection) {
            userSection.classList.remove('hidden');
            const userName = document.getElementById('userName');
            if (userName) userName.textContent = user.username || '用户';
        }
        
        if (mobileLoginSection) mobileLoginSection.classList.add('hidden');
        if (mobileUserSection) {
            mobileUserSection.classList.remove('hidden');
            const mobileUserName = mobileUserSection.querySelector('.mobile-user-name');
            if (mobileUserName) mobileUserName.textContent = user.username || '用户';
        }
    },
    
    showLoggedOutState: () => {
        // 显示登录按钮，隐藏用户信息
        const loginSection = document.getElementById('loginSection');
        const userSection = document.getElementById('userSection');
        const mobileLoginSection = document.getElementById('mobileLoginSection');
        const mobileUserSection = document.getElementById('mobileUserSection');
        
        if (loginSection) loginSection.classList.remove('hidden');
        if (userSection) userSection.classList.add('hidden');
        
        if (mobileLoginSection) mobileLoginSection.classList.remove('hidden');
        if (mobileUserSection) mobileUserSection.classList.add('hidden');
    },
    
    logout: () => {
        // 清除本地存储的用户数据
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        localStorage.removeItem('isLoggedIn');
        
        // 显示未登录状态
        userManager.showLoggedOutState();
        
        // 显示退出成功提示
        userManager.showLogoutMessage();
    },
    
    showLogoutMessage: () => {
        // 创建退出成功提示
        const message = document.createElement('div');
        message.className = 'logout-message';
        message.innerHTML = `
            <div class="logout-message-content">
                <i class="fas fa-check-circle"></i>
                <span>已成功退出登录</span>
            </div>
        `;
        
        // 添加样式
        message.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background-color: #10b981;
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            z-index: 1000;
            animation: slideInRight 0.3s ease-out;
        `;
        
        document.body.appendChild(message);
        
        // 3秒后自动移除
        setTimeout(() => {
            message.style.animation = 'slideOutRight 0.3s ease-in';
            setTimeout(() => {
                if (message.parentNode) {
                    message.parentNode.removeChild(message);
                }
            }, 300);
        }, 3000);
    },
    
    bindEvents: () => {
        // 绑定退出按钮事件
        const logoutBtn = document.getElementById('logoutBtn');
        const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
        
        if (logoutBtn) {
            logoutBtn.addEventListener('click', userManager.logout);
        }
        
        if (mobileLogoutBtn) {
            mobileLogoutBtn.addEventListener('click', userManager.logout);
        }
        
        // 绑定登录按钮事件
        const loginBtn = document.querySelector('#loginSection .nav-btn-primary');
        if (loginBtn) {
            loginBtn.addEventListener('click', () => {
                window.location.href = 'login.html';
            });
        }
        
        const mobileLoginBtn = document.querySelector('#mobileLoginSection .mobile-nav-btn');
        if (mobileLoginBtn) {
            mobileLoginBtn.addEventListener('click', () => {
                window.location.href = 'login.html';
            });
        }
    }
};

// 移动端菜单管理
const mobileMenuManager = {
    init: () => {
        if (elements.mobileMenuBtn && elements.mobileMenu) {
            elements.mobileMenuBtn.addEventListener('click', mobileMenuManager.toggleMenu);
            
            // 点击外部关闭菜单
            document.addEventListener('click', (e) => {
                if (!elements.mobileMenu.contains(e.target) && 
                    !elements.mobileMenuBtn.contains(e.target)) {
                    mobileMenuManager.closeMenu();
                }
            });
        }
    },
    
    toggleMenu: () => {
        elements.mobileMenu.style.display = elements.mobileMenu.style.display === 'none' ? 'flex' : 'none';
    },
    
    closeMenu: () => {
        elements.mobileMenu.style.display = 'none';
    }
};

// 标签页管理
const tabManager = {
    init: () => {
        if (elements.jdTextTab && elements.jdFileTab) {
            elements.jdTextTab.addEventListener('click', () => tabManager.switchTab('text'));
            elements.jdFileTab.addEventListener('click', () => tabManager.switchTab('file'));
        }
    },
    
    switchTab: (tabType) => {
        if (tabType === 'text') {
            elements.jdTextTab.className = 'tab-btn active';
            elements.jdFileTab.className = 'tab-btn';
            elements.jdTextContent.classList.add('active');
            elements.jdFileContent.classList.remove('active');
        } else {
            elements.jdFileTab.className = 'tab-btn active';
            elements.jdTextTab.className = 'tab-btn';
            elements.jdFileContent.classList.add('active');
            elements.jdTextContent.classList.remove('active');
        }
    }
};

// 文件上传管理
const fileUploadManager = {
    init: () => {
        // JD文件上传
        if (elements.jdFileBtn && elements.jdFileInput) {
            elements.jdFileBtn.addEventListener('click', () => elements.jdFileInput.click());
            elements.jdFileInput.addEventListener('change', (e) => fileUploadManager.handleJDFileUpload(e));
        }
        
        // 简历文件上传
        if (elements.resumeBtn && elements.resumeInput) {
            elements.resumeBtn.addEventListener('click', () => elements.resumeInput.click());
            elements.resumeInput.addEventListener('change', (e) => fileUploadManager.handleResumeUpload(e));
        }
    },
    
    handleJDFileUpload: (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        // 验证文件类型
        const allowedTypes = ['pdf', 'doc', 'docx', 'txt'];
        if (!utils.validateFileType(file, allowedTypes)) {
            utils.showNotification('请选择PDF、DOC、DOCX或TXT格式的文件', 'error');
            return;
        }
        
        // 验证文件大小 (10MB)
        if (!utils.validateFileSize(file, 10)) {
            utils.showNotification('文件大小不能超过10MB', 'error');
            return;
        }
        
        // 更新按钮显示
        const fileSize = utils.formatFileSize(file.size);
        elements.jdFileBtn.innerHTML = `
            <span class="upload-icon">📄</span>
            已选择: ${file.name} (${fileSize})
            
        `;
        
        utils.showNotification('JD文件上传成功', 'success');
    },
    
    handleResumeUpload: (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        // 验证文件类型
        const allowedTypes = ['pdf', 'doc', 'docx'];
        if (!utils.validateFileType(file, allowedTypes)) {
            utils.showNotification('请选择PDF、DOC或DOCX格式的简历文件', 'error');
            return;
        }
        
        // 验证文件大小 (10MB)
        if (!utils.validateFileSize(file, 10)) {
            utils.showNotification('文件大小不能超过10MB', 'error');
            return;
        }
        
        // 更新按钮显示
        const fileSize = utils.formatFileSize(file.size);
        elements.resumeBtn.innerHTML = `
            <span class="upload-icon">👤</span>
            已选择: ${file.name} (${fileSize})
            
        `;
        
        utils.showNotification('简历文件上传成功', 'success');
    }
};

// 模态框管理
const modalManager = {
    init: () => {
        // 预览按钮显示/隐藏
        if (elements.jdTextarea && elements.previewBtn) {
            elements.jdTextarea.addEventListener('input', modalManager.handleTextareaInput);
        }
        
        // 模态框事件
        if (elements.previewBtn) {
            elements.previewBtn.addEventListener('click', modalManager.openModal);
        }
        
        if (elements.closePreviewBtn) {
            elements.closePreviewBtn.addEventListener('click', modalManager.closeModal);
        }
        
        if (elements.jdPreviewModal) {
            elements.jdPreviewModal.addEventListener('click', (e) => {
                if (e.target === elements.jdPreviewModal) {
                    modalManager.closeModal();
                }
            });
        }
        
        if (elements.clearBtn) {
            elements.clearBtn.addEventListener('click', modalManager.clearContent);
        }
        
        if (elements.saveBtn) {
            elements.saveBtn.addEventListener('click', modalManager.saveContent);
        }
        
        if (elements.previewTextarea) {
            elements.previewTextarea.addEventListener('input', modalManager.updateCharCount);
        }
    },
    
    handleTextareaInput: () => {
        if (elements.jdTextarea.value.trim().length > 0) {
            elements.previewBtn.style.display = 'block';
        } else {
            elements.previewBtn.style.display = 'none';
        }
    },
    
    openModal: () => {
        elements.previewTextarea.value = elements.jdTextarea.value;
        modalManager.updateCharCount();
        elements.jdPreviewModal.classList.add('show');
        document.body.style.overflow = 'hidden';
    },
    
    closeModal: () => {
        elements.jdPreviewModal.classList.remove('show');
        document.body.style.overflow = '';
    },
    
    clearContent: () => {
        elements.previewTextarea.value = '';
        modalManager.updateCharCount();
    },
    
    saveContent: () => {
        elements.jdTextarea.value = elements.previewTextarea.value;
        modalManager.closeModal();
        utils.showNotification('内容已保存', 'success');
    },
    
    updateCharCount: () => {
        if (elements.charCount) {
            elements.charCount.textContent = elements.previewTextarea.value.length;
        }
    }
};

// 生成功能管理
const generationManager = {
    init: () => {
        if (elements.generateCoverLetterBtn) {
            elements.generateCoverLetterBtn.addEventListener('click', () => generationManager.generateCoverLetter());
        }
        
        if (elements.generateResumeBtn) {
            elements.generateResumeBtn.addEventListener('click', () => generationManager.generateResume());
        }
    },
    
    validateInputs: () => {
        const jdContent = elements.jdTextarea.value.trim();
        const jdFile = elements.jdFileInput.files[0];
        const resumeFile = elements.resumeInput.files[0];
        
        if (!jdContent && !jdFile) {
            utils.showNotification('请先输入岗位描述或上传JD文件', 'error');
            return false;
        }
        
        if (!resumeFile) {
            utils.showNotification('请先上传简历文件', 'error');
            return false;
        }
        
        return true;
    },
    
    generateCoverLetter: async () => {
        if (isProcessing) return;
        
        if (!generationManager.validateInputs()) return;
        
        isProcessing = true;
        const originalText = elements.generateCoverLetterBtn.innerHTML;
        
        try {
            // 更新按钮状态
            elements.generateCoverLetterBtn.innerHTML = `
                ⏳ 正在生成求职话术...
                
            `;
            elements.generateCoverLetterBtn.disabled = true;
            
            utils.showLoading('正在生成求职话术...');
            
            // 模拟API调用
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            // 模拟成功
            utils.showNotification('求职话术生成完成！', 'success');
            
        } catch (error) {
            console.error('生成求职话术失败:', error);
            utils.showNotification('生成失败，请重试', 'error');
        } finally {
            // 恢复按钮状态
            elements.generateCoverLetterBtn.innerHTML = originalText;
            elements.generateCoverLetterBtn.disabled = false;
            utils.hideLoading();
            isProcessing = false;
        }
    },
    
    generateResume: async () => {
        if (isProcessing) return;
        
        if (!generationManager.validateInputs()) return;
        
        isProcessing = true;
        const originalText = elements.generateResumeBtn.innerHTML;
        
        try {
            // 更新按钮状态
            elements.generateResumeBtn.innerHTML = `
                ⏳ 正在生成超级简历...
                
            `;
            elements.generateResumeBtn.disabled = true;
            
            utils.showLoading('正在生成超级简历...');
            
            // 模拟API调用
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            // 模拟成功
            utils.showNotification('超级简历生成完成！', 'success');
            
        } catch (error) {
            console.error('生成超级简历失败:', error);
            utils.showNotification('生成失败，请重试', 'error');
        } finally {
            // 恢复按钮状态
            elements.generateResumeBtn.innerHTML = originalText;
            elements.generateResumeBtn.disabled = false;
            utils.hideLoading();
            isProcessing = false;
        }
    }
};

// 键盘快捷键管理
const keyboardManager = {
    init: () => {
        document.addEventListener('keydown', keyboardManager.handleKeydown);
    },
    
    handleKeydown: (e) => {
        // ESC键关闭模态框
        if (e.key === 'Escape' && elements.jdPreviewModal.classList.contains('show')) {
            modalManager.closeModal();
        }
        
        // Ctrl/Cmd + Enter 生成简历
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            if (!isProcessing) {
                generationManager.generateResume();
            }
        }
        
        // Ctrl/Cmd + Shift + Enter 生成求职话术
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Enter') {
            e.preventDefault();
            if (!isProcessing) {
                generationManager.generateCoverLetter();
            }
        }
    }
};

// 性能优化
const performanceManager = {
    init: () => {
        // 图片懒加载
        performanceManager.lazyLoadImages();
        
        // 防抖处理
        performanceManager.debounceInputs();
    },
    
    lazyLoadImages: () => {
        const images = document.querySelectorAll('img[data-src]');
        const imageObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.src = img.dataset.src;
                    img.removeAttribute('data-src');
                    imageObserver.unobserve(img);
                }
            });
        });
        
        images.forEach(img => imageObserver.observe(img));
    },
    
    debounceInputs: () => {
        let timeout;
        const debounce = (func, delay) => {
            return (...args) => {
                clearTimeout(timeout);
                timeout = setTimeout(() => func.apply(this, args), delay);
            };
        };
        
        // 对文本输入进行防抖处理
        if (elements.jdTextarea) {
            elements.jdTextarea.addEventListener('input', debounce(modalManager.handleTextareaInput, 300));
        }
    }
};

// 初始化应用
const app = {
    init: () => {
        // 等待DOM加载完成
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', app.init);
            return;
        }
        
        try {
            // 首先初始化DOM元素引用
            initElements();
            
            // 初始化各个模块
            mobileMenuManager.init();
            tabManager.init();
            fileUploadManager.init();
            modalManager.init();
            generationManager.init();
            keyboardManager.init();
            performanceManager.init();
            
            console.log('FitResume 应用初始化完成');
            
        } catch (error) {
            console.error('应用初始化失败:', error);
        }
    }
};

// 启动应用
app.init();

// 初始化用户状态管理
userManager.init();

// 导出到全局作用域（用于调试）
window.FitResume = {
    utils,
    languageManager,
    modalManager,
    generationManager,
    currentLang: () => currentLang
};
