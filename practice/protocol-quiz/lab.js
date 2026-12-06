'use strict';

// 这些题目使用人为简化的场景，避免将模拟结果当作真实网络探测结果。
const topics = [
  { id:'dns', chapter:'第 5 章', name:'DNS 与域名解析', description:'从解析过程、缓存到安全扩展，检查域名解析中的信任与隐私问题。', questions:[
    { title:'递归解析的下一步', scenario:'本地递归解析器没有所需记录，也没有相关缓存。它从根服务器获得了负责 .com 的顶级域服务器的转介。接下来应向谁继续查询？', options:['向 .com 顶级域服务器查询','直接向浏览器查询','向任意网站的 Web 服务器查询','停止查询，因为根服务器没有返回最终 IP 地址'], answer:0, hint:'转介提供了下一层负责该域的服务器信息。', explanation:'在这个简化场景中，解析器继续向 .com 顶级域服务器查询，再根据转介查询相应的权威服务器。实际解析中缓存、转介和配置会影响具体过程。' },
    { title:'缓存命中', scenario:'递归解析器已缓存 example.com 的有效地址记录，其生存时间（TTL）尚未到期。收到相同查询时，通常可以怎么做？', options:['必须每次重新查询根服务器','使用尚未过期的缓存记录作答','永久保留该记录，无需再检查 TTL','把缓存记录变成权威服务器数据'], answer:1, hint:'TTL 与缓存可使用的时间有关。', explanation:'解析器通常可以用未过期的缓存记录回答，减少重复查询。TTL 到期后，解析器一般需要重新获取数据；缓存并不会因此成为权威数据。' },
    { title:'DNSSEC 的作用', scenario:'某域名正确部署了 DNSSEC，用户使用的验证解析器收到了被篡改的已签名解析数据。DNSSEC 验证主要帮助解析器做什么？', options:['隐藏用户查询的域名','验证数据来源及完整性，并发现签名验证失败','保证服务器永远不会宕机','为所有 Web 页面加密'], answer:1, hint:'数字签名和信任链关注数据是否可验证。', explanation:'DNSSEC 通过签名和信任链支持数据来源认证与完整性验证。它本身不负责隐藏查询内容，也不保证服务始终可用。' },
    { title:'加密 DNS 的边界', scenario:'客户端与递归解析器之间使用 DoH。关于它的保护范围，下列哪项最准确？', options:['客户端与该解析器之间的 DNS 通信受到加密保护，解析器仍可能看到查询','整个 DNS 解析链中所有参与方都无法看到域名','只要使用 DoH，返回的结果一定正确','使用 DoH 就不再需要 HTTPS 证书验证'], answer:0, hint:'先看通信加密的两个端点。', explanation:'DoH 保护客户端与所用解析器之间的通信；解析器仍需处理查询。DoH 与 DNSSEC 所解决的问题不同，也不能代替网站的 HTTPS 证书验证。' }
  ]},
  { id:'pki', chapter:'第 6 章', name:'证书与信任链', description:'检查域名、时间、签发关系与信任锚点，理解证书验证是多个条件的组合。', questions:[
    { title:'域名是否匹配', scenario:'用户访问 shop.example.com。证书仍在有效期内，证书链也有效，但证书的域名标识只有 www.example.com。应如何判断？', options:['信任链有效就足够，可以忽略域名','域名不匹配，不能用该证书确认 shop.example.com 的身份','两个域名都有 example.com 后缀，一定匹配','证书链有效时浏览器不需要验证域名'], answer:1, hint:'证书需要覆盖用户实际访问的主机名。', explanation:'证书链有效和域名匹配是不同检查。题目中的证书没有覆盖 shop.example.com，因此不能仅凭它确认该主机的身份。' },
    { title:'证书过期', scenario:'某服务器的证书覆盖正确域名、签名链有效，但验证时已超过证书的有效期。其他条件均正常。通常应如何处理？', options:['正常接受，因为域名正确','检查失败；证书的有效期也是验证条件','把过期证书当成新的信任锚点','只需检查服务器 IP 地址'], answer:1, hint:'证书中的时间范围约束它何时有效。', explanation:'验证通常包括检查证书有效期。证书过期即使域名与签发链正确，仍会导致验证失败；实际部署中也要注意客户端时钟是否正确。' },
    { title:'信任锚点', scenario:'服务器给出叶子证书和中间 CA 证书；签名关系正确，但客户端无法将该链连接到自己信任的根证书或其他信任锚点。通常结果是什么？', options:['只要证书包含公钥就自动信任','证书链无法建立到受信任锚点，验证通常失败','中间 CA 自动成为受信任根','TLS 会跳过全部身份验证'], answer:1, hint:'验证链的终点需要得到客户端信任。', explanation:'签名关系正确并不自动说明链的终点可信。客户端需要依据自己的信任配置，建立一条满足验证要求、通向受信任锚点的证书路径。' },
    { title:'证书透明度', scenario:'某域名持有者希望发现针对自己域名的可疑证书签发。哪种机制适合帮助公开审计证书签发记录？', options:['证书透明度日志','TCP 序列号随机化','DNS 缓存的 TTL','HTTP 内容压缩'], answer:0, hint:'这种机制维护可审计的证书日志。', explanation:'证书透明度通过公开、可审计的日志提高证书签发的可见性。它有助于发现误签发，但日志本身不等于阻止所有错误签发。' }
  ]},
  { id:'tls', chapter:'第 7 章', name:'TLS 与安全连接', description:'通过简化握手场景，认识服务端认证、密钥协商和部署中的安全边界。', questions:[
    { title:'握手中的身份验证', scenario:'浏览器通过 HTTPS 连接网站，服务器发来证书。浏览器完成证书链、域名和有效期等检查的主要目的是什么？', options:['确认服务器的身份与访问的域名相符','确定网页内容永远没有漏洞','隐藏用户的所有网络活动','保证 DNS 服务器不会故障'], answer:0, hint:'区分确认通信对方身份与检查网页内容。', explanation:'证书验证帮助客户端确认服务器身份，并使其能在握手中使用经过认证的公钥信息。它不保证网站本身没有漏洞，也不覆盖所有隐私问题。' },
    { title:'TLS 1.3 握手', scenario:'在通常的 TLS 1.3 证书认证握手中，双方需要协商密钥，并由服务器提供认证材料。以下哪种理解更合适？', options:['客户端和服务器直接把最终会话密钥明文发送给对方','双方通过密钥交换建立共享密钥材料，并结合握手认证建立连接','只要使用 HTTPS 就不需要密钥协商','服务器证书的作用是存储用户密码'], answer:1, hint:'密钥交换与身份认证承担不同但相关的作用。', explanation:'TLS 1.3 通常使用临时密钥交换建立共享密钥材料，再通过握手中的认证机制绑定身份与握手过程。这里省略了具体消息与密钥派生细节。' },
    { title:'版本与降级', scenario:'某服务为了兼容旧客户端仍启用较旧的协议配置。安全评估时，为什么需要关注降级风险？', options:['兼容配置可能让连接使用较弱的协议或算法，具体风险取决于版本和实现','所有版本的 TLS 都提供完全相同的安全性','降级只会改变网页字体','只要使用证书就不可能出现降级问题'], answer:0, hint:'考虑双方最终协商出的版本和密码参数。', explanation:'兼容旧版本可能扩大可协商的配置范围，相关风险取决于协议版本、协商过程及实现。应结合实际支持范围和部署需求评估。' },
    { title:'0-RTT 与重放', scenario:'某应用考虑在 TLS 1.3 的 0-RTT 早期数据中发送一笔会产生实际扣款的请求。最需要关注哪项风险？', options:['早期数据可能被重放，应用需要采取相应保护','早期数据一定会以明文显示给所有人','TLS 会自动保证所有应用请求只执行一次','使用 0-RTT 后不再需要服务器认证'], answer:0, hint:'考虑同一份早期数据被再次发送时，应用可能产生什么后果。', explanation:'TLS 1.3 的 0-RTT 早期数据存在重放风险。对于有副作用的请求，需要在应用或部署层采取适当保护，不能假定协议保证只执行一次。' }
  ]}
];

