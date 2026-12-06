'use strict';
(() => {
  const section = document.querySelector('#http协议威胁');
  if (!section) return;
  const demos = [
    { id: 'hijack', chapter: '8.2.1 HTTP 流量劫持', title: 'HTTP 流量劫持：中间人如何改写内容', focus: 'HTTP 缺少来源认证与完整性保护', steps: [
      ['什么是流量劫持', '攻击者或不可信网络节点进入通信路径，在 HTTP 请求或响应返回途中观察、替换或插入内容。', '用户|通信路径|目标网站'],
      ['案例一：Wi‑Fi / 伪基站劫持', '用户连接假冒热点或伪基站后，通信经过攻击者；HTTP 响应返回时，攻击者可能改写网页内容。', '用户|假冒接入点|被篡改页面'],
      ['案例二：不良 ISP 劫持', 'ISP 天然处于用户与网站之间，不良 ISP 可能利用这一位置改写返回的 HTTP 网页内容。', '用户|不良 ISP|被篡改页面'],
      ['两类案例的共同风险', '两类劫持取得中间位置的方式不同，但都会破坏内容完整性和通信隐私；应使用 HTTPS 并校验证书。', '接入侧 / ISP|中间位置|内容与隐私受影响'],
    ]},
    { id: 'proxy', chapter: '8.2.2 HTTP 代理滥用', title: 'HTTP 代理滥用：两段连接带来的信任边界', focus: '代理拆分端到端连接，来源与生命周期依赖中间组件', steps: [
      ['直连基线', '客户端直接连接源站，源站从连接对端获得客户端信息。', '客户端|直连|源站'],
      ['代理拆分两段连接', '客户端到代理、代理到源站是两条独立连接；源站看到的是代理侧连接。', '客户端|HTTP 代理|源站'],
      ['开放代理被滥用', '配置不当、可被任意使用的开放代理可能被用于转发流量与隐藏来源。', '攻击者|开放代理|目标服务'],
      ['代理类别边界', '教材列出 Open Proxy、Web Application Proxy 和 CDN；其中 Web 应用代理的具体利用链需另行核实。', '代理类别|信任边界|目标服务'],
      ['CDN 两段连接不对称', '客户端断开后，边缘节点到源站的另一段连接可能仍持续拉取虚拟大资源。', '客户端已断开|CDN 边缘|源站仍传输'],
      ['本节结论', '代理可改变来源可见性，也可能因连接生命周期不对称放大后端资源消耗。', '代理信任边界|资源状态|风险结论'],
    ]},
    { id: 'dos', chapter: '8.2.3 基于 HTTP 的拒绝服务攻击', title: '基于 HTTP 的拒绝服务：资源如何被耗尽', focus: '比较带宽、计算成本与并发连接三种资源瓶颈', steps: [
      ['正常服务基线', '正常用户请求由服务端处理，带宽、计算和连接槽位均处于可用状态。', '正常用户|请求队列正常|目标服务'],
      ['流量攻击：直接洪泛', '多台虚拟攻击源同时发送大量请求，目标入站流量和队列持续增长。', '虚拟僵尸主机|大量流量|目标服务'],
      ['流量攻击：反射放大', '攻击者借助第三方响应源，让更大的虚拟响应流向受害目标。', '攻击者|反射服务器|受害目标'],
      ['CC 攻击：小请求，高成本', '请求本身不大，但服务端处理复杂查询或动态页面时消耗更多 CPU、数据库等资源。', '攻击者|复杂请求|应用服务'],
      ['慢速 HTTP：连接长期占用', '低速、不完整请求让服务端持续等待剩余数据，可用并发连接逐步减少。', '低速连接|等待请求体|连接池'],
      ['三类攻击对比', '流量攻击耗尽带宽；CC 攻击耗尽处理成本；慢速 HTTP 耗尽并发连接。', '带宽 / CPU / 连接|资源阈值|正常用户受影响'],
    ]},
    { id: 'desync', chapter: '8.2.4 HTTP 请求走私攻击', title: 'HTTP 语义鸿沟：请求走私与转换风险', focus: '上下游对同一请求的边界、Host 或协议语义理解不同', steps: [
      ['正常 HTTP 请求', '前端代理与后端服务器对请求边界和 Host 的理解一致。', '前端解析器|边界一致|后端解析器'],
      ['CL.TE 与 TE.CL', '同一教学字节流同时出现 CL 与 TE 时，前后端若选择不同定界方式就会产生边界分歧。', '前端按 CL / TE|同一字节流|后端按 TE / CL'],
      ['TE.TE 的格式分歧', '两端都声称支持 TE，但对格式变体的接受程度不同，可能退化为前两类不一致。', '字段规范化差异|解析容错|语义鸿沟'],
      ['残留内容影响后续请求', '一端未消费的虚拟残留数据可能进入共享后端连接的下一次解析。', '后端缓冲区|残留教学数据|后续正常请求'],
      ['Host 字段二义性', '重复 Host、空白差异或绝对 URI 与 Host 不一致，可能使路由目标与缓存键产生分歧。', '前端缓存键|Host 解释差异|后端路由'],
      ['HTTP/2 转换边界', 'HTTP/2 客户端到 HTTP/1.1 源站的转换器会重新成为语义边界；H2.CL、H2.TE 等仅作概念说明。', 'HTTP/2 帧|边缘转换器|HTTP/1.1 后端'],
      ['本节结论', '核心问题不是某个字段本身，而是不同组件对同一语义作出不同解释；应统一解析并拒绝歧义输入。', '统一语义|检测差异|降低风险'],
    ]},
  ];
  const h3s = [...section.querySelectorAll('section.level3 > h3')];
  demos.forEach((demo) => {
    const heading = h3s.find((node) => node.textContent.includes(demo.chapter.slice(0, 5)));
    if (!heading) return;
    const button = document.createElement('button');
    button.className = 'threat-demo-trigger'; button.type = 'button'; button.dataset.threat = demo.id; button.textContent = '播放演示';
    heading.append(' ', button);
  });
  document.body.insertAdjacentHTML('beforeend', '<dialog class="threat-demo" id="threat-demo"><div class="threat-demo-shell"><header class="threat-demo-header"><div><span id="threat-kicker"></span><h2 id="threat-title"></h2><p>所有角色、报文和资源状态均为浏览器内虚拟教学数据。</p></div><button type="button" data-threat-close aria-label="关闭演示">×</button></header><div class="threat-demo-body"><section class="threat-intro"><span id="threat-index"></span><h3 id="threat-step-title"></h3><p id="threat-description"></p></section><section class="threat-workspace"><aside class="threat-ledger"><span>持续保留的条件</span><dl><dt>通信对象</dt><dd>虚拟客户端 / 服务端</dd></dl><dl><dt>网络数据</dt><dd>不连接真实目标</dd></dl><dl><dt>教学焦点</dt><dd id="threat-focus"></dd></dl></aside><main class="threat-board"><div class="threat-stage" id="threat-stage"></div><section class="threat-explanation"><span>本步讲解</span><h4 id="threat-explanation-title"></h4><dl id="threat-explanation"></dl></section></main><aside class="threat-flow"><h4>动画步骤</h4><p id="threat-flow-caption"></p><div id="threat-flow-track"></div><p id="threat-flow-note"></p></aside></section></div><footer class="threat-footer"><div class="threat-progress"><span id="threat-now">00:00</span><input id="threat-scrubber" type="range" min="0" max="1000" value="0" aria-label="演示进度"><span id="threat-total">00:00</span></div><div class="threat-controls"><button data-threat-restart>重播</button><button data-threat-pause>暂停</button><button data-threat-mode>自动播放</button><label>速度 <select id="threat-speed"><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option></select></label><button data-threat-prev>上一段</button><button data-threat-next>下一段</button></div></footer></div></dialog>');
  const dialog = document.querySelector('#threat-demo'), $ = (s) => dialog.querySelector(s); let demo, index=0, elapsed=0, playing=false, mode='auto', speed=1, frame=0, last=0, resume=false, phase=-1;
  const duration=7, total=()=>demo.steps.length*duration, clock=(n)=>`00:${String(Math.floor(n)).padStart(2,'0')}`;
  const renderNode = (value, position) => { const [role, main, note] = value.split('|'); const kind = position === 0 ? 'client' : position === 1 ? 'middle' : 'server'; return `<div class="threat-node ${kind} ${phase>=position?'is-show':''}"><small>${role}</small><b>${main}</b><em>${note}</em></div>`; };
  const arrow = (need) => `<div class="threat-arrow ${phase>=need?'is-show':''}"><span>虚拟传递</span><b>→</b></div>`;
  function render() { const step=demo.steps[index], parts=step[2].split('|'); phase=Math.min(2,Math.floor(elapsed/(duration/3))); $('#threat-kicker').textContent=demo.chapter; $('#threat-title').textContent=demo.title; $('#threat-index').textContent=`动画 ${String(index+1).padStart(2,'0')} / ${String(demo.steps.length).padStart(2,'0')} · ${mode==='auto'?'自动播放':'手动逐段'}`; $('#threat-step-title').textContent=step[0]; $('#threat-description').textContent=step[1]; $('#threat-focus').textContent=demo.focus; if (!['hijack','proxy','dos','desync'].includes(demo.id) || $('#threat-stage').dataset.scene !== `${demo.id}:${index}`) { $('#threat-stage').dataset.scene = `${demo.id}:${index}`; $('#threat-stage').innerHTML=['hijack','proxy','dos','desync'].includes(demo.id)?'':`<section class="threat-route">${renderNode(parts[0]+'|通信起点|正常或攻击路径',0)}${arrow(1)}${renderNode(parts[1]+'|当前处理环节|关键边界',1)}${arrow(2)}${renderNode(parts[2]+'|结果状态|教学结论',2)}</section><div class="threat-state">${index===0?'先建立正常通信基线；后续步骤仅改变攻击条件或虚拟资源、解析状态。':`当前变化：${step[0]}。动画不会连接真实站点，也不构造可发送的攻击请求。`}</div>`; } $('#threat-explanation-title').textContent=step[0]; $('#threat-explanation').innerHTML=`<dt>关键条件</dt><dd>${index===0?'正常通信中各组件对请求语义或资源状态保持一致。':parts[1]+' 成为当前需要观察的信任边界或资源瓶颈。'}</dd><dt>本步影响</dt><dd>${parts[2]}。重点是理解攻击成立的前置条件与受影响的安全属性或服务能力。</dd>`; $('#threat-flow-track').innerHTML=demo.steps.map((item,i)=>`<div class="${i===index?'is-active':i<index?'is-complete':''}">${item[0]}</div>`).join(''); $('#threat-flow-caption').textContent=`当前：${step[0]}`; $('#threat-flow-note').textContent='教材未充分展开的机制只标记为类别或概念，不补造具体利用链。'; controls(); }
  function controls(){ $('#threat-now').textContent=clock(index*duration+elapsed); $('#threat-total').textContent=clock(total()); $('#threat-scrubber').value=Math.round((index*duration+elapsed)/total()*1000); $('[data-threat-pause]').textContent=playing?'暂停':'继续'; $('[data-threat-prev]').disabled=index===0; $('[data-threat-next]').disabled=index===demo.steps.length-1; }
  function stop(){playing=false;cancelAnimationFrame(frame);last=0;} function tick(now){if(!playing||!dialog.open)return;if(last)elapsed+=Math.min(.1,(now-last)/1000)*speed;last=now;if(elapsed>=duration){if(index===demo.steps.length-1||mode==='manual'){elapsed=duration-.001;stop();}else{elapsed=0;index++;render();}}const p=Math.min(2,Math.floor(elapsed/(duration/3)));if(p!==phase)render();else controls();if(playing)frame=requestAnimationFrame(tick);} function play(){if(index*duration+elapsed>=total()){index=0;elapsed=0;render();}if(playing)return;playing=true;last=0;controls();frame=requestAnimationFrame(tick);} function go(next,cont=playing){stop();index=Math.max(0,Math.min(demo.steps.length-1,next));elapsed=0;render();if(cont)play();}
  section.addEventListener('click',(event)=>{const button=event.target.closest('[data-threat]');if(!button)return;demo=demos.find(item=>item.id===button.dataset.threat);index=0;elapsed=0;dialog.showModal();document.body.classList.add('des-demo-open');render();play();}); $('[data-threat-close]').onclick=()=>{stop();dialog.close();}; $('[data-threat-restart]').onclick=()=>go(0,true); $('[data-threat-pause]').onclick=()=>playing?(stop(),controls()):play(); $('[data-threat-prev]').onclick=()=>go(index-1,true); $('[data-threat-next]').onclick=()=>go(index+1,true); $('[data-threat-mode]').onclick=()=>{mode=mode==='auto'?'manual':'auto';render();}; $('#threat-speed').onchange=(e)=>speed=Number(e.target.value); $('#threat-scrubber').oninput=(e)=>{if(playing)resume=true;stop();const time=Number(e.target.value)/1000*total();index=Math.min(demo.steps.length-1,Math.floor(time/duration));elapsed=time-index*duration;render();}; $('#threat-scrubber').onchange=()=>{if(resume)play();resume=false;}; dialog.onclose=()=>{document.body.classList.remove('des-demo-open');stop();};
})();
