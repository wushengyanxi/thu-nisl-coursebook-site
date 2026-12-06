'use strict';
(() => {
  const heading = [...document.querySelectorAll('h4.book-minor-heading')].find(item => item.textContent.includes('访问控制攻击与防范'));
  if (!heading) return;
  const opener = document.createElement('button'); opener.type = 'button'; opener.className = 'threat-demo-trigger'; opener.textContent = '播放访问控制演示'; heading.append(' ', opener);
  document.body.insertAdjacentHTML('beforeend', `<dialog class="threat-demo" id="access-control-demo" aria-labelledby="access-title"><div class="threat-demo-shell"><header class="threat-demo-header"><div><span>交互演示 · 8.4.2 访问控制攻击与防范</span><h2 id="access-title">已登录，为什么仍不能访问？</h2><p>通过虚拟网页观察访问者、目标资源与服务端授权检查。</p></div><button type="button" data-close aria-label="关闭演示">×</button></header><div class="threat-demo-body"><section class="threat-intro"><span data-index></span><h3 data-title></h3><p data-description></p></section><section class="threat-workspace"><aside class="threat-ledger"><span>选择子场景</span><div class="access-tabs"><button type="button" data-scenario="horizontal">水平越权</button><button type="button" data-scenario="vertical">垂直越权</button><button type="button" data-scenario="ambiguity">HTTP 解析歧义</button></div><dl><dt>当前身份</dt><dd>普通用户 Alice</dd><dt>观察重点</dt><dd>身份、资源与授权</dd></dl></aside><main class="threat-board"><div class="access-compare"><span>实现方式</span><button type="button" data-security="unsafe">存在风险</button><button type="button" data-security="safe">安全对照</button></div><div data-stage></div><section class="threat-explanation"><span>本步讲解</span><h4 data-explanation-title></h4><p data-explanation></p></section></main><aside class="threat-flow"><h4>动画步骤</h4><div data-flow></div></aside></section></div><footer class="threat-footer"><div class="threat-progress"><span data-now>00:00</span><input data-progress type="range" min="0" max="1000" value="0" aria-label="演示进度"><span data-total>00:40</span></div><div class="threat-controls"><button type="button" data-restart>重播</button><button type="button" data-pause>暂停</button><button type="button" data-mode>自动播放</button><label>速度 <select data-speed><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label><button type="button" data-prev>上一段</button><button type="button" data-next>下一段</button></div></footer></div></dialog>`);
  const dialog = document.querySelector('#access-control-demo'), $ = selector => dialog.querySelector(selector);
  const scenes = {
    horizontal: {steps:[
      ['正常查看订单','Alice 已登录，只应查看自己的订单。','身份认证说明请求来自 Alice；访问订单时仍需要判断该订单是否属于她。'],
      ['更改订单编号','Alice 将订单编号从 100001 改为 100002。','订单编号来自请求，用户可以自行修改；隐藏页面入口或使用不容易猜到的编号都不能替代授权检查。'],
      ['服务端处理请求','服务端读取编号，并决定是否检查订单归属。','风险实现仅检查登录状态，直接根据编号查询订单；安全对照还会比较当前用户与订单所属用户。'],
      ['查看访问结果','观察另一个用户的订单是否被返回。','风险实现让 Alice 查看了 Bob 的订单，属于水平越权。安全对照检查资源归属并拒绝该请求。']
    ]},
    vertical: {steps:[
      ['普通用户登录','Alice 是普通用户，并非管理员。','身份认证只能确定当前用户是 Alice，不能据此认为她有管理权限。'],
      ['请求管理页面','Alice 直接请求管理员页面。','即使界面没有显示管理员入口，也可能直接发出对管理接口的请求。前端隐藏按钮不能代替服务端授权。'],
      ['检查用户角色','服务端处理管理页面请求。','风险实现只确认用户已登录；安全对照在管理接口上检查当前用户是否具备管理员权限。'],
      ['查看访问结果','观察普通用户是否进入管理页面。','风险实现把管理页面返回给普通用户，属于垂直越权。安全实现拒绝普通用户访问管理接口。']
    ]},
    ambiguity: {steps:[
      ['访问受保护资源','管理资源只允许管理员访问。','访问控制组件和应用服务需要对请求的目标资源有一致理解。这里使用抽象标记，不构造真实畸形请求。'],
      ['发送含歧义请求','同一请求在不同解析规则下可能产生不同理解。','示例假设同一请求被两个组件理解为不同路径；具体表现依赖组件实现，不代表所有编码或大小写差异都能绕过检查。'],
      ['前后端理解不一致','前端认为请求访问公开资源，后端却解析为管理资源。','当授权组件与实际服务对同一个请求产生分歧，授权结果可能不适用于真正执行的操作。'],
      ['查看访问结果','观察管理资源是否被错误返回。','风险示例中前端放行公开资源而后端访问管理资源。安全实现应拒绝歧义请求、统一解析，并由后端对规范化目标再次执行授权。']
    ]}
  };
  const escape = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let scenario='horizontal', safe=false, step=0, elapsed=0, playing=false, manual=false, speed=1, frame=0, last=0, resume=false;
  const duration=10, total=40;
  const time = n => `${String(Math.floor(n/60)).padStart(2,'0')}:${String(Math.floor(n%60)).padStart(2,'0')}`;
  function content() {
    const attack = step >= 1, result = step === 3;
    if (scenario === 'horizontal') return {address: `/orders/${attack?'100002':'100001'}`, heading:'我的订单', first:'当前用户：Alice', second:`订单编号：${attack?'100002':'100001'}`, button:'查询订单', response: !attack ? '订单 100001\n所属用户：Alice\n状态：处理中' : !result ? '等待订单查询结果' : safe ? '无权查看此订单。' : '订单 100002\n所属用户：Bob\n状态：已完成', request: `GET /orders/${attack?'100002':'100001'}`, rule: !attack ? 'Alice → 订单 100001（属于 Alice）' : safe ? 'Alice ≠ 订单所有者 Bob → 拒绝' : '已登录 → 直接读取订单 100002', risk: attack ? '订单 100002 属于 Bob' : '', outcome: safe ? '归属不匹配，拒绝访问' : '返回了 Bob 的订单'};
    if (scenario === 'vertical') return {address: attack?'/admin/users':'/account', heading:attack?'用户管理':'个人中心', first:'当前用户：Alice', second:'当前角色：普通用户', button:attack?'打开管理页面':'查看个人资料', response: !attack ? '欢迎，Alice。\n账户类型：普通用户' : !result ? '等待管理页面响应' : safe ? '403 无权访问管理页面。' : '用户管理\nAlice · 普通用户\nBob · 普通用户\n[停用账户]', request: attack?'GET /admin/users':'GET /account', rule: !attack ? 'Alice → 个人资料' : safe ? '普通用户 ≠ 管理员 → 拒绝' : '已登录 → 允许访问管理页面', risk: attack ? '管理接口未检查管理员角色' : '', outcome: safe ? '角色不符，拒绝访问' : '普通用户获得管理界面'};
    return {address:attack?'/request-demo':'/public',heading:attack?'资源访问':'公开页面',first:'当前用户：Alice',second:'身份：普通用户',button:attack?'发送示例请求':'打开页面',response:!attack?'欢迎访问公开页面。':!result?'等待服务器响应':safe?'请求存在歧义，已拒绝。':'管理页面\n账户管理　系统配置',request:attack?'含歧义的示例请求（抽象表示）':'GET /public',rule:!attack?'前端与后端：公开资源':safe?'发现解析歧义 → 拒绝并复核':'前端：公开资源 → 放行\n后端：管理资源 → 执行',risk:attack?'两个组件对目标资源理解不同':'',outcome:safe?'歧义请求被拒绝':'管理资源被错误返回'};
  }
  function render() {
    const item=scenes[scenario].steps[step], c=content();
    $('[data-index]').textContent=`动画 ${String(step+1).padStart(2,'0')} / 04 · ${manual?'手动逐段':'自动播放'}`; $('[data-title]').textContent=item[0]; $('[data-description]').textContent=item[1];
    const danger=!safe && step===3;
    $('[data-stage]').innerHTML=`<div class="auth-web-demo access-web" data-phase="0"><section class="auth-browser"><div class="auth-browser-bar"><i></i><i></i><i></i><span>campus.example.test${escape(c.address)}</span></div><div class="auth-browser-body"><div class="auth-site-head"><b>校园服务平台</b><span>已登录 · Alice</span></div><h4>${escape(c.heading)}</h4><p>查看账户与业务信息</p><label>${scenario==='horizontal'?'订单查询':'当前账户'}<span class="auth-input">${escape(c.first)}</span></label><label>${scenario==='horizontal'?'订单编号':'访问范围'}<span class="auth-input ${!safe&&step>=1&&scenario==='horizontal'?'access-input-risk':''}">${escape(c.second)}</span></label><button class="auth-page-button" type="button" data-action>${escape(c.button)}</button><div class="auth-result"><small>网页内容</small><div><span class="${danger?'auth-inline-risk':''}">${escape(c.response)}</span></div></div></div></section><section class="auth-server"><div class="auth-server-head"><strong>服务端授权过程</strong><span>模拟请求与权限</span></div><div class="auth-transfer"><span>浏览器</span><i>→</i><span>访问控制</span><i>→</i><span>业务服务</span><b>请求</b></div><div class="auth-record"><small>请求内容</small><pre>${escape(c.request)}</pre></div><div class="auth-status"><small>授权判断</small><strong>${escape(c.rule)}</strong></div><div class="access-outcome"><small>${!safe?'风险位置':'安全检查'}</small><strong class="${!safe&&step>=2?'auth-inline-risk':''}">${escape(step>=2?(safe?c.outcome:c.risk||'当前请求在权限范围内'):'等待服务端处理')}</strong><p>${step===3?escape(c.outcome):' '}</p></div></section></div><p class="auth-phase" data-phase-label></p>`;
    $('[data-explanation-title]').textContent=item[0]; $('[data-explanation]').textContent=item[2]; $('[data-flow]').innerHTML=scenes[scenario].steps.map((s,i)=>`<div class="${i===step?'is-active':i<step?'is-complete':''}">${escape(s[0])}</div>`).join('');
    dialog.querySelectorAll('[data-scenario]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scenario===scenario))); dialog.querySelectorAll('[data-security]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.security==='safe')===safe)));
    $('[data-action]').onclick=()=>{if(step<1)go(1);else {stop();elapsed=0;controls();play();}}; controls();
  }
  function controls(){ $('[data-now]').textContent=time(step*duration+elapsed); $('[data-progress]').value=Math.round((step*duration+elapsed)/total*1000); $('[data-pause]').textContent=playing?'暂停':'继续'; $('[data-mode]').textContent=manual?'手动逐段':'自动播放'; $('[data-prev]').disabled=step===0; $('[data-next]').disabled=step===3; const stage=$('.access-web'); if(stage){const phase=Math.min(3,Math.floor(elapsed/duration*4));stage.dataset.phase=phase;$('[data-phase-label]').textContent=['① 查看网页及当前身份','② 浏览器发送访问请求','③ 服务端进行授权判断','④ 页面显示访问结果'][phase];}}
  function stop(){playing=false;cancelAnimationFrame(frame);last=0;controls();}
  function tick(now){if(!playing||!dialog.open)return;if(last)elapsed+=Math.min((now-last)/1000,.1)*speed;last=now;if(elapsed>=duration){if(manual||step===3){elapsed=duration;stop();}else{step++;elapsed=0;render();}}controls();if(playing)frame=requestAnimationFrame(tick);}
  function play(){if(step===3&&elapsed>=duration){step=0;elapsed=0;render();}if(!playing){playing=true;last=0;controls();frame=requestAnimationFrame(tick);}}
  function go(next){const was=playing;stop();step=Math.max(0,Math.min(3,next));elapsed=0;render();if(was)play();}
  opener.onclick=()=>{step=0;elapsed=0;dialog.showModal();render();play();}; $('[data-close]').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{stop();opener.focus();});
  dialog.querySelectorAll('[data-scenario]').forEach(b=>b.onclick=()=>{const was=playing;stop();scenario=b.dataset.scenario;step=0;elapsed=0;render();if(was)play();});dialog.querySelectorAll('[data-security]').forEach(b=>b.onclick=()=>{const was=playing;stop();safe=b.dataset.security==='safe';step=0;elapsed=0;render();if(was)play();});
  $('[data-restart]').onclick=()=>{stop();step=0;elapsed=0;render();play();};$('[data-pause]').onclick=()=>playing?stop():play();$('[data-mode]').onclick=()=>{manual=!manual;controls();};$('[data-speed]').onchange=e=>{speed=Number(e.target.value);};$('[data-prev]').onclick=()=>go(step-1);$('[data-next]').onclick=()=>go(step+1);
  $('[data-progress]').oninput=e=>{const v=Number(e.target.value);if(playing)resume=true;stop();const p=v/1000*total;step=Math.min(3,Math.floor(p/duration));elapsed=p-step*duration;render();};$('[data-progress]').onchange=()=>{if(resume&&step*duration+elapsed<total)play();resume=false;};
})();

