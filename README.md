# PalestInk 随笔记录程序

简洁的 Web 随笔记录程序，支持标签分类、全文搜索、日期归档和模板功能。

## 快速开始

### 本地运行

#### 安装依赖

```bash
npm install
```

#### 运行

```bash
npm start
```

访问 http://localhost:8211

#### 开发模式（自动重启）

```bash
npm run dev
```

### Docker 部署

#### 使用 docker-compose（推荐）

```bash
docker-compose up -d
```

#### 使用 Docker 命令

```bash
# 构建镜像
docker build -t palest-ink .

# 运行容器
docker run -d \
  --name palest-ink \
  -p 8211:8211 \
  -v $(pwd)/data:/app/data \
  -e PORT=8211 \
  palest-ink
```

访问 http://localhost:8211

#### 数据持久化

数据目录 `./data` 已挂载到容器，包含：
- `notes.db` - SQLite 数据库
- 上传的背景图片

## 功能

- **新建/编辑随笔** - 简洁的编辑界面
- **标签分类** - 为随笔添加标签，方便整理
- **全文搜索** - 按关键词搜索标题、内容和标签
- **日期归档** - 按日期查看历史随笔
- **模板支持** - 使用预设模板快速开始
- **背景设置** - 支持纯色背景和图片背景

## 快捷键

- `Ctrl/Cmd + S` - 保存
- `Ctrl/Cmd + N` - 新建

## 开机自启动

### Linux (systemd)

```bash
sudo chmod +x scripts/install-service.sh
sudo ./scripts/install-service.sh
```

### macOS (launchd)

创建 `~/Library/LaunchAgents/com.palestink.app.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.palestink.app</string>
    <key>ProgramArguments</key>
    <array>
        <string>/usr/local/bin/node</string>
        <string>/path/to/palestInk/server.js</string>
    </array>
    <key>WorkingDirectory</key>
    <string>/path/to/palestInk</string>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
</dict>
</plist>
```

然后运行：
```bash
launchctl load ~/Library/LaunchAgents/com.palestink.app.plist
```

## API 接口

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | /api/notes | 获取笔记列表 |
| GET | /api/notes/:id | 获取单条笔记 |
| POST | /api/notes | 创建笔记 |
| PUT | /api/notes/:id | 更新笔记 |
| DELETE | /api/notes/:id | 删除笔记 |
| GET | /api/tags | 获取所有标签 |
| GET | /api/archive | 获取归档日期 |
| GET | /api/templates | 获取模板列表 |
| GET | /api/settings | 获取所有设置 |
| PUT | /api/settings | 保存设置 |
| POST | /api/settings/background | 上传背景图片 |

## 数据存储

数据存储在 `data/notes.db` (SQLite 数据库)

## 技术栈

- **后端**: Node.js + Express + better-sqlite3
- **前端**: 原生 HTML + CSS + JavaScript
