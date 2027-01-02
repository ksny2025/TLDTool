/* ===== 后端入口 =====
   znine.fun（GitHub Pages）上的页面直接通过 HTTPS 调用本机隧道后端；
   本地直接打开（18080）时保持原来的相对路径。
   后端连不上时，各模块自动回退到仓库里的静态 data/*.json。 */
(function () {
    var host = (location.hostname || '').toLowerCase();
    var remote = (host === 'znine.fun' || host === 'www.znine.fun' || host === 'ksny2025.github.io');
    var PRIMARY = 'https://api.znine.fun:54037';
    // 备用入口留了位置，但 v6.znine.fun:18081 现在指向的不是本站后端（返回 404、无 CORS 头），
    // 先置空，等那边配好再把地址填进来
    var BACKUP = '';
    window.__API_BASE = remote ? PRIMARY : '';
    window.__API_BACKUP = remote ? BACKUP : '';
    if (!window.__API_BASE) return;
    window.__apiUrl = function (u) {
        if (typeof u !== 'string' || !u) return u;
        if (u.charAt(0) === '/' && u.charAt(1) !== '/') return window.__API_BASE + u;
        return u;
    };
    var origFetch = window.fetch;
    if (!origFetch) return;
    window.fetch = function (input, init) {
        if (typeof input === 'string') input = window.__apiUrl(input);
        if (typeof input !== 'string') return origFetch.call(this, input, init);
        if (!BACKUP || input.indexOf(PRIMARY) !== 0) return origFetch.call(this, input, init);
        var backupUrl = BACKUP + input.slice(PRIMARY.length);
        return origFetch.call(this, input, init).then(function (r) {
            // 网关级别的失败才换备用入口，业务错误（401/403/404）原样返回
            if (r && (r.status === 502 || r.status === 503 || r.status === 504)) return origFetch(backupUrl, init);
            return r;
        }).catch(function () {
            return origFetch(backupUrl, init);
        });
    };
    // 后端图片加载失败时回退到 GitHub 静态图（捕获阶段委托，动态渲染的卡片也生效）
    document.addEventListener('error', function (e) {
        var t = e.target;
        if (!t || t.tagName !== 'IMG' || !t.getAttribute) return;
        if (t.getAttribute('data-fb')) {
            var fb = t.getAttribute('data-fb');
            t.removeAttribute('data-fb');
            t.src = fb;
        } else {
            // 没有备用图时直接隐藏破图，避免 alt 文字撑坏卡片布局
            t.style.display = 'none';
        }
    }, true);
})();

/* IPv6 直连下载：v6.znine.fun 仅有 AAAA 记录；按钮默认展示，连不上时点击给出提示 */
(function () {
    if (!window.__API_BASE || !window.fetch) return;
    var BASE = 'https://v6.znine.fun:18081';
    var state = 'probing';
    var waiters = [];
    window.__ipv6Base = BASE;
    window.__ipv6Ok = false;
    window.__onIpv6Status = function (cb) {
        if (typeof cb !== 'function') return;
        if (state !== 'probing') { cb(state === 'ok'); return; }
        waiters.push(cb);
    };
    window.__checkIpv6 = function (cb) {
        var ac = null;
        try { ac = window.AbortController ? new AbortController() : null; } catch (e) { ac = null; }
        var timer = setTimeout(function () { if (ac) { try { ac.abort(); } catch (e) {} } }, 4000);
        window.fetch(BASE + '/healthz?t=' + Date.now(), { cache: 'no-store', signal: ac ? ac.signal : undefined })
            .then(function (r) { return !!r.ok; })
            .catch(function () { return false; })
            .then(function (ok) {
                clearTimeout(timer);
                window.__ipv6Ok = ok;
                cb(ok);
            });
    };
    function settle(ok) {
        state = ok ? 'ok' : 'fail';
        window.__ipv6Ok = ok;
        waiters.forEach(function (fn) { fn(ok); });
        waiters = [];
    }
    window.__checkIpv6(function (ok) {
        if (ok) { settle(true); return; }
        // 首次失败后再试一次，避免网络刚就绪时误判
        setTimeout(function () { window.__checkIpv6(settle); }, 800);
    });
})();

/* ===== 后端在线状态探测 =====
   直链下载优先走后端隧道（速度稳定），隧道连不上时自动回退到 GitHub 仓库里的同名静态文件，
   保证离线（后端掉线）时下载依然可用。 */
(function () {
    window.__backendOnline = !window.__API_BASE; // 本地直接访问（18080）时本身就是后端
    window.__backendChecked = !window.__API_BASE;
    var cbs = [];
    window.__onBackendStatus = function (cb) {
        if (typeof cb !== 'function') return;
        if (window.__backendChecked) { cb(window.__backendOnline); return; }
        cbs.push(cb);
    };
    if (!window.__API_BASE) return;

    function finish(ok) {
        if (window.__backendChecked) return;
        window.__backendChecked = true;
        window.__backendOnline = ok;
        cbs.forEach(function (cb) { try { cb(ok); } catch (e) {} });
        cbs.length = 0;
    }
    var timer = setTimeout(function () { finish(false); }, 3000);
    var opt = { cache: 'no-store', credentials: 'omit' };
    if (window.AbortController) {
        var ac = new AbortController();
        opt.signal = ac.signal;
        setTimeout(function () { try { ac.abort(); } catch (e) {} }, 3000);
    }
    fetch(window.__API_BASE + '/api/config', opt).then(function (r) {
        clearTimeout(timer);
        finish(!!(r && r.ok));
    }).catch(function () {
        clearTimeout(timer);
        finish(false);
    });
})();

