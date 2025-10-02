// History Page JavaScript

// 语言切换功能
let currentLang = 'zh';

// 生成中状态管理
const generatingStatusManager = {
    isGenerating: false,
    startTime: null,
    progressInterval: null,
    timeInterval: null,
    
    // 初始化生成中状态
    init: () => {
        const isGenerating = localStorage.getItem('isGeneratingResume') === 'true';
        const isCompleted = localStorage.getItem('resumeGenerationCompleted') === 'true';
        
        if (isGenerating) {
            generatingStatusManager.showGeneratingStatus();
        } else if (isCompleted) {
            generatingStatusManager.showCompletedStatus();
        }
    },
    
    // 显示生成中状态
    showGeneratingStatus: () => {
        const generatingStatus = document.getElementById('generatingStatus');
        if (generatingStatus) {
            generatingStatus.style.display = 'block';
            generatingStatusManager.isGenerating = true;
            generatingStatusManager.startTime = parseInt(localStorage.getItem('generatingStartTime')) || Date.now();
            generatingStatusManager.startProgressAnimation();
            generatingStatusManager.startTimeUpdate();
        }
    },
    
    // 隐藏生成中状态
    hideGeneratingStatus: () => {
        const generatingStatus = document.getElementById('generatingStatus');
        if (generatingStatus) {
            generatingStatus.style.display = 'none';
            generatingStatusManager.isGenerating = false;
            generatingStatusManager.stopProgressAnimation();
            generatingStatusManager.stopTimeUpdate();
            localStorage.removeItem('isGeneratingResume');
            localStorage.removeItem('generatingStartTime');
        }
    },
    
    // 开始进度动画
    startProgressAnimation: () => {
        let progress = 0;
        const progressFill = document.getElementById('progressFill');
        const progressText = document.getElementById('progressText');
        
        generatingStatusManager.progressInterval = setInterval(() => {
            progress += Math.random() * 3; // 随机增加进度
            if (progress > 95) progress = 95; // 最多到95%，等待实际完成
            
            if (progressFill) {
                progressFill.style.width = `${progress}%`;
            }
            if (progressText) {
                progressText.textContent = `${Math.round(progress)}%`;
            }
        }, 500);
    },
    
    // 停止进度动画
    stopProgressAnimation: () => {
        if (generatingStatusManager.progressInterval) {
            clearInterval(generatingStatusManager.progressInterval);
            generatingStatusManager.progressInterval = null;
        }
    },
    
    // 开始时间更新
    startTimeUpdate: () => {
        const generatingTime = document.getElementById('generatingTime');
        
        generatingStatusManager.timeInterval = setInterval(() => {
            if (generatingStatusManager.startTime && generatingTime) {
                const elapsed = Math.floor((Date.now() - generatingStatusManager.startTime) / 1000);
                generatingTime.textContent = `已用时: ${elapsed}秒`;
            }
        }, 1000);
    },
    
    // 停止时间更新
    stopTimeUpdate: () => {
        if (generatingStatusManager.timeInterval) {
            clearInterval(generatingStatusManager.timeInterval);
            generatingStatusManager.timeInterval = null;
        }
    },
    
    // 显示完成状态
    showCompletedStatus: () => {
        const generatingStatus = document.getElementById('generatingStatus');
        if (generatingStatus) {
            generatingStatus.style.display = 'block';
            
            // 更新内容为完成状态
            const title = generatingStatus.querySelector('.generating-title');
            const description = generatingStatus.querySelector('.generating-description');
            const progressFill = document.getElementById('progressFill');
            const progressText = document.getElementById('progressText');
            const generatingTime = document.getElementById('generatingTime');
            const completedResumeId = localStorage.getItem('completedResumeId');
            
            if (title) {
                title.textContent = '简历生成完成！';
            }
            if (description) {
                description.textContent = '您的超级简历已成功生成，点击下方按钮查看结果';
            }
            if (progressFill) {
                progressFill.style.width = '100%';
                progressFill.style.background = 'linear-gradient(90deg, #10b981, #059669)';
            }
            if (progressText) {
                progressText.textContent = '100%';
            }
            if (generatingTime) {
                generatingTime.innerHTML = `
                    <div class="click-hint">
                        <i class="fas fa-hand-pointer"></i>
                        点击卡片查看简历结果
                    </div>
                `;
            }
            
            // 添加点击事件到整个卡片
            const card = generatingStatus.querySelector('.generating-card');
            if (card) {
                card.style.cursor = 'pointer';
                card.addEventListener('click', () => {
                    window.location.href = `results.html?id=${completedResumeId}&type=resume`;
                });
            }
            
            // 添加完成动画
            generatingStatus.querySelector('.generating-card').classList.add('completed');
            
            // 清除完成状态标记
            localStorage.removeItem('resumeGenerationCompleted');
            localStorage.removeItem('completedResumeId');
        }
    },
    
    // 完成生成
    completeGenerating: () => {
        const progressFill = document.getElementById('progressFill');
        const progressText = document.getElementById('progressText');
        
        if (progressFill) {
            progressFill.style.width = '100%';
        }
        if (progressText) {
            progressText.textContent = '100%';
        }
        
        // 延迟隐藏，让用户看到完成状态
        setTimeout(() => {
            generatingStatusManager.hideGeneratingStatus();
        }, 1000);
    }
};

