# 简历再次编辑功能 - 测试指南

## 🎯 测试目标

验证用户可以保存简历优化记录，并在"我的记录"页面继续编辑，无需重新上传简历和调用AI解析。

---

## 📋 测试前准备

### 1. 数据库迁移

```bash
# 执行数据库迁移脚本
mysql -u root -p123456 fitresume < backend/database/migration_add_resume_data.sql

# 验证字段是否添加成功
mysql -u root -p123456 fitresume -e "DESCRIBE resume_generations;"
```

**预期结果**：表中应包含以下新字段
- `resume_data` (JSON)
- `job_title` (VARCHAR)
- `company_name` (VARCHAR)
- `jd_content` (TEXT)

### 2. 启动后端服务

```bash
cd backend
npm start
```

**预期输出**：
```
Server running on port 3000
Connected to MySQL database
```

### 3. 启动前端服务

```bash
cd frontend
# 使用任意静态服务器，例如：
python3 -m http.server 8080
# 或者
npx http-server -p 8080
```

---

## 🧪 测试用例

### 测试用例1：首次上传简历并保存

**步骤**：
1. 打开浏览器，访问 `http://localhost:8080/login.html`
2. 登录账号（如果没有账号，先注册）
3. 点击顶部菜单"首页"，进入 `index.html`
4. 在"上传简历"区域，上传一份简历文件（PDF/DOCX）
5. 在"上传JD"区域，输入目标岗位信息：
   - 公司名称：`BOSS直聘`
   - 岗位名称：`AI高级产品经理`
   - 岗位描述：粘贴JD内容
6. 点击"生成超级简历"按钮
7. 等待AI结构化解析完成，页面自动跳转到 `resume-editor.html`
8. 验证左侧显示结构化的简历内容
9. 在右侧任意模块（例如"个人优势"），点击"AI优化"按钮
10. 等待AI优化完成，查看优化后的内容
11. 点击顶部的"保存"按钮

**预期结果**：
- ✅ 弹出提示："正在保存优化记录..."
- ✅ 成功后提示："优化记录已保存！可在"我的记录"中查看"
- ✅ 弹出确认框："保存成功！是否查看我的记录？"
- ✅ 控制台日志显示 `recordId`（例如：123）

**验证数据库**：
```sql
-- 查询最新的记录
SELECT id, user_id, job_title, company_name, 
       JSON_EXTRACT(resume_data, '$.optimizedCount') as optimized_count,
       created_at, updated_at
FROM resume_generations
ORDER BY id DESC
LIMIT 1;
```

**预期结果**：
- 记录存在
- `job_title` = "AI高级产品经理"
- `company_name` = "BOSS直聘"
- `resume_data` 字段包含完整的JSON数据
- `optimized_count` > 0

---

### 测试用例2：从"我的记录"继续编辑

**步骤**：
1. 在浏览器中，点击顶部菜单"我的记录"，进入 `history.html`
2. 找到刚才保存的记录（显示"AI高级产品经理 - BOSS直聘"）
3. 点击该记录的"继续编辑"按钮（绿色按钮）
4. 等待页面跳转到 `resume-editor.html`
5. 观察页面内容

**预期结果**：
- ✅ 页面自动跳转到简历编辑器
- ✅ 左侧显示完整的结构化简历内容
- ✅ 右侧显示之前已优化的模块，徽章显示"已优化"（绿色）
- ✅ 之前优化的模块内容已经是优化后的内容，而非原始内容
- ✅ 顶部标题显示："AI优化将基于您的目标岗位：AI高级产品经理 - BOSS直聘"
- ✅ 控制台日志显示："=== 恢复优化内容 ==="，并列出恢复的模块

**控制台验证**：
```javascript
// 在浏览器开发者工具Console中执行
console.log('currentRecordId:', localStorage.getItem('currentRecordId'));
console.log('optimizedCount:', JSON.parse(localStorage.getItem('currentResume')).optimizedCount);
```

**预期输出**：
```
currentRecordId: 123
optimizedCount: 1
```

---

### 测试用例3：继续优化并再次保存

**步骤**：
1. 在简历编辑器页面，找到另一个未优化的模块（例如"工作职责"）
2. 点击"AI优化"按钮
3. 等待AI优化完成
4. 查看优化后的内容
5. 点击顶部的"保存"按钮

