/* ===== 共享顶栏（所有独立页面共用） =====
   - 根据自身脚本地址推导站点根目录，根目录页与 soft/ 子目录页都能正确跳转
   - 当前导航项由 <body data-nav="home|library|chat|profile"> 决定 */
(function () {
    var self = document.currentScript;
    var base = self && self.src ? self.src.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : '';
    window.__SITE_ROOT = base;

    var aside = document.querySelector('.sidebar');
    if (!aside) return;

    var active = (document.body && document.body.getAttribute('data-nav')) || '';
    var hasApp = document.body && document.body.hasAttribute('data-has-app');

    // 全站统一用参考站那套顶部栏（logo + 胶囊搜索 + 图标区 + 黄色二级导航）
    function bzIcon(name) {
        var p = {
            search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
            chat: '<path d="M21 12a8 8 0 0 1-8 8H7l-4 3v-6.5A8 8 0 0 1 11 4h2a8 8 0 0 1 8 8z"/>',
            forum: '<path d="M4 6a2.5 2.5 0 0 1 2.5-2.5h7A2.5 2.5 0 0 1 16 6v4a2.5 2.5 0 0 1-2.5 2.5H9.2L6 15.2v-2.8A2.4 2.4 0 0 1 4 10z"/><path d="M7.2 6.8h5.6"/><path d="M7.2 9.4h3.6"/><path d="M16 8.5h1.5A2.5 2.5 0 0 1 20 11v4a2.5 2.5 0 0 1-2.5 2.5h-.4v3l-3.4-3h-2.2"/>',
            star: '<path d="M12 3l2.6 5.6 6.1.8-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.4l6.1-.8z"/>',
            flame: '<path d="M12 3c3.2 3 5 5.4 5 8.4A5 5 0 0 1 7 11.4C7 8.4 8.8 6 12 3z"/><path d="M12 21a3 3 0 0 0 3-3c0-1.6-1.2-2.6-3-4.4-1.8 1.8-3 2.8-3 4.4a3 3 0 0 0 3 3z"/>',
            grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
            user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20a7.4 7.4 0 0 1 14.4 0"/>',
            upload: '<path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
            chevron: '<path d="M6 9l6 6 6-6"/>'
        }[name] || '';
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
    }
    var bzCats = ['全部', '工具', '游戏', 'apk', '文件', '软件'];
    function bzNavLink(page, file, label, icon) {
        return '<a href="' + base + file + '"' + (active === page ? ' class="is-on"' : '') + '>' +
            bzIcon(icon) + label + '</a>';
    }
    var bzHomeHtml =
        '<div class="bz-header">' +
            '<a class="bz-logo" href="' + base + 'index.html" aria-label="BENBAIJIE 首页">' +
                '<img src="' + base + 'logo.webp" alt="BENBAIJIE">' +
                '<span class="bz-logo-text"><b>BENBAIJIE</b><span>资源下载站</span></span>' +
            '</a>' +
            '<form class="bz-search" id="heroSearchForm" role="search" autocomplete="off">' +
                bzIcon('search') +
                '<input type="search" id="heroSearchInput" placeholder="搜索资源：模组加载器、小助手、工具…" aria-label="搜索资源">' +
                '<button type="submit" id="heroSearchBtn">搜索</button>' +
            '</form>' +
            '<div class="bz-head-tools">' +
                '<div class="music-player" id="musicPlayer">' +
                    '<button type="button" class="music-disc" id="musicDisc" aria-label="打开音乐播放器">' +
                        '<span class="music-ring"></span>' +
                        '<img class="music-disc-img" id="musicDiscImg" alt="" style="display:none;">' +
                        '<span class="music-note" id="musicNote">' +
                            '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 3v10.6a3 3 0 1 0 2 2.7V7h4V3h-6z"/></svg>' +
                        '</span>' +
                    '</button>' +
                    '<div class="music-panel" id="musicPanel">' +
                        '<div class="music-now">' +
                            '<div class="music-cover" id="musicCover"></div>' +
                            '<div class="music-now-text">' +
                                '<div class="music-title" id="musicTitle">暂无播放</div>' +
                                '<div class="music-artist" id="musicArtist">—</div>' +
                            '</div>' +
                            '<button type="button" class="music-x" id="musicClose" aria-label="收起播放器">✕</button>' +
                        '</div>' +
                        '<div class="music-ctrl">' +
                            '<button type="button" class="m-btn" id="musicPrev" aria-label="上一首">' +
                                '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M7 6h2v12H7zm3 6 9 6V6z"/></svg>' +
                            '</button>' +
                            '<button type="button" class="m-btn m-play" id="musicPlay" aria-label="播放">' +
                                '<svg class="m-ic-play" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>' +
                                '<svg class="m-ic-pause" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM14 5h4v14h-4z"/></svg>' +
                            '</button>' +
                            '<button type="button" class="m-btn" id="musicNext" aria-label="下一首">' +
                                '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M15 6h2v12h-2zM5 6v12l9-6z"/></svg>' +
                            '</button>' +
                        '</div>' +
                        '<div class="music-list-head">歌单</div>' +
                        '<ul class="music-list" id="musicList"></ul>' +
                    '</div>' +
                '</div>' +
                '<a class="bz-icon-btn" href="' + base + 'chat.html" title="论坛" aria-label="论坛">' + bzIcon('forum') + '</a>' +
                '<button class="bz-icon-btn" id="themeToggle" type="button" aria-label="切换深浅色"></button>' +
                '<button class="bz-icon-btn" id="langBtn" type="button" aria-label="切换语言">EN</button>' +
                '<a class="bz-login" id="topLoginBtn" href="' + base + 'login.html">登录</a>' +
                '<a class="bz-account" id="topAccount" href="' + base + 'profile.html" style="display:none;" aria-label="我的账号"></a>' +
            '</div>' +
        '</div>' +
        '<nav class="bz-navmenu" aria-label="导航">' +
            '<div class="bz-catmenu">' +
                bzNavLink('home', 'index.html', '最新上架', 'star') +
                /* 资源库改成下拉：不再直接跳页面，先让人选是网站资源还是模组 / 玩家分享 */
                '<button type="button" class="bz-navlib-btn' + (active === 'library' ? ' is-on' : '') + '"' +
                    ' id="bzLibBtn" aria-haspopup="true" aria-expanded="false" aria-controls="bzLibMenu">' +
                    bzIcon('grid') + '<span>资源库</span>' +
                    '<svg class="bz-navlib-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor"' +
                        ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                        '<path d="M6 9l6 6 6-6"/></svg>' +
                '</button>' +
                bzNavLink('chat', 'chat.html', '论坛', 'forum') +
                bzNavLink('profile', 'profile.html', '我的', 'user') +
            '</div>' +
            '<div class="bz-libmenu" id="bzLibMenu" role="menu" aria-label="资源库内容">' +
                '<a role="menuitem" href="' + base + 'library.html">' +
                    bzIcon('grid') + '<span>网站资源</span></a>' +
                '<a role="menuitem" href="' + base + 'library.html?tab=mods">' +
                    bzIcon('flame') + '<span>长途旅行模组</span></a>' +
                '<a role="menuitem" href="' + base + 'library.html?tab=share">' +
                    bzIcon('user') + '<span>玩家分享</span></a>' +
            '</div>' +
            '<div class="bz-mega-wrap">' +
                '<button type="button" class="bz-mega-btn" id="bzMegaBtn" aria-expanded="false" aria-controls="bzMega">' +
                    bzIcon('chevron') + '分类浏览' +
                '</button>' +
            '</div>' +
            '<a class="bz-nav-cta" href="' + base + 'library.html#upload">' + bzIcon('upload') + '上传资源</a>' +
        '</nav>' +
        /* 面板放在导航外面：导航在手机上要横向滚动，放里面会被滚动容器裁掉 */
        '<div class="bz-mega" id="bzMega">' +
            '<div class="bz-mega-head"><b>按分类浏览</b><span>工具、软件、游戏与 apk 资源都在这里</span></div>' +
            '<div class="bz-mega-grid">' +
                bzCats.map(function (c) {
                    var href = base + 'library.html' + (c === '全部' ? '' : '?cat=' + encodeURIComponent(c));
                    return '<a href="' + href + '">' + c + '</a>';
                }).join('') +
            '</div>' +
        '</div>';

    aside.innerHTML = bzHomeHtml;

    // 顶栏账号区：未登录显示「登录」；已登录显示头像（有才显示）+ 用户名
    (function bindTopLogin() {
        function escHtml(str) {
            return String(str == null ? '' : str)
                .replace(/&/g, '&amp;').replace(/</g, '&lt;')
                .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        }
        function imgUrl(u) {
            if (!u) return '';
            if (typeof window.__apiUrl === 'function') return window.__apiUrl(u);
            if (u.charAt(0) === '/' && u.charAt(1) !== '/') {
                var h = (location.hostname || '').toLowerCase();
                if (h === 'znine.fun' || h === 'www.znine.fun' || h === 'ksny2025.github.io') {
                    return 'https://api.znine.fun:54037' + u;
                }
            }
            return u;
        }
        function meApi() {
            if (window.__apiUrl) return window.__apiUrl('/api/me');
            var h = (location.hostname || '').toLowerCase();
            return (h === 'znine.fun' || h === 'www.znine.fun' || h === 'ksny2025.github.io')
                ? 'https://api.znine.fun:54037/api/me' : '/api/me';
        }
        var meFetched = false;

        function render(logged) {
            var btn = aside.querySelector('#topLoginBtn');
            var acc = aside.querySelector('#topAccount');
            if (btn) {
                if (logged) btn.style.setProperty('display', 'none', 'important');
                else btn.style.removeProperty('display');
            }
            if (!acc) return;
            if (!logged) {
                acc.style.display = 'none';
                acc.innerHTML = '';
                return;
            }
            var name = '', avatar = '';
            try {
                name = localStorage.getItem('chat_username') || '';
                avatar = localStorage.getItem('chat_avatar') || '';
            } catch (e) {}
            var html = '';
            if (avatar) html += '<img class="bz-account-avatar" src="' + escHtml(imgUrl(avatar)) + '" alt="">';
            html += '<span class="bz-account-name">' + escHtml(name || '我的账号') + '</span>';
            acc.innerHTML = html;
            acc.className = 'bz-account' + (avatar ? ' has-avatar' : '');
            acc.title = name ? ('已登录：' + name) : '我的账号';
            acc.style.display = 'inline-flex';
        }

        function fetchMe(tk) {
            meFetched = true;
            fetch(meApi(), { headers: { 'Authorization': 'Bearer ' + tk } })
                .then(function (r) { return r.json(); })
                .then(function (res) {
                    if (res && res.ok) {
                        try {
                            if (res.username) localStorage.setItem('chat_username', res.username);
                            localStorage.setItem('chat_avatar', res.avatar || '');
                            localStorage.setItem('chat_admin', res.is_admin ? '1' : '0');
                        } catch (e) {}
                        render(true);
                        return;
                    }
                    try {
                        localStorage.removeItem('chat_token');
                        localStorage.removeItem('chat_username');
                        localStorage.removeItem('chat_admin');
                        localStorage.removeItem('chat_avatar');
                    } catch (e) {}
                    render(false);
                })
                .catch(function () { meFetched = false; });
        }

        function sync() {
            var tk = '';
            try { tk = localStorage.getItem('chat_token') || ''; } catch (e) {}
            if (!tk) {
                try { localStorage.removeItem('chat_avatar'); } catch (e) {}
                meFetched = false;
                render(false);
                return;
            }
            render(true);
            if (!meFetched) fetchMe(tk);
        }

        sync();
        window.addEventListener('authchange', sync);
    })();

    // 「分类浏览」面板
    (function bindBzMega() {
        var btn = aside.querySelector('#bzMegaBtn');
        var mega = aside.querySelector('#bzMega');
        if (!btn || !mega) return;
        function setOpen(v) {
            mega.classList.toggle('is-open', v);
            btn.classList.toggle('is-open', v);
            btn.setAttribute('aria-expanded', v ? 'true' : 'false');
        }
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            setOpen(!mega.classList.contains('is-open'));
        });
        document.addEventListener('click', function (e) {
            if (!mega.classList.contains('is-open')) return;
            if (mega.contains(e.target) || btn.contains(e.target)) return;
            setOpen(false);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') setOpen(false);
        });
    })();

    // 「资源库」下拉菜单
    (function bindBzLibMenu() {
        var btn = aside.querySelector('#bzLibBtn');
        var menu = aside.querySelector('#bzLibMenu');
        if (!btn || !menu) return;
        var openedAt = 0;
        function setOpen(v) {
            menu.classList.toggle('is-open', v);
            btn.classList.toggle('is-open', v);
            btn.setAttribute('aria-expanded', v ? 'true' : 'false');
            if (v) {
                openedAt = Date.now();
                // 面板用 fixed 定位：手机版导航条是横向滚动容器（overflow 会裁掉绝对定位子元素），
                // 固定定位才能浮在内容上面不被遮挡
                var r = btn.getBoundingClientRect();
                menu.style.top = Math.round(r.bottom + 6) + 'px';
                var mw = menu.offsetWidth || 200;
                var left = Math.round(r.left);
                left = Math.max(8, Math.min(left, window.innerWidth - mw - 8));
                menu.style.left = left + 'px';
            }
        }
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            setOpen(!menu.classList.contains('is-open'));
        });
        document.addEventListener('click', function (e) {
            if (!menu.classList.contains('is-open')) return;
            if (menu.contains(e.target) || btn.contains(e.target)) return;
            setOpen(false);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') setOpen(false);
        });
        // fixed 定位不跟随页面滚动，滚一下就收起，避免面板飘在别处
        // （刚打开的 400ms 内不响应，防止手机上地址栏收起之类的滚动把菜单立刻关掉）
        window.addEventListener('scroll', function () {
            if (!menu.classList.contains('is-open')) return;
            if (Date.now() - openedAt < 400) return;
            setOpen(false);
        }, { passive: true });
        window.addEventListener('resize', function () { setOpen(false); });
    })();

    // 深浅色切换 + 顶栏高度同步（避免固定顶栏遮住内容）
    var rootEl = document.documentElement;
    var themeBtn = aside.querySelector('#themeToggle');
    function currentTheme() {
        return rootEl.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    }
    function paintTheme() {
        if (!themeBtn) return;
        if (currentTheme() === 'light') {
            themeBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 14.6A8.4 8.4 0 1 1 9.4 3.8a6.8 6.8 0 0 0 10.8 10.8z"/></svg>';
            themeBtn.title = '切换到深色';
        } else {
            themeBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.6"/><path d="M12 5.4V2.6M12 18.6v2.8M5.4 12H2.6M18.6 12h2.8M7.3 7.3 5.4 5.4M16.7 7.3 18.6 5.4M16.7 16.7 18.6 18.6M7.3 16.7 5.4 18.6"/></svg>';
            themeBtn.title = '切换到浅色';
        }
    }
    function syncTopbarHeight() {
        rootEl.style.setProperty('--topbar-h', aside.offsetHeight + 'px');
        paintNavFade();
    }
    paintTheme();
    syncTopbarHeight();
    window.addEventListener('resize', syncTopbarHeight);
    window.addEventListener('load', syncTopbarHeight);

    // 手机端导航是横向滚动的：右侧还有内容时给一层渐隐，暗示可以滑
    var navMenu = aside.querySelector('.bz-navmenu');
    function paintNavFade() {
        if (!navMenu) return;
        var more = navMenu.scrollWidth - navMenu.clientWidth;
        navMenu.classList.toggle('can-scroll', more > 4);
        navMenu.classList.toggle('at-end', more > 4 && navMenu.scrollLeft >= more - 4);
    }
    if (navMenu) navMenu.addEventListener('scroll', paintNavFade, { passive: true });
    paintNavFade();

    // 页面往下滚一点，顶栏加一道阴影，内容和顶栏之间有个分界
    var scrollShadowOn = null;
    function paintScrollShadow() {
        var y = window.pageYOffset || (document.scrollingElement && document.scrollingElement.scrollTop) || 0;
        var on = y > 6;
        if (on === scrollShadowOn) return;
        scrollShadowOn = on;
        aside.classList.toggle('is-scrolled', on);
    }
    window.addEventListener('scroll', paintScrollShadow, { passive: true });
    paintScrollShadow();
    if (themeBtn) {
        themeBtn.addEventListener('click', function () {
            var next = currentTheme() === 'light' ? 'dark' : 'light';
            rootEl.setAttribute('data-theme', next);
            try { localStorage.setItem('site_theme_v3', next); } catch (e) {}
            paintTheme();
            syncTopbarHeight();
        });
    }

    // 详情页没有加载 script.js，这里补上搜索跳转（语言按钮统一在文件末尾的 i18n 模块处理）
    if (!hasApp) {
        var form = aside.querySelector('#heroSearchForm');
        var input = aside.querySelector('#heroSearchInput');
        if (form) {
            form.addEventListener('submit', function (e) {
                e.preventDefault();
                var q = input ? input.value.trim() : '';
                location.href = base + 'library.html' + (q ? '?q=' + encodeURIComponent(q) : '');
            });
        }
    }
})();

