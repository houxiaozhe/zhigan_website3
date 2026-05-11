var express = require('express');
var path = require('path');
var fs = require('fs');
var crypto = require('crypto');
var multer = require('multer');

var app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

var BASE_DIR = path.resolve(__dirname);
var ADMIN_DB = path.join(BASE_DIR, '..', '..', 'database', 'admin.db');
var UPLOAD_DIR = path.join(BASE_DIR, '..', '..', 'database', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// ── SQL.js synchronous init ──
var initSqlJs = require('sql.js');
var dbFileBuffer = fs.existsSync(ADMIN_DB) ? fs.readFileSync(ADMIN_DB) : null;
var db = new initSqlJs.Database(dbFileBuffer);
db.run("CREATE TABLE IF NOT EXISTS admin_users (id INTEGER PRIMARY KEY, username TEXT UNIQUE, password_hash TEXT, role TEXT DEFAULT 'admin')");
db.run("CREATE TABLE IF NOT EXISTS news (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, category TEXT NOT NULL, cover_image TEXT, summary TEXT, content TEXT, published_at TEXT, view_count INTEGER DEFAULT 0, sort_order INTEGER DEFAULT 0, enabled INTEGER DEFAULT 1, created_at TEXT, updated_at TEXT)");

function saveDb() {
  var data = db.export();
  fs.writeFileSync(ADMIN_DB, Buffer.from(data));
}

function getOne(sql, params) {
  try {
    var stmt = db.prepare(sql);
    if (params && params.length) stmt.bind(params);
    if (stmt.step()) {
      var row = stmt.getAsObject();
      stmt.free();
      return row;
    }
    stmt.free();
    return null;
  } catch(e) { return null; }
}

function getAll(sql, params) {
  try {
    var stmt = db.prepare(sql);
    if (params && params.length) stmt.bind(params);
    var results = [];
    while (stmt.step()) {
      results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
  } catch(e) { return []; }
}

var adminExists = db.exec("SELECT * FROM admin_users WHERE username='admin'");
if (!adminExists.length || !adminExists[0].values.length) {
  var hash = crypto.createHash('md5').update('123456').digest('hex');
  db.run("INSERT INTO admin_users (username, password_hash, role) VALUES ('admin',?,?)", [hash, 'admin']);
  saveDb();
}

var upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});
var uploadVideo = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: function(req, file, cb) {
    if (file.mimetype.startsWith('video/')) cb(null, true);
    else cb(new Error('只支持视频文件'), false);
  }
});

function jsonOk(res, data) { res.json(Object.assign({ success: true }, data ? { data } : {})); }
function jsonErr(res, code, msg) { res.status(code || 500).json({ success: false, message: msg }); }
function verifyToken(req, res, next) {
  var token = (req.headers['x-token'] || '').trim();
  if (!token) return jsonErr(res, 401, '未授权');
  var user = getOne("SELECT * FROM admin_users WHERE password_hash=?", [token]);
  if (!user) return jsonErr(res, 401, '未授权');
  next();
}

// ── Auth ──
app.post('/api/admin/login', function(req, res) {
  var username = (req.body || {}).username;
  var password = (req.body || {}).password;
  if (!username || !password) return jsonErr(res, 400, '参数不全');
  var user = getOne("SELECT * FROM admin_users WHERE username=?", [username]);
  if (!user) return jsonErr(res, 401, '用户不存在');
  var hash = crypto.createHash('md5').update(password).digest('hex');
  if (hash !== user.password_hash) return jsonErr(res, 401, '密码错误');
  res.json({ success: true, data: { token: user.password_hash, username: user.username } });
});

