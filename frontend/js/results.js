// Results Page JavaScript - 支持两种生成类型

// 显示完整简历功能
function showFullResume() {
    const resumeContentElement = document.getElementById('resumeContent');
    const buttonContainer = resumeContentElement.parentElement.querySelector('.mt-4');
    
    if (resumeContentElement && window.fullResumeContent) {
        // 显示完整内容
        resumeContentElement.textContent = window.fullResumeContent;
        
        // 更新按钮为"收起"
        if (buttonContainer) {
            buttonContainer.innerHTML = `
                <button onclick="showPreviewResume()" class="px-4 py-2 text-sm font-medium text-teal-600 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors">
                    <i class="fas fa-chevron-up mr-1"></i>
                    收起简历
                </button>
            `;
        }
    }
}

// 显示预览简历功能
function showPreviewResume() {
    const resumeContentElement = document.getElementById('resumeContent');
    const buttonContainer = resumeContentElement.parentElement.querySelector('.mt-4');
    
    if (resumeContentElement && window.fullResumeContent) {
        // 显示预览内容
        const previewLength = 500;
        const previewContent = window.fullResumeContent.length > previewLength 
            ? window.fullResumeContent.substring(0, previewLength) + '...' 
            : window.fullResumeContent;
        
        resumeContentElement.textContent = previewContent;
        
        // 更新按钮为"查看完整简历"
        if (buttonContainer) {
            buttonContainer.innerHTML = `
                <button onclick="showFullResume()" class="px-4 py-2 text-sm font-medium text-teal-600 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors">
                    <i class="fas fa-chevron-down mr-1"></i>
                    查看完整简历
                </button>
            `;
        }
    }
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
    const contentContainer = document.querySelector('.results-content-container');
    const pageTitle = document.getElementById('pageTitle');
    const pageSubtitle = document.getElementById('pageSubtitle');
    
    if (pageTitle) pageTitle.textContent = '超级简历';
    if (pageSubtitle) pageSubtitle.textContent = 'AI优化的个性化简历';
    
    // 获取简历内容
    const fullResumeContent = data.optimized_resume_content || data.resumeContent || data.content || '暂无简历内容';
    
    // 计算预览内容（显示前500个字符）
    const previewLength = 500;
    const shouldShowPreview = fullResumeContent.length > previewLength;
    const previewContent = shouldShowPreview ? fullResumeContent.substring(0, previewLength) + '...' : fullResumeContent;
    
    if (contentContainer) {
        contentContainer.innerHTML = `
            <div style="display: flex; gap: 1.5rem; min-height: 600px;">
                <!-- 左侧内容区域 -->
                <div style="flex: 1; display: flex; flex-direction: column; gap: 1.5rem;">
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

                    <!-- 简历优化亮点 -->
                    <div class="bg-white rounded-lg border border-gray-200 p-6">
                        <div class="flex items-center mb-4">
                            <div class="w-8 h-8 bg-yellow-500 rounded-lg flex items-center justify-center mr-3">
                                <i class="fas fa-star text-white text-sm"></i>
                            </div>
                            <h3 class="text-lg font-semibold text-gray-800">简历优化亮点</h3>
                        </div>
                        <div class="prose max-w-none">
                            <div class="text-gray-700 leading-relaxed whitespace-pre-wrap">${data.optimization_highlights || '暂无优化亮点'}</div>
                        </div>
                    </div>
                </div>

                <!-- 右侧内容区域 - 简历预览 -->
                <div style="flex: 2; min-width: 0;">
                    <!-- 简历预览 -->
                    <div class="bg-white rounded-lg border border-gray-200 overflow-hidden" style="height: 100%; display: flex; flex-direction: column;">
                        <div class="bg-gray-50 px-6 py-4 border-b border-gray-200" style="flex-shrink: 0;">
                            <div class="flex items-center justify-between">
                                <div class="flex items-center">
                                    <div class="w-8 h-8 bg-teal-500 rounded-lg flex items-center justify-center mr-3">
                                        <i class="fas fa-file-alt text-white text-sm"></i>
                                    </div>
                                    <h3 class="text-lg font-semibold text-gray-800">简历 AI优化版 预览本</h3>
                                </div>
                                <div class="flex items-center space-x-2">
                                    <span class="text-sm text-gray-500">AI优化版本</span>
                                    <div class="w-2 h-2 bg-green-500 rounded-full"></div>
                                </div>
                            </div>
                        </div>
                        <div class="p-6" style="flex: 1; overflow-y: auto;">
                            <div class="prose max-w-none">
                                <div class="text-gray-700 leading-relaxed whitespace-pre-wrap text-base" id="resumeContent">${previewContent}</div>
                                ${shouldShowPreview ? `
                                    <div class="mt-4 text-center">
                                        <button onclick="showFullResume()" class="px-4 py-2 text-sm font-medium text-teal-600 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors">
                                            <i class="fas fa-chevron-down mr-1"></i>
                                            查看完整简历
                                        </button>
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // 存储完整简历内容供查看完整简历功能使用
        window.fullResumeContent = fullResumeContent;
    }
}

