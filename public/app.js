// 状态
let currentNoteId = null;
let currentView = 'list';
let currentTag = null;
let currentSettings = {
  bgType: 'color',
  bgColor: '#f5f5f5',
  bgImage: '',
  autoSaveInterval: '0' // 自动保存间隔（分钟），0 表示关闭
};
let allTags = []; // 所有可用标签
let selectedSuggestionIndex = -1; // 当前选中的建议索引

// 自动保存定时器
let autoSaveTimer = null;
let autoSaveCounter = 0;

// DOM 元素
const searchInput = document.getElementById('searchInput');
const noteList = document.getElementById('noteList');
const archiveList = document.getElementById('archiveList');
const tagList = document.getElementById('tagList');
const settingsPanel = document.getElementById('settingsPanel');
const noteTitle = document.getElementById('noteTitle');
const noteContent = document.getElementById('noteContent');
const noteTags = document.getElementById('noteTags');
const templateSelect = document.getElementById('templateSelect');
const saveBtn = document.getElementById('saveBtn');
const deleteBtn = document.getElementById('deleteBtn');
const noteInfo = document.getElementById('noteInfo');
const autoSaveInfo = document.getElementById('autoSaveInfo');
const tabBtns = document.querySelectorAll('.tab-btn');
const tagSuggestions = document.getElementById('tagSuggestions');
const insertDividerBtn = document.getElementById('insertDividerBtn');

// 弹窗 DOM
const noteModal = document.getElementById('noteModal');
const modalTitle = document.getElementById('modalTitle');
const modalNoteTitle = document.getElementById('modalNoteTitle');
const modalNoteContent = document.getElementById('modalNoteContent');
const modalNoteTags = document.getElementById('modalNoteTags');
const modalTagSuggestions = document.getElementById('modalTagSuggestions');
const modalSaveBtn = document.getElementById('modalSaveBtn');
const modalCancelBtn = document.getElementById('modalCancelBtn');
const modalClose = document.getElementById('modalClose');
const modalInsertDividerBtn = document.getElementById('modalInsertDividerBtn');

// 预设颜色
const presetColors = [
  '#f5f5f5', '#ffffff', '#fef3c7', '#dbeafe',
  '#dcfce7', '#fce7f3', '#f3e8ff', '#e0e7ff',
  '#fee2e2', '#ffedd5', '#cffafe', '#f3f4f6'
];

// 初始化
async function init() {
  await loadSettings();
  await loadTemplates();
  await loadTags();
  await loadNoteList();
  setupEventListeners();
  startAutoSaveTimer();
}

// 加载设置
async function loadSettings() {
  try {
    const res = await fetch('/api/settings');
    const settings = await res.json();
    settings.forEach(s => {
      currentSettings[s.key] = s.value;
    });
    // 如果背景类型是 image 但没有图片，切换到颜色模式
    if (currentSettings.bgType === 'image' && !currentSettings.bgImage) {
      currentSettings.bgType = 'color';
    }
    applyBackground();
  } catch (error) {
    console.error('加载设置失败:', error);
  }
}

// 应用背景
function applyBackground() {
  const editor = document.querySelector('.editor');
  const sidebar = document.querySelector('.sidebar');

  if (currentSettings.bgType === 'image' && currentSettings.bgImage) {
    editor.style.background = `url(${currentSettings.bgImage}) center/cover no-repeat`;
  } else {
    editor.style.background = currentSettings.bgColor || '#fff';
  }

  // sidebar 使用相同的背景色，但添加半透明效果
  if (currentSettings.bgType === 'image' && currentSettings.bgImage) {
    sidebar.style.background = `url(${currentSettings.bgImage}) center/cover no-repeat`;
  } else {
    sidebar.style.background = currentSettings.bgColor || '#fff';
  }
}

