'use strict';

(() => {
  const base = new URL('./', document.currentScript.src);
  const path = location.pathname.slice(base.pathname.length);
  const shared = /^(protocol-labs|protocol-demos)\/index\.html$/.test(path);
  const chapters = [
    ['design', '第 1 章　安全设计原则', 'protocol-labs/index.html#design'],
    ['crypto', '第 2 章　密码学基础', 'crypto/index.html'],
    ['tcp', '第 3 章　TCP/IP 协议', 'protocol-labs/index.html#tcp'],
    ['bgp', '第 4 章　路由系统', 'protocol-labs/index.html#bgp'],
    ['dns', '第 5 章　域名系统', 'protocol-labs/index.html#dns'],
    ['pki', '第 6 章　公钥基础设施', 'protocol-labs/index.html#pki'],
    ['tls', '第 7 章　TLS 协议', 'protocol-labs/index.html#tls'],
    ['web', '第 8 章　Web 与 CDN', 'web/index.html'],
    ['ids', '第 9 章　网络入侵检测', 'protocol-labs/index.html#ids']
  ];
  const bookStyle = document.createElement('link');
  bookStyle.rel = 'stylesheet';
  bookStyle.href = new URL('../textbook/textbook.css', base).href;
  bookStyle.media = 'not all';
  document.head.append(bookStyle);
  let placeholder;

  function currentKey() {
    return location.hash.slice(1) || (shared ? 'design' : 'dns');
  }

  function update() {
    const active = currentKey();
    const available = path === 'protocol-demos/index.html' && active === 'design';
    document.documentElement.classList.toggle('practice-unavailable', !available);
    bookStyle.media = available ? 'not all' : 'all';
    if (!document.body) return;
    if (available) {
      if (placeholder) placeholder.hidden = true;
      return;
    }
    if (!placeholder) {
      document.documentElement.classList.add('book-js');
      placeholder = document.createElement('main');
      placeholder.className = 'book-shell';
      placeholder.dataset.practicePlaceholder = '';
      const links = chapters.map(([key, title, href]) => {
        const link = `<a data-practice-key="${key}" href="${new URL(href, base).href}">${title}</a>`;
        return key === 'web' ? `${link}<div class="practice-web-links" role="group" aria-label="Web 练习">
          <a href="${new URL('web/xss/index.html', base).href}">XSS 实验</a>
          <a href="${new URL('web/sqli/index.html', base).href}">SQL 注入实验</a>
        </div>` : link;
      }).join('');
      placeholder.innerHTML = `
        <header class="book-header"><p class="eyebrow">实践练习</p><a href="${new URL('index.html', base).href}">← 练习目录</a></header>
        <div class="book-layout">
          <aside class="book-sidebar" aria-label="实践练习目录">
            <button class="book-sidebar-toggle" type="button" aria-expanded="false" aria-controls="book-sidebar-nav">实践练习 · 目录</button>
            <nav id="book-sidebar-nav">
              <a href="${new URL('index.html', base).href}">练习目录</a>${links}
              <a href="${new URL('protocol-quiz/index.html', base).href}">协议安全练习</a>
              <a href="${new URL('protocol-demos/index.html', base).href}">协议分步演示</a>
            </nav>
          </aside>
          <article class="book-content book-coming-soon"><img src="${new URL('../textbook/media/coming-soon.svg', base).href}" alt="敬请期待" width="320" height="280"></article>
        </div>`;
      document.body.append(placeholder);
      const reader = document.createElement('script');
      reader.src = new URL('../textbook/reader.js', base).href;
      document.body.append(reader);
    }
    placeholder.hidden = false;
    placeholder.querySelectorAll('[data-practice-key]').forEach(link => {
      if (link.dataset.practiceKey === active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  update();
  document.addEventListener('DOMContentLoaded', update);
  window.addEventListener('hashchange', update);
})();