(function() {
    var bgLayer = document.createElement('div');
    bgLayer.className = 'aurora-bg';
    bgLayer.innerHTML =
        '<div class="aurora-orb orb-1"></div>' +
        '<div class="aurora-orb orb-2"></div>' +
        '<div class="aurora-orb orb-3"></div>';
    document.body.appendChild(bgLayer);

    var gridLayer = document.createElement('div');
    gridLayer.className = 'grid-overlay';
    document.body.appendChild(gridLayer);

    var isTouch = window.matchMedia('(hover: none)').matches;

    var navItems = document.querySelectorAll('.nav-item');
    var slider = document.getElementById('navSlider');
    var pages = {
        home: document.getElementById('home-page'),
        download: document.getElementById('download-page'),
        announcement: document.getElementById('announcement-page'),
        chat: document.getElementById('chat-page'),
        profile: document.getElementById('profile-page'),
        about: document.getElementById('about-page')
    };

    function updateSliderPosition(activeBtn) {
        if (!slider || !activeBtn) return;
        slider.style.left = (activeBtn.offsetLeft - 5) + 'px';
        slider.style.width = (activeBtn.offsetWidth + 10) + 'px';
    }

    function revealInPage(pageEl) {
        if (!pageEl) return;
        var items = pageEl.querySelectorAll('.reveal');
        items.forEach(function(el, i) {
            el.classList.remove('in-view');
        });
        requestAnimationFrame(function() {
            items.forEach(function(el, i) {
                setTimeout(function() {
                    el.classList.add('in-view');
                }, 60 + i * 55);
            });
        });
    }

    function switchPage(pageId, clickedBtn) {
        if (pageId !== 'profile' && typeof closeProfileManage === 'function') closeProfileManage();
        for (var key in pages) {
            if (pages[key]) pages[key].classList.remove('active-page');
        }
        var targetPage = pages[pageId];
        if (targetPage) {
            targetPage.style.animation = 'none';
            targetPage.offsetHeight;
            targetPage.classList.add('active-page');
            revealInPage(targetPage);
        }
        navItems.forEach(function(btn) {
            btn.classList.remove('active');
        });
        if (clickedBtn) clickedBtn.classList.add('active');
        updateSliderPosition(clickedBtn);
        var main = document.querySelector('.main-content');
        if (main) main.scrollTo({ top: 0, behavior: 'smooth' });
    }

    navItems.forEach(function(btn) {
        // 拆分页面后导航是 <a> 链接，直接跳转即可，不再做单页切换
        if (btn.tagName === 'A' || btn.hasAttribute('href')) return;
        btn.addEventListener('click', function(e) {
            var pageTarget = btn.getAttribute('data-page');
            if (pageTarget && pages[pageTarget]) {
                switchPage(pageTarget, btn);
            }
        });
    });

    var initialActive = document.querySelector('.nav-item.active');
    if (initialActive) updateSliderPosition(initialActive);
    window.addEventListener('resize', function() {
        var currentActive = document.querySelector('.nav-item.active');
        if (currentActive) updateSliderPosition(currentActive);
    });

    var subElem = document.querySelector('#home-page .home-sub');
    if (subElem) {
        var originalSub = subElem.innerText;
        var _T = function(s) { return window.T ? window.T(s) : s; };
        setTimeout(function() {
            subElem.innerText = _T('长途旅行小助手（他能为你的长途旅行添加模组！）');
            subElem.classList.add('fade-in');
            setTimeout(function() { subElem.classList.remove('fade-in'); }, 700);
        }, 600);
        setTimeout(function() {
            subElem.innerText = _T(originalSub);
            subElem.classList.add('fade-in');
            setTimeout(function() { subElem.classList.remove('fade-in'); }, 700);
        }, 6200);
        setTimeout(function() {
            subElem.innerText = _T('模组加载 | 助手工具 ');
            subElem.classList.add('fade-in');
            setTimeout(function() { subElem.classList.remove('fade-in'); }, 700);
        }, 9800);
    }

    // 卡片封面不再单独弹原图，点哪都进详情页（见 handleAreaClick）

    var announcementItems = document.querySelectorAll('.announcement-item');
    announcementItems.forEach(function(item, idx) {
        item.classList.add('reveal');
        item.style.transitionDelay = idx * 70 + 'ms';
    });

    if (typeof IntersectionObserver !== 'undefined') {
        var io = new IntersectionObserver(function(entries) {
            entries.forEach(function(entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in-view');
                    entry.target.style.transitionDelay = '';
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, root: document.querySelector('.main-content') });
        document.querySelectorAll('.reveal').forEach(function(el) {
            io.observe(el);
        });
    } else {
        document.querySelectorAll('.reveal').forEach(function(el) {
            el.classList.add('in-view');
        });
    }

    // 卡片动效已去除鼠标倾斜/光圈，仅保留静态样式
    function bindTilt(card) {}

    window.__bindCardFx = function(scope) {
        var root = scope || document;
        var allCards = root.querySelectorAll('.software-card');
        if (typeof IntersectionObserver !== 'undefined') {
            if (!window.__cardObserver) {
                window.__cardObserver = new IntersectionObserver(function(entries) {
                    entries.forEach(function(entry) {
                        if (entry.isIntersecting) {
                            entry.target.style.transform = '';
                            entry.target.classList.remove('rising');
                            entry.target.offsetHeight;
                            entry.target.classList.add('rising');
                        } else {
                            entry.target.style.transform = '';
                            entry.target.classList.remove('rising');
                        }
                    });
                }, { threshold: 0.15, root: document.querySelector('.main-content') });
            }
            allCards.forEach(function(card) {
                if (card.dataset.fxBound) return;
                card.dataset.fxBound = '1';
                window.__cardObserver.observe(card);
                if (!isTouch) bindTilt(card);
            });
        } else {
            allCards.forEach(function(card) {
                if (!card.classList.contains('rising')) card.classList.add('rising');
            });
        }
    };

    window.__bindCardFx(document);

    var initialPage = document.querySelector('.page-view.active-page');
    if (initialPage) revealInPage(initialPage);
})();

(function() {
    var authPane = document.getElementById('authPane');
    var chatPane = document.getElementById('chatPane');
    if (!authPane || !chatPane) return;
    // 聊天板块暂时隐藏，保留代码以后可恢复
    var CHAT_ENABLED = false;

    var loginTab = document.getElementById('loginTab');
    var registerTab = document.getElementById('registerTab');
    var loginForm = document.getElementById('loginForm');
    var registerForm = document.getElementById('registerForm');
    var resetForm = document.getElementById('resetForm');
    var authError = document.getElementById('authError');
    var chatMessages = document.getElementById('chatMessages');
    var chatForm = document.getElementById('chatForm');
    var chatInput = document.getElementById('chatInput');
    var logoutBtn = document.getElementById('logoutBtn');
    var forgotLink = document.getElementById('forgotLink');
    var backToLogin = document.getElementById('backToLogin');
    var regCodeRow = document.getElementById('regCodeRow');
    var regCodeBtn = document.getElementById('regCodeBtn');
    var resetCodeBtn = document.getElementById('resetCodeBtn');

    var lastId = 0;
    var pollTimer = null;

    function getToken() {
        return localStorage.getItem('chat_token') || '';
    }

    function isAdmin() {
        return localStorage.getItem('chat_admin') === '1';
    }

    function forumLogin() {
        location.href = 'login.html?next=chat.html';
    }

    function updateForumAuthUI() {
        var logged = !!getToken();
        if (logoutBtn) logoutBtn.style.display = logged ? '' : 'none';
        if (forumLoginBtn) forumLoginBtn.style.display = logged ? 'none' : '';
        if (forumGuestBar) forumGuestBar.style.display = logged ? 'none' : '';
        if (annForm) annForm.style.display = (logged && isAdmin()) ? 'flex' : 'none';
        if (!logged && postForm) postForm.style.display = 'none';
    }

    function setAuthVisible(showAuth) {
        // 未登录也可以看论坛（游客只读）；showAuth=true 表示游客模式
        authPane.style.display = 'none';
        chatPane.style.display = 'flex';
        if (!showAuth && CHAT_ENABLED) startPolling();
        else stopPolling();
        updateForumAuthUI();
        activateForum();
    }

    function showError(msg) {
        authError.textContent = msg || '';
    }

    function apiPost(path, data) {
        return fetch(path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(function(res) { return res.json(); });
    }

    fetch('/api/config').then(function(res) { return res.json(); }).then(function(res) {
        if (res.ok && res.email_enabled) {
            regCodeRow.style.display = '';
            forgotLink.style.display = '';
        } else {
            regCodeRow.style.display = 'none';
            forgotLink.style.display = 'none';
        }
    }).catch(function() {});

    function showLoginForm() {
        loginForm.style.display = '';
        registerForm.style.display = 'none';
        resetForm.style.display = 'none';
        loginTab.classList.add('active');
        registerTab.classList.remove('active');
        showError('');
    }

    loginTab.addEventListener('click', showLoginForm);

    registerTab.addEventListener('click', function() {
        registerTab.classList.add('active');
        loginTab.classList.remove('active');
        registerForm.style.display = '';
        loginForm.style.display = 'none';
        resetForm.style.display = 'none';
        showError('');
    });

    forgotLink.addEventListener('click', function() {
        resetForm.style.display = '';
        loginForm.style.display = 'none';
        registerForm.style.display = 'none';
        showError('');
    });

    backToLogin.addEventListener('click', showLoginForm);

    function bindCodeBtn(btn, emailInputId, purpose) {
        btn.addEventListener('click', function() {
            var email = document.getElementById(emailInputId).value.trim();
            if (!email) {
                showError('请先填写邮箱');
                return;
            }
            showError('');
            btn.disabled = true;
            apiPost('/api/send_code', { email: email, purpose: purpose }).then(function(res) {
                if (res.ok) {
                    var n = 60;
                    btn.textContent = n + '秒后重发';
                    var timer = setInterval(function() {
                        n--;
                        if (n <= 0) {
                            clearInterval(timer);
                            btn.disabled = false;
                            btn.textContent = '获取验证码';
                        } else {
                            btn.textContent = n + '秒后重发';
                        }
                    }, 1000);
                } else {
                    btn.disabled = false;
                    showError(res.error || '发送失败');
                }
            }).catch(function() {
                btn.disabled = false;
                showError('无法连接服务器');
            });
        });
    }

    bindCodeBtn(regCodeBtn, 'regEmail', 'register');
    bindCodeBtn(resetCodeBtn, 'resetEmail', 'reset');

    function bindEmailCheck(inputId, hintId, allow) {
        var input = document.getElementById(inputId);
        var hint = document.getElementById(hintId);
        if (!input || !hint) return;
        input.addEventListener('input', function() {
            var v = input.value.trim();
            var bad = v.length > 0 && !(allow && allow.indexOf(v) !== -1) && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
            hint.classList.toggle('show', bad);
            input.classList.toggle('input-error', bad);
        });
    }

    bindEmailCheck('loginEmail', 'loginEmailHint', ['BENBAIJIE']);
    bindEmailCheck('regEmail', 'regEmailHint');
    bindEmailCheck('resetEmail', 'resetEmailHint');

    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        showError('');
        apiPost('/api/login', {
            email: document.getElementById('loginEmail').value,
            password: document.getElementById('loginPassword').value
        }).then(function(res) {
            if (res.ok) {
                localStorage.setItem('chat_token', res.token);
                localStorage.setItem('chat_username', res.username);
                localStorage.setItem('chat_admin', res.is_admin ? '1' : '0');
                enterChat(res.username);
            } else {
                showError(res.error || '登录失败');
            }
        }).catch(function() {
            showError('无法连接服务器');
        });
    });

    registerForm.addEventListener('submit', function(e) {
        e.preventDefault();
        showError('');
        apiPost('/api/register', {
            username: document.getElementById('regUsername').value,
            email: document.getElementById('regEmail').value,
            password: document.getElementById('regPassword').value,
            code: document.getElementById('regCode').value
        }).then(function(res) {
            if (res.ok) {
                localStorage.setItem('chat_token', res.token);
                localStorage.setItem('chat_username', res.username);
                localStorage.setItem('chat_admin', res.is_admin ? '1' : '0');
                enterChat(res.username);
            } else {
                showError(res.error || '注册失败');
            }
        }).catch(function() {
            showError('无法连接服务器');
        });
    });

    resetForm.addEventListener('submit', function(e) {
        e.preventDefault();
        showError('');
        apiPost('/api/reset_password', {
            email: document.getElementById('resetEmail').value,
            code: document.getElementById('resetCode').value,
            password: document.getElementById('resetPassword').value
        }).then(function(res) {
            if (res.ok) {
                showLoginForm();
                authError.style.color = '#7be3a8';
                showError('密码已重置，请用新密码登录');
                setTimeout(function() { authError.style.color = ''; }, 3000);
            } else {
                showError(res.error || '重置失败');
            }
        }).catch(function() {
            showError('无法连接服务器');
        });
    });

    logoutBtn.addEventListener('click', function() {
        apiPost('/api/logout', { token: getToken() });
        localStorage.removeItem('chat_token');
        localStorage.removeItem('chat_username');
        localStorage.removeItem('chat_admin');
        localStorage.removeItem('chat_avatar');
        setAuthVisible(true);
        window.dispatchEvent(new Event('authchange'));
    });

    function enterChat(username) {
        window.dispatchEvent(new Event('authchange'));
        setAuthVisible(false);
        if (CHAT_ENABLED) {
            lastId = 0;
            chatMessages.innerHTML = '';
            loadMessages();
        }
    }

    function escapeHtml(str) {
        return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function avatarHtml(url, name) {
        if (url) return '<img class="avatar" src="' + (window.__apiUrl ? window.__apiUrl(url) : url) + '" alt="">';
        return '<span class="avatar avatar-letter">' + escapeHtml((name || '?').charAt(0).toUpperCase()) + '</span>';
    }

    function formatTime(ts) {
        var d = new Date(ts * 1000);
        function pad(n) { return n < 10 ? '0' + n : '' + n; }
        return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    function isNearBottom() {
        return chatMessages.scrollHeight - chatMessages.scrollTop - chatMessages.clientHeight < 80;
    }

    function renderMessages(list) {
        var myName = localStorage.getItem('chat_username') || '';
        var stick = isNearBottom() || lastId === 0;
        var empty = chatMessages.querySelector('.chat-empty');
        if (empty) empty.remove();
        list.forEach(function(m) {
            if (chatMessages.querySelector('[data-id="' + m.id + '"]')) {
                lastId = Math.max(lastId, m.id);
                return;
            }
            var item = document.createElement('div');
            item.className = 'chat-msg' + (m.username === myName ? ' mine' : '');
            item.setAttribute('data-id', m.id);
            var meta = '<div class="chat-msg-meta">' + avatarHtml(m.avatar, m.username) + '<span class="chat-msg-name">' + escapeHtml(m.username) + '</span>';
            if (m.admin) meta += '<span class="admin-badge">管理员</span>';
            meta += ' · ' + formatTime(m.time);
            if (isAdmin()) meta += ' <button type="button" class="chat-del" data-del="' + m.id + '" title="删除">✕</button>';
            meta += '</div>';
            item.innerHTML = meta + '<div class="chat-msg-bubble">' + escapeHtml(m.content) + '</div>';
            chatMessages.appendChild(item);
            lastId = Math.max(lastId, m.id);
        });
        if (stick) chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    chatMessages.addEventListener('click', function(e) {
        var btn = e.target.closest('.chat-del');
        if (!btn) return;
        var id = btn.getAttribute('data-del');
        apiPost('/api/delete_message', { token: getToken(), id: id }).then(function(res) {
            if (res.ok) {
                var item = chatMessages.querySelector('[data-id="' + id + '"]');
                if (item) item.remove();
            }
        }).catch(function() {});
    });

    function loadMessages() {
        fetch('/api/messages?after=' + lastId)
            .then(function(res) { return res.json(); })
            .then(function(res) {
                if (res.ok) {
                    if (lastId === 0 && res.messages.length === 0) {
                        chatMessages.innerHTML = '<div class="chat-empty">还没有消息，来发第一条吧！</div>';
                    } else {
                        renderMessages(res.messages);
                    }
                }
            })
            .catch(function() {});
    }

    function startPolling() {
        stopPolling();
        pollTimer = setInterval(function() {
            var page = document.getElementById('chat-page');
            if (page && page.classList.contains('active-page')) {
                loadMessages();
            }
        }, 3000);
    }

    function stopPolling() {
        if (pollTimer) {
            clearInterval(pollTimer);
            pollTimer = null;
        }
    }

    chatForm.addEventListener('submit', function(e) {
        e.preventDefault();
        var content = chatInput.value.trim();
        if (!content) return;
        chatInput.value = '';
        apiPost('/api/messages', { token: getToken(), content: content })
            .then(function(res) {
                if (res.ok && res.message) {
                    renderMessages([res.message]);
                } else if (!res.ok && res.error) {
                    localStorage.removeItem('chat_token');
                    localStorage.removeItem('chat_username');
                    localStorage.removeItem('chat_admin');
        localStorage.removeItem('chat_avatar');
                    setAuthVisible(true);
                    showError(res.error);
                }
            })
            .catch(function() {});
        chatInput.focus();
    });

    function authHeaders() {
        return { 'Authorization': 'Bearer ' + getToken() };
    }

    var tabChat = document.getElementById('tabChat');
    var tabForum = document.getElementById('tabForum');
    var chatView = document.getElementById('chatView');
    var forumView = document.getElementById('forumView');
    var forumList = document.getElementById('forumList');
    var forumSearch = document.getElementById('forumSearch');
    var postForm = document.getElementById('postForm');
    var postDetail = document.getElementById('postDetail');
    var newPostBtn = document.getElementById('newPostBtn');
    var forumLoginBtn = document.getElementById('forumLoginBtn');
    var forumGuestBar = document.getElementById('forumGuestBar');
    var forumGuestLoginBtn = document.getElementById('forumGuestLoginBtn');
    var postsCache = [];

    if (forumLoginBtn) forumLoginBtn.addEventListener('click', forumLogin);
    if (forumGuestLoginBtn) forumGuestLoginBtn.addEventListener('click', forumLogin);

    newPostBtn.addEventListener('click', function() {
        if (!getToken()) { forumLogin(); return; }
        postForm.style.display = postForm.style.display === 'none' ? 'flex' : 'none';
    });

    document.getElementById('cancelPostBtn').addEventListener('click', function() {
        postForm.style.display = 'none';
    });

    function activateForum() {
        if (tabForum) tabForum.classList.add('active');
        if (tabChat) tabChat.classList.remove('active');
        if (chatView) chatView.style.display = 'none';
        if (forumView) forumView.style.display = '';
        if (forumList) loadPosts();
    }

    if (CHAT_ENABLED) {
        tabChat.addEventListener('click', function() {
            tabChat.classList.add('active');
            tabForum.classList.remove('active');
            chatView.style.display = '';
            forumView.style.display = 'none';
        });
    }

    tabForum.addEventListener('click', function() {
        tabForum.classList.add('active');
        tabChat.classList.remove('active');
        forumView.style.display = '';
        chatView.style.display = 'none';
        backToList();
        loadPosts();
    });

    var searchTimer = null;
    forumSearch.addEventListener('input', function() {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(loadPosts, 400);
    });

    function loadPosts(reopenId) {
        var q = forumSearch.value.trim();
        fetch('/api/posts?q=' + encodeURIComponent(q), { headers: authHeaders() })
            .then(function(res) { return res.json(); })
            .then(function(res) {
                if (res.ok) {
                    postsCache = res.posts;
                    renderPosts(res.posts);
                    if (reopenId) openPost(reopenId);
                }
            }).catch(function() {});
    }

    function renderPosts(posts) {
        if (!posts.length) {
            forumList.innerHTML = '<div class="forum-empty">' + T('没有找到相关帖子') + '</div>';
            return;
        }
        forumList.innerHTML = posts.map(function(p) {
            var t = tagsHtml(p.tags);
            return '<div class="post-row" data-id="' + p.id + '">' +
                '<span class="post-row-icon">📄</span>' +
                '<span class="post-row-title">' + escapeHtml(p.title) + '</span>' +
                '<span class="post-row-tags">' + t + '</span>' +
                '<span class="post-row-counts">❤ ' + p.likes + T(' · 回复 ') + p.replies.length + '</span>' +
                '<span class="post-row-meta">' + formatTime(p.time) + ' · ' + escapeHtml(p.username) + '</span>' +
                '</div>';
        }).join('');
        forumList.querySelectorAll('.tag-chip').forEach(function(el) { el.addEventListener('click', tagClick); });
    }

    function openPost(id) {
        var p = postsCache.find(function(x) { return x.id === id; });
        if (!p) return;
        var h = '<button type="button" class="f-btn f-back" id="backToList">' + T('← 返回列表') + '</button>';
        h += '<div class="post" data-id="' + p.id + '">';
        h += '<div class="post-head">' + avatarHtml(p.avatar, p.username) + '<span class="post-name">' + escapeHtml(p.username) + '</span>';
        h += '<span class="post-followers">' + p.followers + T(' 粉丝') + '</span>';
        if (!p.is_own) h += '<button type="button" class="f-btn f-follow' + (p.following ? ' following' : '') + '" data-user="' + escapeHtml(p.username) + '">' + (p.following ? T('已关注') : T('+ 关注')) + '</button>';
        h += '<span class="post-time">' + formatTime(p.time) + '</span></div>';
        h += '<div class="post-title">' + escapeHtml(p.title) + '</div>';
        if (p.tags && p.tags.length) h += '<div class="post-tags">' + tagsHtml(p.tags) + '</div>';
        h += '<div class="post-content">' + escapeHtml(p.content) + '</div>';
        h += '<div class="post-actions">';
        h += '<button type="button" class="f-btn f-like' + (p.liked ? ' liked' : '') + '">' + (p.liked ? '❤' : '♡') + ' ' + p.likes + '</button>';
        h += '<span class="post-followers">' + p.replies.length + T(' 条回复') + '</span>';
        if (p.can_del) h += '<button type="button" class="f-btn f-del">' + T('删除') + '</button>';
        h += '</div>';
        h += '<div class="post-replies">';
        p.replies.forEach(function(r) {
            h += '<div class="reply"><div class="reply-head">' + avatarHtml(r.avatar, r.username) + '<span class="reply-name">' + escapeHtml(r.username) + '</span><span>' + formatTime(r.time) + '</span></div><div class="reply-content">' + escapeHtml(r.content) + '</div></div>';
        });
        if (getToken()) {
            h += '<form class="reply-form"><input type="text" placeholder="' + T('写下你的回复...') + '" maxlength="500" required><button type="submit" class="f-btn">' + T('回复') + '</button></form>';
        } else {
            h += '<div class="reply-login-tip">' + T('登录后即可评论') + '，<button type="button" class="f-btn reply-login-btn">' + T('去登录') + '</button></div>';
        }
        h += '</div></div>';
        forumList.style.display = 'none';
        postForm.style.display = 'none';
        postDetail.innerHTML = h;
        postDetail.style.display = '';
        postDetail.querySelectorAll('.tag-chip').forEach(function(el) { el.addEventListener('click', tagClick); });
    }

    function backToList() {
        postDetail.style.display = 'none';
        postDetail.innerHTML = '';
        forumList.style.display = '';
    }

    function tagsHtml(tags) {
        if (!tags || !tags.length) return '';
        return tags.map(function(t) {
            return '<span class="tag-chip" data-tag="' + escapeHtml(t) + '">#' + escapeHtml(t) + '</span>';
        }).join('');
    }

    // 聊天室 已隐藏
    function tagClick(e) {
        var chip = e.target.closest('.tag-chip');
        if (!chip) return;
        e.stopPropagation();
        forumSearch.value = chip.getAttribute('data-tag');
        backToList();
        loadPosts();
    }

    postForm.addEventListener('submit', function(e) {
        e.preventDefault();
        if (!getToken()) { forumLogin(); return; }
        apiPost('/api/posts', {
            token: getToken(),
            title: document.getElementById('postTitle').value,
            content: document.getElementById('postContent').value,
            tags: document.getElementById('postTags').value
        }).then(function(res) {
            if (res.ok) {
                postForm.reset();
                postForm.style.display = 'none';
                loadPosts();
            }
        }).catch(function() {});
    });

    forumView.addEventListener('click', function(e) {
        if (e.target.closest('#backToList')) {
            backToList();
            return;
        }
        if (e.target.closest('.reply-login-btn')) {
            forumLogin();
            return;
        }
        var postEl = e.target.closest('.post');
        if (postEl) {
            var id = postEl.getAttribute('data-id');
            var likeBtn = e.target.closest('.f-like');
            if (likeBtn) {
                if (!getToken()) { forumLogin(); return; }
                apiPost('/api/post_like', { token: getToken(), id: id }).then(function(res) {
                    if (res.ok) {
                        likeBtn.classList.toggle('liked', res.liked);
                        likeBtn.textContent = (res.liked ? '❤ ' : '♡ ') + res.likes;
                    }
                }).catch(function() {});
                return;
            }
            var followBtn = e.target.closest('.f-follow');
            if (followBtn) {
                if (!getToken()) { forumLogin(); return; }
                apiPost('/api/follow', { token: getToken(), username: followBtn.getAttribute('data-user') }).then(function(res) {
                    if (res.ok) {
                        followBtn.classList.toggle('following', res.following);
                        followBtn.textContent = res.following ? '已关注' : '+ 关注';
                        var f = postEl.querySelector('.post-followers');
                        if (f) f.textContent = res.followers + ' 粉丝';
                    }
                }).catch(function() {});
                return;
            }
            var delBtn = e.target.closest('.f-del');
            if (delBtn) {
                if (!getToken()) { forumLogin(); return; }
                apiPost('/api/post_delete', { token: getToken(), id: id }).then(function(res) {
                    if (res.ok) {
                        backToList();
                        loadPosts();
                    }
                }).catch(function() {});
                return;
            }
            return;
        }
        var row = e.target.closest('.post-row');
        if (row) openPost(row.getAttribute('data-id'));
    });

    forumView.addEventListener('submit', function(e) {
        var form = e.target.closest('.reply-form');
        if (!form) return;
        e.preventDefault();
        if (!getToken()) { forumLogin(); return; }
        var postEl = form.closest('.post');
        var input = form.querySelector('input');
        var content = input.value.trim();
        if (!content) return;
        var pid = postEl.getAttribute('data-id');
        apiPost('/api/post_reply', { token: getToken(), id: pid, content: content }).then(function(res) {
            if (res.ok) loadPosts(pid);
        }).catch(function() {});
    });

    var annList = document.getElementById('annList');
    var annForm = document.getElementById('annForm');
    var annError = document.getElementById('annError');

    function formatDate(ts) {
        var d = new Date(ts * 1000);
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    var annsCache = [];
    var editingAnnId = null;

    function loadAnnouncements() {
        if (!annList) return;
        function renderAnns(announcements) {
            annsCache = announcements;
            annList.innerHTML = announcements.map(function(a) {
                var h = '<div class="announcement-item">';
                h += '<div class="announcement-title">' + escapeHtml(a.title) + '</div>';
                h += '<div class="announcement-meta"><span>' + T('日期 ') + formatDate(a.time) + '</span><span>' + T('作者 ') + escapeHtml(a.author) + '</span></div>';
                h += '<div class="announcement-content">' + escapeHtml(a.content) + '</div>';
                if (isAdmin()) h += '<div class="compose-btns ann-btns"><button type="button" class="f-btn ann-edit" data-id="' + a.id + '">' + T('编辑') + '</button><button type="button" class="f-btn ann-del" data-id="' + a.id + '">' + T('删除') + '</button></div>';
                return h + '</div>';
            }).join('');
            if (window.__applyLangText) window.__applyLangText(annList);
        }
        fetch('/api/announcements').then(function(res) { return res.json(); }).then(function(res) {
            if (res && res.ok) { renderAnns(res.announcements); return; }
            throw new Error('no api');
        }).catch(function() {
            fetch('data/announcements.json').then(function(res) { return res.json(); }).then(function(arr) {
                renderAnns(arr);
            }).catch(function() {});
        });
    }

    if (annForm) annForm.addEventListener('submit', function(e) {
        e.preventDefault();
        annError.textContent = '';
        var payload = {
            token: getToken(),
            title: document.getElementById('annTitle').value,
            content: document.getElementById('annContent').value
        };
        var url = '/api/announcement';
        if (editingAnnId) {
            url = '/api/announcement_edit';
            payload.id = editingAnnId;
        }
        apiPost(url, payload).then(function(res) {
            if (res.ok) {
                annForm.reset();
                editingAnnId = null;
                annForm.querySelector('.f-btn.primary').textContent = T('发布公告');
                loadAnnouncements();
            } else {
                annError.textContent = res.error || '发布失败';
            }
        }).catch(function() { annError.textContent = '无法连接服务器'; });
    });

    if (annList) annList.addEventListener('click', function(e) {
        var edit = e.target.closest('.ann-edit');
        if (edit) {
            var a = annsCache.find(function(x) { return x.id === edit.getAttribute('data-id'); });
            if (a) {
                editingAnnId = a.id;
                document.getElementById('annTitle').value = a.title;
                document.getElementById('annContent').value = a.content;
                annForm.querySelector('.f-btn.primary').textContent = T('保存修改');
                annForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            return;
        }
        var del = e.target.closest('.ann-del');
        if (!del) return;
        apiPost('/api/announcement_delete', { token: getToken(), id: del.getAttribute('data-id') }).then(function(res) {
            if (res.ok) loadAnnouncements();
        }).catch(function() {});
    });

    document.querySelectorAll('.nav-item').forEach(function(btn) {
        btn.addEventListener('click', function() {
            if (btn.getAttribute('data-page') === 'announcement') loadAnnouncements();
        });
    });

    window.addEventListener('langchange', function() {
        loadAnnouncements();
        if (getToken()) loadPosts();
    });

    loadAnnouncements();

    var savedToken = getToken();
    if (savedToken) {
        fetch('/api/me', { headers: { 'Authorization': 'Bearer ' + savedToken } })
            .then(function(res) { return res.json(); })
            .then(function(res) {
                if (res.ok) {
                    localStorage.setItem('chat_username', res.username);
                    localStorage.setItem('chat_admin', res.is_admin ? '1' : '0');
                    enterChat(res.username);
                } else {
                    localStorage.removeItem('chat_token');
                    localStorage.removeItem('chat_username');
                    localStorage.removeItem('chat_admin');
        localStorage.removeItem('chat_avatar');
                    window.dispatchEvent(new Event('authchange'));
                    setAuthVisible(true);
                }
            })
            .catch(function() { setAuthVisible(true); });
    } else {
        setAuthVisible(true);
    }
})();

(function() {
    // 资源库 / 首页推荐 / 我的：三个页面共用同一份资源数据
    var grid = document.getElementById('downloadGrid');
    var homeFeatured = document.getElementById('homeFeatured');
    var profileCardEl = document.getElementById('profileCard');
    if (!grid && !homeFeatured && !profileCardEl) return;
    var searchInput = document.getElementById('dlSearchInput');
    var searchClear = document.getElementById('dlSearchClear');
    var sortSelect = document.getElementById('dlSort');
    var uploadBtn = document.getElementById('dlUploadBtn');
    var uploadAdminWrap = document.getElementById('dlUploadAdmin');
    var uploadToggle = document.getElementById('dlUploadToggle');
    var uploadOpen = false;
    var loginHint = document.getElementById('dlLoginHint');
    var loginLink = document.getElementById('dlLoginLink');
    var emptyBox = document.getElementById('dlEmpty');
    var emptyReset = document.getElementById('dlEmptyReset');
    var totalLabel = document.getElementById('dlTotal');
    var dlSections = document.getElementById('dlSections');
    var dlLatestGrid = document.getElementById('dlLatestGrid');
    var dlHotGrid = document.getElementById('dlHotGrid');
    var dlAllCount = document.getElementById('dlAllCount');
    var statResources = document.getElementById('statResources');
    var viewAllBtn = document.getElementById('viewAllBtn');

    // 我的（个人中心）：收藏 / 点赞 / 上传 / 回复
    var profilePage = document.getElementById('profile-page');
    var profileCard = document.getElementById('profileCard');
    var profileManagePane = document.getElementById('profileManagePane');
    var profileListCard = document.getElementById('profileListCard');
    var profileTabs = document.getElementById('profileTabs');
    var profileGrid = document.getElementById('profileGrid');
    var profileEmpty = document.getElementById('profileEmpty');
    var profileEmptyTitle = document.getElementById('profileEmptyTitle');
    var profileEmptySub = document.getElementById('profileEmptySub');
    var profileGoLibrary = document.getElementById('profileGoLibrary');
    var profileTab = 'fav';
    var profileMe = null;
    var pmAvatar = document.getElementById('pmAvatar');
    var pmAvatarInput = document.getElementById('pmAvatarInput');
    var pmAvatarMsg = document.getElementById('pmAvatarMsg');
    var pmAccountStats = document.getElementById('pmAccountStats');
    var pmChangePwdForm = document.getElementById('pmChangePwdForm');
    var pmPwdError = document.getElementById('pmPwdError');

    var modal = document.getElementById('dlModal');
    var modalTitle = document.getElementById('dlModalTitle');
    var swError = document.getElementById('swError');
    var imgInput = document.getElementById('swImage');
    var imgPreview = document.getElementById('swImgPreview');
    var imgThumb = document.getElementById('swImgThumb');
    var imgClear = document.getElementById('swImgClear');
    var saveBtn = document.getElementById('swSaveBtn');

    var list = [];
    var downloads = {};
    var query = '';
    var sortMode = 'default';
    var editingId = null;
    var pendingImage = null; // 'KEEP' 保持原图 | 'CLEAR' 移除 | 'DATA:...' 新图 | null 无操作
    var activeCat = '全部';
    var homeCatMode = '全部';
    var homeSortMode = 'new';
    var CATS = ['游戏', '软件', '工具', 'apk', '文件', '模组', '存档', '插件', '驱动',
                '系统镜像', '办公', '影音', '图像', '开发', '安全', '教程', '长途旅行'];

    // 分区下拉：按当前分类列表重建，保留原来选中的项
    function fillCatSelect(keep) {
        var el = document.getElementById('swCat');
        if (!el) return;
        var want = keep || el.value || CATS[0];
        el.innerHTML = CATS.map(function(c) {
            return '<option value="' + esc(c) + '">' + esc(T(c)) + '</option>';
        }).join('');
        el.value = CATS.indexOf(want) !== -1 ? want : CATS[0];
        syncSwSubField();
    }

    // 分区列表以服务端为准（管理员可以自己加），接口不通时用本地默认值
    function loadCategories() {
        fetch('/api/categories').then(function(r) { return r.json(); }).then(function(res) {
            if (!res || !res.ok || !res.categories || !res.categories.length) return;
            CATS = res.categories.slice();
            fillCatSelect();
            render();
        }).catch(function() {});
    }

    var TLD_SUBS = ['模组', '存档'];
    var viewedIds = {};
    // 同一标签页内已浏览过的资源要跨页面切换保留，避免来回切页重复计数
    try { viewedIds = JSON.parse(sessionStorage.getItem('viewed_res') || '{}') || {}; } catch (e) { viewedIds = {}; }

    function num(v) { return typeof v === 'number' ? v : ((v && v.length) || 0); }
    function heat(s) {
        return (downloads[s.id] || 0) * 3 + num(s.likes) * 5 + num(s.favs) * 4 + num(s.views) + ((s.replies || []).length) * 2;
    }

    function isAdmin() { return localStorage.getItem('chat_admin') === '1'; }
    function getToken() { return localStorage.getItem('chat_token') || ''; }
    function getUsername() { return localStorage.getItem('chat_username') || ''; }
    function T(s) { return window.T ? window.T(s) : s; }
    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function updLabel(ts) {
        ts = Number(ts) || 0;
        if (!ts) return '';
        var diff = Math.max(0, Math.floor(Date.now() / 1000) - ts);
        if (diff < 120) return '刚刚更新';
        if (diff < 3600) return Math.floor(diff / 60) + ' 分钟前更新';
        if (diff < 86400) return Math.floor(diff / 3600) + ' 小时前更新';
        if (diff < 86400 * 30) return Math.floor(diff / 86400) + ' 天前更新';
        var d = new Date(ts * 1000);
        function p(n) { return (n < 10 ? '0' : '') + n; }
        return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' 更新';
    }
    function detailHref(item) {
        var v = item && (item.updated_at || item.date || '');
        return 'soft/' + encodeURIComponent(item.id) + '.html' + (v ? '?v=' + encodeURIComponent(v) : '');
    }
    function apiPost(path, data) {
        return fetch(path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(function(res) { return res.json(); });
    }
    function canManage(s) {
        return isAdmin() || (!!s.uploader && !!getUsername() && s.uploader === getUsername());
    }

    // 解析下载地址：url=直链，其余为各个网盘镜像（兼容老数据把网盘链接填在 url 里）
    function ways(s) {
        var direct = String(s.url == null ? '' : s.url).trim();
        var pan = String(s.pan == null ? '' : s.pan).trim();
        if (/feijipan\.com/i.test(direct)) {
            if (!pan) pan = direct;
            direct = '';
        }
        if (direct && !/^https?:/i.test(direct)) {
            var rel = direct.replace(/^\/+/, '');
            // 后端在线时直链走隧道，离线回退到仓库内的同名文件
            direct = (window.__API_BASE && window.__backendOnline) ? window.__API_BASE + '/' + rel : rel;
        }
        return {
            direct: direct,
            pan: pan,
            quark: String(s.quark == null ? '' : s.quark).trim(),
            pan123: String(s.pan123 == null ? '' : s.pan123).trim(),
            baidu: String(s.baidu == null ? '' : s.baidu).trim()
        };
    }

    function mirrors(s) {
        var w = ways(s);
        var out = [];
        if (w.direct) out.push({ kind: 'direct', label: '直链下载', sub: '下载速度稳定', url: w.direct });
        if (w.pan) out.push({ kind: 'pan', label: '小飞机网盘', sub: '不限速，无需登录', url: w.pan });
        if (w.quark) out.push({ kind: 'quark', label: '夸克网盘', sub: '整合全部资源', url: w.quark });
        if (w.pan123) out.push({ kind: 'pan123', label: '123 网盘', sub: '整合全部资源', url: w.pan123 });
        if (w.baidu) out.push({ kind: 'baidu', label: '百度网盘', sub: '需登录百度账号', url: w.baidu });
        return out;
    }

    // ---- 搜索 / 排序 ----
    function matches(s) {
        if (activeCat !== '全部' && (s.category || '其他') !== activeCat) return false;
        if (!query) return true;
        var hay = [s.name, s.desc, s.author, s.version, s.uploader].join(' ').toLowerCase();
        return query.toLowerCase().split(/\s+/).filter(Boolean).every(function(term) {
            return hay.indexOf(term) !== -1;
        });
    }

    function sorted(arr) {
        var out = arr.slice();
        if (sortMode === 'name') {
            out.sort(function(a, b) { return String(a.name).localeCompare(String(b.name), 'zh-CN'); });
        } else if (sortMode === 'new') {
            out.sort(function(a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
        } else if (sortMode === 'hot') {
            out.sort(function(a, b) { return heat(b) - heat(a); });
        } else if (sortMode === 'dl') {
            out.sort(function(a, b) { return (downloads[b.id] || 0) - (downloads[a.id] || 0); });
        }
        return out;
    }

    // ---- 渲染 ----
    function imgSrc(s) {
        var raw = s.image ? String(s.image) : '';
        if (!raw) return null;
        if (/^https?:/i.test(raw)) return { src: raw, fb: '' };
        var orig = raw.replace(/^\/+/, '');
        // 线上优先读仓库里的静态图（CDN 直出），加载不出来再回退后端
        // 接口里的封面有两种写法：/dlimg/dl_xxx.webp 和裸文件名 DLSS5.webp，
        // 统一落到 dlimg/ 目录，否则裸文件名在线上会 404
        if (window.__API_BASE) {
            return { src: 'dlimg/' + raw.split('/').pop(), fb: window.__API_BASE + '/' + orig };
        }
        return { src: '/' + orig, fb: '' };
    }

    function cardHtml(s, withTools, isHot) {
        var im = imgSrc(s);
        var catLabel = T(s.category || '其他');
        if (s.category === '长途旅行' && s.sub) catLabel += ' · ' + T(s.sub);
        var h = '<div class="software-card" data-id="' + esc(s.id) + '" data-name="' + esc(s.name) + '">';
        h += '<div class="software-img"' + (im ? ' data-img-src="' + esc(im.src) + '"' : '') + '>';
        if (im) {
            h += '<img src="' + esc(im.src) + '" alt="' + esc(s.name) + '"'
               + (im.fb ? ' data-fb="' + esc(im.fb) + '"' : '') + '>';
        }
        if (s.status === 'pending') h += '<span class="dl-pending-badge">' + T('待审核') + '</span>';
        if (isHot) h += '<span class="dl-hot-badge">' + T('热门') + '</span>';
        h += '</div><div class="software-info">';
        h += '<div class="software-cat">' + esc(catLabel) + '</div>';
        h += '<div class="software-name">' + esc(s.name) + '</div>';
        h += '<div class="software-desc">' + esc(s.desc) + '</div>';
        h += '<div class="version-meta software-meta">' + esc(s.version || '-')
           + ' · ' + esc(s.size || '-')
           + ' · ' + esc(s.date || '-');
        var updText = updLabel(s.updated_at);
        if (updText) h += ' · <span class="sw-updated">' + esc(T(updText)) + '</span>';
        if (s.uploader && !s.uploader_admin) h += ' · ' + esc(s.uploader);
        h += '</div>';
        h += '<div class="software-foot"><div class="dl-mini-stats">'
           + '<span title="' + T('浏览') + '">◎ ' + num(s.views) + '</span>';
        var dlNow = Number(downloads[s.id]) || 0;
        if (dlNow > 0) {
            h += '<span class="dl-count" title="' + T('下载') + '" data-soft="' + esc(s.id) + '">'
               + dlNow + '</span>';
        }
        h += '</div>';
        if (mirrors(s).length) {
            h += '<button type="button" class="download-btn" data-id="' + esc(s.id) + '">' + T('下载') + '</button>';
        }
        h += '</div>';
        if (withTools && canManage(s)) {
            h += '<div class="dl-tools">';
            if (isAdmin() && s.status === 'pending') {
                h += '<button type="button" class="f-btn dl-approve">' + T('通过') + '</button>'
                   + '<button type="button" class="f-btn dl-reject">' + T('拒绝') + '</button>';
            }
            h += '<button type="button" class="f-btn dl-edit">' + T('编辑') + '</button>'
               + '<button type="button" class="f-btn dl-del">' + T('删除') + '</button>';
            if (isAdmin()) {
                h += '<button type="button" class="f-btn dl-up" title="上移">↑</button>'
                   + '<button type="button" class="f-btn dl-down" title="下移">↓</button>';
            }
            h += '</div>';
        }
        h += '</div></div>';
        return h;
    }

    function uploadAllowed() {
        return isAdmin() || uploadOpen;
    }

    var PIN_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        + '<path d="M9 4h6"/><path d="M10 4v5.6L7.6 12a1 1 0 0 0 .7 1.7h7.4a1 1 0 0 0 .7-1.7L14 9.6V4"/><path d="M12 13.7V20"/></svg>';

    // 卡片右上角置顶标识：置顶资源所有人可见；管理员额外可以点击切换
    function homePinHtml(s) {
        var pinned = !!s.pinned;
        if (isAdmin()) {
            return '<button type="button" class="hc-pin pin-toggle' + (pinned ? ' is-pinned' : '')
                + '" data-pinned="' + (pinned ? '1' : '0') + '" title="'
                + (pinned ? T('取消置顶') : T('置顶')) + '">' + PIN_ICON + '</button>';
        }
        return pinned ? '<span class="hc-pin is-pinned" title="' + T('已置顶') + '">' + PIN_ICON + '</span>' : '';
    }

    // 首页卡片：参考站的竖版海报 + 角标 + 两行标题
    function bzFresh(s) {
        var d = String(s.date || '').slice(0, 10).replace(/[^\d-]/g, '');
        if (!d) return false;
        var t = new Date(d.replace(/-/g, '/')).getTime();
        if (isNaN(t)) return false;
        return (Date.now() - t) < 1000 * 60 * 60 * 24 * 15;
    }

    function bzPosterHtml(s, extraCls) {
        var im = imgSrc(s);
        var h = '<div class="' + extraCls + '"' + (im ? ' data-img-src="' + esc(im.src) + '"' : '') + '>';
        h += '<span class="hc-fallback">' + esc(String(s.name || '?').charAt(0)) + '</span>';
        if (im) {
            h += '<img src="' + esc(im.src) + '" alt="' + esc(s.name) + '" loading="lazy" decoding="async"'
               + (im.fb ? ' data-fb="' + esc(im.fb) + '"' : '') + '>';
        }
        return h;
    }

    function homeCompactHtml(s) {
        var catLabel = T(s.category || '其他');
        var year = String(s.date || '').slice(0, 4);
        var h = '<div class="software-card bz-short" data-id="' + esc(s.id) + '" data-name="' + esc(s.name) + '">';
        h += bzPosterHtml(s, 'software-img bz-short-img');
        h += '<span class="bz-badge-cat">' + esc(catLabel) + '</span>';
        var updText = updLabel(s.updated_at);
        var updFresh = !!(s.updated_at && (Date.now() / 1000 - Number(s.updated_at)) < 86400);
        if (updFresh) h += '<span class="bz-status bz-upd-badge">' + esc(T(updText)) + '</span>';
        else if (bzFresh(s)) h += '<span class="bz-status">NEW</span>';
        if (s.size) h += '<span class="bz-size">' + esc(s.size) + '</span>';
        h += homePinHtml(s);
        h += '</div>';
        h += '<div class="bz-short-name">' + esc(s.name) + '</div>';
        h += '<div class="bz-short-sub">';
        var dlN = Number(downloads[s.id]) || 0;
        if (dlN > 0) {
            h += '<span class="bz-dl"><i>↓</i><span class="hc-dl-count" data-soft="' + esc(s.id) + '">'
               + dlN + '</span></span>';
        }
        if (year) h += '<span class="bz-year">' + esc(year) + '</span>';
        h += '</div></div>';
        return h;
    }

    // 轮播 / 底部横条用的海报卡
    function bzTopHtml(s) {
        var year = String(s.date || '').slice(0, 4);
        var h = '<article class="bz-top-item" data-id="' + esc(s.id) + '">';
        h += bzPosterHtml(s, 'bz-top-img');
        h += '<div class="bz-top-name">' + esc(s.name) + '</div>';
        h += '<div class="bz-top-sub">' + esc(year || (s.category || '')) + '</div>';
        h += '</article>';
        return h;
    }

    function bzFooterHtml(s) {
        var h = '<article class="bz-fn-item" data-id="' + esc(s.id) + '">';
        h += bzPosterHtml(s, 'bz-fn-img');
        h += '<span>' + esc(s.name) + '</span>';
        h += '</article>';
        return h;
    }

    function hotRowHtml(s, index) {
        var im = imgSrc(s);
        var h = '<button type="button" class="hot-row" data-id="' + esc(s.id) + '">';
        h += '<span class="hot-thumb">';
        h += '<span class="hc-fallback">' + esc(String(s.name || '?').charAt(0)) + '</span>';
        if (im) {
            h += '<img src="' + esc(im.src) + '" alt="' + esc(s.name) + '"'
               + (im.fb ? ' data-fb="' + esc(im.fb) + '"' : '') + '>';
        }
        h += '<span class="hot-rank">' + (index + 1) + '</span></span>';
        h += '<span class="hot-body">';
        h += '<span class="hot-name">' + esc(s.name) + '</span>';
        h += '<span class="hot-desc">' + esc(s.desc) + '</span>';
        h += '<span class="hot-meta">◎ ' + num(s.views) + ' · ' + esc(s.date || '') + '</span>';
        h += '</span></button>';
        return h;
    }


    function syncAuthUI() {
        var logged = !!getToken();
        if (uploadAdminWrap) uploadAdminWrap.style.display = isAdmin() ? '' : 'none';
        if (uploadToggle) uploadToggle.checked = uploadOpen;
        if (uploadBtn) {
            var allowed = uploadAllowed();
            uploadBtn.textContent = allowed ? T('＋ 上传资源') : T('上传功能已关闭');
            uploadBtn.disabled = !allowed;
            uploadBtn.classList.toggle('is-off', !allowed);
        }
        if (loginHint) loginHint.style.display = (logged || !uploadOpen) ? 'none' : '';
    }

    function loadSettings() {
        fetch('/api/settings').then(function(res) { return res.json(); }).then(function(res) {
            if (res && res.ok) {
                uploadOpen = !!res.upload_open;
                syncAuthUI();
            }
        }).catch(function() {});
    }

    var chipsBox = document.getElementById('dlChips');

    // 网站资源榜单排除「长途旅行」（那部分归到「玩家分享」标签）
    function siteItems() {
        return list.filter(function(s) { return (s.category || '') !== '长途旅行'; });
    }

    function renderChips() {
        if (!chipsBox) return;
        var items = siteItems();
        var counts = {};
        items.forEach(function(s) {
            var c = s.category || '其他';
            counts[c] = (counts[c] || 0) + 1;
        });
        // 只显示已经有资源的分类；空分类（包括刚新增还没上传的）不占位置
        var cats = ['全部'].concat(CATS.filter(function(c) { return (counts[c] || 0) > 0; }));
        chipsBox.innerHTML = cats.map(function(c) {
            var n = (c === '全部') ? items.length : (counts[c] || 0);
            return '<button type="button" class="tld-chip' + (activeCat === c ? ' active' : '')
                 + '" data-cat="' + esc(c) + '">' + esc(T(c)) + ' <span>' + n + '</span></button>';
        }).join('');
    }

    if (chipsBox) {
        chipsBox.addEventListener('click', function(e) {
            var chip = e.target.closest('.tld-chip');
            if (!chip) return;
            activeCat = chip.getAttribute('data-cat') || '全部';
            render();
        });
    }

    // ---- 玩家分享（长途旅行 · 模组 / 存档）----
    var shareGrid = document.getElementById('shareGrid');
    var shareChips = document.getElementById('shareChips');
    var shareEmpty = document.getElementById('shareEmpty');
    var shareTotal = document.getElementById('shareTotal');
    var shareSearchInput = document.getElementById('shareSearchInput');
    var shareSearchClear = document.getElementById('shareSearchClear');
    var shareQuery = '';
    var shareSub = '全部';

    function shareItems() {
        return list.filter(function(s) { return (s.category || '') === '长途旅行'; });
    }

    function renderShare() {
        if (!shareGrid) return;
        var items = shareItems();
        var counts = { '模组': 0, '存档': 0 };
        items.forEach(function(s) { if (s.sub && counts[s.sub] !== undefined) counts[s.sub]++; });
        if (shareChips) {
            shareChips.innerHTML = ['全部'].concat(TLD_SUBS).map(function(sb) {
                var n = (sb === '全部') ? items.length : (counts[sb] || 0);
                return '<button type="button" class="tld-chip' + (shareSub === sb ? ' active' : '')
                     + '" data-sub="' + esc(sb) + '">' + esc(T(sb)) + ' <span>' + n + '</span></button>';
            }).join('');
        }
        var q = shareQuery.toLowerCase();
        var out = items.filter(function(s) {
            if (shareSub !== '全部' && (s.sub || '') !== shareSub) return false;
            if (!q) return true;
            return [s.name, s.desc, s.author, s.uploader].join(' ').toLowerCase().indexOf(q) !== -1;
        }).sort(function(a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
        shareGrid.innerHTML = out.map(function(s) { return cardHtml(s, true, false); }).join('');
        if (shareEmpty) shareEmpty.style.display = out.length ? 'none' : '';
        if (shareTotal) shareTotal.textContent = T('共 ') + items.length + T(' 个分享');
        if (window.__bindCardFx) window.__bindCardFx(shareGrid);
        if (window.__applyLangText) window.__applyLangText(shareGrid);
    }

    if (shareChips) {
        shareChips.addEventListener('click', function(e) {
            var chip = e.target.closest('.tld-chip');
            if (!chip) return;
            shareSub = chip.getAttribute('data-sub') || '全部';
            renderShare();
        });
    }
    if (shareSearchInput) {
        shareSearchInput.addEventListener('input', function() {
            shareQuery = shareSearchInput.value.trim();
            if (shareSearchClear) shareSearchClear.style.display = shareQuery ? 'block' : 'none';
            renderShare();
        });
    }
    if (shareSearchClear) {
        shareSearchClear.addEventListener('click', function() {
            shareSearchInput.value = '';
            shareQuery = '';
            shareSearchClear.style.display = 'none';
            renderShare();
        });
    }

    var hotOffset = 0;

    // 资源库列表分页：每页 8 个
    var LIB_PAGE_SIZE = 8;
    var libPage = 1;
    var libPager = null;
    var libSig = '';

    function ensurePager() {
        if (libPager || !grid) return;
        libPager = document.getElementById('dlPager');
        if (!libPager) {
            libPager = document.createElement('div');
            libPager.id = 'dlPager';
            libPager.className = 'dl-pager';
            grid.parentNode.insertBefore(libPager, grid.nextSibling);
        }
        libPager.addEventListener('click', function(e) {
            var btn = e.target && e.target.closest ? e.target.closest('[data-page]') : null;
            if (!btn) return;
            var p = btn.getAttribute('data-page');
            if (p === 'prev') libPage = Math.max(1, libPage - 1);
            else if (p === 'next') libPage = libPage + 1;
            else libPage = parseInt(p, 10) || 1;
            render();
            var top = grid.getBoundingClientRect().top + (window.pageYOffset || 0) - 120;
            if (window.scrollTo) window.scrollTo({ top: top, behavior: 'smooth' });
        });
    }

    // 首页分页（参考站那种数字分页）
    var HOME_PAGE_SIZE = 12;
    var bzPage = 1;

    function renderBzPager(pages) {
        var box = document.getElementById('bzPager');
        if (!box) return;
        if (pages <= 1) {
            box.innerHTML = '';
            return;
        }
        var nums = [];
        for (var i = 1; i <= pages; i++) {
            if (pages > 9 && i > 2 && i < pages - 1 && Math.abs(i - bzPage) > 1) {
                if (nums[nums.length - 1] !== '…') nums.push('…');
                continue;
            }
            nums.push(i);
        }
        var html = '<button type="button" class="bz-pager-nav" data-bzpage="prev"'
            + (bzPage === 1 ? ' disabled' : '') + '>‹ ' + T('上一页') + '</button>';
        nums.forEach(function(n) {
            if (n === '…') {
                html += '<span class="bz-pager-dots">…</span>';
                return;
            }
            html += '<button type="button" class="bz-pager-btn'
                + (n === bzPage ? ' is-active' : '') + '" data-bzpage="' + n + '">' + n + '</button>';
        });
        html += '<button type="button" class="bz-pager-nav" data-bzpage="next"'
            + (bzPage === pages ? ' disabled' : '') + '>' + T('下一页') + ' ›</button>';
        box.innerHTML = html;
    }

    function renderPager(total) {
        if (!libPager) return;
        var pages = Math.max(1, Math.ceil(total / LIB_PAGE_SIZE));
        if (total <= LIB_PAGE_SIZE) {
            libPager.innerHTML = '';
            libPager.style.display = 'none';
            return;
        }
        libPager.style.display = '';
        var html = '<button type="button" class="dl-page-btn" data-page="prev"'
            + (libPage === 1 ? ' disabled' : '') + '>' + T('上一页') + '</button>';
        for (var i = 1; i <= pages; i++) {
            html += '<button type="button" class="dl-page-btn'
                + (i === libPage ? ' active' : '') + '" data-page="' + i + '">' + i + '</button>';
        }
        html += '<button type="button" class="dl-page-btn" data-page="next"'
            + (libPage === pages ? ' disabled' : '') + '>' + T('下一页') + '</button>';
        libPager.innerHTML = html;
    }

    // 列表页三段式：最新上架 / 热门资源 / 全部资源
    function renderSections(siteList, shownCount) {
        if (!dlSections) return;
        var plain = !query && activeCat === '全部';
        dlSections.style.display = plain ? '' : 'none';
        if (dlAllCount) dlAllCount.textContent = T('共 ') + shownCount + T(' 个');        if (!plain) return;
        var latest = siteList.slice().sort(function(a, b) {
            return String(b.date || '').localeCompare(String(a.date || ''));
        }).slice(0, 4);
        var hot = siteList.slice().sort(function(a, b) {
            return (heat(b) - heat(a)) || (num(b.views) - num(a.views));
        }).slice(0, 4);
        if (dlLatestGrid) {
            dlLatestGrid.innerHTML = latest.map(function(s) { return cardHtml(s, true, false); }).join('');
            if (window.__bindCardFx) window.__bindCardFx(dlLatestGrid);
        }
        if (dlHotGrid) {
            dlHotGrid.innerHTML = hot.map(function(s) { return cardHtml(s, true, false); }).join('');
            if (window.__bindCardFx) window.__bindCardFx(dlHotGrid);
        }
        if (window.__applyLangText) {
            if (dlLatestGrid) window.__applyLangText(dlLatestGrid);
            if (dlHotGrid) window.__applyLangText(dlHotGrid);
        }
    }

    function render() {
        renderChips();
        var siteList = siteItems();
        var filtered = sorted(siteList.filter(matches));
        var hotIds = {};
        siteList.slice().sort(function(a, b) { return heat(b) - heat(a); })
            .filter(function(s) { return heat(s) > 0; }).slice(0, 3)
            .forEach(function(s) { hotIds[s.id] = 1; });
        var sig = query + '|' + activeCat + '|' + sortMode;
        if (sig !== libSig) { libSig = sig; libPage = 1; }
        var pages = Math.max(1, Math.ceil(filtered.length / LIB_PAGE_SIZE));
        if (libPage > pages) libPage = pages;
        if (libPage < 1) libPage = 1;
        var pageStart = (libPage - 1) * LIB_PAGE_SIZE;
        var pageList = filtered.slice(pageStart, pageStart + LIB_PAGE_SIZE);
        if (grid) {
            grid.innerHTML = pageList.map(function(s) { return cardHtml(s, true, !!hotIds[s.id]); }).join('');
            ensurePager();
            renderPager(filtered.length);
            renderSections(siteList, filtered.length);
        }
        if (homeFeatured) {
            var featured = siteList.filter(function(s) {
                return homeCatMode === '全部' || (s.category || '其他') === homeCatMode;
            });
            featured = featured.slice().sort(function(a, b) {
                if (homeSortMode === 'views') return num(b.views) - num(a.views);
                if (homeSortMode === 'likes') return num(b.likes) - num(a.likes);
                if (homeSortMode === 'dl') return (downloads[b.id] || 0) - (downloads[a.id] || 0);
                return String(b.date || '').localeCompare(String(a.date || ''));
            });
            // 置顶资源始终排在最前，其余按当前排序
            var hcPinned = featured.filter(function(s) { return !!s.pinned; })
                .sort(function(a, b) { return (b.pin_time || 0) - (a.pin_time || 0); });
            if (hcPinned.length) {
                featured = hcPinned.concat(featured.filter(function(s) { return !s.pinned; }));
            }
            var bzTotal = featured.length;
            var bzPages = Math.max(1, Math.ceil(bzTotal / HOME_PAGE_SIZE));
            if (bzPage > bzPages) bzPage = bzPages;
            if (bzPage < 1) bzPage = 1;
            var bzStart = (bzPage - 1) * HOME_PAGE_SIZE;
            homeFeatured.innerHTML = featured.slice(bzStart, bzStart + HOME_PAGE_SIZE)
                .map(function(s) { return homeCompactHtml(s); }).join('')
                || '<div class="bz-empty">' + T('暂无资源') + '</div>';
            renderBzPager(bzPages);

            // 置顶横条
            var pinBox = document.getElementById('bzPinned');
            var pinTrack = document.getElementById('bzPinnedTrack');
            if (pinBox && pinTrack) {
                var pinList = siteList.filter(function(s) { return !!s.pinned; })
                    .sort(function(a, b) { return (b.pin_time || 0) - (a.pin_time || 0); })
                    .slice(0, 10);
                if (pinList.length) {
                    pinTrack.innerHTML = pinList.map(function(s) {
                        return '<span class="bz-fix-item" data-id="' + esc(s.id) + '">' + esc(s.name)
                            + '<em>' + esc(String(s.date || '').slice(0, 7)) + '</em></span>';
                    }).join('');
                    pinBox.hidden = false;
                } else {
                    pinBox.hidden = true;
                }
            }

            // 两个轮播 + 底部横条
            var carou1 = document.getElementById('bzCarousel1');
            if (carou1) {
                carou1.innerHTML = siteList.slice().sort(function(a, b) {
                    return String(b.date || '').localeCompare(String(a.date || ''));
                }).slice(0, 8).map(function(s) { return bzTopHtml(s); }).join('');
            }
            var carou2 = document.getElementById('bzCarousel2');
            if (carou2) {
                carou2.innerHTML = siteList.slice().sort(function(a, b) {
                    return num(b.views) - num(a.views);
                }).slice(0, 8).map(function(s) { return bzTopHtml(s); }).join('');
            }
            var footCarou = document.getElementById('bzFooterCarousel');
            if (footCarou) {
                footCarou.innerHTML = siteList.slice().sort(function(a, b) {
                    return String(b.date || '').localeCompare(String(a.date || ''));
                }).slice(0, 8).map(function(s) { return bzFooterHtml(s); }).join('');
            }

            var bzLatest = document.getElementById('bzLatestList');
            if (bzLatest) {
                bzLatest.innerHTML = siteList.slice().sort(function(a, b) {
                    return String(b.date || '').localeCompare(String(a.date || ''));
                }).slice(0, 5).map(function(s, i) { return hotRowHtml(s, i); }).join('');
            }

            var bzTitle = document.getElementById('bzCatTitle');
            if (bzTitle) {
                bzTitle.textContent = homeCatMode === '全部'
                    ? T('全部资源') : T(homeCatMode);
            }
            var bzSub = document.getElementById('bzCatSub');
            if (bzSub) bzSub.textContent = T('共 ') + bzTotal + T(' 个资源') + ' · ' + T('持续更新');
        }

        var homeCats = document.getElementById('homeCatList');
        var homeCatTotal = document.getElementById('homeCatTotal');
        var homeHot = document.getElementById('homeHotList');
        if (homeCats) {
            homeCats.innerHTML = '<button type="button" class="portal-cat" data-cat="">'
                + '<span>' + T('全部') + '</span><b>' + siteList.length + '</b></button>'
                + CATS.filter(function(c) {
                    return list.some(function(s) { return (s.category || '') === c; });
                }).map(function(c) {
                    var n = list.filter(function(s) { return (s.category || '') === c; }).length;
                    return '<button type="button" class="portal-cat" data-cat="' + esc(c) + '">'
                         + '<span>' + esc(T(c)) + '</span><b>' + n + '</b></button>';
                }).join('');
        }
        if (homeCatTotal) homeCatTotal.textContent = String(siteList.length);
        if (homeHot) {
            var hotSorted = siteList.slice().sort(function(a, b) {
                return (heat(b) - heat(a)) || (num(b.views) - num(a.views));
            });
            var hotList = hotSorted;
            if (hotOffset && hotSorted.length > 1) {
                hotList = hotSorted.slice(hotOffset).concat(hotSorted.slice(0, hotOffset));
            }
            hotList = hotList.slice(0, 6);
            homeHot.innerHTML = hotList.length
                ? hotList.map(function(s, i) { return hotRowHtml(s, i); }).join('')
                : '<div class="home-hot-empty">' + T('暂无资源') + '</div>';
        }

        if (emptyBox) emptyBox.style.display = filtered.length ? 'none' : '';
        if (emptyReset) emptyReset.style.display = query ? '' : 'none';
        if (totalLabel) {
            totalLabel.textContent = query
                ? T('找到 ') + filtered.length + T(' 个（共 ') + siteList.length + T(' 个资源）')
                : T('共 ') + siteList.length + T(' 个资源');
        }
        if (statResources) statResources.textContent = String(siteList.length);
        var heroRes = document.getElementById('heroStatRes');
        if (heroRes) heroRes.textContent = String(siteList.length);
        if (searchClear) searchClear.style.display = query ? '' : 'none';
        renderShare();
        syncAuthUI();
        if (window.__bindCardFx) { window.__bindCardFx(grid); if (homeFeatured) window.__bindCardFx(homeFeatured); }
        if (window.__applyLangText) { window.__applyLangText(grid); if (homeFeatured) window.__applyLangText(homeFeatured); }
        if (profileActive()) renderProfile();
    }

    // ---- 我的（个人中心）----
    function profileActive() {
        return !!(profilePage && profilePage.classList.contains('active-page'));
    }

    function myResources(kind) {
        var uname = getUsername();
        var arr;
        if (kind === 'like') {
            arr = list.filter(function(s) { return !!s.liked; });
        } else if (kind === 'mine') {
            arr = uname ? list.filter(function(s) { return s.uploader === uname; }) : [];
        } else if (kind === 'reply') {
            arr = list.filter(function(s) {
                return (s.replies || []).some(function(r) { return !!r.mine; });
            });
        } else {
            arr = list.filter(function(s) { return !!s.fav; });
        }
        return arr.slice().sort(function(a, b) {
            return String(b.date || '').localeCompare(String(a.date || ''));
        });
    }

    function profileCounts() {
        var uname = getUsername();
        return {
            fav: myResources('fav').length,
            like: myResources('like').length,
            mine: myResources('mine').length,
            reply: myResources('reply').length,
            uploader: uname
        };
    }

    function renderProfile() {
        if (!profilePage || !profileCard) return;
        var logged = !!getToken();
        if (!logged) {
            if (profileCard.parentNode) profileCard.parentNode.classList.add('is-guest');
            profileCard.innerHTML = '<div class="profile-guest">' +
                '<div class="profile-guest-icon">' +
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                        '<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20a7.4 7.4 0 0 1 14.4 0"/>' +
                    '</svg>' +
                '</div>' +
                '<div class="profile-guest-title">' + T('登录后查看你的收藏、点赞和上传') + '</div>' +
                '<div class="profile-guest-sub">' + T('收藏的资源会集中显示在这里，方便下次快速找到。') + '</div>' +
                '<button type="button" class="f-btn primary" data-pact="login">' + T('登录 / 注册') + '</button>' +
                '<div class="profile-guest-perks">' +
                    '<div><b>' + T('收藏资源') + '</b><span>' + T('常用模组一键存下') + '</span></div>' +
                    '<div><b>' + T('点赞评论') + '</b><span>' + T('给作者一点反馈') + '</span></div>' +
                    '<div><b>' + T('上传资源') + '</b><span>' + T('分享你自己的文件') + '</span></div>' +
                '</div>' +
                '</div>';
            if (profileListCard) profileListCard.style.display = 'none';
            return;
        }
        if (profileCard.parentNode) profileCard.parentNode.classList.remove('is-guest');
        if (profileListCard) profileListCard.style.display = '';
        var name = (profileMe && profileMe.username) || getUsername() || '?';
        var avatar = '';
        if (profileMe && profileMe.avatar) {
            var av = window.__apiUrl ? window.__apiUrl(profileMe.avatar) : profileMe.avatar;
            avatar = '<img class="avatar avatar-lg" src="' + esc(av) + '" alt="">';
        } else {
            avatar = '<span class="avatar avatar-lg avatar-letter">' + esc(name.charAt(0).toUpperCase()) + '</span>';
        }
        var sub = [];
        if (profileMe && profileMe.email) sub.push(esc(profileMe.email));
        if (profileMe && profileMe.is_admin) sub.push(T('管理员'));
        profileCard.innerHTML = '<div class="profile-head">' +
            '<div class="profile-avatar">' + avatar + '</div>' +
            '<div class="profile-id"><div class="profile-name">' + esc(name) + '</div>' +
            '<div class="profile-sub">' + (sub.length ? sub.join(' · ') : T('BENBAIJIE 资源站用户')) + '</div></div>' +
            '<div class="profile-actions">' +
            '<button type="button" class="f-btn" data-pact="account">' + T('账号管理') + '</button>' +
            '<button type="button" class="f-btn" data-pact="logout">' + T('退出登录') + '</button>' +
            '</div></div>' +
            '<div class="profile-stats">' +
            '<div class="profile-stat"><b>' + profileCounts().fav + '</b><span>' + T('我的收藏') + '</span></div>' +
            '<div class="profile-stat"><b>' + profileCounts().like + '</b><span>' + T('我的点赞') + '</span></div>' +
            '<div class="profile-stat"><b>' + profileCounts().mine + '</b><span>' + T('我上传的') + '</span></div>' +
            '<div class="profile-stat"><b>' + profileCounts().reply + '</b><span>' + T('我回复的') + '</span></div>' +
            '</div>';
        var counts = profileCounts();
        var tabs = [
            ['fav', '我的收藏'],
            ['like', '我的点赞'],
            ['mine', '我上传的'],
            ['reply', '我回复的']
        ];
        if (profileTabs) {
            profileTabs.innerHTML = tabs.map(function(t) {
                return '<button type="button" class="dl-tab' + (profileTab === t[0] ? ' active' : '') + '" data-ptab="' + t[0] + '">' +
                    T(t[1]) + ' <span>' + counts[t[0]] + '</span></button>';
            }).join('');
        }
        var items = myResources(profileTab);
        if (profileGrid) {
            profileGrid.innerHTML = items.map(function(s) {
                return cardHtml(s, profileTab === 'mine' && canManage(s), false);
            }).join('');
            if (window.__bindCardFx) window.__bindCardFx(profileGrid);
            if (window.__applyLangText) window.__applyLangText(profileGrid);
        }
        if (profileEmpty) {
            profileEmpty.style.display = items.length ? 'none' : '';
            if (!items.length) {
                var msg = profileTab === 'like'
                    ? ['还没有点赞任何资源', '喜欢的资源点个赞，下次好找回来']
                    : profileTab === 'mine'
                        ? ['还没有上传过资源', '点击资源库的「上传资源」分享你的作品']
                        : profileTab === 'reply'
                            ? ['还没有回复过资源', '在资源详情里参与讨论，回复会显示在这里']
                            : ['还没有收藏任何资源', '在资源详情点「收藏」，资源就会出现在这里'];
                profileEmptyTitle.textContent = T(msg[0]);
                profileEmptySub.textContent = T(msg[1]);
            }
        }
    }

    function loadProfileMe() {
        var tk = getToken();
        if (!tk) {
            profileMe = null;
            if (profileManagePane && profileManagePane.style.display !== 'none') closeProfileManage();
            if (profileActive()) renderProfile();
            return;
        }
        fetch('/api/me', { headers: { 'Authorization': 'Bearer ' + tk } }).then(function(res) {
            return res.json();
        }).then(function(res) {
            if (res && res.ok) {
                profileMe = res;
                // 同步账号管理面板的头像 / 关注等统计
                setPmAvatar(res.avatar);
                if (pmAccountStats) {
                    pmAccountStats.textContent = T('关注 ') + res.following + T(' · 粉丝 ') + res.followers + T(' · 发帖 ') + res.posts;
                }
                if (profileActive()) renderProfile();
            }
        }).catch(function() {});
    }

    function applyQuery(q) {
        query = String(q == null ? '' : q).trim();
        if (searchInput) searchInput.value = query;
        render();
    }

    function applyCat(c) {
        activeCat = CATS.indexOf(c) !== -1 ? c : '全部';
        query = '';
        if (searchInput) searchInput.value = '';
        render();
    }

    // 首页搜索 / 分类跳转到资源库时，URL 上带着 q 或 cat
    try {
        var __sp = new URLSearchParams(location.search);
        var __q = __sp.get('q');
        var __cat = __sp.get('cat');
        if (__q) { query = __q; if (searchInput) searchInput.value = __q; }
        if (__cat && CATS.indexOf(__cat) !== -1) activeCat = __cat;
    } catch (e) {}

    function siteRoot() { return window.__SITE_ROOT || ''; }

    function goLibrary() {
        // 已拆分页面：不在资源库页时直接跳转，并把搜索词/分类带过去
        if (/library\.html$/i.test(location.pathname)) {
            if (searchInput) { try { searchInput.focus(); } catch (e) {} }
            return;
        }
        var q = '';
        if (query) q = '?q=' + encodeURIComponent(query);
        else if (activeCat && activeCat !== '全部') q = '?cat=' + encodeURIComponent(activeCat);
        location.href = siteRoot() + 'library.html' + q;
    }

    function goLogin() {
        if (/chat\.html$/i.test(location.pathname)) {
            var email = document.getElementById('loginEmail');
            if (email) setTimeout(function() { try { email.focus(); } catch (e) {} }, 200);
            return;
        }
        location.href = siteRoot() + 'chat.html';
    }

    // 有独立详情页时优先跳转，没有则退回弹窗
    function openDetailOrModal(item) {
        if (!item) return;
        var path = detailHref(item);
        if (window.__DETAIL_IDS && window.__DETAIL_IDS[item.id]) {
            location.href = siteRoot() + path;
            return;
        }
        // 新上传的资源页可能还没发布到 Pages，直接走后端同款详情页
        if (window.__API_BASE) {
            location.href = window.__API_BASE + '/' + path;
            return;
        }
        openSwDetail(item);
    }

    // ---- 下载方式选择弹窗 ----
    var choiceMask = document.createElement('div');
    choiceMask.className = 'dl-mask';
    choiceMask.id = 'dlChoice';
    choiceMask.style.display = 'none';
    choiceMask.innerHTML =
        '<div class="dl-modal dl-choice">' +
            '<h3>选择下载方式</h3>' +
            '<div class="dl-choice-name"></div>' +
            '<div class="dl-choice-list"></div>' +
            '<div class="compose-btns"><button type="button" class="f-btn" data-cancel="1">取消</button></div>' +
        '</div>';
    document.body.appendChild(choiceMask);

    var choiceName = choiceMask.querySelector('.dl-choice-name');
    var choiceList = choiceMask.querySelector('.dl-choice-list');

    function closeChoice() { choiceMask.style.display = 'none'; }

    function goDownload(url) {
        closeChoice();
        if (!url) return;
        var a = document.createElement('a');
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
    }

    function goDetail(s) {
        if (!s || !s.id) return;
        location.href = detailHref(s);
    }

    function openChoice(s) {
        var ms = mirrors(s);
        var files = Array.isArray(s.files) ? s.files : [];
        if (!ms.length && !files.length) return;
        var h3 = choiceMask.querySelector('h3');
        if (h3) h3.textContent = T('选择下载方式');
        var cancel = choiceMask.querySelector('[data-cancel]');
        if (cancel) cancel.textContent = T('取消');
        choiceName.textContent = s.name + (s.version ? ' · ' + s.version : '');
        var html = ms.map(function(m) {
            return '<button type="button" class="f-btn dl-choice-btn' + (m.kind === 'direct' ? ' primary' : '')
                 + '" data-url="' + esc(m.url) + '">' + esc(T(m.label))
                 + '<em>' + esc(T(m.sub)) + '</em></button>';
        }).join('');
        // IPv6 直链：本站 /files/ 直链或含 files 列表时出现；多文件改为弹出文件清单
        var raw = String(s.url == null ? '' : s.url).trim();
        var rel = raw.replace(/^\/+/, '');
        var multi = files.length > 1;
        var isFiles = raw && !/^https?:/i.test(raw) && rel.indexOf('files/') === 0;
        if (window.__ipv6Base && (isFiles || files.length)) {
            var href = window.__ipv6Base + '/' + rel;
            if (files.length === 1 && files[0] && files[0].stored) {
                href = window.__ipv6Base + '/files/' + encodeURIComponent(String(files[0].stored))
                     + '/' + encodeURIComponent(String(files[0].name || files[0].stored));
            }
            html += '<button type="button" class="f-btn dl-choice-btn" data-ipv6="1"'
                 + (multi ? ' data-pick="1"' : ' data-url="' + esc(href) + '"') + '>IPv6 直链<em>'
                 + esc(multi ? '共 ' + files.length + ' 个文件，点击选择' : 'IPv6 网络下更快')
                 + '</em></button>';
        }
        choiceList.innerHTML = html;
        var v6btn = choiceList.querySelector('[data-ipv6]');
        if (v6btn) {
            var v6em = v6btn.querySelector('em');
            var v6base = multi ? '共 ' + files.length + ' 个文件，点击选择' : 'IPv6 网络下更快';
            if (window.__onIpv6Status) {
                window.__onIpv6Status(function(ok) {
                    if (v6em) v6em.textContent = ok ? v6base : '需 IPv6 网络，连不上会提示';
                });
            }
            v6btn.addEventListener('click', function(e) {
                e.stopPropagation();
                var openIt = function() {
                    if (multi && window.zninePickFile) window.zninePickFile(files, window.__ipv6Base);
                    else if (v6btn.getAttribute('data-url')) goDownload(v6btn.getAttribute('data-url'));
                };
                if (window.__ipv6Ok || !window.__checkIpv6) { openIt(); return; }
                window.__checkIpv6(function(ok) {
                    if (ok) { openIt(); return; }
                    if (window.confirm('当前网络连接不上 IPv6 服务器（可能没有 IPv6）。\n强制尝试下载可能失败，仍要继续吗？')) openIt();
                });
            });
        }
        choiceMask.style.display = 'flex';
    }

    choiceMask.addEventListener('click', function(e) {
        if (e.target === choiceMask) { closeChoice(); return; }
        if (e.target.closest('[data-cancel]')) { closeChoice(); return; }
        var btn = e.target.closest('[data-url]');
        if (btn) goDownload(btn.getAttribute('data-url'));
    });

    // 后端在线状态确定后重绘一次，确保直链地址按在线/离线正确解析
    if (window.__onBackendStatus) {
        window.__onBackendStatus(function() { if (list.length) render(); });
    }

    // ---- 上传 / 编辑弹窗 ----
    var FIELD_IDS = ['swName', 'swDesc', 'swVersion', 'swDate', 'swSize', 'swAuthor',
                     'swUrl', 'swPan', 'swQuark', 'swPan123', 'swBaidu'];
    var ADV_IDS = ['swDetail', 'swShots', 'swVideo', 'swInstall', 'swNotice',
                   'swHoursMain', 'swHoursSide', 'swHoursFull',
                   'swMinOs', 'swMinCpu', 'swMinRam', 'swMinDisk', 'swMinOther',
                   'swRecOs', 'swRecCpu', 'swRecRam', 'swRecDisk', 'swRecOther', 'swTags'];

    function advVal(id) {
        var el = document.getElementById(id);
        return el ? el.value.trim() : '';
    }

    function advLines(id) {
        var el = document.getElementById(id);
        if (!el) return [];
        return el.value.split(/\r?\n/).map(function(x) { return x.trim(); }).filter(Boolean);
    }

    function todayStr() {
        var d = new Date();
        var m = String(d.getMonth() + 1);
        var day = String(d.getDate());
        return d.getFullYear() + '-' + (m.length < 2 ? '0' + m : m) + '-' + (day.length < 2 ? '0' + day : day);
    }

    function resetModal() {
        editingId = null;
        pendingImage = null;
        swError.textContent = '';
        imgInput.value = '';
        imgPreview.style.display = 'none';
        imgThumb.removeAttribute('src');
        var agree = document.getElementById('swAgree');
        if (agree) agree.checked = false;
        modalTitle.textContent = T('上传资源');
        saveBtn.textContent = T('上传资源');
        FIELD_IDS.forEach(function(id) {
            var el = document.getElementById(id);
            if (el) el.value = '';
        });
        ADV_IDS.forEach(function(id) {
            var el = document.getElementById(id);
            if (el) el.value = '';
        });
        var hiddenBoxes = document.querySelectorAll('#swHiddenBox input[name="swHidden"]');
        for (var hi = 0; hi < hiddenBoxes.length; hi++) hiddenBoxes[hi].checked = false;
        var advReset = document.getElementById('swAdv');
        if (advReset) advReset.open = false;
        var catReset = document.getElementById('swCat');
        fillCatSelect(CATS[0]);
        if (catReset) catReset.value = CATS[0];
        var subReset = document.getElementById('swSub');
        if (subReset) subReset.value = TLD_SUBS[0];
        syncSwSubField();
        var swFileEl = document.getElementById('swFile');
        if (swFileEl) swFileEl.value = '';
        pendingDropFile = null;
        var swDropReset = document.getElementById('swDrop');
        if (swDropReset) {
            swDropReset.classList.remove('has-file');
            document.getElementById('swDropText').textContent = T('点击选择文件，或直接把文件拖到这里');
        }
    }

    function openModal(item) {
        resetModal();
        if (item) {
            editingId = item.id;
            ['swName', 'swDesc', 'swVersion', 'swDate', 'swSize', 'swAuthor',
             'swUrl', 'swPan', 'swQuark', 'swPan123', 'swBaidu'].forEach(function(id, i) {
                document.getElementById(id).value = item[['name', 'desc', 'version', 'date', 'size', 'author',
                                                            'url', 'pan', 'quark', 'pan123', 'baidu'][i]] || '';
            });
            modalTitle.textContent = T('编辑资源');
            saveBtn.textContent = T('保存修改');
            var catEl = document.getElementById('swCat');
            fillCatSelect(item.category);
            if (catEl) catEl.value = CATS.indexOf(item.category) !== -1 ? item.category : CATS[0];
            var subEl = document.getElementById('swSub');
            if (subEl) subEl.value = TLD_SUBS.indexOf(item.sub) !== -1 ? item.sub : TLD_SUBS[0];
            syncSwSubField();
            if (item.image) {
                pendingImage = 'KEEP';
                var im = imgSrc(item);
                imgThumb.src = im ? im.src : item.image;
                imgPreview.style.display = 'flex';
            }
            // 详情页扩展字段
            var setAdv = function(id, val) {
                var el = document.getElementById(id);
                if (el) el.value = val == null ? '' : val;
            };
            setAdv('swDetail', item.detail || '');
            setAdv('swShots', Array.isArray(item.shots) ? item.shots.join('\n') : (item.shots || ''));
            setAdv('swVideo', item.video || '');
            setAdv('swInstall', Array.isArray(item.install_steps) ? item.install_steps.join('\n') : (item.install_steps || ''));
            setAdv('swNotice', item.notice || '');
            var hrs = item.hours || {};
            setAdv('swHoursMain', hrs.main || '');
            setAdv('swHoursSide', hrs.side || '');
            setAdv('swHoursFull', hrs.full || '');
            var sr = item.sysreq || {};
            var sMin = sr.min || {};
            var sRec = sr.rec || {};
            setAdv('swMinOs', sMin['系统'] || '');
            setAdv('swMinCpu', sMin['处理器'] || '');
            setAdv('swMinRam', sMin['运行内存'] || '');
            setAdv('swMinDisk', sMin['存储空间'] || '');
            setAdv('swMinOther', sMin['其他'] || '');
            setAdv('swRecOs', sRec['系统'] || '');
            setAdv('swRecCpu', sRec['处理器'] || '');
            setAdv('swRecRam', sRec['运行内存'] || '');
            setAdv('swRecDisk', sRec['存储空间'] || '');
            setAdv('swRecOther', sRec['其他'] || '');
            setAdv('swTags', Array.isArray(item.tags) ? item.tags.join(', ') : (item.tags || ''));
            var hid = Array.isArray(item.hidden) ? item.hidden : [];
            var boxes = document.querySelectorAll('#swHiddenBox input[name="swHidden"]');
            for (var bi = 0; bi < boxes.length; bi++) {
                boxes[bi].checked = hid.indexOf(boxes[bi].value) !== -1;
            }
            var advBox = document.getElementById('swAdv');
            if (advBox) advBox.open = true;
        } else {
            document.getElementById('swAuthor').value = isAdmin() ? 'BENBAIJIE' : getUsername();
            document.getElementById('swDate').value = todayStr();
        }
        var linkFields = document.getElementById('swLinkFields');
        var fileField = document.getElementById('swFileField');
        if (linkFields) linkFields.style.display = isAdmin() ? '' : 'none';
        if (fileField) fileField.style.display = '';
        modal.style.display = 'flex';
    }

    function closeModal() { modal.style.display = 'none'; }

    // 上传/编辑弹窗里是否已有用户填写的内容
    function modalHasDraft() {
        var ids = ['swName', 'swDesc', 'swVersion', 'swSize', 'swUrl', 'swPan', 'swQuark', 'swPan123', 'swBaidu',
                   'swDetail', 'swShots', 'swVideo', 'swInstall', 'swNotice', 'swTags'];
        for (var i = 0; i < ids.length; i++) {
            var el = document.getElementById(ids[i]);
            if (el && el.value.trim()) return true;
        }
        if (pendingImage || pendingDropFile) return true;
        var f = document.getElementById('swFile');
        return !!(f && f.files && f.files.length);
    }

    if (uploadBtn) uploadBtn.addEventListener('click', function() {
        if (!uploadAllowed()) { toast(T('上传功能已关闭，请联系管理员开启')); return; }
        if (!getToken()) { goLogin(); return; }
        openModal(null);
    });

    // 从首页 / 顶栏带 #upload 进来时直接打开上传弹窗
    if (uploadBtn && location.hash === '#upload') {
        setTimeout(function() { uploadBtn.click(); }, 500);
    }

    // 玩家分享：上传模组 / 存档（默认选中「长途旅行」分区）
    var shareUploadBtn = document.getElementById('shareUploadBtn');
    if (shareUploadBtn) shareUploadBtn.addEventListener('click', function() {
        if (!uploadAllowed()) { toast(T('上传功能已关闭，请联系管理员开启')); return; }
        if (!getToken()) { goLogin(); return; }
        openModal(null);
        var catEl = document.getElementById('swCat');
        if (catEl) {
            catEl.value = '长途旅行';
            syncSwSubField();
        }
    });

    if (uploadToggle) uploadToggle.addEventListener('change', function() {
        var want = !!uploadToggle.checked;
        apiPost('/api/admin/settings', { token: getToken(), upload_open: want }).then(function(res) {
            if (res && res.ok) {
                uploadOpen = !!res.upload_open;
                toast(uploadOpen ? T('已开启用户上传资源') : T('已关闭用户上传资源'));
            } else {
                uploadToggle.checked = !want;
                toast((res && res.error) || T('操作失败'));
            }
            syncAuthUI();
        }).catch(function() {
            uploadToggle.checked = !want;
            toast(T('操作失败'));
        });
    });
    if (loginLink) loginLink.addEventListener('click', goLogin);
    // 分区为「长途旅行」时显示 模组/存档 子类型
    var swCatEl = document.getElementById('swCat');
    function syncSwSubField() {
        var f = document.getElementById('swSubField');
        if (f) f.style.display = (swCatEl && swCatEl.value === '长途旅行') ? '' : 'none';
    }
    if (swCatEl) swCatEl.addEventListener('change', syncSwSubField);
    // 管理员可以在上传/编辑时直接新增分区
    var swCatAddBtn = document.getElementById('swCatAdd');
    if (swCatAddBtn) {
        if (isAdmin()) swCatAddBtn.style.display = '';
        swCatAddBtn.addEventListener('click', function() {
            var name = window.prompt('输入新的分区名称（最多 12 个字）');
            if (!name) return;
            name = name.trim();
            if (!name) return;
            apiPost('/api/category_add', { token: getToken(), name: name }).then(function(res) {
                if (res && res.ok && res.categories) {
                    CATS = res.categories.slice();
                    fillCatSelect(name);
                    render();
                    toast('已添加分区：' + name);
                } else {
                    toast((res && res.error) || '添加失败');
                }
            }).catch(function() { toast('无法连接服务器'); });
        });
    }
    var swCancelBtn = document.getElementById('swCancelBtn');
    if (swCancelBtn) swCancelBtn.addEventListener('click', closeModal);
    if (modal) modal.addEventListener('click', function(e) {
        if (e.target !== modal) return;
        if (modalHasDraft()) {
            toast('已填写的内容不会丢失，请点「取消」退出');
            return;
        }
        closeModal();
    });

    if (imgInput) imgInput.addEventListener('change', function() {
        var file = imgInput.files && imgInput.files[0];
        if (!file) {
            if (pendingImage && pendingImage.indexOf('DATA:') === 0) pendingImage = null;
            imgPreview.style.display = (pendingImage === 'KEEP') ? 'flex' : 'none';
            if (pendingImage !== 'KEEP') imgThumb.removeAttribute('src');
            return;
        }
        if (!isAdmin() && file.size > 10 * 1024 * 1024) {
            swError.textContent = '图片太大（最大10MB）';
            imgInput.value = '';
            return;
        }
        swError.textContent = '';
        var reader = new FileReader();
        reader.onload = function() {
            pendingImage = 'DATA:' + reader.result;
            imgThumb.src = reader.result;
            imgPreview.style.display = 'flex';
        };
        reader.readAsDataURL(file);
    });

    if (imgClear) imgClear.addEventListener('click', function() {
        pendingImage = 'CLEAR';
        imgInput.value = '';
        imgPreview.style.display = 'none';
        imgThumb.removeAttribute('src');
    });

    // ---- 文件拖拽：拖进来 = 选择文件 ----
    var swFileInput = document.getElementById('swFile');
    var swDrop = document.getElementById('swDrop');
    var swDropText = document.getElementById('swDropText');
    var pendingDropFile = null;

    function fmtFileSize(b) {
        var mb = b / 1048576;
        return mb >= 1 ? mb.toFixed(2) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
    }

    function setSwFile(f) {
        if (!f || !swFileInput) return;
        try {
            var dt = new DataTransfer();
            dt.items.add(f);
            swFileInput.files = dt.files;
            pendingDropFile = null;
        } catch (e) { pendingDropFile = f; }
        swDropText.textContent = f.name + '（' + fmtFileSize(f.size) + '）';
        swDrop.classList.add('has-file');
        var nameEl = document.getElementById('swName');
        if (nameEl && !nameEl.value.trim()) nameEl.value = f.name.replace(/\.[^.]+$/, '');
        var sizeEl = document.getElementById('swSize');
        if (sizeEl && !sizeEl.value.trim()) sizeEl.value = fmtFileSize(f.size);
    }

    if (swFileInput && swDrop) {
        swFileInput.addEventListener('change', function() {
            if (swFileInput.files && swFileInput.files[0]) setSwFile(swFileInput.files[0]);
        });
        ['dragenter', 'dragover'].forEach(function(ev) {
            swDrop.addEventListener(ev, function(e) { e.preventDefault(); swDrop.classList.add('dragover'); });
        });
        ['dragleave', 'drop'].forEach(function(ev) {
            swDrop.addEventListener(ev, function(e) { e.preventDefault(); swDrop.classList.remove('dragover'); });
        });
        swDrop.addEventListener('drop', function(e) {
            var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
            if (f) setSwFile(f);
        });
        // 拖到弹窗任意位置也算
        var dlModalBox = document.querySelector('#dlModal .dl-modal');
        if (dlModalBox) {
            dlModalBox.addEventListener('dragover', function(e) { e.preventDefault(); });
            dlModalBox.addEventListener('drop', function(e) {
                e.preventDefault();
                var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
                if (f) setSwFile(f);
            });
        }
    }

    // 把文件拖到页面任意处：直接打开上传弹窗并选中该文件（同时防止浏览器把文件打开）
    document.addEventListener('dragover', function(e) { e.preventDefault(); });
    document.addEventListener('drop', function(e) {
        e.preventDefault();
        if (!modal) return;
        if (modal.style.display === 'flex') return; // 弹窗开着，交给弹窗自己的处理
        var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (!f) return;
        if (!uploadAllowed()) { toast(T('上传功能已关闭，请联系管理员开启')); return; }
        if (!getToken()) { toast(T('请先登录后再上传资源')); goLogin(); return; }
        openModal(null);
        setSwFile(f);
    });

    function toast(msg) {
        var el = document.createElement('div');
        el.className = 'site-toast';
        el.textContent = msg;
        document.body.appendChild(el);
        setTimeout(function() { el.classList.add('out'); }, 2200);
        setTimeout(function() { if (el.parentNode) el.remove(); }, 2800);
    }

    if (saveBtn) saveBtn.addEventListener('click', function() {
        var agreeBox = document.getElementById('swAgree');
        if (agreeBox && !agreeBox.checked) {
            swError.textContent = '请先勾选并确认遵守上传内容须知（禁止色情、暴力、血腥恶心等违规内容）';
            return;
        }
        var name = document.getElementById('swName').value.trim();
        if (!name) { swError.textContent = '资源名称不能为空'; return; }
        if (!getToken()) { goLogin(); return; }
        if (!uploadAllowed()) { swError.textContent = '上传功能已关闭，请联系管理员开启'; return; }
        var image;
        if (pendingImage === 'KEEP') image = 'keep';
        else if (pendingImage === 'CLEAR') image = '';
        else if (pendingImage && pendingImage.indexOf('DATA:') === 0) image = pendingImage.slice(5);
        else image = editingId ? 'keep' : '';
        saveBtn.disabled = true;
        var payload = {
            token: getToken(),
            id: editingId || '',
            name: name,
            desc: document.getElementById('swDesc').value,
            version: document.getElementById('swVersion').value,
            date: document.getElementById('swDate').value,
            size: document.getElementById('swSize').value,
            author: document.getElementById('swAuthor').value,
            url: '',
            pan: '',
            quark: '',
            pan123: '',
            baidu: '',
            category: (document.getElementById('swCat') || {}).value || CATS[0],
            sub: ((document.getElementById('swCat') || {}).value === '长途旅行') ? ((document.getElementById('swSub') || {}).value || TLD_SUBS[0]) : '',
            image: image,
            detail: advVal('swDetail'),
            shots: advLines('swShots'),
            video: advVal('swVideo'),
            install_steps: advLines('swInstall'),
            notice: advVal('swNotice'),
            tags: advVal('swTags').split(/[,，\n]/).map(function(x) { return x.trim(); }).filter(Boolean),
            hours: {
                main: advVal('swHoursMain'),
                side: advVal('swHoursSide'),
                full: advVal('swHoursFull')
            },
            sysreq: {
                min: {
                    '系统': advVal('swMinOs'),
                    '处理器': advVal('swMinCpu'),
                    '运行内存': advVal('swMinRam'),
                    '存储空间': advVal('swMinDisk'),
                    '其他': advVal('swMinOther')
                },
                rec: {
                    '系统': advVal('swRecOs'),
                    '处理器': advVal('swRecCpu'),
                    '运行内存': advVal('swRecRam'),
                    '存储空间': advVal('swRecDisk'),
                    '其他': advVal('swRecOther')
                }
            },
            hidden: Array.prototype.slice.call(document.querySelectorAll('#swHiddenBox input[name="swHidden"]:checked')).map(function(cb) { return cb.value; })
        };
        if (isAdmin()) {
            payload.url = document.getElementById('swUrl').value;
            payload.pan = document.getElementById('swPan').value;
            payload.quark = document.getElementById('swQuark').value;
            payload.pan123 = document.getElementById('swPan123').value;
            payload.baidu = document.getElementById('swBaidu').value;
            var aFile = document.getElementById('swFile').files[0] || pendingDropFile || null;
            if (aFile) { uploadAndSubmit(aFile, payload); return; }
            submitResource(payload);
            return;
        }
        var file = document.getElementById('swFile').files[0] || pendingDropFile || null;
        if (!file && !editingId) { saveBtn.disabled = false; swError.textContent = '请选择要上传的文件'; return; }
        if (!file) { submitResource(payload); return; }
        uploadAndSubmit(file, payload);
    });

    // 先把文件传到 /api/upload_file，拿到本站直链后再提交资源
    // base 为空串表示走主站接口（相对路径，远程站点会被自动拼成隧道地址）
    function postUploadFile(base, file) {
        return fetch(base + '/api/upload_file', {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + getToken(),
                'X-File-Name': encodeURIComponent(file.name)
            },
            body: file
        }).then(function(r) {
            return r.json().catch(function() { return {}; }).then(function(j) {
                if (r.ok && j && j.ok) return j;
                var err = new Error((j && j.error) || ('文件上传失败（' + r.status + '）'));
                err.status = r.status;
                throw err;
            });
        });
    }

    // 浏览器能直连 IPv6（且 v6 服务探活通过）时优先走 IPv6：不经过内网穿透隧道，速度更快。
    // 失败只在网络层静默回落到主站接口，全程不给用户任何提示。
    function uploadAndSubmit(file, payload) {
        saveBtn.textContent = T('上传中…');
        var bases = [''];
        if (window.__ipv6Base && window.__ipv6Ok) bases = [window.__ipv6Base, ''];
        var idx = 0;
        function tryNext() {
            var base = bases[idx++];
            return postUploadFile(base, file).catch(function(err) {
                var retryable = !err.status || err.status >= 500;
                if (retryable && idx < bases.length) return tryNext();
                throw err;
            });
        }
        tryNext().then(function(j) {
            payload.url = j.url;
            if (!document.getElementById('swSize').value) {
                document.getElementById('swSize').value = (j.size / 1048576).toFixed(2) + ' MB';
                payload.size = document.getElementById('swSize').value;
            }
            submitResource(payload);
        }).catch(function(err) {
            saveBtn.disabled = false;
            saveBtn.textContent = T(editingId ? '保存修改' : '上传资源');
            swError.textContent = err.message || '文件上传失败';
        });
    }

    function submitResource(payload) {
        apiPost('/api/software_save', payload).then(function(res) {
            saveBtn.disabled = false;
            saveBtn.textContent = T(editingId ? '保存修改' : '上传资源');
            if (res.ok) {
                var wasEdit = !!editingId;
                closeModal();
                if (res.status === 'pending') toast('已提交，审核通过后显示');
                else toast(wasEdit ? '资源已更新' : '上传成功，感谢分享！');
                load();
            } else {
                if (res.error && res.error.indexOf('登录') !== -1) {
                    localStorage.removeItem('chat_token');
                    syncAuthUI();
                }
                swError.textContent = res.error || '保存失败';
            }
        }).catch(function() {
            saveBtn.disabled = false;
            saveBtn.textContent = T(editingId ? '保存修改' : '上传资源');
            swError.textContent = '无法连接服务器';
        });
    }

    // ---- 资源详情（帖子样式：点赞 / 收藏 / 回复 / 浏览量）----
    var swDetail = document.createElement('div');
    swDetail.className = 'tld-detail-mask';
    swDetail.id = 'swDetailMask';
    swDetail.style.display = 'none';
    swDetail.innerHTML =
        '<div class="tld-detail sw-detail" role="dialog" aria-modal="true">' +
            '<div class="tld-detail-cover" id="swDetailCover">' +
                '<button type="button" class="tld-detail-close" id="swDetailClose">✕</button>' +
            '</div>' +
            '<div class="tld-detail-body">' +
                '<div class="tld-detail-name" id="swDetailName"></div>' +
                '<div class="tld-detail-meta" id="swDetailMeta"></div>' +
                '<div class="sw-stat-row" id="swDetailStats"></div>' +
                '<div class="tld-detail-desc" id="swDetailDesc"></div>' +
                '<div class="tld-detail-actions">' +
                    '<button type="button" class="f-btn primary" id="swDetailDl"></button>' +
                    '<button type="button" class="f-btn sw-react" id="swLikeBtn"></button>' +
                    '<button type="button" class="f-btn sw-react" id="swFavBtn"></button>' +
                '</div>' +
                '<div class="sw-reply-sec">' +
                    '<div class="sw-reply-head" id="swReplyHead"></div>' +
                    '<div class="sw-reply-list" id="swReplyList"></div>' +
                    '<div class="sw-reply-box" id="swReplyBox">' +
                        '<textarea id="swReplyInput" maxlength="500" rows="2"></textarea>' +
                        '<button type="button" class="f-btn primary" id="swReplySend"></button>' +
                    '</div>' +
                    '<div class="sw-reply-login" id="swReplyLogin"></div>' +
                '</div>' +
            '</div>' +
        '</div>';
    document.body.appendChild(swDetail);

    var detailItem = null;

    function closeSwDetail() {
        swDetail.style.display = 'none';
        detailItem = null;
    }

    function fmtTime(ts) {
        if (!ts) return '';
        var d = new Date(ts * 1000);
        function p(n) { return (n < 10 ? '0' : '') + n; }
        return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    }

    function updateReactBtns() {
        if (!detailItem) return;
        var likeBtn = swDetail.querySelector('#swLikeBtn');
        var favBtn = swDetail.querySelector('#swFavBtn');
        likeBtn.innerHTML = (detailItem.liked ? T('已点赞') : T('点赞')) + ' <b>' + num(detailItem.likes) + '</b>';
        likeBtn.classList.toggle('on', !!detailItem.liked);
        favBtn.innerHTML = (detailItem.fav ? T('已收藏') : T('收藏')) + ' <b>' + num(detailItem.favs) + '</b>';
        favBtn.classList.toggle('on', !!detailItem.fav);
    }

    function updateDetailStats() {
        if (!detailItem) return;
        swDetail.querySelector('#swDetailStats').innerHTML =
            '<span>' + T('下载') + ' ' + (downloads[detailItem.id] || 0) + '</span>' +
            '<span>' + T('浏览') + ' ' + num(detailItem.views) + '</span>' +
            '<span>' + T('点赞') + ' ' + num(detailItem.likes) + '</span>' +
            '<span>' + T('收藏') + ' ' + num(detailItem.favs) + '</span>';
    }

    function renderReplies() {
        var arr = (detailItem && detailItem.replies) || [];
        swDetail.querySelector('#swReplyHead').textContent = T('回复') + '（' + arr.length + '）';
        var listEl = swDetail.querySelector('#swReplyList');
        if (!arr.length) {
            listEl.innerHTML = '<div class="sw-reply-empty">' + T('暂无回复，来说两句吧') + '</div>';
            return;
        }
        listEl.innerHTML = arr.map(function(r) {
            var can = isAdmin() || r.mine;
            return '<div class="sw-reply-item" data-rid="' + esc(r.id) + '">' +
                '<div class="sw-reply-top">' +
                    '<span class="sw-reply-user">' + esc(r.username || '?') + '</span>' +
                    '<span class="sw-reply-time">' + esc(fmtTime(r.time)) + '</span>' +
                    (can ? '<button type="button" class="sw-reply-del">' + T('删除') + '</button>' : '') +
                '</div>' +
                '<div class="sw-reply-text">' + esc(r.text) + '</div>' +
            '</div>';
        }).join('');
        listEl.scrollTop = listEl.scrollHeight;
    }

    function refreshSwDetail() {
        var s = detailItem;
        if (!s) return;
        var cover = swDetail.querySelector('#swDetailCover');
        var oldImg = cover.querySelector('img');
        if (oldImg) oldImg.remove();
        var im = imgSrc(s);
        cover.className = 'tld-detail-cover' + (im ? '' : ' noimg');
        if (im) {
            var img = document.createElement('img');
            img.alt = s.name || '';
            if (im.fb) img.setAttribute('data-fb', im.fb);
            img.src = im.src;
            cover.appendChild(img);
        }
        swDetail.querySelector('#swDetailName').innerHTML = esc(s.name)
            + ' <span class="dl-cat-badge sw-detail-cat">' + esc(T(s.category || '其他')) + '</span>';
        var meta = [];
        if (s.version) meta.push('<span>' + T('版本') + ' <b>' + esc(s.version) + '</b></span>');
        if (s.date) meta.push('<span>' + T('日期') + ' <b>' + esc(s.date) + '</b></span>');
        if (s.size) meta.push('<span>' + T('大小') + ' <b>' + esc(s.size) + '</b></span>');
        if (s.author) meta.push('<span>' + T('作者') + ' <b>' + esc(s.author) + '</b></span>');
        if (s.uploader && !s.uploader_admin) meta.push('<span>' + T('上传') + ' <b>' + esc(s.uploader) + '</b></span>');
        swDetail.querySelector('#swDetailMeta').innerHTML = meta.join('');
        updateDetailStats();
        swDetail.querySelector('#swDetailDesc').textContent = s.desc || T('（暂无简介）');
        var dlBtn = swDetail.querySelector('#swDetailDl');
        dlBtn.textContent = T('下载');
        dlBtn.style.display = mirrors(s).length ? '' : 'none';
        updateReactBtns();
        var logged = !!getToken();
        swDetail.querySelector('#swReplyBox').style.display = logged ? '' : 'none';
        var loginEl = swDetail.querySelector('#swReplyLogin');
        loginEl.style.display = logged ? 'none' : '';
        loginEl.innerHTML = T('登录后即可点赞、收藏和回复，')
            + '<button type="button" id="swReplyLoginLink">' + T('点此登录') + '</button>';
        swDetail.querySelector('#swReplyInput').setAttribute('placeholder', T('写下你的回复...'));
        swDetail.querySelector('#swReplySend').textContent = T('发表回复');
        renderReplies();
    }

    function openSwDetail(item) {
        detailItem = item;
        refreshSwDetail();
        swDetail.style.display = 'flex';
        swDetail.querySelector('.tld-detail').scrollTop = 0;
        if (!viewedIds[item.id]) {
            viewedIds[item.id] = true;
            try { sessionStorage.setItem('viewed_res', JSON.stringify(viewedIds)); } catch (e) {}
            apiPost('/api/resource_view', { id: item.id }).then(function(res) {
                if (res && res.ok) {
                    item.views = res.views;
                    if (detailItem === item) updateDetailStats();
                    render();
                }
            }).catch(function() {});
        }
    }

    function doReact(action) {
        if (!detailItem) return;
        if (!getToken()) { goLogin(); return; }
        apiPost('/api/resource_react', { token: getToken(), id: detailItem.id, action: action }).then(function(res) {
            if (res && res.ok) {
                detailItem.likes = res.likes;
                detailItem.favs = res.favs;
                detailItem.liked = res.liked;
                detailItem.fav = res.fav;
                updateReactBtns();
                updateDetailStats();
                render();
            } else if (res && res.error && res.error.indexOf('登录') !== -1) {
                localStorage.removeItem('chat_token');
                goLogin();
            } else {
                toast((res && res.error) || T('操作失败'));
            }
        }).catch(function() { toast(T('无法连接服务器')); });
    }

    swDetail.querySelector('#swDetailClose').addEventListener('click', closeSwDetail);
    swDetail.addEventListener('click', function(e) { if (e.target === swDetail) closeSwDetail(); });
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && swDetail.style.display === 'flex') closeSwDetail();
    });
    swDetail.querySelector('#swDetailDl').addEventListener('click', function() {
        var s = detailItem;
        if (!s) return;
        closeSwDetail();
        goDetail(s);
    });
    swDetail.querySelector('#swLikeBtn').addEventListener('click', function() { doReact('like'); });
    swDetail.querySelector('#swFavBtn').addEventListener('click', function() { doReact('fav'); });
    swDetail.querySelector('#swReplySend').addEventListener('click', function() {
        if (!detailItem) return;
        if (!getToken()) { goLogin(); return; }
        var input = swDetail.querySelector('#swReplyInput');
        var text = input.value.trim();
        if (!text) { toast(T('回复内容不能为空')); return; }
        var btn = swDetail.querySelector('#swReplySend');
        btn.disabled = true;
        apiPost('/api/resource_reply', { token: getToken(), id: detailItem.id, text: text }).then(function(res) {
            btn.disabled = false;
            if (res && res.ok) {
                detailItem.replies = res.replies || [];
                input.value = '';
                renderReplies();
                render();
            } else {
                toast((res && res.error) || T('回复失败'));
            }
        }).catch(function() { btn.disabled = false; toast(T('无法连接服务器')); });
    });
    swDetail.querySelector('#swReplyLogin').addEventListener('click', function(e) {
        if (e.target.closest('#swReplyLoginLink')) goLogin();
    });
    // 手机端键盘弹出时，把回复输入框滚到可视区域，避免被键盘 / 浏览器工具栏挡住
    swDetail.querySelector('#swReplyInput').addEventListener('focus', function() {
        var input = this;
        setTimeout(function() {
            if (input.scrollIntoView) input.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }, 300);
    });
    swDetail.querySelector('#swReplyList').addEventListener('click', function(e) {
        var del = e.target.closest('.sw-reply-del');
        if (!del || !detailItem) return;
        var rid = del.closest('.sw-reply-item').getAttribute('data-rid');
        if (!confirm(T('确定删除这条回复吗？'))) return;
        apiPost('/api/resource_reply_del', { token: getToken(), id: detailItem.id, rid: rid }).then(function(res) {
            if (res && res.ok) {
                detailItem.replies = res.replies || [];
                renderReplies();
                render();
            } else {
                toast((res && res.error) || T('删除失败'));
            }
        }).catch(function() {});
    });

    // ---- 卡片操作 ----
    function handleAreaClick(e) {
        var card = e.target.closest('.software-card');
        if (!card) return;
        var id = card.getAttribute('data-id');
        var item = list.find(function(s) { return s.id === id; });
        if (e.target.closest('.download-btn')) {
            if (item) goDetail(item);
            return;
        }
        if (!item) return;
        if (e.target.closest('.dl-edit')) {
            if (canManage(item)) openModal(item);
            return;
        }
        if (e.target.closest('.dl-del')) {
            if (!canManage(item)) return;
            if (!confirm('确定删除「' + (item.name || '') + '」吗？删除后无法恢复。')) return;
            apiPost('/api/software_delete', { token: getToken(), id: id }).then(function(res) {
                if (res.ok) { toast('已删除'); load(); }
                else toast(res.error || '删除失败');
            }).catch(function() {});
            return;
        }
        var approveBtn = e.target.closest('.dl-approve');
        var rejectBtn = e.target.closest('.dl-reject');
        if (approveBtn || rejectBtn) {
            if (!isAdmin()) return;
            var act = rejectBtn ? 'reject' : 'approve';
            if (rejectBtn && !confirm('拒绝将删除「' + (item.name || '') + '」及其文件，确定？')) return;
            apiPost('/api/software_approve', { token: getToken(), id: id, action: act }).then(function(res) {
                if (res.ok) { toast(act === 'approve' ? '已通过审核' : '已拒绝并删除'); load(); }
                else toast(res.error || '操作失败');
            }).catch(function() {});
            return;
        }
        var pinBtn = e.target.closest('.pin-toggle');
        if (pinBtn) {
            if (!isAdmin()) return;
            var toPin = pinBtn.getAttribute('data-pinned') !== '1';
            apiPost('/api/resource_pin', { token: getToken(), id: id, pinned: toPin }).then(function(res) {
                if (res.ok) { toast(toPin ? '已置顶' : '已取消置顶'); load(); }
                else toast(res.error || '操作失败');
            }).catch(function() {});
            return;
        }
        var up = e.target.closest('.dl-up');
        var down = e.target.closest('.dl-down');
        if (up || down) {
            if (isAdmin()) {
                apiPost('/api/software_move', { token: getToken(), id: id, dir: up ? 'up' : 'down' }).then(function(res) {
                    if (res.ok) load();
                }).catch(function() {});
            }
            return;
        }
        openDetailOrModal(item);
    }
    if (grid) grid.addEventListener('click', handleAreaClick);
    if (dlLatestGrid) dlLatestGrid.addEventListener('click', handleAreaClick);
    if (dlHotGrid) dlHotGrid.addEventListener('click', handleAreaClick);
    if (shareGrid) shareGrid.addEventListener('click', handleAreaClick);
    if (homeFeatured) homeFeatured.addEventListener('click', handleAreaClick);

    // 首页轮播、置顶条、底部横条：点一下直接进详情
    document.addEventListener('click', function(e) {
        var item = e.target.closest('.bz-top-item, .bz-fix-item, .bz-fn-item');
        if (!item) return;
        var id = item.getAttribute('data-id');
        for (var i = 0; i < list.length; i++) {
            if (String(list[i].id) === String(id)) {
                openDetailOrModal(list[i]);
                return;
            }
        }
    });
    if (profileGrid) profileGrid.addEventListener('click', handleAreaClick);

    // ---- 我的：页面交互 ----
    function openProfileManage() {
        if (!profileManagePane) return;
        profileManagePane.style.display = '';
        loadProfileMe();
        if (profileListCard) {
            profileListCard.style.display = 'none';
            // 记住：关掉账号管理时要还原列表
            profileManagePane._restoreList = true;
        }
    }
    function closeProfileManage() {
        if (!profileManagePane) return;
        profileManagePane.style.display = 'none';
        if (profileManagePane._restoreList && profileListCard) {
            profileListCard.style.display = '';
            profileManagePane._restoreList = false;
        }
    }
    if (profileCard) {
        profileCard.addEventListener('click', function(e) {
            var btn = e.target.closest('[data-pact]');
            if (!btn) return;
            var act = btn.getAttribute('data-pact');
            if (act === 'login') { goLogin(); return; }
            if (act === 'account') { openProfileManage(); return; }
            if (act === 'logout') {
                var out = document.getElementById('logoutBtn');
                if (out) out.click();
            }
        });
    }
    if (profileManagePane) {
        profileManagePane.addEventListener('click', function(e) {
            var btn = e.target.closest('[data-pact]');
            if (btn && btn.getAttribute('data-pact') === 'manage-close') closeProfileManage();
        });
    }
    if (profileTabs) {
        profileTabs.addEventListener('click', function(e) {
            var tab = e.target.closest('.dl-tab');
            if (!tab) return;
            profileTab = tab.getAttribute('data-ptab') || 'fav';
            renderProfile();
        });
    }
    if (profileGoLibrary) profileGoLibrary.addEventListener('click', goLibrary);

    // ---- 我的：账号管理（头像上传 + 修改密码）----
    function setPmAvatar(url) {
        if (!pmAvatar) return;
        var name = (profileMe && profileMe.username) || getUsername() || '?';
        var safe = String(url || '').trim();
        // 只接受 http(s)、站内绝对路径和 data 图片，其余一律忽略，避免拼进 src 里注入
        if (safe && !/^(https?:)?\/\//i.test(safe) && safe.charAt(0) !== '/' && safe.indexOf('data:image/') !== 0) {
            safe = '';
        }
        if (safe) {
            safe = safe.replace(/["'<>]/g, function (c) {
                return '%' + c.charCodeAt(0).toString(16).toUpperCase();
            });
            pmAvatar.outerHTML = '<img class="avatar avatar-lg" id="pmAvatar" src="' + safe + '?t=' + Date.now() + '" alt="">';
            // outerHTML 之后旧节点已经脱离文档，重新取一次，否则第二次换头像就不生效了
            pmAvatar = document.getElementById('pmAvatar') || pmAvatar;
        } else {
            pmAvatar.textContent = name.charAt(0).toUpperCase();
        }
    }
    if (pmAvatarInput) {
        pmAvatarInput.addEventListener('change', function() {
            var file = pmAvatarInput.files[0];
            pmAvatarInput.value = '';
            if (!file) return;
            if (file.size > 5 * 1024 * 1024) {
                pmAvatarMsg.textContent = '图片太大（最大5MB）';
                return;
            }
            var reader = new FileReader();
            reader.onload = function() {
                apiPost('/api/avatar', { token: getToken(), image: reader.result }).then(function(res) {
                    if (res.ok) {
                        try { localStorage.setItem('chat_avatar', res.avatar || ''); } catch (e) {}
                        window.dispatchEvent(new Event('authchange'));
                        setPmAvatar(res.avatar);
                        if (pmAvatarMsg) {
                            pmAvatarMsg.style.color = '#7be3a8';
                            pmAvatarMsg.textContent = '头像已更新';
                            setTimeout(function() { pmAvatarMsg.textContent = ''; pmAvatarMsg.style.color = ''; }, 3000);
                        }
                        loadProfileMe();
                    } else {
                        pmAvatarMsg.textContent = res.error || '上传失败';
                    }
                }).catch(function() {
                    pmAvatarMsg.textContent = '无法连接服务器';
                });
            };
            reader.readAsDataURL(file);
        });
    }
    if (pmChangePwdForm) {
        pmChangePwdForm.addEventListener('submit', function(e) {
            e.preventDefault();
            if (pmPwdError) pmPwdError.textContent = '';
            apiPost('/api/change_password', {
                token: getToken(),
                old_password: document.getElementById('pmOldPwd').value,
                new_password: document.getElementById('pmNewPwd').value
            }).then(function(res) {
                if (res.ok) {
                    pmChangePwdForm.reset();
                    if (pmPwdError) { pmPwdError.style.color = '#7be3a8'; pmPwdError.textContent = '密码修改成功'; }
                    setTimeout(function() { if (pmPwdError) { pmPwdError.textContent = ''; pmPwdError.style.color = ''; } }, 3000);
                } else {
                    if (pmPwdError) pmPwdError.textContent = res.error || '修改失败';
                }
            }).catch(function() {
                if (pmPwdError) pmPwdError.textContent = '无法连接服务器';
            });
        });
    }

    // ---- 搜索框 / 排序 ----
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            query = searchInput.value.trim();
            render();
        });
        searchInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') { e.preventDefault(); query = searchInput.value.trim(); render(); }
        });
    }
    if (searchClear) {
        searchClear.addEventListener('click', function() {
            applyQuery('');
            if (searchInput) searchInput.focus();
        });
    }
    if (sortSelect) {
        sortSelect.addEventListener('change', function() {
            sortMode = sortSelect.value;
            render();
        });
    }
    if (emptyReset) {
        emptyReset.addEventListener('click', function() { applyQuery(''); if (searchInput) searchInput.focus(); });
    }
    var heroForm = document.getElementById('heroSearchForm');
    var heroInput = document.getElementById('heroSearchInput');
    var mobileQuery = window.matchMedia('(max-width: 640px)');
    function syncHeroPlaceholder() {
        if (!heroInput) return;
        heroInput.placeholder = T(mobileQuery.matches
            ? '搜索资源名称或作者…'
            : '搜索资源：工具、游戏、apk、软件…');
    }
    syncHeroPlaceholder();
    if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', syncHeroPlaceholder);
    if (heroForm) {
        heroForm.addEventListener('submit', function(e) {
            e.preventDefault();
            applyQuery(heroInput ? heroInput.value : '');
            goLibrary();
        });
    }
    document.querySelectorAll('.hero-tag, .portal-icon').forEach(function(tag) {
        tag.addEventListener('click', function() {
            var c = tag.getAttribute('data-cat');
            if (c !== null && c !== '') { applyCat(c); }
            else { applyQuery(tag.getAttribute('data-q') || ''); }
            goLibrary();
        });
    });
    var homeCatListEl = document.getElementById('homeCatList');
    if (homeCatListEl) {
        homeCatListEl.addEventListener('click', function(e) {
            var btn = e.target.closest('.portal-cat');
            if (!btn) return;
            applyCat(btn.getAttribute('data-cat') || '');
            goLibrary();
        });
    }
    var homeHotListEl = document.getElementById('homeHotList');
    if (homeHotListEl) {
        homeHotListEl.addEventListener('click', function(e) {
            var row = e.target.closest('.hot-row');
            if (!row) return;
            var id = row.getAttribute('data-id');
            for (var i = 0; i < list.length; i++) {
                if (String(list[i].id) === String(id)) {
                    openDetailOrModal(list[i]);
                    return;
                }
            }
        });
    }
    var bzLatestListEl = document.getElementById('bzLatestList');
    if (bzLatestListEl) {
        bzLatestListEl.addEventListener('click', function(e) {
            var row = e.target.closest('.hot-row');
            if (!row) return;
            var id = row.getAttribute('data-id');
            for (var i = 0; i < list.length; i++) {
                if (String(list[i].id) === String(id)) {
                    openDetailOrModal(list[i]);
                    return;
                }
            }
        });
    }
    var hotShuffleEl = document.getElementById('hotShuffle');
    if (hotShuffleEl) {
        hotShuffleEl.addEventListener('click', function() {
            hotOffset = (hotOffset + 6) % Math.max(1, list.length);
            render();
        });
    }
    var homeFeCatsEl = document.getElementById('homeFeaturedCats');
    if (homeFeCatsEl) {
        homeFeCatsEl.addEventListener('click', function(e) {
            var btn = e.target.closest('.ft-cat');
            if (!btn) return;
            homeCatMode = btn.getAttribute('data-hcat') || '全部';
            var all = homeFeCatsEl.querySelectorAll('.ft-cat');
            for (var i = 0; i < all.length; i++) all[i].classList.toggle('active', all[i] === btn);
            bzPage = 1;
            render();
        });
    }
    var homeFeSortsEl = document.getElementById('homeFeaturedSorts');
    if (homeFeSortsEl) {
        homeFeSortsEl.addEventListener('click', function(e) {
            var btn = e.target.closest('.ft-sort');
            if (!btn) return;
            homeSortMode = btn.getAttribute('data-hsort') || 'new';
            var all = homeFeSortsEl.querySelectorAll('.ft-sort');
            for (var i = 0; i < all.length; i++) all[i].classList.toggle('active', all[i] === btn);
            bzPage = 1;
            render();
        });
    }
    var bzPagerEl = document.getElementById('bzPager');
    if (bzPagerEl) {
        bzPagerEl.addEventListener('click', function(e) {
            var btn = e.target.closest('[data-bzpage]');
            if (!btn || btn.disabled) return;
            var v = btn.getAttribute('data-bzpage');
            if (v === 'prev') bzPage -= 1;
            else if (v === 'next') bzPage += 1;
            else bzPage = parseInt(v, 10) || 1;
            render();
            var head = document.querySelector('.bz-catheader');
            if (head) {
                var top = head.getBoundingClientRect().top + window.pageYOffset - 120;
                window.scrollTo({ top: top, behavior: 'smooth' });
            }
        });
    }
    if (viewAllBtn) {
        viewAllBtn.addEventListener('click', function() { applyQuery(''); goLibrary(); });
    }

    document.querySelectorAll('.nav-item').forEach(function(btn) {
        btn.addEventListener('click', function() {
            var page = btn.getAttribute('data-page');
            if (page === 'download') load();
            if (page === 'profile') {
                renderProfile();
                loadProfileMe();
                load();
            }
        });
    });

    window.addEventListener('langchange', function() { render(); syncAuthUI(); if (detailItem) refreshSwDetail(); });

    // 登录 / 退出后同步「我的」与收藏状态
    window.addEventListener('authchange', function() {
        profileMe = null;
        loadProfileMe();
        load();
        if (profileActive()) renderProfile();
    });

    // ---- 加载数据 ----
    function load() {
        function applyList(arr) { list = arr || []; render(); }

        // 先用仓库里的静态名单把页面撑起来，接口慢或者隧道卡住也不会白屏
        fetch('data/software.json').then(function(res) { return res.json(); }).then(function(arr) {
            if (!list.length) applyList(arr);
        }).catch(function() {});

        var tk = getToken();
        var ac = null;
        try { ac = window.AbortController ? new AbortController() : null; } catch (e) { ac = null; }
        if (ac) setTimeout(function() { try { ac.abort(); } catch (e) {} }, 8000);
        fetch('/api/software' + (tk ? '?token=' + encodeURIComponent(tk) : ''), ac ? { signal: ac.signal } : undefined)
            .then(function(res) { return res.json(); })
            .then(function(res) {
                // 接口返回空数组时不覆盖，免得把已经显示出来的静态名单清掉
                if (res && res.ok && res.software && res.software.length) applyList(res.software);
            })
            .catch(function() {});
    }

    fetch('/api/downloads').then(function(res) { return res.json(); }).then(function(res) {
        if (res && res.ok) { downloads = res.downloads || {}; if (list.length) render(); }
    }).catch(function() {});

    loadSettings();
    if (profileActive()) loadProfileMe();
    loadCategories();
    load();
})();

// ==================== 长途旅行模组下载（WorkshopTLD 社区库） ====================
(function() {
    var PAGE_SIZE = 12;
    var mods = [];            // 全部模组
    var filtered = [];        // 搜索+分类过滤后
    var page = 1;             // 当前页
    var activeCat = '全部';
    var loaded = false;
    var imgSource = 'gitlab'; // 图片源：gitlab（默认）/ server（本站缓存）
    var modSource = 'workshop-tld';
    var sourceList = [];

    var tabSite = document.getElementById('dlTabSite');
    var tabMods = document.getElementById('dlTabMods');
    var tabLoader = document.getElementById('dlTabLoader');
    var tabShare = document.getElementById('dlTabShare');
    var viewSite = document.getElementById('siteResView');
    var viewMods = document.getElementById('tldModsView');
    var viewLoader = document.getElementById('tldLoaderView');
    var viewShare = document.getElementById('shareResView');
    var siteTip = document.getElementById('siteTip');
    var grid = document.getElementById('tldGrid');
    var chips = document.getElementById('tldChips');
    var totalEl = document.getElementById('tldTotal');
    var emptyEl = document.getElementById('tldEmpty');
    var searchInput = document.getElementById('tldSearchInput');
    var searchClear = document.getElementById('tldSearchClear');
    var pager = document.getElementById('tldPager');
    var imgSelect = document.getElementById('tldImgSelect');
    var srcSelect = document.getElementById('tldSourceSelect');
    if (!grid || !viewSite) return;

    function T(s) { return window.T ? window.T(s) : s; }

    function toast(msg) {
        var el = document.createElement('div');
        el.className = 'site-toast';
        el.textContent = msg;
        document.body.appendChild(el);
        setTimeout(function() { el.classList.add('out'); }, 2200);
        setTimeout(function() { if (el.parentNode) el.remove(); }, 2800);
    }

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function escAttr(s) { return esc(s); }

    function normDate(d) {
        // 源格式 DD/MM/YYYY → YYYY-MM-DD
        var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(d || '').trim());
        if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
        return String(d || '');
    }

    function coverUrl(m) {
        var u = m.PictureLink || '';
        if (!u) return '';
        if (imgSource === 'server') {
            return '/api/tldimg?u=' + encodeURIComponent(u);
        }
        return u;
    }

    function fillSources() {
        if (!srcSelect) return;
        srcSelect.innerHTML = sourceList.map(function(s) {
            return '<option value="' + escAttr(s.id) + '">' + esc(T(s.label)) + '</option>';
        }).join('');
        srcSelect.value = modSource;
    }

    function renderChips() {
        var counts = {};
        mods.forEach(function(m) {
            var c = String(m.Category || '').trim() || '未分类';
            counts[c] = (counts[c] || 0) + 1;
        });
        var names = Object.keys(counts).sort(function(a, b) { return counts[b] - counts[a]; });
        names.unshift('全部');
        chips.innerHTML = names.map(function(c) {
            var n = c === '全部' ? mods.length : counts[c];
            return '<button type="button" class="tld-chip' + (c === activeCat ? ' active' : '') + '" data-cat="' + escAttr(c) + '">' +
                esc(T(c)) + ' <span>' + n + '</span></button>';
        }).join('');
    }

    function applyFilter() {
        var q = (searchInput.value || '').trim().toLowerCase();
        filtered = mods.filter(function(m) {
            if (activeCat !== '全部') {
                var c = String(m.Category || '').trim() || '未分类';
                if (c !== activeCat) return false;
            }
            if (!q) return true;
            return (m.Name || '').toLowerCase().indexOf(q) !== -1 ||
                (m.Author || '').toLowerCase().indexOf(q) !== -1 ||
                (m.Description || '').toLowerCase().indexOf(q) !== -1 ||
                (m.FileName || '').toLowerCase().indexOf(q) !== -1;
        });
        page = 1;
        renderGrid();
    }

    function renderGrid() {
        var totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
        if (page > totalPages) page = totalPages;
        if (page < 1) page = 1;
        var start = (page - 1) * PAGE_SIZE;
        var slice = filtered.slice(start, start + PAGE_SIZE);
        totalEl.textContent = T('共 ') + filtered.length + T(' 个模组');
        if (!slice.length) {
            grid.innerHTML = '';
            emptyEl.style.display = 'flex';
            pager.innerHTML = '';
            return;
        }
        emptyEl.style.display = 'none';
        grid.innerHTML = slice.map(function(m, i) {
            var idx = start + i;
            var cat = esc(String(m.Category || '').trim() || '未分类');
            var img = coverUrl(m);
            var imgHtml = img
                ? '<img loading="lazy" src="' + escAttr(img) + '" data-fallback="' + escAttr(m.PictureLink || '') + '" alt="' + escAttr(m.Name) + '" onerror="var fb=this.getAttribute(\'data-fallback\');if(fb&&this.src.indexOf(\'/api/tldimg\')!==-1){this.src=fb;}else{this.style.display=\'none\';this.parentElement.classList.add(\'noimg\');}">'
                : '';
            var date = esc(normDate(m.Date));
            var ver = esc(m.Version || '');
            return '<div class="software-card tld-mod rising" data-tldopen="' + idx + '" style="animation-delay:' + Math.min(i, 12) * 40 + 'ms">' +
                '<div class="software-img tld-img">' + imgHtml +
                    (img ? '' : '<span class="tld-noimg-text">🚗</span>') +
                    '<span class="tld-cat">' + cat + '</span>' +
                '</div>' +
                '<div class="software-info">' +
                    '<div class="tld-name-row"><span class="software-name tld-name">' + esc(m.Name || '未命名模组') + '</span>' +
                    (ver ? '<span class="tld-ver">v' + esc(ver) + '</span>' : '') + '</div>' +
                    '<div class="tld-meta"><span>' + T('作者 ') + esc(m.Author || '未知') + '</span>' +
                    (date ? '<span>' + date + '</span>' : '') +
                    (m.Dependency ? '<span>' + T('依赖 ') + esc(m.Dependency) + '</span>' : '') + '</div>' +
                    '<div class="tld-desc">' + esc(m.Description || '') + '</div>' +
                    '<div class="tld-actions">' +
                        (m.Link ? '<button type="button" class="f-btn primary tld-dl" data-tlddl="' + idx + '">' + T('下载模组') + '</button>' : '') +
                        '<button type="button" class="f-btn tld-detail-btn" data-tldopen="' + idx + '">' + T('详情') + '</button>' +
                    '</div>' +
                '</div>' +
            '</div>';
        }).join('');
        if (window.__applyLangText) window.__applyLangText(grid);
        renderPager(totalPages);
    }

    // ---- 分页控件 ----
    function renderPager(totalPages) {
        if (totalPages <= 1) { pager.innerHTML = ''; return; }
        var html = '';
        html += '<button type="button" class="tld-page-btn nav' + (page === 1 ? ' disabled' : '') + '" data-page="' + (page - 1) + '">' + T('上一页') + '</button>';
        var nums = [];
        var from = Math.max(1, page - 2);
        var to = Math.min(totalPages, from + 4);
        from = Math.max(1, to - 4);
        for (var n = from; n <= to; n++) nums.push(n);
        if (from > 1) {
            nums.unshift(1);
            if (from > 2) nums.splice(1, 0, 0);
        }
        if (to < totalPages) {
            if (to < totalPages - 1) nums.push(0);
            nums.push(totalPages);
        }
        nums.forEach(function(n) {
            if (n === 0) {
                html += '<span class="tld-page-gap">…</span>';
            } else {
                html += '<button type="button" class="tld-page-btn' + (n === page ? ' active' : '') + '" data-page="' + n + '">' + n + '</button>';
            }
        });
        html += '<button type="button" class="tld-page-btn nav' + (page === totalPages ? ' disabled' : '') + '" data-page="' + (page + 1) + '">' + T('下一页') + '</button>';
        pager.innerHTML = html;
    }

    if (pager) {
        pager.addEventListener('click', function(e) {
            var b = e.target.closest('.tld-page-btn');
            if (!b || b.classList.contains('disabled')) return;
            var p = parseInt(b.getAttribute('data-page'), 10);
            if (!p) return;
            page = p;
            renderGrid();
            var panel = document.getElementById('download-page');
            if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    }

    // ---- 下载方式弹窗（保存到 Mods 文件夹 / 普通下载） ----
    var dlMask = document.createElement('div');
    dlMask.className = 'dl-mask';
    dlMask.id = 'tldDlMask';
    dlMask.style.display = 'none';
    dlMask.innerHTML =
        '<div class="dl-modal dl-choice">' +
            '<h3>' + T('选择下载方式') + '</h3>' +
            '<div class="dl-choice-name" id="tldDlName"></div>' +
            '<div class="dl-choice-list">' +
                '<button type="button" class="f-btn dl-choice-btn primary" id="tldSaveMods">💾 ' + T('保存到游戏 Mods 文件夹') + '<em>' + T('默认 文档\\TheLongDrive\\Mods，选择一次后自动记住') + '</em></button>' +
                '<button type="button" class="f-btn dl-choice-btn" id="tldSaveDl">⬇ ' + T('普通下载') + '<em>' + T('保存到浏览器下载目录') + '</em></button>' +
            '</div>' +
            '<div class="tld-dl-status" id="tldDlStatus"></div>' +
            '<div class="tld-dl-tip" id="tldDlTip"></div>' +
            '<div class="compose-btns"><button type="button" class="f-btn" id="tldDlCancel">' + T('取消') + '</button></div>' +
        '</div>';
    document.body.appendChild(dlMask);

    var dlName = dlMask.querySelector('#tldDlName');
    var dlStatus = dlMask.querySelector('#tldDlStatus');
    var dlTip = dlMask.querySelector('#tldDlTip');
    var saveModsBtn = dlMask.querySelector('#tldSaveMods');
    var saveDlBtn = dlMask.querySelector('#tldSaveDl');
    var currentMod = null;

    function closeTldDl() { dlMask.style.display = 'none'; }

    function openTldDl(m) {
        currentMod = m;
        var h3 = dlMask.querySelector('h3');
        if (h3) h3.textContent = T('选择下载方式');
        saveModsBtn.innerHTML = '💾 ' + T('保存到游戏 Mods 文件夹') + '<em>' + T('默认 文档\\TheLongDrive\\Mods，选择一次后自动记住') + '</em>';
        saveDlBtn.innerHTML = '⬇ ' + T('普通下载') + '<em>' + T('保存到浏览器下载目录') + '</em>';
        var cancel = dlMask.querySelector('#tldDlCancel');
        if (cancel) cancel.textContent = T('取消');
        dlName.textContent = (m.Name || '') + (m.Version ? ' · v' + m.Version : '') + (m.FileName ? '  →  ' + m.FileName : '');
        dlStatus.textContent = '';
        dlStatus.className = 'tld-dl-status';
        var fsOk = !!(window.showDirectoryPicker && window.isSecureContext);
        saveModsBtn.disabled = !fsOk;
        dlTip.textContent = fsOk
            ? T('提示：首次保存会请你选择 文档\\TheLongDrive\\Mods 文件夹，只选一次，之后所有模组自动写入')
            : T('当前浏览器不支持直接保存到文件夹（需 Chrome / Edge），可先用普通下载');
        dlMask.style.display = 'flex';
    }

    // IndexedDB 存目录句柄，记住用户选的 Mods 文件夹
    function idb() {
        return new Promise(function(resolve, reject) {
            var rq = indexedDB.open('tld-mods-db', 1);
            rq.onupgradeneeded = function() { rq.result.createObjectStore('kv'); };
            rq.onsuccess = function() { resolve(rq.result); };
            rq.onerror = function() { reject(rq.error); };
        });
    }
    function idbGet(key) {
        return idb().then(function(db) {
            return new Promise(function(resolve, reject) {
                var rq = db.transaction('kv', 'readonly').objectStore('kv').get(key);
                rq.onsuccess = function() { resolve(rq.result || null); };
                rq.onerror = function() { reject(rq.error); };
            });
        }).catch(function() { return null; });
    }
    function idbSet(key, val) {
        return idb().then(function(db) {
            return new Promise(function(resolve, reject) {
                var tx = db.transaction('kv', 'readwrite');
                tx.objectStore('kv').put(val, key);
                tx.oncomplete = function() { resolve(); };
                tx.onerror = function() { reject(tx.error); };
            });
        }).catch(function() {});
    }
    function idbDel(key) {
        return idb().then(function(db) {
            return new Promise(function(resolve) {
                var tx = db.transaction('kv', 'readwrite');
                tx.objectStore('kv')['delete'](key);
                tx.oncomplete = function() { resolve(); };
                tx.onerror = function() { resolve(); };
            });
        }).catch(function() {});
    }

    function saveToMods(m) {
        dlStatus.className = 'tld-dl-status';
        dlStatus.textContent = T('正在准备…');
        idbGet('modsDir').then(function(dir) {
            if (!dir) return null;
            // 已记住的目录：确认权限（浏览器可能要求重新授权）
            if (!dir.queryPermission) return dir;
            return Promise.resolve(dir.queryPermission({ mode: 'readwrite' })).then(function(p) {
                if (p === 'granted') return dir;
                return Promise.resolve(dir.requestPermission({ mode: 'readwrite' })).then(function(p2) {
                    if (p2 === 'granted') return dir;
                    return null;
                });
            });
        }).then(function(dir) {
            var pick;
            if (dir) {
                pick = Promise.resolve(dir);
            } else {
                pick = window.showDirectoryPicker({ id: 'tldModsDir', startIn: 'documents', mode: 'readwrite' })
                    .then(function(d) { idbSet('modsDir', d); return d; });
            }
            return pick.then(function(d) {
                dlStatus.textContent = T('正在下载 ') + (m.FileName || 'mod') + ' …';
                return fetch(tldFileUrl(m)).then(function(resp) {
                    if (!resp.ok) throw new Error('HTTP ' + resp.status);
                    return resp.blob();
                }).then(function(blob) {
                    return d.getFileHandle(m.FileName || 'mod.dll', { create: true }).then(function(fh) {
                        return fh.createWritable().then(function(w) {
                            return w.write(blob).then(function() { return w.close(); });
                        });
                    });
                });
            });
        }).then(function() {
            dlStatus.className = 'tld-dl-status ok';
            dlStatus.textContent = '✓ ' + T('已保存到所选文件夹，进游戏即可生效');
            setTimeout(closeTldDl, 1600);
        }).catch(function(err) {
            if (err && err.name === 'AbortError') { dlStatus.textContent = ''; return; } // 用户取消选目录
            dlStatus.className = 'tld-dl-status err';
            dlStatus.textContent = '✗ ' + ((err && err.message) || T('保存失败，可换普通下载'));
        });
    }

    // 模组下载地址：文件名放进 URL 路径，避免隧道网关丢掉 Content-Disposition 后
    // 手机浏览器把文件存成无扩展名的 "tldfile"
    function tldFileUrl(m) {
        var name = m.FileName || 'mod.dll';
        var fileUrl = '/api/tldfile/' + encodeURIComponent(name) + '?u=' + encodeURIComponent(m.Link);
        return window.__apiUrl ? window.__apiUrl(fileUrl) : fileUrl;
    }

    function plainDownload(m) {
        var a = document.createElement('a');
        var fileUrl = tldFileUrl(m);
        // 线上必须走后端隧道的绝对地址，否则会打到 GitHub Pages 静态站（404，浏览器提示「无法下载 - 没有文件」）
        a.href = fileUrl;
        a.download = m.FileName || 'mod.dll';
        document.body.appendChild(a);
        a.click();
        a.remove();
        closeTldDl();
        toast(T('已开始下载到浏览器下载目录'));
    }

    saveModsBtn.addEventListener('click', function() { if (currentMod) saveToMods(currentMod); });
    saveDlBtn.addEventListener('click', function() { if (currentMod) plainDownload(currentMod); });
    dlMask.querySelector('#tldDlCancel').addEventListener('click', closeTldDl);
    dlMask.addEventListener('click', function(e) { if (e.target === dlMask) closeTldDl(); });

    // ---- 模组详情页 ----
    var detail = document.createElement('div');
    detail.className = 'tld-detail-mask';
    detail.id = 'tldDetailMask';
    detail.style.display = 'none';
    detail.innerHTML =
        '<div class="tld-detail" role="dialog" aria-modal="true">' +
            '<div class="tld-detail-cover" id="tldDetailCover">' +
                '<button type="button" class="tld-detail-close" id="tldDetailClose">✕</button>' +
            '</div>' +
            '<div class="tld-detail-body">' +
                '<div class="tld-detail-name" id="tldDetailName"></div>' +
                '<div class="tld-detail-meta" id="tldDetailMeta"></div>' +
                '<div class="tld-detail-desc" id="tldDetailDesc"></div>' +
                '<div class="tld-detail-actions">' +
                    '<button type="button" class="f-btn primary" id="tldDetailDl">' + T('下载模组') + '</button>' +
                    '<button type="button" class="f-btn" id="tldDetailBack">' + T('返回列表') + '</button>' +
                '</div>' +
            '</div>' +
        '</div>';
    document.body.appendChild(detail);

    var detailCover = detail.querySelector('#tldDetailCover');
    var detailName = detail.querySelector('#tldDetailName');
    var detailMeta = detail.querySelector('#tldDetailMeta');
    var detailDesc = detail.querySelector('#tldDetailDesc');
    var detailDlBtn = detail.querySelector('#tldDetailDl');
    var detailMod = null;

    function closeTldDetail() {
        detail.style.display = 'none';
        detailMod = null;
    }

    function openTldDetail(m) {
        detailMod = m;
        detailDlBtn.textContent = T('下载模组');
        var backBtn = detail.querySelector('#tldDetailBack');
        if (backBtn) backBtn.textContent = T('返回列表');
        var ver = String(m.Version || '');
        detailName.textContent = (m.Name || '未命名模组');
        if (ver) {
            var vspan = document.createElement('span');
            vspan.className = 'tld-ver';
            vspan.textContent = 'v' + ver;
            detailName.appendChild(document.createTextNode(' '));
            detailName.appendChild(vspan);
        }
        var meta = [];
        meta.push('<span>' + T('作者 ') + '<b>' + esc(m.Author || '未知') + '</b></span>');
        var d = normDate(m.Date);
        if (d) meta.push('<span><b>' + esc(d) + '</b></span>');
        if (m.Dependency) meta.push('<span>' + T('依赖 ') + '<b>' + esc(m.Dependency) + '</b></span>');
        if (m.FileName) meta.push('<span>' + esc(m.FileName) + '</span>');
        detailMeta.innerHTML = meta.join('');
        detailDesc.textContent = m.Description || T('（暂无简介）');

        var oldImg = detailCover.querySelector('img');
        if (oldImg) oldImg.remove();
        var img = coverUrl(m);
        detailCover.className = 'tld-detail-cover' + (img ? '' : ' noimg');
        if (img) {
            var im = document.createElement('img');
            im.alt = m.Name || '';
            im.onerror = function() {
                if (m.PictureLink && im.src.indexOf('/api/tldimg') !== -1) { im.src = m.PictureLink; return; }
                im.style.display = 'none';
                detailCover.classList.add('noimg');
            };
            im.src = img;
            detailCover.appendChild(im);
        }
        detailDlBtn.style.display = m.Link ? '' : 'none';
        detail.style.display = 'flex';
        detail.querySelector('.tld-detail').scrollTop = 0;
    }

    detail.querySelector('#tldDetailClose').addEventListener('click', closeTldDetail);
    detail.querySelector('#tldDetailBack').addEventListener('click', closeTldDetail);
    detailDlBtn.addEventListener('click', function() {
        var m = detailMod;
        if (!m) return;
        closeTldDetail();
        openTldDl(m);
    });
    detail.addEventListener('click', function(e) { if (e.target === detail) closeTldDetail(); });
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && detail.style.display === 'flex') closeTldDetail();
    });

    grid.addEventListener('click', function(e) {
        var btn = e.target.closest('[data-tlddl]');
        if (btn) {
            var idx = parseInt(btn.getAttribute('data-tlddl'), 10);
            var m = filtered[idx];
            if (m && m.Link) openTldDl(m);
            return;
        }
        var openEl = e.target.closest('[data-tldopen]');
        if (openEl) {
            var oi = parseInt(openEl.getAttribute('data-tldopen'), 10);
            if (filtered[oi]) openTldDetail(filtered[oi]);
        }
    });

    // ---- 视图切换 ----
    // 顶部标签栏已经去掉，改由顶栏「资源库」下拉决定：?tab=mods / ?tab=share，
    // 不带参数就是网站资源
    var PAGE_TITLE = {
        site: { h1: '资源库', crumb: '资源库' },
        mods: { h1: '长途旅行模组', crumb: '长途旅行模组' },
        share: { h1: '玩家分享', crumb: '玩家分享' }
    };

    function setPageTitle(which) {
        var t = PAGE_TITLE[which] || PAGE_TITLE.site;
        var h1 = document.querySelector('.bz-headcat h1');
        if (h1) h1.textContent = T(t.h1);
        var crumb = document.querySelector('.bz-crumb span:last-child');
        if (crumb && !crumb.classList.contains('sep')) crumb.textContent = T(t.crumb);
        var total = document.getElementById('dlTotal');
        if (total) total.style.display = which === 'site' ? '' : 'none';
        document.title = T(t.h1) + ' - BENBAIJIE 资源下载站';
    }

    function switchTab(which) {
        var toSite = which === 'site';
        var toMods = which === 'mods';
        var toLoader = which === 'loader';
        var toShare = which === 'share';
        if (tabSite) { tabSite.classList.toggle('active', toSite); tabSite.setAttribute('aria-selected', String(toSite)); }
        if (tabMods) { tabMods.classList.toggle('active', toMods); tabMods.setAttribute('aria-selected', String(toMods)); }
        if (tabLoader) { tabLoader.classList.toggle('active', toLoader); tabLoader.setAttribute('aria-selected', String(toLoader)); }
        if (tabShare) { tabShare.classList.toggle('active', toShare); tabShare.setAttribute('aria-selected', String(toShare)); }
        viewSite.style.display = toSite ? '' : 'none';
        if (siteTip) siteTip.style.display = toSite ? '' : 'none';
        if (viewMods) viewMods.style.display = toMods ? '' : 'none';
        if (viewLoader) viewLoader.style.display = toLoader ? '' : 'none';
        if (viewShare) viewShare.style.display = toShare ? '' : 'none';
        if (toMods && !loaded) loadMods();
        if (toLoader && window.__loaderInit) window.__loaderInit();
        setPageTitle(which);
    }
    if (tabSite) tabSite.addEventListener('click', function() { switchTab('site'); });
    if (tabMods) tabMods.addEventListener('click', function() { switchTab('mods'); });
    if (tabLoader) tabLoader.addEventListener('click', function() { switchTab('loader'); });
    if (tabShare) tabShare.addEventListener('click', function() { switchTab('share'); });

    (function initViewFromUrl() {
        var want = '';
        try {
            want = (new URLSearchParams(location.search).get('tab') || '').toLowerCase();
        } catch (e) { want = ''; }
        if (want !== 'mods' && want !== 'share' && want !== 'loader') want = 'site';
        switchTab(want);
    })();

    // ---- 搜索 ----
    var searchTimer = null;
    searchInput.addEventListener('input', function() {
        searchClear.style.display = searchInput.value ? 'block' : 'none';
        clearTimeout(searchTimer);
        searchTimer = setTimeout(applyFilter, 200);
    });
    searchClear.addEventListener('click', function() {
        searchInput.value = '';
        searchClear.style.display = 'none';
        applyFilter();
        searchInput.focus();
    });
    document.getElementById('tldEmptyReset').addEventListener('click', function() {
        searchInput.value = '';
        searchClear.style.display = 'none';
        activeCat = '全部';
        renderChips();
        applyFilter();
    });
    chips.addEventListener('click', function(e) {
        var b = e.target.closest('.tld-chip');
        if (!b) return;
        activeCat = b.getAttribute('data-cat') || '全部';
        renderChips();
        applyFilter();
    });

    // ---- 图片源 / 模组源 切换 ----
    if (imgSelect) {
        imgSelect.value = imgSource;
        imgSelect.addEventListener('change', function() {
            imgSource = imgSelect.value === 'server' ? 'server' : 'gitlab';
            if (loaded) renderGrid();
        });
    }
    if (srcSelect) {
        srcSelect.addEventListener('change', function() {
            modSource = srcSelect.value || 'workshop-tld';
            loaded = false;
            loadMods();
        });
    }

    // ---- 加载数据 ----
    function loadMods() {
        fetch('/api/tldmods?source=' + encodeURIComponent(modSource))
            .then(function(res) { return res.json(); })
            .then(function(res) {
                if (res && res.ok && res.mods && res.mods.length) {
                    mods = res.mods;
                    if (res.sources && srcSelect) {
                        sourceList = res.sources;
                        modSource = res.source || modSource;
                        fillSources();
                    }
                    ready();
                    return;
                }
                throw new Error('no api');
            })
            .catch(function() {
                // 静态站兜底：仓库内缓存文件
                fetch('data/tld_mods_cache.json').then(function(res) { return res.json(); }).then(function(c) {
                    mods = (c && (c.mods || c.Mods)) || [];
                    ready();
                }).catch(function() { ready(); });
            });
    }

    function ready() {
        loaded = true;
        renderChips();
        applyFilter();
    }

    window.addEventListener('langchange', function() {
        fillSources();
        if (loaded) { renderChips(); renderGrid(); }
    });
})();

