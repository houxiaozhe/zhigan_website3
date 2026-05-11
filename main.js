/**
 * 杭州智感科技官网 - 主脚本
 * 功能：导航栏、产品Tab切换、滚动动画、移动端菜单
 */

(function() {
    'use strict';

    // ========================================
    // DOM 元素引用
    // ========================================
    const navbar = document.getElementById('navbar');
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');
    const tabBtns = document.querySelectorAll('.tab-btn');
    const productPanels = document.querySelectorAll('.product-panel');
    const fadeElements = document.querySelectorAll('.fade-up, .fade-left, .fade-right');

    // ========================================
    // 导航栏滚动效果
    // ========================================
    function handleNavbarScroll() {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    }

    // 监听滚动事件
    window.addEventListener('scroll', handleNavbarScroll, { passive: true });

    // 初始化导航栏状态
    handleNavbarScroll();

    // ========================================
    // 移动端菜单切换
    // ========================================
    function toggleMobileMenu() {
        navToggle.classList.toggle('active');
        navMenu.classList.toggle('active');
        
        // 防止滚动穿透
        if (navMenu.classList.contains('active')) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
    }

    navToggle.addEventListener('click', toggleMobileMenu);

    // 移动端点击展开/收起二级菜单
    function isMobileMenu() {
        return window.innerWidth <= 768;
    }
    function toggleSubmenu(dropdown) {
        dropdown.classList.toggle('mobile-open');
    }
    navMenu.querySelectorAll('.nav-dropdown').forEach(function(dropdown) {
        var trigger = dropdown.querySelector('.nav-link');
        if (!trigger) return;
        trigger.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            if (isMobileMenu()) {
                toggleSubmenu(dropdown);
            }
        });
    });

    // 点击菜单链接后关闭移动端菜单（但-dropdown内部链接由下一段单独处理）
    navMenu.querySelectorAll('.nav-link').forEach(function(link) {
        link.addEventListener('click', function(e) {
            if (link.closest('.nav-dropdown')) return;
            if (navMenu.classList.contains('active')) {
                toggleMobileMenu();
            }
        });
    });

    // 点击页面其他区域关闭菜单
    document.addEventListener('click', (e) => {
        if (navMenu.classList.contains('active') && 
            !navMenu.contains(e.target) && 
            !navToggle.contains(e.target)) {
            toggleMobileMenu();
        }
    });

    // ========================================
    // 产品中心 Tab 切换
    // ========================================
    function switchTab(tabId) {
        // 更新按钮状态
        tabBtns.forEach(btn => {
            if (btn.dataset.tab === tabId) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // 更新面板显示
        productPanels.forEach(panel => {
            if (panel.id === `panel-${tabId}`) {
                panel.classList.add('active');
            } else {
                panel.classList.remove('active');
            }
        });
    }

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.dataset.tab;
            switchTab(tabId);
        });
    });

    // ========================================
    // 滚动淡入动画 (Intersection Observer)
    // ========================================
    const observerOptions = {
        root: null,
        rootMargin: '0px 0px -50px 0px',
        threshold: 0.1
    };

    const fadeObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                // 添加延迟以实现交错效果
                const delay = entry.target.dataset.delay || 0;
                setTimeout(() => {
                    entry.target.classList.add('visible');
                }, delay);
                // 动画只执行一次
                fadeObserver.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // 为带有淡入类的元素添加观察
    fadeElements.forEach((el, index) => {
        // 添加交错延迟
        el.dataset.delay = (index % 4) * 100;
        fadeObserver.observe(el);
    });

    // ========================================
    // 平滑滚动到锚点
    // ========================================
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                e.preventDefault();
                const navbarHeight = navbar.offsetHeight;
                const targetPosition = targetElement.offsetTop - navbarHeight;
                
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });

    // ========================================
    // 导航高亮（基于滚动位置）
    // ========================================
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');

    function highlightNav() {
        const scrollPos = window.scrollY + navbar.offsetHeight + 100;

        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.offsetHeight;
            const sectionId = section.getAttribute('id');

            if (scrollPos >= sectionTop && scrollPos < sectionTop + sectionHeight) {
                navLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${sectionId}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }

    window.addEventListener('scroll', highlightNav, { passive: true });

    // ========================================
    // 页面加载完成
    // ========================================
    window.addEventListener('DOMContentLoaded', () => {
        // 触发首屏元素动画
        const heroElements = document.querySelectorAll('.hero .fade-up');
        heroElements.forEach((el, index) => {
            setTimeout(() => {
                el.classList.add('visible');
            }, 300 + index * 200);
        });
    });

})();

