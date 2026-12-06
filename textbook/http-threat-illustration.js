'use strict';
(() => {
  const section = document.querySelector('#http协议威胁');
  const dialog = document.querySelector('#threat-demo');
  if (!section || !dialog) return;
  const icon = (name, alt) => `<img src="../media/http-threat-icons/${name}.png" alt="${alt}">`;
  const node = (kind, image, title, note) => `<div class="threat-case-node ${kind}">${icon(image, title)}<strong>${title}</strong><em>${note}</em></div>`;
  const riskComparison = () => `<section class="risk-comparison" aria-label="两类流量劫持案例对照"><div class="risk-compare-heading"><strong>不同的中间位置，相同的通信风险</strong><span>沿着两条路径观察风险如何产生</span></div><div class="risk-cases"><article class="risk-case"><img src="../media/http-threat-icons/router.png" alt=""><div><strong>Wi‑Fi / 伪基站</strong><p>通过假冒接入点取得中间位置</p></div></article><article class="risk-case"><img src="../media/http-threat-icons/attacker.png" alt=""><div><strong>不良 ISP</strong><p>利用本就处在通信路径中的位置</p></div></article></div><div class="risk-arrow" aria-hidden="true">↓</div><div class="risk-common"><strong>共同条件</strong><span>未加密的 HTTP 内容经过不可信的中间节点</span></div><div class="risk-arrow" aria-hidden="true">↓</div><div class="risk-effects"><article><b>隐私泄露</b><span>通信内容可能被观察</span></article><article><b>内容被篡改</b><span>网页可能被替换或插入内容</span></article></div><p class="risk-defense"><b>如何防护</b><span>使用 HTTPS，并检查浏览器的证书警告。</span></p></section>`;
  const wifiFlow = (isp = false) => `<div class="wifi-diagram"><div class="wifi-diagram-heading"><strong>${isp ? '案例二：不良 ISP 劫持' : '案例一：Wi‑Fi / 伪基站劫持'}</strong><span>观察请求与响应在通信路径中的流向</span></div><svg class="wifi-links" viewBox="0 0 800 300" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="wifi-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="#2581be"/></marker></defs><path class="wifi-base" d="M205 135 L350 207 M450 207 L595 135"/><path class="wifi-travel wifi-leg-1" d="M205 135 L350 207"/><path class="wifi-travel wifi-leg-2" d="M450 207 L595 135"/><path class="wifi-travel wifi-leg-3" d="M595 135 L450 207"/><path class="wifi-travel wifi-leg-4" d="M350 207 L205 135"/></svg><div class="wifi-party wifi-user">${icon('visitor', '访问者')}<strong>访问者</strong><small>浏览器</small></div><div class="wifi-party wifi-server">${icon('server', '目标网站')}<strong>目标网站</strong><small>提供原始网页</small></div><div class="wifi-party wifi-middle">${icon(isp ? 'attacker' : 'router', isp ? '不良 ISP' : '假冒热点或伪基站')}<strong>${isp ? '不良 ISP' : '假冒热点 / 伪基站'}</strong><small>${isp ? '天然处于通信路径' : '处于通信路径中'}</small></div><ol class="wifi-steps" aria-label="HTTP 劫持传递步骤"><li>① 浏览器发送 HTTP 请求</li><li>② 中间人转发请求给网站</li><li>③ 网站返回原始 HTTP 响应</li><li>④ 中间人篡改响应并发回访问者</li></ol></div>`;
  const flow = (role, source, middle, altered) => `<div class="threat-topology ${role}"><div class="threat-case-caption"><b>${role === 'normal' ? '正常 HTTP 通信' : role === 'wifi' ? '案例一：Wi‑Fi / 伪基站劫持' : '案例二：不良 ISP 劫持'}</b><span>四段传递依次点亮；报文说明标在箭头上方</span></div><div class="topology-node visitor">${node('visitor', 'visitor', '访问者', '浏览器发起访问')}</div><div class="topology-node middle">${node('middle', middle, source, '处于通信路径中')}</div><div class="topology-node target">${node('target', 'server', '目标网站', '生成原始响应')}</div><div class="topology-edge request-one"><small>① HTTP 请求</small><i>→</i><em>发往中间人</em></div><div class="topology-edge request-two"><small>② 原始请求</small><i>→</i><em>中间人转发</em></div><div class="topology-edge response-one"><small>③ HTTP 响应</small><i>←</i><em>回复中间人</em></div><div class="topology-edge response-two"><small>${altered ? '④ 被篡改的响应' : '④ 原始响应'}</small><i>←</i><em>${altered ? '中间人劫持后传回' : '原样传回访问者'}</em></div>${altered ? `<div class="topology-altered">${node('altered', 'website', '篡改内容', '插入广告、重定向或假冒提示')}</div>` : ''}</div>`;
  const attach = () => {
    if (!dialog.classList.contains('has-web-illustration')) return;
    const stage = dialog.querySelector('#threat-stage');
    if (!stage || stage.querySelector('.threat-web-visual')) return;
    const active = Math.max(Array.from(dialog.querySelectorAll('#threat-flow-track > div')).findIndex((node) => node.classList.contains('is-active')), 0);
    const visual = active === 0 ? flow('normal', '普通网络', 'router', false) : active === 1 ? wifiFlow() : active === 2 ? wifiFlow(true) : riskComparison();
    const example = (active === 1 || active === 2) ? `<section class="wifi-response-example" aria-label="HTTP 响应改写示例"><div class="wifi-response-original"><strong>网站返回的原始响应</strong><code>HTTP/1.1 200 OK<br>Content-Type: text/html<br><br>&lt;h1&gt;校园服务&lt;/h1&gt;<br>&lt;p&gt;欢迎访问校园服务&lt;/p&gt;</code><div class="wifi-page"><b>校园服务</b><span>欢迎访问校园服务</span></div></div><div class="wifi-rewrite" aria-hidden="true">→<small>中间人改写响应正文</small></div><div class="wifi-response-modified"><strong>访问者收到的响应</strong><code>HTTP/1.1 200 OK<br>Content-Type: text/html<br><br>&lt;h1&gt;校园服务&lt;/h1&gt;<br><span>&lt;p&gt;请点击领取优惠&lt;/p&gt;</span></code><div class="wifi-page"><b>校园服务</b><span>请点击领取优惠</span></div><small>替换了页面内容</small></div></section>` : '';
    stage.insertAdjacentHTML('beforeend', `<figure class="threat-web-visual single-case step-${active}" aria-label="HTTP 劫持案例的请求与响应路径"><figcaption><span>HTTP 流量劫持 · 当前案例结构图</span><small>${active === 3 ? '比较两类案例的共同风险' : '按顺序观察请求与响应'}</small></figcaption>${visual}${example}<p class="threat-visual-credit">图标素材经改色后使用：<a href="https://www.flaticon.com/" target="_blank" rel="noreferrer">Flaticon</a>（免费素材按原作者署名要求使用）</p></figure>`);
  };
  const updateWifi = () => {
    const diagram = dialog.querySelector('.wifi-diagram');
    if (diagram) {
      const track = [...dialog.querySelectorAll('#threat-flow-track > div')];
      const step = track.findIndex((item) => item.classList.contains('is-active'));
      const scrubber = dialog.querySelector('#threat-scrubber');
      const position = Number(scrubber.value) / 1000 * track.length;
      const phase = Math.min(3, Math.max(0, Math.floor((position - step) * 4)));
      diagram.dataset.phase = String(phase + 1);
      diagram.closest('.threat-web-visual').dataset.phase = String(phase + 1);
    }
    requestAnimationFrame(updateWifi);
  };
  requestAnimationFrame(updateWifi);
  new MutationObserver(attach).observe(dialog.querySelector('#threat-stage'), { childList: true });
  section.addEventListener('click', (event) => {
    const button = event.target.closest('[data-threat]');
    if (!button) return;
    dialog.classList.toggle('has-web-illustration', button.dataset.threat === 'hijack');
    requestAnimationFrame(attach);
  });
})();
