'use strict';

(() => {
  const examples = {
    wifi: [
      {
        title: '正常接入：用户设备连接咖啡店的真实 Wi-Fi', duration: 8,
        description: '场景是咖啡店的开放 Wi-Fi。左侧用户设备经绿色真实热点和店铺宽带访问互联网。',
        focus: 'legit', caption: '正常路径：用户设备 → 真实 Wi-Fi → 店铺宽带 → 互联网。',
        message: '用户设备：笔记本或手机\n真实热点：咖啡店的 AP\nSSID：FreeNet\n上网出口：店铺宽带',
        note: '拓扑根据论文图 1 重绘。图标表示设备及控制者；FreeNet 沿用论文中的示例 SSID。',
      },
      {
        title: '攻击者在附近部署同名的假 Wi-Fi', duration: 9,
        description: '红色设备由攻击者控制，也广播 FreeNet。它通过攻击者自己的蜂窝连接上网，与店铺宽带分开。',
        focus: 'evil', attack: true, caption: '两个 Wi-Fi 使用相同 SSID，背后却是不同的设备、控制者和上网出口。',
        message: '真实 Wi-Fi：FreeNet → 店铺宽带\n假 Wi-Fi：FreeNet → 攻击者蜂窝连接\n假 AP 及其上网设备均由攻击者控制',
        note: '论文图 1 展示攻击者自带蜂窝连接的第二类邪恶双胞胎。攻击者无须先控制真实 AP。',
      },
      {
        title: '用户误连假 Wi-Fi，接入点从真实 AP 换成假 AP', duration: 9,
        description: '连接从用户设备移向红色假 AP。用户仍看到 FreeNet，但实际连接的是攻击者部署的设备。',
        focus: 'browser', arrival: 'evil', routes: ['to-evil'], packet: 'Wi-Fi 连接', detail: '选择 FreeNet', attack: true,
        caption: '接入劫持发生在这里：用户连上了攻击者的假 AP，真实 Wi-Fi 不再承载本次通信。',
        message: '终端显示：FreeNet\n本次实际连接：假 AP\n控制者：攻击者\n上网出口随之改为攻击者的蜂窝连接',
        note: '本例假设用户误连开放假热点；不假定所有现代设备都会因同名或更强信号自动切换，不演示破解 WPA 认证。',
      },
      {
        title: '用户数据经过假 AP，再走攻击者的蜂窝网络', duration: 11,
        description: '跟随移动的数据包：用户设备 → 假 Wi-Fi → 蜂窝上网设备 → 互联网。绿色真实 Wi-Fi 已被绕开。',
        focus: 'browser', arrival: 'origin', routes: ['to-evil', 'evil-uplink', 'evil-out'], relays: ['evil', 'cellular'], packet: 'HTTP 请求', detail: '经假 AP 转发', payload: 'GET / HTTP/1.1',
        caption: '假 Wi-Fi 成为流量必经节点；继续转发数据，使用户仍能正常上网。',
        message: '用户设备 → 假 AP → 攻击者蜂窝连接 → 互联网\nGET / HTTP/1.1\n真实 Wi-Fi 未参与这条路径',
        note: '这里展示论文采用的不同网关攻击拓扑。蜂窝上网设备及 AP 可集成在同一设备上，图中分开标出其作用。',
      },
      {
        title: '返回数据也先经过攻击者的设备', duration: 8,
        description: '绿色响应从互联网返回，经蜂窝连接进入假 AP。用户尚未收到，攻击者已经处在响应的必经路径上。',
        focus: 'origin', arrival: 'evil', routes: ['evil-out-back', 'evil-uplink-back'], relays: ['cellular'], packet: '原始 HTTP 响应', detail: 'HTTP 200 OK', payload: 'HTTP 明文正文', response: true,
        caption: '假 AP 同时经过请求和响应；攻击者因此取得中间人位置。',
        message: '互联网 → 蜂窝连接 → 假 AP → 用户设备\nHTTP/1.1 200 OK\n[原始 HTTP 正文]',
        note: 'HTTP 正文为明文，链路上的攻击者可以接触其内容；正确验证证书的 HTTPS 正文受到 TLS 保护。',
      },
      {
        title: '假 AP 可读取、改写经过它的 HTTP 明文', duration: 11,
        description: '看攻击者设备旁的红色标记：响应到达假 AP 后，攻击者可在转发前读取内容或插入额外数据。',
        focus: 'evil', attack: true, caption: '控制接入点使攻击者控制转发路径；HTTP 缺少端到端完整性保护，使正文篡改变得可能。',
        message: '假 AP 收到：[原始 HTTP 正文]\n攻击者插入：[额外内容]\n准备转发：[HTTP 正文 + 插入内容]',
        note: '这是对明文 HTTP 后果的教学推演。论文研究的是攻击拓扑和 SSL/TCP 检测，不将此处的内容篡改作为其实验载荷。',
      },
      {
        title: '被改数据回到用户，终端仍显示 FreeNet', duration: 10,
        description: '红色数据包从假 AP 送回用户设备。Wi-Fi 名称没有变，通信却已经由攻击者的设备中转和改写。',
        focus: 'evil', arrival: 'browser', routes: ['to-evil-back'], packet: '被改 HTTP 响应', detail: '经假 AP 返回', payload: 'HTTP 正文', added: true, attack: true,
        caption: '邪恶双胞胎冒用真实热点的名称，诱使用户连接攻击者设备，将攻击者放到通信路径中。',
        message: '终端显示的 SSID：仍为 FreeNet\n实际接入：攻击者部署的假 AP\n收到的数据：HTTP 正文 + 插入内容',
        note: '同名 SSID 不是热点身份的证明。论文从用户侧检测不同 AP 的网关差异；本动画展示攻击关系，不模拟检测算法。',
      },
    ],
    isp: [
      {
        title: 'ISP 本来就在用户和网站之间', duration: 8,
        description: '用户正常接入网络，不需要连接假热点。请求和响应天然要经过接入运营商；本图跟踪一份 HTTP 页面。',
        focus: 'isp', caption: '与邪恶双胞胎不同，这里无须骗用户改变接入点：运营商已经处在通信路径上。',
        message: '用户 → 接入 ISP → 网站\n网站 → 接入 ISP → 用户\n本例协议：明文 HTTP',
        note: '历史案例依据：Reis 等 NSDI 2008 论文 §2.3 中的 ISP 广告注入观察。这里不是对某家当前运营商的指控。',
      },
      {
        title: '用户的正常 HTTP 请求经过 ISP 到达网站', duration: 10,
        description: '蓝色请求卡从浏览器出发，经 ISP 交给网站。卡片携带的是学习指南请求，运营商先正常转发。',
        focus: 'browser', arrival: 'origin', routes: ['isp-in', 'isp-out'], relays: ['isp'], packet: 'HTTP 请求', detail: 'GET /lesson', payload: 'Host: guide.example',
        caption: 'ISP 将学习指南请求转发给网站。',
        message: 'GET /lesson HTTP/1.1\nHost: guide.example',
        note: '示意图省略具体设备与 TCP 分段，仅标出内容必经的网络位置。',
      },
      {
        title: '网站生成原始页面：只有学习指南', duration: 8,
        description: '右侧保留网站实际发出的正文，作为后面比较的依据。此时页面中还没有外部推广。',
        focus: 'origin', caption: '记住原文：网站只发送学习指南。后面出现的推广内容必须有另外的来源。',
        message: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>网络协议学习指南</h1>',
        note: '这里的简单页面是教学样本，不复刻研究中的具体业务网站。',
      },
      {
        title: '原始响应返回，经过 ISP 的链路设备', duration: 8,
        description: '绿色页面卡把“网络协议学习指南”从网站送到 ISP。内容到达后，才会出现在 ISP 框内。',
        focus: 'origin', arrival: 'isp', routes: ['isp-out-back'], packet: '网站原始响应', detail: 'HTTP 200 OK', payload: '网络协议学习指南', response: true,
        caption: '内容来自网站，修改的机会出现在返回路径中。',
        message: '网站 → ISP\n响应正文：网络协议学习指南\n用户端：尚未收到',
        note: '运营商可以在路径上处理这些明文；HTTPS 的身份认证与完整性保护会改变这一条件。',
      },
      {
        title: 'ISP 在原文中插入外部推广内容', duration: 12,
        description: '只看中间 ISP 框内出现的红色新增行：网站原文被加上推广块。右侧原文不变，便于对照。',
        focus: 'isp', attack: true, caption: '劫持动作发生在这里：运营商擅自在响应中添加了外部推广内容。',
        message: '原文：<h1>网络协议学习指南</h1>\n新增：<aside>外部推广</aside>\n输出：原文 + 额外内容',
        note: '论文实际观察到 NebuAd／FairEagle 等广告相关脚本注入。图中用静态推广块表示可见效果，不复刻注入代码或具体设备部署。',
      },
      {
        title: '用户收到的是“原文 + 新增推广”', duration: 10,
        description: '红色页面卡同时携带学习指南和新增推广，送达后显示在浏览器中；地址栏仍是原网站。',
        focus: 'isp', arrival: 'browser', routes: ['isp-in-back'], packet: '修改后的响应', detail: 'HTTP 200 OK', payload: '网络协议学习指南', added: true, attack: true,
        caption: '浏览器看到的网站地址没变，但收到的 HTTP 内容已经不再等于源站发送的内容。',
        message: 'ISP → 浏览器\n显示：学习指南 + 外部推广\nURL：guide.example/lesson（未变）',
        note: '图中不运行或下载广告脚本。红色推广块只用来呈现内容完整性被破坏的结果。',
      },
      {
        title: '关键问题：通信途中能改动未受保护的 HTTP 内容', duration: 8,
        description: '保留这个对照：右侧是网站原文，左侧是用户收到的页面。ISP 的中间人位置被用于商业内容注入。',
        focus: 'browser', attack: true, caption: 'HTTP 缺少端到端来源认证与完整性保护。正确验证证书的 HTTPS/TLS 可以防止这种直接篡改正文的方式。',
        message: '网站发送的内容 ≠ 用户收到的内容\n改变发生于 ISP 返回路径\n保护方向：HTTPS/TLS 的身份认证与完整性校验',
        note: '该示意不把“存在透明代理”等同于“存在劫持”，也不把历史测量比例作为当今网络的普遍发生率。',
      },
    ],
    transparent: [
      {
        title: '员工没有在浏览器里填写代理地址', duration: 8,
        description: '员工想打开学习指南。浏览器仍按网站的地址发起访问，不主动连接 Squid。',
        focus: 'browser',
        caption: '未配置代理的是员工浏览器；接下来观察企业网关如何介入这次访问。',
        message: '浏览器 Web 代理：未设置\n访问：http://www.origin.example/guide.html\n浏览器选择的目标：203.0.113.80:80（网站）\n默认网关：10.20.0.1',
        note: '默认网关属于正常的网络配置；这里说的“未配置”是没有设置浏览器的 Web 代理地址。',
      },
      {
        title: '企业管理员已在出口网关配置代理', duration: 8,
        description: '管理员设置规则：经过这里的 HTTP 连接先交给 Squid，由 Squid 按企业策略检查访问。',
        focus: 'gate', arrival: 'squid',
        caption: '浏览器未设置代理，网关已经部署代理。这是两个不同位置、不同角色的配置。',
        message: '企业管理员已配置：\n1. Linux：拦截经过网关的 TCP 80 连接\n2. Squid：在本机 3129 端口接收拦截连接\n3. 访问策略：允许访问学习网站',
        note: 'Linux 规则和 Squid 运行在同一台网关上。企业希望无需逐台修改浏览器，也能统一管理经过网关的 HTTP 访问。',
      },
      {
        title: '浏览器本来要连接网站，数据先到网关', duration: 9,
        description: '蓝色连接的目的地址仍是网站 :80。网关只是正常路由上的下一跳。',
        focus: 'browser', arrival: 'gate', routes: ['inlet'], packet: '浏览器发起 TCP 连接', detail: '目的：203.0.113.80:80',
        caption: '灰色虚线标出浏览器原本要到达的网站；它没有选择 Squid 的地址。',
        message: 'TCP SYN\n源：10.20.0.24:51514\n目的：203.0.113.80:80（网站）\n下一跳：10.20.0.1（企业网关）',
        note: '目的地址与下一跳不同。数据经过网关，并不代表浏览器已经把网关当作 Web 代理。',
      },
      {
        title: '网关把连接改道，交给 Squid', duration: 11,
        description: '看橙色路径：Linux 不让这条连接继续直达网站，而是重定向到本机 Squid :3129。',
        focus: 'gate', arrival: 'squid', routes: ['intercept'], packet: '连接在网关被改道', detail: '网站 :80 → Squid :3129', redirect: true,
        caption: '“透明”体现在这里：员工没有设置代理地址，连接仍被网关交给了代理。',
        message: '浏览器发出时的目的：203.0.113.80:80\nLinux REDIRECT 改写后：10.20.0.1:3129\n实际接收连接：Squid\n原网站地址保存在 NAT 状态中',
        note: '这是网关内的 NAT 重定向，不是 HTTP 302 跳转；浏览器地址栏仍是学习网站的 URL。',
      },
      {
        title: 'Squid 先检查，再替员工连接网站', duration: 13,
        description: '先看 Squid 内的检查结果。企业策略允许访问学习网站后，Squid 才另建连接取回页面。',
        focus: 'squid', arrival: 'origin', routes: ['outbound'], delay: .38, packet: '检查通过 · Squid 发起新连接', detail: '目标：学习网站 :80',
        caption: '代理的作用：把员工的 HTTP 访问集中到网关检查；本例检查通过，随后才转发。',
        message: 'Squid 读取请求：\nGET /guide.html HTTP/1.1\nHost: www.origin.example\n\n企业策略：允许访问学习网站\n执行：Squid 新建到网站 :80 的 TCP 连接',
        note: '本例演示允许访问的分支。如果策略拒绝，Squid 可返回拒绝响应，请求无需继续到达网站。浏览器侧连接与 Squid 出站连接相互独立。',
      },
      {
        title: '网站把页面交回 Squid', duration: 8,
        description: '绿色响应先回到代理。网站处理的是 Squid 转发的请求。',
        focus: 'origin', arrival: 'squid', routes: ['outbound-back'], packet: '网站返回学习指南', detail: 'HTTP 200 · 页面内容', response: true,
        caption: '请求经过统一检查后，页面响应也经同一个代理返回。',
        message: '网站 → Squid\nHTTP/1.1 200 OK\nContent-Type: text/html; charset=utf-8\n\n<h1>网络协议学习指南</h1>',
        note: '在本例 NAT 拦截模式下，网站看到代理出口的连接，并不会因此看不到代理。',
      },
      {
        title: '员工收到页面，浏览器设置始终没改', duration: 10,
        description: 'Squid 经网关把响应送回浏览器。员工照常读网页，企业完成了对这次 HTTP 访问的统一检查。',
        focus: 'squid', arrival: 'browser', routes: ['intercept-back', 'inlet-back'], packet: '经代理返回浏览器', detail: '学习指南页面', response: true,
        caption: '这就是本例的用途：不逐台配置员工浏览器，也能让经过网关的 HTTP 访问接受统一检查。',
        message: 'Squid → Linux → 浏览器\nLinux 按 NAT 状态反向转换\n浏览器显示：网络协议学习指南\nWeb 代理设置：仍未填写\nURL：仍是原学习网站',
        note: '“透明”是对客户端配置而言，不保证代理无法被发现。以上只演示明文 HTTP；HTTPS 正文不能靠这条重定向规则直接读取。',
      },
    ],
    reverse: [
      {
        title: '网站有两个后端，对外只提供一个入口', duration: 9,
        description: '页面服务负责教材，检索服务负责搜索。运营方用 NGINX 统一接收读者的请求。',
        focus: 'nginx',
        caption: '接下来访问两种功能：观察 NGINX 怎样把请求交给对应的后端。',
        message: '网站域名：book.school.example\nDNS 已指向：NGINX 203.0.113.10:80\n页面服务：127.0.0.1:8080\n检索服务：127.0.0.1:9090',
        note: '两个后端部署在网站服务器本机。读者只需访问同一个网站，不用填写两个后端的地址和端口。',
      },
      {
        title: '读者打开教材，请求先到 NGINX', duration: 9,
        description: '浏览器访问 /guide.html。蓝色请求首先到达网站对外提供的 NGINX 入口。',
        focus: 'browser', arrival: 'nginx', routes: ['inlet'], packet: 'GET /guide.html', detail: '先到网站入口 NGINX',
        caption: '反向代理就是网站入口：客户端连接 NGINX，由它接收请求。',
        message: '浏览器 → NGINX:80\nGET /guide.html HTTP/1.1\nHost: book.school.example',
        note: '这里的 DNS 已把网站域名指向 NGINX。请求从一开始就是发给网站入口的。',
      },
      {
        title: 'NGINX 选择页面服务，转发教材请求', duration: 11,
        description: '看上方亮起的分支：/guide.html 匹配页面规则，NGINX 连接 :8080，不把它交给检索服务。',
        focus: 'nginx', arrival: 'pages', routes: ['pages'], packet: '交给页面服务', detail: '/guide.html → :8080',
        caption: '入口负责分派：教材页面由页面服务提供，NGINX 为它转发请求。',
        message: '匹配：location /\n后端：http://127.0.0.1:8080\n\nNGINX → 页面服务\nGET /guide.html HTTP/1.1\nHost: book.school.example',
        note: '目标由网站运营方的 proxy_pass 配置决定。NGINX 使用独立的后端连接。',
      },
      {
        title: '教材页面经 NGINX 回到读者', duration: 10,
        description: '页面服务生成学习指南，先交给 NGINX，再由这个入口返回浏览器。',
        focus: 'pages', arrival: 'browser', routes: ['pages-back', 'inlet-back'], packet: '学习指南页面', detail: '页面服务 → NGINX → 浏览器', response: true,
        caption: '读者通过同一个网站入口拿到教材，后端端口无需暴露给读者。',
        message: '页面服务 → NGINX：HTTP 200 + 学习指南\nNGINX → 浏览器：返回页面响应\n网站域名仍是 book.school.example',
        note: '客户端连接终止于 NGINX，后端通过另一条连接通信。两条连接在入口处衔接。',
      },
      {
        title: '读者搜索 HTTP，仍然访问同一个网站', duration: 9,
        description: '这次请求变成 /search/?q=HTTP，网站域名没有变化，请求仍先到 NGINX。',
        focus: 'browser', arrival: 'nginx', routes: ['inlet'], packet: 'GET /search/?q=HTTP', detail: '仍到同一个 NGINX 入口',
        caption: '需求从“看教材”变成“搜索”，浏览器仍只认这一个网站地址。',
        message: '浏览器 → NGINX:80\nGET /search/?q=HTTP HTTP/1.1\nHost: book.school.example',
        note: '客户端不需要改为访问检索服务的 9090 端口。',
      },
      {
        title: 'NGINX 改选检索服务', duration: 11,
        description: '看下方亮起的分支：路径匹配 /search/，NGINX 把请求交给 :9090，而不是页面服务。',
        focus: 'nginx', arrival: 'search', routes: ['search'], packet: '交给检索服务', detail: '/search/ → :9090',
        caption: '同一个入口，按请求内容选择不同后端。这是反向代理在本例中的作用。',
        message: '匹配：location /search/\n后端：http://127.0.0.1:9090\n\nNGINX → 检索服务\nGET /search/?q=HTTP HTTP/1.1\nHost: book.school.example',
        note: 'NGINX 使用更具体的 /search/ 前缀匹配。它没有改变客户端使用的网站域名。',
      },
      {
        title: '检索结果也从同一个入口返回', duration: 10,
        description: '检索服务完成搜索，结果经 NGINX 返回浏览器。两个后端承担不同工作，客户端始终使用一个网站入口。',
        focus: 'search', arrival: 'browser', routes: ['search-back', 'inlet-back'], packet: 'HTTP 的站内检索结果', detail: '检索服务 → NGINX → 浏览器', response: true,
        caption: '反向代理的用途：为网站统一入口，并把不同请求转发到负责处理它们的后端。',
        message: '检索服务 → NGINX：HTTP 200 + 检索结果\nNGINX → 浏览器：返回搜索页面\n域名：book.school.example（不变）',
        note: '这是按路径分派后端的例子。负载均衡、缓存、TLS 终止等功能需要另外配置。',
      },
    ],
  };

  document.querySelectorAll('[data-middlebox-demo]').forEach((dialog) => {
    const kind = dialog.dataset.middleboxDemo;
    const trigger = document.querySelector('[data-middlebox-open="' + kind + '"]');
    if (!trigger) return;
    const $ = (selector) => dialog.querySelector(selector);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const segments = examples[kind];
    let total = 0;
    segments.forEach((segment) => { segment.start = total; total += segment.duration; segment.end = total; });
    const events = segments.map((segment, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = String(index + 1);
      button.setAttribute('aria-label', '第 ' + (index + 1) + ' 段：' + segment.title);
      button.addEventListener('click', () => jump(segment.start));
      $('[data-events]').append(button);
      return button;
    });
    const canvas = $('[data-canvas]');
    const flow = $('[data-flow]');
    const traveler = $('[data-traveler]');
    const packet = $('[data-packet]');
    const scrubber = $('[data-scrubber]');
    const pauseButton = $('[data-pause]');
    const modeButton = $('[data-mode]');
    const svgNS = 'http://www.w3.org/2000/svg';
    let paths = {};
    let routeGeometry = {};
    let time = 0;
    let playing = false;
    let mode = reducedMotion.matches ? 'manual' : 'auto';
    let speed = 1;
    let frame = null;
    let lastStamp = null;
    let closingTimer = null;
    let scrubWasPlaying = false;
    let scrubbing = false;
    const clamp = (value) => Math.max(0, Math.min(1, value));
    const formatTime = (value) => String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(Math.floor(value % 60)).padStart(2, '0');
    function setText(selector, value) {
      const node = $(selector);
      if (node.textContent !== value) node.textContent = value;
    }
    function locate() {
      const phase = time >= total ? segments.length - 1 : segments.findIndex((segment) => time < segment.end);
      return { phase, segment: segments[phase] };
    }
    function layout() {
      if (!dialog.open) return;
      const box = canvas.getBoundingClientRect();
      const scaleX = box.width / canvas.offsetWidth;
      const scaleY = box.height / canvas.offsetHeight;
      const vertical = window.matchMedia('(max-width: 760px)').matches;
      $('[data-lines]').setAttribute('viewBox', '0 0 ' + canvas.clientWidth + ' ' + canvas.clientHeight);
      const anchor = (name, side) => {
        const node = $('[data-node="' + name + '"]');
        const r = (kind === 'wifi' && !vertical ? node.querySelector('.wf-icon') : node).getBoundingClientRect();
        return [(r.left - box.left + (side === 'left' ? 0 : side === 'right' ? r.width : r.width / 2)) / scaleX - canvas.clientLeft,
          (r.top - box.top + (side === 'top' ? 0 : side === 'bottom' ? r.height : r.height / 2)) / scaleY - canvas.clientTop];
      };
      paths = {};
      function connect(name, start, end, direction, viaX) {
        const controls = viaX !== undefined ? [[viaX, start[1]], [viaX, end[1]]]
          : direction === 'vertical' ? [[start[0], (start[1] + end[1]) / 2], [end[0], (start[1] + end[1]) / 2]]
            : [[(start[0] + end[0]) / 2, start[1]], [(start[0] + end[0]) / 2, end[1]]];
        const curve = (a, c, b) => 'M ' + a.join(' ') + ' C ' + c[0].join(' ') + ' ' + c[1].join(' ') + ' ' + b.join(' ');
        paths[name] = curve(start, controls, end);
        paths[name + '-back'] = curve(end, [...controls].reverse(), start);
      }
      if (kind === 'transparent') {
        connect('inlet', anchor('browser', vertical ? 'bottom' : 'right'), anchor('gate', vertical ? 'top' : 'left'), vertical ? 'vertical' : 'horizontal');
        connect('intercept', anchor('gate', 'bottom'), anchor('squid', 'top'), 'vertical');
        connect('outbound', anchor('squid', vertical ? 'bottom' : 'right'), anchor('origin', vertical ? 'top' : 'left'), vertical ? 'vertical' : 'horizontal');
        connect('planned', anchor('gate', 'right'), anchor('origin', vertical ? 'right' : 'left'), 'horizontal', vertical ? canvas.clientWidth + 10 : undefined);
      } else if (kind === 'reverse') {
        connect('inlet', anchor('browser', vertical ? 'bottom' : 'right'), anchor('nginx', vertical ? 'top' : 'left'), vertical ? 'vertical' : 'horizontal');
        for (const name of ['pages', 'search']) connect(name, anchor('nginx', vertical ? 'bottom' : 'right'), anchor(name, vertical ? 'top' : 'left'), vertical ? 'vertical' : 'horizontal');
      } else if (kind === 'wifi') {
        connect('normal', anchor('browser', vertical ? 'bottom' : 'right'), anchor('legit', vertical ? 'top' : 'left'), vertical ? 'vertical' : 'horizontal');
        connect('normal-out', anchor('legit', vertical ? 'bottom' : 'right'), anchor('origin', vertical ? 'top' : 'left'), vertical ? 'vertical' : 'horizontal');
        connect('to-evil', anchor('browser', vertical ? 'bottom' : 'right'), anchor('evil', vertical ? 'top' : 'left'), vertical ? 'vertical' : 'horizontal');
        connect('evil-uplink', anchor('evil', vertical ? 'bottom' : 'right'), anchor('cellular', vertical ? 'top' : 'left'), vertical ? 'vertical' : 'horizontal');
        connect('evil-out', anchor('cellular', vertical ? 'left' : 'right'), anchor('origin', vertical ? 'right' : 'left'), 'horizontal');
      } else if (kind === 'isp') {
        connect('isp-in', anchor('browser', vertical ? 'bottom' : 'right'), anchor('isp', vertical ? 'top' : 'left'), vertical ? 'vertical' : 'horizontal');
        connect('isp-out', anchor('isp', vertical ? 'bottom' : 'right'), anchor('origin', vertical ? 'top' : 'left'), vertical ? 'vertical' : 'horizontal');
      }
      routeGeometry = {};
      Object.entries(paths).forEach(([name, d]) => {
        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', d);
        routeGeometry[name] = { path, length: path.getTotalLength(), d };
      });
      $('[data-base-lines]').replaceChildren();
      Object.entries(paths).filter(([name]) => !name.endsWith('-back')).forEach(([name, d]) => {
        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', d);
        path.setAttribute('class', 'mb-base' + (name === 'planned' ? ' mb-planned' : ''));
        path.dataset.path = name;
        $('[data-base-lines]').append(path);
      });
      render();
    }
    function render() {
      const { phase, segment } = locate();
      const fraction = clamp((time - segment.start) / segment.duration);
      const arrived = fraction >= .8;
      setText('[data-step-number]', '第 ' + (phase + 1) + ' / ' + segments.length + ' 步 · ' + (mode === 'auto' ? '自动播放' : '手动逐段'));
      setText('[data-step-title]', segment.title);
      setText('[data-step-description]', segment.description);
      setText('[data-caption]', segment.caption);
      setText('[data-message-owner]', segment.title);
      setText('[data-message]', segment.message);
      setText('[data-message-note]', segment.note);
      events.forEach((button, index) => {
        button.classList.toggle('is-active', index === phase);
        button.classList.toggle('is-complete', index < phase);
        if (index === phase) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      });
      canvas.classList.toggle('is-redirect', !!segment.redirect);
      canvas.classList.toggle('is-response', !!segment.response);
      canvas.classList.toggle('is-attack', !!segment.attack);
      dialog.querySelectorAll('[data-path]').forEach((path) => {
        const completed = {
          transparent: { inlet: 3, intercept: 4, outbound: 5 },
          reverse: { inlet: 2, pages: 3, search: 6 },
          wifi: { 'to-evil': 3, 'evil-uplink': 4, 'evil-out': 4 },
          isp: { 'isp-in': 2, 'isp-out': 2 },
        }[kind];
        const normalWifi = kind === 'wifi' && ['normal', 'normal-out'].includes(path.dataset.path);
        path.classList.toggle('is-traversed', normalWifi ? phase < 2 || (phase === 2 && !arrived) : phase >= (completed[path.dataset.path] ?? Infinity));
        path.classList.toggle('is-intercepted', path.dataset.path === 'intercept' && phase >= 4);
      });
      let focus = arrived && segment.arrival ? segment.arrival : segment.focus;
      const start = segment.delay || .14;
      const progress = clamp((fraction - start) / (.78 - start));
      const routes = segment.routes || [];
      const leg = Math.min(routes.length - 1, Math.floor(progress * routes.length));
      if (routes.length === 1 && progress > .2) focus = segment.arrival;
      if (routes.length > 1 && leg > 0 && !arrived) focus = segment.relays ? segment.relays[leg - 1] : kind === 'reverse' ? 'nginx' : 'gate';
      dialog.querySelectorAll('[data-node]').forEach((node) => {
        node.classList.toggle('is-active', node.dataset.node === focus);
        const seen = kind === 'transparent'
          ? node.dataset.node === 'browser' || (phase >= 1 && ['gate', 'squid'].includes(node.dataset.node)) || phase >= 5
          : kind === 'reverse' ? node.dataset.node === 'browser' || node.dataset.node === 'nginx' || (phase >= 3 && node.dataset.node === 'pages') || phase >= 6
            : node.dataset.node === 'browser' || (kind === 'wifi' ? node.dataset.node === 'legit' || phase >= 2 : phase >= 1);
        node.classList.toggle('is-seen', seen);
      });
      flow.style.display = routes.length ? '' : 'none';
      packet.hidden = !routes.length || fraction < start || fraction > .82;
      if ($('[data-packet-content]')) {
        packet.classList.toggle('has-payload', !!segment.payload);
        setText('[data-packet-content]', segment.payload || '');
        $('[data-packet-added]').classList.toggle('is-revealed', !!segment.added);
      }
      packet.classList.toggle('is-side', kind === 'transparent' && routes[leg] === 'intercept');
      traveler.style.display = packet.hidden ? 'none' : '';
      if (routes.length && routeGeometry[routes[leg]]) {
        const { path, length, d } = routeGeometry[routes[leg]];
        if (flow.getAttribute('d') !== d) {
          flow.setAttribute('d', d);
          flow.style.strokeDasharray = String(length);
        }
        const local = clamp(progress * routes.length - leg);
        const eased = local * local * (3 - 2 * local);
        flow.setAttribute('marker-end', kind === 'isp' && eased > .98 ? 'url(#isp-flow-arrow)' : '');
        flow.style.strokeDashoffset = String(length * (1 - eased));
        const point = path.getPointAtLength(length * eased);
        traveler.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')');
        packet.style.setProperty('--packet-x', point.x + 'px');
        packet.style.setProperty('--packet-y', point.y + 'px');
        const handoff = routes.length > 1 ? clamp((local - .04) / .08) * clamp((.96 - local) / .08) : 1;
        const opacity = String(clamp((fraction - start) / .06) * clamp((.82 - fraction) / .04) * handoff);
        packet.style.opacity = opacity;
        traveler.style.opacity = opacity;
        setText('[data-packet-title]', segment.packet);
        setText('[data-packet-detail]', segment.detail);
      }
      if (kind === 'transparent') {
        $('[data-plan-label]').hidden = phase < 2;
        const approved = phase > 4 || (phase === 4 && fraction >= .3);
        setText('[data-policy]', phase < 4 ? '按企业策略检查访问' : approved ? '✓ 学习网站 · 允许访问' : '正在检查目标网站…');
        $('[data-policy]').classList.toggle('is-approved', approved);
        setText('[data-client-state]', phase === 6 && arrived ? '已显示：网络协议学习指南' : '连接目标始终选网站 :80');
      } else if (kind === 'reverse') {
        setText('[data-selection]', phase < 2 ? '根据路径选择后端' : phase < 4 ? '/ → 页面服务 :8080' : phase < 5 ? '收到新的搜索请求' : '/search/ → 检索服务 :9090');
        setText('[data-page-title]', phase >= 4 ? phase === 6 && arrived ? '搜索结果：HTTP' : '搜索：HTTP' : phase === 3 && arrived ? '学习指南已显示' : '打开学习指南');
        setText('[data-client-state]', phase >= 4 ? '域名不变，使用站内检索' : '同一个网站域名');
      } else if (kind === 'wifi') {
        canvas.classList.toggle('has-evil', phase >= 1);
        canvas.classList.toggle('is-diverted', phase > 2 || (phase === 2 && arrived));
        const tampered = phase > 5 || (phase === 5 && fraction >= .35);
        const received = phase > 4 || (phase === 4 && arrived);
        $('[data-wifi-intercept]').classList.toggle('is-revealed', tampered);
        setText('[data-evil-state]', phase < 2 ? '冒用同名热点' : phase < 4 ? '转发用户数据' : tampered ? '读取 / 改写 HTTP' : received ? '已收到 HTTP 明文' : '等待返回数据');
        setText('[data-client-state]', phase < 2 || (phase === 2 && !arrived) ? '已连接：真实 Wi-Fi' : phase === 6 && arrived ? '假 Wi-Fi · HTTP 数据被改写' : '已连接：假 Wi-Fi');
        $('[data-client-warning]').classList.toggle('is-revealed', phase === 6 && arrived);
      } else if (kind === 'isp') {
        const tampered = phase > 4 || (phase === 4 && fraction >= .35);
        const received = phase > 3 || (phase === 3 && arrived);
        $('[data-isp-original]').classList.toggle('is-revealed', received);
        $('[data-injected-line]').classList.toggle('is-revealed', tampered);
        setText('[data-isp-state]', phase < 3 ? '原本就处在转发路径上' : tampered ? '输出：原文 + 外部推广' : received ? '收到网站原始正文' : '原始响应正在返回');
        $('[data-browser-ad]').hidden = !(phase > 5 || (phase === 5 && arrived));
        setText('[data-browser-page]', phase > 5 || (phase === 5 && arrived) ? '网络协议学习指南' : '等待 HTTP 页面');
      }
      setText('[data-time-now]', formatTime(time));
      scrubber.value = String(Math.round(time / total * 1000));
      const atBoundary = mode === 'manual' && time >= segment.end - .01;
      pauseButton.textContent = playing ? '暂停' : (atBoundary ? '本段结束' : '继续');
      pauseButton.disabled = atBoundary;
      modeButton.textContent = mode === 'auto' ? '自动播放' : '手动逐段';
      modeButton.setAttribute('aria-label', '当前模式：' + modeButton.textContent + '；点击切换');
      $('[data-prev]').disabled = phase === 0;
      $('[data-next]').disabled = phase === segments.length - 1;
    }
    function stop() {
      playing = false;
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      lastStamp = null;
    }
    function tick(stamp) {
      if (!playing || !dialog.open) return;
      const { segment } = locate();
      const limit = mode === 'manual' ? segment.end - .001 : total;
      if (lastStamp !== null) time = Math.min(limit, time + Math.min(.1, (stamp - lastStamp) / 1000) * speed);
      lastStamp = stamp;
      if (time >= limit) stop();
      render();
      if (playing) frame = requestAnimationFrame(tick);
    }
    function play() {
      if (time >= total) time = 0;
      if (reducedMotion.matches) {
        time = locate().segment.end - .001;
        render();
        return;
      }
      if (playing) return;
      playing = true;
      render();
      frame = requestAnimationFrame(tick);
    }
    function seek(nextTime, resume = playing) {
      stop();
      time = Math.max(0, Math.min(total, nextTime));
      render();
      if (resume && time < total) play();
    }
    function jump(nextTime) {
      $('.proxy-demo-body').scrollTop = 0;
      seek(nextTime, true);
    }
    function closeDemo() {
      if (!dialog.open || dialog.classList.contains('is-closing')) return;
      stop();
      if (reducedMotion.matches) { dialog.close(); return; }
      dialog.classList.add('is-closing');
      closingTimer = window.setTimeout(() => dialog.close(), 210);
    }
    trigger.addEventListener('click', () => {
      window.clearTimeout(closingTimer);
      dialog.classList.remove('is-closing');
      dialog.showModal();
      layout();
      document.body.classList.add('proxy-demo-open');
      $('.proxy-demo-body').scrollTop = 0;
      $('[data-time-total]').textContent = formatTime(total);
      seek(0, mode === 'auto' && !reducedMotion.matches);
    });
    new ResizeObserver(layout).observe(canvas);
    dialog.addEventListener('animationend', (event) => { if (event.target === dialog) layout(); });
    $('[data-close]').addEventListener('click', closeDemo);
    $('[data-restart]').addEventListener('click', () => jump(0));
    pauseButton.addEventListener('click', () => { if (playing) { stop(); render(); } else play(); });
    $('[data-prev]').addEventListener('click', () => jump(segments[Math.max(0, locate().phase - 1)].start));
    $('[data-next]').addEventListener('click', () => jump(segments[Math.min(segments.length - 1, locate().phase + 1)].start));
    $('.mb-details').addEventListener('toggle', (event) => { if (event.target.open) { stop(); render(); } });
    modeButton.addEventListener('click', () => {
      mode = mode === 'auto' ? 'manual' : 'auto';
      if (mode === 'auto' && !playing) play();
      else render();
    });
    $('[data-speed]').addEventListener('change', (event) => { speed = Number(event.target.value); });
    scrubber.addEventListener('input', () => {
      if (!scrubbing) { scrubWasPlaying = playing; scrubbing = true; }
      seek(Number(scrubber.value) / 1000 * total, false);
    });
    scrubber.addEventListener('change', () => {
      scrubbing = false;
      if (scrubWasPlaying && time < total) play();
      scrubWasPlaying = false;
    });
    dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeDemo(); });
    dialog.addEventListener('click', (event) => { if (event.target === dialog) closeDemo(); });
    dialog.addEventListener('close', () => {
      window.clearTimeout(closingTimer);
      dialog.classList.remove('is-closing');
      document.body.classList.remove('proxy-demo-open');
      scrubbing = false;
      scrubWasPlaying = false;
      stop();
      trigger.focus();
    });
  });
})();
