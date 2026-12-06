'use strict';
(() => {
  const section = document.querySelector('#http协议威胁');
  const dialog = document.querySelector('#threat-demo');
  if (!section || !dialog) return;
  const stage = dialog.querySelector('#threat-stage');
  let selected = '';
  const scenes = [
    { title: '直连：一条客户端连接', roles: ['访问者', '网络', '目标网站'], notes: ['发起请求', '直接转发', '连接对端是访问者'], labels: ['① 访问者发起请求', '② 请求到达目标网站', '③ 网站返回响应', '④ 访问者收到响应'], result: '目标网站直接看到连接对端的地址。' },
    { title: '代理：两段独立连接', roles: ['访问者', 'HTTP 代理', '目标网站'], notes: ['连接代理', '转发 HTTP 请求', '连接对端是代理'], labels: ['① 客户端连接代理', '② 代理建立回源连接', '③ 网站向代理返回响应', '④ 代理将响应转给客户端'], result: '两段连接各自建立；网站看到代理侧的连接地址。' },
    { title: '案例一：开放代理被滥用', roles: ['攻击者', '开放代理', '目标服务'], notes: ['发送请求', '错误配置允许任意使用', '看到代理侧连接'], labels: ['① 攻击者连接开放代理', '② 代理向目标转发请求', '③ 目标向代理返回响应', '④ 响应经代理返回'], result: '开放代理可能被滥用来转发请求；目标服务不能仅凭连接对端确定原始客户端。' },
    { title: '代理的不同角色', roles: ['客户端', '代理组件', '网站 / 源站'], notes: ['发送请求', '开放代理、Web 应用代理或 CDN', '处理转发请求'], labels: ['① 各类代理都处于通信路径中', '② 具体部署方式不同', '③ 两端连接分别管理', '④ 风险取决于配置与实现'], result: '教材列出三类可能被滥用的代理，本段只说明它们的共同边界。' },
    { title: '案例二：CDN 连接生命周期不一致', roles: ['客户端', 'CDN 边缘', '源站'], notes: ['请求后断开', '维护两段连接', '可能继续发送资源'], labels: ['① 客户端请求较大资源', '② 边缘节点向源站请求', '③ 客户端提前断开', '④ 回源连接可能继续传输'], result: '在存在生命周期不一致的实现中，客户端断开后，回源传输仍可能消耗源站资源。' },
    { title: '两类代理滥用的关注点', roles: ['请求来源', '代理边界', '目标服务'], notes: ['来源可能被间接隐藏', '连接分别管理', '识别来源并控制资源'], labels: ['① 开放代理可被任意访问', '② 转发改变来源可见性', '③ CDN 两段连接可不同步', '④ 目标可能承担额外负载'], result: '开放代理侧重来源与访问控制；CDN 案例侧重两段连接的生命周期和资源消耗。' },
  ];
  const descriptions = [
    ['直连条件', '客户端与网站之间只有一条端到端 TCP 连接。', '观察重点', '网站从连接对端获得客户端的网络地址。'],
    ['连接变化', '代理分别与客户端和网站建立连接，管理两个连接的状态。', '观察重点', '网站看到的是代理侧连接；客户端信息需要依赖可信的转发机制。'],
    ['成立条件', '代理配置错误，允许不特定用户转发 HTTP 请求。', '结果', '攻击者可借代理发起请求，目标看到的连接来源是代理。'],
    ['共同之处', '代理接收并转发请求，通常管理两侧不同的连接。', '区别', '开放代理、Web 应用代理和 CDN 的部署与使用方式不同。'],
    ['成立条件', '边缘节点与源站的连接没有随客户端断开而及时停止。', '结果', '源站仍可能向边缘节点传输资源，消耗带宽等资源。'],
    ['来源风险', '开放代理可能被滥用来隐藏请求的直接来源。', '资源风险', '连接生命周期不一致可能导致不必要的回源传输。'],
  ];
  const image = (name) => `<img src="../media/http-threat-icons/${name}.png" alt="">`;
  const render = () => {
    if (selected !== 'proxy' || !dialog.open) return;
    const index = [...dialog.querySelectorAll('#threat-flow-track > div')].findIndex((el) => el.classList.contains('is-active'));
    if (index < 0 || stage.querySelector('.proxy-illustration')) return;
    const scene = scenes[index];
    const pictures = index === 2 ? ['attacker', 'router', 'server'] : ['visitor', 'router', 'server'];
    stage.insertAdjacentHTML('beforeend', `<figure class="proxy-illustration"><figcaption><strong>${scene.title}</strong><span>按顺序观察请求、连接和响应</span></figcaption><div class="proxy-network"><div class="proxy-network-line left"></div><div class="proxy-network-line right"></div>${scene.roles.map((role, i) => `<div class="proxy-party proxy-party-${i}">${image(pictures[i])}<b>${role}</b><small>${scene.notes[i]}</small></div>`).join('')}</div><div class="proxy-connection-notes"><span>${index === 0 ? '客户端 → 网站' : '连接一：客户端 → 代理'}</span><span>${index === 0 ? '网站 → 客户端' : '连接二：代理 → 网站'}</span></div><ol class="proxy-scene-steps">${scene.labels.map((label) => `<li>${label}</li>`).join('')}</ol><div class="proxy-scene-result">${scene.result}</div><p class="proxy-credit">图标素材经改色后使用：<a href="https://www.flaticon.com/" target="_blank" rel="noreferrer">Flaticon</a></p></figure>`);
    const info = descriptions[index];
    dialog.querySelector('#threat-explanation').innerHTML = `<dt>${info[0]}</dt><dd>${info[1]}</dd><dt>${info[2]}</dt><dd>${info[3]}</dd>`;
  };
  new MutationObserver(render).observe(stage, { childList: true });
  const explanation = dialog.querySelector('#threat-explanation');
  new MutationObserver(() => {
    if (selected !== 'proxy' || !dialog.open) return;
    const index = [...dialog.querySelectorAll('#threat-flow-track > div')].findIndex((el) => el.classList.contains('is-active'));
    if (index < 0 || explanation.textContent.includes(descriptions[index][1])) return;
    const info = descriptions[index];
    explanation.innerHTML = `<dt>${info[0]}</dt><dd>${info[1]}</dd><dt>${info[2]}</dt><dd>${info[3]}</dd>`;
  }).observe(explanation, { childList: true });
  section.addEventListener('click', (event) => {
    const button = event.target.closest('[data-threat]');
    if (!button) return;
    selected = button.dataset.threat;
    requestAnimationFrame(render);
  });
  const update = () => {
    const diagram = stage.querySelector('.proxy-illustration');
    if (diagram) {
      const entries = [...dialog.querySelectorAll('#threat-flow-track > div')];
      const index = entries.findIndex((el) => el.classList.contains('is-active'));
      const progress = Number(dialog.querySelector('#threat-scrubber').value) / 1000 * entries.length;
      const phase = Math.min(4, Math.max(1, Math.floor((progress - index) * 4) + 1));
      diagram.dataset.phase = String(phase);
      diagram.classList.toggle('client-disconnected', index === 4 && phase >= 3);
    }
    requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
})();
