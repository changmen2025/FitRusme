// History Page JavaScript

// 历史记录页面的进度管理（扩展main.js中的progressManager）
const historyProgressManager = {
    progressInterval: null,
    
    // 初始化进度管理
    init: () => {
        const isGenerating = localStorage.getItem('isGeneratingResume') === 'true';
        if (isGenerating) {
            historyProgressManager.startProgressSimulation();
        }
    },
    
    // 开始进度模拟
    startProgressSimulation: () => {
        let progress = 15; // 从15%开始，避免显示0%
        
        historyProgressManager.progressInterval = setInterval(() => {
            progress += Math.random() * 3; // 随机增加进度
            if (progress > 95) progress = 95; // 最多到95%，等待实际完成
            
            // 更新所有处理中的记录
            historyProgressManager.updateProcessingRecords(progress);
        }, 500);
    },
    
    // 更新处理中记录的进度
    updateProcessingRecords: (progress) => {
        const processingBadges = document.querySelectorAll('.badge-warning.processing');
        processingBadges.forEach(badge => {
            const roundedProgress = Math.round(progress);
            badge.innerHTML = `处理中 ${roundedProgress}%`;
            
            // 添加progress属性用于全局更新
            badge.setAttribute('data-progress', roundedProgress);
        });
        
        // 也更新处理中的按钮（如果存在）
        const processingButtons = document.querySelectorAll('.btn-disabled');
        processingButtons.forEach(button => {
            const spinnerIcon = button.querySelector('.fas.fa-spinner');
            if (spinnerIcon) {
                const text = button.querySelector('span') || button;
                if (text.textContent.includes('处理中')) {
                    text.textContent = `处理中 ${Math.round(progress)}%`;
                }
            }
        });
    },
    
    // 停止进度模拟
    stopProgressSimulation: () => {
        if (historyProgressManager.progressInterval) {
            clearInterval(historyProgressManager.progressInterval);
            historyProgressManager.progressInterval = null;
        }
        
        // 清除localStorage标记
        localStorage.removeItem('isGeneratingResume');
        localStorage.removeItem('generatingStartTime');
    }
};