/* 多文件选择面板：资源包含多个文件时，先列出文件再选择下载 */
(function () {
    if (window.zninePickFile) return;

    function fmtSize(n) {
        n = Number(n) || 0;
        if (n <= 0) return '';
        var u = ['B', 'KB', 'MB', 'GB'];
        var i = 0;
        while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
        return (i === 0 ? n : n.toFixed(n >= 100 ? 0 : 1)) + ' ' + u[i];
    }

    window.zninePickFile = function (files, base, title) {
        if (!files || !files.length) return false;
        var old = document.getElementById('znine-pick-mask');
        if (old && old.parentNode) old.parentNode.removeChild(old);

        var wide = window.innerWidth > 560;
        var mask = document.createElement('div');
        mask.id = 'znine-pick-mask';
        mask.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:99999;'
            + 'background:rgba(0,0,0,.55);display:flex;padding:0 0 env(safe-area-inset-bottom,0);'
            + 'box-sizing:border-box;align-items:' + (wide ? 'center' : 'flex-end') + ';'
            + 'justify-content:center;overflow:auto;';

        var card = document.createElement('div');
        card.style.cssText = 'width:100%;max-width:480px;background:#fff;box-sizing:border-box;'
            + 'padding:18px 16px 20px;max-height:78vh;overflow:auto;'
            + 'border-radius:' + (wide ? '16px' : '18px 18px 0 0') + ';';

        var h = document.createElement('div');
        h.textContent = title || '选择要下载的文件';
        h.style.cssText = 'font:600 16px/1.4 system-ui,-apple-system,"Microsoft YaHei",sans-serif;'
            + 'color:#141821;margin:0 0 14px;';
        card.appendChild(h);

        files.forEach(function (f) {
            f = f || {};
            var stored = String(f.stored || '').replace(/^\/+/, '');
            var name = String(f.name || stored);
            if (!stored) return;
            var a = document.createElement('a');
            a.href = (base || 'https://v6.znine.fun:18081') + '/files/'
                + encodeURIComponent(stored) + '/' + encodeURIComponent(name);
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.style.cssText = 'display:block;padding:13px 14px;margin-bottom:10px;'
                + 'border:1px solid #e5e8ef;border-radius:12px;background:#fafbfd;'
                + 'text-decoration:none;color:#141821;-webkit-tap-highlight-color:transparent;';

            var nm = document.createElement('div');
            nm.textContent = name;
            nm.style.cssText = 'font:500 14px/1.45 system-ui,-apple-system,"Microsoft YaHei",sans-serif;'
                + 'word-break:break-all;';
            a.appendChild(nm);

            var sz = fmtSize(f.size);
            if (sz) {
                var sm = document.createElement('div');
                sm.textContent = sz;
                sm.style.cssText = 'font:400 12px/1.4 system-ui,sans-serif;color:#78819a;margin-top:3px;';
                a.appendChild(sm);
            }
            card.appendChild(a);
        });

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = '取消';
        btn.style.cssText = 'width:100%;padding:13px;margin-top:2px;border:0;border-radius:12px;'
            + 'background:#eef1f6;color:#333;font:500 14px system-ui,-apple-system,sans-serif;'
            + '-webkit-tap-highlight-color:transparent;';
        btn.onclick = function () { if (mask.parentNode) mask.parentNode.removeChild(mask); };
        card.appendChild(btn);

        mask.appendChild(card);
        mask.addEventListener('click', function (e) {
            if (e.target === mask && mask.parentNode) mask.parentNode.removeChild(mask);
        });
        document.body.appendChild(mask);
        return true;
    };
})();

