// Results Page JavaScript - 支持两种生成类型

// 语言切换功能
let currentLang = 'zh';

function toggleLanguage() {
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

// 页面初始化
document.addEventListener('DOMContentLoaded', function() {
    // 检查用户登录状态
    checkLoginStatus();
    
    const urlParams = new URLSearchParams(window.location.search);
    const recordId = urlParams.get('id');
    const recordType = urlParams.get('type') || 'resume'; // 默认为简历类型
    
    if (recordId) {
        loadRecordDetail(recordId, recordType);
    } else {
        console.error('缺少记录ID参数');
        showError('缺少记录ID参数');
    }
});

// 检查登录状态
function checkLoginStatus() {
    const token = localStorage.getItem('token');
    const userInfo = localStorage.getItem('userInfo');
    
    if (!token) {
        // 未登录，跳转到登录页面
        window.location.href = 'login.html';
        return;
    }
    
    // 已登录，显示用户信息
    if (userInfo) {
        try {
            const user = JSON.parse(userInfo);
            displayUserInfo(user);
        } catch (error) {
            console.error('解析用户信息失败:', error);
            // 如果用户信息解析失败，尝试从token获取
            fetchUserInfo();
        }
    } else {
        // 如果没有用户信息，尝试从API获取
        fetchUserInfo();
    }
}

// 获取用户信息
async function fetchUserInfo() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:3000/api/auth/profile', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const result = await response.json();
            if (result.success) {
                localStorage.setItem('userInfo', JSON.stringify(result.data));
                displayUserInfo(result.data);
            }
        }
    } catch (error) {
        console.error('获取用户信息失败:', error);
    }
}

// 显示用户信息
function displayUserInfo(user) {
    // 更新导航栏中的用户信息
    const navUserAvatar = document.getElementById('navUserAvatar');
    const navUserName = document.getElementById('navUserName');
    
    if (navUserAvatar && navUserName) {
        // 显示用户头像（使用用户名首字母）
        const firstLetter = user.username ? user.username.charAt(0).toUpperCase() : 'U';
        navUserAvatar.textContent = firstLetter;
        
        // 显示用户名
        navUserName.textContent = user.username || '用户';
    }
}

// 退出登录
function logout() {
    // 清除本地存储
    localStorage.removeItem('token');
    localStorage.removeItem('userInfo');
    
    // 跳转到登录页面
    window.location.href = 'login.html';
}

// 加载记录详情
async function loadRecordDetail(recordId, recordType) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = 'login.html';
            return;
        }
        
        let response;
        if (recordType === 'resume') {
            response = await fetch(`http://localhost:3000/api/resume/${recordId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
        } else if (recordType === 'cover_letter') {
            response = await fetch(`http://localhost:3000/api/generate/cover-letter/${recordId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
        }
        
        if (!response.ok) {
            throw new Error('获取记录详情失败');
        }
        
        const result = await response.json();
        if (result.success) {
            displayRecordDetail(result.data, recordType);
        } else {
            throw new Error(result.message);
        }
        
    } catch (error) {
        console.error('加载记录详情失败:', error);
        showError('加载记录详情失败: ' + error.message);
    }
}

// 显示记录详情
function displayRecordDetail(data, recordType) {
    // 根据类型显示不同内容
    if (recordType === 'resume') {
        displayResumeContent(data);
    } else {
        displayCoverLetterContent(data);
    }
    
    // 更新统计信息
    updateStats(data);
}

