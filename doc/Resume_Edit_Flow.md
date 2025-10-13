# 简历再次编辑功能 - 技术文档

## 📋 功能概述

用户在首页上传简历并进行AI结构化后，可以在简历编辑器中进行优化。点击"保存"按钮后，简历优化记录将被保存到数据库。用户可以在"我的记录"页面点击"继续编辑"按钮，直接进入编辑器继续编辑，无需重新上传简历和调用AI解析，节省Token和提升用户体验。

---

## 🎯 核心优势

1. **节省Token成本**：避免重复调用AI解析API
2. **提升用户体验**：无需重新上传简历，一键继续编辑
3. **保留优化内容**：已优化的模块内容会被完整保存和恢复
4. **结构化显示**：再次编辑时完整显示结构化内容

---

## 🔄 业务流程

### 流程1：首次创建简历优化记录

```
用户首页上传简历 
  ↓
调用 /api/generate/parse-resume (AI结构化) 
  ↓
存入 localStorage 
  ↓
跳转到 resume-editor.html 
  ↓
用户进行AI优化和手动编辑 
  ↓
点击"保存"按钮 
  ↓
调用 /api/generate/save-generation-record (recordId=null) 
  ↓
创建新记录到数据库 resume_generations 表 
  ↓
返回 recordId，存入 localStorage
```

### 流程2：继续编辑已有记录

```
用户进入"我的记录"页面 (history.html)
  ↓
点击某条记录的"继续编辑"按钮
  ↓
调用 /api/generate/generation-record/:id
  ↓
获取完整的 resumeData（包含已优化内容）
  ↓
存入 localStorage (包含 recordId)
  ↓
跳转到 resume-editor.html
  ↓
页面加载时调用 restoreOptimizedContent() 恢复已优化模块
  ↓
用户继续编辑
  ↓
点击"保存"按钮
  ↓
调用 /api/generate/save-generation-record (带 recordId)
  ↓
更新数据库中的记录
```

---

## 🛠️ 技术实现

### 1. 后端API

#### 1.1 保存/更新生成记录

**端点**: `POST /api/generate/save-generation-record`

**请求参数**:
```json
{
  "resumeData": {
    "personalInfo": {...},
    "advantage": "...",
    "workExperience": [...],
    "projectExperience": [...],
    "education": [...],
    "skills": [...],
    "optimizedSections": {
      "advantage": "优化后的内容",
      "work-0-duties": "优化后的职责",
      ...
    },
    "optimizedCount": 5,
    "lastEditTime": "2025-10-13T10:30:00Z"
  },
  "jobTitle": "AI高级产品经理",
  "companyName": "BOSS直聘",
  "jdContent": "岗位描述...",
  "recordId": 123  // 如果是更新，传入recordId；如果是新建，传null
}
```

**响应**:
```json
{
  "success": true,
  "message": "记录保存成功",
  "data": {
    "recordId": 123
  }
}
```

**逻辑**:
- 如果 `recordId` 存在：执行 `UPDATE` 操作
- 如果 `recordId` 不存在：执行 `INSERT` 操作
- 将整个 `resumeData` 对象序列化为JSON存入 `resume_data` 字段

---

#### 1.2 获取生成记录详情

**端点**: `GET /api/generate/generation-record/:id`

**响应**:
```json
{
  "success": true,
  "data": {
    "recordId": 123,
    "resumeData": {
      "personalInfo": {...},
      "advantage": "...",
      "optimizedSections": {...},
      ...
    },
    "jobTitle": "AI高级产品经理",
    "companyName": "BOSS直聘",
    "jdContent": "岗位描述...",
    "createdAt": "2025-10-13T08:00:00Z",
    "updatedAt": "2025-10-13T10:30:00Z"
  }
}
```

**逻辑**:
- 根据 `recordId` 和 `userId` 查询数据库
- 将 `resume_data` 字段反序列化为JSON对象
- 返回完整的简历数据，包括已优化的内容

---

### 2. 数据库变更

#### 2.1 表结构变更