// ── Upload (use single field "image") ──
app.post('/api/admin/upload', verifyToken, upload.single('image'), async function(req, res) {
  var file = req.file;
  if (!file) return jsonErr(res, 400, '请选择图片文件');
  var filename = Date.now() + '-' + Math.random().toString(36).substr(2, 8) + '.jpg';
  var outPath = path.join(UPLOAD_DIR, filename);
  try {
    fs.writeFileSync(outPath, file.buffer);
    res.json({ success: true, data: { url: '/uploads/' + filename } });
  } catch(e) {
    console.error('save error:', e);
    res.json({ success: false, message: '保存失败' });
  }
});

// ── Video Upload ──
app.post('/api/admin/upload_video', verifyToken, uploadVideo.single('video'), async function(req, res) {
  var file = req.file;
  if (!file) return jsonErr(res, 400, '请选择视频文件');
  var ext = file.originalname.split('.').pop() || 'mp4';
  var filename = Date.now() + '-' + Math.random().toString(36).substr(2, 8) + '.' + ext;
  var outPath = path.join(UPLOAD_DIR, filename);
  try {
    fs.writeFileSync(outPath, file.buffer);
    res.json({ success: true, data: { url: '/uploads/' + filename } });
  } catch(e) {
    console.error('save error:', e);
    res.json({ success: false, message: '保存失败' });
  }
});

// ── Admin: Products ──
app.get('/api/admin/products', verifyToken, function(req, res) {
  var page = parseInt(req.query.page) || 1;
  var limit = parseInt(req.query.limit) || 50;
  var db = new SQL.Database(fs.readFileSync(ADMIN_DB));
  var offset = (page - 1) * limit;
  var total = db.exec('SELECT COUNT(*) as c FROM products')[0].values[0][0];
  var rows = db.exec('SELECT * FROM products ORDER BY id DESC LIMIT ' + limit + ' OFFSET ' + offset);
  db.close();
  var items = rows.length ? rows[0].values.map(function(r) {
    var o = {};
    rows[0].columns.forEach(function(c, i) { o[c] = r[i]; });
    return o;
  }) : [];
  jsonOk(res, { items: items, total: total, page: page, limit: limit });
});
app.post('/api/admin/products', verifyToken, function(req, res) {
  var body = req.body;
  var db = new SQL.Database(fs.readFileSync(ADMIN_DB));
  var now = new Date().toISOString();
  db.run('INSERT INTO products(name,category,description,image_url,created_at) VALUES(?,?,?,?,?)',
    [body.name||'', body.category||'', body.description||'', body.image_url||'', now]);
  var id = db.exec('SELECT last_insert_rowid()')[0].values[0][0];
  fs.writeFileSync(ADMIN_DB, db.export());
  db.close();
  jsonOk(res, { item: { id: id } });
});
app.put('/api/admin/products/:id', verifyToken, function(req, res) {
  var body = req.body;
  var db = new SQL.Database(fs.readFileSync(ADMIN_DB));
  db.run('UPDATE products SET name=?,category=?,description=?,image_url=? WHERE id=?',
    [body.name||'', body.category||'', body.description||'', body.image_url||'', req.params.id]);
  fs.writeFileSync(ADMIN_DB, db.export());
  db.close();
  jsonOk(res, { message: '更新成功' });
});
app.delete('/api/admin/products/:id', verifyToken, function(req, res) {
  var db = new SQL.Database(fs.readFileSync(ADMIN_DB));
  db.run('DELETE FROM products WHERE id=?', [req.params.id]);
  fs.writeFileSync(ADMIN_DB, db.export());
  db.close();
  jsonOk(res, { message: '删除成功' });
});

// ── Admin: Config ──
app.get('/api/admin/config', verifyToken, function(req, res) {
  var db = new SQL.Database(fs.readFileSync(ADMIN_DB));
  var rows = db.exec('SELECT key, value FROM config');
  db.close();
  var cfg = {};
  if (rows.length) rows[0].values.forEach(function(r) { cfg[r[0]] = r[1]; });
  jsonOk(res, cfg);
});

// ── Admin: Categories ──
app.get('/api/admin/categories', verifyToken, function(req, res) {
  jsonOk(res, { items: ['公司动态', '行业资讯', '技术前沿', '媒体报道'] });
});

