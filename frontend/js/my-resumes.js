/**
 * 我的简历页面JavaScript
 * 管理用户上传的简历文件
 */

class MyResumesManager {
    constructor() {
        this.resumes = [];
        this.currentEditingResume = null;
        this.currentDeletingResume = null;
        
        this.init();
    }
    
    async init() {
        // 检查登录状态
        if (!this.checkLoginStatus()) {
            window.location.href = 'login.html';
            return;
        }
        
        // 显示用户信息
        await this.displayUserInfo();
        
        // 加载简历列表
        await this.loadResumes();
        
        // 绑定事件
        this.bindEvents();
    }
    
    /**
     * 检查登录状态
     */
    checkLoginStatus() {
        const token = localStorage.getItem('token');
        if (!token) {
            // 未登录，重定向到登录页面
            window.location.href = 'login.html';
            return false;
        }
        return true;
    }
    
    /**
     * 显示用户信息
     */
    async displayUserInfo() {
        try {
            const userInfo = localStorage.getItem('userInfo');
            if (userInfo) {
                const user = JSON.parse(userInfo);
                this.updateUserDisplay(user);
            } else {
                await this.fetchUserInfo();
            }
        } catch (error) {
            console.error('显示用户信息失败:', error);
        }
    }
    
    /**
     * 获取用户信息
     */
    async fetchUserInfo() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('http://localhost:3000/api/auth/me', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const result = await response.json();
                const user = result.data.user;
                localStorage.setItem('userInfo', JSON.stringify(user));
                this.updateUserDisplay(user);
            }
        } catch (error) {
            console.error('获取用户信息失败:', error);
        }
    }
    
    /**
     * 更新用户显示
     */
    updateUserDisplay(user) {
        const navUserAvatar = document.getElementById('navUserAvatar');
        const navUserName = document.getElementById('navUserName');
        const mobileUserAvatar = document.getElementById('mobileUserAvatar');
        const mobileUserName = document.getElementById('mobileUserName');
        
        if (navUserAvatar && navUserName) {
            navUserAvatar.textContent = user.username ? user.username.charAt(0).toUpperCase() : 'U';
            navUserName.textContent = user.username || '用户';
        }
        
        if (mobileUserAvatar && mobileUserName) {
            mobileUserAvatar.textContent = user.username ? user.username.charAt(0).toUpperCase() : 'U';
            mobileUserName.textContent = user.username || '用户';
        }
    }
    
    /**
     * 加载简历列表
     */
    async loadResumes() {
        try {
            this.showLoading();
            
            const token = localStorage.getItem('token');
            const response = await fetch('http://localhost:3000/api/resume/my-resumes', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                this.resumes = data.resumes || [];
                this.renderResumes();
            } else {
                throw new Error('加载简历列表失败');
            }
        } catch (error) {
            console.error('加载简历列表失败:', error);
            this.showError('加载简历列表失败，请刷新页面重试');
        }
    }
    
    /**
     * 渲染简历列表
     */
    renderResumes() {
        const loadingState = document.getElementById('loadingState');
        const emptyState = document.getElementById('emptyState');
        const resumeGrid = document.getElementById('resumeGrid');
        
        // 隐藏加载状态
        loadingState.classList.add('hidden');
        
        if (this.resumes.length === 0) {
            // 显示空状态
            emptyState.classList.remove('hidden');
            resumeGrid.classList.add('hidden');
        } else {
            // 显示简历网格
            emptyState.classList.add('hidden');
            resumeGrid.classList.remove('hidden');
            
            resumeGrid.innerHTML = this.resumes.map(resume => this.createResumeCard(resume)).join('');
        }
    }
    
    /**
     * 创建简历卡片
     */
    createResumeCard(resume) {
        const uploadDate = new Date(resume.created_at).toLocaleDateString('zh-CN');
        const fileSize = this.formatFileSize(resume.file_size);
        const fileType = this.getFileTypeIcon(resume.file_type);
        
        return `
            <div class="resume-card" data-resume-id="${resume.id}">
                <div class="resume-card-header">
                    <div class="resume-icon">
                        <i class="fas ${fileType}"></i>
                    </div>
                    <div class="resume-name-container">
                        <div class="resume-name">${resume.name}</div>
                        <button class="resume-edit-name-btn" data-resume-id="${resume.id}" title="编辑名称">
                            <i class="fas fa-edit"></i>
                        </button>
                    </div>
                    <button class="resume-delete-btn" data-resume-id="${resume.id}" title="删除简历">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
                
                <div class="resume-card-body">
                    <div class="resume-meta">
                        <div class="resume-meta-item">
                            <i class="fas fa-calendar"></i>
                            <span>上传时间：${uploadDate}</span>
                        </div>
                        <div class="resume-meta-item">
                            <i class="fas fa-file"></i>
                            <span>文件大小：${fileSize}</span>
                        </div>
                        <div class="resume-meta-item">
                            <i class="fas fa-tag"></i>
                            <span>文件类型：${resume.file_type.toUpperCase()}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
    
    /**
     * 格式化文件大小
     */
    formatFileSize(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
    
    /**
     * 获取文件类型图标
     */
    getFileTypeIcon(fileType) {
        const iconMap = {
            'pdf': 'fa-file-pdf',
            'doc': 'fa-file-word',
            'docx': 'fa-file-word',
            'txt': 'fa-file-alt'
        };
        return iconMap[fileType.toLowerCase()] || 'fa-file';
    }
    
    /**
     * 使用简历
     */
    useResume(resumeId) {
        const resume = this.resumes.find(r => r.id === resumeId);
        if (resume) {
            // 跳转到首页并传递简历ID
            window.location.href = `index.html?resumeId=${resumeId}`;
        }
    }
    
    /**
     * 编辑简历名称
     */
    editResumeName(resumeId) {
        const resume = this.resumes.find(r => r.id === resumeId);
        if (!resume) {
            return;
        }
        
        // 找到对应的简历名称元素
        const resumeCard = document.querySelector(`[data-resume-id="${resumeId}"]`);
        if (!resumeCard) {
            return;
        }
        
        const nameElement = resumeCard.querySelector('.resume-name');
        const editButton = resumeCard.querySelector('.resume-edit-name-btn');
        
        if (!nameElement || !editButton) {
            return;
        }
        
        // 创建输入框
        const input = document.createElement('input');
        input.type = 'text';
        input.value = resume.name;
        input.className = 'resume-name-input';
        input.style.cssText = `
            font-size: 16px;
            font-weight: 600;
            color: #1e293b;
            border: 2px solid #14b8a6;
            border-radius: 6px;
            padding: 4px 8px;
            background: white;
            width: 100%;
            outline: none;
        `;
        
        // 替换名称元素
        nameElement.style.display = 'none';
        nameElement.parentNode.insertBefore(input, nameElement);
        
        // 聚焦并选中文本
        input.focus();
        input.select();
        
        // 更新编辑按钮
        editButton.innerHTML = '<i class="fas fa-check"></i>';
        editButton.title = '保存';
        editButton.classList.add('editing');
        editButton.onclick = () => this.saveResumeName(resumeId, input.value.trim());
        
        // 添加键盘事件
        const handleKeyPress = (e) => {
            if (e.key === 'Enter') {
                this.saveResumeName(resumeId, input.value.trim());
            } else if (e.key === 'Escape') {
                this.cancelEditName(resumeId);
            }
        };
        
        input.addEventListener('keydown', handleKeyPress);
        
        // 添加失焦事件
        input.addEventListener('blur', () => {
            setTimeout(() => {
                if (input.parentNode) {
                    this.saveResumeName(resumeId, input.value.trim());
                }
            }, 100);
        });
    }
    
    /**
     * 保存简历名称
     */
    async saveResumeName(resumeId, newName) {
        if (!newName || newName.trim() === '') {
            this.showError('简历名称不能为空');
            this.cancelEditName(resumeId);
            return;
        }
        
        const resume = this.resumes.find(r => r.id === resumeId);
        if (!resume) return;
        
        if (newName === resume.name) {
            this.cancelEditName(resumeId);
            return;
        }
        
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`http://localhost:3000/api/resume/${resumeId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ name: newName })
            });
            
            if (response.ok) {
                // 更新本地数据
                resume.name = newName;
                
                // 恢复显示
                this.cancelEditName(resumeId);
                
                this.showSuccess('简历名称更新成功');
            } else {
                const error = await response.json();
                this.showError(error.message || '更新失败');
                this.cancelEditName(resumeId);
            }
        } catch (error) {
            console.error('更新简历名称失败:', error);
            this.showError('更新失败，请稍后重试');
            this.cancelEditName(resumeId);
        }
    }
    
    /**
     * 取消编辑名称
     */
    cancelEditName(resumeId) {
        const resumeCard = document.querySelector(`[data-resume-id="${resumeId}"]`);
        if (!resumeCard) return;
        
        const nameElement = resumeCard.querySelector('.resume-name');
        const editButton = resumeCard.querySelector('.resume-edit-name-btn');
        const input = resumeCard.querySelector('.resume-name-input');
        
        if (nameElement && editButton && input) {
            // 更新名称显示为最新的值
            const resume = this.resumes.find(r => r.id === resumeId);
            if (resume) {
                nameElement.textContent = resume.name;
            }
            
            // 恢复名称显示
            nameElement.style.display = '';
            input.remove();
            
            // 恢复编辑按钮
            editButton.innerHTML = '<i class="fas fa-edit"></i>';
            editButton.title = '编辑名称';
            editButton.classList.remove('editing');
            editButton.onclick = null; // 清除之前的事件处理器
        }
    }
    
    /**
     * 编辑简历
     */
    editResume(resumeId) {
        const resume = this.resumes.find(r => r.id === resumeId);
        if (resume) {
            this.currentEditingResume = resume;
            document.getElementById('editResumeName').value = resume.name;
            this.openEditModal();
        }
    }
    
    /**
     * 删除简历
     */
    deleteResume(resumeId) {
        const resume = this.resumes.find(r => r.id === resumeId);
        if (resume) {
            this.currentDeletingResume = resume;
            this.openDeleteModal();
        }
    }
    
    /**
     * 打开上传模态框
     */
    openUploadModal() {
        const modal = document.getElementById('uploadModal');
        modal.classList.remove('hidden');
    }
    
    /**
     * 关闭上传模态框
     */
    closeUploadModal() {
        const modal = document.getElementById('uploadModal');
        modal.classList.add('hidden');
    }
    
    /**
     * 打开编辑模态框
     */
    openEditModal() {
        const modal = document.getElementById('editModal');
        modal.classList.remove('hidden');
    }
    
    /**
     * 关闭编辑模态框
     */
    closeEditModal() {
        const modal = document.getElementById('editModal');
        modal.classList.add('hidden');
        this.currentEditingResume = null;
    }
    
    /**
     * 打开删除模态框
     */
    openDeleteModal() {
        const modal = document.getElementById('deleteModal');
        const resumeNameElement = document.getElementById('deleteResumeName');
        
        if (this.currentDeletingResume && resumeNameElement) {
            resumeNameElement.textContent = this.currentDeletingResume.name;
        }
        
        modal.classList.remove('hidden');
    }
    
    /**
     * 关闭删除模态框
     */
    closeDeleteModal() {
        const modal = document.getElementById('deleteModal');
        modal.classList.add('hidden');
        this.currentDeletingResume = null;
    }
    
    /**
     * 绑定事件
     */
    bindEvents() {
        // 上传表单提交
        document.getElementById('uploadForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleUpload();
        });
        
        // 编辑表单提交
        document.getElementById('editForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleEdit();
        });
        
        // 文件选择
        document.getElementById('resumeFile').addEventListener('change', (e) => {
            this.handleFileSelect(e.target.files[0]);
        });
        
        // 文件拖拽
        const dropZone = document.getElementById('fileDropZone');
        dropZone.addEventListener('click', () => {
            document.getElementById('resumeFile').click();
        });
        
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('dragover');
        });
        
        dropZone.addEventListener('dragleave', () => {
            dropZone.classList.remove('dragover');
        });
        
        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                this.handleFileSelect(files[0]);
            }
        });
    }
    
    /**
     * 处理文件选择
     */
    handleFileSelect(file) {
        if (!file) return;
        
        // 验证文件类型
        const allowedTypes = ['.pdf', '.doc', '.docx', '.txt'];
        const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
        
        if (!allowedTypes.includes(fileExtension)) {
            this.showError('不支持的文件类型，请选择PDF、DOC、DOCX或TXT文件');
            return;
        }
        
        // 验证文件大小
        const maxSize = 50 * 1024 * 1024; // 50MB
        if (file.size > maxSize) {
            this.showError('文件大小超过50MB限制');
            return;
        }
        
        // 显示文件信息
        const fileInfo = document.getElementById('fileInfo');
        fileInfo.innerHTML = `
            <i class="fas fa-file"></i>
            ${file.name} (${this.formatFileSize(file.size)})
        `;
        fileInfo.classList.remove('hidden');
        
        // 自动填充简历名称
        const resumeName = document.getElementById('resumeName');
        if (!resumeName.value) {
            const nameWithoutExt = file.name.replace(/\.[^/.]+$/, '');
            resumeName.value = nameWithoutExt;
        }
    }
    
    /**
     * 处理上传
     */
    async handleUpload() {
        const formData = new FormData();
        const resumeName = document.getElementById('resumeName').value.trim();
        const resumeFile = document.getElementById('resumeFile').files[0];
        
        if (!resumeName) {
            this.showError('请输入简历名称');
            return;
        }
        
        if (!resumeFile) {
            this.showError('请选择简历文件');
            return;
        }
        
        try {
            const uploadBtn = document.getElementById('uploadBtn');
            const originalText = uploadBtn.innerHTML;
            
            // 显示上传状态
            uploadBtn.innerHTML = '<div class="loading-spinner"></div>上传中...';
            uploadBtn.disabled = true;
            
            formData.append('name', resumeName);
            formData.append('file', resumeFile);
            
            const token = localStorage.getItem('token');
            const response = await fetch('http://localhost:3000/api/resume/upload', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });
            
            if (response.ok) {
                this.showSuccess('简历上传成功');
                this.closeUploadModal();
                await this.loadResumes();
            } else {
                const error = await response.json();
                throw new Error(error.message || '上传失败');
            }
        } catch (error) {
            console.error('上传失败:', error);
            this.showError('上传失败：' + error.message);
        } finally {
            const uploadBtn = document.getElementById('uploadBtn');
            uploadBtn.innerHTML = '<i class="fas fa-upload"></i>上传';
            uploadBtn.disabled = false;
        }
    }
    
    /**
     * 处理编辑
     */
    async handleEdit() {
        const newName = document.getElementById('editResumeName').value.trim();
        
        if (!newName) {
            this.showError('请输入简历名称');
            return;
        }
        
        if (!this.currentEditingResume) {
            this.showError('编辑信息丢失，请重新操作');
            return;
        }
        
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`http://localhost:3000/api/resume/${this.currentEditingResume.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ name: newName })
            });
            
            if (response.ok) {
                this.showSuccess('简历名称修改成功');
                this.closeEditModal();
                await this.loadResumes();
            } else {
                const error = await response.json();
                throw new Error(error.message || '修改失败');
            }
        } catch (error) {
            console.error('修改失败:', error);
            this.showError('修改失败：' + error.message);
        }
    }
    
    /**
     * 确认删除
     */
    async confirmDelete() {
        if (!this.currentDeletingResume) {
            this.showError('删除信息丢失，请重新操作');
            return;
        }
        
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`http://localhost:3000/api/resume/resume/${this.currentDeletingResume.id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                this.showSuccess('简历删除成功');
                this.closeDeleteModal();
                await this.loadResumes();
            } else {
                const error = await response.json();
                throw new Error(error.message || '删除失败');
            }
        } catch (error) {
            console.error('删除失败:', error);
            this.showError('删除失败：' + error.message);
        }
    }
    
    /**
     * 显示加载状态
     */
    showLoading() {
        const loadingState = document.getElementById('loadingState');
        const emptyState = document.getElementById('emptyState');
        const resumeGrid = document.getElementById('resumeGrid');
        
        loadingState.classList.remove('hidden');
        emptyState.classList.add('hidden');
        resumeGrid.classList.add('hidden');
    }
    
    /**
     * 显示成功消息
     */
    showSuccess(message) {
        this.showNotification(message, 'success');
    }
    
    /**
     * 显示错误消息
     */
    showError(message) {
        this.showNotification(message, 'error');
    }
    
    /**
     * 显示通知
     */
    showNotification(message, type = 'info') {
        // 创建通知元素
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        
        if (type === 'success') {
            notification.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 1001;
                padding: 16px 24px;
                background: #10b981;
                color: white;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                font-size: 14px;
                font-weight: 500;
                max-width: 400px;
                transform: translateX(100%);
                transition: transform 0.3s ease;
            `;
        } else if (type === 'error') {
            notification.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 1001;
                padding: 16px 24px;
                background: #dc2626;
                color: white;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                font-size: 14px;
                font-weight: 500;
                max-width: 400px;
                transform: translateX(100%);
                transition: transform 0.3s ease;
            `;
        } else {
            notification.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 1001;
                padding: 16px 24px;
                background: #3b82f6;
                color: white;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                font-size: 14px;
                font-weight: 500;
                max-width: 400px;
                transform: translateX(100%);
                transition: transform 0.3s ease;
            `;
        }
        
        notification.innerHTML = `
            <div style="display: flex; align-items: center;">
                <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}" style="margin-right: 8px;"></i>
                <span>${message}</span>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        // 显示动画
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);
        
        // 自动隐藏
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }
}