/* ===== 全站语言切换（中文 / English） =====
   本文件在所有页面（含 soft/ 详情页）里都会加载，翻译表与切换逻辑放这里；
   script.js 只负责渲染时调用 window.T / window.__applyLangText 。
   翻译方式：把 body 里所有文本节点取出来查表，查不到就保持原文，
   所以用户上传的中文资源名、公告内容这类数据不会被误翻。 */
(function () {
    var KEY = 'site_lang';

    var DICT = {
        '主页': 'Home', '下载': 'Download', '公告🔥': 'News🔥', '聊天💬': 'Chat💬',
        '聊天': 'Chat', '公告': 'News', '上传功能已关闭': 'Uploads disabled', '允许用户上传资源': 'Allow user uploads',
        '欢迎来到长途旅行下载站！': 'Welcome to the TLD download site!',
        '长途旅行小助手（他能为你的长途旅行添加模组！）': 'TLD Helper (adds mods to your game!)',
        '模组加载 | 助手工具 ': 'Mod Loader | Helper Tools ',
        '主播B站': 'Bilibili', '主播酷安': 'Coolapk', '主播抖音': 'Douyin',
        '软件下载': 'Downloads',
        '资源库': 'Library', '搜索资源': 'Search', '最近更新': 'Recently Updated',
        '浏览全部资源 →': 'Browse all →', '资源总数': 'Resources',
        '＋ 上传资源': '+ Upload', '＋ 上传资源（需登录）': '+ Upload (login required)',
        '上传资源': 'Upload Resource', '编辑资源': 'Edit Resource', '保存修改': 'Save Changes',
        '点击选择文件，或直接把文件拖到这里': 'Click to choose a file, or drag it here',
        '请先登录后再上传资源': 'Please log in before uploading',
        '模组加载器': 'Mod Loaders', '小助手': 'Helpers', '游戏本体': 'Game Files', '工具': 'Tools',
        '游戏': 'Games', 'apk': 'APK', '文件': 'Files', '软件': 'Software',
        '长途旅行': 'The Long Drive', '模组': 'Mod', '存档': 'Save', '类型': 'Type',
        '玩家分享': 'Player Shares', '还没有玩家分享': 'No player shares yet',
        ' 个分享': ' shares',
        '待审核': 'Pending', '通过': 'Approve', '拒绝': 'Reject',
        '已提交，审核通过后显示': 'Submitted, visible after approval',
        '已通过审核': 'Approved', '已拒绝并删除': 'Rejected and deleted',
        '直链下载': 'Direct Download', '下载速度稳定': 'Stable speed',
        '小飞机网盘': 'Feijipan', '不限速，无需登录': 'No speed limit, no login',
        '夸克网盘': 'Quark Drive', '123 网盘': '123 Drive', '百度网盘': 'Baidu Drive',
        '整合全部资源': 'All resources', '需登录百度账号': 'Baidu account required',
        '选择下载方式': 'Choose download source', '没有找到相关资源': 'No resources found',
        '网站资源': 'Site Resources', '🚗 长途旅行模组下载': '🚗 TLD Mods',
        '共 ': 'Total: ', ' 个模组': ' mods', ' 个资源': ' resources',
        '搜索模组名称、简介、作者…': 'Search mods, authors, descriptions…',
        '没有找到相关模组': 'No mods found', '换个关键词或分类试试': 'Try another keyword or category',
        '清空筛选': 'Clear filters', '加载更多模组': 'Load more mods',
        '下载模组': 'Download Mod', '作者 ': 'Author: ', '依赖 ': 'Requires: ',
        '详情': 'Details', '返回列表': 'Back to list', '（暂无简介）': '(No description)',
        '保存到游戏 Mods 文件夹': 'Save to game Mods folder',
        '默认 文档\\TheLongDrive\\Mods，选择一次后自动记住': 'Defaults to Documents\\TheLongDrive\\Mods, remembered after first pick',
        '普通下载': 'Normal download', '保存到浏览器下载目录': 'Saves to browser Downloads folder',
        '提示：首次保存会请你选择 文档\\TheLongDrive\\Mods 文件夹，只选一次，之后所有模组自动写入': 'Tip: first save asks you to pick Documents\\TheLongDrive\\Mods — chosen once, reused afterwards',
        '当前浏览器不支持直接保存到文件夹（需 Chrome / Edge），可先用普通下载': 'This browser cannot save to folders (needs Chrome / Edge). Use normal download instead.',
        '正在准备…': 'Preparing…', '正在下载 ': 'Downloading ', ' …': ' …',
        '已保存到所选文件夹，进游戏即可生效': 'Saved to the selected folder — ready in game',
        '保存失败，可换普通下载': 'Save failed, try normal download', '取消': 'Cancel',
        '已开始下载到浏览器下载目录': 'Download started to browser Downloads folder',
        '提示：模组来源于 WorkshopTLD 社区库（GitLab），点击「下载模组」直达 DLL 文件；下载后放入游戏目录 Mods 文件夹，配合模组加载器使用。列表每 6 小时自动同步一次。': 'Mods come from the WorkshopTLD community library (GitLab). Click "Download Mod" to get the DLL, put it into the game\'s Mods folder with a mod loader. The list syncs every 6 hours.',
        '换个关键词试试，或者清空搜索看看全部资源': 'Try another keyword or clear the search.',
        '清空搜索': 'Clear search', '资源名称不能为空': 'Resource name is required',
        '上传成功，感谢分享！': 'Uploaded successfully, thanks for sharing!',
        '提示：网盘是小飞机网盘支持不登录直链下载，并且还不限速，但是我还是建议进群下载，因为群内的消息绝对是最新的！': 'Tip: Feijipan supports direct downloads without login or speed limits, but joining the QQ group is recommended for the latest updates!',
        '最新公告': 'Announcements',
        '登录': 'Login', '注册': 'Register', '忘记密码？': 'Forgot password?', '返回上一步': 'Back',
        '获取验证码': 'Get Code', '账号管理': 'Account', '修改密码': 'Change Password', '退出登录': 'Logout',
        '发送': 'Send', '聊天室': 'Chat Room', '＋ 发帖': '+ New Post',
        '发布': 'Post', '发布公告': 'Publish', '保存修改': 'Save',
        '邮箱格式不正确': 'Invalid email format',
        '上传头像': 'Upload Avatar',
        '关于我们': 'About Us', '进入官方QQ群 (点击跳转)': 'Join official QQ group (click)',
        '网站开放时间: 2026.04.14': 'Online since: 2026.04.14',
        '总访问量': 'Total views', '今日访问': 'Today', '当前在线': 'Online',
        'BENBAIJIELoader注入器': 'BENBAIJIELoader Injector',
        '此软件是集合了多个游戏的加载器，比较实用建议下载这个！基于长途旅行模组加载器改过来的。': 'A loader for multiple games. Recommended! Based on the TLD mod loader.',
        '一键临时ROOT🔥': 'One-click Temp ROOT🔥',
        '该工具可以为iqoovivo手机进行临时ROOT': 'Temporary ROOT for iQOO/vivo phones.',
        '真正的异环': 'Real "Yihuan"',
        '修改异环的画质，使他变得一坨，实现低配电脑畅玩异环（仅此娱乐）': 'Degrades Yihuan graphics so low-end PCs can run it (just for fun).',
        '长途旅行本体🔥': 'The Long Drive (Game)🔥',
        '该版本并不是最新的，但是用来加模组是最好的一个版本。': 'Not the latest version, but the best one for adding mods.',
        '长途旅行小助手🔥': 'TLD Helper🔥',
        '兼容模组加载器、加模组功能、一些小功能，目前没啥好更新的了，已是完全版。': 'Works with the mod loader, adds mods and small features. Final version.',
        '长途旅行模组加载器🔥': 'TLD Mod Loader🔥',
        '用来给长途旅行加载模组的，注意这个软件并不能添加模组。': 'Loads mods for The Long Drive. Note: it cannot add mods by itself.',
        'Assets文件🔥': 'Assets Files🔥',
        'Assets是mod的前置文件，不安装的话将会导致长途旅行模组不完全！': 'Required prerequisite for mods; without it mods will be incomplete!',
        '后室模组加载器': 'Backrooms Mod Loader',
        '由于后室更新了，目前模组是加不了的。': 'Backrooms was updated, so mods cannot be loaded currently.',
        '植物大战僵尸杂交版辅助': 'PvZ Hybrid Helper',
        '自己学习制作的一个辅助，没啥功能。': 'A helper I made while learning; not many features.',
        '长途旅行车间工具': 'TLD Workshop Tool',
        '由熙洛汉化的车间工具，该工具与原版车间工具功能相同，只是汉化了而已。': 'Workshop tool translated by Xiluo; same features as the original, just localized.',
        '森林之子模组加载器': 'Sons of the Forest Mod Loader',
        'BENBAIJIE个人制作，现在东西很少，也是基于长途旅行模组加载器改过来的。': 'Made by BENBAIJIE, few contents yet, based on the TLD mod loader.',
        '森林科技加载': 'Forest Tech Loader',
        '他可以帮你辅助游戏，BENBAIJIE个人制作，基于长途旅行模组加载器改过来的。': 'A game assistant by BENBAIJIE, based on the TLD mod loader.',
        '邮箱': 'Email', '密码': 'Password', '用户名': 'Username', '验证码': 'Code',
        '当前密码': 'Current password', '新密码（至少6位）': 'New password (min 6)',
        '新密码': 'New password', '确认修改': 'Confirm',
        '说点什么...': 'Say something...', '帖子标题': 'Post title',
        '标签（用逗号分隔，最多5个）': 'Tags (comma separated, max 5)',
        '分享点什么...': 'Share something...', '公告标题': 'Title', '公告内容...': 'Content...',
        '搜索帖子标题、内容或作者...': 'Search title, content or author...',
        '写下你的回复...': 'Write a reply...',
        '已关注': 'Following', '+ 关注': '+ Follow', ' 粉丝': ' fans', ' 条回复': ' replies',
        '回复': 'Reply', '删除': 'Delete', '编辑': 'Edit', '← 返回列表': '← Back to list',
        '没有找到相关帖子': 'No posts found', '当前账号：': 'Account: ', '（管理员）': ' (Admin)',
        '日期 ': 'Date ', '关注 ': 'Following ', ' · 粉丝 ': ' · Fans ', ' · 发帖 ': ' · Posts ',
        ' · 回复 ': ' · Replies ', ' · 下载 ': ' · ', ' 次': ' downloads',
        '+ 发布软件': '+ Publish', '发布软件': 'Publish Software', '编辑软件': 'Edit Software',
        '保存': 'Save', '移除图片': 'Remove Image',
        '软件名称': 'Software name', '软件简介...': 'Description...',
        '如 V1.0': 'e.g. V1.0', '如 2026-10-10': 'e.g. 2026-10-10', '如 3.75 MB': 'e.g. 3.75 MB',
        '网盘链接或本地文件名': 'Download link or local file',
        '资源下载站': 'Download Center',
        'BENBAIJIE · 官方资源站': 'BENBAIJIE · Official Site',
        '长途旅行 · 模组加载器 · 实用工具，所有资源一站直达': 'The Long Drive · Mod Loader · Utilities, all in one place',
        '搜索资源：工具、游戏、apk、软件…': 'Search: tools, games, APK, software…',
        '搜索资源名称或作者…': 'Search resource name or author…',
        '搜索资源名称、简介、作者…': 'Search name, description, author…',
        '长途旅行模组下载': 'TLD Mods',
        '默认排序': 'Default order', '最新发布': 'Newest', '下载最多': 'Most downloaded', '按名称': 'By name',
        '找到 ': 'Found ', ' 个（共 ': ' (total ', ' 个资源）': ' resources)',
        '上传资源需要先登录，': 'Login is required to upload. ',
        '点此登录 / 注册': 'Login / Sign up',
        '模组源': 'Mod source', '图片源': 'Image source',
        'GitLab（默认）': 'GitLab (default)', '服务器（已缓存，更稳定）': 'Server (cached, more stable)',
        '提示：模组来源于汉化作者B站：“网飞NetFei”（GitLab），点击「下载模组」直达 DLL 文件；下载后放入游戏目录 Mods 文件夹，配合模组加载器使用。列表每 6 小时自动同步一次。': 'Tip: mods come from the WorkshopTLD library (GitLab, localized by NetFei). Click "Download Mod" to get the DLL, then put it into the game Mods folder and use it with the mod loader. The list syncs every 6 hours.',
        '提示：点「下载」可选择直链、小飞机网盘、夸克 / 123 / 百度网盘等镜像——直链下载速度稳定，网盘不限速；后端掉线时直链会自动切到静态站文件，仍可正常下载。登录后还可以上传自己的资源！': 'Tip: "Download" offers direct links plus Feijipan, Quark, 123 and Baidu mirrors. Direct links have stable speed; cloud drives have no speed limits. If the backend is offline, direct links fall back to static files. Log in to upload your own resources!',
        '路径：': 'Path: ',
        '修改': 'Change',
        '模组加载器是否安装：': 'Loader installed: ',
        '未检测': 'Not checked', '刷新': 'Refresh',
        '模组加载器旧版': 'Mod Loader (Old)', '模组加载器新版': 'Mod Loader (New)',
        '在线更新加载器': 'Update Loader Online',
        '说明：当前选择「新版」，点下方「安装模组加载器」开始安装；「在线更新」只重新拉取最新 TLDLoader.dll。': 'Note: "New" is selected. Click "Install Mod Loader" below; "Update Loader Online" only re-downloads the latest TLDLoader.dll.',
        '说明：当前选择「旧版」，点下方「安装模组加载器」开始安装；兼容老版本游戏。': 'Note: "Old" is selected. Click "Install Mod Loader" below; compatible with older game versions.',
        '等待操作…': 'Waiting…',
        '寻找游戏路径': 'Find Game Path', '安装模组加载器': 'Install Mod Loader',
        '卸载模组加载器': 'Uninstall Mod Loader', '手动寻找路径': 'Choose Path Manually',
        '关于软件': 'About',
        '文档目录：': 'Documents: ', '未选择': 'Not selected',
        '一键定位文档目录': 'Auto Locate Documents',
        '点击寻找，让你轻松完成模组一键安装': 'Click to find the game and install mods in one step',
        '点击进入官网': 'Visit official site',
        '作者：BENBAIJIE · 模组加载器网页版': 'By BENBAIJIE · Mod Loader Web Edition',
        '提示：安装前请先关闭游戏（Steam 里退出 TheLongDrive），否则 DLL 被占用会写入失败。卸载会把 Assembly-CSharp.dll 还原成原版。此功能需要 Chrome / Edge，并且网站要通过 https 或 localhost 访问。': 'Tip: close the game first (exit TheLongDrive in Steam), otherwise the DLL is locked and writing fails. Uninstall restores the original Assembly-CSharp.dll. Requires Chrome / Edge and https or localhost.',
        '已安装': 'Installed', '未安装': 'Not installed',
        '已记住：': 'Saved: ',
        '未选择（点右侧按钮，打开的窗口已定位到「文档」，直接确认即可）': 'Not selected (click the button; the dialog already opens at Documents)',
        '登录后即可上传资源，信息填写完成后即可发布；封面图片可选。': 'Log in to upload, fill in the details and publish. Cover image is optional.',
        '⚠ 上传内容须知（请务必阅读）': '⚠ Upload rules (please read)',
        '严禁发布色情、暴力、血腥恶心、赌博、诈骗及任何违法违规内容。': 'No pornographic, violent, gory, gambling, scam or illegal content.',
        '严禁上传带病毒、木马、恶意脚本的文件或链接。': 'No files or links containing viruses, trojans or malicious scripts.',
        '违规资源一经发现立即删除，违规账号将被封禁并拉黑邮箱。': 'Violating resources are removed immediately; offending accounts are banned and blacklisted.',
        '我已确认资源符合以上要求，并愿意承担上传责任': 'I confirm this resource meets the rules and I take upload responsibility',
        '资源名称': 'Resource name', '简介': 'Description',
        '版本': 'Version', '日期': 'Date', '大小': 'Size', '作者': 'Author',
        '小飞机网盘链接': 'Feijipan link', '夸克网盘链接': 'Quark link',
        '123网盘链接': '123 Drive link', '百度网盘链接': 'Baidu Drive link',
        '上传文件': 'Upload file', '封面图片': 'Cover image',
        '本地文件名或完整链接，留空则只显示网盘': 'Local file name or full URL; leave empty to show only cloud drives',
        '留空则不显示该项': 'Leave empty to hide this option', '留空则不显示': 'Leave empty to hide',
        'png/jpg/gif/webp，最大10MB，可留空': 'png/jpg/gif/webp, max 10MB, optional',
        '如：长途旅行模组加载器': 'e.g. TLD Mod Loader',
        '简单介绍这个资源的用途...': 'Briefly describe what this resource does...',
        '如 BENBAIJIELoaderV1.0.exe 或 https://...': 'e.g. BENBAIJIELoaderV1.0.exe or https://...',
        '尚未选择游戏目录': 'No game folder selected',
        '注册并登录': 'Sign up & login', '重置密码': 'Reset password', '返回登录': 'Back to login',
        '邮箱验证码': 'Email code', '密码（至少6位）': 'Password (min 6)',
        '注册时用的邮箱': 'Email used at sign-up',
        '歌单': 'Playlist', '暂无播放': 'Nothing playing', '未命名': 'Untitled',
        '待添加': 'TBA', '待添加音频文件': 'Audio file missing',
        '歌单还没有歌曲': 'No songs yet',
        '示例歌曲 1': 'Sample Song 1', '示例歌曲 2': 'Sample Song 2', '示例歌曲 3': 'Sample Song 3',
        '直链下载': 'Direct link',
        '不限速，无需登录': 'No speed limit, no login',
        '小飞机网盘': 'Feijipan', '夸克网盘': 'Quark Drive', '123 网盘': '123 Drive', '百度网盘': 'Baidu Drive',
        '上一页': 'Prev', '下一页': 'Next', '清空筛选': 'Clear filter',
        'WorkshopTLD 主库': 'WorkshopTLD (Main)',
        '全部': 'All', '未分类': 'Uncategorized',
        '物品': 'Items', '游戏玩法': 'Gameplay', '生活质量': 'Quality of Life',
        '车辆': 'Vehicles', '发动机': 'Engines', '武器': 'Weapons', '遗产': 'Legacy',
        '非玩家角色': 'NPCs', '图形': 'Graphics', '作弊': 'Cheats', '模组的模组': 'Mods of Mods',
        '建筑物': 'Buildings', '图形用户界面': 'GUI', '模组库': 'Mod Library',
        '性能': 'Performance', '美容': 'Cosmetics',
        '分区': 'Category', '热门': 'Hot', '其他': 'Other', '模组': 'Mods',
        '点赞': 'Like', '已点赞': 'Liked', '收藏': 'Favorite', '已收藏': 'Favorited',
        '浏览': 'Views', '发表回复': 'Post reply', '上传': 'Uploaded by',
        '置顶': 'Pinned', '取消置顶': 'Unpin', '已置顶': 'Pinned',
        '暂无回复，来说两句吧': 'No replies yet — say something',
        '登录后即可点赞、收藏和回复，': 'Log in to like, favorite and reply. ', '点此登录': 'Log in',
        '回复内容不能为空': 'Reply cannot be empty', '回复失败': 'Reply failed',
        '确定删除这条回复吗？': 'Delete this reply?', '删除失败': 'Delete failed',
        '操作失败': 'Operation failed',
        '我的': 'Me', '管理员': 'Admin', 'BENBAIJIE 资源站用户': 'BENBAIJIE user',
        '我的收藏': 'My Favorites', '我的点赞': 'My Likes', '我上传的': 'My Uploads', '我回复的': 'My Replies',
        '登录后查看你的收藏、点赞和上传': 'Log in to see your favorites, likes and uploads',
        '收藏的资源会集中显示在这里，方便下次快速找到。': 'Favorited resources are collected here so you can find them again quickly.',
        '登录 / 注册': 'Log in / Sign up',
        '还没有收藏任何资源': 'No favorites yet',
        '在资源详情点「收藏」，资源就会出现在这里': 'Tap "Favorite" in a resource detail and it will appear here.',
        '还没有点赞任何资源': 'No likes yet',
        '喜欢的资源点个赞，下次好找回来': 'Like a resource to find it again easily.',
        '还没有上传过资源': 'No uploads yet',
        '点击资源库的「上传资源」分享你的作品': 'Use "Upload Resource" in the library to share your work.',
        '还没有回复过资源': 'No replies yet',
        '在资源详情里参与讨论，回复会显示在这里': 'Join the discussion in a resource detail; your replies show up here.',
        '去资源库逛逛': 'Browse the library',
        '选择游戏目录': 'Choose Game Folder', '加载器版本': 'Loader Version', '一键安装': 'One-Click Install',
        '自动寻找（Steam）': 'Auto Find (Steam)', '手动选择文件夹': 'Pick Folder Manually', '更换': 'Change',
        '旧版': 'Old', '兼容老版本游戏': 'For older game versions',
        '已装过？点这里在线更新到最新版': 'Already installed? Click to update online',
        '卸载': 'Uninstall', '定位文档目录': 'Locate Documents', '关于': 'About',
        '等待操作…': 'Waiting…', '未检测': 'Not checked', '已安装': 'Installed', '未安装': 'Not installed'
    };

    // —— 补充：顶栏 / 首页新版块 / 内页 / 详情页 / 服务器状态 ——
    var EXTRA = {
        // 顶栏
        '搜索': 'Search',
        '搜索资源：模组加载器、小助手、工具…': 'Search: mod loaders, helpers, tools…',
        '最新上架': 'Latest',
        '分类浏览': 'Categories',
        '按分类浏览': 'Browse by category',
        '工具、软件、游戏与 apk 资源都在这里': 'Tools, software, games and APK in one place',
        '选择要下载的文件': 'Choose a file to download',

        // 首页 hero 与快捷入口
        '把好用的': 'Handy',
        '模组与工具': 'mods & tools',
        '整理成一份能直接下的清单': 'in one download-ready list',
        '长途旅行模组、长途旅行小助手、模组加载器，以及常用的工具、软件与游戏资源。每个文件都经过人工检查，链接长期有效；登录之后还能上传自己的资源。': 'TLD mods, the TLD helper, mod loaders, plus common tools, software and games. Every file is checked by hand and links stay valid — and you can upload your own resources after logging in.',
        '浏览全部资源': 'Browse all resources',
        '热门搜索': 'Popular',
        '长途旅行模组': 'TLD Mods',
        '在线资源': 'Resources online',
        '资源分类': 'Categories',
        '累计下载': 'Total downloads',
        '按分类找全部资源': 'All resources by category',
        '热门排行': 'Trending',
        '看大家最近在下载': 'What people download',
        '提问、反馈、闲聊': 'Ask, report, chat',
        '分享你自己的文件': 'Share your own files',
        '热门推荐': 'Featured',
        '最近更新的资源': 'Recently updated resources',
        '浏览最多的资源': 'Most viewed resources',
        '持续更新中': 'Updated regularly',
        '最多浏览': 'Most viewed',
        '最多点赞': 'Most liked',
        '最多下载': 'Most downloaded',

        // 首页说明与常见问题
        'BENBAIJIE 资源下载站': 'BENBAIJIE Download Center',
        '是一个个人维护的资源站，长期更新长途旅行模组、长途旅行小助手、模组加载器以及各类工具、软件与游戏资源。全部资源免费下载，支持点赞、收藏与评论，也支持登录后自行上传。': 'is a personally maintained site, keeping TLD mods, the TLD helper, mod loaders, tools, software and games updated. Everything is free to download, with likes, favorites and comments — and you can upload your own files after logging in.',
        '站内资源都经过人工检查后上传，下载前请先确认版本号与适配的游戏版本。遇到链接失效或安装问题，可以在资源详情页留言，或者到「论坛」板块直接找我。': 'Resources are checked by hand before upload. Check the version and matching game version before downloading. If a link breaks or install fails, leave a comment on the resource page or find me in the Forum.',
        '下载速度慢怎么办？': 'Downloads are slow — what can I do?',
        '直链下载默认走隧道线路，速度受运营商和时段影响。速度不理想时可以稍等片刻重试，或者使用页面里提供的备用下载地址。': 'Direct downloads go through a tunnel, so speed depends on your ISP and time of day. If it is slow, wait a moment and retry, or use the backup links on the page.',
        '资源怎么安装？': 'How do I install a resource?',
        '每个资源的详情页都写了安装步骤和常见问题。模组类资源一般解压后放进游戏目录，工具类直接运行即可，注意查看详情页的版本说明。': 'Every resource page lists install steps and FAQs. Mods usually go into the game folder after unzipping; tools just run directly. Check the version notes on the detail page.',
        '可以自己上传资源吗？': 'Can I upload my own resources?',
        '可以。登录之后在资源页点「上传资源」，填写名称、分类、说明并选择文件即可，上传后会进入审核，通过后自动展示。': 'Yes. Log in, click "Upload Resource" in the library, fill in name, category, description and pick a file. Uploads are reviewed before going live.',
        '换一批': 'Shuffle',
        '最新更新': 'Recently updated',
        '站点数据': 'Site stats',
        '总访问': 'Total visits',
        '今日': 'Today',
        '在线': 'Online',
        '资源': 'Resources',
        '关注我们': 'Follow us',
        '赞助支持': 'Support us',
        '服务器、带宽和电费都由我一个人在维护，资源一直免费更新。如果帮到了你，欢迎赞助一点，多少都是心意。': 'I pay for the server, bandwidth and power myself, and the resources stay free. If they helped you, a small tip is much appreciated.',
        '支付宝': 'Alipay', '微信': 'WeChat', '支': 'A', '微': 'W',
        '关于本站': 'About this site',
        '资源站从 2024 年开始做，一直保持免费。所有文件都存放在自己的服务器上，链接不会失效。如果发现资源有问题，欢迎留言告诉我。': 'The site has been running since 2024 and stays free. All files live on my own server, so links do not expire. If something looks wrong, leave a comment.',
        '支付宝赞助': 'Support via Alipay',
        '打开支付宝「扫一扫」': 'Scan the QR code in Alipay',
        '提供长途旅行模组、长途旅行小助手、模组加载器与游戏资源下载，支持点赞、收藏与评论。': 'TLD mods, TLD helper, mod loaders and game downloads — with likes, favorites and comments.',

        // 资源库
        '按发布时间排': 'By publish date',
        '热门资源': 'Popular resources',
        '看的人最多': 'Most viewed',
        '＋ 上传模组 / 存档': '+ Upload mod / save',
        '登录后上传你的模组或存档，审核通过就会显示在这里': 'Log in to upload your mods or saves; they show here after review.',
        '提示：这里的内容由玩家上传，审核通过后公开；官方模组请到「长途旅行模组下载」标签查看。存档一般放在游戏存档目录，模组放入 Mods 文件夹并配合模组加载器使用。': 'Content here is uploaded by players and becomes public after review. For official mods see the "TLD Mods" tab. Saves usually go into the game save folder; mods go into the Mods folder with a mod loader.',
        '最大 200MB': 'Up to 200 MB',
        '搜索玩家分享的模组、存档…': 'Search shared mods and saves…',

        // 聊天室
        '论坛': 'Forum',
        '登录后可以发帖交流': 'Log in to post and discuss',
        '浏览帖子，登录后可发帖交流': 'Browse posts — log in to post and discuss',
        '当前为游客模式，可查看全部帖子；登录后可发帖、点赞、关注和评论。': 'Guest mode: browse all posts; log in to post, like, follow and comment.',
        '登录后即可评论': 'Log in to comment',
        '去登录': 'Log in',
        '登录 / 注册': 'Log in / Sign up',
        '实时聊天': 'Live chat',
        '和大家聊模组、聊游戏，消息自动刷新': 'Talk mods and games — messages refresh automatically',
        '论坛发帖': 'Forum',
        '提问、反馈、分享通关心得': 'Ask questions, give feedback, share tips',
        '登录后可以上传自己的文件': 'Log in to upload your own files',
        '实时消息，每 3 秒自动刷新': 'Live messages, refreshed every 3 seconds',

        // 我的 / 服务器状态
        '服务器状态': 'Server Status',
        '正在连接': 'Connecting',
        'CPU 占用': 'CPU usage',
        '内存占用': 'Memory usage',
        '收藏、点赞、上传与回复': 'Favorites, likes, uploads and replies',
        '处理器': 'CPU',
        'CPU 温度': 'CPU temp',
        '核心 / 线程': 'Cores / threads',
        '主频': 'Clock',
        '每核负载': 'Per-core load',
        '主板温度': 'Motherboard temp',
        '风扇': 'Fans',
        '磁盘读写': 'Disk I/O',
        '已运行': 'Uptime',
        '开机时间': 'Booted',
        '进程数': 'Processes',
        '可用内存': 'Free memory',
        '交换分区': 'Swap',
        '主机名': 'Hostname',
        '网络累计': 'Total traffic',
        '活动连接': 'Open connections',
        '在线用户': 'Online users',
        '注册用户': 'Registered users',
        '资源 / 待审核': 'Resources / pending',
        '后端进程': 'Backend process',
        '后端运行': 'Backend uptime',
        '系统负载': 'Load average',
        '主网卡': 'Active NIC',
        '磁盘读写次数': 'Disk IOPS',
        '上下文切换': 'Context switches',
        '接口请求': 'API requests',
        '句柄数': 'Handles',
        '网络吞吐': 'Net throughput',
        '近 60 秒': 'Last 60s',
        '上传通道': 'Upload channel',
        '还没有上传记录': 'No uploads yet',
        '未启用': 'Disabled',
        '系统': 'OS',
        '网络': 'Network',
        '存储': 'Storage',
        '监控服务离线': 'Monitor offline',
        '后端没有响应，暂时读不到服务器状态。': 'No response from the backend; server status is unavailable.',
        '接口 /api/sysinfo 不可用': '/api/sysinfo unavailable',
        '未检测到分区': 'No partitions detected',
        '个人中心，管理你的收藏、点赞与上传。': 'Your account: manage favorites, likes and uploads.',

        // 关于 / 公告
        'BENBAIJIE 资源下载站是个自建的小站，主要放自己在用的模组、加载器、小工具和游戏资源，顺手开放给大家下载。资源都走直链或网盘镜像，后端掉线时会自动切到静态文件，尽量不让下载断掉。': 'BENBAIJIE Download Center is a small self-hosted site for the mods, loaders, utilities and games I use, opened up for everyone. Downloads use direct links or cloud mirrors, and fall back to static files if the backend goes offline.',
        '网站开放时间：2026.04.14': 'Online since: 2026.04.14',
        '目前收录：模组、工具、软件、游戏与 apk': 'Currently listed: mods, tools, software, games and APK',
        '有问题、缺资源、想催更新，都可以进群直接说，比在评论区等回复快。': 'For problems, missing files or update requests, just ask in the group — faster than waiting in the comments.',
        '进入官方 QQ 群（点击跳转）': 'Join the official QQ group (click)',
        '站点更新与下载说明': 'Site updates and download notes',
        '最新公告与站点动态。': 'Latest announcements and site news.',

        // 登录页
        '账号登录': 'Account Login',
        '邮箱或用户名': 'Email or username',
        '显示': 'Show',
        '发送验证码': 'Send code',
        '注册账号': 'Create account',
        '返回主站': 'Back to site',
        '登录成功': 'Logged in',
        '账号：': 'Account: ',
        '用户名：': 'Username: ',
        '完成，返回软件': 'Done, back to app',
        '复制登录凭据（开发者）': 'Copy credentials (dev)',
        '请输入密码': 'Enter password',
        '最多 20 个字': 'Max 20 characters',
        '至少 6 位': 'At least 6 characters',
        '6 位验证码': '6-digit code',

        // 资源详情页
        '上架日期': 'Published',
        '开发者': 'Developer',
        '分类': 'Category',
        '文件大小': 'File size',
        '版本号': 'Version',
        '未知': 'Unknown',
        '上传者': 'Uploader',
        '还没有人评分': 'No ratings yet',
        '立即下载': 'Download now',
        '资源介绍': 'About this resource',
        '发行信息': 'Release info',
        '状态': 'Status',
        '已上架 · 可下载': 'Published · Downloadable',
        '资源截图': 'Screenshots',
        '目前只有封面图，作者补图后这里会自动更新。': 'Only the cover is available; screenshots appear once the author adds them.',
        '演示视频': 'Trailer',
        '暂无演示视频': 'No trailer yet',
        '安装与启动': 'Install & launch',
        '注意事项': 'Notes',
        '下载地址': 'Download links',
        '其他分发': 'Other sources',
        '标签': 'Tags',
        '安装或启动不上？': 'Won\'t install or launch?',
        '看这里': 'Read this',
        '下载遇到问题？': 'Download issues?',
        '去论坛问': 'Ask in forum',
        '通关时长': 'Playtime',
        '主线': 'Main story',
        '主线 + 支线': 'Main + side',
        '全收集': 'Completionist',
        '作者还没填通关时长，填了这里会显示。': 'The author has not filled in playtime yet.',
        '系统要求': 'System requirements',
        '最低配置': 'Minimum',
        '推荐配置': 'Recommended',
        '作者还没写最低配置，先下来试试，跑不动再回评论区反馈。': 'No minimum specs yet — try it and report back in the comments if it struggles.',
        '推荐配置同样还没补，配置够用一般都能跑。': 'Recommended specs are not filled in either; a decent PC should run it.',
        '重要更新': 'Important updates',
        '最近上架': 'Newly added',
        '相关推荐': 'Related',
        '评论': 'Comments',
        '还没有评论，来抢沙发吧': 'No comments yet — be the first',
        '发表评论': 'Post comment',
        '登录后即可点赞、收藏和评论，': 'Log in to like, favorite and comment. ',
        '写下你的评论...': 'Write a comment...',
        '— BENBAIJIE 资源下载站，提供直链与网盘镜像下载。': '— BENBAIJIE Download Center, direct links and cloud mirrors.',
        '目前只有一条直链，需要别的下载方式可以在评论区说一声。': 'Only a direct link for now; ask in the comments if you need another source.',
        '资源由作者上传，本站只做整理和分发，下载后建议先扫一遍再装。直链打不开时多刷新几次，后端掉线会自动切到静态站的文件；网盘链接失效可以在评论区说一声。': 'Resources are uploaded by their authors; this site only organizes and distributes them. Scan before installing. If a direct link fails, retry a few times — the backend falls back to static files. Report dead cloud links in the comments.',

        // 首页 / 资源库 / 我的页补充
        '全部资源': 'All resources',
        '持续更新': 'Updated regularly',
        '收藏资源': 'Favorites',
        '常用模组一键存下': 'Save your go-to mods in one click',
        '点赞评论': 'Likes & comments',
        '给作者一点反馈': 'Give authors feedback',
        '全部模组': 'All mods',

        // 详情页补充
        '授权': 'License',
        '免费软件': 'Freeware',
        '系统工具': 'System Tools',
        '简体中文': 'Simplified Chinese',
        'V未知': 'V Unknown',
        '2026 年': '2026',
        '提示：直链下载速度稳定，网盘不限速；后端掉线时直链会自动切换到静态站文件，仍可正常下载。下载后请核对文件大小，如有问题请到论坛反馈。': 'Tip: direct links are stable and cloud drives have no speed limits. If the backend goes offline, direct links switch to static files automatically. Check the file size after downloading and report issues in the Forum.',
        'IPv6 直链': 'IPv6 direct',
        'IPv6 网络下更快': 'Faster on IPv6 networks',
        '需 IPv6 网络，点击仍可尝试': 'IPv6 required — click to try anyway',
        '需 IPv6 网络，连不上会提示': 'IPv6 required — you will be warned if unreachable',
        ' 个文件，点击选择': ' files, click to choose',
        '当前网络连接不上 IPv6 服务器（可能没有 IPv6）。\n强制尝试下载可能失败，仍要继续吗？': 'No IPv6 connection detected. Forcing the download may fail. Continue?',
        '匿名': 'Anonymous',
        '切换到浅色': 'Switch to light',
        '切换到深色': 'Switch to dark',
        '无法连接服务器': 'Cannot reach the server',
        '评论内容不能为空': 'Comment cannot be empty',
        '评论失败': 'Comment failed',
        '确定删除这条评论吗？': 'Delete this comment?',
        '删除失败': 'Delete failed',
        '共 ': 'Total: ',
        ' 个': ' items',
        '日期 ': 'Date ',
        '作者 ': 'By ',
        '通知': 'Notice',
        '网站开放': 'Site launch',

        // 页面副标题与公告字段
        '论坛，交流长途旅行模组与游戏资源。': 'Forum for TLD mods and game resources.',
        '关于我们与官方交流群。': 'About us and the official QQ group.',
        '网站': 'Site',
        '读自主板 ACPI 传感器，空载时偏低，与 BIOS 里的核心温度有差距': 'Read from the motherboard ACPI sensor; lower than the BIOS core temperature when idle',
        '主板未开放温度传感器': 'Motherboard does not expose a temperature sensor',
        '公告': 'News',
        '网站公告': 'Announcements',
        '更多公告': 'More news',
        '暂无公告': 'No announcements yet'
    };
    for (var k in EXTRA) DICT[k] = EXTRA[k];

    // 含数字或随数据变化的文案，用正则兜底
    var RULES = [
        [/^Total:\s*([\d,]+)\s*个资源$/, 'Total: $1 resources'],
        [/^Total:\s*([\d,]+)\s*个$/, '$1 in total'],
        [/^([\d,]+)\s*个$/, '$1'],
        [/^日期\s*(.+)$/, 'Date $1'],
        [/^作者\s*(.+)$/, 'By $1'],
        [/^版本\s*未知\s*·\s*(.+?)\s*·\s*更新\s*(.+)$/, 'Ver Unknown · $1 · Updated $2'],
        [/^共\s*([\d,]+)\s*个资源$/, 'Total: $1 resources'],
        [/^共\s*([\d,]+)\s*个模组$/, 'Total: $1 mods'],
        [/^共\s*([\d,]+)\s*个分享$/, 'Total: $1 shares'],
        [/^共\s*([\d,]+)\s*个$/, '$1 in total'],
        [/^(\d+)\s*个资源$/, '$1 resources'],
        [/^版本\s*(.+?)\s*·\s*([^·]+?)\s*·\s*更新\s*(.+)$/, 'Ver $1 · $2 · Updated $3'],
        [/^下载速度稳定\s*·\s*(.+)$/, 'Stable speed · $1'],
        [/^已上架\s*·\s*可下载$/, 'Published · Downloadable'],
        [/^最新上架$/, 'Latest'],
        [/^(\d+)\s*天\s*(\d+)\s*小时$/, '$1d $2h'],
        [/^(\d+)\s*小时\s*(\d+)\s*分$/, '$1h $2m'],
        [/^(\d+)\s*分钟$/, '$1 min'],
        [/^(\d+)\s*核\s*(\d+)\s*线程$/, '$1C / $2T'],
        [/^实时\s*·\s*(\d{2}:\d{2}:\d{2})$/, 'Live · $1'],
        [/^(\d+)\s*块硬盘\s*·\s*(\d+)\s*个分区$/, '$1 disk · $2 partitions'],
        [/^(\d+)\s*个分区$/, '$1 partitions']
    ];

    var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, PRE: 1, NOSCRIPT: 1, SVG: 1 };

    function tr(s) {
        if (!s) return null;
        if (DICT[s]) return DICT[s];
        for (var i = 0; i < RULES.length; i++) {
            if (RULES[i][0].test(s)) return s.replace(RULES[i][0], RULES[i][1]);
        }
        // 「工具 · V1.0」这种拼接串逐段翻译
        if (s.indexOf(' · ') > -1) {
            var parts = s.split(' · ');
            var changed = false;
            var out = parts.map(function (p) {
                var v = tr(p.trim());
                if (v !== null) { changed = true; return v; }
                return p;
            });
            if (changed) return out.join(' · ');
        }
        return null;
    }

    window.T = function (s) {
        if ((localStorage.getItem(KEY) || 'zh') !== 'en') return s;
        var v = tr(s);
        return v === null ? s : v;
    };

    function isEn() {
        return (localStorage.getItem(KEY) || 'zh') === 'en';
    }

    function collectText(root) {
        if (!root) return [];
        var out = [];
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode: function (node) {
                var p = node.parentNode;
                if (!p) return NodeFilter.FILTER_REJECT;
                if (SKIP[p.tagName]) return NodeFilter.FILTER_REJECT;
                if (p.closest && p.closest('[data-no-i18n]')) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
            }
        });
        var n;
        while ((n = walker.nextNode())) out.push(n);
        return out;
    }

    function walkText(root, toEn) {
        collectText(root).forEach(function (node) {
            var raw = node.nodeValue;
            var key = raw.replace(/\s+/g, ' ').trim();
            if (!key) return;
            if (toEn) {
                if (!node._zh) node._zh = raw;
                var out = tr(key);
                if (out === null) return;
                var lead = /^\s/.test(raw) ? ' ' : '';
                var tail = /\s$/.test(raw) ? ' ' : '';
                node.nodeValue = lead + out + tail;
            } else if (node._zh) {
                node.nodeValue = node._zh;
                node._zh = null;
            }
        });
    }

    function walkAttrs(root, toEn) {
        if (!root || !root.querySelectorAll) return;
        root.querySelectorAll('[placeholder],[title],[aria-label],[alt]').forEach(function (el) {
            ['placeholder', 'title', 'aria-label', 'alt'].forEach(function (attr) {
                var cur = el.getAttribute(attr);
                if (!cur) return;
                var store = '_zh_' + attr;
                if (toEn) {
                    if (!el[store]) el[store] = cur;
                    var out = tr(el[store].replace(/\s+/g, ' ').trim());
                    if (out !== null) el.setAttribute(attr, out);
                } else if (el[store]) {
                    el.setAttribute(attr, el[store]);
                    el[store] = '';
                }
            });
        });
    }

    function applyTitle(toEn) {
        var body = document.body;
        if (!body._zhTitle) body._zhTitle = document.title;
        if (!toEn) {
            document.title = body._zhTitle;
            return;
        }
        var t = body._zhTitle;
        var m = /^(.+?)\s*-\s*BENBAIJIE 资源下载站$/.exec(t);
        if (m) {
            var head = tr(m[1]);
            document.title = (head === null ? m[1] : head) + ' - BENBAIJIE Download Center';
        } else {
            document.title = t.replace('资源下载站', 'Download Center');
        }
    }

    function applyLang(lang) {
        var toEn = lang === 'en';
        localStorage.setItem(KEY, toEn ? 'en' : 'zh');
        document.documentElement.lang = toEn ? 'en' : 'zh-CN';
        walkText(document.body, toEn);
        walkAttrs(document.body, toEn);
        applyTitle(toEn);
        var btn = document.getElementById('langBtn');
        if (btn) btn.textContent = toEn ? '中文' : 'EN';
        try { window.dispatchEvent(new Event('langchange')); } catch (e) {}
    }

    // 动态渲染的区域（资源卡片、详情、服务器状态等）渲染完调一次
    window.__applyLangText = function (root) {
        if (!root) return;
        var toEn = isEn();
        walkText(root, toEn);
        walkAttrs(root, toEn);
    };

    // 详情页会动态插入内容，语言切换后整页重扫一遍
    window.__reapplyLang = function () {
        walkText(document.body, isEn());
        walkAttrs(document.body, isEn());
    };

    function bindLangBtn() {
        var btn = document.getElementById('langBtn');
        if (!btn || btn._langBound) return;
        btn._langBound = true;
        btn.addEventListener('click', function () {
            applyLang(isEn() ? 'zh' : 'en');
        });
    }

    bindLangBtn();
    applyLang(isEn() ? 'en' : 'zh');
    // script.js 渲染完页面后，按钮和动态内容可能才出现，再补一次
    window.addEventListener('load', function () {
        bindLangBtn();
        if (isEn()) window.__reapplyLang();
    });
})();

