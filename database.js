const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'notes.db');
const db = new Database(dbPath);

// 初始化数据库表
db.exec(`
  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT DEFAULT '',
    content TEXT NOT NULL,
    tags TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// 插入默认模板
db.exec(`
  INSERT OR IGNORE INTO templates (name, content) VALUES
    ('default', '# {{title}}\n\n{{content}}\n\n---\n记录时间：{{date}}')
`);

// 笔记操作
function getNotes(options = {}) {
  const { page = 1, limit = 20, tag, startDate, endDate, search } = options;
  const offset = (page - 1) * limit;

  let query = 'SELECT * FROM notes WHERE 1=1';
  const params = [];

  if (tag) {
    query += ' AND tags LIKE ?';
    params.push(`%${tag}%`);
  }

  if (startDate) {
    query += ' AND DATE(created_at) >= ?';
    params.push(startDate);
  }

  if (endDate) {
    query += ' AND DATE(created_at) <= ?';
    params.push(endDate);
  }

  if (search) {
    query += ' AND (title LIKE ? OR content LIKE ? OR tags LIKE ?)';
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const stmt = db.prepare(query);
  return stmt.all(...params);
}

function getNoteById(id) {
  const stmt = db.prepare('SELECT * FROM notes WHERE id = ?');
  return stmt.get(id);
}

function createNote({ title, content, tags }) {
  const stmt = db.prepare(`
    INSERT INTO notes (title, content, tags) VALUES (?, ?, ?)
  `);
  const result = stmt.run(title || '', content, tags || '');
  return getNoteById(result.lastInsertRowid);
}

function updateNote(id, { title, content, tags }) {
  const stmt = db.prepare(`
    UPDATE notes
    SET title = ?, content = ?, tags = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);
  stmt.run(title || '', content, tags || '', id);
  return getNoteById(id);
}

function deleteNote(id) {
  const stmt = db.prepare('DELETE FROM notes WHERE id = ?');
  return stmt.run(id);
}

function getAllTags() {
  const stmt = db.prepare("SELECT tags FROM notes WHERE tags IS NOT NULL AND tags != ''");
  const rows = stmt.all();
  const tagSet = new Set();
  rows.forEach(row => {
    if (row.tags) {
      row.tags.split(',').forEach(tag => {
        const trimmed = tag.trim();
        if (trimmed) tagSet.add(trimmed);
      });
    }
  });
  return Array.from(tagSet).sort();
}

function getNotesByDate(date) {
  const stmt = db.prepare('SELECT * FROM notes WHERE DATE(created_at) = ? ORDER BY created_at DESC');
  return stmt.all(date);
}

function getArchiveDates() {
  const stmt = db.prepare(`
    SELECT DATE(created_at) as date, COUNT(*) as count
    FROM notes
    GROUP BY DATE(created_at)
    ORDER BY date DESC
  `);
  return stmt.all();
}

// 模板操作
function getTemplates() {
  const stmt = db.prepare('SELECT * FROM templates');
  return stmt.all();
}

function getTemplateByName(name) {
  const stmt = db.prepare('SELECT * FROM templates WHERE name = ?');
  return stmt.get(name);
}

function createTemplate({ name, content }) {
  const stmt = db.prepare('INSERT INTO templates (name, content) VALUES (?, ?)');
  return stmt.run(name, content);
}

function deleteTemplate(name) {
  const stmt = db.prepare('DELETE FROM templates WHERE name = ?');
  return stmt.run(name);
}

// 设置操作
function getSetting(key) {
  const stmt = db.prepare('SELECT value FROM settings WHERE key = ?');
  const row = stmt.get(key);
  return row ? row.value : null;
}

function getAllSettings() {
  const stmt = db.prepare('SELECT * FROM settings');
  return stmt.all();
}

function setSetting(key, value) {
  const stmt = db.prepare(`
    INSERT INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
  `);
  return stmt.run(key, value);
}

module.exports = {
  db,
  getNotes,
  getNoteById,
  createNote,
  updateNote,
  deleteNote,
  getAllTags,
  getNotesByDate,
  getArchiveDates,
  getTemplates,
  getTemplateByName,
  createTemplate,
  deleteTemplate,
  getSetting,
  getAllSettings,
  setSetting
};