// 显示简历内容 - 新设计
function displayResumeContent(data) {
    const contentContainer = document.querySelector('.content-container');
    const pageTitle = document.getElementById('pageTitle');
    const pageSubtitle = document.getElementById('pageSubtitle');
    
    if (pageTitle) pageTitle.textContent = '超级简历';
    if (pageSubtitle) pageSubtitle.textContent = 'AI优化的个性化简历';
    
    if (contentContainer) {
        contentContainer.innerHTML = `
            <div class="space-y-6">
                <!-- 岗位信息区域 -->
                <div class="bg-gradient-to-r from-teal-50 to-blue-50 rounded-lg p-6 border border-teal-100">
                    <div class="flex items-center mb-4">
                        <div class="w-10 h-10 bg-teal-500 rounded-lg flex items-center justify-center mr-3">
                            <i class="fas fa-briefcase text-white"></i>
                        </div>
                        <h2 class="text-xl font-semibold text-gray-800">目标岗位信息</h2>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <span class="text-sm text-gray-600">岗位名称</span>
                            <p class="text-lg font-medium text-gray-800">${data.jobTitle || '目标岗位'}</p>
                        </div>
                        <div>
                            <span class="text-sm text-gray-600">公司名称</span>
                            <p class="text-lg font-medium text-gray-800">${data.companyName || '目标公司'}</p>
                        </div>
                    </div>
                </div>

                <!-- 下载操作区域 -->
                <div class="bg-white rounded-lg border border-gray-200 p-6">
                    <h3 class="text-lg font-semibold text-gray-800 mb-4">下载与操作</h3>
                    <div class="grid grid-cols-1 gap-4">
                        <button onclick="downloadResume()" class="flex items-center justify-center px-6 py-3 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors">
                            <i class="fas fa-download mr-2"></i>
                            下载 PDF
                        </button>
                        <button onclick="downloadResumeWord()" class="flex items-center justify-center px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
                            <i class="fas fa-file-word mr-2"></i>
                            下载 Word
                        </button>
                        <button onclick="viewResumeDetail()" class="flex items-center justify-center px-6 py-3 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors">
                            <i class="fas fa-eye mr-2"></i>
                            查看详情
                        </button>
                    </div>
                </div>

                <!-- 简历优化亮点 -->
                <div class="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200 p-6">
                    <div class="flex items-center mb-4">
                        <div class="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center mr-3">
                            <i class="fas fa-star text-white text-sm"></i>
                        </div>
                        <h3 class="text-lg font-semibold text-gray-800">简历优化亮点</h3>
                    </div>
                    <div class="prose max-w-none">
                        <div class="text-gray-700 leading-relaxed whitespace-pre-wrap">${data.optimization_highlights || '暂无优化亮点'}</div>
                    </div>
                </div>
            </div>

            <div class="space-y-6">
                <!-- 简历预览 -->
                <div class="bg-white rounded-lg border border-gray-200 overflow-hidden">
                    <div class="bg-gray-50 px-6 py-4 border-b border-gray-200">
                        <div class="flex items-center justify-between">
                            <div class="flex items-center">
                                <div class="w-8 h-8 bg-teal-500 rounded-lg flex items-center justify-center mr-3">
                                    <i class="fas fa-file-alt text-white text-sm"></i>
                                </div>
                                <h3 class="text-lg font-semibold text-gray-800">简历预览</h3>
                            </div>
                            <div class="flex items-center space-x-2">
                                <span class="text-sm text-gray-500">AI优化版本</span>
                                <div class="w-2 h-2 bg-green-500 rounded-full"></div>
                            </div>
                        </div>
                    </div>
                    <div class="p-6">
                        <div class="prose max-w-none">
                            <div class="text-gray-700 leading-relaxed whitespace-pre-wrap text-lg" id="resumeContent">${data.optimized_resume_content || data.resumeContent || data.content || '暂无简历内容'}</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
}

// 显示话术内容 - 新设计
function displayCoverLetterContent(data) {
    const contentContainer = document.querySelector('.content-container');
    const pageTitle = document.getElementById('pageTitle');
    const pageSubtitle = document.getElementById('pageSubtitle');
    
    if (pageTitle) pageTitle.textContent = '打招呼话术';
    if (pageSubtitle) pageSubtitle.textContent = '专业的求职沟通话术';
    
    if (contentContainer) {
        contentContainer.innerHTML = `
            <div class="space-y-6">
                <!-- 岗位信息区域 -->
                <div class="bg-gradient-to-r from-teal-50 to-blue-50 rounded-lg p-6 border border-teal-100">
                    <div class="flex items-center mb-4">
                        <div class="w-10 h-10 bg-teal-500 rounded-lg flex items-center justify-center mr-3">
                            <i class="fas fa-briefcase text-white"></i>
                        </div>
                        <h2 class="text-xl font-semibold text-gray-800">目标岗位信息</h2>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <span class="text-sm text-gray-600">岗位名称</span>
                            <p class="text-lg font-medium text-gray-800">${data.jobTitle || '目标岗位'}</p>
                        </div>
                        <div>
                            <span class="text-sm text-gray-600">公司名称</span>
                            <p class="text-lg font-medium text-gray-800">${data.companyName || '目标公司'}</p>
                        </div>
                    </div>
                </div>

                <!-- 使用建议 -->
                <div class="bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg border border-yellow-200 p-6">
                    <div class="flex items-center mb-4">
                        <div class="w-8 h-8 bg-yellow-500 rounded-lg flex items-center justify-center mr-3">
                            <i class="fas fa-lightbulb text-white text-sm"></i>
                        </div>
                        <h3 class="text-lg font-semibold text-gray-800">使用建议</h3>
                    </div>
                    <div class="grid grid-cols-1 gap-4">
                        <div class="flex items-start">
                            <i class="fas fa-check-circle text-green-500 mr-2 mt-1"></i>
                            <span class="text-gray-700">可直接用于招聘平台私信</span>
                        </div>
                        <div class="flex items-start">
                            <i class="fas fa-check-circle text-green-500 mr-2 mt-1"></i>
                            <span class="text-gray-700">建议根据具体公司调整称呼</span>
                        </div>
                        <div class="flex items-start">
                            <i class="fas fa-check-circle text-green-500 mr-2 mt-1"></i>
                            <span class="text-gray-700">可配合简历一起发送</span>
                        </div>
                    </div>
                </div>

                <!-- 操作按钮区域 -->
                <div class="bg-white rounded-lg border border-gray-200 p-6">
                    <h3 class="text-lg font-semibold text-gray-800 mb-4">更多操作</h3>
                    <div class="grid grid-cols-1 gap-4">
                        <button onclick="regenerateCoverLetter()" class="flex items-center justify-center px-6 py-3 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors">
                            <i class="fas fa-redo mr-2"></i>
                            重新生成
                        </button>
                        <button onclick="editCoverLetter()" class="flex items-center justify-center px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
                            <i class="fas fa-edit mr-2"></i>
                            编辑话术
                        </button>
                        <button onclick="saveCoverLetter()" class="flex items-center justify-center px-6 py-3 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors">
                            <i class="fas fa-save mr-2"></i>
                            保存模板
                        </button>
                    </div>
                </div>
            </div>

            <div class="space-y-6">
                <!-- 话术内容 -->
                <div class="bg-white rounded-lg border border-gray-200 overflow-hidden">
                    <div class="bg-gray-50 px-6 py-4 border-b border-gray-200">
                        <div class="flex items-center justify-between">
                            <div class="flex items-center">
                                <div class="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center mr-3">
                                    <i class="fas fa-comments text-white text-sm"></i>
                                </div>
                                <h3 class="text-lg font-semibold text-gray-800">话术内容</h3>
                            </div>
                            <div class="flex items-center space-x-4">
                                <span class="text-sm text-gray-500">${data.wordCount || 0} 字</span>
                                <button onclick="copyCoverLetter()" class="px-3 py-1 text-sm bg-teal-500 text-white rounded hover:bg-teal-600 transition-colors">
                                    <i class="fas fa-copy mr-1"></i>
                                    复制
                                </button>
                            </div>
                        </div>
                    </div>
                    <div class="p-6">
                        <div class="prose max-w-none">
                            <div class="text-gray-700 leading-relaxed whitespace-pre-wrap text-lg" id="coverLetterContent">${data.coverLetterContent || '暂无内容'}</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
}


// 更新统计信息
function updateStats(data) {
    // 更新字数统计
    const wordCountElement = document.querySelector('.word-count');
    if (wordCountElement) {
        wordCountElement.textContent = data.wordCount || data.word_count || 0;
    }
    
    // 更新AI模型
    const aiModelElement = document.querySelector('.ai-model');
    if (aiModelElement) {
        aiModelElement.textContent = data.aiModel || data.ai_model || 'N/A';
    }
    
    // 更新处理时间
    const processingTimeElement = document.querySelector('.processing-time');
    if (processingTimeElement) {
        const time = data.processingTimeSeconds || data.processing_time_seconds || 0;
        processingTimeElement.textContent = `${time}秒`;
    }
}

// 复制简历内容
function copyResume() {
    const resumeContentElement = document.getElementById('resumeContent');
    if (resumeContentElement) {
        const resumeContent = resumeContentElement.textContent;
        navigator.clipboard.writeText(resumeContent).then(() => {
            showToast('简历内容已复制到剪贴板');
        }).catch(err => {
            console.error('复制失败:', err);
            showToast('复制失败，请重试');
        });
    }
}

// 复制话术内容
function copyCoverLetter() {
    const coverLetterContentElement = document.getElementById('coverLetterContent');
    if (coverLetterContentElement) {
        const coverLetterContent = coverLetterContentElement.textContent;
        navigator.clipboard.writeText(coverLetterContent).then(() => {
            showToast('话术内容已复制到剪贴板');
        }).catch(err => {
            console.error('复制失败:', err);
            showToast('复制失败，请重试');
        });
    }
}

// 下载简历
function downloadResume() {
    showToast('下载功能开发中...');
}

// 下载Word版本简历
function downloadResumeWord() {
    showToast('下载Word版本功能开发中...');
}

// 查看完整简历
function viewResumeDetail() {
    const urlParams = new URLSearchParams(window.location.search);
    const recordId = urlParams.get('id');
    const recordType = urlParams.get('type');
    
    if (recordId && recordType === 'resume') {
        // 在新窗口中打开完整简历查看页面
        window.open(`results.html?id=${recordId}&type=resume&view=full`, '_blank');
    } else {
        showToast('无法查看简历详情');
    }
}

// 重新生成简历
function regenerateResume() {
    showToast('重新生成功能开发中...');
}

// 重新生成话术
function regenerateCoverLetter() {
    showToast('重新生成功能开发中...');
}

// 显示错误信息
function showError(message) {
    const errorContainer = document.querySelector('.content-container');
    if (errorContainer) {
        errorContainer.innerHTML = `
            <div class="error-message">
                <i class="fas fa-exclamation-triangle"></i>
                <p>${message}</p>
                <button class="btn btn-primary" onclick="window.location.href='history.html'">
                    返回历史记录
                </button>
            </div>
        `;
    }
}

// 分享结果
function shareResult() {
    if (navigator.share) {
        navigator.share({
            title: 'FitResume 生成结果',
            text: '查看我的AI生成简历/话术',
            url: window.location.href
        });
    } else {
        // 复制链接到剪贴板
        navigator.clipboard.writeText(window.location.href).then(() => {
            showToast('链接已复制到剪贴板');
        });
    }
}

// 编辑话术
function editCoverLetter() {
    showToast('编辑功能开发中...');
}

// 保存话术模板
function saveCoverLetter() {
    showToast('保存模板功能开发中...');
}