// ── News Admin ──
app.get('/api/admin/news', verifyToken, function(req, res) {
  var cat = (req.query || {}).category || '';
  var keyword = ((req.query || {}).keyword || '').trim();
  var enabled = req.query.enabled !== undefined ? parseInt(req.query.enabled) : -1;
  var page = parseInt((req.query || {}).page) || 1;
  var limit = parseInt((req.query || {}).limit) || 20;
  var offset = (page - 1) * limit;

  var conditions = ['1=1'];
  var params = [];
  if (cat) { conditions.push('category=?'); params.push(cat); }
  if (keyword) { conditions.push('title LIKE ?'); params.push('%' + keyword + '%'); }
  if (enabled !== -1) { conditions.push('enabled=?'); params.push(enabled); }
  var whereSQL = conditions.join(' AND ');

  var total = (getOne('SELECT COUNT(*) as c FROM news WHERE ' + whereSQL, params) || { c: 0 }).c || 0;
  var items = getAll('SELECT * FROM news WHERE ' + whereSQL + ' ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?', params.concat([limit, offset]));
  jsonOk(res, { items: items, total: total, page: page, limit: limit });
});

app.get('/api/admin/news/:id', verifyToken, function(req, res) {
  var item = getOne('SELECT * FROM news WHERE id=?', [parseInt(req.params.id)]);
  if (!item) return jsonErr(res, 404, '资讯不存在');
  jsonOk(res, { item: item });
});

app.post('/api/admin/news', verifyToken, function(req, res) {
  var b = req.body || {};
  if (!b.title) return jsonErr(res, 400, '标题不能为空');
  if (!b.category) return jsonErr(res, 400, '分类不能为空');
  var now = new Date().toISOString();
  db.run('INSERT INTO news (title,category,cover_image,summary,content,published_at,sort_order,enabled,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)', [
    b.title, b.category, b.cover_image || '', b.summary || '', b.content || '', b.published_at || now.substring(0, 19), parseInt(b.sort_order) || 0, b.enabled !== undefined ? parseInt(b.enabled) : 1, now, now
  ]);
  saveDb();
  // Use MAX(id) because last_insert_rowid() can return 0 in sql.js v0.5.0
  var maxResult = db.exec('SELECT MAX(id) as id FROM news');
  var newId = maxResult.length && maxResult[0].values.length ? maxResult[0].values[0][0] : 0;
  var item = getOne('SELECT * FROM news WHERE id=?', [newId]);
  jsonOk(res, { item: item });
});

app.put('/api/admin/news/:id', verifyToken, function(req, res) {
  var id = parseInt(req.params.id);
  var ex = getOne('SELECT * FROM news WHERE id=?', [id]);
  if (!ex) return jsonErr(res, 404, '资讯不存在');
  var b = req.body || {};
  var now = new Date().toISOString();
  db.run('UPDATE news SET title=?,category=?,cover_image=?,summary=?,content=?,published_at=?,sort_order=?,enabled=?,updated_at=? WHERE id=?', [
    b.title ?? ex.title, b.category ?? ex.category, b.cover_image ?? ex.cover_image,
    b.summary ?? ex.summary, b.content ?? ex.content, b.published_at ?? ex.published_at,
    b.sort_order !== undefined ? parseInt(b.sort_order) : ex.sort_order,
    b.enabled !== undefined ? parseInt(b.enabled) : ex.enabled, now, id
  ]);
  saveDb();
  jsonOk(res, { item: getOne('SELECT * FROM news WHERE id=?', [id]) });
});

app.delete('/api/admin/news/:id', verifyToken, function(req, res) {
  var id = parseInt(req.params.id);
  var ex = getOne('SELECT * FROM news WHERE id=?', [id]);
  if (!ex) return jsonErr(res, 404, '资讯不存在');
  db.run('DELETE FROM news WHERE id=?', [id]);
  saveDb();
  jsonOk(res, { message: '删除成功' });
});