/* ================================================================
   IPv6 静默探测：能直连 v6.znine.fun 时，图片等静态资源改走 IPv6
   探测失败就完全保持原样，不提示、不报错
   ================================================================ */
(function () {
    var host = location.hostname || '';
    if (!/(^|\.)znine\.fun$/i.test(host)) return;
    if (/^(v6|api)\./i.test(host)) return;

    var V6_BASE = 'https://v6.znine.fun:18081';
    var KEY = 'znine-ipv6-ok';
    var MAX_FAIL = 3;        // 累计这么多张图加载失败，就整体退回原地址
    var IMG_TIMEOUT = 8000;  // 单张图超过这么久没加载完也算失败
    var marking = false;
    var active = false;
    var fails = 0;
    var mo = null;

    function isV6(u) {
        return !!u && u.indexOf(V6_BASE + '/') === 0;
    }

    function toV6(u) {
        if (!u) return u;
        if (/^(data:|blob:|javascript:)/i.test(u)) return u;
        if (u.indexOf(V6_BASE) === 0) return u;
        var abs;
        try { abs = new URL(u, location.href); } catch (e) { return u; }
        if (abs.protocol !== 'https:') return u;
        if (!/(^|\.)znine\.fun$/i.test(abs.hostname)) return u;
        if (/^(v6|api)\./i.test(abs.hostname)) return u;
        return V6_BASE + abs.pathname + abs.search;
    }

    // 单张图失败：立刻换回原地址，不留下破图
    function fallback(img) {
        if (img.getAttribute('data-v6-watch') !== '1') return;
        img.removeAttribute('data-v6-watch');
        img.setAttribute('data-v6-skip', '1');
        var orig = img.getAttribute('data-v6-orig');
        var oss = img.getAttribute('data-v6-orig-srcset');
        if (orig !== null) {
            img.removeAttribute('data-v6-orig');
            img.setAttribute('src', orig);
        } else if (isV6(img.getAttribute('src'))) {
            img.setAttribute('src', 'https://znine.fun' + img.getAttribute('src').slice(V6_BASE.length));
        }
        if (oss !== null) {
            img.removeAttribute('data-v6-orig-srcset');
            if (oss) img.setAttribute('srcset', oss);
            else img.removeAttribute('srcset');
        }
        if (!active) return;
        fails++;
        if (fails >= MAX_FAIL) deactivate();
    }

    // 网络中断时 img 往往既不报错也不完成，用超时兜一层（懒加载图交给 error 事件）
    function trackLoad(img) {
        if ((img.getAttribute('loading') || '').toLowerCase() === 'lazy') return;
        setTimeout(function () {
            if (!active) return;
            if (img.getAttribute('data-v6-watch') !== '1') return;
            if (img.complete && img.naturalWidth > 0) return;
            fallback(img);
        }, IMG_TIMEOUT);
    }

    function fixImg(img) {
        if (!active) return;
        if (img.getAttribute('data-v6-skip') === '1') return;
        if (img.getAttribute('data-v6-watch') === '1') return;
        var s = img.getAttribute('src') || '';
        var n = toV6(s);
        var ss = img.getAttribute('srcset') || '';
        var changed = false;
        if (s && n !== s) {
            img.setAttribute('data-v6-orig', s);
            img.setAttribute('src', n);
            changed = true;
        }
        if (ss) {
            var parts = ss.split(',').map(function (part) {
                var seg = part.trim().split(/\s+/);
                var v = toV6(seg[0]);
                if (v !== seg[0]) changed = true;
                seg[0] = v;
                return seg.join(' ');
            });
            if (changed) {
                img.setAttribute('data-v6-orig-srcset', ss);
                img.setAttribute('srcset', parts.join(', '));
            }
        }
        if (!changed) return;
        img.setAttribute('data-v6-watch', '1');
        trackLoad(img);
    }

    function fixAll(root) {
        if (!active || !root || !root.querySelectorAll) return;
        var imgs = root.querySelectorAll('img');
        for (var i = 0; i < imgs.length; i++) fixImg(imgs[i]);
        var srcs = root.querySelectorAll('source[srcset]');
        for (var j = 0; j < srcs.length; j++) {
            var el = srcs[j];
            if (el.getAttribute('data-v6-orig-srcset') !== null) continue;
            var orig = el.getAttribute('srcset');
            var joined = orig.split(',').map(function (part) {
                var seg = part.trim().split(/\s+/);
                seg[0] = toV6(seg[0]);
                return seg.join(' ');
            }).join(', ');
            if (joined !== orig) {
                el.setAttribute('data-v6-orig-srcset', orig);
                el.setAttribute('srcset', joined);
            }
        }
    }

    function deactivate() {
        active = false;
        fails = 0;
        document.documentElement.removeAttribute('data-ipv6');
        try { sessionStorage.setItem(KEY, '0'); } catch (e) {}
        if (mo) {
            try { mo.disconnect(); } catch (e) {}
            mo = null;
        }
        var imgs = document.querySelectorAll('img[data-v6-watch]');
        for (var i = 0; i < imgs.length; i++) fallback(imgs[i]);
        var srcs = document.querySelectorAll('source[data-v6-orig-srcset]');
        for (var j = 0; j < srcs.length; j++) {
            var el = srcs[j];
            el.setAttribute('srcset', el.getAttribute('data-v6-orig-srcset'));
            el.removeAttribute('data-v6-orig-srcset');
        }
    }

    function activate() {
        active = true;
        document.documentElement.setAttribute('data-ipv6', '1');
        fixAll(document);
        if (!window.MutationObserver) return;
        mo = new MutationObserver(function (list) {
            if (marking || !active) return;
            marking = true;
            try {
                for (var i = 0; i < list.length; i++) {
                    var nodes = list[i].addedNodes;
                    for (var k = 0; k < nodes.length; k++) {
                        var nd = nodes[k];
                        if (nd.nodeType !== 1) continue;
                        if (nd.tagName === 'IMG') fixImg(nd);
                        fixAll(nd);
                    }
                }
            } finally {
                marking = false;
            }
        });
        mo.observe(document.documentElement, { childList: true, subtree: true });
    }

    // 图片加载失败（404/连接被拒/中途掉线）时静默回退
    document.addEventListener('error', function (e) {
        var t = e.target;
        if (!active || !t || t.tagName !== 'IMG') return;
        if (!isV6(t.getAttribute('src'))) return;
        fallback(t);
    }, true);

    var cached = null;
    try { cached = sessionStorage.getItem(KEY); } catch (e) {}
    if (cached === '1') {
        activate();
        // 同一会话里网络可能已经变了（比如切了 Wi-Fi），后台再确认一次，失败就整体回退
        var c2 = window.AbortController ? new AbortController() : null;
        var t2 = setTimeout(function () { if (c2) c2.abort(); }, 2500);
        fetch(V6_BASE + '/healthz?t=' + Date.now(), {
            cache: 'no-store',
            mode: 'cors',
            signal: c2 ? c2.signal : undefined
        }).then(function (r) {
            clearTimeout(t2);
            if (!r || !r.ok) deactivate();
        }).catch(function () {
            clearTimeout(t2);
            deactivate();
        });
        return;
    }
    if (cached === '0') return;

    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 1500);
    fetch(V6_BASE + '/healthz?t=' + Date.now(), {
        cache: 'no-store',
        mode: 'cors',
        signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
        clearTimeout(timer);
        var ok = !!r && r.ok;
        try { sessionStorage.setItem(KEY, ok ? '1' : '0'); } catch (e) {}
        if (ok) activate();
    }).catch(function () {
        clearTimeout(timer);
        try { sessionStorage.setItem(KEY, '0'); } catch (e) {}
    });
})();
