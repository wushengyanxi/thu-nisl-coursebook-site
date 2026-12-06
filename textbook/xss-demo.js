'use strict';

(() => {
  const action = "document.querySelector('h1').textContent='XSS 已执行'";
  const scriptPayload = `<script>${action}</script>`;
  const domPayload = `<img src="data:," onerror="${action}">`;
  const escape = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const duration = 14;
  const step = (label, title, text, observe, view, code, extra = {}) => ({ label, title, text, observe, view, code, ...extra });
  const examples = {
    reflected: {
      title: '反射型 XSS：一次带载荷的链接访问', page: '课程搜索', payload: scriptPayload,
      context: '已有条件：课程网站把 q 参数直接拼进搜索结果 HTML，没有输出编码，也没有阻止内联脚本的 CSP。观察：一条分享链接如何变成在受害者浏览器中执行的代码。',
      url: 'https://course.example/reflected?q=' + encodeURIComponent(scriptPayload),
      sink: 'q = parse_qs(url.query).get("q", [""])[0]\nself.send_html("<h1>课程搜索</h1><p>搜索：" + q + "</p>")',
      sinkNote: '漏洞在服务端：未编码的 q 被放进 HTML 文本位置。URL 编码只负责传输，不会让 HTML 变安全。',
      fix: 'self.send_html("<h1>课程搜索</h1><p>搜索：" + escape(q) + "</p>")',
      stages: [
        step('场景', '先看正常功能：网站会回显搜索词', '同学发来一个“查看课程资料”的链接。正常搜索 q=TLS 时，网站显示“搜索：TLS”。接下来观察链接中隐藏的 q，而不是把点击本身当成执行脚本。', '前提是网站错误地把输入当作 HTML。', 'normal', '正常请求：GET /reflected?q=TLS\n正常响应：<h1>课程搜索</h1><p>搜索：TLS</p>'),
        step('构造链接', '攻击者把脚本放进 q 参数', '右侧红框是完整载荷。攻击者把它进行 URL 编码后放进搜索链接，并用普通的“查看课程资料”文字诱导访问；红色虚线是教学标注。', '来源：链接的 q 参数 → 解码后得到 <script>。', 'mail', '', { showPayload: true }),
        step('点击访问', '受害者点击链接，浏览器发送含载荷的请求', '鼠标点击后，地址栏转向课程网站。查询参数随 HTTP 请求送到服务端；脚本此时还是请求中的字符串，尚未执行。', '点击的作用是发起导航，真正的执行发生在后面。', 'mail', 'GET /reflected?q=' + encodeURIComponent(scriptPayload), { click: true, route: 'request', packet: 'GET /reflected?q=…' }),
        step('服务端拼接', '服务端把 q 原样放进 HTML', '服务端将 q 解码，然后直接连接字符串。响应正文里因此出现一个真正的 script 标签；这一步在服务端组装文本，还没有执行浏览器脚本。', '漏洞点：不可信数据进入 HTML 解释上下文。', 'waiting', '<h1>课程搜索</h1><p>搜索：' + scriptPayload + '</p>'),
        step('返回页面', '含脚本的 HTML 返回受害者浏览器', '跟随响应从服务端移回浏览器。地址仍然是课程网站，载荷已混在该站点返回的页面中；下一段单独展开浏览器的解析与执行。', '来源没有变成“可信输入”，只是被网站装进了响应。', 'site', '<h1>课程搜索</h1><p>搜索：' + scriptPayload + '</p>', { route: 'response', packet: 'HTML + <script>' }),
        step('执行脚本', 'HTML 解析器遇到 script，标题被改写', '浏览器按 HTML 解析响应，遇到 script 标签后执行其中的 JavaScript。它查找当前页面的 h1，再把文字改成“XSS 已执行”；不需要第二次点击。', '可见后果：攻击者输入取得了修改目标页面的能力。', 'site', action, { execute: true }),
        step('回顾与修复', '一次请求完成反射；在输出处进行 HTML 编码', '路径是：攻击者链接 → q → 服务端 HTML → 浏览器执行。本例没有保存载荷。对这个 HTML 文本位置使用 escape(q)，浏览器就只会展示脚本文字。', '三例后果相同；本例的入口是当前请求的查询参数。', 'result', '', { fix: true }),
      ],
    },
    stored: {
      title: '存储型 XSS：正常浏览一条恶意留言', page: '课程留言板', payload: scriptPayload,
      context: '已有条件：留言板在服务端保存留言，读取时把留言直接拼进 HTML；未做输出编码，也没有阻止内联脚本的 CSP。观察：攻击者提交和受害者阅读是两个不同的请求。',
      url: 'https://course.example/stored',
      sink: 'comments.append(body)  # POST 时保存\n# 后续 GET 时读取，未进行 HTML 编码\nself.send_html("<h1>课程留言板</h1>" + "".join(comments))',
      sinkNote: 'comments 是服务端的留言列表，所有访问者共享。本最小服务用内存保存，重启清空；实际网站常保存在数据库。',
      fix: 'self.send_html("<h1>课程留言板</h1>" + "".join(escape(c) for c in comments))',
      stages: [
        step('场景', '两个角色：先投稿的攻击者，后浏览的受害者', '当前是攻击者的浏览器。留言板允许提交文字，并向后续访客展示；问题出在服务端保存之后，输出时仍把它当作 HTML。', '先追踪谁提交，再追踪另一位用户如何读到。', 'editor', '服务端：comments = []\n正常留言：下周讨论 TLS\n正常阅读：GET /stored'),
        step('填写载荷', '攻击者将 script 标签填进留言框', '攻击者不填普通留言，而填入右侧红框中的脚本。只填写还不会影响其他用户，内容必须先到达服务端。', '来源：攻击者可编辑的留言正文。', 'editor', 'POST /stored 的表单字段 body：\n' + scriptPayload, { showPayload: true }),
        step('提交留言', '攻击者点击发布，发送 POST 请求', '鼠标点击“发布留言”，载荷作为表单正文发送给网站。与反射型不同，后面受害者不用打开带恶意参数的链接。', '当前请求来自攻击者；还不是受害者的浏览。', 'editor', 'POST /stored\nContent-Type: application/x-www-form-urlencoded\n\nbody=' + encodeURIComponent(scriptPayload), { click: true, route: 'request', packet: 'POST 留言正文' }),
        step('服务端保存', '脚本作为留言保存在服务端', 'POST 处理器执行 comments.append(body)。注意下方的服务端存储框：即使攻击者离开，后续 GET 仍可取出这条留言。', '本例只要求保存到后续请求；内存存储在服务重启后清空。', 'saved', 'comments.append(body)\n\ncomments[0] = ' + scriptPayload, { saved: true }),
        step('受害者浏览', '切换到受害者：正常点击“打开课程留言板”', '受害者从课程门户打开正常的 /stored 地址。这个 URL 不含载荷；危险内容已经在服务端。受害者无须点击那条留言。', '角色已切换：服务端存储仍保留攻击者的输入。', 'visitor', 'GET /stored\n\nURL 和本次请求参数都没有脚本。', { click: true, route: 'request', packet: 'GET /stored' }),
        step('读取并返回', '服务端读出旧留言，拼进这一次的 HTML', '网站遍历 comments，将保存的留言直接放进响应。脚本随正常页面一起返回受害者；攻击者的 POST 与这一次 GET 在时间上分开。', '跨请求的数据路径：提交 → 保存 → 另一位用户读取。', 'site', '<h1>课程留言板</h1>' + scriptPayload, { route: 'response', packet: 'HTML + 已存脚本' }),
        step('自动执行', '受害者只是打开页面，脚本便执行', '浏览器解析留言板响应时遇到 script 标签，自动改写 h1。触发点是页面解析，不是受害者点击恶意留言；更多访客阅读时也会遇到同一载荷。', '可见后果：受害者的留言板标题变成“XSS 已执行”。', 'site', action, { execute: true }),
        step('回顾与修复', '存储使影响跨越请求；读取展示时编码', '路径是：攻击者投稿 → 服务端保存 → 受害者正常 GET → HTML 解析执行。对每条留言在 HTML 输出时编码，可让已保存的标签按文字显示。', '本例关键是服务端保存；“持久”不代表必须永久保存在磁盘。', 'result', '', { fix: true }),
      ],
    },
    dom: {
      title: 'DOM 型 XSS：前端把 URL 片段写进 innerHTML', page: '课程欢迎页', payload: domPayload,
      context: '已有条件：欢迎页用 location.hash 读取名字，再写入 innerHTML；未清洗输入，也没有阻止事件处理器的 CSP。观察：服务器没有接收 URL 的 # 片段，漏洞仍如何在浏览器中触发。',
      url: 'https://course.example/dom#' + encodeURIComponent(domPayload),
      sink: 'const name = decodeURIComponent(location.hash.slice(1));\ndocument.getElementById("welcome").innerHTML = name;',
      sinkNote: '漏洞在前端：location.hash 是数据源，innerHTML 是 HTML 解析入口。插入的 script 标签通常不执行，本例用真实可触发的 img 错误事件。',
      fix: 'document.getElementById("welcome").textContent = name;',
      stages: [
        step('场景', '欢迎页从 URL 的 # 后面读取名字', '正常链接 /dom#Alice 会显示 Alice。服务器只返回固定页面，前端脚本负责读取片段。现在先记住这段读取和显示代码。', '同样是显示文本，innerHTML 会额外启动 HTML 解析。', 'normal', '正常 URL：/dom#Alice\n前端读取：Alice\n页面显示：Alice'),
        step('构造片段', '攻击者把带 onerror 的 img 放进 # 片段', '右侧载荷里，data:, 不是有效图片，加载失败会触发 onerror。事件中的脚本将修改 h1；载荷被 URL 编码后放在 # 后面。', '不是等用户点图片；图片加载失败本身就是触发事件。', 'mail', '', { showPayload: true }),
        step('点击访问', '受害者打开链接；请求不携带 # 片段', '鼠标点击分享链接。地址栏保留完整片段，但发出的 HTTP 请求只有 GET /dom。对比地址栏与右侧请求：红框载荷没有发给服务器。', '这一条片段路径中，载荷留在浏览器。', 'mail', 'GET /dom HTTP/1.1\nHost: course.example\n\n# 后面的内容不属于 HTTP 请求目标。', { click: true, route: 'request', packet: 'GET /dom（无片段）' }),
        step('固定页面', '服务端返回固定 HTML，没有拼入攻击载荷', '服务端返回 h1、welcome 容器以及网站原本的前端代码。响应并没有攻击者的 img；下一步才由浏览器脚本读取地址栏里的片段。', '初始页面加载仍有 HTTP；只是载荷没有经过服务端反射。', 'site', '<h1>课程欢迎页</h1>\n<div id="welcome"></div>\n<script>\nconst name = decodeURIComponent(location.hash.slice(1));\ndocument.getElementById("welcome").innerHTML = name;\n</script>', { route: 'response', packet: '固定 HTML + 站点 JS' }),
        step('前端写 DOM', '前端解码片段，并交给 innerHTML 解析', '网站自身的 JavaScript 读出片段，解码后得到右侧 img 字符串。写入 innerHTML 会创建 img 元素及其 onerror 处理器；并不是把整段输入直接作为 JavaScript 求值。', '数据被当成 HTML，事件处理器因此进入当前页面。', 'site', 'name = ' + domPayload + '\n\n// 写入后生成带 onerror 的 img 节点\ndocument.getElementById("welcome").innerHTML = name;'),
        step('事件执行', '图片解码失败 → error 事件 → 脚本执行', 'data:, 不包含可解码的图片。浏览器触发 error 事件，调用 onerror 中的 JavaScript，把当前页面标题改成“XSS 已执行”。此处不需要另一次点击或服务端响应。', '可见后果与前两例一致，执行入口却是前端 DOM 写入。', 'site', '// img 的 error 事件处理器\n' + action, { execute: true }),
        step('回顾与修复', '片段 → innerHTML → 事件；改用 textContent', '本例的污染路径完全在浏览器内完成。把显示名字的操作改为 textContent，img 就只会作为文字出现，不会创建元素或触发事件。并非所有 DOM 型 XSS 的载荷都不经过服务器。', '本例说明片段来源的客户端注入；不要把 DOM 型等同于“没有网络”。', 'result', '', { fix: true }),
      ],
    },
  };

  const cue = (target, title, hint, field = '', needle = '') => ({ target, title, hint, field, needle });
  const guidance = {
    reflected: [
      [cue('browser', '先看左侧：正常搜索页', '搜索 TLS 时，输入只是结果中的文字。'), cue('current', '再看右侧：普通请求与响应', '记住 q=TLS；后面只替换这个输入。', 'current-code', 'q=TLS')],
      [cue('payload', '先看输入中的 script 标签', '这对标签会让浏览器把里面的内容当作脚本。', 'payload', '<script>'), cue('current', '再看链接里的 q 参数', '同一段脚本被编码后放在 q= 后面。', 'current-code', '?q=')],
      [cue('button', '看左侧按钮：受害者点击分享链接', '先跟着鼠标；此时还没有执行脚本。'), cue('route', '跟随请求：载荷从浏览器送到服务端', '观察 GET /reflected?q=… 沿箭头向右移动。')],
      [cue('sink', '先看拼接处：q 没有经过 HTML 编码', '高亮的 + q + 把输入直接放进页面结构。', 'sink', ' + q + '), cue('current', '再看生成的 HTML：script 标签已经出现', '它现在是响应中的代码结构，尚未在浏览器执行。', 'current-code', scriptPayload)],
      [cue('current', '先看响应里夹带的脚本', '网站即将把这段 HTML 返回给受害者。', 'current-code', scriptPayload), cue('route', '跟随响应：脚本随页面回到浏览器', '沿向左的箭头看；本段结束后再观察解析。')],
      [cue('current', '先看即将执行的这一行', 'querySelector 找到 h1，textContent 改写文字。', 'current-code', action), cue('heading', '现在只看网页标题', '从“课程搜索”变成“XSS 已执行”，无需再次点击。')],
      [cue('current', '先沿这条路径回顾来源', '当前请求中的 q，经过 HTML，最终成为脚本。'), cue('sink', '再看修复点：escape(q)', '在这个 HTML 文本位置输出编码后，标签只作为文字显示。', 'sink', 'escape(q)')],
    ],
    stored: [
      [cue('input', '先看留言框：当前操作者是攻击者', '正常功能允许他向课程留言板投稿。'), cue('server', '再看服务端：目前还没有保存留言', '后面重点观察这个列表何时从空变为有内容。')],
      [cue('payload', '先看攻击者填入的 script 标签', '普通留言被换成了这段脚本。', 'payload', '<script>'), cue('input', '再看留言框：载荷尚未提交', '只填进表单，还不会影响另一位访客。')],
      [cue('button', '看“发布留言”：攻击者点击提交', '跟着鼠标看这一次 POST 是谁发出的。'), cue('route', '跟随 POST：留言正文送往服务端', '此时仍是攻击者的请求，受害者还没出现。')],
      [cue('sink', '先看保存操作：append(body)', '这行把输入留给后续请求；它不执行 JavaScript。', 'sink', 'comments.append(body)'), cue('server', '再看服务端列表：观察保存前后', '这一条记录会一直保留到后面的受害者访问。', 'storage', scriptPayload)],
      [cue('button', '角色已切换：受害者点的是正常入口', '按钮和 /stored 地址都不含攻击脚本。'), cue('route', '跟随普通 GET：受害者请求留言板', '载荷不在这次请求中；它还在旁边的服务端列表里。')],
      [cue('current', '先看响应：之前保存的脚本被读出来', '这是攻击者先前投稿的内容，混进了另一位用户的页面。', 'current-code', scriptPayload), cue('route', '跟随响应：旧留言进入受害者浏览器', '同一条服务端记录跨越了 POST 和后续 GET。')],
      [cue('current', '先看浏览器将执行的改标题代码', '页面解析遇到 script，就会执行这行。', 'current-code', action), cue('heading', '现在只看受害者网页的标题', '打开留言板就被改写；无须点击恶意留言。')],
      [cue('current', '先回顾两次独立的请求', '攻击者 POST 保存，受害者 GET 取出。'), cue('sink', '再看修复点：每条留言在输出时编码', '高亮的 escape(c) 使已保存的标签作为文字显示。', 'sink', 'escape(c)')],
    ],
    dom: [
      [cue('heading', '先看正常欢迎页', '页面根据 URL 片段显示 Alice。'), cue('address', '再看地址栏：名字在 # 后面', '这部分由浏览器保留，不放入 HTTP 请求目标。')],
      [cue('payload', '先看 img 上的 onerror', '无效图片触发 error 时，会执行这个事件处理器。', 'payload', 'onerror'), cue('current', '再看完整链接：载荷放在 # 后面', '它替换了刚才的 Alice。', 'current-code', '#' + encodeURIComponent(domPayload))],
      [cue('button', '看分享按钮：受害者打开链接', '跟着鼠标导航，完整片段留在地址栏。'), cue('route', '只看请求卡：GET /dom，没有片段', '服务端拿到的是固定页面的请求，不是红框载荷。')],
      [cue('current', '先看服务器返回的网站原有代码', '响应中有 innerHTML 这一行，但没有攻击者的 img。', 'current-code', 'innerHTML = name'), cue('route', '跟随响应：固定页面回到浏览器', '下一段才在客户端读取和处理 # 片段。')],
      [cue('sink', '先看危险写入点：innerHTML', '片段解码后的字符串被当作 HTML 解析。', 'sink', 'innerHTML = name'), cue('dom-event', '再看页面内容区：观察 img 节点的出现', '带 onerror 的元素已进入 DOM；下一段展开错误事件。')],
      [cue('dom-event', '先看图片失败：error 调用了 onerror', 'data:, 不是有效图片；事件就是这次执行的入口。'), cue('heading', '现在只看网页标题', '不需要再点击图片，也不需要额外的服务端响应。')],
      [cue('current', '先回顾客户端内的数据路径', '片段 → HTML 解析 → 图片事件 → 修改标题。'), cue('sink', '再看修复点：textContent', '按文字显示名字，就不会创建 img 或事件处理器。', 'sink', 'textContent')],
    ],
  };

  function sampleHtml(kind, safe = false) {
    const example = examples[kind];
    const head = '<!doctype html><meta charset="utf-8">';
    if (kind === 'dom') return head + '<h1>课程欢迎页</h1><div id="welcome"></div>\n<script>\nconst name = decodeURIComponent(location.hash.slice(1));\ndocument.getElementById("welcome").' + (safe ? 'textContent' : 'innerHTML') + ' = name;\n</script>';
    return head + '<h1>' + example.page + '</h1><div>' + (safe ? escape(example.payload) : example.payload) + '</div>';
  }

  if (typeof module !== 'undefined') module.exports = { examples, guidance, sampleHtml, duration };
  if (typeof document === 'undefined') return;
  document.querySelectorAll('[data-xss-demo]').forEach(initPlayer);

  function initPlayer(dialog) {
    const kind = dialog.dataset.xssDemo;
    dialog.querySelector('[data-xss-server-download]').href = '../../scripts/xss_minimal_server.py';
    const $ = (id) => document.getElementById('xss-' + kind + '-' + id);
    let index = 0, local = 0, playing = false, raf = 0, last = 0, rendered = '', opener;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) $('mode').value = 'manual';
    const total = () => examples[kind].stages.length * duration;
    const seconds = () => index * duration + local;
    const clock = (time) => String(Math.floor(time / 60)).padStart(2, '0') + ':' + String(Math.floor(time % 60)).padStart(2, '0');
    const put = (id, text) => { $(id).textContent = text; $(id).dataset.source = text; };
    let focusNode = null;

    function positionSpotlight() {
      if (!dialog.open || !focusNode) return;
      const box = focusNode.getBoundingClientRect(), body = dialog.querySelector('.xss-body').getBoundingClientRect();
      const shell = dialog.querySelector('.xss-shell').getBoundingClientRect();
      const top = Math.max(box.top, body.top + 5), bottom = Math.min(box.bottom, body.bottom - 5);
      const ring = $('spotlight');
      ring.hidden = bottom <= top;
      ring.style.left = (box.left - shell.left - 4) + 'px';
      ring.style.top = (top - shell.top - 4) + 'px';
      ring.style.width = (box.width + 8) + 'px';
      ring.style.height = (bottom - top + 8) + 'px';
    }

    function scrollToFocus() {
      if (!dialog.open || !focusNode) return;
      const body = dialog.querySelector('.xss-body'), bounds = body.getBoundingClientRect();
      const box = focusNode.getBoundingClientRect();
      if (box.top < bounds.top + 26) body.scrollTop += box.top - bounds.top - 30;
      else if (box.bottom > bounds.bottom - 12) body.scrollTop += Math.min(box.top - bounds.top - 30, box.bottom - bounds.bottom + 16);
    }

    function guideFocus(guide, arrived) {
      const targets = {
        browser: () => $('browser'), address: () => $('address-bar'),
        button: () => dialog.querySelector('[data-xss-target]'), input: () => $('viewport').querySelector('textarea'),
        heading: () => $('viewport').querySelector('h1'), 'dom-event': () => $('viewport').querySelector('.xss-dom-event') || $('viewport').querySelector('.xss-output'),
        payload: () => $('payload-panel'), sink: () => $('sink-panel'), current: () => $('current-panel'),
        route: () => $('route'), server: () => $('server'),
      };
      focusNode = targets[guide.target]();
      const region = focusNode && focusNode.closest('[data-xss-region]');
      dialog.querySelectorAll('[data-xss-region]').forEach((node) => node.classList.toggle('is-focus', node === region));
      dialog.dataset.focusTarget = guide.target;
      dialog.dataset.focusBeat = arrived ? '1' : '0';
      put('focus-title', guide.title); put('focus-hint', guide.hint);
      put('focus-count', arrived ? '本段 2 / 2' : '本段 1 / 2');
      put('focus-label', '↓ 当前观察');
      if (guide.field && guide.needle) {
        const code = $(guide.field), value = code.dataset.source, start = value.indexOf(guide.needle);
        if (start !== -1) code.innerHTML = escape(value.slice(0, start)) + '<mark>' + escape(guide.needle) + '</mark>' + escape(value.slice(start + guide.needle.length));
      }
      scrollToFocus();
    }

    function browserView(view, payloadVisible, executed, changed, errorSeen) {
      const example = examples[kind];
      const brand = '<div class="xss-site-brand">COURSE / 课程空间</div>';
      if (view === 'normal') return brand + '<h1>' + example.page + '</h1><div class="xss-output">' + (kind === 'dom' ? '欢迎，Alice' : '搜索：TLS') + '</div>';
      if (view === 'editor') return brand + '<h1>发布课程留言</h1><p>攻击者使用正常投稿功能</p><textarea readonly aria-label="攻击者的留言正文">' + escape(payloadVisible ? example.payload : '下周讨论 TLS') + '</textarea><button type="button" class="xss-target" data-xss-target>发布留言</button>';
      if (view === 'mail' || view === 'visitor') {
        const visitor = view === 'visitor';
        return '<div class="xss-site-brand">' + (visitor ? '课程门户 / 正常访问入口' : '收件箱 / 同学发来的分享') + '</div><div class="xss-message"><small>' + (visitor ? '受害者打开课程门户' : '新消息 · 课程分享') + '</small><strong>' + (visitor ? '查看大家的课程讨论' : '这份课程资料发给你') + '</strong><p>' + (visitor ? '点击下方入口，阅读同学的留言。' : '点开看看吧，课堂上会用到。') + '</p><button type="button" class="xss-target' + (payloadVisible && !visitor ? ' is-untrusted' : '') + '" data-xss-target>' + (visitor ? '打开课程留言板' : '查看课程资料') + '</button>' + (payloadVisible && !visitor ? '<small class="xss-annotation">教学标注：攻击者控制此链接的输入，外观仍像普通分享</small>' : '') + '</div>';
      }
      if (view === 'saved') return brand + '<h1>留言已提交</h1><p>攻击者的操作到此结束。</p><div class="xss-output">接下来切换到受害者的浏览器。<br>下方保留服务端已经保存的留言。</div>';
      if (view === 'waiting') return brand + '<h1>等待课程网站响应</h1><p>浏览器已发出请求，服务端正在组装 HTML。</p><div class="xss-output">脚本仍是文本，尚未在浏览器执行。</div>';
      const domNode = kind === 'dom' && (index > 4 || (index === 4 && changed));
      const content = executed ? 'JavaScript 已修改当前页面的 h1。<br>这就是本例的可见攻击后果。' : '课程页面内容区<br>解析、DOM 写入和事件执行将在对应步骤展开。';
      const event = domNode ? '<div class="xss-dom-event"><span aria-hidden="true">▧</span><div><code>&lt;img src="data:,"&gt;</code><small>浏览器内部 · 教学标注<br>' + (executed ? '图片解码失败 → error → onerror 已执行' : errorSeen ? '图片解码失败 → error → 调用 onerror' : 'innerHTML 已创建 img 节点 → 准备触发 error') + '</small></div></div>' : '';
      return brand + '<h1' + (executed ? ' class="xss-page-result"' : '') + '>' + (executed ? 'XSS 已执行' : example.page) + '</h1><p>' + (executed ? '同一个网站页面，标题已被攻击者脚本改写。' : 'HTML 已到达；接下来观察脚本的触发。') + '</p><div class="xss-output' + (executed ? ' is-executed' : '') + '">' + (domNode ? event : content) + '</div>';
    }

    function render() {
      const example = examples[kind], stage = example.stages[index], p = local / duration;
      const arrived = p >= 0.55, changed = p >= 0.72;
      const executed = stage.view === 'result' || (stage.execute && changed);
      const errorSeen = kind === 'dom' && (index > 5 || (index === 5 && p >= 0.2));
      const delivered = p >= 0.95;
      const key = [index, arrived, changed, delivered, errorSeen].join(':');
      if (key !== rendered) {
        rendered = key;
        put('demo-title', example.title);
        put('demo-context', example.context);
        put('browser-owner', kind === 'stored' && index < 4 ? '攻击者的浏览器' : '受害者的浏览器');
        let address = 'https://mail.example/inbox';
        if (kind === 'stored') address = index < 4 ? 'https://course.example/compose' : 'https://course.example/portal';
        if (stage.view === 'normal') address = kind === 'dom' ? 'https://course.example/dom#Alice' : 'https://course.example/reflected?q=TLS';
        if ((stage.click && arrived) || (kind === 'stored' ? index >= 5 : index >= 3)) address = example.url;
        put('address', address);
        const view = (stage.route === 'response' && !delivered) || (stage.saved && !changed) ? 'waiting' : stage.view;
        $('viewport').innerHTML = browserView(view, index >= 1, executed, changed, errorSeen);
        put('payload', index >= 1 ? example.payload : '下一步将展开攻击者输入；先观察正常页面与漏洞位置。');
        put('input-note', kind === 'dom' ? 'data:, 是无效图片数据；error 事件负责触发脚本。' : 'script 中的 JavaScript 只修改当前页面标题，便于观察。');
        put('sink-title', stage.fix ? '② 修复：按文本输出' : '② ' + (kind === 'dom' ? '前端漏洞代码' : '服务端漏洞代码（Python）'));
        put('sink', stage.fix ? example.fix : example.sink);
        put('sink-note', stage.fix ? '本例只展示纯文本，无需把用户输入解析为 HTML。下方可实际运行修复前后的样例。' : example.sinkNote);
        put('code-title', '③ ' + (stage.fix ? '路径回顾' : stage.showPayload ? '构造的完整 URL / 数据' : '当前请求、响应或执行代码'));
        put('current-code', stage.fix ? (kind === 'stored' ? 'POST → 服务端保存 → 另一位用户 GET\n→ HTML 中的 script → 修改 h1' : kind === 'dom' ? 'URL #片段 → decodeURIComponent\n→ innerHTML → img error → 修改 h1' : 'URL q → 服务端拼接 HTML\n→ HTML 中的 script → 修改 h1') : stage.showPayload ? (kind === 'stored' ? stage.code : example.url) : stage.code);
        put('step-number', String(index + 1).padStart(2, '0') + ' / ' + example.stages.length);
        put('step-title', stage.title);
        put('explanation', stage.text);
        put('observe', stage.observe);
        const saved = kind === 'stored' && (index > 3 || (index === 3 && changed));
        $('server').classList.toggle('has-payload', saved);
        put('server-state', saved ? '已保存 1 条留言；切换角色或进入后续请求时仍保留。' : kind === 'dom' ? '只返回固定 HTML；本例 # 片段中的载荷不在请求或响应中。' : kind === 'stored' ? '尚未保存攻击者的留言。' : '不保存载荷；q 仅用于生成这次响应。');
        put('storage', saved ? 'comments[0] = ' + example.payload : kind === 'stored' ? 'comments = []' : '');
        const browserIsAttacker = kind === 'stored' && index < 4;
        $('route').firstElementChild.textContent = browserIsAttacker ? '攻击者浏览器' : '受害者浏览器';
        $('route').classList.toggle('is-local', !stage.route);
        $('route').dataset.direction = stage.route || 'none';
        dialog.querySelectorAll('[data-xss-stage]').forEach((button, i) => {
          button.classList.toggle('is-complete', i < index);
          if (i === index) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current');
        });
        guideFocus(guidance[kind][index][arrived ? 1 : 0], arrived);
        if (arrived && !changed && stage.execute) put('focus-hint', '先盯住金框里的原始标题；接下来脚本会改写它。');
        if (arrived && !changed && stage.saved) put('focus-hint', '先看空列表；接下来服务端将保存这一条留言。');
        if (arrived && !changed && kind === 'dom' && index === 4) put('focus-hint', '先看页面内容区；接下来 innerHTML 会在这里创建 img 节点。');
      }
      const cursor = $('cursor'), target = dialog.querySelector('[data-xss-target]');
      cursor.style.opacity = stage.click && target ? '1' : '0';
      if (stage.click && target) {
        const bounds = $('browser').getBoundingClientRect(), box = target.getBoundingClientRect();
        const move = reduced ? 1 : Math.min(1, p / 0.5);
        const eased = move * move * (3 - 2 * move);
        cursor.style.left = (bounds.width * 0.85 + (box.left - bounds.left + box.width * 0.62 - bounds.width * 0.85) * eased) + 'px';
        cursor.style.top = (bounds.height * 0.86 + (box.top - bounds.top + box.height * 0.55 - bounds.height * 0.86) * eased) + 'px';
        cursor.querySelector('i').style.opacity = p >= 0.5 && p <= 0.7 ? '1' : '0';
        cursor.querySelector('i').style.transform = 'scale(' + (1 + Math.max(0, p - 0.5) * 4) + ')';
      }
      const packet = $('packet');
      const begin = 0.65, end = 0.95;
      const flow = Math.max(0, Math.min(1, (p - begin) / (end - begin)));
      put('packet', stage.packet || '');
      packet.style.opacity = stage.route && p >= begin ? '1' : '0';
      packet.style.left = ((stage.route === 'response' ? 1 - flow : flow) * 84 + 8) + '%';
      if (reduced) packet.style.left = stage.route === 'response' ? '8%' : '92%';
      positionSpotlight();
      $('progress').value = Math.round(seconds() / total() * 1000);
      put('time', clock(seconds()) + ' / ' + clock(total()));
      dialog.querySelector('[data-xss-prev]').disabled = index === 0;
      dialog.querySelector('[data-xss-next]').disabled = index === example.stages.length - 1;
      dialog.querySelector('[data-xss-play]').textContent = playing ? '暂停' : $('mode').value === 'manual' ? '播放本段' : '播放';
    }

    function stop() { playing = false; cancelAnimationFrame(raf); last = 0; }
    function tick(now) {
      if (!playing) return;
      if (last) local += Math.min(0.1, (now - last) / 1000) * Number($('speed').value);
      last = now;
      if (local >= duration) {
        if ($('mode').value === 'manual' || index === examples[kind].stages.length - 1) { local = duration; stop(); }
        else { local -= duration; index += 1; }
      }
      render();
      if (playing) raf = requestAnimationFrame(tick);
    }
    function play() {
      if (local >= duration) { local = 0; if ($('mode').value !== 'manual') index = 0; }
      playing = true; last = 0; render(); scrollToFocus(); positionSpotlight(); raf = requestAnimationFrame(tick);
    }
    function seek(stepIndex) { stop(); index = stepIndex; local = 0; render(); }
    function clearProof() {
      $('proof-frame').src = 'about:blank'; $('proof-source').textContent = ''; put('proof-status', '尚未运行');
    }
    function reset() {
      stop(); index = 0; local = 0; rendered = '';
      $('steps').innerHTML = examples[kind].stages.map((stage, i) => '<li><button type="button" data-xss-stage="' + i + '" aria-label="第 ' + (i + 1) + ' 段：' + stage.title + '">' + (i + 1) + ' ' + stage.label + '</button></li>').join('');
      clearProof(); $('proof').open = false; render();
    }
    document.querySelectorAll('[data-xss-open="' + kind + '"]').forEach((button) => button.addEventListener('click', () => {
      opener = button; reset(); dialog.showModal();
      document.body.classList.add('xss-demo-open'); $('demo-title').tabIndex = -1; $('demo-title').focus(); render(); scrollToFocus(); positionSpotlight();
    }));
    dialog.querySelector('[data-xss-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { stop(); clearProof(); document.body.classList.remove('xss-demo-open'); if (opener) opener.focus(); });
    dialog.addEventListener('cancel', stop);
    window.addEventListener('resize', () => { if (dialog.open) render(); });
    dialog.querySelector('.xss-body').addEventListener('scroll', positionSpotlight);
    $('steps').addEventListener('click', (event) => { const button = event.target.closest('[data-xss-stage]'); if (button) seek(Number(button.dataset.xssStage)); });
    dialog.querySelector('[data-xss-play]').addEventListener('click', () => { if (playing) { stop(); render(); } else play(); });
    dialog.querySelector('[data-xss-restart]').addEventListener('click', () => { seek(0); play(); });
    dialog.querySelector('[data-xss-prev]').addEventListener('click', () => seek(Math.max(0, index - 1)));
    dialog.querySelector('[data-xss-next]').addEventListener('click', () => seek(Math.min(examples[kind].stages.length - 1, index + 1)));
    $('mode').addEventListener('change', () => { stop(); render(); });
    $('progress').addEventListener('input', () => {
      stop(); const time = Number($('progress').value) / 1000 * total();
      index = Math.min(examples[kind].stages.length - 1, Math.floor(time / duration)); local = time - index * duration; render();
    });
    // The pictured button is also operable: replay its click, then stop at the segment boundary in manual mode.
    $('viewport').addEventListener('click', (event) => { if (event.target.closest('[data-xss-target]') && examples[kind].stages[index].click) { stop(); local = 0; play(); } });
    function runProof(safe) {
      stop(); render();
      const report = '<script>const report=()=>parent.postMessage({type:"xss-proof",title:document.querySelector("h1").textContent},"*");new MutationObserver(report).observe(document.documentElement,{subtree:true,childList:true,characterData:true});addEventListener("load",report);</script>';
      const html = '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; img-src data:; style-src \'unsafe-inline\';">' + sampleHtml(kind, safe).replace('<!doctype html><meta charset="utf-8">', '') + report;
      $('proof-source').textContent = html;
      $('proof-status').dataset.safe = String(safe);
      put('proof-status', '等待浏览器实际执行…');
      $('proof-frame').src = 'data:text/html;charset=utf-8,' + encodeURIComponent(html) + (kind === 'dom' ? '#' + encodeURIComponent(examples.dom.payload) : '');
    }
    dialog.querySelector('[data-xss-run]').addEventListener('click', () => runProof(false));
    dialog.querySelector('[data-xss-safe]').addEventListener('click', () => runProof(true));
    window.addEventListener('message', (event) => {
      if (event.source !== $('proof-frame').contentWindow || !event.data || event.data.type !== 'xss-proof') return;
      put('proof-status', event.data.title === 'XSS 已执行' ? '已验证：注入脚本确实修改了标题。' : $('proof-status').dataset.safe === 'true' ? '修复后：标题保持原样，载荷仅显示为文字。' : '页面已加载，等待载荷触发…');
    });
  }
})();
