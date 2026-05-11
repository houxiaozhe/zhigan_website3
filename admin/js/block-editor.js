/**
 * BlockEditor - 美篇风格块级编辑器
 * window.BlockEditor(container, options)  编辑器实例
 * window.BlockEditorRender(blocks, container)  前台渲染
 */
(function() {
  'use strict';

  var uid = 0;
  function genId() { return 'blk_' + (++uid).toString(36) + Date.now().toString(36); }
  var COLOR_PRESETS = ['#1A1A1A','#666666','#FF3B30','#FF9500','#FFCC00','#34C759','#007AFF','#5856D6','#AF52DE','#FF2D55'];

  function injectStyle() {
    if (document.getElementById('be-style')) return;
    var s = document.createElement('style');
    s.id = 'be-style';
    s.textContent = [
      '.be-editor{border:1px solid #E5E7EB;border-radius:12px;overflow:hidden;background:#fff;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}',
      '.be-toolbar{display:flex;align-items:center;flex-wrap:wrap;gap:4px;padding:10px 12px;border-bottom:1px solid #E5E7EB;background:#FAFAFA}',
      '.be-toolbar-btn{width:32px;height:32px;border:1px solid #E5E7EB;border-radius:6px;background:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:14px;transition:all .15s;color:#333;flex-shrink:0}',
      '.be-toolbar-btn:hover{border-color:#0071E3;color:#0071E3;background:#F0F7FF}',
      '.be-toolbar-btn.active{background:#0071E3;color:#fff;border-color:#0071E3}',
      '.be-toolbar-sep{width:1px;height:24px;background:#E5E7EB;margin:0 4px;flex-shrink:0}',
      '.be-canvas{min-height:200px;padding:16px;cursor:text}',
      '.be-block{position:relative;margin-bottom:12px;animation:fadeIn .2s ease}',
      '.be-block:hover .be-block-controls{opacity:1}',
      '.be-block-controls{position:absolute;left:-44px;top:4px;display:flex;flex-direction:column;gap:4px;opacity:0;transition:opacity .15s}',
      '.be-block-ctrl{width:28px;height:28px;border:1px solid #E5E7EB;border-radius:6px;background:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:13px;color:#999;transition:all .15s}',
      '.be-block-ctrl:hover{border-color:#0071E3;color:#0071E3}',
      '.be-block-ctrl.drag{color:#999;cursor:grab}',
      '.be-block-ctrl.drag:active{cursor:grabbing}',
      '.be-text-block{min-height:48px;padding:10px 14px;border:1px solid transparent;border-radius:8px;outline:none;line-height:1.7;font-size:15px;transition:border-color .15s;cursor:text}',
      '.be-text-block:empty::before{content:attr(data-ph);color:#C0C4CC;pointer-events:none}',
      '.be-text-block.text-center{text-align:center}.be-text-block.text-right{text-align:right}',
      '.be-text-block:focus{border-color:#0071E3;background:#fff}',
      '.be-img-block{position:relative;border-radius:8px;overflow:hidden;border:1px solid #E5E7EB;background:#F5F7FA}',
      '.be-img-block img{width:100%;display:block;max-height:480px;object-fit:cover}',
      '.be-img-upload{aspect-ratio:16/9;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;color:#999;font-size:13px;gap:8px;min-height:120px;border:2px dashed #E5E7EB;border-radius:8px;transition:all .15s}',
      '.be-img-upload:hover{border-color:#0071E3;color:#0071E3}',
      '.be-img-upload input{display:none}',
      '.be-img-upload svg{width:32px;height:32px;opacity:.5}',
      '.be-img-cap{text-align:center;font-size:12px;color:#999;padding:6px 12px;background:#FAFAFA;border-top:1px solid #E5E7EB}',
      '.be-img-cap input{width:100%;border:none;background:transparent;text-align:center;font-size:12px;outline:none;color:#666}',
      '.be-vid-block{position:relative;border-radius:8px;overflow:hidden;border:1px solid #E5E7EB;background:#000}',
      '.be-vid-block video{width:100%;max-height:400px;display:block}',
      '.be-vid-block iframe{width:100%;aspect-ratio:16/9;display:block;border:none}',
      '.be-vid-upload{aspect-ratio:16/9;max-height:360px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;color:#666;font-size:13px;gap:8px;border:2px dashed #444;background:#111;border-radius:8px;transition:all .15s}',
      '.be-vid-upload:hover{border-color:#0071E3;color:#0071E3}',
      '.be-vid-upload input{display:none}',
      '.be-vid-url{border-radius:8px;overflow:hidden;border:1px solid #444;background:#111}',
      '.be-vid-url input{width:100%;padding:10px 14px;border:none;background:transparent;color:#fff;font-size:13px;outline:none}',
      '.be-add-block{display:flex;gap:8px;margin-top:8px}',
      '.be-add-btn{flex:1;padding:8px;border:1px dashed #D0D4DB;border-radius:8px;background:#FAFAFA;color:#999;font-size:13px;cursor:pointer;transition:all .15s;display:flex;align-items:center;justify-content:center;gap:6px}',
      '.be-add-btn:hover{border-color:#0071E3;color:#0071E3;background:#F0F7FF}',
      '.be-color-dd{position:relative}',
      '.be-color-grid{display:none;flex-wrap:wrap;gap:4px;padding:8px;background:#fff;border:1px solid #E5E7EB;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.1);width:140px;position:absolute;top:100%;left:0;z-index:100;margin-top:4px}',
      '.be-color-grid.show{display:flex}',
      '.be-color-sw{width:22px;height:22px;border-radius:50%;cursor:pointer;border:2px solid transparent;transition:transform .1s}',
      '.be-color-sw:hover{transform:scale(1.2);border-color:#333}',
      '.be-drag-over{border-top:2px solid #0071E3!important}',
      '.be-drag-under{border-bottom:2px solid #0071E3!important}',
      '.be-uploading-overlay{position:absolute;inset:0;background:rgba(255,255,255,.85);display:flex;align-items:center;justify-content:center;font-size:13px;color:#666;border-radius:8px}',
      '@keyframes fadeIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}'
    ].join('');
    document.head.appendChild(s);
  }

  window.BlockEditor = BlockEditor;
  window.BlockEditorRender = renderBlocks;

  function BlockEditor(container, options) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    this.options = Object.assign({
      placeholder: '输入内容...',
      uploadUrl: '/api/admin/upload',
      tokenKey: 'token',
      onchange: null
    }, options || {});
    this.blocks = [];
    this.editingText = null;
    this._init();
  }

  BlockEditor.prototype._init = function() {
    injectStyle();
    var self = this;
    this.container.innerHTML = '';
    var editor = document.createElement('div');
    editor.className = 'be-editor';
    this.container.appendChild(editor);

    // Toolbar
    var tb = document.createElement('div');
    tb.className = 'be-toolbar';
    this._makeBtn(tb, '<b>B</b>', '加粗', function() { self._exec('bold'); });
    this._makeBtn(tb, '<i>I</i>', '斜体', function() { self._exec('italic'); });
    this._makeBtn(tb, '<u>U</u>', '下划线', function() { self._exec('underline'); });
    this._sep(tb);
    this._colorBtn(tb);

    this._makeBtn(tb, '≡', '左对齐', function() { self._exec('justifyLeft'); });
    this._makeBtn(tb, '⊡', '居中', function() { self._exec('justifyCenter'); });
    this._makeBtn(tb, '≡', '右对齐', function() { self._exec('justifyRight'); });
    this._sep(tb);
    this._makeBtn(tb, '🖼', '添加图片', function() { self.addBlock('image'); });
    this._makeBtn(tb, '▶', '添加视频', function() { self.addBlock('video'); });
    editor.appendChild(tb);

    // Canvas
    var canvas = document.createElement('div');
    canvas.className = 'be-canvas';
    canvas.addEventListener('click', function(e) {
      if (e.target === canvas) self.addBlock('text');
    });
    editor.appendChild(canvas);
    this.canvas = canvas;

    // Add block buttons
    var addBar = document.createElement('div');
    addBar.className = 'be-add-block';
    addBar.innerHTML = '<button class="be-add-btn" onclick="window._beInstance&&window._beInstance.addBlock(\'text\')">+ 文字块</button>' +
      '<button class="be-add-btn" onclick="window._beInstance&&window._beInstance.addBlock(\'image\')">+ 图片块</button>' +
      '<button class="be-add-btn" onclick="window._beInstance&&window._beInstance.addBlock(\'video\')">+ 视频块</button>';
    editor.appendChild(addBar);

    if (this.options.initialData) {
      try {
        this.blocks = typeof this.options.initialData === 'string' ? JSON.parse(this.options.initialData) : this.options.initialData;
      } catch(e) { this.blocks = []; }
    }
    if (!this.blocks.length) this.blocks.push({ id: genId(), type: 'text', content: '' });
    this._instance = this;
    window._beInstance = this;
    this._render();
  };

  BlockEditor.prototype._makeBtn = function(tb, html, title, fn) {
    var btn = document.createElement('button');
    btn.className = 'be-toolbar-btn';
    btn.title = title;
    btn.innerHTML = html;
    btn.type = 'button'; // prevent form submit if in a form
    // Use mousedown + preventDefault to avoid stealing focus from contenteditable
    btn.addEventListener('mousedown', function(e) { e.preventDefault(); });
    btn.addEventListener('click', fn);
    tb.appendChild(btn);
  };

  BlockEditor.prototype._sep = function(tb) {
    var s = document.createElement('div');
    s.className = 'be-toolbar-sep';
    tb.appendChild(s);
  };

  BlockEditor.prototype._colorBtn = function(tb) {
    var self = this;
    var wrap = document.createElement('div');
    wrap.className = 'be-color-dd';
    var btn = document.createElement('button');
    btn.className = 'be-toolbar-btn';
    btn.title = '文字颜色';
    btn.innerHTML = '<span style="border-bottom:2px solid #333;font-size:11px;font-weight:700">A</span>';
    btn.addEventListener('mousedown', function(e) { e.preventDefault(); e.stopPropagation(); });
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      wrap.querySelector('.be-color-grid').classList.toggle('show');
    });
    var grid = document.createElement('div');
    grid.className = 'be-color-grid';
    COLOR_PRESETS.forEach(function(c) {
      var sw = document.createElement('div');
      sw.className = 'be-color-sw';
      sw.style.background = c;
      sw.addEventListener('mousedown', function(e) { e.preventDefault(); });
      sw.addEventListener('click', function() {
        if (self.editingText) {
          self._exec('forecolor', c);
        }
        grid.classList.remove('show');
      });
      grid.appendChild(sw);
    });
    var reset = document.createElement('div');
    reset.style.cssText = 'width:100%;padding:4px 0;font-size:11px;color:#999;cursor:pointer;text-align:center';
    reset.textContent = '重置颜色';
    reset.addEventListener('mousedown', function(e) { e.preventDefault(); });
    reset.addEventListener('click', function() {
      if (self.editingText) self._exec('forecolor', '');
      grid.classList.remove('show');
    });
    grid.appendChild(reset);
    wrap.appendChild(btn);
    wrap.appendChild(grid);
    tb.appendChild(wrap);
    document.addEventListener('click', function(e) {
      if (!wrap.contains(e.target)) grid.classList.remove('show');
    });
  };

  BlockEditor.prototype._exec = function(cmd, value) {
    var target = this.editingText;
    if (!target) return;
    var sel = window.getSelection();
    if (!sel.rangeCount) return;
    var range = sel.getRangeAt(0);
    if (!target.contains(range.commonAncestorContainer)) return;
    // For foreColor, wrap selected text in a span with inline style
    if (cmd === 'forecolor') {
      try {
        var span = document.createElement('span');
        span.style.color = value;
        range.surroundContents(span);
      } catch(e) {
        // fallback to execCommand
        try { document.execCommand('forecolor', false, value); } catch(e2) {}
      }
    } else {
      try { document.execCommand(cmd, false, value || null); } catch(e) {}
    }
    this._emit();
  };

  BlockEditor.prototype.addBlock = function(type, afterId) {
    var block = { id: genId(), type: type };
    if (type === 'image') { block.content = ''; block.caption = ''; }
    else if (type === 'video') { block.content = ''; }
    else { block.content = ''; }
    if (afterId) {
      var idx = this.blocks.findIndex(function(b) { return b.id === afterId; });
      this.blocks.splice(idx + 1, 0, block);
    } else {
      this.blocks.push(block);
    }
    this._render();
    if (type === 'text') {
      var self = this;
      setTimeout(function() {
        var el = self.canvas.querySelector('[data-id="' + block.id + '"]');
        if (el) el.focus();
      }, 30);
    }
    return block;
  };

  BlockEditor.prototype.removeBlock = function(id) {
    this.blocks = this.blocks.filter(function(b) { return b.id !== id; });
    if (!this.blocks.length) this.blocks.push({ id: genId(), type: 'text', content: '' });
    this._render();
    this._emit();
  };

  BlockEditor.prototype.moveBlock = function(id, direction) {
    var idx = this.blocks.findIndex(function(b) { return b.id === id; });
    if (idx === -1) return;
    var newIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (newIdx < 0 || newIdx >= this.blocks.length) return;
    var tmp = this.blocks[idx];
    this.blocks[idx] = this.blocks[newIdx];
    this.blocks[newIdx] = tmp;
    this._render();
    this._emit();
  };

  BlockEditor.prototype._render = function() {
    var self = this;
    this.canvas.innerHTML = '';
    this.blocks.forEach(function(block) {
      self.canvas.appendChild(self._makeBlockEl(block));
    });
  };

  BlockEditor.prototype._makeBlockEl = function(block) {
    var self = this;
    var el = document.createElement('div');
    el.className = 'be-block';
    el.dataset.id = block.id;

    var controls = document.createElement('div');
    controls.className = 'be-block-controls';
    var upBtn = document.createElement('button');
    upBtn.className = 'be-block-ctrl';
    upBtn.title = '上移';
    upBtn.innerHTML = '↑';
    upBtn.addEventListener('click', function(e) { e.stopPropagation(); self.moveBlock(block.id, 'up'); });
    var dnBtn = document.createElement('button');
    dnBtn.className = 'be-block-ctrl';
    dnBtn.title = '下移';
    dnBtn.innerHTML = '↓';
    dnBtn.addEventListener('click', function(e) { e.stopPropagation(); self.moveBlock(block.id, 'down'); });
    var delBtn = document.createElement('button');
    delBtn.className = 'be-block-ctrl';
    delBtn.title = '删除';
    delBtn.innerHTML = '×';
    delBtn.addEventListener('click', function(e) { e.stopPropagation(); self.removeBlock(block.id); });
    controls.appendChild(upBtn);
    controls.appendChild(dnBtn);
    controls.appendChild(delBtn);
    el.appendChild(controls);

    if (block.type === 'text') {
      var txt = document.createElement('div');
      txt.className = 'be-text-block';
      txt.contentEditable = true;
      txt.dataset['id'] = block.id;
      txt.dataset['ph'] = this.options.placeholder;
      txt.innerHTML = block.content || '';
      txt.addEventListener('focus', function() { self.editingText = txt; });
      txt.addEventListener('blur', function() {
        block.content = txt.innerHTML;
        self.editingText = null;
        self._emit();
      });
      txt.addEventListener('input', function() {
        block.content = txt.innerHTML;
        self._emit();
      });
      var txtDel = document.createElement('button');
      txtDel.className = 'be-text-del';
      txtDel.title = '删除此段落';
      txtDel.innerHTML = '×';
      txtDel.style.cssText = 'position:absolute;top:4px;right:4px;width:24px;height:24px;border-radius:50%;background:rgba(0,0,0,0.3);color:#fff;border:none;cursor:pointer;font-size:14px;line-height:1;opacity:0;transition:opacity .15s;z-index:5;';
      txtDel.addEventListener('click', function(e) { e.stopPropagation(); self.removeBlock(block.id); });
      el.addEventListener('mouseenter', function() { txtDel.style.opacity = '1'; });
      el.addEventListener('mouseleave', function() { txtDel.style.opacity = '0'; });
      el.appendChild(txt);
      el.appendChild(txtDel);
    } else if (block.type === 'image') {
      var imgWrap = document.createElement('div');
      imgWrap.className = 'be-img-block';
      if (block.content) {
        imgWrap.innerHTML = '<img src="' + block.content + '" alt="">';
        var capDiv = document.createElement('div');
        capDiv.className = 'be-img-cap';
        var capInp = document.createElement('input');
        capInp.placeholder = '图片说明（可选）';
        capInp.value = block.caption || '';
        capInp.addEventListener('change', function() { block.caption = capInp.value; self._emit(); });
        capDiv.appendChild(capInp);
        imgWrap.appendChild(capDiv);
      } else {
        var up = document.createElement('div');
        up.className = 'be-img-upload';
        up.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg><p>点击上传图片</p>';
        var fi = document.createElement('input');
        fi.type = 'file';
        fi.accept = 'image/jpeg,image/png,image/webp';
        up.appendChild(fi);
        up.addEventListener('click', function() { fi.click(); });
        fi.addEventListener('change', function() { self._uploadImg(fi.files[0], block.id); });
        imgWrap.appendChild(up);
      }
      var imgDel = document.createElement('button');
      imgDel.className = 'be-img-del';
      imgDel.title = '删除此图片';
      imgDel.innerHTML = '×';
      imgDel.style.cssText = 'position:absolute;top:8px;right:8px;width:28px;height:28px;border-radius:50%;background:rgba(0,0,0,0.5);color:#fff;border:none;cursor:pointer;font-size:16px;line-height:1;opacity:0;transition:opacity .15s;z-index:5;';
      imgDel.addEventListener('click', function(e) { e.stopPropagation(); self.removeBlock(block.id); });
      imgWrap.addEventListener('mouseenter', function() { imgDel.style.opacity = '1'; });
      imgWrap.addEventListener('mouseleave', function() { imgDel.style.opacity = '0'; });
      imgWrap.appendChild(imgDel);
      el.appendChild(imgWrap);
    } else if (block.type === 'video') {
      var vidWrap = document.createElement('div');
      vidWrap.className = 'be-vid-block';
      if (block.content) {
        if (block.content.match(/\.(mp4|webm|ogg)$/i)) {
          vidWrap.innerHTML = '<video src="' + block.content + '" controls></video>';
        } else {
          vidWrap.innerHTML = '<iframe src="' + _embedUrl(block.content) + '" allowfullscreen></iframe>';
        }
        var vidCap = document.createElement('div');
        vidCap.className = 'be-img-cap';
        vidCap.style.cssText = 'background:#111;border-top:1px solid #333';
        var vidCapInp = document.createElement('input');
        vidCapInp.placeholder = '视频说明（可选）';
        vidCapInp.value = block.caption || '';
        vidCapInp.style.color = '#999';
        vidCapInp.addEventListener('change', function() { block.caption = vidCapInp.value; self._emit(); });
        vidCap.appendChild(vidCapInp);
        vidWrap.appendChild(vidCap);
      } else {
        var vu = document.createElement('div');
        vu.className = 'be-vid-upload';
        vu.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="5 3 19 12 5 21 5 3"/></svg><p>点击上传视频</p><span>支持 MP4/WebM/OGG</span>';
        var vi = document.createElement('input');
        vi.type = 'file';
        vi.accept = 'video/mp4,video/webm,video/ogg';
        vu.appendChild(vi);
        vu.addEventListener('click', function() { vi.click(); });
        vi.addEventListener('change', function() { self._uploadVideo(vi.files[0], block.id); });
        vidWrap.appendChild(vu);
      }
      var vidDel = document.createElement('button');
      vidDel.className = 'be-img-del';
      vidDel.title = '删除此视频';
      vidDel.innerHTML = '×';
      vidDel.style.cssText = 'position:absolute;top:8px;right:8px;width:28px;height:28px;border-radius:50%;background:rgba(0,0,0,0.5);color:#fff;border:none;cursor:pointer;font-size:16px;line-height:1;opacity:0;transition:opacity .15s;z-index:5;';
      vidDel.addEventListener('click', function(e) { e.stopPropagation(); self.removeBlock(block.id); });
      vidWrap.addEventListener('mouseenter', function() { vidDel.style.opacity = '1'; });
      vidWrap.addEventListener('mouseleave', function() { vidDel.style.opacity = '0'; });
      vidWrap.appendChild(vidDel);
      el.appendChild(vidWrap);
    }

    // Drag reorder
    el.setAttribute('draggable', 'true');
    el.addEventListener('dragstart', function(e) {
      el.classList.add('dragging');
      e.dataTransfer.setData('text/plain', block.id);
      e.dataTransfer.effectAllowed = 'move';
    });
    el.addEventListener('dragend', function() {
      el.classList.remove('dragging');
      [].slice.call(self.canvas.querySelectorAll('.be-block')).forEach(function(b) {
        b.classList.remove('be-drag-over', 'be-drag-under');
      });
    });
    el.addEventListener('dragover', function(e) {
      e.preventDefault();
      if (el.classList.contains('dragging')) return;
      var rect = el.getBoundingClientRect();
      var mid = rect.top + rect.height / 2;
      el.classList.remove('be-drag-over', 'be-drag-under');
      el.classList.add(e.clientY < mid ? 'be-drag-over' : 'be-drag-under');
    });
    el.addEventListener('dragleave', function() {
      el.classList.remove('be-drag-over', 'be-drag-under');
    });
    el.addEventListener('drop', function(e) {
      e.preventDefault();
      el.classList.remove('be-drag-over', 'be-drag-under');
      var draggedId = e.dataTransfer.getData('text/plain');
      if (draggedId === block.id) return;
      var draggedIdx = self.blocks.findIndex(function(b) { return b.id === draggedId; });
      var targetIdx = self.blocks.findIndex(function(b) { return b.id === block.id; });
      if (draggedIdx === -1 || targetIdx === -1) return;
      var draggedBlock = self.blocks.splice(draggedIdx, 1)[0];
      var newTargetIdx = self.blocks.findIndex(function(b) { return b.id === block.id; });
      self.blocks.splice(newTargetIdx, 0, draggedBlock);
      self._render();
      self._emit();
    });

    return el;
  };

  function _embedUrl(url) {
    var m = url.match(/youtube\.com\/watch\?v=([^&]+)/);
    if (m) return 'https://www.youtube.com/embed/' + m[1];
    m = url.match(/youtu\.be\/([^?]+)/);
    if (m) return 'https://www.youtube.com/embed/' + m[1];
    m = url.match(/bilibili\.com\/video\/(BV\w+)/);
    if (m) return 'https://player.bilibili.com/player.html?bvid=' + m[1] + '&autoplay=0';
    return url;
  }

  BlockEditor.prototype._uploadImg = function(file, blockId) {
    if (!file) return;
    var self = this;
    var fd = new FormData();
    fd.append('image', file);
    var block = this.blocks.find(function(b) { return b.id === blockId; });
    if (!block) return;

    // Show uploading state
    var el = this.canvas.querySelector('[data-id="' + blockId + '"]');
    if (!el) return;
    var overlay = document.createElement('div');
    overlay.className = 'be-uploading-overlay';
    overlay.textContent = '上传中...';
    el.querySelector('.be-img-block').style.position = 'relative';
    el.querySelector('.be-img-block').appendChild(overlay);

    var token = localStorage.getItem(this.options.tokenKey) || '';
    fetch(this.options.uploadUrl, {
      method: 'POST',
      headers: { 'X-Token': token },
      body: fd
    }).then(function(r) { return r.json(); })
      .then(function(res) {
        if (res.success && res.data && res.data.url) {
          block.content = res.data.url;
          self._render();
          self._emit();
        } else {
          alert('上传失败: ' + (res.message || '未知错误'));
          overlay.remove();
        }
      }).catch(function() {
        alert('上传失败，请重试');
        overlay.remove();
      });
  };

  BlockEditor.prototype._uploadVideo = function(file, blockId) {
    if (!file) return;
    var self = this;
    var fd = new FormData();
    fd.append('video', file);
    var block = this.blocks.find(function(b) { return b.id === blockId; });
    if (!block) return;

    var el = this.canvas.querySelector('[data-id="' + blockId + '"]');
    if (!el) return;
    var overlay = document.createElement('div');
    overlay.className = 'be-uploading-overlay';
    overlay.textContent = '上传中...';
    var vidBlock = el.querySelector('.be-vid-block');
    if (!vidBlock) return;
    vidBlock.style.position = 'relative';
    vidBlock.appendChild(overlay);

    var token = localStorage.getItem(this.options.tokenKey) || '';
    fetch('/api/admin/upload_video', {
      method: 'POST',
      headers: { 'X-Token': token },
      body: fd
    }).then(function(r) { return r.json(); })
      .then(function(res) {
        if (res.success && res.data && res.data.url) {
          block.content = res.data.url;
          self._render();
          self._emit();
        } else {
          alert('上传失败: ' + (res.message || '未知错误'));
          overlay.remove();
        }
      }).catch(function() {
        alert('上传失败，请重试');
        overlay.remove();
      });
  };

  BlockEditor.prototype.getData = function() {
    var self = this;
    this.canvas.querySelectorAll('.be-text-block').forEach(function(el) {
      var block = self.blocks.find(function(b) { return b.id === el.dataset['id']; });
      if (block) block.content = el.innerHTML;
    });
    return JSON.stringify(this.blocks);
  };

  BlockEditor.prototype.getBlocks = function() {
    var self = this;
    this.canvas.querySelectorAll('.be-text-block').forEach(function(el) {
      var block = self.blocks.find(function(b) { return b.id === el.dataset['id']; });
      if (block) block.content = el.innerHTML;
    });
    return this.blocks;
  };

  BlockEditor.prototype.loadData = function(data) {
    try {
      this.blocks = typeof data === 'string' ? JSON.parse(data) : data;
      if (!Array.isArray(this.blocks)) this.blocks = [];
    } catch(e) { this.blocks = []; }
    if (!this.blocks.length) this.blocks.push({ id: genId(), type: 'text', content: '' });
    this._render();
  };

  BlockEditor.prototype._emitChange = function() { if (this.options.onchange) this.options.onchange(this.getData()); };
  BlockEditor.prototype._emit = function() { this._emitChange(); };

  // ─── 前台渲染器 ───
  function renderBlocks(blocks, container) {
    if (typeof blocks === 'string') {
      try { blocks = JSON.parse(blocks); } catch(e) { blocks = []; }
    }
    if (!Array.isArray(blocks)) blocks = [];
    if (typeof container === 'string') container = document.querySelector(container);

    var html = '';
    blocks.forEach(function(block) {
      if (block.type === 'text') {
        var cls = 'be-text-block';
        if (block.align) cls += ' ' + ('text-' + block.align);
        html += '<div class="' + cls + '">' + (block.content || '') + '</div>';
      } else if (block.type === 'image') {
        if (!block.content) return;
        html += '<div class="be-img-block' + '"><img src="' + block.content + '" alt="">';
        if (block.caption) html += '<div class="be-img-cap">' + block.caption + '</div>';
        html += '</div>';
      } else if (block.type === 'video') {
        if (!block.content) return;
        html += '<div class="be-img-block" style="background:#000">';
        if (block.content.match(/\.(mp4|webm|ogg)$/i)) {
          html += '<video src="' + block.content + '" controls></video>';
        } else {
          html += '<iframe src="' + _embedUrl(block.content) + '" allowfullscreen></iframe>';
        }
        if (block.caption) html += '<div class="be-img-cap" style="background:#111;border-top:1px solid #333;color:#999">' + block.caption + '</div>';
        html += '</div>';
      }
    });

    if (container) container.innerHTML = html;
    return html;
  }

})();