// 显示话术内容 - 新设计
function displayCoverLetterContent(data) {
    const contentContainer = document.querySelector('.results-content-container');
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
async function downloadResume() {
    try {
        // 获取简历内容
        const resumeContent = window.fullResumeContent || document.getElementById('resumeContent')?.textContent || '';
        
        if (!resumeContent) {
            showToast('没有找到简历内容');
            return;
        }

        // 获取岗位信息用于文件名
        const jobTitle = getJobTitle() || '目标岗位';
        const companyName = getCompanyName() || '目标公司';

        // 调用后端API生成PDF
        const response = await fetch('http://localhost:3000/api/download/pdf', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                content: resumeContent,
                jobTitle: jobTitle,
                companyName: companyName
            })
        });

        if (!response.ok) {
            throw new Error('生成PDF失败');
        }

        // 获取文件名
        const contentDisposition = response.headers.get('Content-Disposition');
        let filename = `${jobTitle}_${companyName}.html`;
        if (contentDisposition) {
            const filenameMatch = contentDisposition.match(/filename="(.+)"/);
            if (filenameMatch) {
                filename = decodeURIComponent(filenameMatch[1]);
            }
        }

        // 下载文件
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        showToast('HTML简历下载成功，请在浏览器中打开并打印为PDF');
        
    } catch (error) {
        console.error('下载PDF失败:', error);
        showToast('下载失败，请重试');
    }
}

// 下载Word版本简历
async function downloadResumeWord() {
    try {
        // 获取简历内容
        const resumeContent = window.fullResumeContent || document.getElementById('resumeContent')?.textContent || '';
        
        if (!resumeContent) {
            showToast('没有找到简历内容');
            return;
        }

        // 获取岗位信息用于文件名
        const jobTitle = getJobTitle() || '目标岗位';
        const companyName = getCompanyName() || '目标公司';

        // 调用后端API生成Word
        const response = await fetch('http://localhost:3000/api/download/word', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                content: resumeContent,
                jobTitle: jobTitle,
                companyName: companyName
            })
        });

        if (!response.ok) {
            throw new Error('生成Word失败');
        }

        // 获取文件名
        const contentDisposition = response.headers.get('Content-Disposition');
        let filename = `${jobTitle}_${companyName}.html`;
        if (contentDisposition) {
            const filenameMatch = contentDisposition.match(/filename="(.+)"/);
            if (filenameMatch) {
                filename = decodeURIComponent(filenameMatch[1]);
            }
        }

        // 下载文件
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        showToast('Word简历下载成功');
        
    } catch (error) {
        console.error('下载Word失败:', error);
        showToast('下载失败，请重试');
    }
}



// 获取岗位名称
function getJobTitle() {
    // 从页面中获取岗位名称 - 查找包含"岗位名称"的span元素，然后获取下一个p元素
    const spans = document.querySelectorAll('span');
    for (let span of spans) {
        if (span.textContent.includes('岗位名称')) {
            const parentDiv = span.closest('div');
            if (parentDiv) {
                const pElement = parentDiv.querySelector('p');
                if (pElement) {
                    return pElement.textContent.trim();
                }
            }
        }
    }
    
    // 从URL参数或全局变量获取
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('jobTitle') || window.currentJobTitle || null;
}

// 获取公司名称
function getCompanyName() {
    // 从页面中获取公司名称 - 查找包含"公司名称"的span元素，然后获取下一个p元素
    const spans = document.querySelectorAll('span');
    for (let span of spans) {
        if (span.textContent.includes('公司名称')) {
            const parentDiv = span.closest('div');
            if (parentDiv) {
                const pElement = parentDiv.querySelector('p');
                if (pElement) {
                    return pElement.textContent.trim();
                }
            }
        }
    }
    
    // 从URL参数或全局变量获取
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('companyName') || window.currentCompanyName || null;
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
            title: 'BOSS求职助手 生成结果',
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