// 简历生成记录管理
const resumeHistoryManager = {
    // 获取简历生成历史
    async fetchResumeHistory(page = 1, limit = 20, timeRange = '全部时间', type = 'all') {
        try {
            const token = localStorage.getItem('token');
            const userData = localStorage.getItem('user');
            const isLoggedIn = localStorage.getItem('isLoggedIn');
            
            console.log('=== 历史记录API调试信息 ===');
            console.log('Token存在:', !!token);
            console.log('Token长度:', token ? token.length : 0);
            console.log('用户数据存在:', !!userData);
            console.log('登录状态:', isLoggedIn);
            console.log('时间筛选:', timeRange);
            console.log('类型筛选:', type);
            
            if (!token) {
                console.log('用户未登录');
                return { records: [], pagination: null };
            }

            const url = `http://localhost:3000/api/resume/history?page=${page}&limit=${limit}&timeRange=${encodeURIComponent(timeRange)}&type=${encodeURIComponent(type)}`;
            console.log('发送API请求到:', url);
            
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            console.log('API响应状态:', response.status);
            console.log('API响应OK:', response.ok);

            if (!response.ok) {
                const errorText = await response.text();
                console.error('API错误响应:', errorText);
                console.error('响应状态码:', response.status);
                console.error('响应状态文本:', response.statusText);
                throw new Error(`获取历史记录失败: ${response.status} - ${errorText}`);
            }

            const result = await response.json();
            console.log('API响应数据:', result);
            console.log('API响应成功状态:', result.success);
            console.log('API响应数据内容:', result.data);
            
            if (result.success && result.data) {
                console.log('返回记录数量:', result.data.records ? result.data.records.length : 0);
                return result.data;
            } else {
                console.log('API返回失败或无数据，返回空记录');
                return { records: [], pagination: null };
            }
        } catch (error) {
            console.error('获取简历历史失败:', error);
            return { records: [], pagination: null };
        }
    },

    // 渲染简历记录
    renderResumeRecords(data) {
        console.log('开始渲染记录，数据:', data);
        const recordsList = document.querySelector('.records-list');
        if (!recordsList) {
            console.error('找不到 .records-list 元素');
            return;
        }

        const records = data.records || [];
        const pagination = data.pagination;
        console.log(`准备渲染 ${records.length} 条记录`);

        if (records.length === 0) {
            console.log('没有记录，显示空状态');
            recordsList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-container">
                        <div class="empty-content">
                            <h3 class="empty-title">暂无历史记录</h3>
                            <p class="empty-description">开始生成您的第一份个性化简历吧！</p>
                        </div>
                    </div>
                </div>
            `;
            
            // 隐藏分页相关元素
            this.hidePagination();
            return;
        }

        console.log('开始生成记录卡片HTML...');
        recordsList.innerHTML = records.map(record => this.createRecordCard(record)).join('');
        
        // 重新绑定事件
        this.bindRecordEvents();
        
        // 更新分页信息
        if (pagination) {
            console.log('更新分页信息:', pagination);
            console.log('分页数据结构:', {
                page: pagination.page,
                totalPages: pagination.totalPages,
                total: pagination.total,
                limit: pagination.limit
            });
            this.updatePagination(pagination);
            this.showPagination();
        } else {
            console.log('没有分页信息，隐藏分页');
            this.hidePagination();
        }
        console.log('记录渲染完成');
    },

    // 创建记录卡片
    createRecordCard(record) {
        const statusBadge = this.getStatusBadge(record.status);
        const isResume = record.generation_type === 'resume';
        const isCoverLetter = record.generation_type === 'cover_letter';
        
        // 格式化上次编辑时间
        const formatEditTime = (record) => {
            // 优先使用 updated_at，如果没有则使用 created_at
            const timeStr = record.updated_at || record.created_at;
            if (!timeStr) return '暂无编辑记录';
            
            const date = new Date(timeStr);
            const now = new Date();
            const diffMs = now - date;
            const diffMins = Math.floor(diffMs / 60000);
            const diffHours = Math.floor(diffMs / 3600000);
            const diffDays = Math.floor(diffMs / 86400000);
            
            // 相对时间显示
            if (diffMins < 1) return '刚刚编辑';
            if (diffMins < 60) return `${diffMins}分钟前编辑`;
            if (diffHours < 24) return `${diffHours}小时前编辑`;
            if (diffDays < 7) return `${diffDays}天前编辑`;
            
            // 超过7天显示具体日期时间
            return date.toLocaleString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            });
        };
        
        // 话术预览（仅用于打招呼话术）
        let contentPreview = '';
        if (isCoverLetter) {
            const content = record.content || '正在生成专业的打招呼话术...';
            contentPreview = this.truncateText(content, 100);
        }
        
        const isProcessing = record.status === 'processing';
        
        const clickHandler = isProcessing ? '' : `onclick="resumeHistoryManager.viewRecordDetail(${record.id}, '${record.generation_type}')"`;
        const cardClass = isProcessing ? 'record-card processing' : 'record-card';
        
        return `
            <div class="${cardClass}" data-id="${record.id}" data-type="${record.generation_type}" ${clickHandler}>
                <div class="record-content">
                    <div class="record-main">
                        <div class="record-header">
                            <h3 class="record-title">${record.job_title || '目标岗位'}</h3>
                            <div class="record-badges">
                                ${statusBadge}
                                ${isResume ? '<span class="badge badge-resume">超级简历</span>' : ''}
                                ${isCoverLetter ? '<span class="badge badge-cover-letter">打招呼话术</span>' : ''}
                                ${record.is_favorited ? '<span class="badge badge-info">已收藏</span>' : ''}
                            </div>
                        </div>
                        <div class="record-info">
                            <div class="info-item">
                                <i class="fas fa-building"></i>
                                <span class="font-semibold">${record.company_name || '目标公司'}</span>
                            </div>
                        </div>
                        ${isResume && !isProcessing ? `
                        <div class="record-highlights">
                            <span class="highlights-text"><i class="fas fa-edit"></i> 上次编辑时间：${formatEditTime(record)}</span>
                        </div>
                        ` : ''}
                        ${isCoverLetter && !isProcessing ? `
                        <div class="record-highlights">
                            <span class="highlights-label">话术预览：</span>
                            <span class="highlights-text">${contentPreview}</span>
                        </div>
                        ` : ''}
                        ${isProcessing ? `
                        <div class="record-highlights">
                            <span class="highlights-label">处理进度：</span>
                            ${this.createProgressBar()}
                        </div>
                        ` : ''}
                        <div class="record-time">
                            <i class="fas fa-clock"></i>
                            <span class="text-sm">创建于 ${new Date(record.created_at).toLocaleString('zh-CN')}</span>
                        </div>
                    </div>
                    <div class="record-actions">
                        <div class="action-buttons">
                            ${this.createActionButtons(record)}
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    // 截断文本，限制显示长度
    truncateText(text, maxLength = 100) {
        if (!text || text.length <= maxLength) {
            return text;
        }
        return text.substring(0, maxLength) + '...';
    },

    // 获取状态徽章
    getStatusBadge(status) {
        switch (status) {
            case 'completed':
                return '<span class="badge badge-success">已完成</span>';
            case 'processing':
                return '<span class="badge badge-warning processing">处理中 15%</span>';
            case 'failed':
                return '<span class="badge badge-error">失败</span>';
            default:
                return '<span class="badge badge-gray">未知</span>';
        }
    },

    // 创建进度条
    createProgressBar() {
        return `
            <div class="progress-container">
                <div class="progress-bar">
                    <div class="progress-fill" style="width: 60%"></div>
                </div>
                <span class="progress-text">AI正在分析岗位要求并优化简历...</span>
            </div>
        `;
    },

    // 创建操作按钮
    createActionButtons(record) {
        const isResume = record.generation_type === 'resume';
        const isCoverLetter = record.generation_type === 'cover_letter';
        
        if (record.status === 'processing') {
            return `
                <div class="processing-info">
                    <i class="fas fa-spinner fa-spin"></i>
                    <span>AI生成中...</span>
                </div>
            `;
        }

        if (record.status === 'completed') {
            if (isResume) {
                // 超级简历的按钮
                return `
                    <div class="action-buttons-row">
                        <button class="btn btn-sm btn-green edit-btn" data-id="${record.id}">
                            <i class="fas fa-edit"></i>
                            继续编辑
                        </button>
                        <button class="btn btn-sm btn-blue preview-btn" data-id="${record.id}">
                            <i class="fas fa-eye"></i>
                            预览
                        </button>
                    </div>
                `;
            } else if (isCoverLetter) {
                // 打招呼话术的按钮
                return `
                    <button class="btn btn-sm btn-purple view-btn" data-id="${record.id}">
                        <i class="fas fa-eye"></i>
                        查看
                    </button>
                    <button class="btn btn-sm btn-gray copy-btn" data-id="${record.id}">
                        <i class="fas fa-copy"></i>
                        复制话术
                    </button>
                `;
            }
        }

        return '';
    },

    // 绑定记录事件
    bindRecordEvents() {
        // 🆕 继续编辑
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation(); // 阻止事件冒泡
                const recordId = e.target.closest('.edit-btn').dataset.id;
                this.editGenerationRecord(recordId);
            });
        });

        // 🆕 预览简历
        document.querySelectorAll('.preview-btn').forEach(btn => {
            console.log('绑定预览按钮事件:', btn);
            btn.addEventListener('click', (e) => {
                console.log('预览按钮被点击');
                e.stopPropagation(); // 阻止事件冒泡
                const recordId = e.target.closest('.preview-btn').dataset.id;
                console.log('记录ID:', recordId);
                this.previewResume(recordId);
            });
        });

        // 查看详情
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation(); // 阻止事件冒泡
                const recordId = e.target.closest('.view-btn').dataset.id;
                this.viewResumeDetail(recordId);
            });
        });

        // 复制简历
        document.querySelectorAll('.copy-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation(); // 阻止事件冒泡
                const recordId = e.target.closest('.copy-btn').dataset.id;
                this.copyResume(recordId);
            });
        });

        // 下载简历
        document.querySelectorAll('.download-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation(); // 阻止事件冒泡
                const recordId = e.target.closest('.download-btn').dataset.id;
                this.downloadResume(recordId);
            });
        });

        // 收藏/取消收藏
        document.querySelectorAll('.favorite-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation(); // 阻止事件冒泡
                const recordId = e.target.closest('.favorite-btn').dataset.id;
                this.toggleFavorite(recordId);
            });
        });

        // 删除记录
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation(); // 阻止事件冒泡
                const recordId = e.target.closest('.delete-btn').dataset.id;
                showConfirmModal(recordId);
            });
        });
    },

    // 查看记录详情（点击卡片时调用）
    viewRecordDetail(recordId, recordType) {
        if (recordType === 'resume') {
            // 超级简历卡片点击时跳转到编辑器
            this.editGenerationRecord(recordId);
        } else if (recordType === 'cover_letter') {
            // 跳转到打招呼话术结果页面
            window.location.href = `results.html?id=${recordId}&type=cover_letter`;
        }
    },

    // 查看详情
    viewResumeDetail(recordId) {
        const recordCard = document.querySelector(`[data-id="${recordId}"]`);
        const recordType = recordCard.dataset.type;
        
        if (recordType === 'resume') {
            // 跳转到超级简历结果页面
            window.location.href = `results.html?id=${recordId}&type=resume`;
        } else if (recordType === 'cover_letter') {
            // 跳转到打招呼话术结果页面
            window.location.href = `results.html?id=${recordId}&type=cover_letter`;
        }
    },

    // 复制内容
    async copyResume(recordId) {
        const recordCard = document.querySelector(`[data-id="${recordId}"]`);
        const recordType = recordCard.dataset.type;
        
        try {
            const token = localStorage.getItem('token');
            let response;
            
            if (recordType === 'resume') {
                response = await fetch(`http://localhost:3000/api/resume/${recordId}`, {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
            } else if (recordType === 'cover_letter') {
                response = await fetch(`http://localhost:3000/api/generate/cover-letter/${recordId}`, {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
            }
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    let content = '';
                    if (recordType === 'resume' && result.data.optimizedResumeContent) {
                        content = result.data.optimizedResumeContent;
                    } else if (recordType === 'cover_letter' && result.data.coverLetterContent) {
                        content = result.data.coverLetterContent;
                    }
                    
                    if (content) {
                        await navigator.clipboard.writeText(content);
                        showToast(recordType === 'resume' ? '简历内容已复制到剪贴板' : '话术内容已复制到剪贴板');
                    }
                }
            }
        } catch (error) {
            console.error('复制内容失败:', error);
            showToast('复制失败，请重试');
        }
    },

    // 下载简历
    downloadResume(recordId) {
        showToast('下载功能开发中...');
    },

    // 切换收藏状态
    async toggleFavorite(recordId) {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`http://localhost:3000/api/resume/${recordId}/favorite`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    const btn = document.querySelector(`[data-id="${recordId}"].favorite-btn`);
                    if (btn) {
                        btn.classList.toggle('active');
                        showToast(result.data.isFavorite ? '已添加到收藏' : '已取消收藏');
                    }
                }
            }
        } catch (error) {
            console.error('切换收藏状态失败:', error);
            showToast('操作失败，请重试');
        }
    },

    // 🆕 预览简历 - 在当前页面显示预览弹窗
    async previewResume(recordId) {
        try {
            console.log('=== 预览简历 ===');
            console.log('记录ID:', recordId);
            
            const token = localStorage.getItem('token');
            if (!token) {
                showToast('请先登录', 'error');
                window.location.href = 'login.html';
                return;
            }
            
            // 调用后端API获取记录详情
            const response = await fetch(`http://localhost:3000/api/generate/generation-record/${recordId}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (!response.ok) {
                throw new Error('获取记录失败');
            }
            
            const result = await response.json();
            console.log('获取到的记录:', result);
            
            if (result.success && result.data) {
                const { resumeData, jobTitle, companyName, jdContent } = result.data;
                
                console.log('准备显示预览弹窗');
                // 在当前页面显示预览弹窗
                this.showResumePreviewModal(resumeData, jobTitle, companyName);
            } else {
                throw new Error(result.message || '数据格式错误');
            }
            
        } catch (error) {
            console.error('预览失败:', error);
            showToast('预览失败: ' + error.message, 'error');
        }
    },

    // 🆕 显示简历预览弹窗（完全复制编辑器页面的预览功能）
    showResumePreviewModal(resumeData, jobTitle, companyName) {
        console.log('显示预览弹窗，数据:', resumeData);
        
        // 创建预览弹窗HTML（完全复制编辑器页面的HTML结构）
        const modalHTML = `
            <div id="resumePreviewModal" class="fixed inset-0 bg-black bg-opacity-50 items-center justify-center z-50 flex">
                <div class="bg-white rounded-lg w-[90vw] max-w-5xl max-h-[90vh] flex flex-col">
                    <div class="flex items-center justify-between p-6 border-b border-gray-200">
                        <h3 class="text-xl font-bold text-gray-800">📄 简历预览</h3>
                        <button id="closeResumePreviewBtn" class="text-gray-400 hover:text-gray-600 text-2xl">×</button>
                    </div>
                    <div class="flex-1 overflow-y-auto p-6 bg-gray-50">
                        <div class="bg-white max-w-3xl mx-auto p-12 shadow-lg" id="resumePreviewContent">
                            ${this.generateResumePreviewContent(resumeData, jobTitle, companyName)}
                        </div>
                    </div>
                    <div class="flex items-center justify-end p-6 border-t border-gray-200 space-x-3">
                        <button id="exportPdfFromPreview" class="bg-blue-500 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-600">
                            📥 导出PDF
                        </button>
                        <button id="editFromPreview" class="bg-green-500 text-white px-6 py-2 rounded-lg font-semibold hover:bg-green-600">
                            ✏️ 继续编辑
                        </button>
                        <button id="closeResumePreviewBtn2" class="px-6 py-2 text-gray-600 hover:text-gray-800">关闭</button>
                    </div>
                </div>
            </div>
        `;
        
        // 移除已存在的弹窗
        const existingModal = document.getElementById('resumePreviewModal');
        if (existingModal) {
            existingModal.remove();
        }
        
        // 添加新弹窗到页面
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // 绑定事件
        this.bindResumePreviewModalEvents();
        
        // 显示弹窗
        document.body.style.overflow = 'hidden';
        console.log('预览弹窗已添加到页面');
    },

    // 🆕 生成简历预览内容（完全复制编辑器页面的预览逻辑）
    generateResumePreviewContent(resumeData, jobTitle, companyName) {
        console.log('生成预览内容，数据:', resumeData);
        if (!resumeData) {
            return '<p class="text-gray-500">暂无简历数据</p>';
        }
        
        // 生成个人信息HTML（完全复制编辑器页面的逻辑）
        let personalInfoHTML = '';
        if (resumeData.personalInfo) {
            const info = resumeData.personalInfo;
            const contactInfo = [];
            if (info.phone) contactInfo.push(`<span>${info.phone}</span>`);
            if (info.email) contactInfo.push(`<span>${info.email}</span>`);
            if (info.location) contactInfo.push(`<span>${info.location}</span>`);
            
            personalInfoHTML = `
                <div class="text-center border-b pb-4">
                    <h1 class="text-3xl font-bold">${info.name || '未填写'}</h1>
                    ${contactInfo.length > 0 ? `
                        <div class="text-sm text-gray-600 mt-2">
                            ${contactInfo.join(' | ')}
                        </div>
                    ` : ''}
                    ${info.gender || info.age || info.experience ? `
                        <div class="text-sm text-gray-500 mt-1">
                            ${[info.gender, info.age ? info.age + '岁' : '', info.experience].filter(Boolean).join(' | ')}
                        </div>
                    ` : ''}
                </div>
            `;
        }
        
        // 生成各个模块的HTML（使用与编辑器页面相同的结构）
        let sectionsHTML = '';
        
        // 个人优势
        if (resumeData.advantage) {
            sectionsHTML += `
                <div class="resume-section">
                    <div class="section-title">💡 个人优势</div>
                    <div class="text-gray-700 text-sm leading-relaxed">${resumeData.advantage}</div>
                </div>
            `;
        }
        
        // 工作经历
        if (resumeData.workExperience && resumeData.workExperience.length > 0) {
            sectionsHTML += `
                <div class="resume-section">
                    <div class="section-title">💼 工作经历</div>
            `;
            resumeData.workExperience.forEach(work => {
                sectionsHTML += `
                    <div class="experience-item">
                        <div class="flex justify-between items-start mb-2">
                            <div>
                                <div class="font-semibold text-gray-800">${work.position || '职位'}</div>
                                <div class="text-sm text-gray-600">${work.company || '公司'}</div>
                            </div>
                            <div class="text-sm text-gray-500">${work.startDate || ''} - ${work.endDate || '至今'}</div>
                        </div>
                        <div class="text-sm text-gray-700 space-y-1">${work.description || ''}</div>
                    </div>
                `;
            });
            sectionsHTML += `</div>`;
        }
        
        // 项目经历
        if (resumeData.projectExperience && resumeData.projectExperience.length > 0) {
            sectionsHTML += `
                <div class="resume-section">
                    <div class="section-title">🚀 项目经历</div>
            `;
            resumeData.projectExperience.forEach(project => {
                sectionsHTML += `
                    <div class="experience-item">
                        <div class="flex justify-between items-start mb-2">
                            <div class="font-semibold text-gray-800">${project.name || '项目名称'}</div>
                            <div class="text-sm text-gray-500">${project.startDate || ''} - ${project.endDate || ''}</div>
                        </div>
                        <div class="text-sm text-gray-700 space-y-1">
                            <p><span class="font-semibold">项目描述：</span>${project.description || ''}</p>
                            ${project.achievements ? `<p><span class="font-semibold">项目成果：</span>${project.achievements}</p>` : ''}
                        </div>
                    </div>
                `;
            });
            sectionsHTML += `</div>`;
        }
        
        // 教育经历
        if (resumeData.education && resumeData.education.length > 0) {
            sectionsHTML += `
                <div class="resume-section">
                    <div class="section-title">🎓 教育经历</div>
            `;
            resumeData.education.forEach(edu => {
                sectionsHTML += `
                    <div class="experience-item">
                        <div class="flex justify-between items-start mb-2">
                            <div>
                                <div class="font-semibold text-gray-800">${edu.degree || '学历'}</div>
                                <div class="text-sm text-gray-600">${edu.school || '学校'}</div>
                            </div>
                            <div class="text-sm text-gray-500">${edu.startDate || ''} - ${edu.endDate || ''}</div>
                        </div>
                        ${edu.major ? `<div class="text-sm text-gray-700">专业：${edu.major}</div>` : ''}
                    </div>
                `;
            });
            sectionsHTML += `</div>`;
        }
        
        // 技能
        if (resumeData.skills && resumeData.skills.length > 0) {
            sectionsHTML += `
                <div class="resume-section">
                    <div class="section-title">🏆 技能证书</div>
                    <div class="text-sm text-gray-700 space-y-2">
                        <div class="flex items-center space-x-2">
                            <span class="font-semibold">专业技能：</span>
                            <div class="flex flex-wrap gap-2">
            `;
            resumeData.skills.forEach(skill => {
                sectionsHTML += `<span class="bg-blue-100 text-blue-800 px-2 py-1 rounded">${skill}</span>`;
            });
            sectionsHTML += `
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }
        
        const result = `
            <div class="space-y-6">
                ${personalInfoHTML}
                ${sectionsHTML}
            </div>
        `;
        console.log('生成的预览HTML:', result);
        return result;
    },

    // 🆕 绑定简历预览弹窗事件（完全复制编辑器页面的关闭逻辑）
    bindResumePreviewModalEvents() {
        // 关闭弹窗（使用与编辑器页面相同的方式）
        document.getElementById('closeResumePreviewBtn').addEventListener('click', () => {
            document.getElementById('resumePreviewModal').classList.add('hidden');
            document.getElementById('resumePreviewModal').classList.remove('flex');
            document.body.style.overflow = '';
        });

        document.getElementById('closeResumePreviewBtn2').addEventListener('click', () => {
            document.getElementById('resumePreviewModal').classList.add('hidden');
            document.getElementById('resumePreviewModal').classList.remove('flex');
            document.body.style.overflow = '';
        });
        
        // 导出PDF
        const exportBtn = document.getElementById('exportPdfFromPreview');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                showToast('PDF导出功能开发中...', 'info');
            });
        }
        
        // 继续编辑
        const editBtn = document.getElementById('editFromPreview');
        if (editBtn) {
            editBtn.addEventListener('click', () => {
                document.getElementById('resumePreviewModal').classList.add('hidden');
                document.getElementById('resumePreviewModal').classList.remove('flex');
                document.body.style.overflow = '';
                showToast('跳转到编辑器...', 'info');
            });
        }
    },

    // 🆕 继续编辑生成记录
    async editGenerationRecord(recordId) {
        try {
            console.log('=== 继续编辑记录 ===');
            console.log('记录ID:', recordId);
            
            showToast('正在加载简历数据...', 'info');
            
            const token = localStorage.getItem('token');
            if (!token) {
                showToast('请先登录', 'error');
                window.location.href = 'login.html';
                return;
            }
            
            // 调用后端API获取记录详情
            const response = await fetch(`http://localhost:3000/api/generate/generation-record/${recordId}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (!response.ok) {
                throw new Error('获取记录失败');
            }
            
            const result = await response.json();
            console.log('获取到的记录:', result);
            
            if (result.success && result.data) {
                const { resumeData, jobTitle, companyName, jdContent, recordId: id } = result.data;
                
                // 将数据存入 localStorage，供编辑器页面使用
                localStorage.setItem('currentResume', JSON.stringify(resumeData));
                localStorage.setItem('jobTitle', jobTitle || '');
                localStorage.setItem('companyName', companyName || '');
                localStorage.setItem('currentJD', jdContent || '');
                localStorage.setItem('currentRecordId', id); // 记录ID，用于后续更新
                
                console.log('数据已存入localStorage，准备跳转到编辑器');
                
                // 跳转到简历编辑器页面
                window.location.href = 'resume-editor.html';
            } else {
                throw new Error(result.message || '数据格式错误');
            }
            
        } catch (error) {
            console.error('继续编辑失败:', error);
            showToast('加载失败: ' + error.message, 'error');
        }
    },

    // 删除记录
    async deleteRecord(recordId) {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`http://localhost:3000/api/resume/${recordId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    showToast('记录已删除');
                    // 重新加载记录
                    await this.loadResumeHistory();
                }
            } else {
                throw new Error('删除失败');
            }
        } catch (error) {
            console.error('删除记录失败:', error);
            showToast('删除失败，请重试');
        }
    },

    // 加载简历历史
    async loadResumeHistory(page = 1, timeRange = '全部时间', type = 'all') {
        console.log(`=== 开始加载第 ${page} 页数据 ===`);
        console.log('时间筛选:', timeRange);
        console.log('类型筛选:', type);
        console.log('当前localStorage内容:', {
            token: localStorage.getItem('token') ? '存在' : '不存在',
            user: localStorage.getItem('user') ? '存在' : '不存在',
            isLoggedIn: localStorage.getItem('isLoggedIn')
        });
        
        const data = await this.fetchResumeHistory(page, 20, timeRange, type);
        console.log('获取到的数据:', data);
        console.log('数据中的记录数量:', data.records ? data.records.length : 0);
        
        this.renderResumeRecords(data);
        console.log('=== 数据加载完成 ===');
    },

    // 显示分页元素
    showPagination() {
        const paginationWrapper = document.querySelector('.pagination-wrapper');
        
        console.log('显示分页元素:', {
            paginationWrapper: !!paginationWrapper,
            hasHiddenClass: paginationWrapper ? paginationWrapper.classList.contains('hidden') : 'N/A'
        });
        
        if (paginationWrapper) {
            paginationWrapper.classList.remove('hidden');
            paginationWrapper.style.display = 'block';
            console.log('分页元素已显示');
        } else {
            console.log('分页元素未找到');
        }
    },
    
    // 隐藏分页元素
    hidePagination() {
        const paginationWrapper = document.querySelector('.pagination-wrapper');
        
        if (paginationWrapper) {
            paginationWrapper.classList.add('hidden');
            paginationWrapper.style.display = 'none';
        }
    },

    // 更新分页信息
    updatePagination(pagination) {
        const paginationContainer = document.querySelector('.pagination');
        const paginationText = document.querySelector('.pagination-text');
        
        if (!paginationContainer || !paginationText || !pagination) {
            console.log('分页元素未找到:', {
                paginationContainer: !!paginationContainer,
                paginationText: !!paginationText,
                pagination: !!pagination
            });
            return;
        }

        const { page, totalPages, total, limit } = pagination;
        
        // 如果只有一页或没有记录，隐藏分页
        if (totalPages <= 1) {
            this.hidePagination();
            return;
        }
        
        // 生成分页按钮
        let paginationHTML = '';
        
        // 上一页按钮
        if (page > 1) {
            paginationHTML += `<button class="pagination-btn" data-page="${page - 1}">
                <i class="fas fa-chevron-left"></i>
            </button>`;
        } else {
            paginationHTML += `<button class="pagination-btn" disabled>
                <i class="fas fa-chevron-left"></i>
            </button>`;
        }
        
        // 页码按钮
        const startPage = Math.max(1, page - 2);
        const endPage = Math.min(totalPages, page + 2);
        
        if (startPage > 1) {
            paginationHTML += `<button class="pagination-btn" data-page="1">1</button>`;
            if (startPage > 2) {
                paginationHTML += `<span class="pagination-dots">...</span>`;
            }
        }
        
        for (let i = startPage; i <= endPage; i++) {
            const activeClass = i === page ? 'active' : '';
            paginationHTML += `<button class="pagination-btn ${activeClass}" data-page="${i}">${i}</button>`;
        }
        
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                paginationHTML += `<span class="pagination-dots">...</span>`;
            }
            paginationHTML += `<button class="pagination-btn" data-page="${totalPages}">${totalPages}</button>`;
        }
        
        // 下一页按钮
        if (page < totalPages) {
            paginationHTML += `<button class="pagination-btn" data-page="${page + 1}">
                <i class="fas fa-chevron-right"></i>
            </button>`;
        } else {
            paginationHTML += `<button class="pagination-btn" disabled>
                <i class="fas fa-chevron-right"></i>
            </button>`;
        }
        
        paginationContainer.innerHTML = paginationHTML;
        
        // 绑定分页按钮事件
        this.bindPaginationEvents();
        
        // 更新分页信息显示
        const startRecord = (page - 1) * limit + 1;
        const endRecord = Math.min(page * limit, total);
        paginationText.textContent = `显示 ${startRecord}-${endRecord} 条，共 ${total} 条记录`;
    },

    // 绑定分页事件
    bindPaginationEvents() {
        document.querySelectorAll('.pagination-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.preventDefault();
                
                // 忽略禁用按钮和当前页按钮
                if (btn.disabled || btn.classList.contains('active')) {
                    return;
                }
                
                const page = parseInt(btn.dataset.page);
                if (page) {
                    // 滚动到顶部
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    await this.loadResumeHistory(page);
                }
            });
        });
    },

    // 轮询检查处理中的记录
    startPolling() {
        setInterval(async () => {
            const processingRecords = document.querySelectorAll('.record-card[data-id]');
            const processingIds = Array.from(processingRecords)
                .map(card => card.dataset.id)
                .filter(id => {
                    const card = document.querySelector(`[data-id="${id}"]`);
                    const badge = card.querySelector('.badge-warning');
                    return badge && badge.textContent.includes('处理中');
                });

            if (processingIds.length > 0) {
                // 获取当前页码
                const activePageBtn = document.querySelector('.pagination-btn.active');
                const currentPage = activePageBtn ? parseInt(activePageBtn.dataset.page) || 1 : 1;
                
                // 重新加载当前页记录以更新状态
                await this.loadResumeHistory(currentPage);
            }
        }, 5000); // 每5秒检查一次
    },

    // 获取用户统计信息
    async fetchUserStats() {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                console.log('用户未登录');
                return null;
            }

            const response = await fetch('http://localhost:3000/api/resume/stats', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error('获取统计信息失败');
            }

            const result = await response.json();
            return result.success ? result.data : null;
        } catch (error) {
            console.error('获取用户统计失败:', error);
            return null;
        }
    },

    // 更新统计信息显示
    async updateStatsDisplay() {
        const stats = await this.fetchUserStats();
        if (!stats) return;

        // 更新统计卡片
        const statCards = document.querySelectorAll('.stat-card');
        if (statCards.length >= 4) {
            statCards[0].querySelector('.stat-number').textContent = stats.totalGenerations || 0;
            statCards[1].querySelector('.stat-number').textContent = stats.dailyGenerations || 0;
            statCards[2].querySelector('.stat-number').textContent = stats.remainingToday || 0;
            statCards[3].querySelector('.stat-number').textContent = (stats.favoritedResumes || 0) + (stats.favoritedCoverLetters || 0);
        }
    },

    // 处理退出登录（由main.js统一管理用户状态）
    handleLogout() {
        // 清除本地存储
        localStorage.removeItem('token');
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('user');
        // 跳转到登录页面
        window.location.href = 'login.html';
    }
};

