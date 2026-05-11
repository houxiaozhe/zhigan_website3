/**
 * 智感科技 管理后台 JS
 * 纯原生实现，无框架依赖
 */
(function () {
  'use strict';

  // ─── 全局状态 ───────────────────────────────────────
  const API = ''; // 与页面同源，Express 直接处理
  const STATE = {
    token:      localStorage.getItem('token') || '',
    username:   localStorage.getItem('username') || '',
    products:   [],
    categories: [],
    page:       1,
    total:      0,
    keyword:    '',
    category:   '',
    limit:      50,
    editingId:  null,
    deleteId:   null,
    uploadedImage: '',
    dragging:   null
  };

  // ─── DOM 引用 ───────────────────────────────────────
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  // ─── 工具函数 ───────────────────────────────────────
  const $api = (path, options = {}) => {
    const headers = { 'Content-Type': 'application/json' };
    if (STATE.token) headers['x-token'] = STATE.token;
    return fetch(API + path, { ...options, headers: { ...headers, ...options.headers } })
      .then(r => r.json())
      .catch(() => ({ success: false, message: '网络错误，请检查服务是否启动' }));
  };

  const toast = (msg, type = 'success') => {
    const el = $('#toast');
    el.textContent = msg;
    el.className = `toast ${type} show`;
    setTimeout(() => el.classList.remove('show'), 3000);
  };

  const formatDate = (str) => {
    if (!str) return '—';
    const d = new Date(str);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  };

  const escape = (s) => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

  // ─── 登录 / 登出 ────────────────────────────────────
  function showLogin() {
    $('#loginPage').style.display = 'flex';
    $('#mainApp').style.display   = 'none';
  }

  function showMain() {
    $('#loginPage').style.display = 'none';
    $('#mainApp').style.display   = 'flex';
    $('#currentUser').textContent  = STATE.username;
    // 恢复上次 Tab（不重新加载数据，由各 Tab 导航处理）
    var savedTab = sessionStorage.getItem('activeTab') || 'products';
    var tabItem = document.querySelector('.nav-item[data-tab="' + savedTab + '"]');
    if (tabItem) {
      $$('.nav-item').forEach(i => i.classList.remove('active'));
      tabItem.classList.add('active');
      var tab = tabItem.dataset.tab;
      $('#productsPanel').style.display = tab === 'products' ? 'block' : 'none';
      $('#configPanel').style.display   = tab === 'config'   ? 'block' : 'none';
      if ($('#newsPanel')) $('#newsPanel').style.display = tab === 'news' ? 'block' : 'none';
    } else {
      $('#productsPanel').style.display = 'block';
    }
    // 加载当前 Tab 数据
    loadCategories();
    loadConfig();
    var curTab = sessionStorage.getItem('activeTab') || 'products';
    if (curTab === 'news' && typeof loadNewsList === 'function') loadNewsList('', 1);
    else loadProducts();
  }

  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const u = $('#loginUsername').value.trim();
    const p = $('#loginPassword').value;
    const res = await $api('/api/admin/login', {
      method:  'POST',
      body:    JSON.stringify({ username: u, password: p })
    });
    if (res.success) {
      STATE.token    = res.data && res.data.token ? res.data.token : res.token;
      STATE.username = res.data && res.data.username ? res.data.username : u;
      localStorage.setItem('token', STATE.token);
      localStorage.setItem('username', STATE.username);
      showMain();
    } else {
      $('#loginError').textContent = res.message || '登录失败';
    }
  });

  $('#logoutBtn').addEventListener('click', () => {
    STATE.token   = '';
    STATE.username = '';
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    showLogin();
  });

  // ─── Tab 导航 ───────────────────────────────────────
  $$('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      $$('.nav-item').forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      sessionStorage.setItem('activeTab', item.dataset.tab);
      const tab = item.dataset.tab;
      $('#productsPanel').style.display = tab === 'products' ? 'block' : 'none';
      $('#configPanel').style.display   = tab === 'config'   ? 'block' : 'none';
      if ($('#newsPanel')) $('#newsPanel').style.display = tab === 'news' ? 'block' : 'none';
      if (tab === 'news' && typeof loadNewsList === 'function') loadNewsList('', 1);
    });
  });

  // ─── 产品列表渲染 ────────────────────────────────────
  function renderProducts() {
    const list = $('#productList');
    if (!STATE.products.length) {
      list.innerHTML = `
        <div class="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 12h6M12 9v6"/></svg>
          <p>暂无产品，点击右上角「新增产品」添加</p>
        </div>`;
      return;
    }
    list.innerHTML = STATE.products.map(p => `
      <div class="product-card" data-id="${p.id}" draggable="true">
        ${p.image_path
          ? `<img class="product-card-image" src="${p.image_path}" alt="${escape(p.title)}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
             <div class="product-card-image-placeholder" style="display:none">
               <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
             </div>`
          : `<div class="product-card-image-placeholder">
               <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
             </div>`
        }
        <div class="product-card-body">
          <span class="product-card-category">${escape(p.category)}</span>
          <h3 class="product-card-title">${escape(p.title)}</h3>
          <p class="product-card-desc">${escape(p.description || '暂无描述')}</p>
        </div>
        <div class="product-card-footer">
          <div>
            <span class="sort-badge">排序: ${p.sort_order}</span>
            <span class="status-badge ${p.is_active ? 'active' : 'inactive'}" style="margin-left:8px">
              ${p.is_active ? '启用' : '禁用'}
            </span>
          </div>
          <div class="card-actions">
            <button class="card-action-btn edit-btn" title="编辑" data-id="${p.id}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="card-action-btn delete delete-btn" title="删除" data-id="${p.id}" data-title="${escape(p.title)}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
            </button>
          </div>
        </div>
      </div>`).join('');

    // 绑定编辑/删除事件
    $$('.edit-btn').forEach(btn => btn.addEventListener('click', () => openEditModal(parseInt(btn.dataset.id))));
    $$('.delete-btn').forEach(btn => btn.addEventListener('click', () => openDeleteModal(parseInt(btn.dataset.id), btn.dataset.title)));

    // 拖拽排序
    initDragSort();
  }

  // ─── 分页渲染 ──────────────────────────────────────
  function renderPagination() {
    const totalPages = Math.max(1, Math.ceil(STATE.total / STATE.limit));
    const pag = $('#pagination');
    if (totalPages <= 1) { pag.innerHTML = ''; return; }
    let html = '';
    html += `<button class="page-btn" ${STATE.page <= 1 ? 'disabled' : ''} id="prevPage">‹</button>`;
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= STATE.page - 1 && i <= STATE.page + 1)) {
        html += `<button class="page-btn ${i === STATE.page ? 'current' : ''}" data-page="${i}">${i}</button>`;
      } else if (i === STATE.page - 2 || i === STATE.page + 2) {
        html += `<span style="color:#9CA3AF;padding:0 4px">…</span>`;
      }
    }
    html += `<button class="page-btn" ${STATE.page >= totalPages ? 'disabled' : ''} id="nextPage">›</button>`;
    pag.innerHTML = html;
    $$('.page-btn[data-page]').forEach(btn => btn.addEventListener('click', () => { STATE.page = parseInt(btn.dataset.page); loadProducts(); }));
    $('#prevPage')?.addEventListener('click', () => { if (STATE.page > 1) { STATE.page--; loadProducts(); }});
    $('#nextPage')?.addEventListener('click', () => { if (STATE.page < totalPages) { STATE.page++; loadProducts(); }});
  }

  // ─── 数据加载 ──────────────────────────────────────
  async function loadProducts() {
    const params = new URLSearchParams({ page: STATE.page, limit: STATE.limit });
    if (STATE.keyword)  params.set('keyword',  STATE.keyword);
    if (STATE.category) params.set('category', STATE.category);
    const res = await $api(`/api/admin/products?${params}`);
    if (res.success) {
      STATE.products = res.items;
      STATE.total    = res.total;
      renderProducts();
      renderPagination();
    }
  }

  async function loadCategories() {
    const res = await $api('/api/admin/categories');
    if (res.success) {
      STATE.categories = res.categories;
      const sel = $('#categoryFilter');
      sel.innerHTML = '<option value="">全部分类</option>' +
        res.categories.map(c => `<option value="${escape(c)}">${escape(c)}</option>`).join('');
      sel.value = STATE.category;
    }
  }

  async function loadConfig() {
    const res = await $api('/api/admin/config');
    if (res.success && res.config) {
      $('#siteName').value    = res.config.site_name    || '';
      $('#siteTagline').value = res.config.site_tagline || '';
    }
  }

  // ─── 搜索 & 筛选 ───────────────────────────────────
  let searchTimer;
  $('#searchInput').addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      STATE.keyword = $('#searchInput').value.trim();
      STATE.page     = 1;
      loadProducts();
    }, 400);
  });

  $('#categoryFilter').addEventListener('change', () => {
    STATE.category = $('#categoryFilter').value;
    STATE.page     = 1;
    loadProducts();
  });

  // ─── 弹窗：新增 / 编辑 ─────────────────────────────
  function openAddModal() {
    STATE.editingId     = null;
    STATE.uploadedImage = '';
    $('#modalTitle').textContent    = '新增产品';
    $('#productForm').reset();
    $('#productId').value            = '';
    $('#descCharCount').textContent  = '0';
    $('#imagePreview').style.display = 'none';
    $('#uploadPlaceholder').style.display = 'flex';
    $('#productImage').value         = '';
    $('#productModal').style.display = 'flex';
  }

  async function openEditModal(id) {
    const res = await $api(`/api/admin/products/${id}`);
    if (!res.success) { toast('获取产品信息失败', 'error'); return; }
    const p = res.item;
    STATE.editingId     = id;
    STATE.uploadedImage = p.image_path || '';
    $('#modalTitle').textContent = '编辑产品';
    $('#productId').value         = id;
    $('#productTitle').value     = p.title;
    $('#productCategory').value  = p.category;
    $('#productDescription').value = p.description || '';
    $('#productSortOrder').value  = p.sort_order;
    $('#productIsActive').value   = String(p.is_active ?? 1);
    $('#descCharCount').textContent = (p.description || '').length;

    if (p.image_path) {
      $('#previewImg').src = p.image_path;
      $('#imagePreview').style.display = 'block';
      $('#uploadPlaceholder').style.display = 'none';
      $('#productImage').value = p.image_path;
    } else {
      $('#imagePreview').style.display = 'none';
      $('#uploadPlaceholder').style.display = 'flex';
      $('#productImage').value = '';
    }
    $('#productModal').style.display = 'flex';
  }

  function closeModal() {
    $('#productModal').style.display = 'none';
    STATE.editingId = null;
  }

  $('#addProductBtn').addEventListener('click', openAddModal);
  $('#modalCloseBtn').addEventListener('click', closeModal);
  $('#cancelBtn').addEventListener('click', closeModal);
  $('.modal-overlay').addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) closeModal();
  });

  // 字数统计
  $('#productDescription').addEventListener('input', () => {
    $('#descCharCount').textContent = $('#productDescription').value.length;
  });

  // 保存
  $('#saveBtn').addEventListener('click', async () => {
    const title = $('#productTitle').value.trim();
    if (!title) { toast('请填写产品标题', 'error'); return; }
    const payload = {
      title:       title,
      category:    $('#productCategory').value,
      description: $('#productDescription').value.trim(),
      image_path:  STATE.uploadedImage,
      sort_order:  parseInt($('#productSortOrder').value) || 0,
      is_active:   parseInt($('#productIsActive').value)
    };
    let res;
    if (STATE.editingId) {
      res = await $api(`/api/admin/products/${STATE.editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      res = await $api('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
    }
    if (res.success) {
      toast(STATE.editingId ? '产品已更新' : '产品已创建');
      closeModal();
      loadProducts();
      loadCategories();
    } else {
      toast(res.message || '保存失败', 'error');
    }
  });

  // ─── 弹窗：删除确认 ─────────────────────────────────
  function openDeleteModal(id, title) {
    STATE.deleteId = id;
    $('#deleteProductName').textContent = title;
    $('#deleteModal').style.display = 'flex';
  }

  $('#deleteCancelBtn').addEventListener('click', () => {
    $('#deleteModal').style.display = 'none';
    STATE.deleteId = null;
  });

  $('#confirmDeleteBtn').addEventListener('click', async () => {
    const res = await $api(`/api/admin/products/${STATE.deleteId}`, { method: 'DELETE' });
    if (res.success) {
      toast('产品已删除');
      $('#deleteModal').style.display = 'none';
      STATE.deleteId = null;
      loadProducts();
    } else {
      toast(res.message || '删除失败', 'error');
    }
  });

  // ─── 图片上传 ──────────────────────────────────────
  const $imgArea = $('#imageUploadArea');
  const $imgInput = $('#imageInput');
  const $imgPreview = $('#imagePreview');
  const $imgPlaceholder = $('#uploadPlaceholder');

  $imgArea.addEventListener('click', () => $imgInput.click());
  $imgArea.addEventListener('dragover', (e) => { e.preventDefault(); $imgArea.style.borderColor = 'var(--primary)'; $imgArea.style.background = 'var(--primary-light)'; });
  $imgArea.addEventListener('dragleave', () => { $imgArea.style.borderColor = ''; $imgArea.style.background = ''; });
  $imgArea.addEventListener('drop', (e) => {
    e.preventDefault();
    $imgArea.style.borderColor = '';
    $imgArea.style.background = '';
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) { $imgInput.files = e.dataTransfer.files; handleImageSelect(); }
  });

  $imgInput.addEventListener('change', handleImageSelect);

  async function handleImageSelect() {
    const file = $imgInput.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('image', file);
    $imgPlaceholder.innerHTML = '<p style="color:var(--primary);font-size:13px">上传中...</p>';
    try {
      const res = await fetch(API + '/api/admin/upload', {
        method: 'POST',
        headers: { 'x-token': STATE.token },
        body: formData
      }).then(r => r.json());
      if (res.success) {
        STATE.uploadedImage = res.url;
        $('#productImage').value = res.url;
        $('#previewImg').src = res.url;
        $imgPreview.style.display = 'block';
        $imgPlaceholder.style.display = 'none';
        toast('图片上传成功');
      } else {
        toast(res.message || '上传失败', 'error');
        $imgPlaceholder.innerHTML = '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" stroke-width="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg><p>点击上传图片 或 拖拽图片到这里</p><span>支持 JPG/PNG，建议尺寸 1920×1080</span>';
      }
    } catch {
      toast('上传失败，请检查服务', 'error');
      $imgPlaceholder.innerHTML = '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" stroke-width="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg><p>点击上传图片 或 拖拽图片到这里</p><span>支持 JPG/PNG，建议尺寸 1920×1080</span>';
    }
  }

  $('#removeImageBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    STATE.uploadedImage = '';
    $('#productImage').value = '';
    $imgPreview.style.display = 'none';
    $imgPlaceholder.style.display = 'flex';
    $imgInput.value = '';
  });

  // ─── 拖拽排序 ──────────────────────────────────────
  function initDragSort() {
    const list = $('#productList');
    const cards = $$('.product-card');

    cards.forEach(card => {
      card.addEventListener('dragstart', (e) => {
        STATE.dragging = card;
        card.classList.add('sortable-ghost');
        e.dataTransfer.effectAllowed = 'move';
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('sortable-ghost');
        STATE.dragging = null;
      });
      card.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (card === STATE.dragging) return;
        const rect = card.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        const insertingBefore = e.clientY < midY;
        list.querySelectorAll('.product-card').forEach(c => c.style.borderTop = '');
        if (insertingBefore) {
          card.style.borderTop = '2px solid var(--primary)';
        } else {
          card.style.borderBottom = '2px solid var(--primary)';
        }
      });
      card.addEventListener('dragleave', () => {
        card.style.borderTop = '';
        card.style.borderBottom = '';
      });
      card.addEventListener('drop', async (e) => {
        e.preventDefault();
        card.style.borderTop = '';
        card.style.borderBottom = '';
        if (card === STATE.dragging) return;
        const draggingId   = parseInt(STATE.dragging.dataset.id);
        const targetId     = parseInt(card.dataset.id);
        const rect        = card.getBoundingClientRect();
        const insertBefore = e.clientY < rect.top + rect.height / 2;

        // 重新排序
        const items = [...STATE.products];
        const dragIdx = items.findIndex(i => i.id === draggingId);
        const [dragged] = items.splice(dragIdx, 1);
        const tgtIdx  = items.findIndex(i => i.id === targetId);
        insertBefore ? items.splice(tgtIdx, 0, dragged) : items.splice(tgtIdx + 1, 0, dragged);

        // 更新排序值
        const orders = items.map((p, idx) => ({ id: p.id, sort_order: idx + 1 }));
        const res = await $api('/api/admin/products/sort/batch', {
          method:  'PUT',
          body:    JSON.stringify({ orders })
        });
        if (res.success) {
          toast('排序已保存');
          loadProducts();
        } else {
          toast('排序保存失败', 'error');
        }
      });
    });
  }

  // ─── 配置保存 ──────────────────────────────────────
  $('#saveConfigBtn').addEventListener('click', async () => {
    const name    = $('#siteName').value.trim();
    const tagline = $('#siteTagline').value.trim();
    await $api('/api/admin/config', { method: 'PUT', body: JSON.stringify({ key: 'site_name', value: name }) });
    await $api('/api/admin/config', { method: 'PUT', body: JSON.stringify({ key: 'site_tagline', value: tagline }) });
    toast('配置已保存');
  });

  // ─── 初始化 ─────────────────────────────────────────
  if (STATE.token) {
    showMain();
  } else {
    showLogin();
  }

})();
