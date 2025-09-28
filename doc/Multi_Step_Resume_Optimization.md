# 多步骤简历优化功能说明

## 概述

本功能将简历优化过程拆解为4个独立的步骤，每个步骤都通过调用大模型来完成特定的目标，确保优化过程的系统性和完整性。

## 优化流程

### 第1步：JD文案分析
**目标**：通过调用大模型，分析JD文案，提取岗位重点信息和关键诉求

**功能**：
- 分析岗位基本信息（岗位名称、公司类型、行业领域等）
- 提取核心职责要求
- 识别关键技能要求
- 分析经验要求（工作年限、学历要求等）
- 提取软技能要求
- 总结关键诉求和期望
- 生成岗位关键词列表

**输出**：
```json
{
  "rawAnalysis": "完整的JD分析结果文本",
  "keywords": ["关键词1", "关键词2", "..."],
  "analyzedAt": "2024-01-01T00:00:00.000Z"
}
```

### 第2步：简历分析
**目标**：根据第1步的结果，通过调用大模型，对用户的简历进行分析，列出全部需要优化的优化项

**功能**：
- 分析个人信息部分需要优化的内容
- 识别工作经历部分的优化点
- 分析项目经验部分的改进空间
- 评估技能部分的匹配度
- 检查教育背景部分的优化需求
- 为每个优化项提供具体的优化建议和原因
- 设定优化优先级（高/中/低）

**输出**：
```json
[
  {
    "id": 1,
    "title": "个人信息部分",
    "originalContent": "原始内容",
    "suggestion": "优化建议",
    "reason": "优化原因",
    "priority": "高"
  },
  // ... 更多优化项
]
```

### 第3步：逐个优化
**目标**：根据第2步的结果，通过调用大模型，逐个对优化项进行修改，注意没有涉及到优化项的内容文字需要全部保留

**功能**：
- 针对每个优化项单独调用大模型进行优化
- 确保保留原始内容的所有信息
- 根据JD要求增强相关内容
- 增加关键词匹配
- 使用更专业的表达方式
- 增加量化指标和具体成果
- 保持内容的逻辑性和连贯性

**输出**：
```json
[
  {
    "id": 1,
    "title": "个人信息部分",
    "originalContent": "原始内容",
    "optimizedContent": "优化后内容",
    "optimizationStatus": "completed",
    "optimizedAt": "2024-01-01T00:00:00.000Z"
  },
  // ... 更多优化后的项目
]
```

### 第4步：内容整合
**目标**：通过调用大模型，把所有完成修改的优化项和不需要优化的剩余内容进行整合，注意要保持原来的简历结构

**功能**：
- 将优化后的各个项目整合到原始简历中
- 保持原始简历的完整结构
- 将优化后的内容替换到对应位置
- 保持原有的格式和排版
- 确保所有原始信息都得到保留
- 优化后的内容要自然融入，保持整体一致性

**输出**：
```json
{
  "integratedContent": "最终整合后的完整简历内容"
}
```

## API接口

### 1. 生成优化简历
**POST** `/api/resume/`

**请求参数**：
- `jdText`: 岗位描述文本
- `resumeText`: 简历内容文本
- `jobTitle`: 目标岗位名称（可选）
- `companyName`: 目标公司名称（可选）
- `resumeId`: 已保存的简历ID（可选）

**响应示例**：
```json
{
  "success": true,
  "message": "多步骤简历优化生成成功",
  "data": {
    "generationId": 123,
    "optimizedResume": "优化后的完整简历内容",
    "highlights": "优化亮点说明",
    "originalLength": 5000,
    "optimizedLength": 7500,
    "improvementRatio": 50,
    "generatedAt": "2024-01-01T00:00:00.000Z",
    "optimizationSteps": {
      "step1_jdAnalysis": {
        "title": "JD文案分析",
        "description": "提取岗位重点信息和关键诉求",
        "completed": true,
        "result": { /* JD分析结果 */ }
      },
      "step2_resumeAnalysis": {
        "title": "简历分析",
        "description": "列出需要优化的优化项",
        "completed": true,
        "result": [ /* 优化项列表 */ ]
      },
      "step3_optimization": {
        "title": "逐个优化",
        "description": "对每个优化项进行修改",
        "completed": true,
        "result": [ /* 优化后的项目列表 */ ]
      },
      "step4_integration": {
        "title": "内容整合",
        "description": "整合所有内容，保持原简历结构",
        "completed": true,
        "result": "内容已成功整合到最终简历中"
      }
    }
  }
}
```

### 2. 获取优化进度
**GET** `/api/resume/optimization-progress/:id`

**响应示例**：
```json
{
  "success": true,
  "message": "获取优化进度成功",
  "data": {
    "generationId": 123,
    "status": "completed",
    "progress": {
      "currentStep": 4,
      "totalSteps": 4,
      "steps": [
        {
          "step": 1,
          "title": "JD文案分析",
          "description": "提取岗位重点信息和关键诉求",
          "status": "completed",
          "completed": true
        },
        // ... 其他步骤
      ]
    },
    "createdAt": "2024-01-01T00:00:00.000Z",
    "completedAt": "2024-01-01T00:05:00.000Z"
  }
}
```

## 技术实现

### 核心类：ResumeOptimizer

主要方法：
- `optimizeResume()`: 多步骤优化主入口
- `analyzeJobDescription()`: 第1步 - JD分析
- `analyzeResumeForOptimization()`: 第2步 - 简历分析
- `optimizeItemsIndividually()`: 第3步 - 逐个优化
- `integrateOptimizedContent()`: 第4步 - 内容整合

### 错误处理

- 每个步骤都有独立的错误处理机制
- 如果单个步骤失败，会保留原始内容并继续后续步骤
- 提供详细的错误信息和状态跟踪

### 性能优化

- 支持并发处理多个优化项
- 合理控制API调用频率
- 提供进度跟踪和状态更新

## 使用示例

```javascript
// 调用多步骤简历优化
const resumeOptimizer = new ResumeOptimizer();
const result = await resumeOptimizer.optimizeResume(originalResume, jobDescription);

// 查看优化步骤详情
console.log('JD分析结果:', result.optimizationSteps.jdAnalysis);
console.log('优化项列表:', result.optimizationSteps.optimizationItems);
console.log('优化后项目:', result.optimizationSteps.optimizedItems);
console.log('最终简历:', result.optimizedContent);
```

## 优势

1. **系统性**：将复杂的优化过程拆解为清晰的步骤
2. **可控性**：每个步骤都有明确的目标和输出
3. **可追踪性**：可以查看每个步骤的详细结果
4. **容错性**：单个步骤失败不会影响整体流程
5. **可扩展性**：可以轻松添加新的优化步骤
6. **透明度**：用户可以了解优化的具体过程

## 注意事项

1. 确保每个步骤都保留原始内容的完整性
2. 优化后的内容要与JD要求高度匹配
3. 保持简历的专业性和逻辑性
4. 合理控制API调用成本
5. 提供充分的错误处理和用户反馈