// 简历生成记录管理
const resumeHistoryManager = {
    // 获取简历生成历史
    async fetchResumeHistory(page = 1, limit = 5) {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                console.log('用户未登录');
                return { records: [], pagination: null };
            }

            const response = await fetch(`http://localhost:3000/api/resume/history?page=${page}&limit=${limit}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error('获取历史记录失败');
            }

            const result = await response.json();
            return result.success ? result.data : { records: [], pagination: null };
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
                    <div class="empty-icon">
                        <i class="fas fa-file-alt"></i>
                    </div>
                    <h3 class="empty-title">暂无历史记录</h3>
                    <p class="empty-description">开始生成您的第一份个性化简历吧！</p>
                    <button class="btn btn-purple" onclick="window.location.href='index.html'">
                        立即开始
                    </button>
                </div>
            `;
            return;
        }

        console.log('开始生成记录卡片HTML...');
        recordsList.innerHTML = records.map(record => this.createRecordCard(record)).join('');
        
        // 重新绑定事件
        this.bindRecordEvents();
        
        // 更新分页信息
        if (pagination) {
            console.log('更新分页信息:', pagination);
            this.updatePagination(pagination);
        }
        console.log('记录渲染完成');
    },

    // 创建记录卡片
    createRecordCard(record) {
        const statusBadge = this.getStatusBadge(record.status);
        const isResume = record.generation_type === 'resume';
        const isCoverLetter = record.generation_type === 'cover_letter';
        
        // 根据类型显示不同的内容
        let highlights = '';
        if (isResume) {
            highlights = record.highlights || '正在分析岗位要求并优化简历...';
        } else if (isCoverLetter) {
            const content = record.content || '正在生成专业的打招呼话术...';
            // 限制话术预览为两行，超出部分截断
            highlights = this.truncateText(content, 100);
        }
        
        const isProcessing = record.status === 'processing';
        
        return `
            <div class="record-card" data-id="${record.id}" data-type="${record.generation_type}" onclick="resumeHistoryManager.viewRecordDetail(${record.id}, '${record.generation_type}')">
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
                        <div class="record-highlights">
                            <span class="highlights-label">${isProcessing ? '处理进度：' : (isResume ? '优化亮点：' : '话术预览：')}</span>
                            ${isProcessing ? this.createProgressBar() : `<span class="highlights-text">${highlights}</span>`}
                        </div>
                        <div class="record-time">
                            <i class="fas fa-clock"></i>
                            <span class="text-sm">${new Date(record.created_at).toLocaleString('zh-CN')}</span>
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
                return '<span class="badge badge-warning processing">处理中</span>';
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
                <button class="btn btn-sm btn-disabled" disabled>
                    <i class="fas fa-spinner fa-spin"></i>
                    处理中
                </button>
            `;
        }

        if (record.status === 'completed') {
            if (isResume) {
                // 超级简历的按钮（取消复制简历按钮）
                return `
                    <button class="btn btn-sm btn-blue download-btn" data-id="${record.id}">
                        <i class="fas fa-download"></i>
                        下载
                    </button>
                    <button class="btn btn-sm btn-purple view-btn" data-id="${record.id}">
                        <i class="fas fa-eye"></i>
                        查看
                    </button>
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
            // 跳转到超级简历结果页面
            window.location.href = `results.html?id=${recordId}&type=resume`;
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
    async loadResumeHistory(page = 1) {
        console.log(`开始加载第 ${page} 页数据...`);
        const data = await this.fetchResumeHistory(page);
        console.log('获取到的数据:', data);
        this.renderResumeRecords(data);
    },

    // 更新分页信息
    updatePagination(pagination) {
        const paginationContainer = document.querySelector('.pagination');
        if (!paginationContainer || !pagination) return;

        const { page, totalPages, total } = pagination;
        
        // 生成分页按钮
        let paginationHTML = '';
        
        // 上一页按钮
        if (page > 1) {
            paginationHTML += `<button class="pagination-btn" data-page="${page - 1}">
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
        }
        
        paginationContainer.innerHTML = paginationHTML;
        
        // 绑定分页按钮事件
        this.bindPaginationEvents();
        
        // 更新分页信息显示
        const paginationInfo = document.querySelector('.pagination-info');
        if (paginationInfo) {
            const startRecord = (page - 1) * pagination.limit + 1;
            const endRecord = Math.min(page * pagination.limit, total);
            paginationInfo.textContent = `显示 ${startRecord}-${endRecord} 条，共 ${total} 条记录`;
        }
    },

    // 绑定分页事件
    bindPaginationEvents() {
        document.querySelectorAll('.pagination-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.preventDefault();
                const page = parseInt(btn.dataset.page);
                if (page && !btn.classList.contains('active')) {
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

    // 更新用户信息显示
    updateUserProfile() {
        const token = localStorage.getItem('token');
        if (!token) {
            // 如果没有token，跳转到登录页面
            window.location.href = 'login.html';
            return;
        }

        try {
            // 从token中解析用户信息（简单实现）
            const payload = JSON.parse(atob(token.split('.')[1]));
            const userName = payload.username || '用户';
            
            // 更新用户昵称显示
            const userNameElement = document.querySelector('.user-name');
            if (userNameElement) {
                userNameElement.textContent = userName;
            }
        } catch (error) {
            console.error('解析用户信息失败:', error);
            // 如果token无效，跳转到登录页面
            window.location.href = 'login.html';
        }
    },

    // 处理退出登录
    handleLogout() {
        localStorage.removeItem('token');
        window.location.href = 'login.html';
    }
};

// 语言切换功能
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

// 初始化所有功能
document.addEventListener('DOMContentLoaded', function() {
    // 绑定语言切换按钮事件
    const langToggleBtn = document.querySelector('.lang-toggle-btn');
    if (langToggleBtn) {
        langToggleBtn.addEventListener('click', toggleLanguage);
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
    
    // 初始化生成中状态管理
    generatingStatusManager.init();
    
    // 初始化简历历史管理
    resumeHistoryManager.loadResumeHistory();
    resumeHistoryManager.updateStatsDisplay();
    resumeHistoryManager.updateUserProfile(); // 更新用户信息
    resumeHistoryManager.startPolling();
    
    // 绑定退出登录事件
    const logoutBtn = document.querySelector('.logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            resumeHistoryManager.handleLogout();
        });
    }
});