// ==================== 模组加载器（TLDLoader 安装 / 卸载） ====================
(function() {
    var fsOk = !!(window.showDirectoryPicker && window.isSecureContext);
    var gameDir = null;
    var docsDir = null;
    var info = null;
    var variant = 'old';

    var el = {
        pickGame: document.getElementById('loaderPickGame'),
        pickGameModify: document.getElementById('loaderPickGameModify'),
        refreshState: document.getElementById('loaderRefreshState'),
        scanSteam: document.getElementById('loaderScanSteam'),
        pickDocs: document.getElementById('loaderPickDocs'),
        installOld: document.getElementById('loaderInstallOld'),
        update: document.getElementById('loaderUpdate'),
        installBtn: document.getElementById('loaderInstallBtn'),
        uninstall: document.getElementById('loaderUninstall'),
        about: document.getElementById('loaderAbout'),
        gamePath: document.getElementById('loaderGamePath'),
        docsPath: document.getElementById('loaderDocsPath'),
        state: document.getElementById('loaderState'),
        note: document.getElementById('loaderVariantNote'),
        log: document.getElementById('loaderLog')
    };
    if (!el.pickGame) return;

    function T(s) { return window.T ? window.T(s) : s; }

    function logLine(msg) {
        var stamp = new Date().toLocaleTimeString();
        if (el.log.textContent === '等待操作…') el.log.textContent = '';
        el.log.textContent += '[' + stamp + '] ' + msg + '\n';
        el.log.scrollTop = el.log.scrollHeight;
    }

    function setState(text, cls) {
        el.state.textContent = T(text);
        el.state.className = 'loader-state' + (cls ? ' ' + cls : '');
    }

    // ---- IndexedDB 记住目录句柄 ----
    function idb() {
        return new Promise(function(resolve, reject) {
            var rq = indexedDB.open('tld-mods-db', 1);
            rq.onupgradeneeded = function() { rq.result.createObjectStore('kv'); };
            rq.onsuccess = function() { resolve(rq.result); };
            rq.onerror = function() { reject(rq.error); };
        });
    }
    function idbGet(key) {
        return idb().then(function(db) {
            return new Promise(function(resolve) {
                var rq = db.transaction('kv', 'readonly').objectStore('kv').get(key);
                rq.onsuccess = function() { resolve(rq.result || null); };
                rq.onerror = function() { resolve(null); };
            });
        }).catch(function() { return null; });
    }
    function idbSet(key, val) {
        return idb().then(function(db) {
            return new Promise(function(resolve) {
                var tx = db.transaction('kv', 'readwrite');
                tx.objectStore('kv').put(val, key);
                tx.oncomplete = function() { resolve(); };
                tx.onerror = function() { resolve(); };
            });
        }).catch(function() {});
    }

    function askDir(id, startIn) {
        // 部分旧版 Chrome 不支持 id / startIn 参数，失败时退回最简调用
        return window.showDirectoryPicker({ id: id, startIn: startIn || 'documents', mode: 'readwrite' })
            .catch(function(err) {
                if (err && (err.name === 'TypeError' || err.name === 'NotSupportedError')) {
                    return window.showDirectoryPicker({ mode: 'readwrite' });
                }
                throw err;
            });
    }

    function ensurePermission(dir) {
        if (!dir || !dir.queryPermission) return Promise.resolve(dir);
        return Promise.resolve(dir.queryPermission({ mode: 'readwrite' })).then(function(p) {
            if (p === 'granted') return dir;
            return Promise.resolve(dir.requestPermission({ mode: 'readwrite' })).then(function(p2) {
                return p2 === 'granted' ? dir : null;
            });
        });
    }

    function hasManaged(dir) {
        // 校验目录里是否有 TheLongDrive_Data\Managed
        var names = ['TheLongDrive_Data', 'thelongdrive_data', 'TheLongdrive_Data'];
        var i = 0;
        function tryNext() {
            if (i >= names.length) return Promise.resolve(null);
            var n = names[i++];
            return dir.getDirectoryHandle(n).then(function(d) {
                return d.getDirectoryHandle('Managed').then(function(m) { return m; }).catch(function() {
                    var ml = ['managed', 'Managed'];
                    return ml.reduce(function(p, name) {
                        return p.catch(function() { return d.getDirectoryHandle(name); });
                    }, Promise.reject());
                });
            }).catch(tryNext);
        }
        return tryNext();
    }

    function fetchBlob(url) {
        return fetch(url).then(function(r) {
            if (!r.ok) throw new Error('下载失败 HTTP ' + r.status);
            return r.blob();
        });
    }

    function writeFile(dir, name, blob) {
        return dir.getFileHandle(name, { create: true }).then(function(fh) {
            return fh.createWritable().then(function(w) {
                return w.write(blob).then(function() { return w.close(); });
            });
        });
    }

    function writeFromUrl(dir, name, url, label) {
        return fetchBlob(url).then(function(blob) {
            return writeFile(dir, name, blob).then(function() {
                logLine('安装：' + (label || name) + '（' + Math.round(blob.size / 1024) + ' KB）');
            });
        });
    }

    function removeIfExists(dir, name) {
        if (!dir) return Promise.resolve();
        return dir.removeEntry(name).then(function() {
            logLine('删除：' + name);
        }).catch(function() {});
    }

    // ---- 选择目录（返回 Promise，便于安装流程自动串起来） ----
    function setGamePath(text) {
        if (el.gamePath.value !== undefined) el.gamePath.value = text;
        else el.gamePath.textContent = text;
    }
    function setDocsPath(text) {
        el.docsPath.textContent = T(text);
    }
    function updateDocsText() {
        setDocsPath(docsDir ? T('已记住：') + docsDir.name : '未选择（点右侧按钮，打开的窗口已定位到「文档」，直接确认即可）');
    }

    function chooseGameDir() {
        if (!fsOk) return Promise.reject(new Error('当前浏览器不支持目录写入（需 Chrome / Edge + https/localhost）'));
        return askDir('tldGameDir', 'desktop').then(function(dir) {
            return hasManaged(dir).then(function(managed) {
                if (!managed) throw new Error('该目录不含 TheLongDrive_Data\\Managed，请选择游戏根目录（含 TheLongDrive.exe 的那个）');
                gameDir = dir;
                idbSet('gameDir', dir);
                setGamePath(dir.name + '\\（TheLongDrive_Data\\Managed 已找到）');
                logLine('游戏目录已就绪：' + dir.name);
                checkState();
                return dir;
            });
        });
    }

    function chooseDocsDir() {
        if (!fsOk) return Promise.reject(new Error('当前浏览器不支持目录写入（需 Chrome / Edge + https/localhost）'));
        logLine('已打开系统窗口并定位到「文档」，直接点「选择文件夹」即可');
        return askDir('tldDocsDir', 'documents').then(function(dir) {
            docsDir = dir;
            idbSet('docsDir', dir);
            updateDocsText();
            logLine('文档目录已就绪：' + dir.name);
            return dir;
        });
    }

    // 安装时如果还没有目录，自动串联弹出选择框（用户只需点一次确认）
    function ensureGame() {
        if (gameDir) {
            return ensurePermission(gameDir).then(function(g) {
                gameDir = g || gameDir;
                return g ? g : chooseGameDir();
            });
        }
        return chooseGameDir();
    }

    function ensureDocs() {
        if (docsDir) {
            return ensurePermission(docsDir).then(function(d) {
                docsDir = d || docsDir;
                return d ? d : chooseDocsDir();
            });
        }
        return chooseDocsDir();
    }

    function pickGame() {
        chooseGameDir().catch(function(err) {
            if (err && err.name === 'AbortError') return;
            logLine('✗ ' + (err.message || err));
        });
    }

    function pickDocs() {
        chooseDocsDir().catch(function(err) {
            if (err && err.name === 'AbortError') return;
            logLine('✗ ' + (err.message || err));
        });
    }

    function scanSteam() {
        logLine('正在寻找游戏路径（扫描 Steam 库）…');
        fetch('/api/loader/steam').then(function(r) { return r.json(); }).then(function(res) {
            var paths = (res && res.paths) || [];
            if (!paths.length) {
                logLine('未在 Steam 标准目录找到 TheLongDrive，请点「手动寻找路径」选择游戏根目录。');
                return;
            }
            paths.forEach(function(p) { logLine('找到：' + p); });
            logLine('提示：浏览器不允许网页自行指定任意路径，请点「手动寻找路径」，在弹出的窗口里进入上面的目录。');
            setGamePath('Steam 中检测到：' + paths[0]);
        }).catch(function() { logLine('扫描失败：网站后端不可用'); });
    }

    // ---- 状态检测 ----
    function checkState() {
        if (!gameDir) { setState('未选择游戏目录', ''); return; }
        hasManaged(gameDir).then(function(managed) {
            if (!managed) { setState('目录无效', 'err'); return; }
            return managed.getFileHandle('TLDLoader.dll').then(function() {
                setState('已安装', 'ok');
            }).catch(function() {
                setState(gameDir ? '未安装' : '未检测', '');
            });
        });
    }

    // ---- 安装 ----
    function ensureDirs() {
        return ensureGame().then(function() { return ensureDocs(); });
    }

    function getInfo() {
        return fetch('/api/loader/info').then(function(r) { return r.json(); }).then(function(res) {
            var map = {};
            (res.files || []).forEach(function(f) { map[f.key] = f; });
            info = map;
            return map;
        });
    }

    function assetsStep(map) {
        var docsRoot = docsDir;
        var step = docsRoot.name === 'TheLongDrive'
            ? Promise.resolve(docsRoot)
            : docsRoot.getDirectoryHandle('TheLongDrive', { create: true });
        return step.then(function(tld) {
            return tld.getDirectoryHandle('Mods', { create: true });
        }).then(function(mods) {
            return mods.getDirectoryHandle('Assets', { create: true });
        }).then(function(assets) {
            return assets.getDirectoryHandle('TLDLoader_Core', { create: true }).then(function(core) {
                return writeFromUrl(core, 'core.unity3d', map.core.url, 'Assets\\TLDLoader_Core\\core.unity3d');
            }).then(function() {
                return assets.getDirectoryHandle('TLDLoader_Settings', { create: true });
            }).then(function(setDir) {
                return writeFromUrl(setDir, 'settingsui.unity3d', map.settingsui.url, 'Assets\\TLDLoader_Settings\\settingsui.unity3d');
            });
        });
    }

    function install(v) {
        v = v || variant;
        if (!fsOk) { logLine('当前浏览器不支持（需 Chrome / Edge + https/localhost）'); return; }
        logLine('开始安装' + (v === 'old' ? '旧版' : '新版') + '加载器…请先关闭游戏');
        ensureDirs()
            .then(function() { return getInfo(); })
            .then(function(map) {
                return hasManaged(gameDir).then(function(managed) {
                    if (!managed) throw new Error('未找到 TheLongDrive_Data\\Managed');
                    var loaderKey = v === 'old' ? 'loader_old' : 'loader_new';
                    return writeFromUrl(managed, '0Harmony.dll', map.harmony.url, '0Harmony.dll')
                        .then(function() { return writeFromUrl(managed, 'TLDLoader.dll', map[loaderKey].url, 'TLDLoader.dll'); })
                        .then(function() { return writeFromUrl(managed, 'Assembly-CSharp.dll', map.assembly_patched.url, 'Assembly-CSharp.dll'); })
                        .then(function() { return assetsStep(map); });
                });
            })
            .then(function() {
                logLine('✓ 加载器安装完毕，尽情添加模组吧！');
                setState('已安装', 'ok');
            })
            .catch(function(err) {
                if (err && err.name === 'AbortError') { logLine('已取消选择目录'); return; }
                logLine('✗ 安装失败：' + (err && err.message ? err.message : err) + '（若提示占用，请先退出游戏）');
            });
    }

    // ---- 在线更新：只重新拉取最新 TLDLoader.dll ----
    function onlineUpdate() {
        if (!fsOk) { logLine('当前浏览器不支持（需 Chrome / Edge + https/localhost）'); return; }
        logLine('在线更新：重新拉取最新 TLDLoader.dll…');
        ensureGame()
            .then(function() { return getInfo(); })
            .then(function(map) {
                return hasManaged(gameDir).then(function(managed) {
                    if (!managed) throw new Error('未找到 TheLongDrive_Data\\Managed');
                    return writeFromUrl(managed, 'TLDLoader.dll', map.loader_new.url, 'TLDLoader.dll（最新）');
                });
            })
            .then(function() {
                logLine('✓ 在线更新完成');
                setState('已安装', 'ok');
            })
            .catch(function(err) {
                if (err && err.name === 'AbortError') { logLine('已取消选择目录'); return; }
                logLine('✗ 更新失败：' + (err && err.message ? err.message : err));
            });
    }

    function setVariant(v) {
        variant = v;
        el.installOld.classList.toggle('selected', v === 'old');
        if (el.note) el.note.textContent = T(v === 'old'
            ? '说明：当前选择「旧版」，点下方「安装模组加载器」开始安装；兼容老版本游戏。'
            : '说明：当前选择「新版」，点下方「安装模组加载器」开始安装；「在线更新」只重新拉取最新 TLDLoader.dll。');
    }

    function showAbout() {
        logLine('长途旅行模组加载器（网页版）　By: BENBAIJIE');
        logLine('功能：一键安装/卸载 TLDLoader、0Harmony 与资源包；支持旧版/新版/在线更新；可导出离线整合包。');
        logLine('安装位置：游戏目录\\TheLongDrive_Data\\Managed 与 文档\\TheLongDrive\\Mods\\Assets');
        logLine('官网：https://znine.fun');
    }

    // ---- 卸载 ----
    function uninstall() {
        if (!fsOk) { logLine('当前浏览器不支持'); return; }
        if (!gameDir) { logLine('请先选择游戏目录'); return; }
        logLine('开始卸载加载器…');
        ensurePermission(gameDir).then(function(g) {
            if (!g) throw new Error('游戏目录权限被拒绝');
            gameDir = g;
            return hasManaged(g);
        }).then(function(managed) {
            if (!managed) throw new Error('未找到 TheLongDrive_Data\\Managed');
            return removeIfExists(managed, 'TLDLoader.dll')
                .then(function() { return removeIfExists(managed, '0Harmony.dll'); })
                .then(function() {
                    return fetchBlob('/loader/restore/Assembly-CSharp.dll').then(function(blob) {
                        return writeFile(managed, 'Assembly-CSharp.dll', blob).then(function() {
                            logLine('还原：Assembly-CSharp.dll（原版）');
                        });
                    });
                })
                .then(function() {
                    if (!docsDir) return;
                    var step = docsDir.name === 'TheLongDrive'
                        ? Promise.resolve(docsDir)
                        : docsDir.getDirectoryHandle('TheLongDrive', { create: false });
                    return step.then(function(tld) {
                        return tld.getDirectoryHandle('Mods', { create: false });
                    }).then(function(mods) {
                        return mods.getDirectoryHandle('Assets', { create: false });
                    }).then(function(assets) {
                        return assets.getDirectoryHandle('TLDLoader_Core', { create: false }).then(function(d) {
                            return removeIfExists(d, 'core.unity3d');
                        }).then(function() {
                            return assets.getDirectoryHandle('TLDLoader_Settings', { create: false });
                        }).then(function(d) {
                            return removeIfExists(d, 'settingsui.unity3d');
                        });
                    }).catch(function() {});
                });
        }).then(function() {
            logLine('✓ 已卸载，Assembly-CSharp.dll 已还原');
            setState('未安装', '');
        }).catch(function(err) {
            logLine('✗ 卸载失败：' + (err && err.message ? err.message : err) + '（若提示占用，请先退出游戏）');
        });
    }

    el.pickGame.addEventListener('click', pickGame);
    if (el.pickGameModify) el.pickGameModify.addEventListener('click', pickGame);
    el.pickDocs.addEventListener('click', pickDocs);
    el.scanSteam.addEventListener('click', scanSteam);
    el.installOld.addEventListener('click', function() { setVariant('old'); });
    el.installBtn.addEventListener('click', function() { install(); });
    if (el.update) el.update.addEventListener('click', onlineUpdate);
    el.uninstall.addEventListener('click', uninstall);

    if (el.about) el.about.addEventListener('click', showAbout);
    if (el.refreshState) el.refreshState.addEventListener('click', function() {
        logLine('刷新安装状态…');
        checkState();
    });

    var inited = false;
    window.__loaderInit = function() {
        if (inited) return;
        inited = true;
        if (!fsOk) {
            logLine('⚠ 当前环境不支持「写入文件夹」：请用 Chrome / Edge，并通过 https 或 localhost 访问');
        }
        getInfo().catch(function() {});
        setVariant('new');
        Promise.all([idbGet('gameDir'), idbGet('docsDir')]).then(function(res) {
            gameDir = res[0];
            docsDir = res[1];
            if (gameDir) {
                setGamePath('已记住：' + gameDir.name);
                checkState();
            }
            updateDocsText();
        });
    };
})();

