# 杭州智感科技官网

> 杭州智感科技有限公司企业官网 - 工业视觉检测设备制造商

## 项目概述

- **公司名称**：杭州智感科技有限公司
- **成立时间**：2012年
- **核心业务**：工业视觉检测设备研发、生产、销售与服务
- **服务行业**：包装行业、磁性材料行业、电子行业、军工行业

## 技术栈

- 纯 HTML5 + CSS3 + JavaScript（无框架依赖）
- CSS 变量管理主题色
- Intersection Observer 实现滚动动画
- 响应式设计（桌面优先，适配平板/手机）

## 本地运行方式

### 方式一：直接打开（推荐用于预览）

直接用浏览器打开 `index.html` 文件即可预览。

```bash
# macOS
open index.html

# Windows
start index.html

# Linux
xdg-open index.html
```

### 方式二：使用 Python 简易服务器

```bash
# Python 3
python -m http.server 8000

# Python 2
python -m SimpleHTTPServer 8000
```

然后访问 http://localhost:8000

### 方式三：使用 Node.js serve

```bash
npx serve .
```

### 方式四：使用 VS Code Live Server 插件

在 VS Code 中安装 Live Server 插件，右键 `index.html` → "Open with Live Server"

## 部署方式

### Vercel

```bash
# 1. 安装 Vercel CLI
npm i -g vercel

# 2. 进入 website 目录
cd website

# 3. 部署
vercel
```

### Netlify

将 `website` 目录拖拽到 [Netlify Drop](https://app.netlify.com/drop) 即可。

### GitHub Pages

1. 将代码推送到 GitHub 仓库
2. 进入 Settings → Pages
3. 选择 branch 和目录
4. 访问 `https://username.github.io/repo-name`

## 项目结构

```
website/
├── index.html    # 主页面（包含所有内容）
├── styles.css    # 样式文件
├── main.js       # JavaScript 逻辑
└── README.md     # 项目说明文档
```

## 页面模块

1. **顶部导航栏** - 固定定位，Logo + 菜单 + 咨询按钮
2. **首屏 Banner** - 全屏渐变背景，主副标题，双按钮
3. **公司简介** - 左右非对称布局，图片 + 文案 + 数据
4. **四大行业方案** - 2x2 网格卡片布局
5. **产品中心** - Tab 切换展示不同行业产品
6. **核心优势** - 5 个图标横排展示
7. **底部** - 联系方式、快速导航、版权信息

## 设计规范

| 项目 | 规范 |
|------|------|
| 主色 | #0071E3 |
| 背景色 | #FFFFFF / #F5F7FA |
| 文字色 | #1A1A1A / #666666 |
| 字体 | 思源黑体 / 苹方 / system-ui |
| 行距 | 1.5~1.6 倍 |
| 布局 | 全屏宽、响应式、非对称排版 |
| 动效 | 平滑滚动、hover微动效、淡入淡出 |

## 浏览器兼容性

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## 后续维护

- 修改文案内容：直接在 `index.html` 中编辑
- 修改样式：在 `styles.css` 中修改 CSS 变量
- 修改交互逻辑：在 `main.js` 中修改 JavaScript

## 联系方式

如有问题，请联系开发团队。