// 保存设置
async function saveSettings(settings) {
  try {
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings)
    });
    Object.assign(currentSettings, settings);
    applyBackground();

    // 如果自动保存间隔改变，重启定时器
    if (settings.autoSaveInterval !== undefined) {
      startAutoSaveTimer();
    }
  } catch (error) {
    console.error('保存设置失败:', error);
  }
}

// 启动自动保存定时器
function startAutoSaveTimer() {
  if (autoSaveTimer) {
    clearInterval(autoSaveTimer);
    autoSaveTimer = null;
  }

  const interval = parseInt(currentSettings.autoSaveInterval) || 0;
  if (interval > 0) {
    let secondsRemaining = interval * 60;

    // 每秒更新一次倒计时
    autoSaveTimer = setInterval(() => {
      secondsRemaining--;
      if (secondsRemaining <= 0) {
        // 时间到了，自动保存（只在有正在编辑的笔记时保存）
        if (currentNoteId && (noteContent.value.trim() || noteTitle.value.trim())) {
          saveNote(true);
        }
        secondsRemaining = interval * 60;
      }
      updateAutoSaveInfo(secondsRemaining);
    }, 1000);
    updateAutoSaveInfo(secondsRemaining);
  } else {
    autoSaveCounter = 0;
    updateAutoSaveInfo(0);
  }
}

// 更新自动保存信息显示
function updateAutoSaveInfo(secondsRemaining = 0) {
  if (!autoSaveInfo) return;

  const interval = parseInt(currentSettings.autoSaveInterval) || 0;
  // 只有在编辑笔记时才显示倒计时
  if (interval > 0 && currentNoteId) {
    const minutes = Math.floor(secondsRemaining / 60);
    const seconds = secondsRemaining % 60;
    if (minutes > 0) {
      autoSaveInfo.textContent = `自动保存：${minutes}分${seconds}秒后`;
    } else {
      autoSaveInfo.textContent = `自动保存：${seconds}秒后`;
    }
  } else {
    autoSaveInfo.textContent = '';
  }
}

// 加载模板
async function loadTemplates() {
  try {
    const res = await fetch('/api/templates');
    const templates = await res.json();
    templates.forEach(t => {
      const option = document.createElement('option');
      option.value = t.name;
      option.textContent = t.name;
      templateSelect.appendChild(option);
    });
  } catch (error) {
    console.error('加载模板失败:', error);
  }
}

// 加载标签列表
async function loadTags() {
  try {
    const res = await fetch('/api/tags');
    allTags = await res.json();
  } catch (error) {
    console.error('加载标签失败:', error);
    allTags = [];
  }
}

// 显示标签建议
function showTagSuggestions(filterText = '') {
  if (!allTags || allTags.length === 0) return;

  // 获取已选择的标签
  const currentValue = noteTags.value;
  const parts = currentValue.split(',').map(s => s.trim());
  const lastPart = parts[parts.length - 1].toLowerCase();
  const prefix = parts.slice(0, parts.length - 1).join(', ');

  // 过滤标签（排除已选择的）
  const suggestions = allTags.filter(tag =>
    tag.toLowerCase().includes(lastPart) && !parts.slice(0, -1).includes(tag)
  );

  if (suggestions.length === 0) {
    hideSuggestions();
    return;
  }

  tagSuggestions.innerHTML = suggestions.map((tag, index) =>
    `<div class="tag-suggestion-item ${index === selectedSuggestionIndex ? 'selected' : ''}" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</div>`
  ).join('');

  tagSuggestions.classList.add('show');

  // 点击选择标签
  tagSuggestions.querySelectorAll('.tag-suggestion-item').forEach(item => {
    item.addEventListener('click', () => {
      const tag = item.dataset.tag;
      const newTags = prefix ? `${prefix}, ${tag}` : tag;
      noteTags.value = newTags;
      hideSuggestions();
      selectedSuggestionIndex = -1;
    });
  });
}

// 隐藏标签建议
function hideSuggestions() {
  tagSuggestions.classList.remove('show');
  selectedSuggestionIndex = -1;
}