// 语言切换功能（使用main.js中的全局currentLang）
function toggleLanguage() {
    // 使用main.js中的语言切换功能
    if (window.app && window.app.toggleLanguage) {
        window.app.toggleLanguage();
    }
}

// 搜索功能
function initSearch() {
    const searchInput = document.querySelector('.search-input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const records = document.querySelectorAll('.record-card');
            const recordsList = document.querySelector('.records-list');
            const paginationContainer = document.querySelector('.pagination-container');
            
            let visibleCount = 0;
            
            records.forEach(record => {
                const text = record.textContent.toLowerCase();
                if (text.includes(searchTerm)) {
                    record.style.display = 'block';
                    visibleCount++;
                } else {
                    record.style.display = 'none';
                }
            });
            
            // 根据搜索结果显示空状态或记录列表
            if (searchTerm && visibleCount === 0) {
                showSearchEmptyState(searchTerm);
                if (paginationContainer) paginationContainer.classList.add('hidden');
            } else if (!searchTerm) {
                // 清空搜索时，恢复原始状态
                hideEmptyState();
                if (paginationContainer) paginationContainer.classList.remove('hidden');
            } else {
                hideEmptyState();
                if (paginationContainer) paginationContainer.classList.remove('hidden');
            }
        });
    }
}

// 显示搜索无结果的空状态
function showSearchEmptyState(searchTerm) {
    const recordsList = document.querySelector('.records-list');
    
    recordsList.innerHTML = `
        <div class="empty-state">
            <div class="empty-state-container">
                <!-- 内容区域 -->
                <div class="empty-content">
                    <h3 class="empty-title">
                        未找到相关记录
                    </h3>
                    <p class="empty-description">
                        没有找到包含 "<strong>${searchTerm}</strong>" 的记录，试试其他关键词吧
                    </p>
                </div>
            </div>
        </div>
    `;
}

