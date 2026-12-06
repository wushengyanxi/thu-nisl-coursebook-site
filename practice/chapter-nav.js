'use strict';
(() => {
  const script = document.currentScript;
  const base = new URL('./', script.src);
  const path = location.pathname.replace(/\\/g, '/');
  const isCrypto = /\/crypto\/index\.html$/.test(path);
  const isXss = /\/web\/xss\/index\.html$/.test(path);
  const isSqli = /\/web\/sqli\/index\.html$/.test(path);
  const protocol = /\/protocol-labs\/index\.html$/.test(path);
  const chapters = [
    ['01', '安全设计原则', 'protocol-labs/index.html#design', 'design'],
    ['02', '密码学基础', 'crypto/index.html', 'crypto'],
    ['03', 'TCP/IP 协议', 'protocol-labs/index.html#tcp', 'tcp'],
    ['04', '路由系统', 'protocol-labs/index.html#bgp', 'bgp'],
    ['05', '域名系统', 'protocol-labs/index.html#dns', 'dns'],
    ['06', '公钥基础设施', 'protocol-labs/index.html#pki', 'pki'],
    ['07', 'TLS 协议', 'protocol-labs/index.html#tls', 'tls'],
    ['08', 'Web 与 CDN', 'web/xss/index.html', 'web'],
    ['09', '网络入侵检测', 'protocol-labs/index.html#ids', 'ids']
  ];
  const container = document.querySelector('[data-chapter-navigation]');
  if (!container) return;
  function currentKey() { return isCrypto ? 'crypto' : (isXss || isSqli) ? 'web' : protocol ? (location.hash.slice(1) || 'design') : ''; }
  function render() {
    const active = currentKey();
    container.innerHTML = `<p class="chapter-nav-label">按章节选择</p><nav aria-label="教材实验章节" class="chapter-nav-list">${chapters.map(([number, title, href, key]) => {
      const here = active === key;
      const entry = `<a class="chapter-nav-link${here ? ' selected' : ''}" href="${new URL(href, base).href}"${here ? ' aria-current="page"' : ''}><span>${number}</span><strong>${title}</strong></a>`;
      const sub = key === 'web' ? `<div class="chapter-subnav"><a href="${new URL('web/xss/index.html',base).href}"${isXss?' aria-current="page"':''}>XSS 实验</a><a href="${new URL('web/sqli/index.html',base).href}"${isSqli?' aria-current="page"':''}>SQL 注入实验</a></div>` : '';
      return entry + sub;
    }).join('')}</nav>`;
  }
  window.addEventListener('hashchange', render);
  render();
})();