// 更新选中的建议
function updateSelectedSuggestion() {
  const suggestions = tagSuggestions.querySelectorAll('.tag-suggestion-item');
  suggestions.forEach((item, index) => {
    item.classList.toggle('selected', index === selectedSuggestionIndex);
  });
}

// 加载笔记列表
async function loadNoteList(search = '') {
  try {
    let url = '/api/notes?limit=100';
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (currentTag) url += `&tag=${encodeURIComponent(currentTag)}`;

    const res = await fetch(url);
    const notes = await res.json();
    renderNoteList(notes);
  } catch (error) {
    console.error('加载列表失败:', error);
  }
}

// 渲染笔记列表
function renderNoteList(notes) {
  noteList.innerHTML = '';
  if (notes.length === 0) {
    noteList.innerHTML = '<div style="padding: 20px; text-align: center; color: #999;">暂无随笔</div>';
    return;
  }

  notes.forEach(note => {
    const div = document.createElement('div');
    div.className = 'note-item';
    if (note.id === currentNoteId) div.classList.add('active');

    const title = (note.title && note.title.trim()) ? note.title.trim() : '无标题';
    const preview = note.content.substring(0, 50).replace(/\n/g, ' ');
    const date = new Date(note.created_at).toLocaleString('zh-CN');
    const tags = note.tags ? note.tags.split(',').map(t => t.trim()) : [];

    let tagsHtml = '';
    if (tags.length > 0) {
      tagsHtml = '<div class="note-item-tags">' + tags.map(t => `<span class="tag-badge">${t}</span>`).join('') + '</div>';
    }

    div.innerHTML = `
      <div class="note-item-title">${escapeHtml(title)}</div>
      <div class="note-item-preview">${escapeHtml(preview)}</div>
      <div class="note-item-date">${date}</div>
      ${tagsHtml}
    `;

    div.addEventListener('click', () => loadNote(note.id));
    noteList.appendChild(div);
  });
}

// 加载归档列表
async function loadArchiveList() {
  try {
    const res = await fetch('/api/archive');
    const dates = await res.json();
    renderArchiveList(dates);
  } catch (error) {
    console.error('加载归档失败:', error);
  }
}

function renderArchiveList(dates) {
  archiveList.innerHTML = '';
  dates.forEach(item => {
    const div = document.createElement('div');
    div.className = 'archive-item';
    div.innerHTML = `
      <span>${item.date}</span>
      <span class="archive-count">${item.count} 篇</span>
    `;
    div.addEventListener('click', () => loadNotesByDate(item.date));
    archiveList.appendChild(div);
  });
}

// 加载标签列表
async function loadTagList() {
  try {
    const res = await fetch('/api/tags');
    const tags = await res.json();
    renderTagList(tags);
  } catch (error) {
    console.error('加载标签失败:', error);
  }
}

function renderTagList(tags) {
  tagList.innerHTML = '';
  if (tags.length === 0) {
    tagList.innerHTML = '<div style="padding: 20px; text-align: center; color: #999;">暂无标签</div>';
    return;
  }

  tags.forEach(tag => {
    const div = document.createElement('div');
    div.className = 'tag-item';
    div.innerHTML = `
      <span>${escapeHtml(tag)}</span>
    `;
    div.addEventListener('click', () => filterByTag(tag));
    tagList.appendChild(div);
  });
}

// 按日期加载笔记
async function loadNotesByDate(date) {
  try {
    const res = await fetch(`/api/archive/${date}`);
    const notes = await res.json();
    currentNoteId = null;
    noteTitle.value = '';
    noteContent.value = '';
    noteTags.value = '';
    noteInfo.textContent = `归档日期：${date}`;
    renderNoteList(notes);
    switchView('list');
  } catch (error) {
    console.error('加载日期笔记失败:', error);
  }
}

