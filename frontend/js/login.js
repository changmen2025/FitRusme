// Login Page JavaScript

// 移动端菜单切换
function initMobileMenu() {
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const mobileMenu = document.querySelector('.mobile-menu');
    
    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener('click', () => {
            mobileMenu.classList.toggle('active');
        });
        
        // 点击菜单外部关闭菜单
        document.addEventListener('click', (e) => {
            if (!mobileMenuBtn.contains(e.target) && !mobileMenu.contains(e.target)) {
                mobileMenu.classList.remove('active');
            }
        });
    }
}

// 登录方式切换
function initLoginTabs() {
    const qrLoginTab = document.getElementById('qrLoginTab');
    const passwordLoginTab = document.getElementById('passwordLoginTab');
    const qrLoginSection = document.getElementById('qrLoginSection');
    const passwordLoginSection = document.getElementById('passwordLoginSection');
    
    if (qrLoginTab && passwordLoginTab && qrLoginSection && passwordLoginSection) {
        qrLoginTab.addEventListener('click', () => {
            // 切换标签样式
            qrLoginTab.classList.add('bg-white', 'text-purple-600', 'shadow-sm');
            qrLoginTab.classList.remove('text-gray-600');
            passwordLoginTab.classList.remove('bg-white', 'text-purple-600', 'shadow-sm');
            passwordLoginTab.classList.add('text-gray-600');
            
            // 切换内容显示
            qrLoginSection.classList.remove('hidden');
            passwordLoginSection.classList.add('hidden');
        });
        
        passwordLoginTab.addEventListener('click', () => {
            // 切换标签样式
            passwordLoginTab.classList.add('bg-white', 'text-purple-600', 'shadow-sm');
            passwordLoginTab.classList.remove('text-gray-600');
            qrLoginTab.classList.remove('bg-white', 'text-purple-600', 'shadow-sm');
            qrLoginTab.classList.add('text-gray-600');
            
            // 切换内容显示
            passwordLoginSection.classList.remove('hidden');
            qrLoginSection.classList.add('hidden');
        });
    }
}

// 模拟二维码生成
function generateQRCode() {
    const qrContainer = document.getElementById('qrCodeContainer');
    const refreshBtn = document.getElementById('refreshQrBtn');
    
    // 显示加载状态
    qrContainer.innerHTML = `
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
        <p class="text-sm text-gray-500">
            正在生成二维码...
            
        </p>
    `;
    
    refreshBtn.disabled = true;
    refreshBtn.innerHTML = `
        <i class="fas fa-spinner fa-spin mr-2"></i>
        生成中...
        
    `;
    
    // 模拟生成过程
    setTimeout(() => {
        // 生成模拟二维码
        qrContainer.innerHTML = `
            <div class="bg-white p-4 rounded-lg shadow-lg">
                <div class="w-40 h-40 bg-black rounded grid grid-cols-8 gap-1">
                    ${Array.from({length: 64}, () => 
                        `<div class="bg-white rounded-sm"></div>`
                    ).join('')}
                </div>
                <p class="text-xs text-gray-500 mt-2">
                    微信扫码登录
                    
                </p>
            </div>
        `;
        
        refreshBtn.disabled = false;
        refreshBtn.innerHTML = `
            <i class="fas fa-sync-alt mr-2"></i>
            刷新二维码
            
        `;
        
        // 开始模拟扫码检测
        startQRCodeDetection();
    }, 2000);
}

// 模拟扫码检测
function startQRCodeDetection() {
    let attempts = 0;
    const maxAttempts = 10;
    
    const checkInterval = setInterval(() => {
        attempts++;
        
        // 模拟随机扫码成功
        if (Math.random() < 0.1 || attempts >= maxAttempts) {
            clearInterval(checkInterval);
            simulateLoginSuccess();
        }
    }, 3000);
}

// 模拟登录成功
function simulateLoginSuccess() {
    const loginStatus = document.getElementById('loginStatus');
    const qrContainer = document.getElementById('qrCodeContainer');
    
    // 显示成功状态
    loginStatus.classList.remove('hidden');
    qrContainer.innerHTML = `
        <div class="text-center">
            <div class="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <i class="fas fa-check text-2xl text-white"></i>
            </div>
            <p class="text-sm text-green-600 font-medium">
                登录成功！
                
            </p>
        </div>
    `;
    
    // 2秒后跳转到首页
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 2000);
}

// 刷新二维码
function refreshQRCode() {
    generateQRCode();
}


// 移动端菜单切换
function initMobileMenu() {
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const mobileMenu = document.querySelector('.mobile-menu');
    
    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener('click', () => {
            mobileMenu.classList.toggle('active');
        });
        
        // 点击菜单外部关闭菜单
        document.addEventListener('click', (e) => {
            if (!mobileMenuBtn.contains(e.target) && !mobileMenu.contains(e.target)) {
                mobileMenu.classList.remove('active');
            }
        });
    }
}

