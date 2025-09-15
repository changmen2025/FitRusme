## 一、产品需求梳理

### 1. 用户场景

* 求职者在招聘网站上找到心仪岗位
* 复制岗位URL → 粘贴到你的网站
* 上传/粘贴自己的原始简历
* 系统自动生成：
  1. **个性化定制简历（PDF/Word）**
  2. **200字以内的个性化求职打招呼话术**

### 2. 功能需求

1. **岗位信息抓取**
   * 用户输入招聘网站的URL
   * 系统自动爬取页面中的岗位描述（JD）、公司信息、岗位要求
2. **简历解析与存储**
   * 支持上传简历文件（PDF/Word/Docx）或粘贴文本
   * 将简历解析成结构化信息（教育背景、项目经历、技能标签等）
3. **智能简历定制**
   * 使用LLM对比岗位要求和原简历
   * 保留简历主体结构（教育、经历、技能），但优化描述方式
   * 突出岗位JD中要求的技能和经验
   * 删除/弱化与目标岗位无关的内容
   * 输出 **PDF/Word** 版本
4. **个性化求职话术生成**
   * 基于岗位描述和简历中的亮点，生成200字以内的求职话术
   * 语气：真诚+简洁+突出匹配度
   * 可一键复制
5. **历史记录管理**
   * 用户可查看自己过去生成的简历+话术
   * 方便重复使用
6. **付费模式（MVP考虑）**
   * 每位用户每天免费生成2次
   * 超出后需订阅（如按次/按月收费）

---

## 二、技术实现方案

### 1. 前端 (Cursor 开发)

* 技术栈：Next.js 或 React + Tailwind
* 功能页面：
  1. 首页（输入岗位URL+上传简历）
  2. 结果页（展示生成的简历下载链接+求职话术）
  3. 历史记录页（用户个人中心）

### 2. 后端

* 技术栈：Node.js / Python Flask / FastAPI
* 功能模块：
  1. **爬虫/解析模块** ：根据URL抓取JD信息（可用 Playwright/Puppeteer）
  2. **简历解析模块** ：解析用户简历 → 转换成结构化数据（可用 pdfplumber、docx、或者调用简历解析API）
  3. **AI处理模块** ：
     * 调用 LLM（如 GPT-4/GPT-5 / Claude）
     * Prompt工程：输入 = 岗位JD + 原简历结构化数据
     * 输出 = 优化后的简历 + 200字话术
  4. **文件生成模块** ：将AI生成的简历内容转为 Word/PDF（用 `python-docx`、`reportlab`）
  5. **数据库** ：存储用户简历解析结果、岗位描述、生成结果（MongoDB/MySQL均可）

### 3. AI逻辑流程

<pre class="overflow-visible!" data-start="1420" data-end="1554"><div class="contain-inline-size rounded-2xl relative bg-token-sidebar-surface-primary"><div class="sticky top-9"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>用户简历 → </span><span><span class="hljs-selector-attr">[简历解析]</span></span><span> → 结构化数据
岗位URL → </span><span><span class="hljs-selector-attr">[JD爬取]</span></span><span> → 岗位描述
↓
</span><span><span class="hljs-selector-attr">[AI匹配优化 Prompt]</span></span><span>
输入: {岗位描述} + {简历数据}
输出: {优化后的简历} + {</span><span><span class="hljs-number">200</span></span><span>字话术}
↓
生成 Word/PDF + 展示话术
</span></span></code></div></div></pre>

### 4. Prompt 设计示例

**简历优化 Prompt**

<pre class="overflow-visible!" data-start="1595" data-end="1765"><div class="contain-inline-size rounded-2xl relative bg-token-sidebar-surface-primary"><div class="sticky top-9"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>你是一名职业简历顾问。用户提供了一个岗位描述和一份原始简历。  
请在保留简历基本结构的前提下，重新改写简历，使其最大化匹配该岗位要求：  
</span><span><span class="hljs-bullet">1.</span></span><span> 突出与岗位要求一致的技能与项目经历  
</span><span><span class="hljs-bullet">2.</span></span><span> 对应岗位描述中的关键词进行自然融合  
</span><span><span class="hljs-bullet">3.</span></span><span> 删除或弱化不相关的经历  
</span><span><span class="hljs-bullet">4.</span></span><span> 保持格式专业、简洁  

输出格式：完整简历文本。
</span></span></code></div></div></pre>

**求职话术 Prompt**

<pre class="overflow-visible!" data-start="1785" data-end="1901"><div class="contain-inline-size rounded-2xl relative bg-token-sidebar-surface-primary"><div class="sticky top-9"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>请基于以下岗位描述和简历内容，生成一段200字以内的求职打招呼话术。  
要求：  
</span><span><span class="hljs-bullet">1.</span></span><span> 真诚、简洁，避免夸张  
</span><span><span class="hljs-bullet">2.</span></span><span> 突出我简历中最契合岗位的2-3个亮点  
</span><span><span class="hljs-bullet">3.</span></span><span> 保持200字以内  

输出：一段中文话术。</span></span></code></div></div></pre>