// 按标签筛选
function filterByTag(tag) {
  currentTag = tag;
  currentNoteId = null;
  noteTitle.value = '';
  noteContent.value = '';
  noteTags.value = '';
  loadNoteList(searchInput.value);
  switchView('list');
}

// 加载单条笔记
async function loadNote(id) {
  try {
    const res = await fetch(`/api/notes/${id}`);
    const note = await res.json();
    currentNoteId = note.id;
    noteTitle.value = note.title || '';
    noteContent.value = note.content;
    noteTags.value = note.tags || '';
    noteInfo.textContent = `创建于 ${new Date(note.created_at).toLocaleString('zh-CN')} | 更新于 ${new Date(note.updated_at).toLocaleString('zh-CN')}`;
    await loadNoteList(searchInput.value);
  } catch (error) {
    console.error('加载笔记失败:', error);
  }
}

// 保存笔记
async function saveNote(isAutoSave = false) {
  try {
    const data = {
      title: noteTitle.value.trim(),
      content: noteContent.value,
      tags: noteTags.value.trim()
    };

    if (!data.content) {
      if (!isAutoSave) alert('内容不能为空');
      return;
    }

    let res;
    if (currentNoteId) {
      res = await fetch(`/api/notes/${currentNoteId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } else {
      res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    }

    const note = await res.json();
    currentNoteId = note.id;
    noteInfo.textContent = `创建于 ${new Date(note.created_at).toLocaleString('zh-CN')} | 更新于 ${new Date(note.updated_at).toLocaleString('zh-CN')}`;

    if (!isAutoSave) {
      await loadNoteList(searchInput.value);
    }
  } catch (error) {
    console.error('保存失败:', error);
  }
}

// 保存笔记（弹窗）
async function saveNoteModal() {
  try {
    const data = {
      title: modalNoteTitle.value.trim(),
      content: modalNoteContent.value,
      tags: modalNoteTags.value.trim()
    };

    if (!data.content) {
      alert('内容不能为空');
      return;
    }

    let res;
    if (currentNoteId) {
      res = await fetch(`/api/notes/${currentNoteId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } else {
      res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    }

    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.error || '保存失败');
    }

    const note = await res.json();
    currentNoteId = note.id;
    await loadNoteList(searchInput.value);
    closeModal();
  } catch (error) {
    console.error('保存失败:', error);
    alert('保存失败：' + error.message);
  }
}

// 删除笔记
async function deleteNote() {
  if (!currentNoteId) return;
  if (!confirm('确定要删除这篇随笔吗？')) return;

  try {
    await fetch(`/api/notes/${currentNoteId}`, { method: 'DELETE' });
    currentNoteId = null;
    noteTitle.value = '';
    noteContent.value = '';
    noteTags.value = '';
    noteInfo.textContent = '';
    await loadNoteList(searchInput.value);
  } catch (error) {
    console.error('删除失败:', error);
  }
}