**预期结果**：
- ✅ 优化成功，按钮变为"已优化"
- ✅ 保存成功提示："优化记录已保存！"
- ✅ 数据库中的记录被更新（`updated_at` 字段更新）
- ✅ `optimizedCount` 增加

**验证数据库**：
```sql
-- 查询记录的更新时间
SELECT id, 
       JSON_EXTRACT(resume_data, '$.optimizedCount') as optimized_count,
       created_at, 
       updated_at
FROM resume_generations
WHERE id = 123;  -- 替换为实际的recordId
```

**预期结果**：
- `updated_at` 晚于 `created_at`
- `optimized_count` = 2（或更多）

---

### 测试用例4：再次点击"继续编辑"

**步骤**：
1. 返回"我的记录"页面（`history.html`）
2. 再次点击同一条记录的"继续编辑"按钮
3. 等待页面跳转

**预期结果**：
- ✅ 页面跳转到编辑器
- ✅ 所有之前优化过的模块都显示为"已优化"状态
- ✅ 优化后的内容被正确显示
- ✅ `optimizedCount` 显示正确的数量

---

### 测试用例5：验证不会重复调用AI解析

**步骤**：
1. 打开浏览器开发者工具，切换到"Network"标签
2. 从"我的记录"点击"继续编辑"
3. 观察网络请求

**预期结果**：
- ✅ **只有** 一个请求：`GET /api/generate/generation-record/:id`
- ✅ **没有** `POST /api/generate/parse-resume` 请求
- ✅ 节省了AI解析的Token成本

---

## 🐛 常见问题排查

### 问题1: 点击"保存"后没有提示

**排查步骤**：
1. 打开浏览器控制台，查看是否有错误
2. 检查 `localStorage.getItem('token')` 是否存在
3. 检查后端服务是否正常运行
4. 检查数据库连接是否正常

### 问题2: 点击"继续编辑"后页面空白

**排查步骤**：
1. 检查控制台是否有错误
2. 检查 `localStorage` 中是否有 `currentResume` 数据
3. 检查后端API是否返回正确的数据
4. 在控制台执行：
   ```javascript
   fetch('http://localhost:3000/api/generate/generation-record/123', {
       headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
   }).then(r => r.json()).then(console.log)
   ```

### 问题3: 已优化的内容没有恢复

**排查步骤**：
1. 检查控制台是否有 "=== 恢复优化内容 ===" 日志
2. 检查 `resumeData.optimizedSections` 是否有数据：
   ```javascript
   const resume = JSON.parse(localStorage.getItem('currentResume'));
   console.log(resume.optimizedSections);
   ```
3. 检查页面中是否有对应的 `[data-section]` 元素

### 问题4: 数据库字段不存在

**错误信息**：`Unknown column 'resume_data' in 'field list'`

**解决方法**：
```bash
# 重新执行数据库迁移
mysql -u root -p123456 fitresume < backend/database/migration_add_resume_data.sql
```

---

## 📊 性能对比

### 首次上传流程

```
用户操作 → 上传简历 → AI解析 (gpt-5, ~5000 tokens) → 编辑器 → 保存
时间：~10秒
Token成本：~5000 tokens × $0.02 = $0.10
```

### 继续编辑流程（优化后）

```
用户操作 → 点击继续编辑 → 从数据库加载 → 编辑器
时间：~1秒
Token成本：$0（无AI调用）
```

**节省**：
- ⏱️ 节省时间：9秒 (90%)
- 💰 节省成本：$0.10 (100%)

---

## ✅ 测试通过标准

- [ ] 测试用例1：首次保存成功
- [ ] 测试用例2：继续编辑加载成功
- [ ] 测试用例3：再次保存更新成功
- [ ] 测试用例4：多次编辑数据正确
- [ ] 测试用例5：无重复AI调用
- [ ] 所有控制台无错误
- [ ] 数据库记录正确

---

## 🎉 测试完成

如果所有测试用例通过，恭喜！功能开发完成！

如果遇到问题，请参考"常见问题排查"部分，或联系开发团队。

---

**测试人员**: _______________  
**测试日期**: 2025-10-13  
**测试结果**: ⬜ 通过 / ⬜ 失败

