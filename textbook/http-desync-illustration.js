'use strict';
(() => {
  const section = document.querySelector('#http协议威胁');
  const dialog = document.querySelector('#threat-demo');
  if (!section || !dialog) return;
  const stage = dialog.querySelector('#threat-stage');
  const explanation = dialog.querySelector('#threat-explanation');
  let selected = '';
  const scenes = [
    { title:'正常请求：两端边界一致', data:['请求头','请求体','下一条请求'], front:['请求头','请求体','下一条请求'], back:['请求头','请求体','下一条请求'], steps:['同一数据流送达前端','前端识别请求边界','后端识别相同边界','下一条请求独立处理'], focus:'边界一致', detail:'前端与后端对当前请求结束的位置有相同理解，后续数据作为下一条请求处理。' },
    { title:'CL.TE 与 TE.CL：定界依据不同', data:['请求头','当前请求体','后续数据'], front:['按 CL / TE 识别','当前请求结束','后续数据'], back:['按 TE / CL 识别','结束位置不同','可能残留'], steps:['同一数据流进入前端','前端按一种规则定界','后端按另一种规则定界','两端对结束位置产生分歧'], focus:'边界分歧', detail:'CL.TE 表示前端依据 Content-Length、后端依据 Transfer-Encoding；TE.CL 的方向相反。' },
    { title:'TE.TE：对字段格式的理解不同', data:['请求头','TE 格式变体','请求体'], front:['识别 TE','按分块定界','后续数据'], back:['未识别 TE','采用其他规则','可能产生分歧'], steps:['两端均支持分块编码','前端接受字段格式','后端未作相同识别','解析规则可能不一致'], focus:'格式差异', detail:'两端对 Transfer-Encoding 字段的规范化或容错不同，可能导致只在一端生效。' },
    { title:'残留数据影响后续请求', data:['当前请求','未消费的内容','后续用户请求'], front:['转发当前请求','连接继续复用','后续用户请求'], back:['当前请求结束','残留留在缓冲区','与后续数据相遇'], steps:['前后端结束位置不一致','后端缓冲区保留额外内容','正常用户请求进入同一连接','残留内容可能影响后续解析'], focus:'共享连接', detail:'当后端连接被复用时，未被消费的数据可能影响后续请求的解析；具体效果取决于实现。' },
    { title:'Host 二义性：路由理解不同', data:['请求地址','Host 信息','目标资源'], front:['前端使用的目标','缓存或路由','目标 A'], back:['后端使用的目标','后端路由','目标 B'], steps:['请求包含有歧义的目标信息','前端选择一种解释','后端选择另一种解释','缓存键与路由目标可能不一致'], focus:'目标解释', detail:'重复 Host、格式差异或绝对 URI 与 Host 不一致，可能使不同组件选择不同目标。' },
    { title:'HTTP/2 转 HTTP/1.1：转换边界', data:['HTTP/2 帧','边缘转换','HTTP/1.1 请求'], front:['按帧处理','转换报文','转发到源站'], back:['接收转换结果','按 HTTP/1.1 定界','解释请求边界'], steps:['客户端发送 HTTP/2 请求','边缘组件转换为 HTTP/1.1','后端按转换结果解析','若语义不一致可能产生风险'], focus:'协议转换', detail:'协议转换器必须确保转换前后的请求边界和字段语义一致。' },
    { title:'总结：统一消息语义', data:['统一规则','拒绝歧义','安全转发'], front:['明确边界','规范字段','一致路由'], back:['明确边界','规范字段','一致路由'], steps:['核对消息边界','拒绝冲突和歧义输入','确保转换语义一致','降低解析差异带来的风险'], focus:'防护思路', detail:'在代理、转换器和后端之间保持一致的解析规则，并拒绝有歧义的输入。' },
  ];
  const row = (label, values, kind) => `<div class="desync-row ${kind}"><b>${label}</b><div>${values.map((value, i) => `<span class="desync-cell cell-${i}">${value}</span>`).join('')}</div></div>`;
  const render = () => {
    if (selected !== 'desync' || !dialog.open || stage.querySelector('.desync-illustration')) return;
    const index = [...dialog.querySelectorAll('#threat-flow-track > div')].findIndex((el) => el.classList.contains('is-active'));
    if (index < 0 || !scenes[index]) return;
    const scene = scenes[index];
    stage.insertAdjacentHTML('beforeend', `<figure class="desync-illustration"><figcaption><strong>${scene.title}</strong><span>示意数据 · 并非真实请求</span></figcaption><div class="desync-flow-header"><div><img src="../media/http-threat-icons/visitor.png" alt=""><b>客户端</b></div><span>→</span><div><img src="../media/http-threat-icons/router.png" alt=""><b>前端代理</b></div><span>→</span><div><img src="../media/http-threat-icons/server.png" alt=""><b>后端服务器</b></div></div><div class="desync-comparison">${row('同一数据',scene.data,'input')}${row('前端理解',scene.front,'front')}${row('后端理解',scene.back,'back')}</div><ol class="desync-steps">${scene.steps.map((item) => `<li>${item}</li>`).join('')}</ol><p class="desync-result">${scene.detail}</p><p class="desync-credit">图标素材经改色后使用：<a href="https://www.flaticon.com/" target="_blank" rel="noreferrer">Flaticon</a></p></figure>`);
  };
  const updateExplanation = () => {
    if (selected !== 'desync' || !dialog.open) return;
    const index = [...dialog.querySelectorAll('#threat-flow-track > div')].findIndex((el) => el.classList.contains('is-active'));
    if (index < 0 || !scenes[index] || explanation.textContent.includes(scenes[index].detail)) return;
    const scene = scenes[index];
    explanation.innerHTML = `<dt>${scene.focus}</dt><dd>${scene.detail}</dd><dt>观察顺序</dt><dd>${scene.steps.join(' → ')}</dd>`;
  };
  new MutationObserver(render).observe(stage, { childList: true });
  new MutationObserver(updateExplanation).observe(explanation, { childList: true });
  section.addEventListener('click', (event) => { const button = event.target.closest('[data-threat]'); if (button) { selected = button.dataset.threat; requestAnimationFrame(render); } });
  const update = () => {
    const diagram = stage.querySelector('.desync-illustration');
    if (diagram) {
      const entries = [...dialog.querySelectorAll('#threat-flow-track > div')];
      const index = entries.findIndex((el) => el.classList.contains('is-active'));
      const progress = Number(dialog.querySelector('#threat-scrubber').value) / 1000 * entries.length;
      diagram.dataset.phase = String(Math.min(4, Math.max(1, Math.floor((progress - index) * 4) + 1)));
      diagram.classList.toggle('has-difference', index > 0 && index < 6);
    }
    requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
})();