// 渲染设置面板
function renderSettings() {
  const colorOptionsHtml = presetColors.map(color => `
    <button class="color-btn ${currentSettings.bgColor === color ? 'active' : ''}" data-color="${color}">
      <div class="color-preview" style="background: ${color}"></div>
    </button>
  `).join('');

  settingsPanel.innerHTML = `
    <div class="settings-section">
      <h3>背景类型</h3>
      <div class="setting-item">
        <div class="bg-options">
          <button class="bg-btn ${currentSettings.bgType === 'color' ? 'active' : ''}" data-type="color">
            <div class="color-preview" style="background: linear-gradient(135deg, #f5f5f5 50%, #ddd 50%)"></div>
          </button>
          <button class="bg-btn ${currentSettings.bgType === 'image' ? 'active' : ''}" data-type="image">
            <div class="color-preview" style="background: url('data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23ddd%22 width=%22100%22 height=%22100%22/><circle fill=%22%23fff%22 cx=%2250%22 cy=%2250%22 r=%2220%22/></svg>') center/cover"></div>
          </button>
        </div>
      </div>
    </div>

    <div class="settings-section" id="colorSettings" style="display: ${currentSettings.bgType === 'color' ? 'block' : 'none'}">
      <h3>选择颜色</h3>
      <div class="color-options">
        ${colorOptionsHtml}
      </div>
      <div class="custom-color-input">
        <input type="color" id="customColorPicker" value="${currentSettings.bgColor || '#f5f5f5'}">
        <input type="text" id="customColorInput" value="${currentSettings.bgColor || '#f5f5f5'}" placeholder="#f5f5f5">
      </div>
    </div>

    <div class="settings-section" id="imageSettings" style="display: ${currentSettings.bgType === 'image' ? 'block' : 'none'}">
      <h3>上传背景图片</h3>
      <div class="image-upload">
        <label class="upload-btn" for="imageFileInput">选择图片</label>
        <input type="file" id="imageFileInput" accept="image/*">
        ${currentSettings.bgImage ? `
          <div style="margin-top: 12px;">
            <img src="${currentSettings.bgImage}" class="current-bg-image" alt="当前背景">
            <button class="remove-bg-btn" id="removeBgBtn">移除背景图片</button>
          </div>
        ` : ''}
      </div>
    </div>

    <div class="settings-section">
      <h3>自动保存</h3>
      <div class="setting-item">
        <label>自动保存间隔（分钟，0 表示关闭）</label>
        <input type="number" id="autoSaveInterval" value="${currentSettings.autoSaveInterval || '0'}" min="0" max="60">
      </div>
    </div>
  `;

  // 绑定事件
  settingsPanel.querySelectorAll('.bg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      settingsPanel.querySelectorAll('.bg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const type = btn.dataset.type;
      document.getElementById('colorSettings').style.display = type === 'color' ? 'block' : 'none';
      document.getElementById('imageSettings').style.display = type === 'image' ? 'block' : 'none';
      saveSettings({ bgType: type });
    });
  });

  settingsPanel.querySelectorAll('.color-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      settingsPanel.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const color = btn.dataset.color;
      document.getElementById('customColorPicker').value = color;
      document.getElementById('customColorInput').value = color;
      saveSettings({ bgColor: color });
    });
  });

  const customColorPicker = document.getElementById('customColorPicker');
  const customColorInput = document.getElementById('customColorInput');

  customColorPicker.addEventListener('input', (e) => {
    const color = e.target.value;
    customColorInput.value = color;
    settingsPanel.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
    saveSettings({ bgColor: color });
  });

  customColorInput.addEventListener('change', (e) => {
    const color = e.target.value;
    if (/^#[0-9A-Fa-f]{6}$/.test(color)) {
      customColorPicker.value = color;
      settingsPanel.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
      saveSettings({ bgColor: color });
    }
  });

  const imageFileInput = document.getElementById('imageFileInput');
  imageFileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await fetch('/api/settings/background', {
        method: 'POST',
        body: formData
      });
      const result = await res.json();
      if (result.success) {
        saveSettings({ bgImage: result.url });
        renderSettings();
      }
    } catch (error) {
      console.error('上传失败:', error);
      alert('上传失败：' + error.message);
    }
  });

  const removeBtn = document.getElementById('removeBgBtn');
  if (removeBtn) {
    removeBtn.addEventListener('click', () => {
      saveSettings({ bgImage: '', bgType: 'color' });
      renderSettings();
    });
  }

  // 自动保存间隔设置
  const autoSaveIntervalInput = document.getElementById('autoSaveInterval');
  if (autoSaveIntervalInput) {
    autoSaveIntervalInput.addEventListener('change', () => {
      saveSettings({ autoSaveInterval: autoSaveIntervalInput.value });
    });
  }
}

