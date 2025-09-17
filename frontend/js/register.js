// Register Page JavaScript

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

// 表单验证
function validateForm() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    let isValid = true;
    
    // 清除之前的错误信息
    clearErrors();
    
    // 验证用户名
    if (username.length < 3) {
        showError('usernameError', '用户名至少需要3个字符');
        isValid = false;
    } else if (!/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/.test(username)) {
        showError('usernameError', '用户名只能包含字母、数字、下划线和中文');
        isValid = false;
    }
    
    // 验证密码
    if (password.length < 6) {
        showError('passwordError', '密码至少需要6个字符');
        isValid = false;
    } else if (!/(?=.*[a-zA-Z])(?=.*\d)/.test(password)) {
        showError('passwordError', '密码必须包含字母和数字');
        isValid = false;
    }
    
    // 验证确认密码
    if (password !== confirmPassword) {
        showError('confirmPasswordError', '两次输入的密码不一致');
        isValid = false;
    }
    
    return isValid;
}

// 显示错误信息
function showError(elementId, message) {
    const errorElement = document.getElementById(elementId);
    errorElement.textContent = message;
    errorElement.classList.remove('hidden');
    
    // 添加错误样式到输入框
    const inputElement = errorElement.previousElementSibling.querySelector('input');
    inputElement.classList.add('border-red-500', 'focus:ring-red-500');
}

// 清除错误信息
function clearErrors() {
    const errorElements = document.querySelectorAll('[id$="Error"]');
    errorElements.forEach(element => {
        element.classList.add('hidden');
        element.textContent = '';
    });
    
    // 移除输入框的错误样式
    const inputElements = document.querySelectorAll('input');
    inputElements.forEach(input => {
        input.classList.remove('border-red-500', 'focus:ring-red-500');
    });
}

// 真实注册API调用
async function registerUser(username, password) {
    try {
        const response = await fetch('http://localhost:3000/api/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                username: username,
                email: username + '@example.com', // 临时使用用户名+@example.com作为邮箱
                password: password
            })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || '注册失败');
        }
        
        return data;
    } catch (error) {
        console.error('注册API调用失败:', error);
        throw error;
    }
}

// 处理注册表单提交
async function handleRegister(event) {
    event.preventDefault();
    
    if (!validateForm()) {
        return;
    }
    
    const registerBtn = document.getElementById('registerBtn');
    const registerBtnText = document.getElementById('registerBtnText');
    const registerStatus = document.getElementById('registerStatus');
    
    // 禁用按钮并显示加载状态
    registerBtn.disabled = true;
    registerBtnText.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>注册中...';
    
    try {
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        
        // 调用注册API
        const result = await registerUser(username, password);
        
        if (result.success) {
            // 显示成功状态
            registerStatus.classList.remove('hidden');
            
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
            throw new Error(result.message || '注册失败');
        }
    } catch (error) {
        // 显示错误信息
        showError('usernameError', error.message || '注册失败，请稍后重试');
        
        // 恢复按钮状态
        registerBtn.disabled = false;
        registerBtnText.innerHTML = '<i class="fas fa-user-plus mr-2"></i>立即注册';
    }
}

// 实时验证
function initRealTimeValidation() {
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    
    // 用户名实时验证
    usernameInput.addEventListener('blur', () => {
        const username = usernameInput.value.trim();
        if (username.length > 0 && username.length < 3) {
            showError('usernameError', '用户名至少需要3个字符');
        } else if (username.length > 0 && !/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/.test(username)) {
            showError('usernameError', '用户名只能包含字母、数字、下划线和中文');
        } else {
            document.getElementById('usernameError').classList.add('hidden');
            usernameInput.classList.remove('border-red-500', 'focus:ring-red-500');
        }
    });
    
    // 密码实时验证
    passwordInput.addEventListener('blur', () => {
        const password = passwordInput.value;
        if (password.length > 0 && password.length < 6) {
            showError('passwordError', '密码至少需要6个字符');
        } else if (password.length > 0 && !/(?=.*[a-zA-Z])(?=.*\d)/.test(password)) {
            showError('passwordError', '密码必须包含字母和数字');
        } else {
            document.getElementById('passwordError').classList.add('hidden');
            passwordInput.classList.remove('border-red-500', 'focus:ring-red-500');
        }
    });
    
    // 确认密码实时验证
    confirmPasswordInput.addEventListener('blur', () => {
        const password = passwordInput.value;
        const confirmPassword = confirmPasswordInput.value;
        if (confirmPassword.length > 0 && password !== confirmPassword) {
            showError('confirmPasswordError', '两次输入的密码不一致');
        } else {
            document.getElementById('confirmPasswordError').classList.add('hidden');
            confirmPasswordInput.classList.remove('border-red-500', 'focus:ring-red-500');
        }
    });
}

// 页面动画
function initPageAnimation() {
    const sections = document.querySelectorAll('main > div > div');
    sections.forEach((section, index) => {
        section.style.opacity = '0';
        section.style.transform = 'translateY(30px)';
        section.style.transition = 'all 0.6s ease-out';
        
        setTimeout(() => {
            section.style.opacity = '1';
            section.style.transform = 'translateY(0)';
        }, index * 200);
    });
}

// 初始化所有功能
document.addEventListener('DOMContentLoaded', function() {
    // 绑定注册表单事件
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    // 初始化所有功能
    initMobileMenu();
    initPageAnimation();
    initRealTimeValidation();
});