// 清空搜索
function clearSearch() {
    const searchInput = document.querySelector('.search-input');
    if (searchInput) {
        searchInput.value = '';
        searchInput.dispatchEvent(new Event('input'));
    }
}

// 时间筛选功能
function initTimeFilter() {
    const timeFilter = document.getElementById('timeFilter');
    if (timeFilter) {
        timeFilter.addEventListener('change', async (e) => {
            const selectedTime = e.target.value;
            console.log('时间筛选变更:', selectedTime);
            
            // 获取当前类型筛选值
            const typeFilter = document.getElementById('typeFilter');
            const selectedType = typeFilter ? typeFilter.value : 'all';
            
            await loadFilteredData(selectedTime, selectedType);
        });
    }
}

// 类型筛选功能
function initTypeFilter() {
    const typeFilter = document.getElementById('typeFilter');
    if (typeFilter) {
        typeFilter.addEventListener('change', async (e) => {
            const selectedType = e.target.value;
            console.log('类型筛选变更:', selectedType);
            
            // 获取当前时间筛选值
            const timeFilter = document.getElementById('timeFilter');
            const selectedTime = timeFilter ? timeFilter.value : '全部时间';
            
            await loadFilteredData(selectedTime, selectedType);
        });
    }
}

// 统一的筛选数据加载函数
async function loadFilteredData(timeRange, type) {
    // 显示加载状态
    const recordsList = document.querySelector('.records-list');
    const emptyState = document.getElementById('emptyState');
    const paginationContainer = document.querySelector('.pagination-container');
    
    if (recordsList) {
        recordsList.innerHTML = '<div class="loading">正在加载...</div>';
    }
    
    try {
        // 调用API重新加载数据
        await resumeHistoryManager.loadResumeHistory(1, timeRange, type);
        console.log('筛选数据加载完成');
    } catch (error) {
        console.error('筛选加载失败:', error);
        if (recordsList) {
            recordsList.innerHTML = '<div class="error">加载失败，请重试</div>';
        }
    }
}