// 切换视图
function switchView(view) {
  currentView = view;
  currentTag = null;

  tabBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });

  noteList.style.display = view === 'list' ? 'block' : 'none';
  archiveList.style.display = view === 'archive' ? 'block' : 'none';
  tagList.style.display = view === 'tags' ? 'block' : 'none';
  settingsPanel.style.display = view === 'settings' ? 'block' : 'none';

  if (view === 'archive') {
    loadArchiveList();
  } else if (view === 'tags') {
    loadTagList();
  } else if (view === 'settings') {
    renderSettings();
  } else {
    loadNoteList(searchInput.value);
  }
}

// 应用模板
function applyTemplate(templateName) {
  if (!templateName) return;
  fetch(`/api/templates/${templateName}`)
    .then(r => r.json())
    .then(template => {
      if (template && template.content) {
        noteContent.value = template.content;
      }
    })
    .catch(console.error);
}

// 设置事件监听
function setupEventListeners() {
  // 搜索
  searchInput.addEventListener('input', (e) => {
    loadNoteList(e.target.value);
  });

  // 标签页切换
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  // 保存
  saveBtn.addEventListener('click', saveNote);

  // 删除
  deleteBtn.addEventListener('click', deleteNote);

  // 模板选择
  templateSelect.addEventListener('change', (e) => {
    applyTemplate(e.target.value);
  });

  // 标签输入 - 显示建议
  noteTags.addEventListener('input', () => {
    const value = noteTags.value;
    const parts = value.split(',');
    const lastPart = parts[parts.length - 1].trim();
    if (lastPart.length > 0) {
      showTagSuggestions(lastPart);
    } else {
      hideSuggestions();
    }
  });

  // 标签输入 - 键盘导航
  noteTags.addEventListener('keydown', (e) => {
    const suggestions = tagSuggestions.querySelectorAll('.tag-suggestion-item');
    if (suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedSuggestionIndex = (selectedSuggestionIndex + 1) % suggestions.length;
      updateSelectedSuggestion();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedSuggestionIndex = (selectedSuggestionIndex - 1 + suggestions.length) % suggestions.length;
      updateSelectedSuggestion();
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      if (selectedSuggestionIndex >= 0 && suggestions[selectedSuggestionIndex]) {
        e.preventDefault();
        suggestions[selectedSuggestionIndex].click();
      }
    } else if (e.key === 'Escape') {
      hideSuggestions();
    }
  });

  // 点击其他地方隐藏建议
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.tags-input-container')) {
      hideSuggestions();
    }
  });

  // 新建按钮
  const newNoteBtn = document.getElementById('newNoteBtn');
  if (newNoteBtn) {
    newNoteBtn.addEventListener('click', () => {
      openModal();
    });
  }

  // 弹窗事件
  if (modalClose) {
    modalClose.addEventListener('click', closeModal);
  }
  if (modalCancelBtn) {
    modalCancelBtn.addEventListener('click', closeModal);
  }
  if (modalSaveBtn) {
    modalSaveBtn.addEventListener('click', saveNoteModal);
  }
  if (noteModal) {
    noteModal.addEventListener('click', (e) => {
      if (e.target === noteModal) {
        closeModal();
      }
    });
  }

  // 弹窗标签输入事件
  if (modalNoteTags) {
    modalNoteTags.addEventListener('input', () => {
      const value = modalNoteTags.value;
      const parts = value.split(',');
      const lastPart = parts[parts.length - 1].trim();
      if (lastPart.length > 0) {
        showModalTagSuggestions(lastPart);
      } else {
        hideModalTagSuggestions();
      }
    });

    modalNoteTags.addEventListener('keydown', (e) => {
      const suggestions = modalTagSuggestions.querySelectorAll('.tag-suggestion-item');
      if (suggestions.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedSuggestionIndex = (selectedSuggestionIndex + 1) % suggestions.length;
        updateSelectedSuggestion();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedSuggestionIndex = (selectedSuggestionIndex - 1 + suggestions.length) % suggestions.length;
        updateSelectedSuggestion();
      } else if (e.key === 'Enter' || e.key === 'Tab') {
        if (selectedSuggestionIndex >= 0 && suggestions[selectedSuggestionIndex]) {
          e.preventDefault();
          suggestions[selectedSuggestionIndex].click();
        }
      } else if (e.key === 'Escape') {
        hideModalTagSuggestions();
      }
    });
  }

  // 插入分隔线按钮
  if (insertDividerBtn) {
    insertDividerBtn.addEventListener('click', () => {
      insertAtCursor(noteContent, '\n-------------------------------------------------------------------------------------------------------------------------------------------\n');
    });
  }

  if (modalInsertDividerBtn) {
    modalInsertDividerBtn.addEventListener('click', () => {
      insertAtCursor(modalNoteContent, '\n-------------------------------------------------------------------------------------------------------------------------------------------\n');
    });
  }

  // 快捷键
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      // 如果弹窗打开，保存弹窗内容
      if (noteModal.classList.contains('show')) {
        saveNoteModal();
      } else {
        saveNote();
      }
    }

    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
      e.preventDefault();
      openModal();
    }

    if (e.key === 'Escape') {
      if (noteModal.classList.contains('show')) {
        closeModal();
      }
    }
  });
}

