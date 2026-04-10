# PalestInk API 接口文档

基础 URL: `http://localhost:8211`

---

## 随笔 (Notes)

### 获取随笔列表

```http
GET /api/notes
```

**查询参数:**

| 参数 | 类型 | 说明 |
|------|------|------|
| page | number | 页码，默认 1 |
| limit | number | 每页数量，默认 20 |
| tag | string | 按标签筛选 |
| startDate | string | 起始日期 (YYYY-MM-DD) |
| endDate | string | 结束日期 (YYYY-MM-DD) |
| search | string | 关键词搜索（标题/内容/标签） |

**响应示例:**
```json
[
  {
    "id": 1,
    "title": "今天的想法",
    "content": "这是一篇随笔的内容...",
    "tags": "工作，思考",
    "created_at": "2026-04-08 10:30:00",
    "updated_at": "2026-04-08 10:30:00"
  }
]
```

---

### 获取单条随笔

```http
GET /api/notes/:id
```

**路径参数:**

| 参数 | 类型 | 说明 |
|------|------|------|
| id | number | 随笔 ID |

**响应示例:**
```json
{
  "id": 1,
  "title": "今天的想法",
  "content": "这是一篇随笔的内容...",
  "tags": "工作，思考",
  "created_at": "2026-04-08 10:30:00",
  "updated_at": "2026-04-08 10:30:00"
}
```

---

### 创建随笔

```http
POST /api/notes
```

**请求体:**
```json
{
  "title": "随笔标题",
  "content": "随笔内容（必填）",
  "tags": "标签 1，标签 2"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| title | string | 否 | 标题 |
| content | string | 是 | 内容 |
| tags | string | 否 | 标签，逗号分隔 |

**响应示例:**
```json
{
  "id": 1,
  "title": "随笔标题",
  "content": "随笔内容...",
  "tags": "标签 1，标签 2",
  "created_at": "2026-04-08 10:30:00",
  "updated_at": "2026-04-08 10:30:00"
}
```

---

### 更新随笔

```http
PUT /api/notes/:id
```

**路径参数:**

| 参数 | 类型 | 说明 |
|------|------|------|
| id | number | 随笔 ID |

**请求体:**
```json
{
  "title": "新标题",
  "content": "新内容",
  "tags": "新标签 1, 新标签 2"
}
```

**响应示例:**
```json
{
  "id": 1,
  "title": "新标题",
  "content": "新内容...",
  "tags": "新标签 1, 新标签 2",
  "created_at": "2026-04-08 10:30:00",
  "updated_at": "2026-04-08 11:00:00"
}
```

---

### 删除随笔

```http
DELETE /api/notes/:id
```

**响应示例:**
```json
{
  "success": true
}
```

---

## 标签 (Tags)

### 获取所有标签

```http
GET /api/tags
```

**响应示例:**
```json
["工作", "思考", "生活", "学习"]
```

---

## 归档 (Archive)

### 获取归档日期列表

```http
GET /api/archive
```

**响应示例:**
```json
[
  { "date": "2026-04-08", "count": 5 },
  { "date": "2026-04-07", "count": 3 },
  { "date": "2026-04-06", "count": 1 }
]
```

---

### 按日期获取随笔

```http
GET /api/archive/:date
```

**路径参数:**

| 参数 | 类型 | 说明 |
|------|------|------|
| date | string | 日期 (YYYY-MM-DD) |

**响应示例:**
```json
[
  {
    "id": 1,
    "title": "晨间随笔",
    "content": "...",
    "tags": "早晨",
    "created_at": "2026-04-08 08:00:00",
    "updated_at": "2026-04-08 08:00:00"
  }
]
```

---

## 模板 (Templates)

### 获取模板列表

```http
GET /api/templates
```

**响应示例:**
```json
[
  {
    "id": 1,
    "name": "default",
    "content": "# {{title}}\n\n{{content}}\n\n---\n记录时间：{{date}}",
    "created_at": "2026-04-08 10:00:00"
  }
]
```

---

### 创建模板

```http
POST /api/templates
```

**请求体:**
```json
{
  "name": "日记模板",
  "content": "## {{date}}\n\n### 今日总结\n\n{{content}}"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| name | string | 是 | 模板名称（唯一） |
| content | string | 是 | 模板内容 |

**响应示例:**
```json
{
  "success": true
}
```

---

### 删除模板

```http
DELETE /api/templates/:name
```

**路径参数:**

| 参数 | 类型 | 说明 |
|------|------|------|
| name | string | 模板名称 |

**响应示例:**
```json
{
  "success": true
}
```

---

## 设置 (Settings)

### 获取所有设置

```http
GET /api/settings
```

**响应示例:**
```json
[
  { "key": "bgType", "value": "color", "updated_at": "2026-04-08 10:00:00" },
  { "key": "bgColor", "value": "#f5f5f5", "updated_at": "2026-04-08 10:00:00" },
  { "key": "bgImage", "value": "/uploads/bg-1234567890.png", "updated_at": "2026-04-08 10:00:00" }
]
```

| 设置项 | 说明 |
|--------|------|
| bgType | 背景类型：`color` 或 `image` |
| bgColor | 纯色背景颜色值（十六进制） |
| bgImage | 背景图片 URL |

---

### 保存设置

```http
PUT /api/settings
```

**请求体:**
```json
{
  "bgType": "color",
  "bgColor": "#ffffff"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| bgType | string | 否 | 背景类型 |
| bgColor | string | 否 | 背景颜色 |
| bgImage | string | 否 | 背景图片 URL |

**响应示例:**
```json
{
  "success": true
}
```

---

### 上传背景图片

```http
POST /api/settings/background
```

**请求体:** `multipart/form-data`

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| image | File | 是 | 图片文件（jpeg/jpg/png/gif/webp） |

**响应示例:**
```json
{
  "success": true,
  "url": "/uploads/bg-1234567890.png"
}
```

---

## 错误响应

所有接口在发生错误时返回统一格式：

```json
{
  "error": "错误信息描述"
}
```

| HTTP 状态码 | 说明 |
|------------|------|
| 200 | 成功 |
| 201 | 创建成功 |
| 400 | 请求参数错误 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |
