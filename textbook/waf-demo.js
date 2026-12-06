'use strict';

(() => {
  const trigger = document.querySelector('[data-waf-open]');
  const dialog = document.getElementById('waf-demo');
  if (!trigger || !dialog) return;

  const $ = (selector) => dialog.querySelector(selector);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const encoder = new TextEncoder();
  const host = 'shop.example.test';
  const sqlPattern = /'\s*OR\s+1\s*=\s*1\b/i;
  const objectPattern = /O:\d+:"[A-Za-z_]\w*":\d+:\{/;
  const rules = [
    { element: $('#waf-rule-sql'), state: $('#waf-rule-sql-state'), pattern: sqlPattern },
    { element: $('#waf-rule-object'), state: $('#waf-rule-object-state'), pattern: objectPattern },
  ];
  const serializedObject = 'O:8:"UserRole":1:{s:4:"role";s:5:"admin";}';
  const examples = [
    {
      name: '商品查询', method: 'GET', target: '/api/products?category=network&sort=price_asc&page=2',
      focus: 'category', body: '', contentType: '',
      story: '用户筛选网络类商品，按价格升序查看第 2 页。',
      lineMeaning: 'GET 表示读取；/api/products 是商品接口；问号后的三个参数分别指定分类、排序和页码。',
      headersMeaning: 'Host 是目标站点；Accept 表示希望收到 JSON；User-Agent 标识发起请求的客户端。',
      bodyMeaning: '这条 GET 请求没有请求体。筛选条件已经写在请求行的 URL 中。',
      outcome: '两条规则都没有命中，WAF 把请求转发给内网商品服务。',
    },
    {
      name: '修改资料', method: 'PATCH', target: '/api/profile',
      focus: 'displayName', body: JSON.stringify({ displayName: '李华', locale: 'zh-CN' }), contentType: 'application/json; charset=utf-8',
      story: '用户在个人资料页点击“保存”：将显示名称设为“李华”，界面语言设为“中文（中国）”。',
      lineMeaning: 'PATCH 表示修改已有资料中的部分字段；/api/profile 是个人资料接口，HTTP/1.1 是协议版本。',
      headersMeaning: 'Content-Type 告诉接收方按 UTF-8 JSON 解析请求体；Accept 表示希望收到 JSON 响应。',
      bodyMeaning: '空行后的 JSON 才是修改内容：displayName 对应显示名称“李华”，locale=zh-CN 对应中文（中国）。',
      outcome: '两条规则都没有命中，WAF 把资料修改请求转发给内网应用。',
    },
    {
      name: 'SQL 注入', method: 'POST', target: '/api/login',
      focus: 'username', body: new URLSearchParams({ username: "admin' OR 1=1-- -", password: 'example123' }).toString(),
      contentType: 'application/x-www-form-urlencoded',
      story: '攻击者在登录表单的用户名中填入注入语句，试图改变后端的登录查询条件。',
      lineMeaning: 'POST /api/login 表示向登录接口提交表单；攻击内容不在 URL 中，而在下面的请求体中。',
      headersMeaning: 'Content-Type 表明请求体使用表单编码；WAF 会按这种格式提取 username 和 password。',
      bodyMeaning: 'username 解码后是 admin\' OR 1=1-- -；单引号、恒真条件和注释符可能影响直接拼接的 SQL。',
      outcome: 'R1 命中解析后的 username。WAF 在边界返回 403，这条请求没有到达内网应用。',
    },
    {
      name: '反序列化', method: 'POST', target: '/api/profile/import',
      focus: 'state', body: new URLSearchParams({ state: serializedObject }).toString(),
      contentType: 'application/x-www-form-urlencoded',
      story: '攻击者向资料导入接口提交伪造的 UserRole 对象，试图把 role 属性设为 admin。',
      lineMeaning: 'POST /api/profile/import 表示向资料导入接口提交内容；参数放在请求体中。',
      headersMeaning: 'Content-Type 表明这是表单数据；WAF 会先解码 state 的百分号编码。',
      bodyMeaning: 'state 解码后是 PHP 序列化对象。只有后端不安全地反序列化并信任其中属性时，才会产生相应风险。',
      outcome: 'R2 命中 PHP 对象标记 O:8:"UserRole":1:{。WAF 返回 403，请求没有到达内网应用。',
    },
  ];

  function extractFields(example) {
    const fields = [...new URL(example.target, 'https://' + host).searchParams.entries()];
    if (!example.body) return fields;
    if (example.contentType.startsWith('application/json')) {
      return fields.concat(Object.entries(JSON.parse(example.body)).map(([key, value]) => [key, String(value)]));
    }
    return fields.concat([...new URLSearchParams(example.body).entries()]);
  }

  function rawRequest(example) {
    const lines = [example.method + ' ' + example.target + ' HTTP/1.1', 'Host: ' + host,
      'User-Agent: THU-NISL-Lab/1.0 (THU@NISL)', 'Accept: application/json'];
    if (example.body) {
      lines.push('Content-Type: ' + example.contentType,
        'Content-Length: ' + encoder.encode(example.body).length);
    }
    lines.push('Connection: keep-alive');
    return lines.join('\r\n') + '\r\n\r\n' + example.body;
  }

  examples.forEach((example) => {
    example.fields = extractFields(example);
    example.value = example.fields.find(([key]) => key === example.focus)[1];
    example.matches = rules.map(({ pattern }) =>
      example.fields.map(([, value]) => pattern.exec(value)).find(Boolean) || null);
    example.hitIndex = example.matches.findIndex(Boolean);
    example.raw = rawRequest(example);
  });
  if (examples.some((example, index) => (example.hitIndex >= 0) !== (index >= 2))) {
    throw new Error('WAF 演示请求与规则不一致');
  }

  const segments = [{ title: '先看 WAF 所在的位置', duration: 8 }]
    .concat(examples.map((example) => ({ title: example.name, duration: 14 })));
  let total = 0;
  segments.forEach((segment) => { segment.start = total; total += segment.duration; segment.end = total; });

  const stage = $('#waf-stage');
  const packet = $('#waf-moving-request');
  const caseButtons = [...dialog.querySelectorAll('[data-waf-case]')];
  const scrubber = $('#waf-scrubber');
  const pauseButton = $('[data-waf-pause]');
  const modeButton = $('[data-waf-mode]');
  const speedSelect = $('#waf-speed');
  let time = 0;
  let playing = false;
  let mode = 'auto';
  let speed = 1;
  let frame = null;
  let lastStamp = 0;
  let scrubWasPlaying = false;
  let closingTimer = null;

  const clamp = (value) => Math.max(0, Math.min(1, value));
  const ease = (value) => { const t = clamp(value); return t * t * (3 - 2 * t); };
  const formatTime = (seconds) => {
    const value = Math.floor(seconds);
    return String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(value % 60).padStart(2, '0');
  };
  const setText = (selector, value) => {
    const node = $(selector);
    if (node.textContent !== value) node.textContent = value;
  };

  function locate() {
    const index = segments.findIndex((segment) => time < segment.end - .001);
    const phase = index < 0 ? segments.length - 1 : index;
    return { phase, local: Math.max(0, time - segments[phase].start) };
  }

  function showValue(node, value, match) {
    const key = value + '|' + (match ? match[0] : '');
    if (node.dataset.rendered === key && node.textContent === value) return;
    node.dataset.rendered = key;
    node.replaceChildren();
    if (!match) { node.textContent = value; return; }
    const index = value.indexOf(match[0]);
    if (index < 0) { node.textContent = value; return; }
    node.append(document.createTextNode(value.slice(0, index)));
    const mark = document.createElement('mark');
    mark.textContent = match[0];
    node.append(mark, document.createTextNode(value.slice(index + match[0].length)));
  }

  function setRule(rule, state) {
    rule.element.classList.toggle('is-scanning', state === '正在比对');
    rule.element.classList.toggle('is-clear', state === '未命中');
    rule.element.classList.toggle('is-hit', state === '命中');
    rule.state.textContent = state;
  }

  function renderIntro(local) {
    $('.waf-route').style.setProperty('--route-fill', '0%');
    packet.className = 'waf-moving-request';
    packet.style.opacity = '';
    $('#waf-route-block').classList.remove('is-visible');
    setText('#waf-step-label', '动画 01 / 05 · ' + formatTime(time) + '—' + formatTime(total));
    setText('#waf-step-title', '客户端 → WAF → 内网应用');
    setText('#waf-step-description', local < 2.5
      ? '外部请求先到 WAF。这里假定 WAF 已终止 HTTPS，因而能够读取 HTTP 内容。'
      : local < 5
        ? 'WAF 根据请求行与 Content-Type 提取查询参数或请求体字段。'
        : '把提取出的参数值依次与 R1、R2 比较：命中则拒绝，均未命中才转发。');
    setText('#waf-request-name', '等待第一条请求');
    setText('#waf-request-story', '先认识 HTTP 报文');
    setText('#waf-raw-request', 'HTTP 请求将依次从左侧进入。\n\n本演示有两条正常业务请求、\n一条 SQL 注入请求和一条\n携带 PHP 序列化对象的请求。');
    setText('#waf-meaning-line', '第一行写明请求方法、访问路径和 HTTP 版本。');
    setText('#waf-meaning-headers', '接下来的各行说明目标站点、数据格式等信息。');
    setText('#waf-meaning-body', '空行之后才是可选的请求体；GET 查询也可把参数写在 URL 中。');
    $('#waf-extracted').classList.remove('is-visible');
    setText('#waf-parameter-name', '尚未提取');
    setText('#waf-parameter-value', '—');
    setText('#waf-parameter-note', 'WAF 看的是解析后的参数值，而不只是原始报文字节。');
    rules.forEach((rule) => setRule(rule, '待检查'));
    setText('#waf-rule-explain', '本例依次比较两条规则：R1 识别特定 SQL 片段，R2 识别 PHP 序列化对象标记。');
    setText('#waf-result-heading', '等待检查');
    setText('#waf-result-stamp', '等待');
    $('#waf-result-stamp').className = 'waf-result-stamp';
    setText('#waf-result-description', '请求进入 WAF 后，先解析参数，再依次检查规则。');
    setText('#waf-result-log', '内网应用尚未接收请求。');
    stage.dataset.intro = 'true';
    $('.waf-route-client').style.opacity = local > .6 ? '1' : '.3';
    $('.waf-route-filter').style.opacity = local > 2.6 ? '1' : '.3';
    $('.waf-route-origin').style.opacity = local > 5 ? '1' : '.3';
  }

  function renderCase(example, index, local) {
    const blocked = example.hitIndex >= 0;
    const inspected = local >= 3;
    const firstDone = local >= 6;
    const secondDone = local >= 8 && example.hitIndex !== 0;
    const matchedNow = blocked && (example.hitIndex === 0 ? firstDone : secondDone);
    const decided = local >= 9.5;
    stage.dataset.intro = 'false';
    dialog.querySelectorAll('.waf-route-node').forEach((node) => { node.style.opacity = '1'; });
    setText('#waf-step-label', '动画 ' + String(index + 2).padStart(2, '0') + ' / 05 · ' + formatTime(time) + '—' + formatTime(total) + (mode === 'manual' ? ' · 手动逐段' : ' · 自动播放'));
    setText('#waf-step-title', '请求 ' + (index + 1) + '：' + example.name);
    const description = local < 3 ? '客户端将完整 HTTP 报文送到 WAF。先看请求行、请求头和请求体。'
      : local < 5 ? 'WAF 按请求类型提取参数；表单中的百分号编码在解析后恢复为实际字符。'
        : local < 6.5 ? '先将提取出的参数值与 SQL 注入规则 R1 比较。'
          : local < 9.5 ? example.hitIndex === 0 ? 'R1 找到了匹配片段，WAF 不再检查下一条规则。' : 'R1 未命中，再检查 PHP 对象规则 R2。'
            : example.outcome;
    setText('#waf-step-description', description);
    setText('#waf-request-name', example.method + ' ' + example.target.split('?')[0]);
    setText('#waf-request-story', example.story);
    setText('#waf-raw-request', example.raw);
    setText('#waf-meaning-line', example.lineMeaning);
    setText('#waf-meaning-headers', example.headersMeaning + (example.body
      ? ' Content-Length=' + encoder.encode(example.body).length + '，是请求体的 UTF-8 字节数。'
      : ' Connection: keep-alive 表示希望复用连接。'));
    setText('#waf-meaning-body', example.bodyMeaning);
    const extracted = $('#waf-extracted');
    extracted.classList.toggle('is-visible', inspected);
    setText('#waf-parameter-name', inspected ? example.focus + ' · 已提取 ' + example.fields.length + ' 个参数' : '正在解析请求');
    showValue($('#waf-parameter-value'), inspected ? example.value : '—', matchedNow ? example.matches[example.hitIndex] : null);
    setText('#waf-parameter-note', example.contentType.startsWith('application/x-www-form-urlencoded')
      ? '表单参数经过 URL 解码后检查。' : example.contentType.startsWith('application/json')
        ? 'JSON 请求体按字段解析后检查。' : 'URL 查询串按键值对解析后检查。');
    setRule(rules[0], local < 5 ? '待检查' : !firstDone ? '正在比对' : example.matches[0] ? '命中' : '未命中');
    setRule(rules[1], example.hitIndex === 0 && firstDone ? '不再检查' : local < 6.5 ? '待检查' : !secondDone ? '正在比对' : example.matches[1] ? '命中' : '未命中');
    setText('#waf-rule-explain', !inspected ? '先提取参数，再逐条比较。'
      : !decided && matchedNow ? '高亮部分与规则匹配；命中后执行拒绝动作。'
        : !decided ? '没有匹配时继续检查下一条规则。'
          : blocked ? '规则命中 → 拒绝，不转发到内网。' : '两条规则均未命中 → 转发给内网应用。');
    setText('#waf-result-heading', decided ? (blocked ? '命中规则，拒绝' : '均未命中，转发') : '正在检查');
    setText('#waf-result-stamp', decided ? (blocked ? '403 拒绝' : '放行 →') : '检查中');
    $('#waf-result-stamp').className = 'waf-result-stamp' + (decided ? blocked ? ' is-blocked' : ' is-allowed' : '');
    setText('#waf-result-description', decided ? example.outcome : 'WAF 尚未完成两条规则的检查。');
    setText('#waf-result-log', decided ? blocked ? '内网应用：未收到这条请求。' : '内网应用：已收到转发的请求。' : '内网应用：等待 WAF 决策。');

    const travel = ease(local / 3);
    const exit = ease((local - 9.5) / 3.5);
    const x = local < 3 ? 10 + travel * 40 : blocked ? 50 : 50 + exit * 40;
    packet.style.left = x + '%';
    packet.style.top = (blocked ? 87 + exit * 37 : 87) + 'px';
    packet.style.opacity = blocked && local > 11 ? String(1 - ease((local - 11) / 1.5)) : '';
    $('.waf-route').style.setProperty('--route-fill', (x - 10) / 80 * 100 + '%');
    packet.textContent = '请求 ' + String(index + 1).padStart(2, '0');
    packet.className = 'waf-moving-request is-visible' + (decided ? blocked ? ' is-blocked' : ' is-allowed' : '');
    $('#waf-route-block').classList.toggle('is-visible', blocked && local >= 12.3);
  }

  function render() {
    const { phase, local } = locate();
    if (phase === 0) renderIntro(local);
    else renderCase(examples[phase - 1], phase - 1, local);
    caseButtons.forEach((button, index) => {
      const end = segments[index + 1].end;
      const done = time >= end - .01 || (phase === index + 1 && local >= 9.5);
      button.classList.toggle('is-active', phase === index + 1);
      button.classList.toggle('is-allowed', done && examples[index].hitIndex < 0);
      button.classList.toggle('is-blocked', done && examples[index].hitIndex >= 0);
      setText('#waf-case-state-' + index, done ? examples[index].hitIndex < 0 ? '已放行' : '已拦截' : '待检查');
    });
    $('#waf-time-now').textContent = formatTime(time);
    scrubber.value = String(Math.round(time / total * 1000));
    pauseButton.textContent = playing ? '暂停' : '继续';
    pauseButton.disabled = mode === 'manual' && time >= segments[phase].end - .01;
    modeButton.textContent = mode === 'auto' ? '自动播放' : '手动逐段';
    modeButton.setAttribute('aria-label', '当前模式：' + modeButton.textContent + '；点击切换');
    $('[data-waf-prev]').disabled = phase === 0;
    $('[data-waf-next]').disabled = phase === segments.length - 1;
  }

  function stop() {
    playing = false;
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    lastStamp = 0;
  }

  function tick(stamp) {
    if (!playing || !dialog.open) return;
    const { phase } = locate();
    const limit = mode === 'manual' ? segments[phase].end - .005 : total;
    if (lastStamp) time = Math.min(limit, time + Math.min(.08, (stamp - lastStamp) / 1000) * speed);
    lastStamp = stamp;
    if (time >= limit) stop();
    render();
    if (playing) frame = requestAnimationFrame(tick);
  }

  function play() {
    if (time >= total) time = 0;
    if (reducedMotion.matches) {
      const { phase } = locate();
      time = segments[phase].end - .005;
      render();
      return;
    }
    if (playing) return;
    playing = true;
    lastStamp = 0;
    render();
    frame = requestAnimationFrame(tick);
  }

  function seek(nextTime, resume = playing) {
    stop();
    time = Math.max(0, Math.min(total, nextTime));
    render();
    if (resume && time < total) play();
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
    document.body.classList.add('waf-demo-open');
    time = 0;
    $('#waf-time-total').textContent = formatTime(total);
    if (mode === 'auto' && !reducedMotion.matches) play();
    else render();
  });
  $('[data-waf-close]').addEventListener('click', closeDemo);
  $('[data-waf-restart]').addEventListener('click', () => seek(0, true));
  pauseButton.addEventListener('click', () => { if (playing) { stop(); render(); } else play(); });
  $('[data-waf-prev]').addEventListener('click', () => {
    const { phase } = locate();
    seek(segments[Math.max(0, phase - 1)].start, true);
  });
  $('[data-waf-next]').addEventListener('click', () => {
    const { phase } = locate();
    seek(segments[Math.min(segments.length - 1, phase + 1)].start, true);
  });
  caseButtons.forEach((button, index) => button.addEventListener('click', () => seek(segments[index + 1].start, true)));
  modeButton.addEventListener('click', () => {
    mode = mode === 'auto' ? 'manual' : 'auto';
    if (mode === 'auto' && !playing) play();
    else render();
  });
  speedSelect.addEventListener('change', () => { speed = Number(speedSelect.value); });
  scrubber.addEventListener('input', () => {
    if (!scrubber.dataset.dragging) { scrubWasPlaying = playing; scrubber.dataset.dragging = 'true'; }
    stop();
    time = Number(scrubber.value) / 1000 * total;
    render();
  });
  scrubber.addEventListener('change', () => {
    delete scrubber.dataset.dragging;
    if (scrubWasPlaying && time < total) play();
    scrubWasPlaying = false;
  });
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeDemo(); });
  dialog.addEventListener('click', (event) => { if (event.target === dialog) closeDemo(); });
  dialog.addEventListener('close', () => {
    window.clearTimeout(closingTimer);
    dialog.classList.remove('is-closing');
    document.body.classList.remove('waf-demo-open');
    stop();
    trigger.focus();
  });
})();