// HTML 转义
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// 在光标位置插入文本
function insertAtCursor(textarea, text) {
  if (!textarea) return;

  const startPos = textarea.selectionStart;
  const endPos = textarea.selectionEnd;
  const before = textarea.value.substring(0, startPos);
  const after = textarea.value.substring(endPos);

  textarea.value = before + text + after;
  textarea.selectionStart = textarea.selectionEnd = startPos + text.length;
  textarea.focus();
}

// 打开弹窗
function openModal(note = null) {
  if (note) {
    modalTitle.textContent = '编辑随笔';
    modalNoteTitle.value = note.title || '';
    modalNoteContent.value = note.content;
    modalNoteTags.value = note.tags || '';
    currentNoteId = note.id;
  } else {
    modalTitle.textContent = '新建随笔';
    modalNoteTitle.value = '';
    modalNoteContent.value = '';
    modalNoteTags.value = '';
    currentNoteId = null;
  }
  noteModal.classList.add('show');
  modalNoteContent.focus();
}

// 关闭弹窗
function closeModal() {
  noteModal.classList.remove('show');
  modalTagSuggestions.classList.remove('show');
}

// 弹窗标签建议
function showModalTagSuggestions() {
  if (!allTags || allTags.length === 0) return;

  const currentValue = modalNoteTags.value;
  const parts = currentValue.split(',').map(s => s.trim());
  const lastPart = parts[parts.length - 1].toLowerCase();
  const prefix = parts.slice(0, parts.length - 1).join(', ');

  const suggestions = allTags.filter(tag =>
    tag.toLowerCase().includes(lastPart) && !parts.slice(0, -1).includes(tag)
  );

  if (suggestions.length === 0) {
    modalTagSuggestions.classList.remove('show');
    return;
  }

  modalTagSuggestions.innerHTML = suggestions.map((tag, index) =>
    `<div class="tag-suggestion-item ${index === selectedSuggestionIndex ? 'selected' : ''}" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</div>`
  ).join('');

  modalTagSuggestions.classList.add('show');

  modalTagSuggestions.querySelectorAll('.tag-suggestion-item').forEach(item => {
    item.addEventListener('click', () => {
      const tag = item.dataset.tag;
      const newTags = prefix ? `${prefix}, ${tag}` : tag;
      modalNoteTags.value = newTags;
      modalTagSuggestions.classList.remove('show');
      selectedSuggestionIndex = -1;
    });
  });
}

// 隐藏弹窗标签建议
function hideModalTagSuggestions() {
  modalTagSuggestions.classList.remove('show');
  selectedSuggestionIndex = -1;
}

// 启动
init();