// ── Public News ──
app.get('/api/news', function(req, res) {
  var cat = (req.query || {}).category || '';
  var page = parseInt((req.query || {}).page) || 1;
  var limit = parseInt((req.query || {}).limit) || 8;
  var offset = (page - 1) * limit;
  var total = (getOne('SELECT COUNT(*) as c FROM news WHERE enabled=1' + (cat ? ' AND category=?' : ''), cat ? [cat] : []) || { c: 0 }).c || 0;
  var items = getAll('SELECT id,title,category,cover_image as image_url,summary,content,view_count,sort_order,published_at as date FROM news WHERE enabled=1' + (cat ? ' AND category=?' : '') + ' ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?', cat ? [cat, limit, offset] : [limit, offset]);
  jsonOk(res, { items: items, total: total, page: page, limit: limit });
});

app.get('/api/news/:id', function(req, res) {
  var id = parseInt(req.params.id);
  var item = getOne('SELECT id,title,category,cover_image as image_url,summary,content,view_count,sort_order,published_at FROM news WHERE id=? AND enabled=1', [id]);
  if (!item) return jsonErr(res, 404, '资讯不存在或已下架');
  db.run('UPDATE news SET view_count=view_count+1 WHERE id=?', [id]);
  saveDb();
  jsonOk(res, item);
});

// 上一篇：当前文章的前一篇（按发布时间倒序、id倒序的上一条）
app.get('/api/news/:id/prev', function(req, res) {
  var id = parseInt(req.params.id);
  var cur = getOne('SELECT published_at FROM news WHERE id=? AND enabled=1', [id]);
  if (!cur) return jsonErr(res, 404, '资讯不存在');
  var prev = getOne(
    'SELECT id,title FROM news WHERE enabled=1 AND id<>? AND (published_at > ? OR (published_at = ? AND id > ?)) ORDER BY published_at ASC, id ASC LIMIT 1',
    [id, cur.published_at, cur.published_at, id]
  );
  if (!prev) return jsonErr(res, 404, '已经是第一篇了');
  jsonOk(res, prev);
});

app.get('/api/news/:id/next', function(req, res) {
  var id = parseInt(req.params.id);
  var cur = getOne('SELECT published_at FROM news WHERE id=? AND enabled=1', [id]);
  if (!cur) return jsonErr(res, 404, '资讯不存在');
  var next = getOne(
    'SELECT id,title FROM news WHERE enabled=1 AND id<>? AND (published_at < ? OR (published_at = ? AND id < ?)) ORDER BY published_at DESC, id DESC LIMIT 1',
    [id, cur.published_at, cur.published_at, id]
  );
  if (!next) return jsonErr(res, 404, '已经是最后一篇了');
  jsonOk(res, next);
});

var FRONTEND_DIR = path.join(BASE_DIR, '..', '..', 'frontend');

// ── Static files ──
app.use(express.static(FRONTEND_DIR));
app.use('/admin', express.static(path.join(FRONTEND_DIR, 'admin')));
app.use('/uploads', express.static(UPLOAD_DIR));
app.use('/website', express.static(FRONTEND_DIR));
app.get('/', function(req, res) { res.sendFile(path.join(FRONTEND_DIR, 'index.html')); });
app.get('/admin', function(req, res) { res.sendFile(path.join(FRONTEND_DIR, 'admin', 'index.html')); });
app.get('/news.html', function(req, res) { res.sendFile(path.join(FRONTEND_DIR, 'news.html')); });
app.get('/news-detail.html', function(req, res) { res.sendFile(path.join(FRONTEND_DIR, 'news-detail.html')); });

var PORT = process.env.PORT || 3002;
module.exports = app;
if (require.main === module) {
  app.listen(PORT, function() { console.log('Server running on port ' + PORT); });
}
