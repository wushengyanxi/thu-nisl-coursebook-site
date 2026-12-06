'use strict';

(() => {
  const steps = [
    { label:'认识共享缓存', duration:10, title:'先看背景：为什么访问网站时会经过 Squid？',
      description:'网络把用户的明文 HTTP 连接交给透明代理。Squid 可以保存响应，供经过同一缓存的其他用户复用；浏览器不必主动配置代理。',
      caption:'观察三个独立信息：连接的目标 IP、HTTP 中的网站身份、响应最终存入的缓存条目。', focus:['squid','user'] },
    { label:'正常请求', duration:9, title:'正常情况下：用户请求 V，代理向 V 取内容',
      description:'Host 指定 V，路径指定 lesson.txt，共同确定资源 URL。目标缓存项为空时，Squid 连接受害网站 V，获取这一资源。',
      caption:'连接目标、请求主机和内容来源都对应 V。一个 IP 可以承载多个网站，所以代理还需要识别 HTTP 中的主机身份。', focus:['user','victim-server'] },
    { label:'正常响应', duration:10, title:'V 的响应进入 V 的缓存，再返回用户',
      description:'先等正常响应到达 Squid，再保存正文 N，最后交给用户。后续相同访问可以直接复用缓存。',
      caption:'正常对应关系：V 的内容 N → V 的缓存条目。图中的缓存键仅保留 URL，省略其他匹配因素。', focus:['victim-server','cache'] },
    { label:'攻击前提', duration:10, title:'开始独立的一轮攻击：目标缓存项为空或已过期',
      description:'重置的是演示状态，并非攻击者清空缓存。攻击者控制 A，能经这个有漏洞的共享缓存发送构造请求；正常用户稍后也经过它。',
      caption:'本例使用明文 HTTP；A、V 是独立服务器，无须共用 CDN。攻击者无须控制 V 或修改 V 的 DNS。', focus:['attacker','cache','attack-server'] },
    { label:'连接攻击者站点', duration:9, title:'攻击者先连接自己的 A，原始目的 IP 是 192.0.2.10',
      description:'Squid 接管原本发往 A 的连接，再独立连接 A。先确定实际服务器，下一步才构造 HTTP 请求。',
      caption:'这里展示连接的接管与代理转接，不是把同一条端到端 TCP 连接直接穿过代理；省略握手。', focus:['attacker','attack-server'] },
    { label:'构造冲突身份', duration:10, title:'在这条连接上，URL 写 V，Host 却写 A',
      description:'看下方的入口报文：请求行中的完整 URL 指向 v.example，Host 头却是 a.example。此刻请求仍在攻击者手中。',
      caption:'完整 URL 请求形式本身有正常用途。本例利用的是互相矛盾的主机信息，以及有漏洞实现对它们的不一致使用。', focus:['attacker'] },
    { label:'请求到达代理', duration:8, title:'构造请求到达 Squid，URL 决定缓存归属 V',
      description:'跟随带有两个主机身份的请求。只有它到达代理之后，缓存归属区域才读取 URL 中的 V。',
      caption:'先记住这一判断：若缓存此请求的响应，Squid 将使用 http://v.example/lesson.txt 这一归属。', focus:['key'] },
    { label:'错误通过校验', duration:12, title:'同一个 Squid 的校验逻辑，却采用 Host 中的 A',
      description:'先读取 Host: a.example，再查它的解析结果。A 对应实际连接目标 192.0.2.10，检查因此通过；缓存归属仍是 V。',
      caption:'漏洞发生在两个判断之间：校验采用 A，缓存采用 V。通过 A 的检查，并没有证明来自 A 的响应属于 V。', focus:['check','key'] },
    { label:'向 A 转发', duration:8, title:'校验通过后，代理仍向原始目标 A 转发',
      description:'消息从 Squid 到达攻击者服务器 A。受害网站 V 没有参与这次取内容的过程。',
      caption:'下方保留的是投毒入口报文。图中不把入口字节当成代理转发后逐字不变的请求，重点跟踪实际目的地。', focus:['attack-server'] },
    { label:'A 返回可缓存内容', duration:9, title:'攻击者返回伪造正文 M，并使响应可以被缓存',
      description:'A 发出 200 OK 和正文 M。先跟随响应回到 Squid；响应在途中时，共享缓存仍然为空。',
      caption:'本例设定响应允许共享缓存保存（public, max-age=120）。内容来自 A，不是 V；到达代理也不等于已经写入缓存。', focus:['attack-server','squid'] },
    { label:'错误写入缓存', duration:9, title:'缓存写入：把来自 A 的 M 放进 V 的条目',
      description:'代理使用之前确定的 V URL 写入缓存。橙色“来自 A”标识随正文保留，外层条目却标着受害网站 V。',
      caption:'污染在写入后才成立：缓存键属于 V，正文来源却是 A。受害网站自己的文件仍未改变。', focus:['key','cache'] },
    { label:'用户正常访问', duration:8, title:'另一个用户正常访问 V，没有发送异常请求',
      description:'用户只发送普通的 GET /lesson.txt 和 Host: v.example。Host 与路径确定同一个 V URL；请求经过刚才的共享缓存。',
      caption:'用户不必访问 A。本例假设请求匹配该缓存项，且污染内容仍在有效期内；仅仅共享缓存并不意味着所有请求都会命中。', focus:['user','cache'] },
    { label:'命中并返回 M', duration:10, title:'命中 V 的缓存，把 A 的内容返回正常用户',
      description:'先匹配 V 的缓存键，再取出正文 M，最后送到用户。观察右侧：这次无需向 V 回源。',
      caption:'等响应到达后，用户才收到伪造正文。影响的是共享并命中这个缓存条目的访问，而非整个互联网。', focus:['cache','user'] },
    { label:'核对攻击后果', duration:10, title:'收到的是 A 的伪造内容，访问地址仍然是 V',
      description:'保留证据核对：URL 属于 V、缓存存着来自 A 的 M、正常用户已经收到 M。V 的源站文件没有被修改。',
      caption:'这可以造成页面、脚本或下载内容被替换。是否进一步执行代码或感染设备，取决于内容用途和后续操作，不能由“缓存污染”直接跳到“设备被控制”。', focus:['user','cache','victim-server'] },
  ];
  let total=0;
  steps.forEach(step=>{step.start=total;total+=step.duration;step.end=total;});
  const routes={
    attackIn:[[250,116],[295,116],[332,167],[380,167]], attackOut:[[740,167],[790,167],[830,116],[870,116]],
    attackBack:[[870,145],[818,145],[790,190],[740,190]],
    userIn:[[250,328],[380,328]], victimOut:[[740,328],[870,328]],
    victimBack:[[870,373],[740,373]], userBack:[[380,373],[250,373]],
    store:[[732,190],[732,285],[704,314]],
  };
  const clamp=value=>Math.max(0,Math.min(1,value));
  function pointOnRoute(name,progress){
    const points=routes[name], lengths=points.slice(1).map((point,i)=>Math.hypot(point[0]-points[i][0],point[1]-points[i][1]));
    let distance=clamp(progress)*lengths.reduce((a,b)=>a+b,0);
    for(let i=0;i<lengths.length;i++){
      if(distance<=lengths[i]||i===lengths.length-1){const ratio=distance/lengths[i];return points[i].map((n,j)=>n+(points[i+1][j]-n)*ratio);}
      distance-=lengths[i];
    }
  }
  function transmission(phase,progress){
    const events={
      1:[['userIn',.08,.4,'HTTP 请求','Host: V','v'],['victimOut',.55,.9,'向 V 请求','lesson.txt','v']],
      2:[['victimBack',.05,.4,'正常响应','正文 N · 来自 V','v'],['userBack',.65,.93,'缓存响应','正文 N · 来自 V','v']],
      4:[['attackIn',.08,.4,'连接 A','原始目的 IP','a'],['attackOut',.55,.9,'代理连接 A','192.0.2.10','a']],
      6:[['attackIn',.1,.85,'构造请求','URL: V / Host: A','a']],
      8:[['attackOut',.1,.9,'向 A 转发','目的 IP 保持 A','a']],
      9:[['attackBack',.1,.85,'200 OK','正文 M · 来自 A','a']],
      10:[['store',.1,.6,'M','','a']],
      11:[['userIn',.1,.85,'正常请求','Host: V','v']],
      12:[['userBack',.4,.9,'污染的响应','正文 M · 来自 A','a']],
    };
    const event=events[phase]?.find(([,start,end])=>progress>=start&&progress<=end);
    if(!event)return null;
    const [route,start,end,title,detail,identity]=event;
    return {route,progress:clamp((progress-start)/(end-start)),title,detail,identity};
  }
  function sceneAt(phase,progress){
    const state={cache:'empty',key:'尚未处理请求',check:'尚未校验',checkNote:'先观察正常访问，再开始攻击',
      user:'尚未发起访问',userContent:'',a:'准备提供自定义内容',v:'正常源站 · 保存正文 N',
      connection:'尚未建立连接',connectionNote:'IP 决定连接哪台机器，HTTP 主机信息决定请求哪个网站。',
      messageTitle:'等待请求',lines:['明文 HTTP · 共享透明缓存','A：a.example → 192.0.2.10','V：v.example → 203.0.113.20','两个网站位于独立服务器'],highlight:[]};
    if(phase===1||phase===2){
      state.connection='原始目的 IP：203.0.113.20';state.connectionNote='正常用户访问 V；代理需要回源时，独立连接 V。';
      state.messageTitle='用户的正常请求';state.lines=['GET /lesson.txt HTTP/1.1','Host: v.example','',''];
      state.user='正在等待 V 的内容';
      if(phase===2||progress>=.4){state.key='http://v.example/lesson.txt';state.check='正常主机：V';state.checkNote='连接目标与主机身份一致';}
      if(phase===2){
        state.v='已发出正常正文 N';state.messageTitle='V 的正常响应';state.lines=['HTTP/1.1 200 OK','Cache-Control: public, max-age=120','正文 N：网络协议学习资料',''];
        if(progress>=.5)state.cache='normal';
        if(progress>=.93){state.user='已收到正常正文 N';state.userContent='来自 V：网络协议学习资料';}
      }
    }
    if(phase>=3){state.v='本轮未收到请求 · 文件未变';state.checkNote='有漏洞的历史版本 · 本轮独立演示';}
    if(phase>=4){
      state.connection='原始目的 IP：192.0.2.10';state.connectionNote='攻击者连接自己的 A；透明代理接管后，再独立连接同一目标。';
      state.messageTitle='连接信息不属于 HTTP 报文字段';state.lines=['目标服务器：A（a.example）','原始目的 IP：192.0.2.10','接管者：共享透明缓存 Squid',''];
    }
    if(phase>=5){
      state.messageTitle='攻击者 → Squid：投毒入口报文';
      state.lines=['GET http://v.example/lesson.txt HTTP/1.1','Host: a.example','',''];state.highlight=[0,1];
    }
    if(phase>6||(phase===6&&progress>=.85)){state.key='http://v.example/lesson.txt';state.highlight=[0];}
    if(phase>=7){
      state.check=progress<.3&&phase===7?'等待读取 Host':'读取 Host：a.example';
      state.checkNote='缓存仍依据 URL 中的 v.example';state.highlight=[1];
      if(phase>7||progress>=.6){state.check='DNS(A) 包含 192.0.2.10';state.checkNote='与连接原始目的 IP 一致';}
      if(phase>7||progress>=.82){state.check='通过 ✓（依据 Host 中的 A）';state.checkNote='校验用 A；缓存归属却是 V';}
    }
    if(phase>8||(phase===8&&progress>=.9))state.a='已收到代理转发的请求';
    if(phase>=9){
      state.a='已发出可缓存的伪造正文 M';state.messageTitle='保留入口请求，同时跟踪 A 的响应';
      state.lines=['GET http://v.example/lesson.txt HTTP/1.1','Host: a.example','响应：200 OK · public, max-age=120','正文 M：攻击者编写的伪造资料'];state.highlight=[2,3];
    }
    if(phase>10||(phase===10&&progress>=.6))state.cache='poisoned';
    if(phase>=11){
      state.connection='用户原始目的 IP：203.0.113.20';state.connectionNote='用户打算访问 V；请求被共享缓存接管。命中后无需连接源站。';
      state.messageTitle='正常用户 → Squid：普通 HTTP 请求';state.lines=['GET /lesson.txt HTTP/1.1','Host: v.example','',''];state.highlight=[0,1];
      state.user='等待 lesson.txt';state.checkNote='保留上方投毒时的错误校验记录';
    }
    if(phase>12||(phase===12&&progress>=.25))state.key='命中 V 的 lesson.txt 缓存';
    if(phase>12||(phase===12&&progress>=.9)){
      state.user='已收到伪造正文 M';state.userContent='■ 来自 A：攻击者编写的资料';
      state.messageTitle='用户收到的缓存响应';state.lines=['HTTP/1.1 200 OK','访问地址：http://v.example/lesson.txt','正文 M：攻击者编写的伪造资料','内容来源：A；V 的源站文件未改变'];state.highlight=[2,3];
    }
    return state;
  }
  if(typeof module!=='undefined')module.exports={steps,total,routes,pointOnRoute,transmission,sceneAt};
  if(typeof document==='undefined')return;
  const dialog=document.getElementById('cache-poison-demo'),trigger=document.querySelector('[data-cache-poison-open]');
  if(!dialog||!trigger)return;
  const $=name=>dialog.querySelector('[data-ht-'+name+']');
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const show=(node,visible)=>{if(visible)node.removeAttribute('hidden');else node.setAttribute('hidden','');};
  const format=value=>String(Math.floor(value/60)).padStart(2,'0')+':'+String(Math.floor(value%60)).padStart(2,'0');
  $('steps').innerHTML=steps.map((step,i)=>'<button type="button" data-ht-step="'+i+'">'+String(i+1).padStart(2,'0')+' '+step.label+'</button>').join('');
  const buttons=[...dialog.querySelectorAll('[data-ht-step]')],lines=[...dialog.querySelectorAll('[data-ht-line]')];
  const groups=[...dialog.querySelectorAll('[data-ht-focus]')];
  let time=0,playing=false,manual=true,speed=1,frame=null,lastStamp=null,renderedPhase=-1,scrubbing=false,scrubWasPlaying=false;
  function current(){const index=steps.findIndex(step=>time<step.end);const phase=index<0?steps.length-1:index;return {phase,step:steps[phase],progress:clamp((time-steps[phase].start)/steps[phase].duration)};}
  function render(){
    const {phase,step,progress}=current(),state=sceneAt(phase,progress),packet=transmission(phase,progress);
    if(renderedPhase!==phase){
      $('counter').textContent=String(phase+1).padStart(2,'0')+' / '+steps.length+' · '+(phase<=2?'正常缓存':phase<=10?'投毒过程':'用户受到影响');
      $('title').textContent=step.title;$('description').textContent=step.description;$('caption').textContent=step.caption;
      buttons.forEach((button,i)=>{if(i===phase)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
      groups.forEach(group=>group.classList.toggle('is-focus',step.focus.includes(group.getAttribute('data-ht-focus'))));
      const scroll=dialog.querySelector('.ht-map-scroll'),target=dialog.querySelector('[data-ht-focus="'+step.focus[0]+'"]');
      if(scroll.scrollWidth>scroll.clientWidth+5){const box=target.getBoundingClientRect(),viewport=scroll.getBoundingClientRect();scroll.scrollTo({left:Math.max(0,scroll.scrollLeft+box.left-viewport.left-(viewport.width-box.width)/2),behavior:reducedMotion.matches?'instant':'smooth'});}
      renderedPhase=phase;
    }
    for(const [name,value] of Object.entries({'user-state':state.user,'user-content':state.userContent,'a-state':state.a,'v-state':state.v,check:state.check,'check-note':state.checkNote,key:state.key,connection:state.connection,'connection-note':state.connectionNote,'message-title':state.messageTitle}))$(name).textContent=value;
    $('user-content').classList.toggle('ht-a-ink',phase>=3);$('user-content').classList.toggle('ht-v-ink',phase<3);
    const poisoned=state.cache==='poisoned',normal=state.cache==='normal';
    $('cache-owner').textContent=poisoned||normal?'● V 的条目':'目标条目为空';$('cache-owner').classList.toggle('ht-v-ink',poisoned||normal);
    $('cache-source').textContent=poisoned?' ← ■ A 的正文 M':normal?' ← ● V 的正文 N':'';
    $('cache-source').classList.toggle('ht-a-ink',poisoned);$('cache-source').classList.toggle('ht-v-ink',normal);
    $('cache-content').textContent=poisoned?'M：攻击者编写的伪造资料':normal?'N：网络协议学习资料':'尚未保存 lesson.txt';
    $('cache-note').textContent=poisoned?'有效期内且请求匹配，才会被复用':normal?'正常内容来源与缓存归属一致':'等待响应到达，再决定是否写入';
    dialog.querySelector('[data-ht-focus="cache"]').classList.toggle('is-poisoned',poisoned);
    lines.forEach((line,i)=>{line.textContent=state.lines[i];line.classList.toggle('is-highlight',state.highlight.includes(i));});
    show($('packet'),!!packet&&!reducedMotion.matches);show($('flow'),!!packet);
    if(packet){
      const color=packet.identity==='a'?'#b36728':'#206da9',points=routes[packet.route],position=pointOnRoute(packet.route,packet.progress);
      $('flow').setAttribute('d',points.map((point,i)=>(i?'L':'M')+point.join(' ')).join(' '));$('flow').style.stroke=color;
      $('flow').style.strokeDashoffset=String(1-packet.progress);$('packet').setAttribute('transform','translate('+position.join(' ')+')');$('packet').style.color=color;
      const compact=packet.route==='store',rect=$('packet').querySelector('rect');
      for(const [name,value] of Object.entries({x:compact?-14:-58,y:compact?-14:-20,width:compact?28:116,height:compact?28:40}))rect.setAttribute(name,value);
      $('packet-title').setAttribute('y',compact?4:-2);
      $('packet-title').textContent=packet.title;$('packet-detail').textContent=packet.detail;
    }
    $('map-description').textContent=step.title+'。'+state.user+'。缓存状态：'+$('cache-state').textContent;
    $('time').textContent=format(time);$('scrubber').value=String(time/total*1000);$('scrubber').setAttribute('aria-valuetext',format(time)+'，'+step.label);
    $('play').textContent=playing?'暂停':manual?(time>=step.end-.002?'重放本步':'播放本步'):time>=total?'重播':'继续';
    $('prev').disabled=phase===0;$('next').disabled=phase===steps.length-1;
  }
  function stop(){playing=false;if(frame!==null)cancelAnimationFrame(frame);frame=null;lastStamp=null;}
  function tick(stamp){
    if(!playing||!dialog.open)return;
    const limit=manual?current().step.end-.001:total;
    if(lastStamp!==null)time=Math.min(limit,time+Math.min(.1,(stamp-lastStamp)/1000)*speed);
    lastStamp=stamp;if(time>=limit)stop();render();if(playing)frame=requestAnimationFrame(tick);
  }
  function play(){
    if(playing)return;
    if(manual&&reducedMotion.matches){time=current().step.end-.001;render();return;}
    if(manual&&time>=current().step.end-.002)time=current().step.start;
    if(!manual&&time>=total)time=0;
    playing=true;lastStamp=null;render();frame=requestAnimationFrame(tick);
  }
  function seek(value,resume=false){stop();time=Math.max(0,Math.min(total,value));render();if(resume)play();}
  function goTo(phase){seek(steps[phase].start,true);dialog.querySelector('.ht-body').scrollTo({top:0,behavior:reducedMotion.matches?'instant':'smooth'});}
  trigger.addEventListener('click',()=>{dialog.showModal();document.body.classList.add('ht-demo-open');$('total').textContent=format(total);renderedPhase=-1;seek(0);dialog.querySelector('.ht-body').scrollTop=0;$('play').focus();});
  $('close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>{stop();scrubbing=false;scrubWasPlaying=false;document.body.classList.remove('ht-demo-open');trigger.focus();});
  $('play').addEventListener('click',()=>{if(playing){stop();render();}else play();});
  $('restart').addEventListener('click',()=>seek(0,true));
  $('next').addEventListener('click',()=>goTo(Math.min(steps.length-1,current().phase+1)));
  $('prev').addEventListener('click',()=>goTo(Math.max(0,current().phase-1)));
  buttons.forEach((button,i)=>button.addEventListener('click',()=>goTo(i)));
  $('mode').addEventListener('change',()=>{manual=$('mode').value==='manual';stop();render();});
  $('speed').addEventListener('change',()=>{speed=Number($('speed').value);});
  $('scrubber').addEventListener('input',()=>{if(!scrubbing){scrubWasPlaying=playing;scrubbing=true;}seek(Number($('scrubber').value)/1000*total);});
  $('scrubber').addEventListener('change',()=>{scrubbing=false;if(scrubWasPlaying)play();scrubWasPlaying=false;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();if(dialog.open)render();}});
  reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches){manual=true;$('mode').value='manual';stop();}if(dialog.open)render();});
})();
