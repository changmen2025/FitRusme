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

// 显示简历内容
function displayResumeContent(data) {
    const contentContainer = document.querySelector('.content-container');
    if (contentContainer) {
        contentContainer.innerHTML = `
            <div class="space-y-8">
                <!-- 岗位信息卡片 - 横向宽卡片 -->
                <div class="bg-white rounded-2xl shadow-xl p-8">
                    <div class="flex items-center mb-6">
                        <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mr-6">
                            <i class="fas fa-briefcase text-2xl text-green-600"></i>
                        </div>
                        <h3 class="text-2xl font-semibold text-gray-800">岗位信息</h3>
                    </div>
                    
                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div>
                            <label class="text-lg font-medium text-gray-500 block mb-3">目标岗位名称</label>
                            <div class="text-2xl text-gray-800 font-medium">${data.jobTitle || '目标岗位'}</div>
                        </div>
                        <div>
                            <label class="text-lg font-medium text-gray-500 block mb-3">目标公司名称</label>
                            <div class="text-2xl text-gray-800 font-medium">${data.companyName || '目标公司'}</div>
                        </div>
                    </div>
                </div>

                <!-- 简历内容卡片 - 横向宽卡片 -->
                <div class="bg-white rounded-2xl shadow-xl p-10">
                    <div class="text-center mb-10">
                        <div class="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                            <i class="fas fa-file-pdf text-4xl text-blue-600"></i>
                        </div>
                        <h2 class="text-4xl font-bold text-gray-800 mb-4">超级简历</h2>
                        <p class="text-xl text-gray-600">已根据岗位要求优化，突出匹配技能</p>
                    </div>

                    <!-- 简历预览信息 -->
                    <div class="bg-gray-50 rounded-xl p-10 mb-10">
                        <h3 class="text-2xl font-semibold text-gray-800 mb-6">优化亮点：</h3>
                        <div class="text-gray-700 leading-relaxed whitespace-pre-wrap text-xl">${data.optimization_highlights || '暂无优化亮点'}</div>
                    </div>

                    <!-- 下载和查看按钮 -->
                    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <button class="bg-blue-600 text-white py-6 px-8 rounded-xl font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center text-lg" onclick="downloadResume()">
                            <i class="fas fa-download mr-3 text-xl"></i>
                            下载 PDF 版本
                        </button>
                        <button class="bg-gray-600 text-white py-6 px-8 rounded-xl font-semibold hover:bg-gray-700 transition-colors flex items-center justify-center text-lg" onclick="downloadResumeWord()">
                            <i class="fas fa-file-word mr-3 text-xl"></i>
                            下载 Word 版本
                        </button>
                        <button class="bg-purple-600 text-white py-6 px-8 rounded-xl font-semibold hover:bg-purple-700 transition-colors flex items-center justify-center text-lg" onclick="viewResumeDetail()">
                            <i class="fas fa-eye mr-3 text-xl"></i>
                            查看完整简历
                        </button>
                    </div>

                    <!-- 使用统计 -->
                    <div class="mt-10 pt-8 border-t border-gray-200">
                        <div class="flex items-center justify-between text-xl text-gray-500">
                            <span>今日剩余免费次数：</span>
                            <span class="font-semibold text-blue-600">1 次</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
}

// 显示话术内容
function displayCoverLetterContent(data) {
    const contentContainer = document.querySelector('.content-container');
    if (contentContainer) {
        contentContainer.innerHTML = `
            <div class="space-y-8">
                <!-- 岗位信息卡片 - 横向宽卡片 -->
                <div class="bg-white rounded-2xl shadow-xl p-8">
                    <div class="flex items-center mb-6">
                        <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mr-6">
                            <i class="fas fa-briefcase text-2xl text-green-600"></i>
                        </div>
                        <h3 class="text-2xl font-semibold text-gray-800">岗位信息</h3>
                    </div>
                    
                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div>
                            <label class="text-lg font-medium text-gray-500 block mb-3">目标岗位名称</label>
                            <div class="text-2xl text-gray-800 font-medium">${data.jobTitle || '目标岗位'}</div>
                        </div>
                        <div>
                            <label class="text-lg font-medium text-gray-500 block mb-3">目标公司名称</label>
                            <div class="text-2xl text-gray-800 font-medium">${data.companyName || '目标公司'}</div>
                        </div>
                    </div>
                </div>

                <!-- 话术内容卡片 - 横向宽卡片 -->
                <div class="bg-white rounded-2xl shadow-xl p-10">
                    <div class="text-center mb-10">
                        <div class="w-24 h-24 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
                            <i class="fas fa-comments text-4xl text-purple-600"></i>
                        </div>
                        <h2 class="text-4xl font-bold text-gray-800 mb-4">打招呼话术</h2>
                        <p class="text-xl text-gray-600">专业的求职打招呼话术</p>
                    </div>

                    <div class="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-10 mb-10">
                        <h3 class="text-2xl font-semibold text-gray-800 mb-6">话术内容：</h3>
                        <div class="text-gray-700 leading-relaxed whitespace-pre-wrap text-xl" id="coverLetterContent">${data.coverLetterContent || '暂无内容'}</div>
                        <div class="text-right text-xl text-gray-500 mt-8">
                            <span class="font-semibold">${data.wordCount || 0} 字</span>
                        </div>
                    </div>

                    <div class="bg-yellow-50 rounded-xl p-10">
                        <h4 class="text-2xl font-semibold text-gray-800 mb-6">使用建议：</h4>
                        <ul class="space-y-4 text-xl text-gray-600">
                            <li class="flex items-center">
                                <i class="fas fa-lightbulb text-yellow-500 mr-4 text-2xl"></i>
                                可直接用于招聘平台私信
                            </li>
                            <li class="flex items-center">
                                <i class="fas fa-lightbulb text-yellow-500 mr-4 text-2xl"></i>
                                建议根据具体公司调整称呼
                            </li>
                            <li class="flex items-center">
                                <i class="fas fa-lightbulb text-yellow-500 mr-4 text-2xl"></i>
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

// 显示成功提示
function showToast(message = '操作成功') {
    // 创建提示元素
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    
    // 显示提示
    setTimeout(() => toast.classList.add('show'), 100);
    
    // 自动隐藏
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => document.body.removeChild(toast), 300);
    }, 2000);
}