为 `resume_generations` 表添加以下字段：

| 字段名 | 类型 | 说明 |
|--------|------|------|
| `resume_data` | JSON | 结构化简历数据（包含优化内容） |
| `job_title` | VARCHAR(255) | 目标岗位 |
| `company_name` | VARCHAR(255) | 目标公司 |
| `jd_content` | TEXT | JD内容 |

**迁移脚本**: `/backend/database/migration_add_resume_data.sql`

---

### 3. 前端实现

#### 3.1 resume-editor.html 保存按钮

**文件**: `/frontend/resume-editor.html`

**关键代码**:
```javascript
document.getElementById('saveBtn').addEventListener('click', async () => {
    // 获取当前简历数据
    const currentResume = JSON.parse(localStorage.getItem('currentResume') || '{}');
    const recordId = localStorage.getItem('currentRecordId'); // 关键：检查是否为编辑模式
    
    // 合并优化后的内容
    const finalResumeData = {
        ...currentResume,
        optimizedSections: state.optimizedContent, // 保存所有已优化模块
        optimizedCount: state.optimizedCount,
        lastEditTime: new Date().toISOString()
    };
    
    // 调用保存API
    const response = await fetch('http://localhost:3000/api/generate/save-generation-record', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            resumeData: finalResumeData,
            jobTitle,
            companyName,
            jdContent,
            recordId: recordId || null  // 关键：传入recordId
        })
    });
    
    // 保存成功后，记录recordId
    localStorage.setItem('currentRecordId', result.data.recordId);
});
```

---

#### 3.2 resume-editor.html 恢复优化内容

**文件**: `/frontend/resume-editor.html`

**关键函数**: `restoreOptimizedContent()`

```javascript
function restoreOptimizedContent(optimizedSections) {
    if (!optimizedSections) return;
    
    Object.keys(optimizedSections).forEach(sectionId => {
        const section = document.querySelector(`[data-section="${sectionId}"]`);
        if (section) {
            const contentDiv = section.querySelector('.text-sm, .text-gray-700');
            if (contentDiv) {
                // 恢复优化后的内容
                contentDiv.innerHTML = optimizedSections[sectionId];
                
                // 更新状态
                state.optimizedContent[sectionId] = optimizedSections[sectionId];
                section.classList.add('optimized');
                
                // 更新徽章和按钮
                const badge = section.querySelector('.optimize-badge');
                if (badge) {
                    badge.textContent = '已优化';
                    badge.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
                }
                
                const aiBtn = section.querySelector('.ai-optimize-btn');
                if (aiBtn) {
                    aiBtn.innerHTML = '✅ 已优化';
                }
                
                state.optimizedCount++;
            }
        }
    });
    
    updateStats();
}
```

**调用时机**: 页面加载完成，渲染简历数据后

```javascript
function renderResumeContent(data) {
    // ... 渲染各模块内容 ...
    
    // 🆕 恢复之前优化过的内容（如果是继续编辑模式）
    if (data.optimizedSections) {
        restoreOptimizedContent(data.optimizedSections);
    }
}
```

---

#### 3.3 history.js 继续编辑功能

**文件**: `/frontend/js/history.js`

**关键功能**:

1. **添加"继续编辑"按钮**

```javascript
createActionButtons(record) {
    if (record.status === 'completed' && record.generation_type === 'resume') {
        return `
            <button class="btn btn-sm btn-green edit-btn" data-id="${record.id}">
                <i class="fas fa-edit"></i>
                继续编辑
            </button>
            <button class="btn btn-sm btn-purple view-btn" data-id="${record.id}">
                <i class="fas fa-eye"></i>
                查看
            </button>
            <button class="btn btn-sm btn-blue download-btn" data-id="${record.id}">
                <i class="fas fa-download"></i>
                下载
            </button>
        `;
    }
}
```

2. **绑定点击事件**

```javascript
bindRecordEvents() {
    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const recordId = e.target.closest('.edit-btn').dataset.id;
            this.editGenerationRecord(recordId);
        });
    });
}
```

