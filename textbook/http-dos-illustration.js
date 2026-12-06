'use strict';
(() => {
  const section = document.querySelector('#http协议威胁');
  const dialog = document.querySelector('#threat-demo');
  if (!section || !dialog) return;
  const stage = dialog.querySelector('#threat-stage');
  const explanation = dialog.querySelector('#threat-explanation');
  let selected = '';
  const scenes = [
    { title: '正常访问：服务资源可用', roles: ['正常用户', '正常请求', '目标网站'], pictures: ['visitor', 'website', 'server'], detail: ['用户发起普通请求', '网站处理请求', '资源保持可用', '响应返回用户'], focus: '资源基线', impact: '带宽、处理能力和连接槽位均有余量，用户可以获得响应。', resource: 'normal' },
    { title: '流量攻击：直接洪泛', roles: ['多个攻击源', '大量请求', '目标网站'], pictures: ['attacker', 'website', 'server'], detail: ['多个攻击源同时发送', '请求流量不断汇聚', '目标入口资源趋紧', '正常访问受到影响'], focus: '资源瓶颈', impact: '大量流量可能压满链路带宽，也可能耗尽目标的处理能力。', resource: 'bandwidth' },
    { title: '流量攻击：反射放大', roles: ['攻击者', '第三方响应源', '受害目标'], pictures: ['attacker', 'router', 'server'], detail: ['伪造受害者源地址', '向第三方发送小请求', '第三方发出较大响应', '响应流量汇聚到受害者'], focus: '放大路径', impact: '第三方将较大的响应发往被伪造的受害者地址，目标承受汇聚流量。', resource: 'bandwidth' },
    { title: 'CC 攻击：处理成本不对称', roles: ['攻击者', '复杂应用请求', '应用与数据库'], pictures: ['attacker', 'website', 'server'], detail: ['发送看似普通的请求', '请求触发复杂计算或查询', '应用和数据库持续处理', '处理资源紧张'], focus: '资源瓶颈', impact: '请求流量未必很大，但动态页面或复杂查询会消耗 CPU 和数据库资源。', resource: 'cpu' },
    { title: '慢速 HTTP：连接长期占用', roles: ['低速客户端', '不完整请求', '服务器连接池'], pictures: ['attacker', 'website', 'server'], detail: ['建立多个连接', '缓慢发送请求片段', '服务器等待剩余内容', '可用连接槽位减少'], focus: '资源瓶颈', impact: '未加固的服务器可能长期保留等待中的连接，影响新用户接入。', resource: 'connections' },
    { title: '三类攻击：比较资源瓶颈', roles: ['流量攻击', 'CC 攻击', '慢速 HTTP'], pictures: ['router', 'website', 'server'], detail: ['流量攻击：带宽或处理能力', 'CC 攻击：应用与数据库处理', '慢速 HTTP：并发连接槽位', '资源耗尽会影响正常用户'], focus: '对比结论', impact: '三类攻击的主要瓶颈不同；图中状态仅用于解释，并非实测数据。', resource: 'compare' },
  ];
  const render = () => {
    if (selected !== 'dos' || !dialog.open || stage.querySelector('.dos-illustration')) return;
    const index = [...dialog.querySelectorAll('#threat-flow-track > div')].findIndex((el) => el.classList.contains('is-active'));
    if (index < 0 || !scenes[index]) return;
    const scene = scenes[index];
    const parties = scene.roles.map((role, i) => `<div class="dos-party"><img src="../media/http-threat-icons/${scene.pictures[i]}.png" alt=""><strong>${role}</strong></div>`).join('');
    stage.insertAdjacentHTML('beforeend', `<figure class="dos-illustration" data-resource="${scene.resource}"><figcaption><strong>${scene.title}</strong><span>虚拟资源状态 · 随步骤变化</span></figcaption><div class="dos-path"><div class="dos-path-line"></div><div class="dos-packet" aria-hidden="true"></div>${parties}</div><ol class="dos-steps">${scene.detail.map((item) => `<li>${item}</li>`).join('')}</ol><section class="dos-resources" aria-label="资源状态示意"><div class="dos-resource-heading"><b>目标资源状态</b><span>示意，不代表真实测量值</span></div><div class="dos-resource" data-kind="bandwidth"><span>带宽</span><i><em></em></i><small></small></div><div class="dos-resource" data-kind="cpu"><span>处理能力</span><i><em></em></i><small></small></div><div class="dos-resource" data-kind="connections"><span>连接槽位</span><i><em></em></i><small></small></div></section><p class="dos-note">${scene.impact}</p><p class="dos-credit">图标素材经改色后使用：<a href="https://www.flaticon.com/" target="_blank" rel="noreferrer">Flaticon</a></p></figure>`);
  };
  const updateExplanation = () => {
    if (selected !== 'dos' || !dialog.open) return;
    const index = [...dialog.querySelectorAll('#threat-flow-track > div')].findIndex((el) => el.classList.contains('is-active'));
    if (index < 0 || !scenes[index] || explanation.textContent.includes(scenes[index].impact)) return;
    const scene = scenes[index];
    explanation.innerHTML = `<dt>${scene.focus}</dt><dd>${scene.impact}</dd><dt>观察步骤</dt><dd>${scene.detail.join(' → ')}</dd>`;
  };
  new MutationObserver(render).observe(stage, { childList: true });
  new MutationObserver(updateExplanation).observe(explanation, { childList: true });
  section.addEventListener('click', (event) => {
    const button = event.target.closest('[data-threat]');
    if (!button) return;
    selected = button.dataset.threat;
    requestAnimationFrame(render);
  });
  const update = () => {
    const diagram = stage.querySelector('.dos-illustration');
    if (diagram) {
      const entries = [...dialog.querySelectorAll('#threat-flow-track > div')];
      const index = entries.findIndex((el) => el.classList.contains('is-active'));
      const progress = Number(dialog.querySelector('#threat-scrubber').value) / 1000 * entries.length;
      const phase = Math.min(4, Math.max(1, Math.floor((progress - index) * 4) + 1));
      diagram.dataset.phase = String(phase);
      diagram.querySelectorAll('.dos-resource').forEach((resource) => {
        const pressured = diagram.dataset.resource === resource.dataset.kind || diagram.dataset.resource === 'compare';
        const level = pressured ? [18, 38, 62, 88][phase - 1] : 18;
        resource.querySelector('em').style.width = `${level}%`;
        resource.querySelector('small').textContent = pressured && phase >= 3 ? '逐渐紧张' : '可用';
        resource.classList.toggle('is-pressured', pressured && phase >= 3);
      });
    }
    requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
})();
