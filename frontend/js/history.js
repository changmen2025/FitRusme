// History Page JavaScript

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
    
    // 更新搜索框占位符
    const searchInput = document.querySelector('.search-input');
    if (searchInput) {
        searchInput.placeholder = currentLang === 'zh' 
            ? searchInput.getAttribute('data-placeholder-zh')
            : searchInput.getAttribute('data-placeholder-en');
    }
    
    // 更新页面语言属性
    document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : 'en';
}

// 搜索功能
function initSearch() {
    const searchInput = document.querySelector('.search-input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const records = document.querySelectorAll('.record-card');
            
            records.forEach(record => {
                const text = record.textContent.toLowerCase();
                if (text.includes(searchTerm)) {
                    record.style.display = 'block';
                } else {
                    record.style.display = 'none';
                }
            });
        });
    }
}

// 收藏功能
function initFavorite() {
    document.querySelectorAll('.favorite-btn').forEach(heart => {
        heart.addEventListener('click', (e) => {
            e.preventDefault();
            if (heart.classList.contains('active')) {
                heart.classList.remove('active');
                showToast(currentLang === 'zh' ? '已取消收藏' : 'Removed from favorites');
            } else {
                heart.classList.add('active');
                showToast(currentLang === 'zh' ? '已添加到收藏' : 'Added to favorites');
            }
        });
    });
}

// 删除功能
function initDelete() {
    document.querySelectorAll('.delete-btn').forEach(trash => {
        trash.addEventListener('click', (e) => {
            e.preventDefault();
            showConfirmModal();
        });
    });
}

// 复制话术功能
function initCopy() {
    document.querySelectorAll('.btn-gray').forEach(button => {
        if (button.textContent.includes('复制话术') || button.textContent.includes('Copy Text')) {
            button.addEventListener('click', () => {
                // 模拟复制话术
                showToast(currentLang === 'zh' ? '求职话术已复制到剪贴板' : 'Cover letter copied to clipboard');
            });
        }
    });
}

// 查看详情功能
function initView() {
    document.querySelectorAll('.btn-purple').forEach(button => {
        if (button.textContent.includes('查看') || button.textContent.includes('View')) {
            button.addEventListener('click', () => {
                window.location.href = 'results.html';
            });
        }
    });
}

// 下载功能
function initDownload() {
    document.querySelectorAll('.btn-blue').forEach(button => {
        if (button.textContent.includes('下载') || button.textContent.includes('Download')) {
            button.addEventListener('click', () => {
                const originalHTML = button.innerHTML;
                button.innerHTML = '<i class="fas fa-spinner fa-spin"></i>' + 
                    (currentLang === 'zh' ? '下载中...' : 'Downloading...');
                button.disabled = true;
                
                setTimeout(() => {
                    button.innerHTML = originalHTML;
                    button.disabled = false;
                    showToast(currentLang === 'zh' ? '文件下载完成' : 'File downloaded successfully');
                }, 2000);
            });
        }
    });
}

// 新建简历功能
function initNewResume() {
    const newResumeBtn = document.getElementById('newResumeBtn');
    if (newResumeBtn) {
        newResumeBtn.addEventListener('click', () => {
            window.location.href = 'index.html';
        });
    }
}

// 批量导出功能
function initBatchExport() {
    const batchExportBtn = document.getElementById('batchExportBtn');
    if (batchExportBtn) {
        batchExportBtn.addEventListener('click', () => {
            showToast(currentLang === 'zh' ? '批量导出功能开发中...' : 'Batch export feature coming soon...');
        });
    }
}

// 显示确认弹窗
function showConfirmModal() {
    document.getElementById('confirmModal').classList.remove('hidden');
}

// 关闭确认弹窗
function closeConfirmModal() {
    document.getElementById('confirmModal').classList.add('hidden');
}

// 删除记录
function deleteRecord() {
    closeConfirmModal();
    showToast(currentLang === 'zh' ? '记录已删除' : 'Record deleted');
    // 这里可以添加实际的删除逻辑
}

// 显示提示消息
function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50';
    toast.innerHTML = `
        <div class="flex items-center">
            <i class="fas fa-check-circle mr-2"></i>
            <span>${message}</span>
        </div>
    `;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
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

// 分页功能
function initPagination() {
    document.querySelectorAll('.pagination-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            // 移除所有激活状态
            document.querySelectorAll('.pagination-btn').forEach(b => {
                b.classList.remove('active');
            });
            
            // 添加激活状态到当前按钮
            if (!btn.classList.contains('pagination-dots')) {
                btn.classList.add('active');
            }
        });
    });
}

// 初始化所有功能
document.addEventListener('DOMContentLoaded', function() {
    // 绑定语言切换按钮事件
    }
    
    // 初始化所有功能
    initSearch();
    initFavorite();
    initDelete();
    initCopy();
    initView();
    initDownload();
    initNewResume();
    initBatchExport();
    initMobileMenu();
    initPagination();
});