// 全局函数
function openUploadModal() {
    myResumesManager.openUploadModal();
}

function closeUploadModal() {
    myResumesManager.closeUploadModal();
}

function openEditModal() {
    myResumesManager.openEditModal();
}

function closeEditModal() {
    myResumesManager.closeEditModal();
}

function openDeleteModal() {
    myResumesManager.openDeleteModal();
}

function closeDeleteModal() {
    myResumesManager.closeDeleteModal();
}

function confirmDelete() {
    myResumesManager.confirmDelete();
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('userInfo');
    window.location.href = 'login.html';
}

// 初始化
let myResumesManager;

function initMyResumesPage() {
    myResumesManager = new MyResumesManager();
    
    // 确保全局可访问
    window.myResumesManager = myResumesManager;
    
    // 添加事件委托处理编辑按钮点击
    document.addEventListener('click', (e) => {
        if (e.target.closest('.resume-edit-name-btn')) {
            e.preventDefault();
            const button = e.target.closest('.resume-edit-name-btn');
            const resumeId = button.getAttribute('data-resume-id');
            // 只有在非编辑状态下才处理点击事件
            if (resumeId && myResumesManager && !button.classList.contains('editing')) {
                myResumesManager.editResumeName(resumeId);
            }
        } else if (e.target.closest('.resume-delete-btn')) {
            e.preventDefault();
            const button = e.target.closest('.resume-delete-btn');
            const resumeId = button.getAttribute('data-resume-id');
            if (resumeId && myResumesManager) {
                myResumesManager.deleteResume(resumeId);
            }
        }
    });
}

// 页面加载完成后初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMyResumesPage);
} else {
    initMyResumesPage();
}
