'use strict';
(() => {
  const original='订单 100001：金额 100 元', altered='订单 100001：金额 900 元', enc=new TextEncoder();
  const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
  const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const cryptoData={};
  async function prepare(kind){
    if(!globalThis.crypto?.subtle)throw Error('浏览器不支持 Web Crypto，请通过 localhost 或 HTTPS 访问。');
    const sub=crypto.subtle, message=enc.encode(original), changed=enc.encode(altered);
    const [hash,changedHash]=await Promise.all([sub.digest('SHA-256',message),sub.digest('SHA-256',changed)]);
    if(kind==='mac'){
      const key=await sub.generateKey({name:'HMAC',hash:'SHA-256',length:256},false,['sign','verify']);
      const tag=await sub.sign('HMAC',key,message), changedTag=await sub.sign('HMAC',key,changed);
      const valid=await sub.verify('HMAC',key,tag,message), invalid=await sub.verify('HMAC',key,tag,changed);
      const seq=enc.encode('seq=1|'+original),seqTag=await sub.sign('HMAC',key,seq),seqValid=await sub.verify('HMAC',key,seqTag,seq),seqAltered=await sub.verify('HMAC',key,seqTag,enc.encode('seq=2|'+original));
      return {hash:hex(hash),changedHash:hex(changedHash),tag:hex(tag),changedTag:hex(changedTag),valid,invalid,seqTag:hex(seqTag),seqValid,seqAltered};
    }
    const algorithm={name:'RSA-PSS',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'};
    const [pair,other]=await Promise.all([sub.generateKey(algorithm,false,['sign','verify']),sub.generateKey(algorithm,false,['sign','verify'])]);
    const params={name:'RSA-PSS',saltLength:32},sig=await sub.sign(params,pair.privateKey,message);
    const [valid,invalid,wrong,charlie]=await Promise.all([sub.verify(params,pair.publicKey,sig,message),sub.verify(params,pair.publicKey,sig,changed),sub.verify(params,other.publicKey,sig,message),sub.verify(params,pair.publicKey,sig,message)]);
    return {hash:hex(hash),changedHash:hex(changedHash),signature:hex(sig),valid,invalid,wrong,charlie};
  }
  const definitions={mac:{heading:'2.2.4 消息验证码',name:'MAC：共享密钥如何保护消息',label:'MAC',steps:[
    ['如何确认消息未被修改？','Alice 向 Bob 发送订单，Eve 能观察公开信道。','消息明文可被观察。认证需要确认消息没有被主动修改。'],
    ['普通 Hash 的局限','Eve 修改金额后可以重新计算公开摘要。','无密钥 Hash 能检测意外变化，但攻击者能连同消息一起替换摘要。'],
    ['双方已共享密钥','Alice 和 Bob 各自保存同一把密钥 K。','此处假设双方已安全共享密钥；K 不会进入公开信道。'],
    ['生成 MAC 标签','Alice 使用 K 和消息计算 HMAC-SHA-256。','标签由共享密钥和消息共同决定；示例采用浏览器 Web Crypto 实际计算。'],
    ['接收并验证','Bob 用本地的 K 对收到的消息验证标签。','原消息与标签匹配时，验证通过；来源认证的范围是持有共享密钥的一方。'],
    ['消息被篡改','Eve 修改金额，但不能用未知的 K 生成有效标签。','Bob 对修改后的消息验证原标签，真实验证结果为失败。'],
    ['认证范围','重要字段必须和消息一起纳入认证。','例如 seq 应作为 MAC 输入的一部分；修改已认证的序列号会使原标签验证失败。'],
    ['合法消息重放','Eve 原样重发之前有效的消息和标签。','MAC 校验仍能通过；接收方还需要检查已认证序列号或 nonce 是否已使用。'],
    ['MAC 能保护什么','比较完整性、来源、第三方证明与保密性。','MAC 不加密消息，也不自动阻止重放；共享 K 的双方都能生成标签，因此不能单凭它向第三方证明由 Alice 签发。'] ]},signature:{heading:'2.2.5 数字签名',name:'数字签名：私钥签名，公钥验证',label:'数字签名',steps:[
    ['为什么需要第三方验证？','Alice 发出订单，Bob 和 Charlie 都需要核验。','与共享密钥 MAC 不同，公钥验证不要求验证者掌握签名私钥。'],
    ['公私钥各在哪里？','Alice 本地持有私钥，Bob 和 Charlie 取得可信公钥。','公钥必须与 Alice 的身份可信绑定；私钥不会通过公开信道传输。'],
    ['计算消息摘要','本例使用 RSA-PSS 与 SHA-256。','教学上先展示消息摘要；实际 Web Crypto 签名接口接收原消息并在算法内部计算摘要。'],
    ['生成签名','Alice 使用本地私钥对消息生成签名。','签名算法接收原消息和私钥；私钥签名并非简单的“私钥加密”。'],
    ['Bob 验证签名','Bob 使用可信公钥验证消息与签名。','原消息和签名经 Web Crypto 验证通过；算法使用 RSA-PSS、SHA-256 和 32 字节盐。'],
    ['Eve 修改消息','金额改变，但签名仍是原来的签名。','Bob 对修改后的消息验证原签名，真实结果为失败。'],
    ['Charlie 独立验证','Charlie 使用可信公钥核验原消息与签名。','Charlie 无需持有私钥即可验证；这与双方都掌握 K 的 MAC 不同。'],
    ['公钥必须可信','尝试使用另一把公钥验证 Alice 的签名。','错误公钥无法验证此签名；验证成功本身也不能证明公钥一定属于 Alice。'],
    ['签名能保护什么','比较身份认证、第三方验证与保密性。','签名不加密消息，也不自动阻止重放。不可否认性还依赖可信身份绑定、私钥控制及证据等条件。'] ]}};
  Object.entries(definitions).forEach(([kind,config])=>{
    const heading=[...document.querySelectorAll('h3')].find(el=>el.textContent.trim()===config.heading);if(!heading)return;
    const opener=document.createElement('button');opener.type='button';opener.className='rsa-demo-trigger textbook-demo-launch';opener.textContent=`播放 ${config.label} 演示`;heading.append(' ',opener);
    const id=`crypto-auth-${kind}`;document.body.insertAdjacentHTML('beforeend',`<dialog class="des-demo dsa-demo crypto-auth-demo" id="${id}" aria-labelledby="${id}-title"><div class="des-shell dsa-shell"><header class="des-header"><div><span>交互演示 · ${esc(config.heading)}</span><h2 id="${id}-title">${esc(config.name)}</h2><p>沿着订单消息、密钥与验证结果，观察公开信道中的数据变化。</p></div><button type="button" data-close aria-label="关闭演示">×</button></header><div class="des-body dsa-body"><section class="dsa-intro"><span data-index></span><h3 data-title></h3><p data-description></p></section><section class="dsa-workspace"><aside class="dsa-ledger"><span>持续保留的条件</span><div class="dsa-values"><dl><dt>发送方</dt><dd>Alice</dd></dl><dl><dt>接收方</dt><dd>Bob</dd></dl><dl><dt>教学消息 M</dt><dd>${esc(original)}</dd></dl><dl><dt>算法</dt><dd>${kind==='mac'?'HMAC-SHA-256':'RSA-PSS / SHA-256'}</dd></dl><dl><dt>密钥前提</dt><dd>${kind==='mac'?'双方已安全共享 K':'Bob 拥有可信公钥'}</dd></dl></div></aside><main class="dsa-board"><div class="dsa-stage" data-stage></div><section class="dsa-explanation"><span>本步讲解</span><h4 data-explain-title></h4><dl><dt>发生了什么</dt><dd data-explain></dd><dt>接下来</dt><dd data-next-description></dd></dl></section></main><aside class="dsa-flow"><h4>${esc(config.label)}流程</h4><p data-current></p><div class="dsa-flow-track" data-flow></div><p>密钥只保存在对应角色本地；消息以 UTF-8 编码。</p></aside></section></div><footer class="des-footer"><div class="des-progress"><span data-now>00:00</span><input type="range" data-progress min="0" max="1000" value="0" aria-label="演示进度"><span data-total></span></div><div class="des-controls"><button type="button" data-restart>重播</button><button type="button" data-pause>暂停</button><button type="button" data-mode>自动播放</button><label>速度 <select data-speed><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label><button type="button" data-prev>上一段</button><button type="button" data-next>下一段</button></div></footer></div></dialog>`);
    const dialog=document.getElementById(id),$=s=>dialog.querySelector(s),duration=10,total=90;
    let index=0,elapsed=0,playing=false,manual=false,speed=1,frame=0,last=0,resume=false,phase=-1,replayProtection=false,showFull=false,tamper=true,wrongKey=true,run=0;
    const time=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(Math.floor(n%60)).padStart(2,'0')}`;
    function short(v){return showFull?v:v.slice(0,32)+'…';}
    function flow(d){
      const isMac=kind==='mac', attack=index===5&&tamper, msg=attack?altered:original, value=isMac?d.tag:d.signature, result=isMac?(attack?d.invalid:d.valid):(attack?d.invalid:index===7?(wrongKey?d.wrong:d.valid):index===6?d.charlie:d.valid);
      let center='', verdict='', caption='', buttons='';
      if(isMac&&index===1){center=`<div class="ca-line"><b>Eve 修改消息</b><span>${esc(altered)}</span></div><div class="ca-line"><b>公开 SHA-256</b><code>${esc(short(d.changedHash))}</code></div>`;verdict='匹配：Eve 可以重新计算公开摘要';caption='Bob 核对的是被替换的消息和摘要，匹配本身不能证明发送者。';}
      else if(index===0){center=`<div class="ca-line"><b>公开信道</b><span>${esc(original)}</span></div>`;caption='Eve 能观察公开信道；认证不等于保密。';}
      else if(isMac&&index===2){center='<div class="ca-line"><b>共享密钥前提</b><span>Alice 与 Bob 已分别持有同一把 K</span></div>';caption='K 保留在双方本地，不随消息发送。';}
      else if(!isMac&&index===1){center='<div class="ca-line"><b>密钥关系</b><span>Alice 🔒 私钥 sk　→　可信绑定的公钥 pk</span></div>';caption='Bob 和 Charlie 使用可信公钥；私钥留在 Alice 本地。';}
      else if(!isMac&&index===2){center=`<div class="ca-line"><b>SHA-256 摘要</b><code>${esc(short(d.hash))}</code></div>`;caption='摘要展示是逻辑步骤；RSA-PSS 的 API 对原消息执行内部散列。';buttons='<button type="button" data-full>展开 / 收起完整结果</button>';}
      else if(isMac&&index===6){center=`<div class="ca-line"><b>认证输入</b><span>seq=1 ∥ ${esc(original)}</span></div><div class="ca-line"><b>真实 HMAC 标签</b><code>${esc(short(d.seqTag))}</code></div>`;verdict=d.seqAltered?'异常：序列号修改后仍通过':'修改 seq=2：原标签验证失败';caption='序列号应与消息一起认证；此处检查的是同一标签对修改后输入的真实验证结果。';buttons='<button type="button" data-full>展开 / 收起完整结果</button>';}
      else if(isMac&&index===7){center=`<div class="ca-line"><b>重放原始消息与标签</b><span>seq=1　${esc(original)}</span></div><div class="ca-line"><b>MAC 验证</b><span>${d.seqValid?'通过':'失败'}</span></div>`;verdict=!d.seqValid?'拒绝：MAC 验证失败':replayProtection?'拒绝：seq=1 已处理':'仅检查 MAC：仍然通过';caption='序列号属于 MAC 认证输入；已用序列号检查是接收方的额外状态。';buttons=`<button type="button" data-replay>${replayProtection?'关闭序列号检查':'启用序列号检查'}</button>`;}
      else if(index===8){center=`<div class="ca-summary"><div><b>完整性与来源认证</b><span>✓ 在相应安全前提下</span></div><div><b>第三方核验</b><span>${isMac?'共享密钥无法唯一证明发送者':'可用可信公钥独立验证'}</span></div><div><b>机密性 / 抗重放</b><span>本机制不自动提供</span></div></div>`;caption=isMac?'持有 K 的双方均可生成标签。':'不可否认性依赖可信身份绑定、私钥控制及证据等条件。';}
      else {center=`<div class="ca-line"><b>${attack?'收到的修改消息':'消息 M'}</b><span>${esc(msg)}</span></div><div class="ca-line"><b>${isMac?'HMAC 标签':'RSA-PSS 签名'} · ${showFull?'完整十六进制':'截断显示'}</b><code>${esc(short(value))}</code></div>`;if(index>=4){verdict=index===7&&!isMac?(result?'验证通过：可信公钥':'验证失败：公钥不匹配'):(result?'验证通过':'验证失败：消息与原标签或签名不匹配');}caption=isMac?'发送消息和标签；K 始终保存在 Alice 与 Bob 本地。':'发送消息和签名；私钥始终保存在 Alice 本地。';buttons='<button type="button" data-full>展开 / 收起完整结果</button>'+(index===5?`<button type="button" data-tamper>${tamper?'恢复原消息':'篡改金额'}</button>`:'')+(!isMac&&index===7?`<button type="button" data-key>${wrongKey?'使用可信公钥':'切换错误公钥'}</button>`:'');}
      return `<div class="ca-scene"><div class="ca-actors"><div class="ca-actor"><b>Alice</b><small>发送方</small><span>${isMac?(index>=2?'🔒 共享密钥 K':'准备消息'):(index>=1?'🔒 签名私钥 sk':'准备消息')}</span></div><div class="ca-channel"><div>公开信道 · Eve 可观察</div><div class="ca-wire"><i></i><b>${attack?'修改消息':index>=3?'消息与'+(isMac?'标签':'签名'):'消息'}</b></div></div><div class="ca-actor ca-bob"><b>${!isMac&&index===6?'Charlie':'Bob'}</b><small>${!isMac&&index===6?'独立验证者':'接收方'}</small><span>${isMac?(index>=2?'🔒 共享密钥 K':'等待接收'):(index>=1?'可信公钥 pk':'等待接收')}</span></div></div><div class="ca-content" data-phase="${phase}">${center}${verdict?`<div class="ca-verdict ${verdict.includes('失败')||verdict.includes('拒绝')?'is-bad':''}">${esc(verdict)}</div>`:''}</div><div class="ca-caption">${esc(caption)}</div>${buttons?`<div class="ca-actions">${buttons}</div>`:''}</div>`;
    }
    function render(){phase=Math.min(2,Math.floor(elapsed/(duration/3)));const s=config.steps[index],d=cryptoData[kind];$('[data-index]').textContent=`动画 ${String(index+1).padStart(2,'0')} / 09 · ${manual?'手动逐段':'自动播放'}`;$('[data-title]').textContent=s[0];$('[data-description]').textContent=s[1];$('[data-explain-title]').textContent=s[0];$('[data-explain]').textContent=s[2];$('[data-next-description]').textContent=index<8?config.steps[index+1][0]:'结合应用场景选择认证方式。';$('[data-current]').textContent=`当前：${s[0]}`;$('[data-flow]').innerHTML=config.steps.map((v,i)=>`<div class="${i===index?'is-active':i<index?'is-complete':''}">${esc(v[0])}</div>`).join('');$('[data-stage]').innerHTML=d?.error?`<div class="ca-error">${esc(d.error)}</div>`:d?.ready?flow(d):'<div class="ca-error">正在生成本次演示密钥并计算，请稍候…</div>';$('[data-full]')?.addEventListener('click',()=>{showFull=!showFull;render();});$('[data-replay]')?.addEventListener('click',()=>{replayProtection=!replayProtection;render();});$('[data-tamper]')?.addEventListener('click',()=>{tamper=!tamper;render();});$('[data-key]')?.addEventListener('click',()=>{wrongKey=!wrongKey;render();});controls();}
    function controls(){$('[data-now]').textContent=time(index*duration+elapsed);$('[data-total]').textContent=time(total);$('[data-progress]').value=Math.round((index*duration+elapsed)/total*1000);$('[data-pause]').textContent=playing?'暂停':'继续';$('[data-mode]').textContent=manual?'手动逐段':'自动播放';$('[data-prev]').disabled=index===0;$('[data-next]').disabled=index===8;}
    function stop(){playing=false;cancelAnimationFrame(frame);last=0;controls();}function tick(now){if(!playing||!dialog.open)return;if(last)elapsed+=Math.min(.1,(now-last)/1000)*speed;last=now;if(elapsed>=duration){if(manual||index===8){elapsed=duration;stop();}else{index++;elapsed=0;render();}}const p=Math.min(2,Math.floor(elapsed/(duration/3)));if(p!==phase)render();else controls();if(playing)frame=requestAnimationFrame(tick);}function play(){if(index===8&&elapsed>=duration){index=0;elapsed=0;render();}if(!playing){playing=true;last=0;controls();frame=requestAnimationFrame(tick);}}function go(i){const was=playing;stop();index=Math.max(0,Math.min(8,i));elapsed=0;render();if(was)play();}
    opener.onclick=async()=>{const token=++run;index=0;elapsed=0;replayProtection=false;showFull=false;cryptoData[kind]=null;dialog.showModal();document.body.classList.add('des-demo-open');render();try{const data=await prepare(kind);if(token!==run||!dialog.open)return;cryptoData[kind]={...data,ready:true};render();play();}catch(e){if(token===run&&dialog.open){cryptoData[kind]={error:e.message||'密码计算失败'};render();}}};
    $('[data-close]').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{run++;stop();cryptoData[kind]=null;document.body.classList.remove('des-demo-open');opener.focus();});$('[data-restart]').onclick=()=>{stop();index=0;elapsed=0;render();if(cryptoData[kind]?.ready)play();};$('[data-pause]').onclick=()=>playing?stop():cryptoData[kind]?.ready&&play();$('[data-mode]').onclick=()=>{manual=!manual;render();};$('[data-speed]').onchange=e=>speed=Number(e.target.value);$('[data-prev]').onclick=()=>go(index-1);$('[data-next]').onclick=()=>go(index+1);$('[data-progress]').oninput=e=>{const value=Number(e.target.value);if(playing)resume=true;stop();const t=value/1000*total;index=Math.min(8,Math.floor(t/duration));elapsed=t-index*duration;render();};$('[data-progress]').onchange=()=>{if(resume&&index*duration+elapsed<total)play();resume=false;};
  });
})();