(function() {
    var cid = localStorage.getItem('site_cid');
    if (!cid) {
        cid = 'c' + Math.random().toString(36).slice(2) + Date.now().toString(36);
        localStorage.setItem('site_cid', cid);
    }

    function post(path, data) {
        return fetch(path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data || {})
        }).then(function(res) { return res.json(); });
    }

    var statTotal = document.getElementById('statTotal');
    var statToday = document.getElementById('statToday');
    var statOnline = document.getElementById('statOnline');
    var statDownloads = document.getElementById('statDownloads');

    // 数字变了轻轻跳一下，页面加载后的第一次填充也算
    function bump(el) {
        if (!el) return;
        el.classList.remove('is-bump');
        void el.offsetWidth;
        el.classList.add('is-bump');
    }

    function setStat(el, v) {
        if (!el) return;
        var next = String(v);
        if (el.textContent === next) return;
        el.textContent = next;
        bump(el);
    }

    function updateAll(res) {
        if (!res || !res.ok) return;
        setStat(statTotal, res.total_pv);
        setStat(statToday, res.today_pv);
        setStat(statOnline, res.online);
        var downloads = res.downloads || {};
        if (statDownloads) {
            var dlSum = 0;
            for (var k in downloads) {
                if (Object.prototype.hasOwnProperty.call(downloads, k)) dlSum += Number(downloads[k]) || 0;
            }
            setStat(statDownloads, dlSum);
            setStat(document.getElementById('heroStatDl'), dlSum);
        }
        document.querySelectorAll('.dl-count').forEach(function(span) {
            var n = downloads[span.getAttribute('data-soft')] || 0;
            span.textContent = n;
        });
    }

    function ping() {
        post('/api/ping', { cid: cid }).then(updateAll).catch(function() {});
    }

    // 总浏览量按标签页会话计一次，页面间来回切换不再重复累加
    var pvCounted = false;
    try { pvCounted = sessionStorage.getItem('pv_counted') === '1'; } catch (e) {}
    if (pvCounted) {
        ping();
    } else {
        try { sessionStorage.setItem('pv_counted', '1'); } catch (e) {}
        post('/api/visit').then(ping).catch(function() {});
    }
    ping();
    setInterval(ping, 5000);

    document.addEventListener('click', function(e) {
        var btn = e.target.closest('.download-btn');
        if (!btn) return;
        var card = btn.closest('.software-card');
        if (!card) return;
        var name = card.getAttribute('data-name') || '';
        var sid = card.getAttribute('data-id') || '';
        if (!sid && !name) return;
        post('/api/download', { id: sid, name: name }).then(function(res) {
            if (!res.ok) return;
            document.querySelectorAll('.dl-count').forEach(function(span) {
                if (span.getAttribute('data-soft') === sid) {
                    span.textContent = res.count;
                }
            });
        }).catch(function() {});
    });
})();


