/**
 * BOSS求职助手 主要JavaScript功能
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
        jobTitleInput: document.getElementById('jobTitleInput'),
        companyNameInput: document.getElementById('companyNameInput'),
        clearBtn: document.getElementById('clearBtn'),
        pasteBtn: document.getElementById('pasteBtn'),
        cancelBtn: document.getElementById('cancelBtn'),
        saveBtn: document.getElementById('saveBtn'),
        
        // 加载提示
        loadingOverlay: document.getElementById('loadingOverlay')
    };
}

// 统计管理
const statsManager = {
    init: () => {
        statsManager.loadStats();
    },
    
    // 加载统计数据
    loadStats: async () => {
        try {
            const response = await fetch('http://localhost:3000/api/generate/stats');
            const result = await response.json();
            
            if (result.success) {
                statsManager.updateStats(result.data);
            } else {
                console.error('加载统计数据失败:', result.message);
                statsManager.showFallbackStats();
            }
        } catch (error) {
            console.error('加载统计数据失败:', error);
            statsManager.showFallbackStats();
        }
    },
    
    // 更新统计显示
    updateStats: (data) => {
        const resumeCountElement = document.getElementById('resumeCount');
        const coverLetterCountElement = document.getElementById('coverLetterCount');
        
        if (resumeCountElement) {
            statsManager.animateNumber(resumeCountElement, data.resumeCount);
        }
        
        if (coverLetterCountElement) {
            statsManager.animateNumber(coverLetterCountElement, data.coverLetterCount);
        }
    },
    
    // 显示备用统计（当API失败时）
    showFallbackStats: () => {
        const resumeCountElement = document.getElementById('resumeCount');
        const coverLetterCountElement = document.getElementById('coverLetterCount');
        
        if (resumeCountElement) {
            resumeCountElement.textContent = '--';
        }
        
        if (coverLetterCountElement) {
            coverLetterCountElement.textContent = '--';
        }
    },
    
    // 数字动画效果
    animateNumber: (element, targetNumber) => {
        const startNumber = 0;
        const duration = 1000; // 1秒
        const startTime = performance.now();
        
        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // 使用缓动函数
            const easeOutQuart = 1 - Math.pow(1 - progress, 4);
            const currentNumber = Math.floor(startNumber + (targetNumber - startNumber) * easeOutQuart);
            
            element.textContent = currentNumber.toLocaleString();
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                element.textContent = targetNumber.toLocaleString();
            }
        };
        
        requestAnimationFrame(animate);
    }
};

// 工具函数
const utils = {
    loadingProgressInterval: null,
    loadingStepInterval: null,
    
    // 显示加载提示（新版精美UI）
    showLoading: (text = '正在处理中...', type = 'resume') => {
        if (!elements.loadingOverlay) return;
        
        // 更新标题和副标题
        const loadingTitle = elements.loadingOverlay.querySelector('.loading-title');
        const loadingSubtitle = elements.loadingOverlay.querySelector('.loading-subtitle');
        if (loadingTitle) {
            loadingTitle.textContent = text;
        }
        if (loadingSubtitle) {
            const duration = type === 'coverLetter' ? '10-20 秒' : '30-60 秒';
            loadingSubtitle.textContent = `这可能需要 ${duration}，请稍候...`;
        }
        
        // 根据类型更新步骤文案
        utils.updateLoadingSteps(type);
        
        // 显示overlay
        elements.loadingOverlay.classList.remove('hidden');
        elements.loadingOverlay.classList.add('show');
        
        // 启动进度动画
        utils.startLoadingProgress();
        
        // 启动步骤切换动画
        utils.startLoadingSteps();
    },
    
    // 更新加载步骤文案
    updateLoadingSteps: (type) => {
        const steps = elements.loadingOverlay.querySelectorAll('.step-item');
        if (steps.length < 3) return;
        
        if (type === 'coverLetter') {
            // 求职话术的步骤
            const stepTexts = steps[0].querySelector('.step-text');
            const stepIcon1 = steps[0].querySelector('.step-icon i');
            if (stepTexts) stepTexts.textContent = '解析岗位信息';
            if (stepIcon1) {
                stepIcon1.className = 'fas fa-search';
            }
            
            const stepTexts2 = steps[1].querySelector('.step-text');
            const stepIcon2 = steps[1].querySelector('.step-icon i');
            if (stepTexts2) stepTexts2.textContent = 'AI 智能匹配';
            if (stepIcon2) {
                stepIcon2.className = 'fas fa-brain';
            }
            
            const stepTexts3 = steps[2].querySelector('.step-text');
            const stepIcon3 = steps[2].querySelector('.step-icon i');
            if (stepTexts3) stepTexts3.textContent = '话术文案生成';
            if (stepIcon3) {
                stepIcon3.className = 'fas fa-comment-dots';
            }
        } else {
            // 简历优化的步骤
            const stepTexts = steps[0].querySelector('.step-text');
            const stepIcon1 = steps[0].querySelector('.step-icon i');
            if (stepTexts) stepTexts.textContent = '解析简历内容';
            if (stepIcon1) {
                stepIcon1.className = 'fas fa-file-upload';
            }
            
            const stepTexts2 = steps[1].querySelector('.step-text');
            const stepIcon2 = steps[1].querySelector('.step-icon i');
            if (stepTexts2) stepTexts2.textContent = 'AI 智能分析';
            if (stepIcon2) {
                stepIcon2.className = 'fas fa-brain';
            }
            
            const stepTexts3 = steps[2].querySelector('.step-text');
            const stepIcon3 = steps[2].querySelector('.step-icon i');
            if (stepTexts3) stepTexts3.textContent = '优化建议生成';
            if (stepIcon3) {
                stepIcon3.className = 'fas fa-magic';
            }
        }
    },
    
    // 隐藏加载提示
    hideLoading: () => {
        if (!elements.loadingOverlay) return;
        
        // 清除计时器
        if (utils.loadingProgressInterval) {
            clearInterval(utils.loadingProgressInterval);
            utils.loadingProgressInterval = null;
        }
        if (utils.loadingStepInterval) {
            clearInterval(utils.loadingStepInterval);
            utils.loadingStepInterval = null;
        }
        
        // 重置进度
        const progressFill = elements.loadingOverlay.querySelector('.progress-fill');
        const progressText = elements.loadingOverlay.querySelector('.progress-text');
        if (progressFill) progressFill.style.width = '0%';
        if (progressText) progressText.textContent = '0%';
        
        // 重置步骤
        const steps = elements.loadingOverlay.querySelectorAll('.step-item');
        steps.forEach((step, index) => {
            step.classList.remove('active', 'completed');
            if (index === 0) step.classList.add('active');
        });
        
        // 隐藏overlay
        elements.loadingOverlay.classList.remove('show');
        setTimeout(() => {
            elements.loadingOverlay.classList.add('hidden');
        }, 300);
    },
    
    // 启动进度条动画
    startLoadingProgress: () => {
        const progressFill = elements.loadingOverlay.querySelector('.progress-fill');
        const progressText = elements.loadingOverlay.querySelector('.progress-text');
        
        if (!progressFill || !progressText) return;
        
        let progress = 0;
        const maxProgress = 95; // 最多到95%，等真正完成后再到100%
        const duration = 50000; // 50秒
        const interval = 100; // 每100ms更新一次
        const increment = (maxProgress / duration) * interval;
        
        utils.loadingProgressInterval = setInterval(() => {
            progress += increment;
            if (progress >= maxProgress) {
                progress = maxProgress;
                clearInterval(utils.loadingProgressInterval);
            }
            
            progressFill.style.width = `${progress}%`;
            progressText.textContent = `${Math.round(progress)}%`;
        }, interval);
    },
    
    // 启动步骤切换动画
    startLoadingSteps: () => {
        const steps = elements.loadingOverlay.querySelectorAll('.step-item');
        if (steps.length === 0) return;
        
        let currentStep = 0;
        
        utils.loadingStepInterval = setInterval(() => {
            if (currentStep < steps.length) {
                // 标记当前步骤为完成
                steps[currentStep].classList.remove('active');
                steps[currentStep].classList.add('completed');
                
                // 激活下一步
                currentStep++;
                if (currentStep < steps.length) {
                    steps[currentStep].classList.add('active');
                }
            }
        }, 15000); // 每15秒切换一个步骤
    },
    
    // 完成加载（进度到100%）
    completeLoading: () => {
        const progressFill = elements.loadingOverlay.querySelector('.progress-fill');
        const progressText = elements.loadingOverlay.querySelector('.progress-text');
        const steps = elements.loadingOverlay.querySelectorAll('.step-item');
        
        if (progressFill) progressFill.style.width = '100%';
        if (progressText) progressText.textContent = '100%';
        
        // 所有步骤标记为完成
        steps.forEach(step => {
            step.classList.remove('active');
            step.classList.add('completed');
        });
        
        // 1秒后隐藏
        setTimeout(() => {
            utils.hideLoading();
        }, 1000);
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
            // 未登录状态，显示登录按钮
            userManager.showLoggedOutState();
        }
    },
    
    showLoggedInState: (user) => {
        // 隐藏登录按钮，显示用户信息
        const loginSection = document.getElementById('loginSection');
        const userSection = document.getElementById('userSection');
        const mobileLoginSection = document.getElementById('mobileLoginSection');
        const mobileUserSection = document.getElementById('mobileUserSection');
        
        console.log('显示登录状态，用户信息:', user);
        console.log('userSection元素:', userSection);
        
        if (loginSection) {
            loginSection.classList.add('hidden');
            console.log('隐藏登录按钮');
        }
        
        if (userSection) {
            userSection.classList.remove('hidden');
            console.log('显示用户信息区域');
            const userName = document.getElementById('userName');
            const userAvatar = document.getElementById('userAvatar');
            const userTrigger = document.getElementById('userTrigger');
            
            console.log('userName元素:', userName);
            console.log('userAvatar元素:', userAvatar);
            console.log('userTrigger元素:', userTrigger);
            
            if (userName) {
                const displayText = user.username ? `${user.username} (ID: ${user.id})` : '用户';
                userName.textContent = displayText;
                console.log('设置用户名:', displayText);
                // 强制显示用户名
                userName.style.display = 'inline';
                userName.style.visibility = 'visible';
                userName.style.opacity = '1';
            }
            
            if (userAvatar) {
                console.log('用户头像元素存在');
                // 强制显示用户头像
                userAvatar.style.display = 'flex';
                userAvatar.style.visibility = 'visible';
                userAvatar.style.opacity = '1';
            }
        }
        
        if (mobileLoginSection) mobileLoginSection.classList.add('hidden');
        if (mobileUserSection) {
            mobileUserSection.classList.remove('hidden');
            const mobileUserName = mobileUserSection.querySelector('.mobile-user-name');
            if (mobileUserName) {
                const displayText = user.username ? `${user.username} (ID: ${user.id})` : '用户';
                mobileUserName.textContent = displayText;
            }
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
    
    // 切换下拉菜单显示状态
    toggleDropdown: () => {
        const userTrigger = document.getElementById('userTrigger');
        const userDropdownMenu = document.getElementById('userDropdownMenu');
        
        if (userTrigger && userDropdownMenu) {
            const isOpen = userDropdownMenu.classList.contains('show');
            
            if (isOpen) {
                userManager.closeDropdown();
            } else {
                userManager.openDropdown();
            }
        }
    },
    
    // 打开下拉菜单
    openDropdown: () => {
        const userTrigger = document.getElementById('userTrigger');
        const userDropdownMenu = document.getElementById('userDropdownMenu');
        
        if (userTrigger && userDropdownMenu) {
            userTrigger.classList.add('active');
            userDropdownMenu.classList.add('show');
        }
    },
    
    // 关闭下拉菜单
    closeDropdown: () => {
        const userTrigger = document.getElementById('userTrigger');
        const userDropdownMenu = document.getElementById('userDropdownMenu');
        
        if (userTrigger && userDropdownMenu) {
            userTrigger.classList.remove('active');
            userDropdownMenu.classList.remove('show');
        }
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
        
        // 绑定用户下拉菜单事件
        const userTrigger = document.getElementById('userTrigger');
        const userDropdownMenu = document.getElementById('userDropdownMenu');
        
        if (userTrigger && userDropdownMenu) {
            // 点击用户触发器切换下拉菜单
            userTrigger.addEventListener('click', (e) => {
                e.stopPropagation();
                userManager.toggleDropdown();
            });
            
            // 点击其他地方关闭下拉菜单
            document.addEventListener('click', (e) => {
                if (!userTrigger.contains(e.target) && !userDropdownMenu.contains(e.target)) {
                    userManager.closeDropdown();
                }
            });
            
            // 阻止下拉菜单内部点击事件冒泡
            userDropdownMenu.addEventListener('click', (e) => {
                e.stopPropagation();
            });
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
            <span class="upload-icon">🧑‍💼</span>
            已选择: ${file.name} (${fileSize})
            
        `;
        
        utils.showNotification('简历文件上传成功', 'success');
    }
};

// 模态框管理
const modalManager = {
    init: () => {
        // JD文本输入占位符点击事件
        if (elements.jdTextarea) {
            elements.jdTextarea.addEventListener('click', modalManager.openModal);
            elements.jdTextarea.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    modalManager.openModal();
                }
            });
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
        
        if (elements.pasteBtn) {
            elements.pasteBtn.addEventListener('click', modalManager.pasteContent);
        }
        
        if (elements.cancelBtn) {
            elements.cancelBtn.addEventListener('click', modalManager.closeModal);
        }
        
        if (elements.saveBtn) {
            elements.saveBtn.addEventListener('click', modalManager.saveContent);
        }
        
        if (elements.previewTextarea) {
            elements.previewTextarea.addEventListener('input', modalManager.handleTextareaInput);
            elements.previewTextarea.addEventListener('scroll', modalManager.handleTextareaScroll);
        }
    },
    
    openModal: () => {
        // 获取当前占位符中显示的内容
        const currentContent = elements.jdTextarea.dataset.content || '';
        elements.previewTextarea.value = currentContent;
        elements.jdPreviewModal.classList.add('show');
        document.body.style.overflow = 'hidden';
        
        // 自动聚焦到文本区域并确保滚动位置正确
        setTimeout(() => {
            elements.previewTextarea.focus();
            // 多次强制设置滚动位置
            elements.previewTextarea.scrollTop = 0;
            elements.previewTextarea.scrollTo(0, 0);
            elements.previewTextarea.style.scrollTop = '0px';
            
            // 使用requestAnimationFrame确保DOM完全渲染
            requestAnimationFrame(() => {
                elements.previewTextarea.scrollTop = 0;
                elements.previewTextarea.scrollTo(0, 0);
            });
            
            // 再次确保滚动位置
            setTimeout(() => {
                elements.previewTextarea.scrollTop = 0;
                elements.previewTextarea.scrollTo(0, 0);
            }, 50);
        }, 250);
    },
    
    closeModal: () => {
        elements.jdPreviewModal.classList.remove('show');
        document.body.style.overflow = '';
    },
    
    clearContent: () => {
        elements.previewTextarea.value = '';
        elements.jobTitleInput.value = '';
        elements.companyNameInput.value = '';
    },
    
    saveContent: () => {
        const content = elements.previewTextarea.value;
        const jobTitle = elements.jobTitleInput.value;
        const companyName = elements.companyNameInput.value;
        
        // 保存目标岗位名称和目标公司名称到全局变量
        window.savedJobTitle = jobTitle;
        window.savedCompanyName = companyName;
        
        // 更新占位符显示
        if (content.trim().length > 0) {
            elements.jdTextarea.dataset.content = content;
            elements.jdTextarea.classList.add('has-content');
            
            // 更新占位符文本显示
            const placeholderText = elements.jdTextarea.querySelector('.placeholder-text');
            if (placeholderText) {
                // 显示内容预览（前50个字符）
                const preview = content.length > 50 ? content.substring(0, 50) + '...' : content;
                placeholderText.textContent = preview;
            }
        } else {
            elements.jdTextarea.dataset.content = '';
            elements.jdTextarea.classList.remove('has-content');
            
            const placeholderText = elements.jdTextarea.querySelector('.placeholder-text');
            if (placeholderText) {
                placeholderText.textContent = '点击这里粘贴岗位描述...';
            }
        }
        
        modalManager.closeModal();
        utils.showNotification('内容已保存', 'success');
    },
    
    pasteContent: async () => {
        try {
            const text = await navigator.clipboard.readText();
            elements.previewTextarea.value = text;
            
            // 粘贴后强制滚动到顶部，确保能看到开头的内容
            setTimeout(() => {
                // 多次强制设置滚动位置
                elements.previewTextarea.scrollTop = 0;
                elements.previewTextarea.scrollTo(0, 0);
                elements.previewTextarea.style.scrollTop = '0px';
                elements.previewTextarea.focus();
                
                // 使用requestAnimationFrame确保DOM完全渲染
                requestAnimationFrame(() => {
                    elements.previewTextarea.scrollTop = 0;
                    elements.previewTextarea.scrollTo(0, 0);
                });
                
                // 再次确保滚动位置
                setTimeout(() => {
                    elements.previewTextarea.scrollTop = 0;
                    elements.previewTextarea.scrollTo(0, 0);
                }, 50);
            }, 200);
            
            utils.showNotification('内容已粘贴', 'success');
        } catch (error) {
            console.error('粘贴失败:', error);
            utils.showNotification('粘贴失败，请手动输入', 'error');
        }
    },
    
    handleTextareaInput: () => {
        // 处理文本区域输入
        const textarea = elements.previewTextarea;
        
        // 如果文本区域有内容且滚动位置不在顶部，确保能看到开头
        if (textarea.value.length > 0 && textarea.scrollTop > 50) {
            // 如果用户滚动到很下面的位置，自动滚动到顶部
            setTimeout(() => {
                textarea.scrollTop = 0;
            }, 100);
        }
    },
    
    handleTextareaScroll: () => {
        // 处理文本区域滚动事件
        const textarea = elements.previewTextarea;
        
        // 确保滚动到顶部时内容完全可见
        if (textarea.scrollTop < 10) {
            // 如果滚动位置接近顶部，强制设置为0
            textarea.scrollTop = 0;
            textarea.scrollTo(0, 0);
        }
    }
};

// 进度管理（已简化，不再显示分步流程）
const progressManager = {
    // 空实现，保留接口兼容性
};

// 生成功能管理
const generationManager = {
    init: () => {
        if (elements.generateCoverLetterBtn) {
            elements.generateCoverLetterBtn.addEventListener('click', () => generationManager.generateCoverLetter());
        }
        
        if (elements.generateResumeBtn) {
            elements.generateResumeBtn.addEventListener('click', () => generationManager.handleGenerateResume());
        }
    },
    
    // 处理生成超级简历
    handleGenerateResume: async () => {
        // 检查用户登录状态
        if (!generationManager.checkLoginStatus()) {
            generationManager.showLoginPrompt('resume');
            return;
        }

        // 检查是否有简历文件
        if (!elements.resumeInput || !elements.resumeInput.files || elements.resumeInput.files.length === 0) {
            utils.showNotification('请先上传您的简历', 'error');
            return;
        }

        // 检查是否有JD内容
        const jdContent = elements.jdTextarea?.dataset?.content || '';
        if (!jdContent.trim()) {
            utils.showNotification('请先输入或上传岗位描述', 'error');
            return;
        }

        // 显示加载状态
        utils.showLoading('正在解析简历，请稍候...');

        try {
            // 读取简历文件
            const resumeFile = elements.resumeInput.files[0];

            // 调用后端API解析简历
            const structuredResume = await generationManager.parseResumeWithAPI(resumeFile, jdContent);

            // 保存数据到localStorage
            localStorage.setItem('currentResume', JSON.stringify(structuredResume));
            localStorage.setItem('currentJD', jdContent);
            localStorage.setItem('jobTitle', window.savedJobTitle || '');
            localStorage.setItem('companyName', window.savedCompanyName || '');

            utils.hideLoading();
            utils.showNotification('简历解析成功！', 'success');

            // 延迟跳转，让用户看到成功提示
            setTimeout(() => {
                window.location.href = 'resume-editor.html';
            }, 500);

        } catch (error) {
            console.error('生成简历失败:', error);
            utils.hideLoading();
            utils.showNotification(error.message || '生成简历失败，请重试', 'error');
        }
    },

    // 调用后端API解析简历
    parseResumeWithAPI: async (resumeFile, jdContent) => {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('请先登录');
        }

        // 创建FormData
        const formData = new FormData();
        formData.append('resumeFile', resumeFile);
        formData.append('jdContent', jdContent);

        // 调用后端API
        const response = await fetch('http://localhost:3000/api/generate/parse-resume', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.message || '简历解析失败');
        }

        return result.data;
    },

    // 显示超级简历开发中提示
    showResumeDevelopmentMessage: () => {
        utils.showNotification('已记录点击，拼命开发中！敬请期待～', 'info');
    },
    
    // 检查用户登录状态
    checkLoginStatus: () => {
        const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
        const userData = localStorage.getItem('user');
        const token = localStorage.getItem('token');
        
        return isLoggedIn && userData && token;
    },
    
    // 显示登录提示
    showLoginPrompt: (actionType) => {
        const actionText = actionType === 'coverLetter' ? '生成求职话术' : '生成超级简历';
        
        // 创建确认对话框
        const confirmDialog = document.createElement('div');
        confirmDialog.className = 'login-prompt-modal';
        confirmDialog.innerHTML = `
            <div class="login-prompt-content">
                <div class="login-prompt-header">
                    <div class="login-prompt-icon">🔐</div>
                    <h3 class="login-prompt-title">需要登录才能${actionText}</h3>
                    <p class="login-prompt-description">
                        登录后可以保存您的生成记录，享受更多个性化服务
                    </p>
                </div>
                <div class="login-prompt-actions">
                    <button class="btn btn-outline" id="cancelLoginBtn">稍后再说</button>
                    <button class="btn btn-primary" id="goToLoginBtn">去登录</button>
                </div>
            </div>
        `;
        
        // 添加样式
        confirmDialog.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 5000;
            animation: fadeIn 0.3s ease;
        `;
        
        const content = confirmDialog.querySelector('.login-prompt-content');
        content.style.cssText = `
            background: white;
            border-radius: 12px;
            padding: 2rem;
            max-width: 400px;
            width: 90%;
            text-align: center;
            animation: slideUp 0.3s ease;
        `;
        
        const header = confirmDialog.querySelector('.login-prompt-header');
        header.style.cssText = `
            margin-bottom: 1.5rem;
        `;
        
        const icon = confirmDialog.querySelector('.login-prompt-icon');
        icon.style.cssText = `
            font-size: 3rem;
            margin-bottom: 1rem;
        `;
        
        const title = confirmDialog.querySelector('.login-prompt-title');
        title.style.cssText = `
            font-size: 1.25rem;
            font-weight: 600;
            color: #1f2937;
            margin-bottom: 0.5rem;
        `;
        
        const description = confirmDialog.querySelector('.login-prompt-description');
        description.style.cssText = `
            color: #6b7280;
            font-size: 0.875rem;
            line-height: 1.5;
        `;
        
        const actions = confirmDialog.querySelector('.login-prompt-actions');
        actions.style.cssText = `
            display: flex;
            gap: 0.75rem;
            justify-content: center;
        `;
        
        // 添加CSS动画
        const style = document.createElement('style');
        style.textContent = `
            @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            @keyframes slideUp {
                from { transform: translateY(20px); opacity: 0; }
                to { transform: translateY(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
        
        document.body.appendChild(confirmDialog);
        
        // 绑定事件
        const cancelBtn = confirmDialog.querySelector('#cancelLoginBtn');
        const goToLoginBtn = confirmDialog.querySelector('#goToLoginBtn');
        
        cancelBtn.addEventListener('click', () => {
            document.body.removeChild(confirmDialog);
            document.head.removeChild(style);
        });
        
        goToLoginBtn.addEventListener('click', () => {
            // 保存当前表单数据
            generationManager.saveFormData();
            // 跳转到登录页
            window.location.href = 'login.html';
        });
        
        // 点击背景关闭
        confirmDialog.addEventListener('click', (e) => {
            if (e.target === confirmDialog) {
                document.body.removeChild(confirmDialog);
                document.head.removeChild(style);
            }
        });
    },
    
    // 保存表单数据到localStorage
    saveFormData: () => {
        const formData = {
            jdText: elements.jdTextarea ? elements.jdTextarea.dataset.content || '' : '',
            jdFile: elements.jdFileInput ? {
                name: elements.jdFileInput.files[0]?.name || '',
                size: elements.jdFileInput.files[0]?.size || 0,
                type: elements.jdFileInput.files[0]?.type || '',
                lastModified: elements.jdFileInput.files[0]?.lastModified || 0
            } : null,
            resumeFile: elements.resumeInput ? {
                name: elements.resumeInput.files[0]?.name || '',
                size: elements.resumeInput.files[0]?.size || 0,
                type: elements.resumeInput.files[0]?.type || '',
                lastModified: elements.resumeInput.files[0]?.lastModified || 0
            } : null,
            activeTab: elements.jdTextTab && elements.jdTextTab.classList.contains('active') ? 'text' : 'file',
            timestamp: Date.now()
        };
        
        localStorage.setItem('pendingFormData', JSON.stringify(formData));
        console.log('表单数据已保存:', formData);
    },
    
    // 从localStorage恢复表单数据
    restoreFormData: () => {
        const savedData = localStorage.getItem('pendingFormData');
        if (!savedData) return;
        
        try {
            const formData = JSON.parse(savedData);
            
            // 恢复JD文本内容
            if (formData.jdText && elements.jdTextarea) {
                elements.jdTextarea.dataset.content = formData.jdText;
                elements.jdTextarea.classList.add('has-content');
                
                // 更新占位符文本显示
                const placeholderText = elements.jdTextarea.querySelector('.placeholder-text');
                if (placeholderText) {
                    const preview = formData.jdText.length > 50 ? formData.jdText.substring(0, 50) + '...' : formData.jdText;
                    placeholderText.textContent = preview;
                }
            }
            
            // 恢复标签页状态
            if (formData.activeTab && formData.activeTab === 'file') {
                tabManager.switchTab('file');
            }
            
            // 恢复文件信息显示（注意：由于安全限制，无法直接恢复文件对象）
            if (formData.jdFile && formData.jdFile.name && elements.jdFileBtn) {
                const fileSize = utils.formatFileSize(formData.jdFile.size);
                elements.jdFileBtn.innerHTML = `
                    <span class="upload-icon">📄</span>
                    已选择: ${formData.jdFile.name} (${fileSize})
                `;
            }
            
            if (formData.resumeFile && formData.resumeFile.name && elements.resumeBtn) {
                const fileSize = utils.formatFileSize(formData.resumeFile.size);
                elements.resumeBtn.innerHTML = `
                    <span class="upload-icon">🧑‍💼</span>
                    已选择: ${formData.resumeFile.name} (${fileSize})
                `;
            }
            
            // 显示恢复提示
            utils.showNotification('已恢复您之前填写的内容', 'success');
            
            // 清除保存的数据
            localStorage.removeItem('pendingFormData');
            
        } catch (error) {
            console.error('恢复表单数据失败:', error);
            localStorage.removeItem('pendingFormData');
        }
    },
    
    validateInputs: () => {
        const jdContent = elements.jdTextarea ? elements.jdTextarea.dataset.content || '' : '';
        const jdFile = elements.jdFileInput ? elements.jdFileInput.files[0] : null;
        const resumeFile = elements.resumeInput ? elements.resumeInput.files[0] : null;
        
        if (!jdContent.trim() && !jdFile) {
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
        
        // 检查登录状态
        if (!generationManager.checkLoginStatus()) {
            generationManager.showLoginPrompt('coverLetter');
            return;
        }
        
        if (!generationManager.validateInputs()) return;
        
        isProcessing = true;
        const originalText = elements.generateCoverLetterBtn.innerHTML;
        
        try {
            // 更新按钮状态
            elements.generateCoverLetterBtn.innerHTML = `
                ⏳ 正在生成求职话术...
                
            `;
            elements.generateCoverLetterBtn.disabled = true;
            
            // 显示精美的加载动画（求职话术专用）
            utils.showLoading('AI 正在为您生成求职话术', 'coverLetter');
            
            // 准备请求数据
            const formData = new FormData();
            
            // 添加JD文本
            const jdText = elements.jdTextarea ? elements.jdTextarea.dataset.content || '' : '';
            if (jdText.trim()) {
                formData.append('jdText', jdText.trim());
            }
            
            // 添加目标岗位名称和目标公司名称
            const jobTitle = elements.jobTitleInput ? elements.jobTitleInput.value.trim() : '';
            const companyName = elements.companyNameInput ? elements.companyNameInput.value.trim() : '';
            
            if (jobTitle) {
                formData.append('jobTitle', jobTitle);
            }
            if (companyName) {
                formData.append('companyName', companyName);
            }
            
            // 添加JD文件
            const jdFile = elements.jdFileInput ? elements.jdFileInput.files[0] : null;
            if (jdFile) {
                formData.append('jdFile', jdFile);
            }
            
            // 添加简历文件
            const resumeFile = elements.resumeInput ? elements.resumeInput.files[0] : null;
            if (resumeFile) {
                formData.append('resumeFile', resumeFile);
            }
            
            // 获取用户token
            const token = localStorage.getItem('token');
            if (!token) {
                throw new Error('用户未登录');
            }
            
            // 调用后端API
            const response = await fetch('http://localhost:3000/api/generate/cover-letter', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });
            
            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.message || '生成失败');
            }
            
            if (result.success) {
                // 完成加载动画
                utils.completeLoading();
                
                // 延迟显示结果，让完成动画播放完
                setTimeout(() => {
                    generationManager.showCoverLetterResult(result.data);
                    utils.showNotification('求职话术生成完成！', 'success');
                }, 1000);
            } else {
                throw new Error(result.message || '生成失败');
            }
            
        } catch (error) {
            console.error('生成求职话术失败:', error);
            
            // 显示详细的错误信息
            let errorMessage = '生成失败，请重试';
            if (error.message) {
                errorMessage = error.message;
            } else if (error.response) {
                errorMessage = error.response.data?.message || '服务器错误';
            }
            
            // 在控制台显示完整错误信息
            console.error('完整错误信息:', {
                message: error.message,
                response: error.response?.data,
                status: error.response?.status,
                stack: error.stack
            });
            
            utils.showNotification(errorMessage, 'error');
        } finally {
            // 恢复按钮状态
            elements.generateCoverLetterBtn.innerHTML = originalText;
            elements.generateCoverLetterBtn.disabled = false;
            utils.hideLoading();
            isProcessing = false;
        }
    },
    
    // 显示生成的话术结果
    showCoverLetterResult: (data) => {
        // 创建结果弹窗
        const resultModal = document.createElement('div');
        resultModal.className = 'cover-letter-result-modal';
        resultModal.innerHTML = `
            <div class="result-modal-content">
                <div class="result-modal-header">
                    <h3 class="result-modal-title">🎯 生成的求职话术</h3>
                    <button id="closeResultBtn" class="result-modal-close">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                
                <div class="result-modal-body">
                    <div class="result-stats">
                        <span class="stat-item">
                            <i class="fas fa-file-text"></i>
                            字数: ${data.wordCount}
                        </span>
                        <span class="stat-item">
                            <i class="fas fa-clock"></i>
                            生成时间: ${new Date(data.generatedAt).toLocaleString()}
                        </span>
                    </div>
                    
                    <div class="result-content">
                        <textarea 
                            id="coverLetterText" 
                            class="result-textarea"
                            readonly
                        >${data.coverLetter}</textarea>
                    </div>
                    
                    <div class="result-actions">
                        <button id="copyResultBtn" class="btn btn-outline">
                            <i class="fas fa-copy"></i>
                            复制话术
                        </button>
                        <button id="saveResultBtn" class="btn btn-primary">
                            <i class="fas fa-save"></i>
                            保存
                        </button>
                        <button id="regenerateBtn" class="btn btn-secondary">
                            <i class="fas fa-redo"></i>
                            重新生成
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        // 添加样式
        resultModal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 6000;
            animation: fadeIn 0.3s ease;
        `;
        
        const content = resultModal.querySelector('.result-modal-content');
        content.style.cssText = `
            background: white;
            border-radius: 12px;
            max-width: 800px;
            width: 90%;
            max-height: 90vh;
            overflow-y: auto;
            animation: slideUp 0.3s ease;
        `;
        
        const header = resultModal.querySelector('.result-modal-header');
        header.style.cssText = `
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 1.5rem;
            border-bottom: 1px solid #e5e7eb;
        `;
        
        const title = resultModal.querySelector('.result-modal-title');
        title.style.cssText = `
            font-size: 1.25rem;
            font-weight: 600;
            color: #1f2937;
            margin: 0;
        `;
        
        const closeBtn = resultModal.querySelector('.result-modal-close');
        closeBtn.style.cssText = `
            background: none;
            border: none;
            font-size: 1.25rem;
            color: #6b7280;
            cursor: pointer;
            padding: 0.5rem;
            border-radius: 0.375rem;
            transition: background-color 0.2s;
        `;
        
        const body = resultModal.querySelector('.result-modal-body');
        body.style.cssText = `
            padding: 1.5rem;
        `;
        
        const stats = resultModal.querySelector('.result-stats');
        stats.style.cssText = `
            display: flex;
            gap: 1rem;
            margin-bottom: 1rem;
            padding: 0.75rem;
            background: #f9fafb;
            border-radius: 0.5rem;
        `;
        
        const statItems = resultModal.querySelectorAll('.stat-item');
        statItems.forEach(item => {
            item.style.cssText = `
                display: flex;
                align-items: center;
                gap: 0.5rem;
                font-size: 0.875rem;
                color: #6b7280;
            `;
        });
        
        const textarea = resultModal.querySelector('.result-textarea');
        textarea.style.cssText = `
            width: 100%;
            min-height: 200px;
            padding: 1rem;
            border: 1px solid #d1d5db;
            border-radius: 0.5rem;
            font-size: 0.875rem;
            line-height: 1.6;
            resize: vertical;
            background: #fafafa;
        `;
        
        const actions = resultModal.querySelector('.result-actions');
        actions.style.cssText = `
            display: flex;
            gap: 0.75rem;
            margin-top: 1rem;
            justify-content: center;
        `;
        
        const buttons = resultModal.querySelectorAll('.result-actions .btn');
        buttons.forEach(btn => {
            btn.style.cssText = `
                padding: 0.75rem 1.5rem;
                border-radius: 0.5rem;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s;
                display: flex;
                align-items: center;
                gap: 0.5rem;
            `;
        });
        
        // 添加按钮样式
        const copyBtn = resultModal.querySelector('#copyResultBtn');
        copyBtn.style.cssText += `
            background: #f3f4f6;
            border: 1px solid #d1d5db;
            color: #374151;
        `;
        
        const saveBtn = resultModal.querySelector('#saveResultBtn');
        saveBtn.style.cssText += `
            background: #3b82f6;
            border: 1px solid #3b82f6;
            color: white;
        `;
        
        const regenBtn = resultModal.querySelector('#regenerateBtn');
        regenBtn.style.cssText += `
            background: #6b7280;
            border: 1px solid #6b7280;
            color: white;
        `;
        
        document.body.appendChild(resultModal);
        
        // 绑定事件
        closeBtn.addEventListener('click', () => {
            document.body.removeChild(resultModal);
        });
        
        copyBtn.addEventListener('click', () => {
            const text = textarea.value;
            navigator.clipboard.writeText(text).then(() => {
                utils.showNotification('话术已复制到剪贴板', 'success');
            }).catch(() => {
                // 降级方案
                textarea.select();
                document.execCommand('copy');
                utils.showNotification('话术已复制到剪贴板', 'success');
            });
        });
        
        saveBtn.addEventListener('click', () => {
            // 关闭结果弹窗
            document.body.removeChild(resultModal);
            // 跳转到历史记录页面
            window.location.href = 'history.html';
        });
        
        regenBtn.addEventListener('click', () => {
            document.body.removeChild(resultModal);
            generationManager.generateCoverLetter();
        });
        
        // 点击背景关闭
        resultModal.addEventListener('click', (e) => {
            if (e.target === resultModal) {
                document.body.removeChild(resultModal);
            }
        });
        
        // ESC键关闭
        const handleEsc = (e) => {
            if (e.key === 'Escape') {
                document.body.removeChild(resultModal);
                document.removeEventListener('keydown', handleEsc);
            }
        };
        document.addEventListener('keydown', handleEsc);
    },
    
    // 上传简历到"我的简历"
    uploadResumeToMyResumes: async (file) => {
        try {
            const formData = new FormData();
            const resumeName = file.name.replace(/\.[^/.]+$/, ''); // 去掉文件扩展名
            
            formData.append('name', resumeName);
            formData.append('file', file);
            
            const token = localStorage.getItem('token');
            const response = await fetch('http://localhost:3000/api/resume/upload', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });
            
            if (response.ok) {
                const result = await response.json();
                console.log('简历已保存到"我的简历"', result.resume);
                return result.resume.id;
            } else {
                console.warn('保存简历到"我的简历"失败，将使用临时上传');
                return null;
            }
        } catch (error) {
            console.error('上传简历到"我的简历"失败:', error);
            return null;
        }
    },
    
    generateResume: async () => {
        if (isProcessing) return;
        
        // 检查登录状态
        if (!generationManager.checkLoginStatus()) {
            generationManager.showLoginPrompt('resume');
            return;
        }
        
        if (!generationManager.validateInputs()) return;
        
        isProcessing = true;
        const originalText = elements.generateResumeBtn.innerHTML;
        
        try {
            // 更新按钮状态
            elements.generateResumeBtn.innerHTML = `
                ⏳ 正在生成超级简历...
                
            `;
            elements.generateResumeBtn.disabled = true;
            
            // 准备请求数据
            const formData = new FormData();
            
            // 添加JD内容
            const jdContent = elements.jdTextarea.dataset.content || '';
            if (jdContent.trim()) {
                formData.append('jdText', jdContent);
            }
            
            // 添加目标岗位名称和目标公司名称
            if (window.savedJobTitle) {
                formData.append('jobTitle', window.savedJobTitle);
            }
            if (window.savedCompanyName) {
                formData.append('companyName', window.savedCompanyName);
            }
            
            // 添加JD文件
            if (elements.jdFileInput && elements.jdFileInput.files.length > 0) {
                formData.append('jdFile', elements.jdFileInput.files[0]);
            }
            
            // 添加简历文件
            let resumeId = null;
            if (elements.resumeInput && elements.resumeInput.files.length > 0) {
                // 先上传简历到"我的简历"
                resumeId = await generationManager.uploadResumeToMyResumes(elements.resumeInput.files[0]);
                if (resumeId) {
                    formData.append('resumeId', resumeId);
                } else {
                    // 如果上传失败，仍然使用文件上传
                    formData.append('resumeFile', elements.resumeInput.files[0]);
                }
            }
            
            // 跳转到history.html并显示生成中状态
            generationManager.redirectToHistoryWithGeneratingStatus();
            
            // 调用API
            const token = localStorage.getItem('token');
            const response = await fetch('http://localhost:3000/api/resume/', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });
            
            const result = await response.json();
            
            if (result.success) {
                // 生成成功，设置完成状态并刷新历史记录
                localStorage.setItem('resumeGenerationCompleted', 'true');
                localStorage.setItem('completedResumeId', result.data.id);
                localStorage.removeItem('isGeneratingResume');
                localStorage.removeItem('generatingStartTime');
                
                // 刷新页面以显示完成状态
                window.location.reload();
            } else {
                throw new Error(result.message || '生成失败');
            }
            
        } catch (error) {
            console.error('生成超级简历失败:', error);
            let errorMessage = '生成失败，请重试';
            
            if (error.message.includes('请先登录')) {
                errorMessage = '请先登录';
                generationManager.showLoginPrompt('resume');
            } else if (error.message.includes('请提供')) {
                errorMessage = error.message;
            } else if (error.message.includes('文件类型不支持')) {
                errorMessage = error.message;
            } else if (error.message.includes('文件大小超过')) {
                errorMessage = error.message;
            }
            
            utils.showNotification(errorMessage, 'error');
            
            // 恢复按钮状态
            elements.generateResumeBtn.innerHTML = originalText;
            elements.generateResumeBtn.disabled = false;
            isProcessing = false;
        }
    },
    
    // 跳转到history.html并显示生成中状态
    redirectToHistoryWithGeneratingStatus: () => {
        // 设置生成中状态标记
        localStorage.setItem('isGeneratingResume', 'true');
        localStorage.setItem('generatingStartTime', Date.now().toString());
        
        // 跳转到history.html
        window.location.href = 'history.html';
    },
    
    // 显示简历生成结果
    showResumeResult: (data) => {
        // 创建结果模态框
        const resultModal = document.createElement('div');
        resultModal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
        resultModal.innerHTML = `
            <div class="bg-white rounded-lg p-6 w-[90vw] h-[90vh] max-w-6xl mx-4 flex flex-col">
                <div class="flex justify-between items-center mb-4">
                    <h3 class="text-xl font-semibold text-gray-800">优化后的简历</h3>
                    <button class="text-gray-500 hover:text-gray-700 close-result-btn">
                        <span class="text-xl">×</span>
                    </button>
                </div>
                
                <div class="flex-1 overflow-hidden flex flex-col">
                    <!-- 优化亮点 -->
                    <div class="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                        <h4 class="font-semibold text-blue-800 mb-2">优化亮点</h4>
                        <p class="text-blue-700 text-sm">${data.highlights}</p>
                    </div>
                    
                    <!-- 统计信息 -->
                    <div class="flex space-x-4 mb-4">
                        <div class="bg-green-50 border border-green-200 rounded-lg p-3 flex-1">
                            <div class="text-green-800 font-semibold">原始长度</div>
                            <div class="text-green-600">${data.originalLength} 字符</div>
                        </div>
                        <div class="bg-purple-50 border border-purple-200 rounded-lg p-3 flex-1">
                            <div class="text-purple-800 font-semibold">优化后长度</div>
                            <div class="text-purple-600">${data.optimizedLength} 字符</div>
                        </div>
                        <div class="bg-orange-50 border border-orange-200 rounded-lg p-3 flex-1">
                            <div class="text-orange-800 font-semibold">提升比例</div>
                            <div class="text-orange-600">${data.improvementRatio}%</div>
                        </div>
                    </div>
                    
                    <!-- 简历内容 -->
                    <div class="flex-1 overflow-hidden">
                        <textarea 
                            class="w-full h-full px-4 py-3 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none resize-none text-sm font-mono"
                            readonly
                        >${data.optimizedResume}</textarea>
                    </div>
                </div>
                
                <div class="flex justify-between items-center mt-4 pt-4 border-t border-gray-200">
                    <div class="text-sm text-gray-500">
                        生成时间: ${new Date(data.generatedAt).toLocaleString()}
                    </div>
                    <div class="space-x-3">
                        <button class="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors copy-resume-btn">
                            复制简历
                        </button>
                        <button class="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
                            下载PDF
                        </button>
                        <button class="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors">
                            下载Word
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(resultModal);
        
        // 绑定事件
        resultModal.querySelector('.close-result-btn').addEventListener('click', () => {
            document.body.removeChild(resultModal);
        });
        
        resultModal.addEventListener('click', (e) => {
            if (e.target === resultModal) {
                document.body.removeChild(resultModal);
            }
        });
        
        // 复制功能
        resultModal.querySelector('.copy-resume-btn').addEventListener('click', () => {
            const textarea = resultModal.querySelector('textarea');
            textarea.select();
            document.execCommand('copy');
            utils.showNotification('简历内容已复制到剪贴板', 'success');
        });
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
            statsManager.init();
            
            // 恢复表单数据（如果用户刚登录回来）
            generationManager.restoreFormData();
            
            console.log('BOSS求职助手 应用初始化完成');
            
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
window.BOSS求职助手 = {
    utils,
    languageManager,
    modalManager,
    generationManager,
    currentLang: () => currentLang
};