3. **实现编辑逻辑**

```javascript
async editGenerationRecord(recordId) {
    // 调用后端API获取记录详情
    const response = await fetch(`http://localhost:3000/api/generate/generation-record/${recordId}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    });
    
    const result = await response.json();
    
    if (result.success && result.data) {
        const { resumeData, jobTitle, companyName, jdContent, recordId: id } = result.data;
        
        // 将数据存入 localStorage
        localStorage.setItem('currentResume', JSON.stringify(resumeData));
        localStorage.setItem('jobTitle', jobTitle || '');
        localStorage.setItem('companyName', companyName || '');
        localStorage.setItem('currentJD', jdContent || '');
        localStorage.setItem('currentRecordId', id); // 关键：存入recordId
        
        // 跳转到编辑器
        window.location.href = 'resume-editor.html';
    }
}
```

---

## 📊 数据流示意图

```
┌────────────────────────────────────────────────────────────────┐
│                     用户首次上传简历                            │
└────────────────────────────────────────────────────────────────┘
                                 ↓
┌────────────────────────────────────────────────────────────────┐
│  POST /api/generate/parse-resume                                │
│  - 调用 gpt-5 进行结构化解析                                     │
│  - 不进行AI优化，仅提取原始内容                                  │
└────────────────────────────────────────────────────────────────┘
                                 ↓
┌────────────────────────────────────────────────────────────────┐
│  localStorage                                                   │
│  - currentResume: { personalInfo, advantage, ... }              │
│  - jobTitle: "AI高级产品经理"                                    │
│  - companyName: "BOSS直聘"                                       │
│  - currentJD: "..."                                             │
└────────────────────────────────────────────────────────────────┘
                                 ↓
┌────────────────────────────────────────────────────────────────┐
│  resume-editor.html                                             │
│  - 左侧：显示原始结构化内容                                      │
│  - 右侧：可编辑区域，用户点击"AI优化"或手动编辑                  │
└────────────────────────────────────────────────────────────────┘
                                 ↓
┌────────────────────────────────────────────────────────────────┐
│  用户点击"保存"按钮                                              │
│  POST /api/generate/save-generation-record                      │
│  { resumeData, jobTitle, companyName, jdContent, recordId: null }│
└────────────────────────────────────────────────────────────────┘
                                 ↓
┌────────────────────────────────────────────────────────────────┐
│  数据库 resume_generations                                      │
│  INSERT INTO resume_generations (                               │
│    user_id, resume_data, job_title, company_name, jd_content    │
│  )                                                              │
│  返回 recordId = 123                                            │
└────────────────────────────────────────────────────────────────┘
                                 ↓
┌────────────────────────────────────────────────────────────────┐
│  localStorage.setItem('currentRecordId', 123)                   │
└────────────────────────────────────────────────────────────────┘

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

┌────────────────────────────────────────────────────────────────┐
│                  用户在"我的记录"页面                            │
└────────────────────────────────────────────────────────────────┘
                                 ↓
┌────────────────────────────────────────────────────────────────┐
│  点击"继续编辑"按钮 (recordId = 123)                             │
│  GET /api/generate/generation-record/123                        │
└────────────────────────────────────────────────────────────────┘
                                 ↓
┌────────────────────────────────────────────────────────────────┐
│  返回完整数据                                                    │
│  {                                                              │
│    resumeData: {                                                │
│      personalInfo: {...},                                       │
│      advantage: "原内容",                                        │
│      optimizedSections: {                                       │
│        "advantage": "优化后内容",                                │
│        "work-0-duties": "优化后内容",                            │
│        ...                                                      │
│      },                                                         │
│      optimizedCount: 5                                          │
│    },                                                           │
│    jobTitle, companyName, jdContent                             │
│  }                                                              │
└────────────────────────────────────────────────────────────────┘
                                 ↓
┌────────────────────────────────────────────────────────────────┐
│  存入 localStorage（包含 currentRecordId = 123）                 │
└────────────────────────────────────────────────────────────────┘
                                 ↓