// 显示筛选后的空状态
function showFilteredEmptyState(selectedTime) {
    const recordsList = document.querySelector('.records-list');
    const emptyState = document.getElementById('emptyState');
    
    // 根据筛选条件显示不同的空状态内容
    const timeLabels = {
        '今天': '今天',
        '本周': '本周',
        '本月': '本月',
        '全部时间': '全部时间'
    };
    
    const timeLabel = timeLabels[selectedTime] || '选定时间';
    
    recordsList.innerHTML = `
        <div class="empty-state">
            <div class="empty-state-container">
                <!-- 内容区域 -->
                <div class="empty-content">
                    <h3 class="empty-title">
                        ${timeLabel}暂无记录
                    </h3>
                    <p class="empty-description">
                        在${timeLabel}还没有生成任何简历或话术记录，换个时间范围试试吧
                    </p>
                </div>
            </div>
        </div>
    `;
}

// 隐藏空状态
function hideEmptyState() {
    const recordsList = document.querySelector('.records-list');
    const emptyState = document.getElementById('emptyState');
    
    if (emptyState) {
        emptyState.classList.add('hidden');
    }
    
    // 确保记录列表容器可见
    if (recordsList) {
        recordsList.style.display = 'block';
    }
}

// 重置时间筛选
function resetTimeFilter() {
    const timeFilter = document.querySelector('.filter-select');
    if (timeFilter) {
        timeFilter.value = '全部时间';
        timeFilter.dispatchEvent(new Event('change'));
    }
}