const storageKey = 'cyber-studio-protocol-completed-v1';
let completed = new Set();
try { const saved = JSON.parse(localStorage.getItem(storageKey) || '[]'); if (Array.isArray(saved)) completed = new Set(saved); } catch (_) { /* 本地存储不可用时仍可作答 */ }
const nav = document.querySelector('#topic-nav');
const content = document.querySelector('#content');
const total = topics.reduce((count, topic) => count + topic.questions.length, 0);
function saveProgress() { try { localStorage.setItem(storageKey, JSON.stringify([...completed])); } catch (_) { /* 无持久化权限时保留本次进度 */ } }
function progress() { const count = topics.reduce((sum,t) => sum + t.questions.filter((_,i) => completed.has(`${t.id}-${i}`)).length,0); document.querySelector('#progress-count').textContent = `${count} / ${total}`; document.querySelector('#progress-bar').style.width = `${count / total * 100}%`; }
function showTopic() {
  const topic = topics.find(item => item.id === location.hash.slice(1)) || topics[0];
  nav.innerHTML = topics.map(item => `<a class="topic-link ${item.id === topic.id ? 'active' : ''}" href="#${item.id}" ${item.id === topic.id ? 'aria-current="page"' : ''}>${item.name}<span>${item.chapter} · ${item.questions.length} 道练习</span></a>`).join('');
  content.innerHTML = `<header class="content-head"><p class="kicker">${topic.chapter} / PROTOCOL EXERCISES</p><h2>${topic.name}</h2><p>${topic.description}</p></header><div class="question-list">${topic.questions.map((q,i) => `<article class="card"><div class="question-heading"><span class="number">${String(i+1).padStart(2,'0')}</span><h3>${q.title}</h3></div><p class="scenario">${q.scenario}</p><form data-question="${i}"><div class="choices">${q.options.map((option,j) => `<label class="choice"><input type="radio" name="q${i}" value="${j}"><span>${option}</span></label>`).join('')}</div><div class="actions"><button class="check" type="submit">检查答案</button><span class="feedback" role="status" aria-live="polite">${completed.has(`${topic.id}-${i}`) ? '已完成，可以重新作答。' : ''}</span></div></form><details><summary>查看提示与解析</summary><p><strong>提示：</strong>${q.hint}</p><p><strong>解析：</strong>${q.explanation}</p></details></article>`).join('')}</div><p class="topic-footer">完成后可以选择其他主题，或<a href="../../index.html">返回首页</a>。</p>`;
  content.querySelectorAll('form').forEach(form => form.addEventListener('submit', event => {
    event.preventDefault(); const index = Number(form.dataset.question); const selected = form.querySelector('input:checked'); const feedback = form.querySelector('.feedback');
    if (!selected) { feedback.textContent = '请先选择一个答案。'; feedback.classList.remove('success'); return; }
    const correct = Number(selected.value) === topic.questions[index].answer;
    feedback.textContent = correct ? '回答正确，可以展开解析了解原因。' : '这个选项不太合适，请再想一想，或查看提示与解析。'; feedback.classList.toggle('success', correct);
    if (correct) { completed.add(`${topic.id}-${index}`); saveProgress(); progress(); }
  }));
  progress();
}
window.addEventListener('hashchange', showTopic);
showTopic();