// ========================================
// 产品中心大图轮播
// ========================================
(function() {
    const carousel = document.getElementById('productCarousel');
    const track = document.getElementById('carouselTrack');
    const prevBtn = document.getElementById('carouselPrev');
    const nextBtn = document.getElementById('carouselNext');
    const dotsContainer = document.getElementById('carouselDots');

    if (!carousel || !track) return;

    const items = track.querySelectorAll('.carousel-item');
    let currentIndex = 0;
    let touchStartX = 0;
    let touchEndX = 0;

    // 生成dots
    items.forEach((_, i) => {
        const dot = document.createElement('div');
        dot.className = 'dot' + (i === 0 ? ' active' : '');
        dot.addEventListener('click', () => goTo(i));
        dotsContainer.appendChild(dot);
    });

    function goTo(index) {
        currentIndex = index;
        track.style.transform = `translateX(-${currentIndex * 100}%)`;
        dotsContainer.querySelectorAll('.dot').forEach((d, i) => {
            d.classList.toggle('active', i === currentIndex);
        });
        items.forEach((item, i) => {
            item.classList.toggle('active', i === currentIndex);
        });
    }

    function next() {
        goTo((currentIndex + 1) % items.length);
    }

    function prev() {
        goTo((currentIndex - 1 + items.length) % items.length);
    }

    nextBtn.addEventListener('click', next);
    prevBtn.addEventListener('click', prev);

    // 触摸滑动支持
    carousel.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].clientX;
    }, { passive: true });

    carousel.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].clientX;
        const diff = touchStartX - touchEndX;
        if (Math.abs(diff) > 50) {
            if (diff > 0) next();
            else prev();
        }
    }, { passive: true });

    // 键盘支持
    document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') prev();
        if (e.key === 'ArrowRight') next();
    });

    // 自动播放（5秒间隔）
    let autoTimer = setInterval(next, 5000);
    function resetAutoTimer() {
        clearInterval(autoTimer);
        autoTimer = setInterval(next, 5000);
    }
    carousel.addEventListener('touchstart', resetAutoTimer, { once: true });
    carousel.addEventListener('mouseenter', resetAutoTimer, { once: true });
    nextBtn.addEventListener('click', resetAutoTimer);
    prevBtn.addEventListener('click', resetAutoTimer);

    // 初始化第一项
    goTo(0);
})();