/* ===== 左上角音乐播放器 ===== */
(function () {
    var MUSIC_DIR = '歌曲/纯音乐/';
    var MUSIC_TRACKS = [
        { title: 'Autumn Leaf', artist: 'Re:Plus', src: MUSIC_DIR + 'Autumn Leaf-Re Plus.mp3', cover: 'https://imge.kugou.com/stdmusic/240/20260703/20260703114042602362.jpg' },
        { title: 'Beyond the Memory', artist: 'July', src: MUSIC_DIR + 'Beyond the Memory-July.aac', cover: 'https://imge.kugou.com/stdmusic/240/20190329/20190329165004892505.jpg' },
        { title: '晴れゆく空', artist: 'RADWIMPS', src: MUSIC_DIR + '晴れゆく空-RADWIMPS.m4a', cover: 'https://imge.kugou.com/stdmusic/240/20191031/20191031200710493094.jpg' },
        { title: 'Ghiblian Magic', artist: 'ldst', src: MUSIC_DIR + 'Ghiblian Magic-ldst.mp3', cover: 'https://imge.kugou.com/stdmusic/240/20190825/20190825083606352084.jpg' },
        { title: 'Leisure Time', artist: 'TypeD', src: MUSIC_DIR + 'Leisure Time-TypeD.mp3', cover: 'https://imge.kugou.com/stdmusic/240/20260614/20260614125303400814.jpg' },
        { title: 'Differences', artist: 'Rain', src: MUSIC_DIR + 'Differences-Rain.mp3', cover: 'https://imge.kugou.com/stdmusic/240/20251010/20251010181151572176.jpg' },
        { title: 'Phone Kisses', artist: 'suhmeduh', src: MUSIC_DIR + 'Phone Kisses-suhmeduh.mp3', cover: 'https://imge.kugou.com/stdmusic/240/20250810/20250810215911377241.jpg' }
    ];

    var player = document.getElementById('musicPlayer');
    if (!player) return;

    var disc = document.getElementById('musicDisc');
    var discImg = document.getElementById('musicDiscImg');
    var note = document.getElementById('musicNote');
    var panel = document.getElementById('musicPanel');
    var coverEl = document.getElementById('musicCover');
    var titleEl = document.getElementById('musicTitle');
    var artistEl = document.getElementById('musicArtist');
    var listEl = document.getElementById('musicList');
    var playBtn = document.getElementById('musicPlay');
    var prevBtn = document.getElementById('musicPrev');
    var nextBtn = document.getElementById('musicNext');
    var closeBtn = document.getElementById('musicClose');

    var PREF_KEY = 'znine_music_paused';
    var audio = new Audio();
    audio.preload = 'metadata';
    var current = 0;
    var audioError = false;
    var srcQueue = [];
    var srcPos = 0;
    var wantPlay = false;
    var pausedByUser = false;

    function pausedBefore() {
        try { return localStorage.getItem(PREF_KEY) === '1'; } catch (e) { return false; }
    }
    function rememberPaused() {
        try { localStorage.setItem(PREF_KEY, '1'); } catch (e) {}
    }
    function asset(p) {
        return p || '';
    }
    // 线上 Pages 里没有音频文件，优先走后端 api 域名；后端不可用时回退站点内相对路径
    function sourcesFor(t) {
        var rel = t.src;
        var api = window.__apiUrl ? window.__apiUrl('/' + rel) : '';
        return (api && api !== rel) ? [api, rel] : [rel];
    }

    // 记住当前曲目与播放位置，切换页面后接着放而不是从头开始
    var STATE_KEY = 'znine_music_state';
    var seekPending = 0;
    var lastSavedAt = 0;

    function readState() {
        try {
            var s = JSON.parse(localStorage.getItem(STATE_KEY) || 'null');
            if (s && typeof s.i === 'number' && s.i >= 0 && s.i < MUSIC_TRACKS.length) return s;
        } catch (e) {}
        return null;
    }
    function saveState() {
        if (!MUSIC_TRACKS.length) return;
        try {
            localStorage.setItem(STATE_KEY, JSON.stringify({
                i: current,
                t: audio.currentTime || 0,
                p: !audio.paused && !audio.ended
            }));
        } catch (e) {}
    }
    window.addEventListener('pagehide', saveState);
    window.addEventListener('beforeunload', saveState);

    function setPlayingUI(on) {
        disc.classList.toggle('playing', on);
        playBtn.classList.toggle('music-playing', on);
        playBtn.setAttribute('aria-label', on ? '暂停' : '播放');
    }

    function setCover(src) {
        discImg.onerror = function () {
            discImg.style.display = 'none';
            discImg.removeAttribute('src');
            note.style.display = '';
            coverEl.style.backgroundImage = '';
        };
        if (src) {
            discImg.src = src;
            discImg.style.display = 'block';
            note.style.display = 'none';
            coverEl.style.backgroundImage = 'url("' + src + '")';
        } else {
            discImg.removeAttribute('src');
            discImg.style.display = 'none';
            note.style.display = '';
            coverEl.style.backgroundImage = '';
        }
    }

    function renderList() {
        listEl.innerHTML = '';
        if (!MUSIC_TRACKS.length) {
            var empty = document.createElement('li');
            empty.className = 'music-list-empty';
            empty.textContent = T('歌单还没有歌曲');
            listEl.appendChild(empty);
            return;
        }
        MUSIC_TRACKS.forEach(function (t, i) {
            var li = document.createElement('li');
            li.className = 'music-item' + (i === current ? ' active' : '');
            li.setAttribute('data-mi', String(i));
            var idx = document.createElement('span');
            idx.className = 'mi-index';
            idx.textContent = String(i + 1);
            var tt = document.createElement('span');
            tt.className = 'mi-title';
            tt.textContent = T(t.title || '未命名');
            var dot = document.createElement('span');
            dot.className = 'mi-dot';
            li.appendChild(idx);
            li.appendChild(tt);
            li.appendChild(dot);
            listEl.appendChild(li);
        });
    }

    function load(i, autoPlay, seekTo) {
        if (!MUSIC_TRACKS.length) return;
        current = (i + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
        var t = MUSIC_TRACKS[current];
        titleEl.textContent = T(t.title || '未命名');
        artistEl.textContent = T(t.artist || '');
        setCover(t.cover ? asset(t.cover) : '');
        audioError = false;
        srcQueue = sourcesFor(t);
        srcPos = 0;
        seekPending = (typeof seekTo === 'number' && seekTo > 0) ? seekTo : 0;
        audio.src = srcQueue[0];
        renderList();
        if (autoPlay) {
            play();
        } else {
            wantPlay = false;
        }
    }

    function play() {
        if (!MUSIC_TRACKS.length) return;
        wantPlay = true;
        pausedByUser = false;
        var p = audio.play();
        if (p && p.catch) p.catch(function () {
            wantPlay = false;
            setPlayingUI(false);
            armGestureAutoplay();
        });
    }

    // 浏览器拦截自动播放时，等用户第一次点击/按键再把音乐接上；主动暂停过就不再接
    var gestureArmed = false;
    function armGestureAutoplay() {
        if (gestureArmed || pausedByUser) return;
        gestureArmed = true;
        var kick = function () {
            document.removeEventListener('pointerdown', kick, true);
            document.removeEventListener('keydown', kick, true);
            if (!pausedByUser && audio.paused) {
                wantPlay = true;
                var p = audio.play();
                if (p && p.catch) p.catch(function () { wantPlay = false; });
            }
        };
        document.addEventListener('pointerdown', kick, true);
        document.addEventListener('keydown', kick, true);
    }

    audio.addEventListener('playing', function () { setPlayingUI(true); });
    audio.addEventListener('loadedmetadata', function () {
        if (seekPending > 0) {
            try {
                var d = isFinite(audio.duration) ? audio.duration : 0;
                audio.currentTime = d > 1 ? Math.min(seekPending, d - 0.5) : seekPending;
            } catch (e) {}
            seekPending = 0;
        }
        saveState();
    });
    audio.addEventListener('timeupdate', function () {
        if (Math.abs(audio.currentTime - lastSavedAt) >= 3) {
            lastSavedAt = audio.currentTime;
            saveState();
        }
    });
    audio.addEventListener('pause', function () { setPlayingUI(false); });
    audio.addEventListener('ended', function () { load(current + 1, true); });
    audio.addEventListener('error', function () {
        // 当前音源取不到就换下一个候选（后端 → 站点内相对路径）
        if (srcPos + 1 < srcQueue.length) {
            srcPos++;
            audio.src = srcQueue[srcPos];
            if (wantPlay) {
                var p = audio.play();
                if (p && p.catch) p.catch(function () {});
            }
            return;
        }
        audioError = true;
        setPlayingUI(false);
        if (MUSIC_TRACKS.length) artistEl.textContent = T('待添加音频文件');
    });

    function refreshMusicText() {
        if (MUSIC_TRACKS.length) {
            var t = MUSIC_TRACKS[current];
            titleEl.textContent = T(t.title || '未命名');
            artistEl.textContent = audioError ? T('待添加音频文件') : T(t.artist || '');
        }
        renderList();
    }
    window.addEventListener('langchange', refreshMusicText);

    playBtn.addEventListener('click', function () {
        if (audio.paused) {
            play();
        } else {
            wantPlay = false;
            pausedByUser = true;
            audio.pause();
            rememberPaused();
            saveState();
        }
    });
    prevBtn.addEventListener('click', function () { load(current - 1, true); });
    nextBtn.addEventListener('click', function () { load(current + 1, true); });

    listEl.addEventListener('click', function (e) {
        var li = e.target.closest('[data-mi]');
        if (!li) return;
        load(parseInt(li.getAttribute('data-mi'), 10), true);
    });

    disc.addEventListener('click', function (e) {
        e.stopPropagation();
        panel.classList.toggle('open');
    });
    closeBtn.addEventListener('click', function () {
        panel.classList.remove('open');
    });
    document.addEventListener('click', function (e) {
        if (panel.classList.contains('open') && !player.contains(e.target)) {
            panel.classList.remove('open');
        }
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') panel.classList.remove('open');
    });

    // 恢复到上一个页面播放到的曲目和位置，接着放而不是从头开始
    var saved = readState();
    renderList();
    if (MUSIC_TRACKS.length) {
        if (saved) {
            load(saved.i, false, saved.t);
            if (saved.p) play();
        } else {
            load(0, false);
            // 上次暂停过就不再自动播放；否则尝试自动播放（浏览器可能拦截，拦截后等首次交互接上）
            if (!pausedBefore()) play();
        }
    }
})();

/* ===== 我的页：服务器状态面板 =====
   数据来自后端 /api/sysinfo（psutil + WMI）；后端连不上时整块降级成「离线」。 */
(function () {
    var panel = document.getElementById('sysPanel');
    if (!panel) return;

    function token() {
        try { return localStorage.getItem('chat_token') || ''; } catch (e) { return ''; }
    }
    function isAdmin() {
        try { return localStorage.getItem('chat_admin') === '1'; } catch (e) { return false; }
    }

    // 服务器信息只对管理员开放：游客连面板都不渲染，也不发请求
    if (!isAdmin() || !token()) {
        panel.hidden = true;
        window.addEventListener('authchange', function () {
            if (isAdmin() && token()) location.reload();
        });
        return;
    }
    panel.hidden = false;

    var live = document.getElementById('sysLive');
    var metrics = document.getElementById('sysMetrics');
    var diskBox = document.getElementById('sysDisks');
    var coresBox = document.getElementById('sysCores');
    var coresGrid = document.getElementById('sysCoresGrid');
    var coresMeta = document.getElementById('sysCoresMeta');
    var hwBox = document.getElementById('sysHw');
    var trendBox = document.getElementById('sysTrends');
    var upBox = document.getElementById('sysUploads');
    var upList = document.getElementById('sysUpList');
    var upState = document.getElementById('sysUpState');
    var gaugeCpu = document.getElementById('sysGaugeCpu');
    var gaugeMem = document.getElementById('sysGaugeMem');
    var ARC = 235.62;      // 270° 弧长：2 * PI * 50 * 0.75
    var CIRC = 314.16;
    var busy = false;
    var timer = null;
    var prevVals = {};
    var diskSig = '';
    // 只有这几项变化时才闪，其余（累计量、运行时长）每秒都在变，闪起来太吵
    var BUMP = {
        'CPU 温度': 1, '主频': 1, '磁盘读写': 1, '网络': 1,
        '句柄数': 1, '接口请求': 1, '活动连接': 1, '进程数': 1,
        '上下文切换': 1, '磁盘读写次数': 1
    };

    function pad(n) {
        return n < 10 ? '0' + n : '' + n;
    }

    function esc(s) {
        return String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
        });
    }

    function fmtSize(n) {
        n = Number(n);
        if (!isFinite(n) || n <= 0) return '0';
        var units = ['B', 'KB', 'MB', 'GB', 'TB'];
        var i = 0;
        while (n >= 1024 && i < units.length - 1) {
            n = n / 1024;
            i++;
        }
        var txt = (i === 0 || n >= 100) ? Math.round(n) : n.toFixed(1);
        return txt + ' ' + units[i];
    }

    function fmtRate(v) {
        var n = Number(v) || 0;
        if (n < 1024) return Math.round(n) + ' B/s';
        return fmtSize(n) + '/s';
    }

    function fmtUptime(sec) {
        sec = Math.max(0, Math.floor(sec || 0));
        var d = Math.floor(sec / 86400);
        var h = Math.floor((sec % 86400) / 3600);
        var m = Math.floor((sec % 3600) / 60);
        if (d > 0) return d + ' 天 ' + h + ' 小时';
        if (h > 0) return h + ' 小时 ' + m + ' 分';
        return m + ' 分钟';
    }

    function fmtClock(ts) {
        var d = new Date((Number(ts) || 0) * 1000);
        return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    function fmtClockSec(ts) {
        var d = new Date((Number(ts) || 0) * 1000);
        return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' +
            pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    }

    function setGauge(el, pct, baseTone) {
        if (!el) return;
        pct = Math.max(0, Math.min(100, Number(pct) || 0));
        var fg = el.querySelector('.sys-arc-fg');
        var num = el.querySelector('.sys-num');
        if (fg) fg.style.strokeDasharray = (ARC * pct / 100).toFixed(2) + ' ' + CIRC;
        if (num) num.textContent = pct < 10 ? pct.toFixed(1) : String(Math.round(pct));
        el.setAttribute('data-tone', pct >= 92 ? 'danger' : (pct >= 80 ? 'warn' : baseTone));
    }

    function metric(label, value, cls, attr) {
        // 数值变了才闪一下，避免整屏每秒都在闪
        var s = String(value);
        var bump = (BUMP[label] && prevVals[label] !== undefined && prevVals[label] !== s) ? ' is-bump' : '';
        prevVals[label] = s;
        return '<div class="sys-metric' + (cls ? ' ' + cls : '') + '">' +
            '<span class="k">' + label + '</span>' +
            '<span class="v' + bump + '"' + (attr || '') + '>' + value + '</span></div>';
    }

    /* —— 趋势柱：40 格，每秒右移一格，柱高用 CSS transition 平滑过渡 —— */
    var TREND_N = 40;
    var trends = null;

    function initTrends() {
        if (!trendBox || trends) return;
        trends = {};
        ['cpu', 'mem', 'io', 'net'].forEach(function (k) {
            var el = trendBox.querySelector('.sys-trend[data-k="' + k + '"]');
            if (!el) return;
            var barsEl = el.querySelector('.sys-trend-bars');
            var html = '';
            for (var i = 0; i < TREND_N; i++) html += '<i></i>';
            barsEl.innerHTML = html;
            trends[k] = {
                bars: barsEl.children,
                val: el.querySelector('.sys-trend-val'),
                peakEl: el.querySelector('.sys-trend-peak'),
                data: [],
                peak: 0
            };
        });
    }

    function pushTrend(k, v, valTxt, fmt) {
        var t = trends && trends[k];
        if (!t) return;
        v = Math.max(0, Number(v) || 0);
        t.data.push(v);
        if (t.data.length > TREND_N) t.data.shift();
        var top = 0;
        for (var i = 0; i < t.data.length; i++) {
            if (t.data[i] > top) top = t.data[i];
        }
        // 峰值缓慢回落，刻度不会因为一次尖峰永久压扁
        t.peak = Math.max(top, t.peak * 0.94);
        var denom = t.peak || 1;
        var off = TREND_N - t.data.length;
        for (var j = 0; j < TREND_N; j++) {
            var bar = t.bars[j];
            if (!bar) continue;
            var val = j >= off ? t.data[j - off] : 0;
            var h = val > 0 ? Math.max(6, Math.round(val / denom * 100)) : 2;
            bar.style.height = h + '%';
        }
        if (t.val) t.val.textContent = valTxt;
        if (t.peakEl && typeof fmt === 'function') t.peakEl.textContent = '▲' + fmt(t.peak);
    }

    function fmtPct(v) {
        return Math.round(Number(v) || 0) + '%';
    }

    function fmtNum(n) {
        n = Number(n) || 0;
        if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
        if (n >= 10000) return (n / 1000).toFixed(1) + 'K';
        return String(Math.round(n));
    }

    function render(d) {
        var cpu = d.cpu || {};
        var mem = d.mem || {};
        var net = d.net || {};

        setGauge(gaugeCpu, cpu.percent, 'cpu');
        setGauge(gaugeMem, mem.percent, 'mem');

        var noTemp = (cpu.temp === null || cpu.temp === undefined);
        var temp = noTemp ? '—' : Number(cpu.temp).toFixed(1) + ' °C';
        var tempTip = noTemp
            ? ' title="未读到温度传感器"'
            : (cpu.temp_source === 'lhm'
                ? ' title="CPU 封装温度，采自 LibreHardwareMonitor"'
                : (cpu.temp_source === 'board'
                    ? ' title="主板 SuperIO 的 CPU 插座温度（该平台读不到 CPU 内部 DTS），比核心温度略低"'
                    : ' title="读自主板 ACPI 传感器，空载时偏低，与 BIOS 里的核心温度有差距"'));
        var freq = '—';
        if (cpu.freq) {
            freq = cpu.freq >= 1000 ? (cpu.freq / 1000).toFixed(1) + ' GHz' : cpu.freq + ' MHz';
        }
        var fans = d.fans || [];
        var fanTxt = '—';
        if (fans.length) {
            var rpm = Math.max.apply(null, fans.map(function (f) { return Number(f.rpm) || 0; }));
            var names = fans.map(function (f) { return esc(f.name || '风扇') + ' ' + f.rpm; }).join('，');
            fanTxt = rpm + ' RPM';
            fans = names;
        }
        var dio = d.disk_io || {};
        var swap = d.swap || {};
        var site = d.site || {};
        var procInfo = d.proc_info || {};
        var req = d.req || {};
        var load = cpu.load || [];
        var swapTxt = '未启用';
        if (swap.total) {
            swapTxt = fmtSize(swap.used) + ' / ' + fmtSize(swap.total) +
                '（' + (Number(swap.percent) || 0).toFixed(0) + '%）';
        }
        metrics.innerHTML =
            metric('处理器', esc(cpu.name || '—'), 'wide') +
            metric('CPU 温度', temp, '', tempTip) +
            metric('核心 / 线程', (cpu.cores || 0) + ' 核 ' + (cpu.threads || 0) + ' 线程') +
            metric('主频', freq) +
            metric('系统负载', load.length
                ? load.map(function (x) { return Number(x).toFixed(2); }).join(' / ')
                : '—', '', ' title="1 / 5 / 15 分钟平均负载（Windows 上为模拟值）"') +
            metric('内存占用', fmtSize(mem.used) + ' / ' + fmtSize(mem.total), '', ' title="可用 ' + fmtSize(mem.available) + '"') +
            metric('可用内存', fmtSize(mem.available)) +
            metric('交换分区', swapTxt) +
            (d.pagefile && d.pagefile.total
                ? metric('虚拟内存', fmtSize(d.pagefile.used) + ' / ' + fmtSize(d.pagefile.total) +
                    '（' + (Number(d.pagefile.percent) || 0).toFixed(0) + '%）') : '') +
            (d.board_temp !== null && d.board_temp !== undefined
                ? metric('主板温度', Number(d.board_temp).toFixed(1) + ' °C') : '') +
            (d.fans && d.fans.length
                ? metric('风扇', fanTxt, '', ' title="' + fans + '"') : '') +
            (d.cpu_fan && d.cpu_fan.rpm
                ? metric('CPU 风扇', Math.round(Number(d.cpu_fan.rpm)) + ' RPM', '',
                    ' title="' + esc(d.cpu_fan.name || 'CPU 风扇') + '"')
                : metric('CPU 风扇', '—', '', ' title="没有读到风扇转速（需要 LibreHardwareMonitor 支持）"')) +
            metric('磁盘读写', '↓ ' + fmtRate(dio.read) + '　↑ ' + fmtRate(dio.write)) +
            metric('磁盘读写次数', '读 ' + (dio.riops || 0) + ' · 写 ' + (dio.wiops || 0) + ' 次/秒') +
            metric('已运行', fmtUptime(d.uptime)) +
            metric('开机时间', fmtClock(d.boot_time)) +
            metric('进程数', (d.procs || 0) + ' 个') +
            metric('系统', esc(d.os || '—')) +
            metric('主机名', esc(d.host || '—')) +
            metric('网络', '↑ ' + fmtRate(net.up) + '　↓ ' + fmtRate(net.down), 'wide') +
            metric('主网卡', esc(net.nic || '—') + (net.nic ? '　↑ ' + fmtRate(net.nic_up) + '　↓ ' + fmtRate(net.nic_down) : ''),
                'wide', ' title="当前流量最大的那块网卡（已排除回环 / 虚拟网卡）"') +
            metric('网络累计', '↑ ' + fmtSize(net.sent) + '　↓ ' + fmtSize(net.recv)) +
            metric('活动连接', (d.conns || 0) + ' 个') +
            metric('上下文切换', fmtNum(d.ctx) + ' / 秒 · 中断 ' + fmtNum(d.intr) + ' / 秒') +
            metric('在线用户', (site.online || 0) + ' 人') +
            metric('注册用户', (site.users || 0) + ' 人') +
            metric('资源 / 待审核', (site.resources || 0) + ' 个 / ' + (site.pending || 0) + ' 个') +
            metric('接口请求', (req.min || 0) + ' 次/分' + (req.qps ? ' · ' + Number(req.qps).toFixed(1) + ' QPS' : ''),
                '', ' title="后端最近 60 秒收到的请求数（含接口与文件）"') +
            metric('后端进程', 'PID ' + (procInfo.pid || '—') + ' · ' + fmtSize(procInfo.mem) + ' · ' + (procInfo.threads || 0) + ' 线程') +
            metric('句柄数', (d.handles || 0) + ' 个', '', ' title="后端进程当前打开的内核句柄数"') +
            metric('后端运行', fmtUptime(procInfo.uptime));

        // 趋势柱：40 格 ≈ 最近 40 秒
        initTrends();
        pushTrend('cpu', cpu.percent, ((Number(cpu.percent) || 0).toFixed(1)) + '%', fmtPct);
        pushTrend('mem', mem.percent, ((Number(mem.percent) || 0).toFixed(0)) + '%', fmtPct);
        var ioTotal = (Number(dio.read) || 0) + (Number(dio.write) || 0);
        pushTrend('io', ioTotal, fmtRate(ioTotal), fmtRate);
        var netTotal = (Number(net.up) || 0) + (Number(net.down) || 0);
        pushTrend('net', netTotal, '↑' + fmtRate(net.up) + ' ↓' + fmtRate(net.down), fmtRate);

        // 每个逻辑核心（线程）单独一根柱子，比原来挤在一行里的 3px 小竖条清楚
        var per = cpu.per_core || [];
        if (coresBox && coresGrid) {
            if (per.length) {
                coresBox.hidden = false;
                if (coresMeta) {
                    coresMeta.textContent = (cpu.cores || '?') + ' 核 / ' + per.length + ' 线程';
                }
                // 结构不变时只改柱子高度，CSS transition 才能看到逐秒的平滑变化
                var coreNodes = coresGrid.children;
                if (coreNodes.length !== per.length) {
                    coresGrid.innerHTML = per.map(function (p, i) {
                        p = Math.max(0, Math.min(100, Number(p) || 0));
                        var tone = p >= 90 ? ' is-danger' : (p >= 70 ? ' is-warn' : '');
                        var mhz = (cpu.freqs && cpu.freqs[i]) ? Number(cpu.freqs[i]) : 0;
                        var fq = mhz ? (mhz >= 1000 ? (mhz / 1000).toFixed(1) + 'G' : Math.round(mhz) + 'M') : '—';
                        return '<div class="sys-core' + tone + '">' +
                            '<div class="sys-core-bar"><i style="height:' + Math.max(3, Math.round(p)) + '%"></i></div>' +
                            '<b>' + Math.round(p) + '%</b>' +
                            '<em>' + fq + '</em>' +
                            '<span>CPU ' + i + '</span></div>';
                    }).join('');
                } else {
                    for (var ci = 0; ci < per.length; ci++) {
                        var node = coreNodes[ci];
                        var pv = Math.max(0, Math.min(100, Number(per[ci]) || 0));
                        var toneCls = pv >= 90 ? ' is-danger' : (pv >= 70 ? ' is-warn' : '');
                        if (node.className !== 'sys-core' + toneCls) node.className = 'sys-core' + toneCls;
                        var barI = node.querySelector('.sys-core-bar i');
                        if (barI) barI.style.height = Math.max(3, Math.round(pv)) + '%';
                        var bEl = node.querySelector('b');
                        var bt = Math.round(pv) + '%';
                        if (bEl && bEl.textContent !== bt) bEl.textContent = bt;
                        var mhz2 = (cpu.freqs && cpu.freqs[ci]) ? Number(cpu.freqs[ci]) : 0;
                        var fq2 = mhz2 ? (mhz2 >= 1000 ? (mhz2 / 1000).toFixed(1) + 'G' : Math.round(mhz2) + 'M') : '—';
                        var emEl = node.querySelector('em');
                        if (emEl && emEl.textContent !== fq2) emEl.textContent = fq2;
                    }
                }
            } else {
                coresBox.hidden = true;
            }
        }

        // 硬件清单：主板 / 内存条 / 显卡 / BIOS，来自后端 WMI，后端一小时更新一次
        var hw = d.hw || {};
        var hwCpu = hw.cpu || {};
        if (hwBox) {
            var rows = [];
            if (hwCpu.max_freq) rows.push(['最大主频', (hwCpu.max_freq / 1000).toFixed(1) + ' GHz']);
            if (hwCpu.l3) rows.push(['三级缓存', (hwCpu.l3 / 1024).toFixed(1) + ' MB']);
            (hw.mem_sticks || []).forEach(function (m, i) {
                var line = fmtSize(m.size);
                if (m.type) line += ' ' + m.type;
                if (m.speed) line += ' · ' + m.speed + ' MHz';
                if (m.model) line += ' · ' + m.model;
                rows.push(['内存条 ' + (i + 1), line]);
            });
            (hw.gpus || []).forEach(function (g) {
                var line = g.name || '';
                if (g.vram) line += ' · ' + fmtSize(g.vram);
                if (g.driver) line += ' · 驱动 ' + g.driver;
                if (line) rows.push(['显卡', line]);
            });
            if (hw.board) rows.push(['主板', hw.board]);
            if (hw.bios) rows.push(['BIOS', hw.bios]);
            if (d.battery) {
                rows.push(['电池', d.battery.percent + '% · ' + (d.battery.plugged ? '已接电源' : '电池供电')]);
            }
            if (rows.length) {
                hwBox.hidden = false;
                hwBox.innerHTML = rows.map(function (r) {
                    return '<div class="sys-hw-row"><span class="k">' + r[0] + '</span>' +
                        '<span class="v">' + esc(r[1]) + '</span></div>';
                }).join('');
            } else {
                hwBox.hidden = true;
            }
        }

        var disks = d.disks || [];
        var phys = d.physical || [];
        // 分区块只有分区/硬盘变了才重建，其余时间只改进度条宽度，容量变化会平滑过渡
        var sig = disks.map(function (dk) { return dk.mount + '|' + (dk.label || '') + '|' + dk.total; }).join(',') +
            '#' + phys.map(function (p) { return p.model + '|' + p.total + '|' + p.temp; }).join(',');
        if (!disks.length) {
            diskSig = '';
            diskBox.innerHTML = '<div class="sys-disk-head">存储<span>未检测到分区</span></div>';
        } else if (sig !== diskSig) {
            diskSig = sig;
            var items = disks.map(function (dk) {
                var pct = Math.max(0, Math.min(100, Number(dk.percent) || 0));
                var barCls = pct >= 97 ? ' is-danger' : (pct >= 90 ? ' is-warn' : '');
                var name = String(dk.mount || '').replace(/\\+$/, '') || '?';
                return '<li class="sys-disk-item">' +
                    '<div class="sys-disk-top"><b>' + esc(name) + '</b>' +
                    (dk.label ? '<span class="lb">' + esc(dk.label) + '</span>' : '') +
                    '<em>' + fmtSize(dk.used) + ' / ' + fmtSize(dk.total) + '</em></div>' +
                    '<div class="sys-disk-bar' + barCls + '"><i style="width:' + pct + '%"></i></div>' +
                    '</li>';
            }).join('');
            var physLine = '';
            if (phys.length) {
                physLine = '<div class="sys-disk-phys">' + phys.map(function (p) {
                    var kind = p.kind && p.kind !== '磁盘' ? ' · ' + p.kind : '';
                    var t = (p.temp !== null && p.temp !== undefined) ? ' · ' + Number(p.temp).toFixed(0) + ' °C' : '';
                    return esc(p.model || '硬盘') + ' · ' + fmtSize(p.total) + kind + t;
                }).join('<br>') + '</div>';
            }
            diskBox.innerHTML =
                '<div class="sys-disk-head">存储<span>' +
                (phys.length ? phys.length + ' 块硬盘 · ' : '') + disks.length + ' 个分区</span></div>' +
                '<ul class="sys-disk-list">' + items + '</ul>' + physLine;
        } else {
            var liList = diskBox.querySelectorAll('.sys-disk-item');
            for (var di = 0; di < disks.length && di < liList.length; di++) {
                var dp = Math.max(0, Math.min(100, Number(disks[di].percent) || 0));
                var dbar = liList[di].querySelector('.sys-disk-bar');
                if (dbar) {
                    var dbarCls = 'sys-disk-bar' +
                        (dp >= 97 ? ' is-danger' : (dp >= 90 ? ' is-warn' : ''));
                    if (dbar.className !== dbarCls) dbar.className = dbarCls;
                    var dbarI = dbar.querySelector('i');
                    if (dbarI) dbarI.style.width = dp + '%';
                }
                var dem = liList[di].querySelector('.sys-disk-top em');
                var dtxt = fmtSize(disks[di].used) + ' / ' + fmtSize(disks[di].total);
                if (dem && dem.textContent !== dtxt) dem.textContent = dtxt;
            }
        }

        // 上传通道：最近几次上传走的是 IPv6 直连还是主站隧道，只有管理员能看
        var ups = d.uploads || [];
        if (upBox && upList) {
            upBox.hidden = false;
            var v6n = 0;
            var rows = ups.map(function (u) {
                var isV6 = u.channel === 'v6';
                if (isV6) v6n++;
                var ms = Number(u.ms) || 0;
                var size = Number(u.size) || 0;
                var took = ms >= 1000 ? (ms / 1000).toFixed(1) + ' 秒' : ms + ' ms';
                var rate = (ms > 0 && size > 0) ? fmtRate(size / (ms / 1000)) : '—';
                return '<li class="sys-up-item">' +
                    '<em class="ch' + (isV6 ? ' is-v6' : '') + '">' + (isV6 ? 'IPv6' : 'IPv4') + '</em>' +
                    '<span class="nm" title="' + esc(u.name || u.stored || '') + '">' +
                        esc(u.name || u.stored || '文件') + '</span>' +
                    '<span class="sz">' + fmtSize(size) + ' · ' + took + ' · ' + rate + '</span>' +
                    '<span class="tm">' + fmtClockSec(u.ts) + (u.by ? ' · ' + esc(u.by) : '') + '</span>' +
                    '</li>';
            }).join('');
            upList.innerHTML = rows || '<li class="sys-up-empty">还没有上传记录</li>';
            if (upState) {
                var v6ok = !!window.__ipv6Ok;
                upState.innerHTML = '直连 IPv6：<b class="' + (v6ok ? 'ok' : 'no') + '">' +
                    (v6ok ? '可用' : '不可用') + '</b>' +
                    (ups.length ? '　最近 ' + ups.length + ' 次：IPv6 ' + v6n + ' / IPv4 ' + (ups.length - v6n) : '');
            }
        }

        var now = new Date();
        live.className = 'sys-live is-on';
        live.innerHTML = '<i></i>实时 · ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
        if (window.__applyLangText) window.__applyLangText(panel);
    }

    function fail() {
        live.className = 'sys-live is-off';
        live.innerHTML = '<i></i>监控服务离线';
        if (!metrics.childNodes.length) {
            metrics.innerHTML = '<div class="sys-empty" style="grid-column:1 / -1">后端没有响应，暂时读不到服务器状态。</div>';
        }
        if (!diskBox.childNodes.length) {
            diskBox.innerHTML = '<div class="sys-empty">接口 /api/sysinfo 不可用</div>';
        }
        if (window.__applyLangText) window.__applyLangText(panel);
    }

    function load() {
        if (busy) return;
        busy = true;
        var req;
        try {
            req = fetch('/api/sysinfo', {
                cache: 'no-store',
                headers: { 'Authorization': 'Bearer ' + token() }
            });
        } catch (e) {
            busy = false;
            fail();
            return;
        }
        req.then(function (r) {
            // 令牌过期或被降权后，面板直接收起来
            if (r && r.status === 403) {
                panel.hidden = true;
                clearInterval(timer);
                timer = null;
                throw new Error('forbidden');
            }
            if (!r || !r.ok) throw new Error('bad status');
            return r.json();
        }).then(function (d) {
            busy = false;
            if (!d || !d.ok) {
                fail();
                return;
            }
            render(d);
        }).catch(function () {
            busy = false;
            fail();
        });
    }

    load();
    timer = setInterval(load, 1000);
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            clearInterval(timer);
            timer = null;
        } else if (!timer) {
            load();
            timer = setInterval(load, 1000);
        }
    });
})();
