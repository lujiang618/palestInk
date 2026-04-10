const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 8211;

// 确保 data 目录存在
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// 配置文件上传
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, dataDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'bg-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('只支持图片文件 (jpeg, jpg, png, gif, webp)'));
    }
  }
});

// 中间件
app.use(express.json());
app.use(express.static('public'));

// API 路由

// 获取笔记列表
app.get('/api/notes', (req, res) => {
  try {
    const { page, limit, tag, startDate, endDate, search } = req.query;
    const notes = db.getNotes({
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 20,
      tag,
      startDate,
      endDate,
      search
    });
    res.json(notes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 获取单条笔记
app.get('/api/notes/:id', (req, res) => {
  try {
    const note = db.getNoteById(req.params.id);
    if (!note) {
      return res.status(404).json({ error: '笔记不存在' });
    }
    res.json(note);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 创建笔记
app.post('/api/notes', (req, res) => {
  try {
    const { title, content, tags } = req.body;
    if (!content) {
      return res.status(400).json({ error: '内容不能为空' });
    }
    const note = db.createNote({ title, content, tags });
    res.status(201).json(note);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 更新笔记
app.put('/api/notes/:id', (req, res) => {
  try {
    const { title, content, tags } = req.body;
    if (!content) {
      return res.status(400).json({ error: '内容不能为空' });
    }
    const note = db.updateNote(req.params.id, { title, content, tags });
    res.json(note);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 删除笔记
app.delete('/api/notes/:id', (req, res) => {
  try {
    db.deleteNote(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 获取所有标签
app.get('/api/tags', (req, res) => {
  try {
    const tags = db.getAllTags();
    res.json(tags);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 获取归档日期列表
app.get('/api/archive', (req, res) => {
  try {
    const dates = db.getArchiveDates();
    res.json(dates);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 按日期获取笔记
app.get('/api/archive/:date', (req, res) => {
  try {
    const notes = db.getNotesByDate(req.params.date);
    res.json(notes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 获取模板列表
app.get('/api/templates', (req, res) => {
  try {
    const templates = db.getTemplates();
    res.json(templates);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 创建模板
app.post('/api/templates', (req, res) => {
  try {
    const { name, content } = req.body;
    if (!name || !content) {
      return res.status(400).json({ error: '名称和内容不能为空' });
    }
    db.createTemplate({ name, content });
    res.status(201).json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 删除模板
app.delete('/api/templates/:name', (req, res) => {
  try {
    db.deleteTemplate(req.params.name);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 获取所有设置
app.get('/api/settings', (req, res) => {
  try {
    const settings = db.getAllSettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 保存设置
app.put('/api/settings', (req, res) => {
  try {
    const { bgType, bgColor, bgImage, autoSaveInterval } = req.body;
    if (bgType !== undefined) db.setSetting('bgType', bgType);
    if (bgColor !== undefined) db.setSetting('bgColor', bgColor);
    if (bgImage !== undefined) db.setSetting('bgImage', bgImage);
    if (autoSaveInterval !== undefined) db.setSetting('autoSaveInterval', autoSaveInterval);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 上传背景图片
app.post('/api/settings/background', upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请上传一个图片文件' });
    }
    const imageUrl = '/uploads/' + req.file.filename;
    db.setSetting('bgType', 'image');
    db.setSetting('bgImage', imageUrl);
    res.json({ success: true, url: imageUrl });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 提供上传的文件
app.use('/uploads', express.static(dataDir));

// 启动服务器
app.listen(PORT, () => {
  console.log(`随笔记录程序运行在 http://localhost:${PORT}`);
});