// ─── 关于我们页英雄区滚动模糊效果（双向锁定 + 插值）───
(function() {
    const hero = document.getElementById('aboutHero');
    if (!hero) return;

    const heroBg = hero.querySelector('.about-hero-bg');
    const heroText = hero.querySelector('.about-hero-text');
    const heroHeight = hero.offsetHeight;

    // phase: 0=初始清晰, 1=完全模糊
    let phase = 0;
    let isAnimating = false;  // 动画进行中（未完成）
    let isDone = false;       // 动画已完成并释放

    function applyPhase(p) {
        phase = Math.max(0, Math.min(p, 1));
        heroBg.style.filter = `blur(${phase * 30}px)`;
        // 文字随滚动从不可见渐变到完全清晰
        heroText.style.opacity = phase;
    }

    function onScroll() {
        const scrollY = window.scrollY;

        if (isDone) {
            // ── 动画已完成状态 ──
            // 只有当用户向上滚回到英雄区起点时才重新触发反向动画
            if (scrollY < heroHeight) {
                isDone = false;
                isAnimating = true;
                hero.classList.add('pinned');
                hero.classList.remove('unpinned');
                applyPhase(scrollY / heroHeight);
                window.scrollTo({ top: scrollY, behavior: 'instant' });
            }
            return;
        }

        if (isAnimating) {
            // ── 动画进行中 ──
            if (!hero.classList.contains('pinned')) {
                hero.classList.add('pinned');
                hero.classList.remove('unpinned');
            }

            applyPhase(scrollY / heroHeight);

            if (phase >= 1) {
                // 动画完成：释放英雄区，页面可正常滚动
                isAnimating = false;
                isDone = true;
                hero.classList.remove('pinned');
                hero.classList.add('unpinned');
                heroText.style.opacity = 1; // 文字完全清晰
                window.scrollTo({ top: heroHeight, behavior: 'instant' });
            } else {
                // 动画未完成：锁定滚动位置
                if (scrollY !== 0) {
                    window.scrollTo({ top: scrollY, behavior: 'instant' });
                }
            }
        } else {
            // ── 初始状态：用户首次向下滚动 ──
            if (scrollY > 0) {
                isAnimating = true;
                hero.classList.add('pinned');
                hero.classList.remove('unpinned');
                applyPhase(scrollY / heroHeight);
                window.scrollTo({ top: scrollY, behavior: 'instant' });
            }
        }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    applyPhase(0);
})();

// ─── 发展历程时间轴滚动高亮 + 点击定位 ───
(function() {
    const rail = document.getElementById('timelineRail');
    if (!rail) return;

    const items = document.querySelectorAll('.timeline-item');
    const railItems = rail.querySelectorAll('.timeline-rail-item');

    // 点击时间轴年份快速定位
    const pairs = rail.querySelectorAll('.timeline-rail-pair');
    pairs.forEach(pair => {
        pair.addEventListener('click', () => {
            const year = pair.dataset.year;
            const target = document.querySelector(`.timeline-item[data-year="${year}"]`);
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        });
    });

    // 滚动高亮
    function highlightCurrent() {
        const vh = window.innerHeight;
        const midY = vh / 2;
        let activeIndex = 0;

        items.forEach((item, i) => {
            const rect = item.getBoundingClientRect();
            if (rect.top <= midY) {
                activeIndex = i;
            }
        });

        pairs.forEach((pair, i) => {
            pair.classList.toggle('active', i === activeIndex);
        });
    }

    function showRail() {
        const timelineSection = document.getElementById('timeline');
        if (!timelineSection) return;
        const rect = timelineSection.getBoundingClientRect();
        const vh = window.innerHeight;
        // 当 timeline 上边缘已进入视口，且下边缘未完全露出视口时显示
        // 即：section 顶部在视口内，且至少有 30% 高度在视口内时
        if (rect.top < vh && rect.bottom > vh * 0.7) {
            rail.style.opacity = '1';
            rail.style.pointerEvents = 'all';
        } else {
            rail.style.opacity = '0';
            rail.style.pointerEvents = 'none';
        }
    }

    window.addEventListener('scroll', showRail, { passive: true });
    window.addEventListener('scroll', highlightCurrent, { passive: true });
    showRail();
    highlightCurrent();
})();

// 核心团队滚动交互
(function() {
    const items = document.querySelectorAll('.team-scroll-item');
    const visuals = document.querySelectorAll('.team-visual-item');
    const barFill = document.querySelector('.scroll-bar-fill');
    const textPanel = document.querySelector('.team-text-panel');
    const visualPanel = document.querySelector('.team-visual-panel');

    if (!items.length) return;

    function setActive(index) {
        items.forEach((item, i) => item.classList.toggle('active', i === index));
        visuals.forEach((v, i) => v.classList.toggle('active', i === index));
        if (barFill) barFill.style.width = ((index + 1) / items.length * 100) + '%';
    }

    // 点击文字切换
    items.forEach((item, i) => {
        item.addEventListener('click', () => setActive(i));
    });

    // 滚动驱动：左右面板同步滚动时切换
    let currentIndex = 1; // 默认第二个（软件研发团队）
    setActive(currentIndex);

    // 监听文字面板滚动，驱动切换
    if (textPanel) {
        let scrollTimer;
        textPanel.addEventListener('wheel', (e) => {
            e.preventDefault();
            if (e.deltaY > 0) {
                currentIndex = Math.min(currentIndex + 1, items.length - 1);
            } else {
                currentIndex = Math.max(currentIndex - 1, 0);
            }
            setActive(currentIndex);
        }, { passive: false });
    }

    // 视口内IntersectionObserver自动触发
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const index = parseInt(entry.target.dataset.index);
                currentIndex = index;
                setActive(index);
            }
        });
    }, { threshold: 0.5 });

    items.forEach(item => observer.observe(item));
})();

// 核心客户 - 全球地图国家标注
(function() {
    const countries = [
        // [left%, top%, label, type]  type: rd=研发中心, sales=销售
        // 左上：欧洲
        { left: 14, top: 26, label: '波兰', type: 'sales' },
        { left: 16, top: 28, label: '匈牙利', type: 'sales' },
        { left: 28, top: 22, label: '俄罗斯', type: 'sales' },
        // 中东
        { left: 38, top: 40, label: '迪拜', type: 'sales' },
        // 南美
        { left: 26, top: 62, label: '秘鲁', type: 'sales' },
        // 亚洲（研发）
        { left: 52, top: 36, label: '中国', type: 'rd' },
        { left: 50, top: 42, label: '台湾', type: 'sales' },
        { left: 56, top: 35, label: '韩国', type: 'sales' },
        { left: 59, top: 33, label: '日本', type: 'sales' },
        { left: 54, top: 46, label: '越南', type: 'sales' },
        { left: 53, top: 50, label: '马来西亚', type: 'sales' },
        { left: 56, top: 50, label: '新加坡', type: 'sales' },
        { left: 56, top: 56, label: '印尼', type: 'sales' },
    ];

    const container = document.getElementById('mapDots');
    if (!container) return;

    countries.forEach(function(c) {
        const dot = document.createElement('div');
        dot.className = 'country-dot' + (c.type === 'sales' ? ' sales' : '');
        dot.style.left = c.left + '%';
        dot.style.top = c.top + '%';
        dot.innerHTML = 
            '<div class="country-dot__marker"></div>' +
            '<div class="country-dot__line"></div>' +
            '<div class="country-dot__label">' + c.label + '</div>';
        container.appendChild(dot);
    });
})();
