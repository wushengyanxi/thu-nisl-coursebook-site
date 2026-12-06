'use strict';
const labs = [
  {id:'design', chapter:'第 1 章', title:'协议解析与安全边界', desc:'同一条不规范输入，两个接收方可能如何解释？', setup:'模拟一个请求同时含有两个不一致的内容长度。分别选择前端和后端的处理方式，观察它们是否对消息边界达成一致。', task:'尝试让前端和后端采用不同规则，再改成一致的严格规则。它们分别有什么影响？', controls:[['front','前端解析方式',[['strict','拒绝冲突长度'],['first','采用第一个长度'],['last','采用最后一个长度']]],['back','后端解析方式',[['strict','拒绝冲突长度'],['first','采用第一个长度'],['last','采用最后一个长度']]]]},
  {id:'tcp', chapter:'第 3 章', title:'TCP 握手与半开连接', desc:'通过消息的收发观察连接状态及半开连接。', setup:'客户端主动建立连接。选择是否让第三次握手的 ACK 到达服务器，逐步观察服务器状态。', task:'比较 ACK 到达与丢失时的状态。为什么大量未完成的连接可能消耗服务器资源？', controls:[['ack','客户端最终 ACK',[['yes','正常到达'],['no','丢失或未发送']]]], steps:true},
  {id:'bgp', chapter:'第 4 章', title:'路由起源验证', desc:'用一条简化 ROA 检查路由宣告，并观察验证结果的含义。', setup:'已配置 ROA：192.0.2.0/24，允许起源 AS 64500，最大前缀长度 /24。选择一条路由宣告，运行模拟验证。', task:'分别观察 Valid、Invalid 和 NotFound。起源验证通过，是否就意味着整条路径可信？', controls:[['route','选择路由宣告',[['valid','192.0.2.0/24，起源 AS 64500'],['asbad','192.0.2.0/24，起源 AS 64501'],['length','192.0.2.0/25，起源 AS 64500'],['unknown','198.51.100.0/24，起源 AS 64501']]]]},
  {id:'dns', chapter:'第 5 章', title:'DNS 逐步解析', desc:'观察缓存和层次化查询如何影响一次域名解析。', setup:'客户端查询 www.example.com 的 A 记录。选择递归解析器的缓存状态，然后逐步推进。', task:'比较缓存命中和未命中时的查询路径。解析完成后，再想一想响应是否经过 DNSSEC 验证。', controls:[['cache','递归解析器的缓存',[['miss','没有可用缓存'],['hit','已有未过期的最终记录']]]], steps:true},
  {id:'pki', chapter:'第 6 章', title:'证书检查实验', desc:'逐项调整模拟证书，观察哪些条件影响验证结果。', setup:'浏览器访问 shop.example.com。模拟证书的签发链连接到受信任根，且签名有效；请分别设置证书域名和有效期。', task:'先构造一张通过检查的证书，再分别制造域名不匹配和过期的情况。', controls:[['host','证书域名标识',[['match','shop.example.com'],['wrong','www.example.com']]],['time','验证时间',[['valid','在有效期内'],['expired','已超过有效期']]],['trust','信任路径',[['yes','可连接到受信任根'],['no','无法连接到受信任根']]]]},
  {id:'tls', chapter:'第 7 章', title:'TLS 1.3 握手演示', desc:'逐步查看一次简化的、使用证书认证的 TLS 1.3 握手。', setup:'客户端连接服务器。选择证书验证结果，逐步查看握手消息与连接状态。', task:'对比证书验证成功与失败时的后续过程。为什么不能只协商出密钥而忽略服务器身份？', controls:[['cert','服务器证书检查',[['valid','验证通过'],['invalid','域名不匹配']]]], steps:true},
  {id:'ids', chapter:'第 9 章', title:'入侵检测与误报', desc:'调整检测器的检出率与误报率，观察低基率下告警的构成。', setup:'假设有 10,000 条事件，其中 100 条为攻击、9,900 条为正常事件。所有数量由固定比例计算并四舍五入，仅用于说明问题。', task:'保持检出率不变，比较不同误报率。为什么少量误报率也可能产生大量误报？', controls:[['tpr','攻击检出率',[['0.9','90%'],['0.8','80%'],['1','100%']]],['fpr','正常事件误报率',[['0.01','1%'],['0.05','5%'],['0.001','0.1%']]]]}
];
const nav = document.querySelector('#lab-nav');
const content = document.querySelector('#content');
let current, step = 0;
function render() {
 current = labs.find(l => l.id === location.hash.slice(1)) || labs[0]; step=0;
 nav.innerHTML = labs.map(l => `<a href="#${l.id}" class="topic-link ${l.id===current.id?'active':''}" ${l.id===current.id?'aria-current="page"':''}>${l.title}<span>${l.chapter}</span></a>`).join('');
 content.innerHTML = `<header class="content-head"><p class="kicker">${current.chapter} / INTERACTIVE LAB</p><h2>${current.title}</h2><p>${current.desc}</p></header><div class="workspace"><article class="card"><h3>实验操作</h3><p>${current.setup}</p><div class="controls">${current.controls.map(([key,label,opts])=>`<label>${label}<select id="${key}">${opts.map(([value,text])=>`<option value="${value}">${text}</option>`).join('')}</select></label>`).join('')}</div><div class="actions"><button class="check" id="run" type="button">${current.steps?'下一步':'运行模拟'}</button><button class="check secondary-action" id="reset" type="button">重置</button></div><div class="result" id="result" role="status" aria-live="polite"></div><p class="note">本页面只在浏览器中模拟，不进行网络访问或真实安全检测。</p></article><aside class="card"><h3>${current.steps?'过程':'观察与思考'}</h3>${current.steps?'<ol class="timeline" id="timeline"></ol>':''}<div class="observation"><p>${current.task}</p>${['dns','pki','tls'].includes(current.id)?`<a class="chapter-ref" href="../protocol-quiz/index.html#${current.id}">继续做本章练习 →</a>`:''}</div></aside></div>`;
 document.querySelectorAll('select').forEach(s=>s.addEventListener('change', reset));
 document.querySelector('#run').addEventListener('click',run); document.querySelector('#reset').addEventListener('click',reset);
 if(current.steps) updateTimeline();
}
function value(id){return document.getElementById(id).value;}
function stepsForLab(){
 if(current.id==='dns') return value('cache')==='hit' ? [ ['发起查询','客户端向递归解析器请求 www.example.com 的 A 记录。'],['缓存命中','解析器找到未过期记录，直接返回示例地址 192.0.2.80。'] ] : [ ['发起查询','客户端向递归解析器请求 www.example.com 的 A 记录。'],['查询根服务器','根服务器返回 .com 顶级域服务器的转介。'],['查询 .com 服务器','顶级域服务器返回 example.com 权威服务器的转介。'],['查询权威服务器','权威服务器返回示例 A 记录 192.0.2.80，解析器可按 TTL 缓存。'],['返回结果','解析器将地址返回给客户端；后续查询可能命中缓存。'] ];
 if(current.id==='tls') return value('cert')==='valid' ? [ ['ClientHello','客户端发送支持的参数及密钥交换信息。'],['ServerHello','服务器选择参数并发送密钥交换信息，双方开始派生握手密钥。'],['服务器认证','服务器发送加密的认证相关消息；客户端检查证书、域名及握手签名。'],['Finished 消息','双方验证握手完整性并完成握手。'],['应用数据','双方使用派生的应用流量密钥保护后续数据。'] ] : [ ['ClientHello','客户端发送支持的参数及密钥交换信息。'],['ServerHello','服务器选择参数并发送密钥交换信息，双方开始派生握手密钥。'],['证书验证失败','客户端发现域名不匹配；按本场景设定，客户端中止握手，不继续发送应用数据。'] ];
 return value('ack')==='yes' ? [['客户端发送 SYN','服务器收到连接请求，回复 SYN-ACK，进入 SYN-RECEIVED。'],['客户端收到 SYN-ACK','客户端发送 ACK，客户端进入 ESTABLISHED。'],['服务器收到 ACK','服务器进入 ESTABLISHED，三次握手完成。']] : [['客户端发送 SYN','服务器收到连接请求，回复 SYN-ACK，进入 SYN-RECEIVED。'],['第三次握手未到达','服务器尚未收到有效 ACK，暂时维持半开连接状态。'],['等待与清理','服务器可按实现重传并在超时后清理状态；具体策略取决于系统。']];
}
function updateTimeline(){ const items=stepsForLab(); document.querySelector('#timeline').innerHTML=items.map(([title,detail],i)=>`<li class="${i<step?'done':''} ${i===step-1?'active':''}"><strong>${i+1}. ${title}</strong>${i<step?detail:'尚未开始'}</li>`).join(''); document.querySelector('#run').disabled=step>=items.length; }
function reset(){ step=0; document.querySelector('#result').innerHTML=''; if(current.steps) updateTimeline(); }
function run(){
 const out=document.querySelector('#result');
 if(current.steps){const items=stepsForLab(); if(step<items.length)step++; updateTimeline(); const [title,detail]=items[step-1]; out.innerHTML=`<strong>${title}</strong>${detail}${step===items.length?'\n\n演示结束，可更改条件后重新观察。':''}`; return;}
 let title='', text='';
 if(current.id==='design'){let f=value('front'),b=value('back'); if(f==='strict'){title='前端拒绝请求';text='前端检测到冲突并拒绝转发，后端不会收到这条请求。严格拒绝能避免此示例中的解析分歧，但也可能拒绝格式不规范的客户端。';} else if(b==='strict'){title='后端拒绝请求';text='前端接受并转发，但后端拒绝冲突长度。两端策略不同，结果依部署和连接处理方式而定。';} else if(f===b){title='两个解析器选择相同长度';text='在这个简化模型中，两端都采用'+(f==='first'?'第一个':'最后一个')+'长度，消息边界一致。但一致地接受有歧义的输入不代表整体系统安全。';} else {title='消息边界出现分歧';text='前端和后端选取了不同的长度，可能将同一字节流拆分为不同请求。实际后果取决于具体实现和部署。';}}
 if(current.id==='bgp'){const v=value('route'); if(v==='valid'){title='Valid';text='该前缀被 ROA 覆盖，前缀长度符合 maxLength，起源 AS 也匹配。通过起源验证不表示 AS 路径已经被验证。';} else if(v==='unknown'){title='NotFound';text='模拟中没有覆盖该前缀的 ROA，因此无法根据这条授权判断其起源是否有效。NotFound 不等于 Invalid。';} else {title='Invalid';text=v==='asbad'?'存在覆盖该前缀的 ROA，但宣告的起源 AS 不在授权范围内。':'该 /25 前缀被 ROA 覆盖，但其长度超过授权的 maxLength /24。';} text+=' 路由器如何使用验证结果还取决于本地策略。';}
 if(current.id==='pki'){const errors=[];if(value('host')==='wrong')errors.push('证书域名与访问域名不匹配');if(value('time')==='expired')errors.push('证书已过期');if(value('trust')==='no')errors.push('无法建立到受信任根的路径'); title=errors.length?'检查未通过':'示例检查通过';text=errors.length?errors.join('；')+'。实际验证还涉及签名、用途、撤销状态和本地策略等。':'本模型中域名、有效期和信任路径均符合设定。真实验证还需检查其他证书约束与本地策略。';}
 if(current.id==='ids'){const tp=Math.round(100*Number(value('tpr'))), fp=Math.round(9900*Number(value('fpr'))), fn=100-tp, tn=9900-fp; title='模拟检测结果';text=`真正报 ${tp} 条，漏报 ${fn} 条。\n误报 ${fp} 条，正确放行 ${tn} 条。\n共 ${tp+fp} 条告警，其中真实攻击约占 ${(100*tp/(tp+fp)).toFixed(1)}%。\n这里只改变比例，不代表真实检测器性能。`;}
 out.innerHTML=`<strong>${title}</strong>${text}`;
}
window.addEventListener('hashchange',render); render();
