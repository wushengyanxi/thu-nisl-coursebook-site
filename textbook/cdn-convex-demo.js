'use strict';

(() => {
  const chapters=['认识回源','攻击条件','测量路径','时间聚焦','积累与释放','业务后果'];
  const edges=['A','B','C'];
  const routes={
    inA:[[210,146],[290,95],[400,47]],outA:[[620,47],[750,72],[875,132]],
    inB:[[210,165],[400,165]],outB:[[620,165],[875,165]],
    inC:[[210,184],[290,240],[400,277]],outC:[[620,277],[750,252],[875,198]],
    reply:[[400,165],[210,165]],back:[[875,165],[620,165]],user:[[969,249],[969,222]],userBack:[[989,222],[989,249]],
    queryA:[[620,47],[640,109]],queryB:[[620,165],[640,125]],queryC:[[620,277],[640,141]],
    dnsA:[[640,109],[620,47]],dnsB:[[640,125],[620,165]],dnsC:[[640,141],[620,277]],
    cascadeA:[[620,47],[650,110],[675,148]],cascadeB:[[620,165],[675,165]],cascadeC:[[620,277],[650,220],[675,182]],
    cascadeOut:[[825,165],[875,165]],
  };
  edges.forEach(node=>{routes['back'+node]=[...routes['out'+node]].reverse();routes['reply'+node]=[...routes['in'+node]].reverse();});
  const colors={body:'#b97836',normal:'#368367',measure:'#5588ad',control:'#9666a9'};
  const clamp=value=>Math.max(0,Math.min(1,value));
  const op=(at,apply)=>({at,apply});
  const flow=(route,text,start,end,apply=()=>{},kind='measure',offset=0)=>({route,text,start,end,at:end,apply,kind,offset});
  const step=(act,label,title,description,caption,focus,events=[],duration=7)=>({act,label,title,description,caption,focus,events,duration});
  function base(){
    return {scope:'背景 · 正常访问',conditions:'先查内容缓存；未命中时按站点配置回源',rule:'站点 → CDN → 网站源站 O',client:'访问客户端',clientState:'先观察 CDN 的两种回答',
      originName:'网站源站 O',originState:'保存网站内容',nodes:{A:'接收有效站点的请求',B:'本幕先观察节点 B',C:'同一组 CDN 入口'},delays:{A:'',B:'',C:''},
      visible:['inB','outB'],extra:'',dnsState:'尚未查询',clock:'背景示意',mapNote:'回源：CDN 代表访问者向后端取内容',
      evidenceTitle:'先交代背景',evidence:'缓存命中：CDN 直接回答。\n缓存未命中：CDN 请求网站源站。',observation:'先确认请求在哪里结束，再讨论攻击。',
      units:{},sentBins:Array(8).fill(0),receivedBins:Array(8).fill(0),chart:'',holding:false,completed:[],measured:[],impact:'',normalArrived:false,normalDone:false,failed:false};
  }
  function attack(s){
    Object.assign(s,{scope:'新情境 · 第三方回源目标',conditions:'有效 CDN 站点 · 客户可配置第三方回源目标（缺少归属核验）',rule:'攻击者的 lesson.example → 目标 V',client:'攻击客户端',clientState:'单个发送端，发送能力有限',originName:'目标服务器 V',originState:'属于第三方，不归攻击者所有',nodes:{A:'等待有效站点请求',B:'等待有效站点请求',C:'等待有效站点请求'},visible:['inA','outA','inB','outB','inC','outC'],clock:'新一轮 · 尚未发送正文',mapNote:'CDN 节点未被入侵；按可接受的站点规则转发'});
  }
  function attackBase(){const s=base();attack(s);s.conditions+=' · TCP 可达 · 本次内容需回源';return s;}
  function measured(s){s.measured=[...edges];s.delays={A:'300 ms',B:'200 ms',C:'100 ms'};s.conditions+=' · 已筛选相对稳定的完整路径';}
  function resetContent(s,chart){s.units={};s.sentBins=Array(8).fill(0);s.receivedBins=Array(8).fill(0);s.chart=chart;s.completed=[];}
  function send(s,id,node,bin){s.units[id]={node,place:'in'};if(s.chart)s.sentBins[bin]++;}
  function receive(s,id,bin){
    s.units[id].place='received';if(s.chart)s.receivedBins[bin]++;
    const total=counts(s);s.originState='本批已收到 '+total.received+' 份正文';
    s.observation='目标已收到 '+total.received+' 份正文；途中或暂存 '+total.pending+' 份。';
  }
  function body(id,node,start,atNode,arrival,bin,receiveBin,hold=false){
    const events=[op(start,s=>send(s,id,node,bin)),flow('in'+node,id,start,atNode,s=>{s.units[id].place=hold?'held':'out';},'body')];
    if(!hold)events.push(flow('out'+node,id,atNode,arrival,s=>receive(s,id,receiveBin),'body'));
    return events;
  }
  function release(ids,node,start,atNode,arrival,marker='补齐'){
    return [flow('in'+node,marker,start,atNode,s=>{s.completed.push(node);ids.forEach(id=>{s.units[id].place='out';});},'control'),
      ...ids.map((id,i)=>flow('out'+node,id,atNode,arrival,s=>receive(s,id,7),'body',(i-(ids.length-1)/2)*23))];
  }
  const tracks={
    main:{label:'六幕主线',base,steps:[
      step(0,'先认识角色','先看一条正常请求怎样经过 CDN','左侧是发送者，中间是三个 CDN 入口，右侧是网站源站。先观察节点 B；CDN 可以自己回答，也可以向后端取内容。','节点位置始终保留。卡片表示逻辑消息，CDN 两侧分别建立 TCP 连接。',['client','B','origin']),
      step(0,'缓存命中','缓存能回答时，请求在 CDN 就结束','绿色请求先到节点 B。节点找到已有内容后返回响应，网站源站没有收到回源请求。','观察右侧：源站没有因为这次缓存命中而收到请求。',['client','B'],[
        flow('inB','普通请求',.08,.38,s=>{s.nodes.B='内容缓存命中，直接回答';s.observation='请求已到 B；准备从缓存返回。';},'normal'),
        flow('reply','缓存响应',.4,.76,s=>{s.clientState='已收到缓存响应';s.observation='响应返回客户端，源站没有参与。';},'normal')]),
      step(0,'缓存未命中','缓存没有内容，CDN 才向源站取内容','另一条请求到达 B 后未命中缓存。跟随 B 发出的回源请求，再沿反方向观察响应返回。','后面的攻击必须让请求真正回源；仅访问 CDN 不等于访问源站。',['B','origin'],[
        op(0,s=>{s.nodes.B='等待另一条请求';s.clientState='再次访问，需向源站取内容';s.observation='上一条缓存命中的访问已结束；现在跟随另一条需要回源的请求。';}),
        flow('inB','普通请求',.04,.22,s=>{s.nodes.B='缓存未命中，按规则回源';},'normal'),
        flow('outB','回源请求',.24,.44,s=>{s.originState='收到 B 的回源请求';s.observation='源站收到请求后，才生成响应。';},'normal'),
        flow('back','源站响应',.46,.66,s=>{s.nodes.B='已取得源站内容';},'normal'),
        flow('reply','返回内容',.68,.9,s=>{s.clientState='已收到网站内容';s.observation='回源是正常代理功能；接下来观察它怎样被滥用。';},'normal')],9),
      step(1,'进入攻击情境','攻击者控制站点配置，不控制 CDN 服务器','现在切换到第三方目标情境：攻击者能注册 CDN 服务，并为自己的站点设置回源目标。目标 V 属于其他人。','这是新的情境，前一幕的普通请求已经结束；尚未产生攻击流量。',['client','origin'],[
        op(0,s=>{attack(s);s.rule='lesson.example → 尚待配置';s.evidenceTitle='论文威胁模型';s.evidence='可以正常发请求、注册 CDN 服务。\n无需入侵 CDN，也无需伪造源 IP。';s.observation='只有配置权限，还没有向目标发送正文。';})]),
      step(1,'配置与可达性','为什么自己的站点能指向别人的服务器？','本例缺少充分的源站归属核验，因此第三方 V 能被接受为回源目标。目标 TCP 端口还必须被允许、能够建立连接。','归属验证不足是这条第三方回源路径的前提；已有 CDN 网站使用另一种入口，见下方分支。',['client','A','B','C','origin'],[
        op(0,s=>{s.rule='lesson.example → V（配置待生效）';s.evidenceTitle='回源配置的边界';s.evidence='客户配置权 ≠ 拥有目标。\n目标地址、TCP 端口、每跳站点身份仍需被接受。';}),
        op(.45,s=>{s.rule='lesson.example → 第三方 V（被平台接受）';s.conditions+=' · 目标 TCP 端口允许且可达';s.originState='CDN 能连接这个 TCP 服务';s.observation='规则被接受之后，CDN 才可能向 V 发起连接。';})]),
      step(1,'请求必须回源','让有效请求继续走到目标，而不是停在缓存','攻击请求也要对应平台接受的站点。本例选择需要回源的内容，因此各入口收到请求后会向同一个 V 转发。','缓存命中、端口阻断或请求被边缘拒绝，都可能截断这条路径。',['A','B','C','origin'],[
        op(0,s=>{s.conditions+=' · 有效请求 · 本次内容需回源';s.nodes={A:'有效站点；本次需回源',B:'有效站点；本次需回源',C:'有效站点；本次需回源'};s.evidence='多个可用入口 → 同一个回源目标 V。\n缓存规则、请求格式和访问限制仍然适用。';s.observation='能触发回源只是入口条件，还需要安排到达时间。';})]),
      step(2,'测量完整路径','先知道“从发送到目标收到”需要多久','用小请求的往返测量估计完整单程路径时间。标签在应答回到发送端后出现；源站处理时间、路径不对称和网络变化都会影响估计。','不是只测客户端到 CDN 的延迟；本例数字为教学示意。',['A','B','C'],[
        op(0,s=>{s.evidenceTitle='时间安排的依据';s.evidence='复用已有连接测请求往返；处理时间很小时，单程约为往返的一半。\n需要估计攻击端 → CDN → 目标的完整路径。';s.clock='测量阶段 · 示意时间';}),
        ...edges.flatMap((node,i)=>{const start=.04+i*.08,half=[.27,.18,.09][i];return [flow('in'+node,'测量',start,start+half*.4,()=>{},'measure'),flow('out'+node,'测量',start+half*.4,start+half,()=>{},'measure'),flow('back'+node,'应答',start+half,start+half*1.6,()=>{},'measure'),flow('reply'+node,'应答',start+half*1.6,start+half*2,s=>{s.measured.push(node);s.delays[node]=[300,200,100][i]+' ms';s.nodes[node]='应答已返回，取得延迟估计';},'measure')];}),
        op(.82,s=>{s.observation='三条路径延迟不同，提供了安排发送时刻的空间。';})],9),
      step(2,'筛选稳定路径','重复测量，保留到达时间相对稳定的路径','A、B、C 的延迟在本例中相对稳定。另一个候选入口波动过大，不进入后续示例。网络抖动越大，请求越难聚成窄脉冲。','只有可用入口多、时间可预测，且最终压力足够大，才有机会影响目标。',['A','B','C'],[
        op(0,s=>{measured(s);s.nodes={A:'已筛选稳定路径',B:'已筛选稳定路径',C:'已筛选稳定路径'};s.evidence='A：300 ms；B：200 ms；C：100 ms。\n备选 D：多次测量差异很大 → 排除。';s.observation='保留这些标签，下一幕从已知延迟推导发送时刻。';})]),
      step(3,'安排发送','想在 300 ms 到达，就先发慢路、后发快路','从 A 的 300 ms 开始推：A 在 0 ms 发送；B 晚 100 ms 发送；C 晚 200 ms 发送。三个预计到达时刻因此相同。','同一个发送端可以依次发送；分布式的是 CDN 转发入口。',['client','A','B','C'],[
        op(0,s=>{resetContent(s,'basic');s.clock='下一步：从网络示意时刻 0 ms 开始';s.evidenceTitle='由路径时间推导发送计划';s.evidence='A：0 + 300 = 300 ms\nB：100 + 200 = 300 ms\nC：200 + 100 = 300 ms';s.observation='先有测量结果，再有发送计划；还没有发送这批正文。';})]),
      step(3,'依次发出','同一批内容，发送分散，到达集中','跟随 Q1、Q2、Q3：它们先后从左侧发出，分别经过三个 CDN 入口，然后在目标侧相遇。下方柱子在实际发送或收到时才出现。','示意图每格 50 ms、每张橙卡 1 份正文；图中没有生成额外正文。',['client','A','B','C','origin'],[
        op(0,s=>{s.clock='0 → 300 ms（网络示意时间）';s.observation='观察本批正文从发送、经过 CDN 到抵达目标的先后顺序。';}),
        ...body('Q1','A',.04,.256,.58,0,6),...body('Q2','B',.22,.364,.58,2,6),...body('Q3','C',.4,.472,.58,4,6),
        op(.65,s=>{s.originState='同一窗口收到 3 份正文';s.observation='左侧分开发出 3 份，右侧在一个窗口收到 3 份。';})],10),
      step(3,'观察接收峰','形成脉冲，还要看目标是否承受得住','现在可以看到发送端的三根分散柱子，以及接收端叠在一起的一根高柱。天然延迟差能积累的内容仍然有限。','基础方案先说明时间聚焦；下一幕开始一轮新实验，扩大可积累的内容。',['origin'],[
        op(0,s=>{s.clock='本批已结束 · 300 ms 到达';s.evidence='正文总量：已送出 3 份 = 目标已收 3 份。\n是否造成拒绝服务，还取决于目标瓶颈。';s.observation='可以借助等待机制，让更多正文先留在 CDN，随后集中转发。';})]),
      step(4,'新的暂存实验','增加一个具体条件：节点会保留未完成的请求体','清空上一轮内容，开始新的暂存示例。每个节点接收两份正文，但请求尚未补齐，因此暂不向目标转发。','主线选用支持请求体暂存的 CDN 行为；不完整请求头与请求体的适用范围不同。',['A','B','C'],[
        op(0,s=>{resetContent(s,'pending');s.holding=true;s.clock='新一轮 · 准备阶段（时间压缩）';s.conditions+=' · 支持本例请求体暂存';s.nodes={A:'请求未完整；暂存托盘为空',B:'请求未完整；暂存托盘为空',C:'请求未完整；暂存托盘为空'};s.originState='等待回源，尚未收到本批正文';s.evidenceTitle='本例新增的实现条件';s.evidence='节点保留不完整正文，补齐后才转发。\n大小、转发阈值及超时约束积累时间。';s.observation='内容缓存用于回答访问；这里的暂存用于等待请求完整。';})]),
      step(4,'慢慢暂存','攻击端慢慢送入，CDN 托盘逐份增加','六张卡片逐一进入三个节点的托盘。只有卡片到达后才增加暂存数量。目标端的接收柱仍为零。','准备时间经过压缩；这六份是同一批正文，不是额外生成的流量。',['client','A','B','C'],[
        ...Array.from({length:6},(_,i)=>body('D'+(i+1),edges[i%3],.04+i*.12,.13+i*.12,0,i,7,true)).flat(),
        op(.82,s=>{s.observation='已送出 6 份，CDN 暂存 6 份，目标尚未收到这批正文。';})],11),
      step(4,'暂存的边界','等待窗口有边界，不能无限积累','每个托盘现在都有两份正文，并标有“缺尾”。到转发阈值可能提前转发，超过超时或大小限制则可能失败。','本例只在允许的等待窗口内补齐；需要重新积累才能形成下一轮。',['A','B','C'],[
        op(0,s=>{s.clock='暂停观察 · 本轮仍在允许窗口内';s.evidence='节点 A／B／C：各暂存 2 份正文，尚缺完成标记。\n释放前提：未超过大小、转发阈值和超时限制。';s.observation='发送端已经付出时间上传正文，目标暂时看不到这部分内容。';})]),
      step(4,'补齐并释放','补齐小标记，触发此前正文集中转发','先补齐慢路径，再补齐快路径。标记到达对应节点之后，该节点才从托盘向目标转发原有正文。','空心“补齐”卡表示消息边界，不计入正文份数；橙色正文总量保持 6 份。',['client','A','B','C','origin'],[
        op(0,s=>{s.clock='释放阶段 · 细看消息先后';s.evidence='完成标记到达 CDN → 原有正文开始回源。\n仍按路径延迟安排补齐时刻。';}),
        ...release(['D1','D4'],'A',.04,.256,.58),...release(['D2','D5'],'B',.22,.364,.58),...release(['D3','D6'],'C',.4,.472,.58),
        op(.7,s=>{s.originState='同一窗口收到 6 份正文';s.observation='三个托盘都已释放：途中／暂存归零，目标收到六份。';})],10),
      step(4,'正文守恒','同样六份内容，接收端承受更高的瞬时压力','对照两行柱子：六份正文分散上传，却集中在一个窗口到达。暂存扩大了准备时间，而非凭空扩大正文总量。','三份逻辑请求各携带两份正文；图中份数不是 HTTP 请求数，也不是实际数据包数。',['origin'],[
        op(0,s=>{s.clock='准备与释放已完成';s.evidence='已送出 6 = 途中或暂存 0 + 目标已收 6。\n每格为等长教学时间窗，播放秒数不是实际等待秒数。';s.observation='下一幕保留这六份已到达的正文，再加入目标容量和正常用户。';})]),
      step(5,'链路容量','高峰遇上有限承载，正常请求才会受阻','本例一个窗口可处理 4 份内容。六份攻击正文先到，再到一份正常请求；观察是否超过这一窗口的承载。也可切换到容量足够的目标。','排队和业务失败以容量不足为条件；产生脉冲本身不保证拒绝服务。',['origin','user'],[
        op(0,s=>{s.impact='link';s.visible.push('user');s.normalArrived=false;s.normalDone=false;s.evidenceTitle='容量模型 · 教学示意';s.evidence='本窗先到 6 份正文，再来 1 份正常请求。\n每窗 4 份：有积压；每窗 8 份：可容纳。';s.observation='先让绿色正常请求到达目标，再检查它的处境。';}),
        flow('user','正常请求',.12,.5,s=>{s.normalArrived=true;s.observation='绿色请求已到达：比较总负载与该窗容量。';},'normal'),
        flow('userBack','正常响应',.62,.86,s=>{s.normalDone=true;},'normal')],9),
      step(5,'应用资源','应用资源耗尽，影响还可能持续到脉冲之后','现在切换到应用资源瓶颈的独立对照。资源足够时可以完成请求；不足时，应用可能因内存等资源耗尽而中断。','论文的网站实验中 Apache 被 OOM 终止；这是特定配置下的实测，并非所有目标的必然结局。',['origin','user'],[
        op(0,s=>{s.impact='memory';s.failed=false;s.normalArrived=false;s.normalDone=false;s.originState='应用正在接收集中到达的内容';s.evidenceTitle='另一类瓶颈 · 应用资源';s.evidence='本动画用容量对照说明因果，不模拟真实内存分配。\n论文实测网站：512 MB 内存；Apache 因 OOM 被终止。';s.observation='先观察资源是否足够，再显示应用处理结果。';}),
        op(.42,s=>{s.failed=true;}),flow('user','正常请求',.5,.72,s=>{s.normalArrived=true;},'normal'),flow('userBack','正常响应',.78,.94,s=>{s.normalDone=true;},'normal')],9),
      step(5,'周期与实验','下一次脉冲仍需重新准备，论文结果也有具体条件','保留本轮结果：再次攻击要重新积累并安排释放。缓存、超时、路径抖动和目标容量限制效果；低平均速率也不意味着无法检测。','示意图不套用论文的千倍数字。可回看任一步，或切换下面的机制分支。',['client','origin'],[
        op(0,s=>{s.clock='本轮结束 · 再积累 → 再补齐 → 再脉冲';s.evidenceTitle='论文 §5 · 独立实验结果';s.evidence='64 个节点；1800 秒积累。\n攻击端平均 72.82 KB/s → 目标端峰值 108.58 MB/s（1526.9 倍）。';s.observation='TCP DNS 区域传送与网站是实测；SSH、SMTP 是讨论的潜在目标。正文被集中到达，恢复时间取决于具体服务。';})],9),
    ]},
    existing:{label:'已有 CDN 网站',base:attackBase,steps:[
      step(0,'已有合法路径','另一种入口：目标本来就在 CDN 后面','本段切换到目标网站已经部署 CDN 的情境。访问其有效域名，就能使用已有回源规则；不要求攻击者拥有目标源站。','源站归属验证可阻止把无关目标配为回源地址，但不能消除已有网站的全部聚焦风险。',['client','B','origin'],[
        op(0,s=>{s.scope='另一情境 · 已有 CDN 网站';s.rule='目标网站 victim.example → 它自己的源站 V';s.conditions='公开站点可正常访问 · 有效回源路径 · 本次需回源';s.originState='目标网站自己的源站';s.evidenceTitle='与第三方回源配置的区别';s.evidence='已有合法站点映射，可通过其有效域名请求。\n访问受 CDN 保护的网站时，不一定知道源站 IP。';s.observation='仍需足够稳定的路径和足够大的汇聚压力。';})]),
      step(0,'沿合法路径回源','请求仍然必须被接受并真正回源','跟随请求从正常站点入口到达目标。缓存命中和边缘过滤仍可阻止这次回源；后面的聚焦与暂存也各有实现条件。','DNS-holdon 额外需要控制相关权威 DNS；普通访问网站不自动获得这一能力。',['B','origin'],[
        op(0,s=>{s.clock='已有站点 · 沿合法路径回源';}),...body('V1','B',.08,.36,.76,0,7),op(.8,s=>{s.originState='收到已有站点路径的请求';s.observation='这条入口无需新增恶意回源绑定；其他攻击条件仍需成立。';})]),
    ]},
    cascade:{label:'CDN 级联',base:attackBase,steps:[
      step(0,'级联的额外条件','把路径接长，每一层都必须接受下一跳','中间展开第二层 CDN。前一层转发的站点身份、回源规则和目标端口都要被下一层接受；增加的路径需要重新测量。','级联延长等待空间，也可能带来更多抖动。论文当时 Cloudflare 只能放在链尾。',['A','B','C','cascade'],[
        op(0,s=>{s.extra='cascade';s.visible=['inA','inB','inC','cascade'];s.conditions+=' · 各层可级联、站点身份被接受';s.rule='lesson.example → 第一层 CDN → 第二层 CDN → V';s.delays={A:'需重测',B:'需重测',C:'需重测'};s.evidenceTitle='CDN-Cascading Convex';s.evidence='增加路径长度与延迟分布范围。\n新的路径仍需足够稳定，才能安排同时到达。';s.observation='额外服务器是另一层代理，不是新生成的请求。';})]),
      step(0,'沿级联路径传递','一份内容先到下一层，再继续向目标转发','先跟随 Q1 进入 A，再到第二层 CDN，最后到达 V。每次转发都发生在上一跳收到之后。','这段展示额外路径；完整聚焦仍需使用重新测得的时延安排多条路径。',['client','A','cascade','origin'],[
        op(0,s=>{s.clock='级联示例 · 沿两层 CDN 逐跳转发';}),op(.06,s=>send(s,'Q1','A',0)),flow('inA','Q1',.06,.28,s=>{s.units.Q1.place='out';},'body'),flow('cascadeA','Q1',.28,.55,()=>{},'body'),flow('cascadeOut','Q1',.55,.82,s=>receive(s,'Q1',7),'body'),op(.86,s=>{s.originState='经两层 CDN 收到同一份正文';s.observation='总量仍然只有一份；路径时间改变后要重新安排发送。';})],9),
    ]},
    dns:{label:'DNS 等待',base:attackBase,steps:[
      step(0,'解析等待的条件','让 CDN 等 DNS，应答时刻成为另一个控制点','本例把回源域名交给攻击者控制的权威 DNS。节点必须实际发起解析，且能够分别控制各节点的等待。','共享解析、提前解析、缓存和总解析超时都会限制效果；论文仅 Akamai、Azure 适用。',['dns','A','B','C'],[
        op(0,s=>{s.extra='dns';s.visible.push('dns');s.holding=true;s.conditions+=' · 控制权威 DNS · 独立解析 · 缓存已允许重新查询';s.rule='lesson.example → 攻击者控制的回源域名 → V';s.clock='独立示例 · 等待 DNS';s.evidenceTitle='DNS-holdon 的额外前提';s.evidence='解析确实发生；各节点等待可分别控制。\nTTL 行为影响下一轮，CNAME 链仍受总解析超时限制。';s.observation='先收到 HTTP 请求，节点才开始等待相关解析。';})]),
      step(0,'先收到请求再等待','请求先进入 CDN，解析尚未完成就不能继续回源','三个请求陆续到达节点，随后发出 DNS 查询。节点等待时，目标尚未收到这些正文。','等待 DNS 的请求不是已经到达目标的流量。',['A','B','C','dns'],[
        ...edges.flatMap((node,i)=>[...body('N'+(i+1),node,.04+i*.12,.15+i*.12,0,0,7,true),flow('query'+node,'DNS 查询',.17+i*.12,.31+i*.12,s=>{s.nodes[node]='请求已到，等待解析地址';s.dnsState='已收查询；等待答复';},'control')]),op(.76,s=>{s.observation='CDN 有三份等待转发的正文；目标接收仍为零。';})],9),
      step(0,'答复后才转发','安排 DNS 应答，释放已经等待的请求','DNS 回答目标地址后，节点才继续回源。这里分别安排应答与后续路径，使同一批正文集中到达。','答复必须赶在解析超时前；下一轮还要满足重新查询与缓存条件。',['dns','A','B','C','origin'],[
        op(0,s=>{s.dnsState='依次答复目标地址 V';}),...edges.flatMap((node,i)=>[flow('dns'+node,'地址 V',.06+i*.12,.2+i*.12,s=>{s.units['N'+(i+1)].place='out';s.completed.push(node);s.nodes[node]='已获地址 V，继续转发';if(s.completed.length===3)s.dnsState='三个节点均已取得地址 V';},'control'),flow('out'+node,'N'+(i+1),.2+i*.12,.78,s=>receive(s,'N'+(i+1),7),'body')]),op(.84,s=>{s.originState='收到等待解析后的三份正文';s.observation='控制解析等待扩大准备窗口，并未生成新的正文。';})],10),
    ]},
    fragments:{label:'IP 分片扩展',base:attackBase,steps:[
      step(0,'重组等待','另一层等待：IP 分片还未重组完整','本段下钻到网络层。先让部分分片到达每个节点，暂不补齐最后一片；这里用一份内容表示一组待重组的数据。','需要链路接收分片，并在重组超时前补齐；随后仍要满足 TCP、HTTP 与回源条件。',['A','B','C'],[
        op(0,s=>{s.holding=true;s.clock='扩展探索 · IP 重组窗口';s.conditions+=' · 分片可达 · 重组未超时';s.evidenceTitle='论文 §4.5 的扩展探索';s.evidence='重组等待可增加准备时间。\n本文未给出与四个主方案同等的完整业务效果评估。';s.observation='TCP 层分段也被提为可进一步研究的方向。';}),
        ...edges.flatMap((node,i)=>body('F'+(i+1),node,.05+i*.15,.18+i*.15,0,0,7,true)),op(.75,s=>{s.nodes={A:'待重组，缺一片',B:'待重组，缺一片',C:'待重组，缺一片'};})],9),
      step(0,'补齐后继续','末片到达后重组，后续流程才能继续','跟随末片先到各节点，再观察完整内容继续向目标传递。它仍受每层协议和平台限制。','分片重组与 HTTP 请求暂存发生在不同层；这里展示扩展机制，不套用请求暂存实验倍数。',['client','A','B','C','origin'],[
        ...release(['F1'],'A',.04,.256,.58,'末片'),...release(['F2'],'B',.22,.364,.58,'末片'),...release(['F3'],'C',.4,.472,.58,'末片'),op(.75,s=>{s.originState='收到完成重组后转发的内容';s.observation='从网络层到应用层的约束均仍存在，不能无限等待。';})],10),
    ]},
  };
  Object.values(tracks).forEach(track=>{let time=0;track.steps.forEach(item=>{item.events.sort((a,b)=>a.at-b.at);item.start=time;time+=item.duration;item.end=time;});track.total=time;});
  function stateAt(name,index,progress){const track=tracks[name],state=track.base();for(let i=0;i<=index;i++)for(const event of track.steps[i].events)if(i<index||progress>=event.at)event.apply(state);return state;}
  function packetsAt(name,index,progress){return tracks[name].steps[index].events.filter(event=>event.route&&progress>=event.start&&progress<event.end).map(event=>({...event,progress:clamp((progress-event.start)/(event.end-event.start))}));}
  function pointOnRoute(name,progress){const points=routes[name],lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));let distance=clamp(progress)*lengths.reduce((a,b)=>a+b,0);for(let i=0;i<lengths.length;i++){if(distance<=lengths[i]||i===lengths.length-1)return points[i].map((n,j)=>n+(points[i+1][j]-n)*distance/lengths[i]);distance-=lengths[i];}}
  function counts(s){const units=Object.values(s.units),received=units.filter(unit=>unit.place==='received').length;return {sent:units.length,pending:units.length-received,received};}
  function outcome(s,capacity=4){const load=counts(s).received+(s.normalArrived?1:0),overloaded=load>capacity;return {load,overloaded,failed:s.impact==='memory'&&s.failed&&overloaded,waiting:s.normalArrived&&overloaded};}
  if(typeof module!=='undefined')module.exports={tracks,chapters,routes,stateAt,packetsAt,pointOnRoute,counts,outcome};
  if(typeof document==='undefined')return;
  const dialog=document.getElementById('cdn-convex-demo'),trigger=document.querySelector('[data-cdn-convex-open]');
  if(!dialog||!trigger)return;
  const $=name=>dialog.querySelector('[data-cv-'+name+']');
  const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const format=value=>String(Math.floor(value/60)).padStart(2,'0')+':'+String(Math.floor(value%60)).padStart(2,'0');
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  $('chapters').innerHTML=chapters.map((label,i)=>'<button type="button" data-cv-act="'+i+'">'+(i+1)+' '+label+'</button>').join('');
  $('tracks').innerHTML=Object.entries(tracks).map(([name,track])=>'<button type="button" data-cv-track="'+name+'">'+track.label+'</button>').join('');
  let trackName='main',time=0,mainBookmark=0,playing=false,manual=true,speed=1,capacity=4,frame=null,lastStamp=null,renderedStep='',scrubbing=false,scrubWasPlaying=false;
  function current(){const track=tracks[trackName],found=track.steps.findIndex(item=>time<item.end),index=found<0?track.steps.length-1:found;return {track,index,item:track.steps[index],progress:clamp((time-track.steps[index].start)/track.steps[index].duration)};}
  function chart(s){
    const output=[];for(const [row,bins] of [[0,s.sentBins],[1,s.receivedBins]]){const bottom=row?124:61;output.push('<text x="15" y="'+(bottom-20)+'" class="cv-chart-label">'+(row?'目标接收':'攻击端发送')+'</text><path d="M135 '+bottom+'H1080" stroke="#dce6ed"/>');
      bins.forEach((value,i)=>{const x=154+i*115;output.push('<path d="M'+x+' '+(bottom-45)+'V'+bottom+'" stroke="#eef2f6"/>');if(value)output.push('<rect x="'+x+'" y="'+(bottom-value*6)+'" width="54" height="'+value*6+'" rx="2" fill="'+(row?'#7e64a6':'#c78b4b')+'"/><text x="'+(x+27)+'" y="'+(bottom-value*6-4)+'" text-anchor="middle">'+value+'</text>');if(row)output.push('<text x="'+(x+27)+'" y="146" text-anchor="middle">'+(s.chart==='basic'?i*50+' ms':i===7?'释放窗':'准备 '+(i+1))+'</text>');});
      if(row&&s.impact){const y=bottom-capacity*6;output.push('<path d="M135 '+y+'H1080" stroke="#b76768" stroke-dasharray="5 4"/><text x="17" y="'+(bottom+5)+'" class="cv-limit-label">容量 '+capacity+' 份／窗</text>');}}
    return output.join('');
  }
  function render(){
    const {track,index,item,progress}=current(),state=stateAt(trackName,index,progress),total=counts(state),result=outcome(state,capacity),key=trackName+':'+index;
    if(renderedStep!==key){
      $('counter').textContent=(trackName==='main'?'第 '+(item.act+1)+' 幕 / 6':track.label)+' · 动作 '+(index+1)+' / '+track.steps.length;
      $('title').textContent=item.title;$('description').textContent=item.description;$('caption').textContent=item.caption;
      dialog.querySelectorAll('[data-cv-act]').forEach(button=>{if(trackName==='main'&&Number(button.dataset.cvAct)===item.act)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
      dialog.querySelectorAll('[data-cv-track]').forEach(button=>{if(button.dataset.cvTrack===trackName)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');button.textContent=button.dataset.cvTrack==='main'&&trackName!=='main'?'← 返回主线（保留进度）':tracks[button.dataset.cvTrack].label;});
      dialog.querySelectorAll('[data-cv-node]').forEach(node=>node.classList.toggle('is-focus',item.focus.includes(node.dataset.cvNode)));
      renderedStep=key;
    }
    for(const name of ['scope','conditions','rule','clock','client','client-state','origin-name','map-note','evidence-title','evidence','observation','dns-state']){const property=name.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase());$(name).textContent=state[property];}
    let originText=state.originState;
    if(state.impact&&total.received){originText=result.failed?'应用因资源不足中断':result.overloaded?'本窗负载超过容量，出现积压':'容量足够，可处理本窗负载';}
    $('origin-state').textContent=originText;$('capacity').textContent=state.impact?'本窗 '+result.load+' 份；容量 '+capacity+' 份':state.chart?'本批已收到 '+total.received+' 份正文':'按规则接收回源请求';
    $('user-state').textContent=result.failed?'服务尚未恢复':result.waiting?'正常请求等待／失败':state.normalDone?'正常响应已返回':state.normalArrived?'请求可被处理':'稍后观察正常业务';
    $('queue').innerHTML=state.impact?'<text x="878" y="106" class="cv-tiny">本窗</text>'+Array.from({length:result.load},(_,i)=>'<rect x="'+(913+i*21)+'" y="94" width="17" height="15" rx="3" fill="'+(i===total.received?'#dbf0e5':'#fff0db')+'" stroke="'+(i>=capacity?'#b94d52':i===total.received?'#43846a':'#bd793c')+'" stroke-width="'+(i>=capacity?2:1)+'"/>').join(''):'';
    const origin=dialog.querySelector('[data-cv-node="origin"]');origin.classList.toggle('is-danger',!!state.impact&&result.overloaded);origin.classList.toggle('is-safe',!!state.impact&&!result.overloaded);
    for(const [i,node] of edges.entries()){
      $('delay="'+node+'"').textContent=state.delays[node];
      const held=Object.values(state.units).filter(unit=>unit.node===node&&unit.place==='held');
      const nodeUnits=Object.values(state.units).filter(unit=>unit.node===node),forwarded=nodeUnits.length&&nodeUnits.every(unit=>unit.place==='received');
      const ready=forwarded?'本批已转发完毕':trackName==='dns'?'已获地址 V，继续转发':trackName==='fragments'?'重组完成，继续处理':'本批已完整，向目标转发';
      $('node-state="'+node+'"').textContent=held.length?'已暂存 '+held.length+' 份；'+(trackName==='dns'?'等待解析':trackName==='fragments'?'等待重组':'请求缺尾'):state.completed.includes(node)?ready:state.nodes[node];
      $('tray="'+node+'"').innerHTML=held.map((_,j)=>'<rect class="cv-tray-box" x="'+(415+j*35)+'" y="'+(69+i*115)+'" width="28" height="15" rx="3"/>').join('')+(state.holding?'<text class="cv-tray-label" x="495" y="'+(80+i*115)+'">'+(held.length?'暂存 '+held.length+' 份':'托盘为空')+'</text>':'');
    }
    dialog.querySelectorAll('[data-cv-node]').forEach(node=>{const name=node.dataset.cvNode;node.classList.toggle('is-muted',name==='dns'||name==='cascade'?state.extra!==name:name==='client'?false:name==='user'?!state.impact:name==='origin'?!state.visible.some(wire=>wire.startsWith('out')||wire==='cascade'):!state.visible.some(wire=>wire.includes(name)));});
    dialog.querySelectorAll('[data-cv-wire]').forEach(wire=>wire.classList.toggle('is-muted',!state.visible.includes(wire.dataset.cvWire)));
    $('counts').hidden=!state.chart&&total.sent===0;$('sent').textContent=total.sent;$('pending').textContent=total.pending;$('received').textContent=total.received;
    $('chart-panel').hidden=!state.chart;$('chart-note').textContent=state.chart==='basic'?'每格 50 ms · 每份等量 · 教学示意':'每格为等长示意窗 · 准备阶段压缩 · 非实测';$('chart').innerHTML=state.chart?chart(state):'';
    $('capacity-control').hidden=!state.impact;
    dialog.querySelectorAll('[data-cv-load]').forEach(button=>button.setAttribute('aria-pressed',String((button.dataset.cvLoad==='limited'?4:8)===capacity)));
    const packets=[];
    for(const packet of packetsAt(trackName,index,progress)){
      if(packet.route==='userBack'&&result.overloaded)continue;
      const group=packet.kind==='body'&&packets.find(other=>other.route===packet.route&&other.start===packet.start&&other.end===packet.end);
      if(group){group.count++;group.text=group.count+' 份正文';group.offset=0;}else packets.push({...packet,count:1});
    }
    $('packets').innerHTML=packets.map(packet=>{const point=pointOnRoute(packet.route,packet.progress),width=packet.text.length>3?80:54;point[1]+=packet.offset;return '<g class="cv-packet '+(packet.kind==='body'?'is-body':'')+'" style="color:'+colors[packet.kind]+'" transform="translate('+point.join(' ')+')"><rect x="'+(-width/2)+'" y="-13" width="'+width+'" height="26" rx="5"/><text text-anchor="middle" y="4">'+escape(packet.text)+'</text></g>';}).join('');
    $('map-description').textContent=item.description+'。'+originText+'。已送出 '+total.sent+' 份，途中或暂存 '+total.pending+' 份，目标已收 '+total.received+' 份。';
    $('time').textContent=format(time);$('total').textContent=format(track.total);$('scrubber').value=String(time/track.total*1000);$('scrubber').setAttribute('aria-valuetext',item.label+'，'+format(time));
    $('play').textContent=playing?'暂停':manual?(time>=item.end-.002?'重放本步':time>item.start+.002?'继续本步':'播放本步'):time>=track.total?'重播本段':'继续';$('prev').disabled=index===0;$('next').disabled=index===track.steps.length-1;
  }
  function stop(){playing=false;if(frame!==null)cancelAnimationFrame(frame);frame=null;lastStamp=null;}
  function tick(stamp){if(!playing||!dialog.open)return;const {track,item}=current(),limit=manual?item.end-.001:track.total;if(lastStamp!==null)time=Math.min(limit,time+Math.min(.1,(stamp-lastStamp)/1000)*speed);lastStamp=stamp;if(time>=limit)stop();render();if(playing)frame=requestAnimationFrame(tick);}
  function play(){if(playing)return;const {track,item}=current();if(reducedMotion.matches){time=item.end-.001;render();return;}if(manual&&time>=item.end-.002)time=item.start;if(!manual&&time>=track.total)time=0;playing=true;lastStamp=null;render();frame=requestAnimationFrame(tick);}
  function seek(value,resume=false){stop();time=Math.max(0,Math.min(tracks[trackName].total,value));render();if(resume)play();}
  function goTo(index){seek(tracks[trackName].steps[index].start,true);dialog.querySelector('.cv-body').scrollTo({top:0,behavior:reducedMotion.matches?'instant':'smooth'});}
  function selectTrack(name){if(name===trackName)return;stop();if(trackName==='main')mainBookmark=time;trackName=name;seek(name==='main'?mainBookmark:0);dialog.querySelector('.cv-body').scrollTop=0;}
  trigger.addEventListener('click',()=>{dialog.showModal();document.body.classList.add('cv-demo-open');trackName='main';time=0;mainBookmark=0;capacity=4;renderedStep='';seek(0);dialog.querySelector('.cv-body').scrollTop=0;$('play').focus();});
  $('close').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});dialog.addEventListener('close',()=>{stop();scrubbing=false;scrubWasPlaying=false;document.body.classList.remove('cv-demo-open');trigger.focus();});
  $('play').addEventListener('click',()=>{if(playing){stop();render();}else play();});$('restart').addEventListener('click',()=>seek(0,true));$('prev').addEventListener('click',()=>goTo(Math.max(0,current().index-1)));$('next').addEventListener('click',()=>goTo(Math.min(tracks[trackName].steps.length-1,current().index+1)));
  dialog.querySelectorAll('[data-cv-act]').forEach(button=>button.addEventListener('click',()=>{const act=Number(button.dataset.cvAct);if(trackName!=='main')selectTrack('main');goTo(tracks.main.steps.findIndex(item=>item.act===act));}));
  dialog.querySelectorAll('[data-cv-track]').forEach(button=>button.addEventListener('click',()=>selectTrack(button.dataset.cvTrack)));
  dialog.querySelectorAll('[data-cv-load]').forEach(button=>button.addEventListener('click',()=>{capacity=button.dataset.cvLoad==='limited'?4:8;render();}));
  $('mode').addEventListener('change',()=>{manual=$('mode').value==='manual';stop();render();});$('speed').addEventListener('change',()=>{speed=Number($('speed').value);});
  $('scrubber').addEventListener('input',()=>{if(!scrubbing){scrubWasPlaying=playing;scrubbing=true;}seek(Number($('scrubber').value)/1000*tracks[trackName].total);});$('scrubber').addEventListener('change',()=>{scrubbing=false;if(scrubWasPlaying)play();scrubWasPlaying=false;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();if(dialog.open)render();}});reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches){manual=true;$('mode').value='manual';stop();}if(dialog.open)render();});
})();
