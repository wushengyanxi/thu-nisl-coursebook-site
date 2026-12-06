'use strict';
(() => {
 const base=new URL('../',document.currentScript.src);
 const path=decodeURIComponent(location.pathname).replace(/\\/g,'/');
 const oldHash=location.hash.slice(1);
 if(path === decodeURIComponent(new URL('index.html',base).pathname)){
  const target=/^ch[1-9]$/.test(oldHash)?'chapters/index.html#'+oldHash:oldHash==='chapters'?'chapters/index.html':oldHash==='practice'?'practice/index.html':oldHash==='resources'?'slides/index.html':null;
  if(target){location.replace(new URL(target,base));return;}
 }
 if (location.protocol === 'file:' && openOfflineReader(base)) return;
 const active=/\/(?:textbook|chapters)\//.test(path)?'textbook':/\/practice\//.test(path)?'practice':/\/slides\//.test(path)?'slides':'home';
 const entries=[['home','首页','index.html'],['textbook','教材阅读','textbook/index.html'],['practice','实践练习','practice/index.html'],['slides','教学课件','slides/index.html']];
 const old=document.querySelector('body > .site-nav');if(old)old.remove();
 const nav=document.createElement('nav');nav.className='global-nav';nav.setAttribute('aria-label','网站主导航');nav.innerHTML=`<div class="global-nav-inner"><a class="global-brand" href="${new URL('index.html',base).href}"><span class="global-mark" aria-hidden="true">✓</span><span>THU@NISL</span></a><div class="global-links">${entries.map(([key,label,url])=>`<a href="${new URL(url,base).href}"${key===active?' aria-current="page"':''}>${label}</a>`).join('')}</div></div>`;
 document.body.prepend(nav);

 function openOfflineReader(base) {
  const home = new URL('index.html', base);
  const frameName = 'coursebook-offline-reader';
  const route = () => location.href.slice(base.href.length);
  const isBookPage = (value) => typeof value === 'string' &&
   /^(?:[a-z0-9-]+\/)*[a-z0-9-]+\.html$/.test(value.split(/[?#]/, 1)[0]);
  const bookURL = (page) => home.href + (page === 'index.html' ? '' : '#/' + page);
  if (window !== window.top) {
   if (window.name === frameName) {
    document.addEventListener('click', (event) => {
     const link = event.target.closest?.('a[href]');
     if (!(link instanceof HTMLAnchorElement) || event.defaultPrevented || event.button !== 0 || event.metaKey ||
         event.ctrlKey || event.shiftKey || event.altKey || link.hasAttribute('download') ||
         (link.target && link.target !== '_self') || !link.href.startsWith(base.href)) return;
     const page = link.href.slice(base.href.length);
     if (link.pathname === location.pathname || !isBookPage(page)) return;
     event.preventDefault();
     window.top.location.href = bookURL(page);
    });
    const reportPage = () => parent.postMessage({type: frameName, route: route(), title: document.title}, '*');
    window.addEventListener('pageshow', reportPage);
    const afterNavigation = () => setTimeout(reportPage, 0);
    window.addEventListener('hashchange', afterNavigation);
    window.navigation?.addEventListener('currententrychange', afterNavigation);
    window.addEventListener('keydown', (event) => {
     if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key === 'p') {
      event.preventDefault();
      window.print();
     }
    });
   }
   return false;
  }

  // Chrome keys native zoom by file URL. Keep index.html as the top document.
  if (location.pathname !== home.pathname || location.search) {
   location.replace(bookURL(route()));
   return true;
  }
  const requestedPage = () => {
   if (!location.hash.startsWith('#/')) return 'index.html' + location.hash;
   const page = location.hash.slice(2);
   return isBookPage(page) ? page : 'index.html';
  };
  const frame = document.createElement('iframe');
  frame.name = frameName;
  frame.title = '教材学习与实践';
  frame.className = 'offline-reader';
  frame.allow = 'clipboard-write *';
  frame.src = new URL(requestedPage(), base).href;
  window.addEventListener('message', (event) => {
   const page = event.data;
   if (event.source !== frame.contentWindow || (event.origin !== 'null' && event.origin !== 'file://') ||
       page?.type !== frameName || !isBookPage(page.route)) return;
   // Reflect anchors and exercise selection without adding a second Back step.
   const url = bookURL(page.route);
   if (location.href !== url) history.replaceState(null, '', url);
   document.title = page.title;
  });
  window.addEventListener('hashchange', () => {
   frame.contentWindow.location.replace(new URL(requestedPage(), base).href);
  });
  document.body.replaceChildren(frame);
  frame.focus();
  return true;
 }
})();