// 收藏功能
function initFavorite() {
    document.querySelectorAll('.favorite-btn').forEach(heart => {
        heart.addEventListener('click', (e) => {
            e.preventDefault();
            if (heart.classList.contains('active')) {
                heart.classList.remove('active');
                showToast('已取消收藏');
            } else {
                heart.classList.add('active');
                showToast('已添加到收藏');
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
                showToast('求职话术已复制到剪贴板');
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
                button.innerHTML = '<i class="fas fa-spinner fa-spin"></i>下载中...';
                button.disabled = true;
                
                setTimeout(() => {
                    button.innerHTML = originalHTML;
                    button.disabled = false;
                    showToast('文件下载完成');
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
            showToast('批量导出功能开发中...');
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
let currentDeleteId = null;

function showConfirmModal(recordId) {
    currentDeleteId = recordId;
    document.getElementById('confirmModal').classList.remove('hidden');
}

function deleteRecord() {
    if (currentDeleteId) {
        resumeHistoryManager.deleteRecord(currentDeleteId);
        currentDeleteId = null;
    }
    closeConfirmModal();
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

// 初始化历史页面功能
function initHistoryPage() {
    // 绑定语言切换按钮事件
    const langToggleBtn = document.querySelector('.lang-toggle-btn');
    if (langToggleBtn) {
        langToggleBtn.addEventListener('click', toggleLanguage);
    }
    
    // 初始化所有功能
    initSearch();
    initTimeFilter();
    initTypeFilter(); // 新增类型筛选初始化
    initFavorite();
    initDelete();
    initCopy();
    initView();
    initDownload();
    initNewResume();
    initBatchExport();
    initMobileMenu();
    
    // 初始化进度管理
    historyProgressManager.init();
    
    // 初始化简历历史管理
    resumeHistoryManager.loadResumeHistory();
    resumeHistoryManager.updateStatsDisplay();
    resumeHistoryManager.startPolling();
}

// 页面加载完成后初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHistoryPage);
} else {
    initHistoryPage();
}