// Pricing Page JavaScript

// FAQ 折叠功能
function initFAQ() {
    const faqItems = document.querySelectorAll('.faq-item');
    
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        
        question.addEventListener('click', () => {
            // 关闭其他FAQ项
            faqItems.forEach(otherItem => {
                if (otherItem !== item) {
                    otherItem.classList.remove('active');
                }
            });
            
            // 切换当前FAQ项
            item.classList.toggle('active');
        });
    });
}

// 定价卡片交互
function initPricingCards() {
    const pricingCards = document.querySelectorAll('.pricing-card');
    
    pricingCards.forEach(card => {
        card.addEventListener('mouseenter', () => {
            card.style.transform = 'translateY(-8px)';
        });
        
        card.addEventListener('mouseleave', () => {
            if (!card.classList.contains('featured')) {
                card.style.transform = 'translateY(0)';
            } else {
                card.style.transform = 'scale(1.05)';
            }
        });
    });
}

// 按钮点击事件
function initButtons() {
    // 立即体验按钮
    const experienceBtn = document.querySelector('.pricing-card:first-child .btn-outline');
    if (experienceBtn) {
        experienceBtn.addEventListener('click', () => {
            // 跳转到注册页面
            window.location.href = 'login.html';
        });
    }
    
    // 立即购买按钮
    const buyBtn = document.querySelector('.pricing-card.featured .btn-primary');
    if (buyBtn) {
        buyBtn.addEventListener('click', () => {
            // 检查登录状态
            const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
            if (isLoggedIn) {
                // 已登录，跳转到支付页面
                alert('跳转到支付页面（功能开发中）');
            } else {
                // 未登录，跳转到登录页面
                window.location.href = 'login.html';
            }
        });
    }
    
    // 立即购买按钮（终身版）
    const buyLifetimeBtn = document.querySelector('.pricing-card:last-child .btn-primary');
    if (buyLifetimeBtn) {
        buyLifetimeBtn.addEventListener('click', () => {
            // 检查登录状态
            const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
            if (isLoggedIn) {
                // 已登录，跳转到支付页面
                alert('跳转到支付页面（功能开发中）');
            } else {
                // 未登录，跳转到登录页面
                window.location.href = 'login.html';
            }
        });
    }
}

// 页面加载动画
function initPageAnimation() {
    const sections = document.querySelectorAll('section');
    
    sections.forEach((section, index) => {
        section.style.opacity = '0';
        section.style.transform = 'translateY(30px)';
        section.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        
        setTimeout(() => {
            section.style.opacity = '1';
            section.style.transform = 'translateY(0)';
        }, index * 200);
    });
}

// 滚动动画
function initScrollAnimation() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);
    
    // 观察所有卡片
    const cards = document.querySelectorAll('.pricing-card, .value-card, .team-member, .contact-card');
    cards.forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(card);
    });
}

// 初始化所有功能
document.addEventListener('DOMContentLoaded', function() {
    initFAQ();
    initPricingCards();
    initButtons();
    initPageAnimation();
    initScrollAnimation();
    
    // 添加页面加载完成类
    document.body.classList.add('loaded');
});
