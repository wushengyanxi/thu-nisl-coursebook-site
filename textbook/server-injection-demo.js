'use strict';
(() => {
  const heading = [...document.querySelectorAll('h4.book-minor-heading')].find((item) => item.textContent.includes('服务端注入攻击与防范'));
  if (!heading) return;
  const opener = document.createElement('button');
  opener.type = 'button'; opener.className = 'threat-demo-trigger'; opener.textContent = '播放注入演示';
  heading.append(' ', opener);
  document.body.insertAdjacentHTML('beforeend', `<dialog class="threat-demo" id="server-injection-demo" aria-labelledby="server-injection-title"><div class="threat-demo-shell"><header class="threat-demo-header"><div><span>交互演示 · 8.4.2 服务端注入</span><h2 id="server-injection-title">用户数据为什么会成为指令？</h2><p>以下示例均为浏览器内的虚拟数据，不执行命令或数据库操作。</p></div><button type="button" data-close aria-label="关闭演示">×</button></header><div class="threat-demo-body"><section class="threat-intro"><span id="server-injection-index"></span><h3 id="server-injection-step"></h3><p id="server-injection-description"></p></section><section class="threat-workspace"><aside class="threat-ledger"><span>选择子场景</span><div class="server-injection-tabs"><button type="button" data-scenario="command">命令注入</button><button type="button" data-scenario="sql">SQL 注入</button></div><dl><dt>观察重点</dt><dd>用户数据与代码边界</dd></dl></aside><main class="threat-board"><div id="server-injection-stage"></div><section class="threat-explanation"><span>本步讲解</span><h4 id="server-injection-explanation-title"></h4><p id="server-injection-explanation"></p></section></main><aside class="threat-flow"><h4>动画步骤</h4><div id="server-injection-flow"></div></aside></section></div><footer class="threat-footer"><div class="threat-progress"><span id="server-injection-now">00:00</span><input id="server-injection-progress" type="range" min="0" max="1000" value="0" aria-label="演示进度"><span id="server-injection-total">00:40</span></div><div class="threat-controls"><button type="button" data-restart>重播</button><button type="button" data-pause>暂停</button><button type="button" data-mode>自动播放</button><label>速度 <select data-speed><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label><button type="button" data-prev>上一段</button><button type="button" data-next>下一段</button></div></footer></div></dialog>`);
  const dialog = document.querySelector('#server-injection-demo');
  const $ = (selector) => dialog.querySelector(selector);
  const scenarios = {
    command: [
      ['正常业务','应用接收地址并请求连通性检查。','192.0.2.10','应用','预期检查','地址是用户提供的数据。'],
      ['用户控制输入','攻击者可以修改传入的地址参数。','192.0.2.10; echo INJECTION_DEMO','输入参数','尚未执行','分号可能被 shell 当作命令分隔符；示例中的 echo 仅为无害演示。'],
      ['不安全拼接','应用把用户内容拼入命令字符串。','固定模板 + 用户输入','解释器','额外操作进入结构','应用把地址直接拼接到 ping 后，再交给 shell。分号结束原本的命令，后面的 echo INJECTION_DEMO 被解释为另一条命令，因此页面的模拟输出中多出 INJECTION_DEMO。红色标出造成变化的输入及异常输出。'],
      ['安全对照','相同输入作为独立参数传入，不经 shell 字符串解释。','原样参数','预设程序','不触发额外操作','相同输入先经过地址格式校验，因包含分号和额外文字被拒绝；即使以参数数组传递，也不会让 shell 把分号解释为命令分隔符。'],
    ],
    sql: [
      ['正常业务','用户查询自己的虚拟订单 100001。','订单 100001','应用','订单查询','订单号作为查询条件。'],
      ['用户控制输入','攻击者可修改订单号参数。',"100001' OR '1'='1' -- ",'输入参数','尚未查询','输入中的引号和 OR 可能改变拼接后查询的条件。'],
      ['不安全拼接','应用将输入拼入 SQL 文本。','查询模板 + 用户输入','数据库解析','额外操作进入结构','拼接时，订单号后的单引号提前结束字符串；OR 条件改变原本只查询一个订单的逻辑，示例中恒真条件使两条虚拟订单都被返回。双短横线在支持该注释语法的数据库中使后续文本成为注释。红色标出注入片段及多返回的订单。'],
      ['安全对照','相同输入作为绑定参数传入。','原样参数','预处理语句','查询结构不变','参数绑定先确定 SQL 查询结构，再把整段输入作为一个订单号值。引号和 OR 不再充当 SQL 语法，因此示例中没有匹配的订单；若系统将订单号约束为数字，也可提前拒绝该输入。'],
    ],
  };
  let scenario = 'command', step = 0, elapsed = 0, playing = false, manual = false, speed = 1, last = 0, frame = 0, resume = false;
  const duration = 10, total = () => scenarios[scenario].length * duration;
  const time = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2,'0')}:${String(Math.floor(seconds % 60)).padStart(2,'0')}`;
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  function render() {
    const current = scenarios[scenario][step];
    $('#server-injection-index').textContent = `动画 ${String(step + 1).padStart(2,'0')} / 04 · ${manual ? '手动逐段' : '自动播放'}`;
    $('#server-injection-step').textContent = current[0]; $('#server-injection-description').textContent = current[1];
    const trace = step === 0 ? '正常处理：仅执行预设操作。' : step === 1 ? '输入尚未被处理；攻击者只能控制输入字段。' : step === 2 ? (scenario === 'command' ? '模拟轨迹：连通性检测 → 输出 INJECTION_DEMO。' : '模拟轨迹：OR 条件为真，返回两条虚拟订单。') : (scenario === 'command' ? '模拟轨迹：将整个输入视为地址参数，校验后拒绝。' : '模拟轨迹：整段输入作为订单号参数，没有匹配记录。');
    const normalValue = scenario === 'command' ? '192.0.2.10' : '100001';
    const demonstrationValue = scenario === 'command' ? '192.0.2.10; echo INJECTION_DEMO' : "100001' OR '1'='1' -- ";
    const displayedValue = step === 0 ? normalValue : demonstrationValue;
    const template = scenario === 'command' ? 'ping ' : "SELECT * FROM OrdersTable WHERE ID = '";
    const result = step < 2 ? (step === 0 ? (scenario === 'command' ? '检测完成：主机可达（模拟）' : '订单 100001：处理中（模拟）') : '输入已准备，等待服务端处理') : step === 2 ? (scenario === 'command' ? '检测完成：主机可达<br><span class="injection-result-highlight">INJECTION_DEMO</span>' : '查询结果：<br>订单 100001 · 处理中<br><span class="injection-result-highlight">订单 100002 · 已完成</span>') : (scenario === 'command' ? '地址格式不合法，已拒绝。' : '未找到匹配的订单。');
    const inputParts = step === 0 ? escapeHtml(displayedValue) : escapeHtml(normalValue) + `<span class="${step === 3 ? 'injection-data' : 'injection-abnormal'}">${escapeHtml(displayedValue.slice(normalValue.length))}</span>`;
    $('#server-injection-stage').innerHTML = `<div class="injection-web-demo" data-phase="0"><section class="injection-browser"><div class="injection-browser-bar"><i></i><i></i><i></i><span>campus.example.test / ${scenario === 'command' ? 'network-check' : 'orders'}</span></div><div class="injection-browser-body"><small>CAMPUS DEMO · 虚拟教学应用</small><h4>${scenario === 'command' ? '网络连通性检测' : '订单查询'}</h4><p>${scenario === 'command' ? '输入目标地址，查看服务端的检测结果。' : '输入订单号，查看订单处理状态。'}</p><label>${scenario === 'command' ? '主机地址' : '订单号'}<span class="injection-form-row"><input type="text" value="${escapeHtml(displayedValue)}" readonly aria-label="虚拟输入"><button type="button" data-demo-submit>${scenario === 'command' ? '开始检测' : '查询订单'}</button></span></label>${step > 0 ? `<div class="injection-input-detail"><small>${step === 3 ? "作为数据传入" : "红色为额外输入"}</small><code>${inputParts}</code></div>` : ""}<div class="injection-result"><small>页面返回</small><strong>${result}</strong></div></div></section><section class="injection-backend"><div class="injection-backend-title"><strong>服务端处理过程</strong><span>虚拟执行轨迹</span></div><div class="injection-wire"><span>用户输入</span><i>→</i><span>应用程序</span><i>→</i><span>${scenario === 'command' ? '解释器' : '数据库'}</span><b class="injection-packet">数据</b></div><div class="injection-code"><small>${step === 3 ? (scenario === 'command' ? '参数数组：结构与数据分离' : '参数绑定：结构与数据分离') : '应用处理结构'}</small><div><span class="injection-fixed">${escapeHtml(step === 3 ? (scenario === 'command' ? 'ping 参数：' : 'SELECT * FROM OrdersTable WHERE ID = ?　参数：') : template)}</span><span class="injection-data">${inputParts}</span>${scenario === 'sql' && step !== 3 ? "'" : ''}</div><p>${trace}</p></div><div class="server-injection-compare"><button type="button" data-compare="2">不安全拼接</button><button type="button" data-compare="3">安全处理</button></div></section></div><p class="server-injection-phase" aria-live="polite"></p>`;
    dialog.querySelectorAll('[data-compare]').forEach((button) => button.addEventListener('click', () => { stop(); step = Number(button.dataset.compare); elapsed = 0; render(); }));
    $('[data-demo-submit]').addEventListener('click', () => { stop(); step = step === 0 ? 0 : 2; elapsed = 0; render(); play(); });
    $('#server-injection-explanation-title').textContent = current[0]; $('#server-injection-explanation').textContent = current[5];
    $('#server-injection-flow').innerHTML = scenarios[scenario].map((item,i) => `<div class="${i===step?'is-active':i<step?'is-complete':''}">${item[0]}</div>`).join('');
    dialog.querySelectorAll('[data-scenario]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.scenario === scenario)));
    controls();
  }
  function controls() { $('#server-injection-now').textContent = time(step * duration + elapsed); $('#server-injection-total').textContent = time(total()); $('#server-injection-progress').value = Math.round((step * duration + elapsed) / total() * 1000); $('[data-pause]').textContent = playing ? '暂停' : '继续'; $('[data-mode]').textContent = manual ? '手动逐段' : '自动播放'; $('[data-prev]').disabled = step === 0; $('[data-next]').disabled = step === scenarios[scenario].length - 1; const view = dialog.querySelector('.injection-web-demo'); if (view) { const phase = Math.min(3,Math.floor(elapsed / duration * 4)); view.dataset.phase = String(phase); const labels = ['① 用户在网页填写输入','② 输入提交到服务端','③ 应用与解释器处理数据','④ 浏览器显示虚拟结果']; const line = dialog.querySelector('.server-injection-phase'); if(line.textContent !== labels[phase]) line.textContent = labels[phase]; } }
  function stop() { playing = false; cancelAnimationFrame(frame); last = 0; controls(); }
  function tick(now) { if (!playing || !dialog.open) return; if (last) elapsed += Math.min((now-last)/1000,.1)*speed; last=now; if (elapsed >= duration) { if (manual || step === scenarios[scenario].length - 1) { elapsed=duration; stop(); } else { step++; elapsed=0; render(); } } controls(); if (playing) frame=requestAnimationFrame(tick); }
  function play() { if (step===scenarios[scenario].length-1 && elapsed>=duration) { step=0; elapsed=0; render(); } if (!playing) { playing=true; last=0; controls(); frame=requestAnimationFrame(tick); } }
  function go(next) { const wasPlaying=playing; stop(); step=Math.max(0,Math.min(scenarios[scenario].length-1,next)); elapsed=0; render(); if (wasPlaying) play(); }
  opener.addEventListener('click',()=>{ step=0; elapsed=0; dialog.showModal(); render(); play(); });
  $('[data-close]').onclick=()=>dialog.close(); dialog.addEventListener('close',()=>{stop(); opener.focus();});
  dialog.querySelectorAll('[data-scenario]').forEach((button)=>button.addEventListener('click',()=>{const wasPlaying=playing; stop(); scenario=button.dataset.scenario; step=0; elapsed=0; render(); if(wasPlaying)play();}));
  $('[data-restart]').onclick=()=>{stop();step=0;elapsed=0;render();play();}; $('[data-pause]').onclick=()=>playing?stop():play(); $('[data-mode]').onclick=()=>{manual=!manual;controls();}; $('[data-speed]').onchange=(event)=>{speed=Number(event.target.value);}; $('[data-prev]').onclick=()=>go(step-1); $('[data-next]').onclick=()=>go(step+1);
  $('#server-injection-progress').oninput=(event)=>{const value=Number(event.target.value);if(playing)resume=true;stop();const position=value/1000*total();step=Math.min(scenarios[scenario].length-1,Math.floor(position/duration));elapsed=position-step*duration;render();}; $('#server-injection-progress').onchange=()=>{if(resume && step*duration+elapsed<total())play();resume=false;};
})();