┌────────────────────────────────────────────────────────────────┐
│  跳转到 resume-editor.html                                      │
│  1. 渲染基础内容                                                 │
│  2. 调用 restoreOptimizedContent()                              │
│  3. 恢复所有已优化模块                                           │
└────────────────────────────────────────────────────────────────┘
                                 ↓
┌────────────────────────────────────────────────────────────────┐
│  用户继续编辑，点击"保存"                                        │
│  POST /api/generate/save-generation-record                      │
│  { resumeData, ..., recordId: 123 }  ← 关键：带recordId         │
└────────────────────────────────────────────────────────────────┘
                                 ↓
┌────────────────────────────────────────────────────────────────┐
│  数据库 resume_generations                                      │
│  UPDATE resume_generations                                      │
│  SET resume_data = ..., updated_at = NOW()                      │
│  WHERE id = 123 AND user_id = ?                                 │
└────────────────────────────────────────────────────────────────┘
```

---

## ✅ 功能验证清单

### 后端验证

- [x] 创建 `POST /api/generate/save-generation-record` API
- [x] 创建 `GET /api/generate/generation-record/:id` API
- [x] 数据库表添加 `resume_data`, `job_title`, `company_name`, `jd_content` 字段
- [ ] 执行数据库迁移脚本

### 前端验证

- [x] `resume-editor.html` 保存按钮调用新API
- [x] `resume-editor.html` 实现 `restoreOptimizedContent()` 函数
- [x] `history.js` 添加"继续编辑"按钮
- [x] `history.js` 实现 `editGenerationRecord()` 函数

### 集成测试

- [ ] 测试首次保存：创建新记录
- [ ] 测试继续编辑：加载已有记录
- [ ] 测试优化内容恢复：验证已优化模块正确显示
- [ ] 测试再次保存：更新已有记录

---

## 🚀 部署步骤

1. **数据库迁移**
   ```bash
   mysql -u root -p123456 fitresume < backend/database/migration_add_resume_data.sql
   ```

2. **重启后端服务**
   ```bash
   cd backend
   npm start
   ```

3. **清理浏览器缓存** (可选)
   - 清除 localStorage
   - 硬刷新页面 (Cmd+Shift+R)

---

## 🔍 常见问题

### Q1: 如何判断是"新建"还是"编辑"模式？

A: 通过检查 `localStorage.getItem('currentRecordId')`
- 如果为 `null` 或不存在：新建模式，调用API时 `recordId` 传 `null`
- 如果存在：编辑模式，调用API时 `recordId` 传具体值

### Q2: `optimizedSections` 的数据结构是什么？

A: 是一个对象，key是 `data-section` 属性值，value是优化后的HTML内容

```json
{
  "advantage": "<p>我具有3年以上的产品经理经验...</p>",
  "work-0-duties": "<ul><li>负责XX产品...</li></ul>",
  "work-0-achievements": "<p>月营收突破200万...</p>",
  "project-0-desc": "<p>chatax财税大模型AI项目...</p>",
  ...
}
```

### Q3: 如果用户没有保存就离开页面，数据会丢失吗？

A: 会丢失。优化内容只有在点击"保存"按钮后才会持久化到数据库。建议后续可以增加"自动保存草稿"功能。

---

## 📝 未来优化建议

1. **自动保存草稿**：每隔30秒自动保存到数据库
2. **版本历史**：记录每次编辑的版本，支持版本回退
3. **协同编辑**：支持多设备同步
4. **离线编辑**：使用 IndexedDB 支持离线编辑

---

## 📚 相关文件

- **后端API**: `/backend/routes/generate.js`
- **前端编辑器**: `/frontend/resume-editor.html`
- **前端历史记录**: `/frontend/js/history.js`
- **数据库迁移**: `/backend/database/migration_add_resume_data.sql`
- **技术文档**: `/doc/Resume_Edit_Flow.md`

---

## 👨‍💻 作者

FitResume 开发团队  
日期: 2025-10-13

