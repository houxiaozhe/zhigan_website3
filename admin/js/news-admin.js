/**
 * News Admin Module
 * Manages news CRUD: list, create, edit, delete, toggle enabled
 */
(function() {
  'use strict';

  var API = '/api/admin/news';
  var CATEGORIES = ['公司动态', '行业资讯', '技术前沿', '媒体报道'];
  var currentTab = '';
  var currentKeyword = '';
  var currentEnabled = -1; // -1=all, 0=offline, 1=online
  var currentPage = 1;
  var totalPages = 1;
  var editingId = null;
  var editor = null;
  var coverFile = null;
  var coverImageUrl = null;

  function $(id) { return document.getElementById(id); }
  function $sel(s) { return document.querySelector(s); }

  // ── Init ──
  function init() {
    var navBtn = $('navNewsBtn');
    if (navBtn) {
      navBtn.addEventListener('click', function() {
        showNewsContent();
        loadNewsList('', 1);
      });
    }
    // 如果资讯面板已经显示（刷新后恢复Tab），立即加载数据
    var newsPanel = $('newsPanel');
    if (newsPanel && newsPanel.style.display !== 'none') {
      loadNewsList('', 1);
    }
  }

  function showNewsContent() {
    var panels = document.querySelectorAll('.panel');
    panels.forEach(function(p) { p.style.display = 'none'; });
    var newsPanel = $('newsPanel');
    if (newsPanel) newsPanel.style.display = 'block';
    document.querySelectorAll('.nav-item').forEach(function(b) { b.classList.remove('active'); });
    var nb = $('navNewsBtn');
    if (nb) nb.classList.add('active');
  }

  // ── Load news list ──
  function loadNewsList(tab, page) {
    currentTab = tab || '';
    currentPage = page || 1;
    var tbody = $('newsBody');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="6" class="news-loading">加载中...</td></tr>';

    var url = API + '?page=' + currentPage + '&limit=10';
    if (currentTab) url += '&category=' + encodeURIComponent(currentTab);
    if (currentKeyword) url += '&keyword=' + encodeURIComponent(currentKeyword);
    if (currentEnabled !== -1) url += '&enabled=' + currentEnabled;

    fetch(url, { headers: authHeaders() })
      .then(function(r) { return r.json(); })
      .then(function(res) {
        if (!res.success) { tbody.innerHTML = '<tr><td colspan="6" class="news-empty"><p>加载失败</p></td></tr>'; return; }
        renderNewsTable(res.data && res.data.items ? res.data.items : []);
        renderPagination(
          res.data && res.data.total ? res.data.total : 0,
          res.data && res.data.limit ? res.data.limit : 10
        );
      })
      .catch(function() {
        tbody.innerHTML = '<tr><td colspan="6" class="news-empty"><p>网络错误</p></td></tr>';
      });
  }

  // ── Search/filter ──
  function doNewsSearch() {
    var kw = ($('newsKeywordInput') || {}).value || '';
    var en = ($('newsEnabledFilter') || {}).value;
    currentKeyword = kw;
    currentEnabled = en === '' ? -1 : parseInt(en);
    currentPage = 1;
    loadNewsList(currentTab, 1);
  }

  function renderNewsTable(items) {
    var tbody = $('newsBody');
    if (!tbody) return;
    if (!items.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="news-empty"><p>暂无资讯，点击上方「新增资讯」创建</p></td></tr>';
      return;
    }
    tbody.innerHTML = items.map(function(item) {
      var img = item.cover_image
        ? '<img src="' + item.cover_image + '" alt="">'
        : '<img src="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 80 48\' fill=\'%23E5E7EB\'%3E%3Crect width=\'80\' height=\'48\'/%3E%3Ctext x=\'40\' y=\'28\' text-anchor=\'middle\' font-size=\'12\' fill=\'%239CA3AF\'%3E暂无封面%3C/text%3E%3C/svg%3E" alt="">';
      var badge = item.enabled
        ? '<span class="badge badge-enabled">已上线</span>'
        : '<span class="badge badge-disabled">已下线</span>';
      var date = item.published_at ? item.published_at.substring(0, 10) : '';
      return '<tr>' +
        '<td class="col-cover">' + img + '</td>' +
        '<td class="col-title"><span class="title-text">' + escHtml(item.title) + '</span></td>' +
        '<td class="col-cat"><span class="badge" style="background:#EFF6FF;color:#0071E3;">' + escHtml(item.category) + '</span></td>' +
        '<td class="col-status">' + badge + '</td>' +
        '<td class="col-time">' + date + '</td>' +
        '<td class="col-actions">' +
          '<button class="btn-sm btn-sm-edit" onclick="openNewsModal(' + item.id + ')">编辑</button> ' +
          '<button class="btn-sm btn-sm-del" onclick="deleteNews(' + item.id + ')">删除</button> ' +
          '<button class="btn-sm btn-sm-toggle" onclick="toggleNews(' + item.id + ',' + (item.enabled ? 0 : 1) + ')">' + (item.enabled ? '下线' : '上线') + '</button>' +
        '</td>' +
      '</tr>';
    }).join('');
  }

  function renderPagination(total, limit) {
    totalPages = Math.max(1, Math.ceil(total / limit));
    var pag = $('newsPagination');
    if (!pag) return;
    if (totalPages <= 1) { pag.innerHTML = ''; return; }
    var html = '<button ' + (currentPage <= 1 ? 'disabled' : '') + ' onclick="loadNewsList(\'' + currentTab + '\',' + (currentPage - 1) + ')">&lt;</button>';
    for (var p = 1; p <= totalPages; p++) {
      html += '<button class="' + (p === currentPage ? 'active' : '') + '" onclick="loadNewsList(\'' + currentTab + '\',' + p + ')">' + p + '</button>';
    }
    html += '<button ' + (currentPage >= totalPages ? 'disabled' : '') + ' onclick="loadNewsList(\'' + currentTab + '\',' + (currentPage + 1) + ')">&gt;</button>';
    html += '<span class="page-info">共 ' + total + ' 条</span>';
    pag.innerHTML = html;
  }

  // ── Modal ──
  function openNewsModal(id) {
    editingId = id;
    coverFile = null;
    coverImageUrl = null;

    var modal = $('newsModal');
    var titleEl = $('newsModalTitle');
    if (titleEl) titleEl.textContent = id ? '编辑资讯' : '新增资讯';

    var form = $('newsForm');
    if (form) form.reset();
    // Explicitly clear all fields to ensure clean state for new article
    var t = $('newsTitle'); if (t) t.value = '';
    var c = $('newsCategory'); if (c) c.value = '';
    var s = $('newsSummary'); if (s) s.value = '';
    var so = $('newsSort'); if (so) so.value = '0';
    var en = $('newsEnabled'); if (en) en.value = '1';

    var coverEl = $('newsCoverPreview');
    if (coverEl) {
      coverEl.innerHTML = '<div class="cover-preview-empty" onclick="document.getElementById(&quot;coverInput&quot;).click()">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg><p>点击上传封面图</p></div>';
    }
    var coverInput = $('coverInput');
    if (coverInput) coverInput.value = '';
    var errEl = $('newsFormError');
    if (errEl) errEl.textContent = '';

    if (!id) {
      var now = new Date();
      now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
      var pubEl = $('newsPublishedAt');
      if (pubEl) pubEl.value = now.toISOString().substring(0, 10);
      var enEl = $('newsEnabled');
      if (enEl) enEl.value = '1';
      if (editor) { editor.loadData([]); }
      else { initBlockEditor('[]'); }
    } else {
      fetch(API + '/' + id, { headers: authHeaders() })
        .then(function(r) { return r.json(); })
        .then(function(res) {
          if (!res.success || !res.data || !res.data.item) { alert('加载失败'); closeNewsModal(); return; }
          var item = res.data.item;
          var t = $('newsTitle');
          if (t) t.value = item.title || '';
          var c = $('newsCategory');
          if (c) c.value = item.category || CATEGORIES[0];
          var s = $('newsSummary');
          if (s) s.value = item.summary || '';
          var p = $('newsPublishedAt');
          if (p && item.published_at) p.value = item.published_at.substring(0, 10);
          var so = $('newsSort');
          if (so) so.value = item.sort_order || 0;
          var en = $('newsEnabled');
          if (en) en.value = item.enabled ? '1' : '0';
          if (item.cover_image) {
            var ce = $('newsCoverPreview');
            if (ce) ce.innerHTML = '<img src="' + item.cover_image + '" alt=""><button type="button" class="cover-delete-btn" onclick="event.stopPropagation();deleteCover()">×</button>';
            coverImageUrl = item.cover_image;
          }
          if (editor) { editor.loadData(item.content || '[]'); }
          else { initBlockEditor(item.content || '[]'); }
        });
    }

    if (modal) modal.classList.add('open');
  }

  function closeNewsModal() {
    var modal = $('newsModal');
    if (modal) modal.classList.remove('open');
    editingId = null;
  }

  // ── Block Editor ──
  function initBlockEditor(initialData) {
    var wrap = $('newsEditorWrap');
    if (!wrap) return;
    wrap.innerHTML = '';
    editor = new window.BlockEditor(wrap, {
      placeholder: '输入正文内容，支持文字、图片、视频混排...',
      uploadUrl: '/api/admin/upload',
      tokenKey: 'token'
    });
    if (initialData) {
      try {
        var data = typeof initialData === 'string' ? JSON.parse(initialData) : initialData;
        editor.loadData(data);
      } catch(e) {}
    }
  }

  // ── Cover image upload ──
  function handleCoverInput(input) {
    if (!input.files || !input.files[0]) return;
    var file = input.files[0];
    if (!file.type.startsWith('image/')) return;
    coverFile = file;
    coverImageUrl = null;
    var preview = $('newsCoverPreview');
    if (!preview) return;
    var reader = new FileReader();
    reader.onload = function(e) {
      preview.innerHTML = '<img src="' + e.target.result + '" alt="封面预览"><button type="button" class="cover-delete-btn" onclick="event.stopPropagation();deleteCover()">×</button>';
    };
    reader.readAsDataURL(file);

    // Upload cover image immediately
    var fd = new FormData();
    fd.append('image', file);
    var token = localStorage.getItem('token') || '';
    fetch('/api/admin/upload', {
      method: 'POST',
      headers: { 'X-Token': token },
      body: fd
    }).then(function(r) { return r.json(); })
      .then(function(res) {
        if (res.success && res.data && res.data.url) {
          coverImageUrl = res.data.url;
          var pi = $('newsCoverPreview');
          if (pi) {
            var img = pi.querySelector('img');
            if (img) {
              img.src = res.data.url;
              if (!pi.querySelector('.cover-delete-btn')) {
                pi.innerHTML += '<button type="button" class="cover-delete-btn" onclick="event.stopPropagation();deleteCover()">×</button>';
              }
            }
          }
        }
      }).catch(function() {});
  }

  // ── Delete cover image ──
  function deleteCover() {
    coverFile = null;
    coverImageUrl = null;
    var preview = $('newsCoverPreview');
    if (preview) {
      preview.innerHTML = '<div class="cover-preview-empty" onclick="document.getElementById(&quot;coverInput&quot;).click()">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg><p>点击上传封面图</p></div>';
    }
    var coverInput = $('coverInput');
    if (coverInput) coverInput.value = '';
  }


  // ── Save ──
  function saveNewsJSON() {
    var title = ($('newsTitle') || {}).value || '';
    var category = ($('newsCategory') || {}).value || '';
    var summary = ($('newsSummary') || {}).value || '';
    var published_at = ($('newsPublishedAt') || {}).value || '';
    var sort_order = parseInt(($('newsSort') || {}).value || '0');
    var enabled = parseInt(($('newsEnabled') || {}).value || '1');
    var content = editor ? editor.getData() : '[]';

    var errEl = $('newsFormError');
    if (!title.trim()) { if (errEl) errEl.textContent = '请填写标题'; return; }
    if (!category) { if (errEl) errEl.textContent = '请选择分类'; return; }
    if (errEl) errEl.textContent = '';

    var body = { title, category, summary, content, published_at, sort_order, enabled };
    // coverImageUrl is set by handleCoverInput after successful upload
    // For edited articles, use the existing remote URL from preview
    var coverImg = $('newsCoverPreview');
    if (coverImg) {
      var img = coverImg.querySelector('img');
      if (img && img.src) {
        if (coverImageUrl) {
          body.cover_image = coverImageUrl;
        } else if (!img.src.startsWith('data:')) {
          body.cover_image = img.src;
        }
      }
    }

    var btn = $('newsSaveBtn');
    if (btn) { btn.disabled = true; btn.textContent = '保存中...'; }

    var url = editingId ? API + '/' + editingId : API;
    var method = editingId ? 'PUT' : 'POST';

    fetch(url, {
      method: method,
      headers: Object.assign({}, authHeaders(), { 'Content-Type': 'application/json' }),
      body: JSON.stringify(body)
    }).then(function(r) { return r.json(); })
      .then(function(res) {
        if (btn) { btn.disabled = false; btn.textContent = '保存'; }
        if (res.success) {
          closeNewsModal();
          loadNewsList(currentTab, currentPage);
        } else {
          if (errEl) errEl.textContent = res.message || '保存失败';
        }
      })
      .catch(function() {
        if (btn) { btn.disabled = false; btn.textContent = '保存'; }
        if (errEl) errEl.textContent = '网络错误';
      });
  }

  // ── Delete ──
  function deleteNews(id) {
    if (!confirm('确定要删除这条资讯吗？')) return;
    fetch(API + '/' + id, {
      method: 'DELETE',
      headers: authHeaders()
    }).then(function(r) { return r.json(); })
      .then(function(res) {
        if (res.success) loadNewsList(currentTab, currentPage);
        else alert(res.message || '删除失败');
      })
      .catch(function() { alert('网络错误'); });
  }

  // ── Toggle enabled ──
  function toggleNews(id, enabled) {
    fetch(API + '/' + id, {
      method: 'PUT',
      headers: Object.assign({}, authHeaders(), { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ enabled: enabled })
    }).then(function(r) { return r.json(); })
      .then(function(res) {
        if (res.success) loadNewsList(currentTab, currentPage);
      });
  }

  // ── Auth helpers ──
  function authHeaders() {
    return { 'X-Token': localStorage.getItem('token') || '' };
  }

  function escHtml(s) {
    if (!s) return '';
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  // ── Expose to global ──
  window.loadNewsList = loadNewsList;
  window.openNewsModal = openNewsModal;
  window.closeNewsModal = closeNewsModal;
  window.saveNewsJSON = saveNewsJSON;
  window.deleteNews = deleteNews;
  window.toggleNews = toggleNews;
  window.handleCoverInput = handleCoverInput;
  window.deleteCover = deleteCover;
  window.CATEGORIES = CATEGORIES;
  window.setNewsCat = function(cat) {
    currentTab = cat;
    currentPage = 1;
    // Reset keyword and enabled when switching category
    var kwInput = $('newsKeywordInput');
    if (kwInput) kwInput.value = '';
    var enInput = $('newsEnabledFilter');
    if (enInput) enInput.value = '';
    currentKeyword = '';
    currentEnabled = -1;
    document.querySelectorAll('.news-filter-cat button').forEach(function(b) {
      b.classList.toggle('active', b.textContent === (cat || '全部'));
    });
    loadNewsList(cat, 1);
  };
  window.doNewsSearch = doNewsSearch;

  document.addEventListener('DOMContentLoaded', init);

})();
