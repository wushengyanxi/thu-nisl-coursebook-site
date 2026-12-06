'use strict';

(() => {
  const chapters=['正常回源','客户权限','回源成环','请求链','环为何不停','蓄水','切换回源','响应泄洪'];
  const routes={
    in:[[160,206],[220,186]],out:[[220,212],[160,232]],
    ad:[[284,128],[284,85]],da:[[329,85],[329,128]],
    ao:[[385,145],[449,111],[520,72]],oa:[[520,72],[449,111],[385,145]],
    ab:[[385,183],[485,183]],ba:[[485,198],[385,198]],
    bc:[[568,240],[515,339]],cb:[[515,339],[568,240]],
    ca:[[350,339],[300,240]],ac:[[300,240],[350,339]],
    self:[[385,160],[430,160],[430,275],[270,275],[270,240]],
  };
  const colors={request:'#2779b5',response:'#b86a28',dns:'#8551a7',cancel:'#858e98'};
  const clamp=value=>Math.max(0,Math.min(1,value));
  const op=(at,apply)=>({at,apply});
  const message=(route,text,start,end,apply=()=>{},kind='request')=>({route,text,start,end,apply,kind,at:end});
  const step=(act,label,title,description,caption,focus,events=[],duration=8)=>({act,label,title,description,caption,focus,events,duration});
  function base(){
    return {initial:0,deliveries:0,chain:[],auth:'O',cached:'未查询',rules:{A:'origin.example',B:'尚未配置',C:'尚未配置'},
      nodes:{client:'尚未访问',A:'缓存未命中时才回源',B:'稍后介绍',C:'稍后介绍',dns:'origin.example → 源站 O',origin:'保存站点的正常内容'},
      scope:'正常回源',clientName:'访问客户端',visible:['in','ad','ao'],muted:['B','C'],sameProvider:false,
      conditions:'拉取模式 · 先查缓存，再按配置回源',
      chainNote:'每个节点收到请求后，才会产生处理记录。',
      evidenceTitle:'先认识背景',evidence:'lesson.example：访问的站点\norigin.example：CDN 配置的回源域名',
      extra:'源站提供正文，DNS 只回答地址。'};
  }
  function attack(){
    const s=base();
    Object.assign(s,{auth:'B',cached:'B',scope:'跨 CDN 转发环',clientName:'攻击客户端',muted:[],visible:['in','ad','ab','bc','ca'],
      conditions:'客户可配置回源 · 本次路径不缓存 · 各跳接受 Host: lesson.example',
      chainNote:'前面的处理等待后面的响应；节点位置保持不变。',extra:'B 可清理环路标记及增长字段，自身不作有效环路检测。'});
    s.rules.B='C';s.rules.C='A';s.nodes={client:'只发 1 个初始请求',A:'接受 lesson.example',B:'清理检测与增长字段',C:'接受 lesson.example',dns:'origin.example → 节点 B',origin:'攻击者控制的响应服务器'};
    s.evidenceTitle='本例的请求身份';s.evidence='GET /lesson HTTP/1.1\nHost: lesson.example';
    return s;
  }
  function accept(node,headers='无环路标记'){
    return s=>{
      const visit=s.chain.filter(item=>item.node===node).length+1,id=node+['','①','②','③','④'][visit];
      if(s.chain.length)s.chain.at(-1).status='等待 '+id;
      s.chain.push({id,node,status:'等待后续响应'});s.nodes[node]='已接收 '+id+' · 等待响应';
      s.evidenceTitle='到达 '+id+' 的请求';s.evidence='GET /lesson HTTP/1.1\nHost: lesson.example\n'+headers;
    };
  }
  function seed(){const s=attack();s.initial=1;['A','B','C','A'].forEach(node=>accept(node)(s));return s;}
  function streamSeed(){
    const s=attack();s.initial=1;['A','B','C'].forEach(node=>accept(node)(s));
    s.muted=['client','dns','origin'];s.visible=['ab','bc'];
    s.nodes.A='等待 B① 的响应';s.nodes.B='等待 C① 的响应';s.nodes.C='正文就绪 · 准备返回';
    s.chainNote='只比较 C→B→A；源站输入与 A 到客户端的出口不在本段展示。';
    s.extra='本段从 C 取得正文开始，比较 B 是否等整份正文到齐。';
    return s;
  }
  const main=[
    step(0,'认识回源','先看正常访问：CDN 从哪里取得内容？','客户端访问 lesson.example。CDN 可以直接回答缓存里的内容；没有可用缓存时，才按客户配置去源站 O 取内容。','先区分两个角色：源站提供正文，DNS 只把回源域名转换成地址。',['A','origin','dns']),
    step(0,'请求进入 A','请求到达 A，发现这次需要回源','蓝色信封到达后，A 为这个请求建立处理任务。右侧先出现 A①，表示节点 A 的第一次处理。','链上的一项是一次处理任务，不是一台新服务器。',['client','A'],[
      op(.08,s=>{s.initial=1;s.nodes.client='请求已发出';}),message('in','REQ ①',.12,.65,accept('A')),op(.7,s=>{s.nodes.A='缓存未命中 · 准备回源';})]),
    step(0,'查询源站地址','A 查询 origin.example，DNS 回答源站 O','先发出地址查询，等答复到达 A 后，A 才能据此连接源站。','HTTP 的 Host 表示访问哪个站点；DNS 解析的是配置中的回源域名，两者职责不同。',['A','dns'],[
      message('ad','DNS 查询',.08,.38,()=>{},'dns'),message('da','地址 O',.48,.82,s=>{s.cached='O';s.evidenceTitle='A 已取得回源地址';s.evidence='回源域名：origin.example\n解析结果：源站 O';},'dns')]),
    step(0,'向源站取内容','A 向 O 请求，O 才开始提供正文','请求抵达 O 后，响应沿对应连接回到 A。A① 在等待期间保持可见。','请求与响应沿相反方向传递；到达 A 还不等于客户端已经收到。',['A','origin'],[
      message('ao','REQ → O',.06,.4,s=>{s.nodes.origin='收到请求 · 发出正常正文';}),message('oa','RESP 正文',.5,.9,s=>{s.chain[0].status='正在返回响应';s.deliveries++;},'response')]),
    step(0,'正常结束','正文送到客户端，A① 的任务结束','响应到达客户端后，右侧任务变成已完成；这个正常访问没有继续产生新的回源请求。','下一步开始一轮独立的攻击示例，不是攻击者清空刚才的缓存。',['A','client'],[
      message('out','RESP 正文',.1,.8,s=>{s.chain[0].status='已完成';s.nodes.client='已收到正常正文';s.nodes.A='任务已结束';s.deliveries++;},'response')]),
    step(1,'客户能改什么','攻击者是 CDN 客户，控制自己站点的回源配置','开始独立一轮：攻击者在三家 CDN 上配置自己的 lesson.example，并控制回源域名的 DNS 和源站 O。本次路径设为不缓存。','他拥有客户权限；每个下一跳还必须接受这个站点的 Host，才能继续转发。',['client','A','dns'],[
      op(0,s=>{Object.assign(s,attack());s.auth='O';s.cached='未查询';s.rules.B='尚未配置';s.rules.C='尚未配置';s.nodes.dns='origin.example → 源站 O';s.extra='客户账号、站点绑定、DNS 和源站属于攻击者控制范围。';s.visible=['in','ad','ao'];})]),
    step(2,'配置 A → B','把 A 的回源域名指向 B','A 的配置仍写 origin.example；攻击者让这个域名解析为节点 B。这里只更新地址簿，还没有发出攻击请求。','配置规则与发送请求是两件事。后续回源要取得 B 的地址，才会进入 B。',['A','dns','B'],[
      op(.5,s=>{s.auth='B';s.cached='未查询';s.nodes.dns='origin.example → 节点 B';s.visible=['in','ad','ab'];s.extra='A 回源：origin.example；DNS 记录现在指向 B。';})]),
    step(2,'配置 B → C','B 收到这个站点的请求后，继续向 C 回源','攻击者在 B 对应的客户配置中，把 lesson.example 的回源目标设为 C。','本例保留 Host: lesson.example；C 也配置为接受这一站点。',['B','C'],[
      op(.5,s=>{s.rules.B='C';s.visible.push('bc');s.extra='B 的回源目标：C；转发后 Host 仍为 lesson.example。';})]),
    step(2,'配置 C → A','C 的回源目标指回 A，三条规则闭合','先看三张节点卡片：A 经域名找 B，B 找 C，C 又找 A。此时只是具备成环条件，请求链还为空。','后面还要观察环路检测、头部长度与超时；仅仅配置成环，并不保证它能持续。',['C','A'],[
      op(.5,s=>{s.rules.C='A';s.visible.push('ca');s.extra='A → B → C → A；三跳都接受 lesson.example。';})]),
    step(3,'只发一次','攻击客户端只发出 1 个初始请求','信封抵达 A 后，新增 A①。后续的请求将由 CDN 节点自行发出，客户端计数不再增加。','把“客户端输入”与“CDN 内部任务”分开看，才能理解放大从哪里来。',['client','A'],[
      op(.08,s=>{s.initial=1;s.nodes.client='已发 1 个请求 · 等待';}),message('in','REQ ①',.12,.8,accept('A'))]),
    step(3,'A 取得 B 的地址','A 查询回源域名，答复这次是 B','先观察 DNS 查询和答复，再看 A 的下一次转发。客户访问的 Host 仍是 lesson.example。','回源地址与站点身份同时满足，下一跳才有机会继续处理。',['A','dns'],[
      message('ad','DNS 查询',.08,.37,()=>{},'dns'),message('da','地址 B',.48,.82,s=>{s.cached='B';s.evidenceTitle='A 的回源依据';s.evidence='origin.example → 节点 B\nHost: lesson.example 保持不变';},'dns')]),
    step(3,'A 请求 B','A① 等待 B；B 新增自己的处理任务','A 转发时附加“经过 A”的检测标记。B 接收后，右侧增加 B①；A① 仍在等待。','环路标记是独立于 Host 的信息。下一步只观察 B 对这些字段的处理。',['A','B'],[
      message('ab','REQ + A',.1,.8,accept('B','检测标记：[A]'))]),
    step(3,'B 清理标记','B 清理字段，A 留下的检测历史消失','本例中 B 允许客户清理其他节点的环路标记及持续增长字段，B 自身也没有有效阻止这个环。','这是这一组合所需的额外条件，不是所有 CDN 都会清理字段。',['B'],[
      op(.45,s=>{s.evidenceTitle='B 处理后的转发请求';s.evidence='Host: lesson.example  保留\n检测标记：[A] → 空\n增长字段被清理，头部不再逐圈累积';s.nodes.B='清理标记后 · 准备向 C 请求';})]),
    step(3,'B 请求 C','B① 等待 C；C 新增自己的处理任务','B 转发到 C。请求到达后出现 C①，现在 A① 等 B①，B① 又等 C①。','蓝色箭头表示后续请求，右侧列表保留前面尚未完成的任务。',['B','C'],[
      message('bc','REQ → C',.1,.8,accept('C'))]),
    step(3,'C 回到 A','请求回到 A，但它已没有“经过 A”的标记','C 向 A 转发并留下自己的标记。A 能接受 Host，又看不到原先的 A 标记，因此产生 A②。','A① 和 A② 是同一节点的两次处理。A① 等待的任务尚未结束，A② 又可以继续回源。',['C','A'],[
      message('ca','REQ + C',.1,.8,accept('A','检测标记：[C]；没有 [A]'))]),
    step(4,'三道停止机制','成环以后，还要满足什么条件才能持续？','检测历史被清理，使 A 无法识别重访；清理增长字段，也避免逐圈变长最终触发头部限制。超时能否终止全环，要看取消是否逐跳传播。','“超时对照”支线会单独演示断开。本条主线在已有连接超时前进入泄洪，不把断开的任务继续计入等待。',['A','B','C'],[
      op(0,s=>{s.extra='本例：检测标记被清理；增长字段被清理；尚未触发连接超时。';s.evidenceTitle='继续成环的条件';s.evidence='检测：回来的请求缺少 A 标记\n大小：字段不再逐圈增长\n超时：是否全环取消，取决于各跳行为';})],11),
    step(5,'再转一圈','一个初始请求，继续留下 B②、C②、A③','这一圈仍按相同规则进行。每个信封抵达之后，右侧才增加相应记录，初始请求始终是 1。','“蓄水”积累的是请求处理与等待连接。这里保留 7 个未完成任务，再进入下一阶段。',['A','B','C'],[
      message('ab','REQ A②',.05,.3,s=>{accept('B')(s);s.evidence='Host: lesson.example\nB 再次清理检测及增长字段';}),
      message('bc','REQ B②',.35,.6,accept('C')),message('ca','REQ C②',.65,.9,accept('A','检测标记：[C]；没有 [A]'))],12),
    step(6,'修改 DNS 记录','泄洪准备：把回源域名改为源站 O','攻击者只修改 origin.example 的 DNS 记录。已有连接没有移动，A 暂存的 B 地址也不会凭空消失。','盯住“DNS 记录”和“A 已缓存地址”两栏：记录变化不等于所有后续请求立即改道。',['dns','A','origin'],[
      op(.5,s=>{s.auth='O';s.nodes.dns='origin.example → 源站 O';s.extra='DNS 记录已改为 O；A 的旧解析缓存仍为 B；已有连接保留。';})]),
    step(6,'等待重新解析','A 的旧解析缓存到期，才发出新的查询','等到 A③ 需要再次解析回源域名时，旧的 B 地址不再使用。现在先发出查询，下一步再观察答复。','这里省略实际 TTL 等待；动画播放秒数不是 DNS TTL。修改 DNS 不能重定向已经建立的连接。',['A','dns'],[
      op(.12,s=>{s.cached='已到期';}),message('ad','重新查询',.25,.82,s=>{s.evidenceTitle='新的回源查询';s.evidence='origin.example：旧缓存已到期\n等待新的 DNS 答复';},'dns')]),
    step(6,'取得源站地址','新答复到达 A③：这次应该连接 O','DNS 答复到达后，A 才更新本地地址缓存。B、C 和先前的等待链保持原状。','只有下一条新建的回源连接去 O，已经建立的请求依赖不会跟着改向。',['dns','A'],[
      message('da','新地址 O',.1,.8,s=>{s.cached='O';s.visible.push('ao');s.extra='DNS 记录：O；A 新取得的地址：O；现有请求链不变。';s.evidenceTitle='A③ 已取得新的回源地址';s.evidence='DNS 答复：origin.example → 源站 O\n下一条回源连接可以发往 O；既有连接不变';},'dns')]),
    step(6,'A③ 请求源站','A③ 向 O 发出最后一次回源请求','请求到达攻击者控制的源站后，源站准备提供大响应。这条新连接接在已经累积的请求链末端。','DNS 在这个示例中控制切换时刻。也可以构造有限长的请求链，在末端直接连接响应服务器。',['A','origin'],[
      message('ao','REQ A③',.1,.8,s=>{s.nodes.origin='已收到请求 · 准备大响应';s.evidenceTitle='链末端终于取得响应来源';s.evidence='A③ → 源站 O\n已有 7 个 CDN 任务等待响应';})]),
    step(7,'源站开始发送','源站把响应分为 3 块，边生成边发送','为了看清顺序，下面把大响应缩成编号 1、2、3 的三个示意块。各 CDN 支持响应流式转发，收到一块后就能继续传。','3 块是教学缩影。源站不需要把同一份正文为链中每个任务重新发送一次。',['origin'],[
      op(0,s=>{s.nodes.origin='准备发送 RESP 块 1、2、3';s.evidenceTitle='响应流式转发的前提';s.evidence='源站 → A③ → C② → B② → A②\n→ C① → B① → A① → 客户端\n各跳允许响应边接收、边转发';})],10),
    step(7,'沿请求链返回','响应沿请求链反向返回，多段传输发生重叠','跟随橙色编号块：先到 A③，再到 C②、B②，逐段返回。右侧标明各次处理收到哪一块，完成后才结束任务。','同一块多次经过物理节点，来自展开后的请求链。响应最终到客户端，不是永远绕圈。',['origin','A','B','C','client'],[],22),
    step(7,'核对后果','客户端终于收到正文，积累的任务全部结束','一个初始请求产生了 7 次 CDN 处理。3 个响应块各走过 8 段连接，包含源站入口与客户端出口；图中累计 24 次块传递。','反复处理占用连接、端口、内存与计算；响应重叠进一步占用带宽。容量不足时，正常访问可能变慢或超时，并非必然全网中断。',['client','A','B','C'],[
      op(0,s=>{s.scope='本轮演示结束';s.extra='1 个初始请求；7 个 CDN 任务已完成；24 次响应块传递是示意计数。';s.evidenceTitle='把过程与后果对应起来';s.evidence='重复请求 → 处理与等待资源\n响应逐段返回 → 重复传输与带宽占用\n本例有终点；现实持续时间受多种限制';})],11),
  ];
  // Each chunk arrives before it is forwarded to the preceding request.
  const returnRoutes=['oa','ac','cb','ba','ac','cb','ba','out'];
  main[22].events=returnRoutes.flatMap((route,hop)=>[0,1,2].map(block=>{
    const start=.04+hop*.105+block*.04;
    return message(route,'RESP '+(block+1),start,start+.1,s=>{
      s.deliveries++;
      const receiving=6-hop;
      if(receiving>=0){s.chain[receiving].status='已收块 '+(block+1)+' / 3';s.nodes[s.chain[receiving].node]='收到块 '+(block+1)+' · 沿原连接返回';}
      if(block===2&&hop>0)s.chain[7-hop].status='已完成';
      if(block===2&&hop===0)s.nodes.origin='3 块响应已发出';
      for(const node of ['A','B','C'])if(s.chain.filter(item=>item.node===node).every(item=>item.status==='已完成'))s.nodes[node]='本轮任务全部结束';
      if(hop===7){s.nodes.client='已收到块 '+(block+1)+' / 3';if(block===2)s.nodes.A='本轮任务全部结束';}
    },'response');
  }));
  const tracks={
    main:{label:'主线 · 八幕',steps:main,base},
    topology:{label:'环的三种范围',base:attack,steps:[
      step(0,'自环','自环：A 把请求转回自己','独立示例：回源目标指向节点自身，且自环限制与检测没有阻止转发。相同物理节点产生 A①、A②。','网络延迟很低时，重复处理可以很快消耗资源；仅在配置表单屏蔽地址，不能替代实际回源目标检查。',['A'],[
        op(0,s=>{s.scope='单节点自环';s.visible=['in','self'];s.muted=['B','C','dns','origin'];s.rules.A='自身 A';s.extra='直接回源到自身；此例没有有效的自环检测，不依赖 B 或动态 DNS。';s.initial=1;accept('A')(s);}),message('self','REQ 回到 A',.15,.8,accept('A'))]),
      step(1,'同 CDN','同一 CDN 内部环：节点不同，厂商相同','独立示例：多个客户配置串接，或受控域名在不同节点解析为不同目标，使 A、B、C 相互回源。','仍需要各跳接受请求，并且没有有效环路检测；不要求一定使用动态 DNS。',['A','B','C'],[
        op(0,s=>{Object.assign(s,seed());s.sameProvider=true;s.scope='同一 CDN 内部环';}),message('ab','REQ → B',.12,.8,accept('B'))]),
      step(2,'跨 CDN','跨 CDN 环：厂商之间的行为差异影响防护','独立示例：A、B、C 属于不同厂商。B 的字段清理可能破坏 A 的检测，组合后的风险超过单独考察每个节点。','三种范围共享“不断回源”的机制；跨 CDN 还要核对中间节点是否保留他人的检测字段。',['A','B','C'],[
        op(0,s=>{Object.assign(s,seed());}),message('ab','REQ + A',.1,.7,s=>{accept('B')(s);s.evidence='B 清理其他节点的检测历史\n组合成立依赖各节点的具体行为';})])]},
    timeout:{label:'超时对照',base:seed,steps:[
      step(0,'关闭传播','先看对照：每一跳都取消后续回源','A① 超时，关闭到 B① 的连接。B① 也关闭到 C①，C① 再关闭到 A②，取消沿请求链传播。','这里用灰色 CLOSE 表示连接关闭事件，和正常请求、响应分开。',['A','B','C'],[
        op(0,s=>{s.scope='独立对照 · 全部支持取消';s.chainNote='只比较这一条四项请求链；每一项都是独立任务。';}),
        message('ab','CLOSE',.05,.25,s=>{s.chain[0].status='已断开';s.chain[1].status='已断开';},'cancel'),
        message('bc','CLOSE',.35,.55,s=>{s.chain[2].status='已断开';},'cancel'),message('ca','CLOSE',.65,.85,s=>{s.chain[3].status='已断开';for(const node of ['A','B','C'])s.nodes[node]='相关任务已全部断开';},'cancel')],11),
      step(1,'C 继续回源','重置对照：C 在客户端断开后仍继续回源','再次从同样的四项请求链开始。A、B 的关闭仍向前传播，但 C 不取消已经发给 A② 的请求。','旧连接断开不等于后续任务全部结束；不能继续把已断开的 A①、B①计为仍在等待。',['A','B','C'],[
        op(0,s=>{Object.assign(s,seed());s.scope='独立对照 · C 不取消';s.nodes.C='客户端断开后继续回源';}),
        message('ab','CLOSE',.08,.35,s=>{s.chain[0].status='已断开';s.chain[1].status='已断开';s.nodes.A='A① 断开；A② 仍在等待';s.nodes.B='B① 的旧连接已断开';},'cancel'),
        message('bc','CLOSE',.45,.75,s=>{s.chain[2].status='继续回源 · 旧入口已断';s.nodes.C='旧入口已断 · 继续回源';s.extra='C 到 A② 的后续连接仍在；关闭传播停在 C。';},'cancel')],11),
      step(2,'后续任务继续','A② 继续向 B 请求，增加 B②','新请求从仍在运行的 A② 发出。原客户端到前面任务的连接已经断开，后续处理却没有全部结束。','这解释超时为何不总能终止整个环。仍需满足其他条件，不能据此断言无限运行。',['A','B'],[
        message('ab','REQ A②',.1,.8,accept('B'))]),
      step(3,'断点终止响应','若取得响应，它只能返回到仍连通的位置','设 B② 已取得正文，先向 A② 返回，A② 再向 C 返回。C 的旧入口已断，响应不能跨越断口回到 B① 或原客户端。','回到主线时恢复离开时的进度；主线的连接没有发生这次支线超时。',['A','C'],[
        op(0,s=>{s.evidenceTitle='这个条件示例从正文已就绪开始';s.evidence='假设 B② 已从后续取得正文\n先返回 A②，再返回到 C 的旧入口断点';}),
        message('ba','RESP → A②',.08,.4,s=>{s.chain[4].status='已完成';s.chain[3].status='正在返回响应';s.deliveries++;},'response'),
        message('ac','RESP 停在 C',.5,.85,s=>{s.chain[3].status='已完成';s.chain[2].status='已完成';s.nodes.A='旧任务断开 · 后续已结束';s.nodes.B='旧任务断开 · 后续已结束';s.nodes.C='响应停在旧入口断点';s.deliveries++;s.evidenceTitle='返回链的边界';s.evidence='响应到 C 为止；旧的 B① → C① 连接已断\n原客户端不会收到这次响应';},'response')])]},
    streaming:{label:'流式转发',base:streamSeed,steps:[
      step(0,'先收完整','对照：收完整份正文后，再发给下一跳','独立示例从 C 取得正文开始，只比较 C→B→A。先观察 B 等完整份正文到齐后，才开始向 A 发送。','橙色整包先到 B，之后才会从 B 发向 A；A 到客户端的出口不在本段展示。',['C','B','A'],[
        op(0,s=>{s.scope='响应 · 完整接收后转发';s.evidenceTitle='缓冲方式的差别';s.evidence='正文全部到齐 → 开始下一段传输';}),
        message('cb','RESP 整包',.08,.42,s=>{s.deliveries++;s.chain[2].status='已完成';s.chain[1].status='正在返回响应';s.nodes.C='本段传输已完成';s.nodes.B='整份正文到齐 · 开始转发';},'response'),message('ba','RESP 整包',.56,.9,s=>{s.deliveries++;s.chain[1].status='已完成';s.chain[0].status='正文已收齐 · 出口未展示';s.nodes.B='本段传输已完成';s.nodes.A='正文已收齐 · 出口未展示';},'response')],10),
      step(1,'收到一块就转','流式：B 收到第一块，就可以向 A 发送','换成独立的流式示例。跟随同一编号：块 1 到 B 后，B 发送块 1；此时 C 还可以发送块 2。','每一跳都需要支持对应方向的流式转发。请求流式与响应流式是两项独立能力。',['C','B','A'],[
        op(0,s=>{Object.assign(s,streamSeed());s.scope='响应 · 流式转发';s.evidenceTitle='收到一块就能转发';s.evidence='收到一块 → 转发这一块\n后续块与前面的传输可以重叠';}),
        ...[0,1,2].flatMap(b=>[
          message('cb','RESP '+(b+1),.06+b*.12,.31+b*.12,s=>{s.deliveries++;s.chain[1].status='已收块 '+(b+1)+' / 3';s.nodes.B='收到块 '+(b+1)+' · 继续转发';if(b===2){s.chain[2].status='已完成';s.nodes.C='本段传输已完成';}},'response'),
          message('ba','RESP '+(b+1),.32+b*.12,.57+b*.12,s=>{s.deliveries++;s.chain[0].status='已收块 '+(b+1)+' / 3';s.nodes.A='已收块 '+(b+1)+' · 出口未展示';if(b===2){s.chain[1].status='已完成';s.nodes.B='本段传输已完成';}},'response')])],12),
      step(2,'联系主线','主线用响应流式；请求流式是另一个增强条件','大块数据的传输时间足够长时，多轮或多段传输可以重叠，链路更忙。是否占满带宽还受网络和传输条件影响。','论文测试中响应流式更普遍。若改用流式请求形成环，环上每一跳都必须支持请求流式；分块头本身不能保证这一行为。',['A','B','C'])]},
    retries:{label:'重试与探测',base:seed,steps:[
      step(0,'等待响应','额外因素一：等待较久，节点可能自动重试','独立示例：A① 正在等待 B 的响应。某些实现会在最终超时前再次向回源目标发送请求。','重试是附加条件，主线并不依赖它。重试后旧分支是否保留，还取决于取消传播。',['A','B']),
      step(1,'出现新分支','重试增加新的分支，旧任务未必消失','A 发出重试请求，到达 B 后形成一个新的处理分支。右侧明确标为重试，不把它混成上一轮的普通连续转发。','若旧分支继续、重试又成环，分支会进一步增加；不能假设所有 CDN 都有相同重试策略。',['A','B'],[
        message('ab','REQ 重试',.1,.8,s=>{s.chain.push({id:'B 重试',node:'B',status:'A① 的新分支'});s.evidenceTitle='分支的来源';s.evidence='A① ├ 原请求 → B① → C① → A②\n     └ 重试请求 → B 重试';})]),
      step(2,'探测也能启动','额外因素二：CDN 自己的探测也可能启动环','切换到另一项独立示例：客户端没有发请求，CDN 自动向配置的回源地址发出可用性探测。若沿途规则允许，它也可能进入转发环。','论文观察到特定实现的频繁主动探测；这不是所有 CDN 的共同功能，也不是主线的必要条件。',['A','B'],[
        op(0,s=>{Object.assign(s,attack());s.scope='独立示例 · 主动探测';s.nodes.client='没有发送请求';s.evidenceTitle='启动消息来自 CDN';s.evidence='客户端初始请求：0\nCDN 的可用性探测 → 回源目标';}),message('ab','REQ 探测',.2,.8,accept('B'))])]},
    gzip:{label:'gzip 放大',base:seed,steps:[
      step(0,'额外前提','再加一个条件：返回路径上的 A 会自动解压','独立示例仍用四项请求链。客户端声明不接受 gzip，但源站提供 gzip 正文；本例设 A 会为客户端解压。','自动解压是特定实现行为，不是仅凭使用 gzip 就必然发生。',['origin','A'],[
        op(0,s=>{s.scope='独立示例 · gzip 响应';s.auth='O';s.cached='O';s.nodes.dns='origin.example → 源站 O';s.visible.push('ao');s.extra='本段从源站已收到回源请求开始，单独观察响应返回时的解压行为。';s.evidenceTitle='额外条件';s.evidence='客户端不接受 gzip\n源站仍返回 gzip；A 会解压后转发\n1 KB → 1 MB 为高重复正文的示意';})]),
      step(1,'先到达再解压','小压缩包到达 A②，再展开为大正文','先跟随压缩包从 O 到 A②。只有接收后，才显示它展开为大正文；攻击者输入与后续传输量由此拉开。','只需返回路径上有一个节点解压，后面接收大正文的节点不必都支持解压。',['origin','A'],[
        message('oa','gzip 1 KB',.08,.55,s=>{s.nodes.A='解压：1 KB → 1 MB';s.chain[3].status='解压后的大响应';s.evidenceTitle='A② 收到后的处理';s.evidence='压缩输入：1 KB（示意）\n展开正文：1 MB（示意）\n后续链路传输展开后的内容';s.deliveries++;},'response')],10),
      step(2,'大正文沿链返回','解压后的正文继续经过 C①、B①、A①','橙色消息沿已建立的请求链返回。这里依次追踪整份正文；若流式转发，传输还可以发生重叠。','解压放大与沿链重复传输叠加。它不是一个可套用到所有站点的固定倍数。',['A','B','C','client'],[
        message('ac','RESP 1 MB',.04,.23,s=>{s.chain[3].status='已完成';s.deliveries++;},'response'),message('cb','RESP 1 MB',.27,.46,s=>{s.chain[2].status='已完成';s.deliveries++;},'response'),message('ba','RESP 1 MB',.5,.69,s=>{s.chain[1].status='已完成';s.deliveries++;},'response'),message('out','RESP 1 MB',.73,.92,s=>{s.chain[0].status='已完成';s.nodes.client='收到展开后的正文';s.deliveries++;},'response')],13)]},
  };
  Object.values(tracks).forEach(track=>{let time=0;track.steps.forEach(item=>{item.events.sort((a,b)=>a.at-b.at);item.start=time;time+=item.duration;item.end=time;});track.total=time;});
  function stateAt(trackName,index,progress){
    const track=tracks[trackName],state=track.base();
    for(let i=0;i<=index;i++)for(const event of track.steps[i].events)if(i<index||progress>=event.at)event.apply(state);
    return state;
  }
  function packetsAt(trackName,index,progress){
    return tracks[trackName].steps[index].events.filter(event=>event.route&&progress>=event.start&&progress<event.end)
      .map(event=>({...event,progress:clamp((progress-event.start)/(event.end-event.start))}));
  }
  function pointOnRoute(name,progress){
    const points=routes[name],lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));
    let distance=clamp(progress)*lengths.reduce((a,b)=>a+b,0);
    for(let i=0;i<lengths.length;i++){if(distance<=lengths[i]||i===lengths.length-1)return points[i].map((n,j)=>n+(points[i+1][j]-n)*distance/lengths[i]);distance-=lengths[i];}
  }
  const pending=state=>state.chain.filter(item=>!['已完成','已断开'].includes(item.status)).length;
  if(typeof module!=='undefined')module.exports={tracks,chapters,routes,stateAt,packetsAt,pointOnRoute,pending};
  if(typeof document==='undefined')return;
  const dialog=document.getElementById('cdn-loop-demo'),trigger=document.querySelector('[data-cdn-loop-open]');
  if(!dialog||!trigger)return;
  const $=name=>dialog.querySelector('[data-cl-'+name+']');
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const format=value=>String(Math.floor(value/60)).padStart(2,'0')+':'+String(Math.floor(value%60)).padStart(2,'0');
  const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  $('chapters').innerHTML=chapters.map((title,i)=>'<button type="button" data-cl-act="'+i+'">'+(i+1)+' '+title+'</button>').join('');
  $('tracks').innerHTML=Object.entries(tracks).map(([key,track])=>'<button type="button" data-cl-track="'+key+'">'+track.label+'</button>').join('');
  let trackName='main',time=0,mainBookmark=0,playing=false,manual=true,speed=1,frame=null,lastStamp=null,renderedStep='',renderedChain='',scrubbing=false,scrubWasPlaying=false;
  function current(){const track=tracks[trackName],found=track.steps.findIndex(item=>time<item.end),index=found<0?track.steps.length-1:found;return {track,index,step:track.steps[index],progress:clamp((time-track.steps[index].start)/track.steps[index].duration)};}
  function render(){
    const {track,index,step:item,progress}=current(),state=stateAt(trackName,index,progress),packets=packetsAt(trackName,index,progress),key=trackName+':'+index;
    if(renderedStep!==key){
      $('counter').textContent=(trackName==='main'?'第 '+(item.act+1)+' 幕 / 8':track.label)+' · 动作 '+(index+1)+' / '+track.steps.length;
      $('title').textContent=item.title;$('description').textContent=item.description;$('caption').textContent=item.caption;
      dialog.querySelectorAll('[data-cl-act]').forEach((button,i)=>{if(trackName==='main'&&i===item.act)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
      dialog.querySelectorAll('[data-cl-track]').forEach(button=>{if(button.dataset.clTrack===trackName)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');button.textContent=button.dataset.clTrack==='main'&&trackName!=='main'?'← 返回主线（保留进度）':tracks[button.dataset.clTrack].label;});
      dialog.querySelectorAll('[data-cl-node]').forEach(node=>node.classList.toggle('is-focus',item.focus.includes(node.dataset.clNode)));
      const scroll=dialog.querySelector('.cl-map-scroll'),target=dialog.querySelector('[data-cl-node="'+item.focus[0]+'"]');
      if(scroll.scrollWidth>scroll.clientWidth+5){const box=target.getBoundingClientRect(),viewport=scroll.getBoundingClientRect();scroll.scrollTo({left:Math.max(0,scroll.scrollLeft+box.left-viewport.left-(viewport.width-box.width)/2),behavior:reducedMotion.matches?'instant':'smooth'});}
      renderedStep=key;
    }
    $('scope').textContent=state.scope;$('conditions').textContent=state.conditions;$('client-name').textContent=state.clientName;
    for(const [node,value] of Object.entries(state.nodes))dialog.querySelector('[data-cl-node-state="'+node+'"]').textContent=value;
    for(const node of ['A','B','C']){dialog.querySelector('[data-cl-rule="'+node+'"]').textContent='回源：'+state.rules[node];dialog.querySelector('[data-cl-provider="'+node+'"]').textContent=state.sameProvider?'同一家 CDN':{A:'厂商 A',B:'厂商 B',C:'厂商 C'}[node];}
    dialog.querySelectorAll('[data-cl-node]').forEach(node=>node.classList.toggle('is-muted',state.muted.includes(node.dataset.clNode)));
    dialog.querySelectorAll('[data-cl-wire]').forEach(wire=>wire.classList.toggle('is-muted',!state.visible.includes(wire.dataset.clWire)));
    $('chain-note').textContent=state.chainNote;
    const chainKey=JSON.stringify(state.chain);
    if(renderedChain!==chainKey){
      $('chain').innerHTML=state.chain.length?state.chain.map((entry,i)=>'<li class="'+(entry.status==='已完成'?'is-done':entry.status==='已断开'?'is-closed':/已收块|正在返回|解压后的/.test(entry.status)?'is-returning':i===state.chain.length-1?'is-active':'')+'"><strong>'+escape(entry.id)+'</strong><span>'+escape(entry.status)+'</span></li>').join(''):'<li class="cl-chain-empty">请求链还为空<br>先看配置，再跟随消息</li>';
      renderedChain=chainKey;
    }
    $('initial').textContent=state.initial;$('waiting').textContent=pending(state);$('deliveries').textContent=state.deliveries;
    $('config').textContent=(state.visible.includes('ad')?'DNS 记录：origin.example → '+state.auth+'\nA 已缓存地址：'+state.cached+'\n':'本段不使用 DNS 回源查询\n')+state.extra;
    $('evidence-title').textContent=state.evidenceTitle;$('evidence').textContent=state.evidence;
    $('flows').innerHTML=packets.map(packet=>'<path class="cl-flow" marker-end="url(#cl-arrow)" stroke="'+colors[packet.kind]+'" d="'+routes[packet.route].map((p,i)=>(i?'L':'M')+p.join(' ')).join(' ')+'"/>').join('');
    $('packets').innerHTML=packets.map(packet=>{const point=pointOnRoute(packet.route,reducedMotion.matches?.5:packet.progress),chunk=packet.kind==='response'&&/^RESP [123]$/.test(packet.text);return '<g class="cl-packet" transform="translate('+point.join(' ')+')" style="color:'+colors[packet.kind]+'"><rect x="'+(chunk?-13:-40)+'" y="-14" width="'+(chunk?26:80)+'" height="28" rx="6"/><text text-anchor="middle" y="4">'+escape(chunk?packet.text.slice(-1):packet.text)+'</text></g>';}).join('');
    $('map-description').textContent=item.title+'。'+item.description+'。'+state.chain.map(entry=>entry.id+' '+entry.status).join('；');
    $('time').textContent=format(time);$('total').textContent=format(track.total);$('scrubber').value=String(time/track.total*1000);$('scrubber').setAttribute('aria-valuetext',item.label+'，'+format(time));
    $('play').textContent=playing?'暂停':manual?(time>=item.end-.002?'重放本步':'播放本步'):time>=track.total?'重播本段':'继续';
    $('prev').disabled=index===0;$('next').disabled=index===track.steps.length-1;
  }
  function stop(){playing=false;if(frame!==null)cancelAnimationFrame(frame);frame=null;lastStamp=null;}
  function tick(stamp){
    if(!playing||!dialog.open)return;
    const {track,step:item}=current(),limit=manual?item.end-.001:track.total;
    if(lastStamp!==null)time=Math.min(limit,time+Math.min(.1,(stamp-lastStamp)/1000)*speed);
    lastStamp=stamp;if(time>=limit)stop();render();if(playing)frame=requestAnimationFrame(tick);
  }
  function play(){
    if(playing)return;
    const {track,step:item}=current();
    if(reducedMotion.matches){time=item.end-.001;render();return;}
    if(manual&&time>=item.end-.002)time=item.start;
    if(!manual&&time>=track.total)time=0;
    playing=true;lastStamp=null;render();frame=requestAnimationFrame(tick);
  }
  function seek(value,resume=false){stop();time=Math.max(0,Math.min(tracks[trackName].total,value));render();if(resume)play();}
  function goTo(index){seek(tracks[trackName].steps[index].start,true);dialog.querySelector('.cl-body').scrollTo({top:0,behavior:reducedMotion.matches?'instant':'smooth'});}
  function selectTrack(name){
    if(name===trackName)return;
    stop();if(trackName==='main'&&name!=='main')mainBookmark=time;
    trackName=name;seek(name==='main'?mainBookmark:0);dialog.querySelector('.cl-body').scrollTop=0;
  }
  trigger.addEventListener('click',()=>{dialog.showModal();document.body.classList.add('cl-demo-open');trackName='main';mainBookmark=0;renderedStep='';seek(0);dialog.querySelector('.cl-body').scrollTop=0;$('play').focus();});
  $('close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>{stop();scrubbing=false;scrubWasPlaying=false;document.body.classList.remove('cl-demo-open');trigger.focus();});
  $('play').addEventListener('click',()=>{if(playing){stop();render();}else play();});
  $('restart').addEventListener('click',()=>seek(0,true));
  $('prev').addEventListener('click',()=>goTo(Math.max(0,current().index-1)));
  $('next').addEventListener('click',()=>goTo(Math.min(tracks[trackName].steps.length-1,current().index+1)));
  dialog.querySelectorAll('[data-cl-act]').forEach(button=>button.addEventListener('click',()=>{const act=Number(button.dataset.clAct);if(trackName!=='main')selectTrack('main');goTo(main.findIndex(item=>item.act===act));}));
  dialog.querySelectorAll('[data-cl-track]').forEach(button=>button.addEventListener('click',()=>selectTrack(button.dataset.clTrack)));
  $('mode').addEventListener('change',()=>{manual=$('mode').value==='manual';stop();render();});
  $('speed').addEventListener('change',()=>{speed=Number($('speed').value);});
  $('scrubber').addEventListener('input',()=>{if(!scrubbing){scrubWasPlaying=playing;scrubbing=true;}seek(Number($('scrubber').value)/1000*tracks[trackName].total);});
  $('scrubber').addEventListener('change',()=>{scrubbing=false;if(scrubWasPlaying)play();scrubWasPlaying=false;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();if(dialog.open)render();}});
  reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches){manual=true;$('mode').value='manual';stop();}if(dialog.open)render();});
})();
