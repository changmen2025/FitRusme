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

// 显示话术内容 - 参考results.html的专业设计
function displayCoverLetterContent(data) {
    const contentContainer = document.querySelector('.results-content-container');
    const pageTitle = document.getElementById('pageTitle');
    const pageSubtitle = document.getElementById('pageSubtitle');
    
    if (pageTitle) pageTitle.textContent = '求职话术生成完成！';
    if (pageSubtitle) pageSubtitle.textContent = '您的个性化求职话术已准备就绪';
    
    // 获取话术内容
    const coverLetterContent = data.coverLetterContent || data.content || '暂无话术内容';
    const wordCount = data.wordCount || coverLetterContent.replace(/\s/g, '').length;
    
    if (contentContainer) {
        contentContainer.innerHTML = `
            <!-- 结果展示区域 -->
            <div class="grid lg:grid-cols-2 gap-8 mb-12">
                <!-- 岗位信息区域 -->
                <div class="bg-white rounded-2xl shadow-2xl p-8">
                    <div class="text-center mb-6">
                        <div class="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <i class="fas fa-briefcase text-2xl text-blue-600"></i>
                        </div>
                        <h2 class="text-2xl font-bold text-gray-800 mb-2">
                            目标岗位信息
                        </h2>
                        <p class="text-gray-600">
                            基于此岗位要求生成的话术
                        </p>
                    </div>

                    <!-- 岗位详情 -->
                    <div class="bg-gray-50 rounded-lg p-6 mb-6">
                        <h3 class="font-semibold text-gray-800 mb-3">
                            岗位详情：
                        </h3>
                        <div class="space-y-3">
                            <div class="flex items-center">
                                <i class="fas fa-briefcase text-blue-500 mr-2"></i>
                                <span class="text-gray-700">${data.jobTitle || '目标岗位'}</span>
                            </div>
                            <div class="flex items-center">
                                <i class="fas fa-building text-blue-500 mr-2"></i>
                                <span class="text-gray-700">${data.companyName || '目标公司'}</span>
                            </div>
                            <div class="flex items-center">
                                <i class="fas fa-calendar text-blue-500 mr-2"></i>
                                <span class="text-gray-700">${new Date().toLocaleString()}</span>
                            </div>
                        </div>
                    </div>

                    <!-- 生成统计 -->
                    <div class="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 mb-6">
                        <div class="flex justify-center items-center space-x-6 text-sm">
                            <div class="text-center">
                                <div class="text-2xl font-bold text-blue-600">${wordCount}</div>
                                <div class="text-gray-500">字数</div>
                            </div>
                            <div class="w-px h-8 bg-gray-300"></div>
                            <div class="text-center">
                                <div class="text-2xl font-bold text-green-600">AI</div>
                                <div class="text-gray-500">生成</div>
                            </div>
                        </div>
                    </div>

                    <!-- 使用统计 -->
                    <div class="pt-6 border-t border-gray-200">
                        <div class="flex items-center justify-between text-sm text-gray-500">
                            <span>
                                今日剩余免费次数：
                            </span>
                            <span class="font-semibold text-blue-600">1 次</span>
                        </div>
                    </div>
                </div>

                <!-- 求职话术区域 -->
                <div class="bg-white rounded-2xl shadow-2xl p-8">
                    <div class="text-center mb-6">
                        <div class="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <i class="fas fa-comments text-2xl text-purple-600"></i>
                        </div>
                        <h2 class="text-2xl font-bold text-gray-800 mb-2">
                            求职话术
                        </h2>
                        <p class="text-gray-600">
                            200字以内的个性化打招呼话术
                        </p>
                    </div>

                    <!-- 话术内容 -->
                    <div class="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-6 mb-6">
                        <div class="text-gray-700 leading-relaxed" id="coverLetterContent">
                            ${coverLetterContent.split('\n').map(p => `<p class="mb-4">${p}</p>`).join('')}
                        </div>
                        <div class="text-right text-sm text-gray-500 mt-4">
                            <span id="wordCount">${wordCount}</span> / 200 字
                        </div>
                    </div>


                    <!-- 话术建议 -->
                    <div class="mt-6 pt-6 border-t border-gray-200">
                        <h4 class="font-semibold text-gray-800 mb-3">
                            使用建议：
                        </h4>
                        <ul class="space-y-2 text-sm text-gray-600">
                            <li class="flex items-center">
                                <i class="fas fa-lightbulb text-yellow-500 mr-2"></i>
                                可直接用于招聘平台私信
                            </li>
                            <li class="flex items-center">
                                <i class="fas fa-lightbulb text-yellow-500 mr-2"></i>
                                建议根据具体公司调整称呼
                            </li>
                            <li class="flex items-center">
                                <i class="fas fa-lightbulb text-yellow-500 mr-2"></i>
                                可配合简历一起发送
                            </li>
                        </ul>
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
        
        document.getElementById('coverLetterContent').innerHTML = newCoverLetter.split('\n').map(p => `<p class="mb-4">${p}</p>`).join('');
        document.getElementById('wordCount').textContent = newCoverLetter.replace(/\s/g, '').length;
        
        // 恢复按钮状态
        button.innerHTML = originalText;
        button.disabled = false;
        
        // 显示成功提示
        showToast('话术重新生成成功！');
    }, 2000);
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