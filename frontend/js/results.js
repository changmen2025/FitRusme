// Results Page JavaScript - 完全匹配原型图功能

// 语言切换功能
let currentLang = 'zh';

    currentLang = currentLang === 'zh' ? 'en' : 'zh';
    
    // 切换所有中文和英文文本
    const zhElements = document.querySelectorAll('.lang-zh');
    const enElements = document.querySelectorAll('.lang-en');
    
    zhElements.forEach(el => {
        el.classList.toggle('hidden', currentLang === 'en');
    });
    
    enElements.forEach(el => {
        el.classList.toggle('hidden', currentLang === 'zh');
    });
    
    // 更新页面语言属性
    document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : 'en';
}

// 复制话术到剪贴板
function copyToClipboard() {
    const coverLetter = document.getElementById('coverLetter').textContent;
    navigator.clipboard.writeText(coverLetter).then(() => {
        showToast();
    }).catch(err => {
        console.error('复制失败:', err);
        // 备用方案
        const textArea = document.createElement('textarea');
        textArea.value = coverLetter;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showToast();
    });
}

// 显示复制成功提示
function showToast() {
    const toast = document.getElementById('copyToast');
    toast.classList.remove('translate-x-full');
    setTimeout(() => {
        toast.classList.add('translate-x-full');
    }, 2000);
}

// 重新生成话术
function regenerateCoverLetter() {
    const button = event.target;
    const originalText = button.innerHTML;
    
    // 显示加载状态
    button.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>重新生成中...';
    button.disabled = true;
    
    // 模拟API调用
    setTimeout(() => {
        // 更新话术内容
        const newCoverLetter = `您好！我是张三，一名专注于Python全栈开发的软件工程师。看到贵公司发布的Python开发工程师岗位，我深感这是一个绝佳的机会。

我拥有3年丰富的Python开发经验，熟练掌握Django、Flask等主流框架，具备完整的Web应用开发能力。在之前的工作中，我不仅负责后端API开发，还参与前端界面设计，具备全栈开发思维。

我特别擅长数据库设计和性能优化，曾独立设计并实现了高并发的电商系统。同时，我具备良好的代码规范和团队协作能力，能够快速融入团队并贡献价值。

期待与您进一步沟通，谢谢！`;
        
        document.getElementById('coverLetter').innerHTML = newCoverLetter.split('\n').map(p => `<p class="mb-4">${p}</p>`).join('');
        document.getElementById('wordCount').textContent = newCoverLetter.replace(/\s/g, '').length;
        
        // 恢复按钮状态
        button.innerHTML = originalText;
        button.disabled = false;
        
        // 显示成功提示
        showToast();
    }, 2000);
}

// 下载功能模拟
function initDownloadButtons() {
    document.querySelectorAll('button').forEach(button => {
        if (button.textContent.includes('下载')) {
            button.addEventListener('click', () => {
                // 模拟下载过程
                const originalText = button.innerHTML;
                button.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>下载中...';
                button.disabled = true;
                
                setTimeout(() => {
                    button.innerHTML = originalText.replace('下载中...', '下载完成');
                    setTimeout(() => {
                        button.innerHTML = originalText;
                        button.disabled = false;
                    }, 1000);
                }, 2000);
            });
        }
    });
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

// 初始化所有功能
document.addEventListener('DOMContentLoaded', function() {
    // 绑定语言切换按钮事件
    }
    
    // 初始化所有功能
    initDownloadButtons();
    initMobileMenu();
});