// 页面加载动画
function initPageAnimation() {
    // 为各个区域添加渐入动画
    const sections = document.querySelectorAll('main > div > div');
    
    sections.forEach((section, index) => {
        section.style.opacity = '0';
        section.style.transform = 'translateY(20px)';
        section.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        
        setTimeout(() => {
            section.style.opacity = '1';
            section.style.transform = 'translateY(0)';
        }, index * 200);
    });
}

// 账号密码登录功能
function initPasswordLogin() {
    const passwordLoginForm = document.getElementById('passwordLoginForm');
    if (passwordLoginForm) {
        passwordLoginForm.addEventListener('submit', handlePasswordLogin);
    }
}

// 处理账号密码登录
async function handlePasswordLogin(event) {
    event.preventDefault();
    
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const rememberMe = document.getElementById('rememberMe').checked;
    
    // 清除之前的错误信息
    clearLoginErrors();
    
    // 基本验证
    if (!username) {
        showLoginError('loginUsernameError', '请输入用户名');
        return;
    }
    
    if (!password) {
        showLoginError('loginPasswordError', '请输入密码');
        return;
    }
    
    const loginBtn = document.getElementById('passwordLoginBtn');
    const loginBtnText = document.getElementById('passwordLoginBtnText');
    const loginStatus = document.getElementById('passwordLoginStatus');
    
    // 禁用按钮并显示加载状态
    loginBtn.disabled = true;
    loginBtnText.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>登录中...';
    
    try {
        // 模拟登录API调用
        const result = await simulatePasswordLogin(username, password);
        
        if (result.success) {
            // 显示成功状态
            loginStatus.classList.remove('hidden');
            
            // 保存用户信息到本地存储
            localStorage.setItem('user', JSON.stringify(result.data.user));
            localStorage.setItem('token', result.data.token);
            localStorage.setItem('isLoggedIn', 'true');
            
            // 如果选择了记住密码，保存用户名
            if (rememberMe) {
                localStorage.setItem('rememberedUsername', username);
            } else {
                localStorage.removeItem('rememberedUsername');
            }
            
            // 2秒后跳转到首页
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 2000);
        } else {
            throw new Error(result.message || '登录失败');
        }
    } catch (error) {
        // 显示错误信息
        showLoginError('loginPasswordError', error.message || '登录失败，请检查用户名和密码');
        
        // 恢复按钮状态
        loginBtn.disabled = false;
        loginBtnText.innerHTML = '<i class="fas fa-sign-in-alt mr-2"></i>立即登录';
    }
}

// 真实账号密码登录API
async function simulatePasswordLogin(username, password) {
    try {
        const response = await fetch('http://localhost:3000/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                username: username,
                password: password
            })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || '登录失败');
        }
        
        return data;
    } catch (error) {
        console.error('登录API调用失败:', error);
        throw error;
    }
}

// 显示登录错误信息
function showLoginError(elementId, message) {
    const errorElement = document.getElementById(elementId);
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.classList.remove('hidden');
        
        // 添加错误样式到输入框
        const inputElement = errorElement.previousElementSibling.querySelector('input');
        if (inputElement) {
            inputElement.classList.add('border-red-500', 'focus:ring-red-500');
        }
    }
}

// 清除登录错误信息
function clearLoginErrors() {
    const errorElements = ['loginUsernameError', 'loginPasswordError'];
    errorElements.forEach(elementId => {
        const errorElement = document.getElementById(elementId);
        if (errorElement) {
            errorElement.classList.add('hidden');
            errorElement.textContent = '';
        }
    });
    
    // 移除输入框的错误样式
    const inputElements = document.querySelectorAll('#passwordLoginSection input');
    inputElements.forEach(input => {
        input.classList.remove('border-red-500', 'focus:ring-red-500');
    });
}

// 加载记住的用户名
function loadRememberedUsername() {
    const rememberedUsername = localStorage.getItem('rememberedUsername');
    const usernameInput = document.getElementById('loginUsername');
    const rememberMeCheckbox = document.getElementById('rememberMe');
    
    if (rememberedUsername && usernameInput) {
        usernameInput.value = rememberedUsername;
        if (rememberMeCheckbox) {
            rememberMeCheckbox.checked = true;
        }
    }
}

// 初始化所有功能
document.addEventListener('DOMContentLoaded', function() {
    // 绑定刷新二维码按钮事件
    const refreshQrBtn = document.getElementById('refreshQrBtn');
    if (refreshQrBtn) {
        refreshQrBtn.addEventListener('click', refreshQRCode);
    }
    
    // 初始化所有功能
    initMobileMenu();
    initLoginTabs();
    initPasswordLogin();
    initPageAnimation();
    
    // 加载记住的用户名
    loadRememberedUsername();
    
    // 自动生成二维码
    generateQRCode();
});
