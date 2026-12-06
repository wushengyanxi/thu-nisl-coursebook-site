'use strict';

(() => {
  const trigger = document.querySelector('[data-proxy-open]');
  const dialog = document.getElementById('proxy-demo');
  if (!trigger || !dialog) return;

  const $ = (selector) => dialog.querySelector(selector);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const segments = [
    {
      title: '先认识正向代理和 Squid', duration: 7,
      description: '正向代理替浏览器连接目标网站；Squid 是可用于搭建这类代理的开源软件项目。本例先在机房浏览器中配置它。',
      owner: '浏览器设置', label: '访问前的条件',
      message: 'HTTP/HTTPS 代理：proxy.school.example:3128\n用户打开：https://docs.python.org/3/library/ssl.html',
      note: 'proxy.school.example 是教学用地址。这里配置的是浏览器的 Web 代理，不是整台电脑的所有网络流量。',
      visible: '浏览器已选择 Squid 作为代理。', hidden: '尚未建立 HTTPS 隧道。',
      from: 12, to: 12, packet: '', focus: 'browser',
    },
    {
      title: '浏览器请求建立隧道', duration: 8,
      description: '浏览器把目标主机和端口发给 Squid；CONNECT 请求中没有页面路径。',
      owner: '浏览器 → Squid', label: 'HTTP CONNECT 请求',
      message: 'CONNECT docs.python.org:443 HTTP/1.1\nHost: docs.python.org:443',
      note: 'CONNECT 的意思是：请代理连接 docs.python.org 的 443 端口，然后替我转送隧道中的字节。',
      visible: '目标主机 docs.python.org；目标端口 443。', hidden: 'CONNECT 中没有 /3/library/ssl.html。',
      from: 12, to: 50, packet: 'CONNECT', focus: 'browser',
    },
    {
      title: 'Squid 检查并连接网站', duration: 9,
      description: '代理根据访问控制策略作出决定，然后从自己的网络出口连接目标网站。',
      owner: 'Squid', label: '访问控制与出站连接',
      message: '来源：10.20.5.24（机房终端）\n目标：docs.python.org:443\n访问控制：允许\n出站 TCP：连接目标网站的 443 端口',
      note: '策略只是本例的假设。这里由 Squid 发起到网站的 TCP 连接；网站看到的是代理的出口地址。',
      visible: '客户端地址、CONNECT 的目标主机和端口，以及是否允许连接。', hidden: 'HTTPS 页面路径和正文仍未经过代理解析。',
      from: 50, to: 88, packet: '出站 TCP', focus: 'squid', delay: .3,
    },
    {
      title: '代理确认隧道已建立', duration: 7,
      description: '目标连接建立后，Squid 向浏览器返回 200。这个 200 来自代理，不是网页的响应。',
      owner: 'Squid → 浏览器', label: 'CONNECT 响应',
      message: 'HTTP/1.1 200 Connection Established',
      note: '从现在起，代理在两条 TCP 连接之间转发字节；浏览器可以通过这条隧道与网站通信。',
      visible: '隧道已经建立，连接仍然经过 Squid。', hidden: '代理尚未得到页面的 HTTP 内容。',
      from: 50, to: 12, packet: '200 建立隧道', focus: 'squid',
    },
    {
      title: '浏览器与网站完成 TLS 握手', duration: 8,
      description: '握手消息穿过 Squid；浏览器验证网站证书，双方建立加密会话。',
      owner: '浏览器 ⇄ 目标网站', label: '经隧道转发 TLS 握手',
      message: '浏览器 → TLS ClientHello\n网站 → TLS ServerHello、证书\n浏览器验证证书 → 建立加密会话',
      note: '普通 CONNECT 模式下，Squid 转发 TLS 流量，但不替浏览器解密网页请求。',
      visible: 'CONNECT 的目标、连接状态和经过隧道的数据量。', hidden: 'TLS 保护的 HTTP 路径、Cookie 和页面正文。',
      from: 12, to: 88, packet: 'ClientHello', returnPacket: 'ServerHello', focus: 'origin',
    },
    {
      title: '加密的页面请求经过代理', duration: 9,
      description: '浏览器知道要访问的具体路径；它先用 TLS 加密请求，Squid 只转发密文。',
      owner: '浏览器视角', label: '加密前的页面请求',
      message: 'GET /3/library/ssl.html HTTP/1.1\nHost: docs.python.org',
      note: '这里用 HTTP/1.1 写出浏览器加密前的请求；实际也可能协商 HTTP/2。线路上传输的是 TLS 密文，Squid 无法直接读取这段 GET。',
      visible: '隧道中的加密数据正在流向 docs.python.org:443。', hidden: 'GET 路径 /3/library/ssl.html 和请求头内容。',
      from: 12, to: 88, packet: 'TLS 密文', focus: 'origin',
    },
    {
      title: '网站响应，浏览器显示页面', duration: 9,
      description: '网站把响应加密后送回。Squid 转发密文，浏览器解密并显示文档页面。',
      owner: '目标网站 → 浏览器', label: '加密响应',
      message: '网站生成页面响应\n→ 通过 TLS 加密\n→ Squid 转发密文\n→ 浏览器解密并显示页面',
      note: '网站看到来自 Squid 出口的连接。浏览器仍是实际的阅读者；Squid 是它访问外网时使用的正向代理。',
      visible: '响应数据经过了代理，代理可知道传输量和连接时长。', hidden: '未解密的页面正文和具体文章内容。',
      from: 88, to: 12, packet: '加密响应', focus: 'browser',
    },
  ];
  let total = 0;
  segments.forEach((segment) => { segment.start = total; total += segment.duration; segment.end = total; });

  const events = [...dialog.querySelectorAll('#proxy-demo-events li')];
  const packet = $('#proxy-demo-packet');
  const scrubber = $('#proxy-scrubber');
  const pauseButton = $('[data-proxy-pause]');
  const modeButton = $('[data-proxy-mode]');
  const speedSelect = $('#proxy-speed');
  let time = 0;
  let playing = false;
  let mode = 'auto';
  let speed = 1;
  let frame = null;
  let lastStamp = 0;
  let closingTimer = null;
  let scrubWasPlaying = false;

  const clamp = (value) => Math.max(0, Math.min(1, value));
  const ease = (value) => { const n = clamp(value); return n * n * (3 - 2 * n); };
  const formatTime = (value) => '00:' + String(Math.floor(value)).padStart(2, '0');
  function locate() {
    const index = Math.max(0, segments.findIndex((segment) => time < segment.end));
    const phase = time >= total ? segments.length - 1 : index;
    return { phase, segment: segments[phase], local: time - segments[phase].start };
  }

  function render() {
    const { phase, segment, local } = locate();
    const fraction = clamp(local / segment.duration);
    $('#proxy-step-number').textContent = '动画 ' + String(phase + 1).padStart(2, '0') + ' / 07 · ' + formatTime(segment.start) + '—' + formatTime(segment.end) + ' · ' + (mode === 'auto' ? '自动播放' : '手动逐段');
    $('#proxy-step-title').textContent = segment.title;
    $('#proxy-step-description').textContent = segment.description;
    $('#proxy-message-owner').textContent = segment.owner;
    $('#proxy-message-label').textContent = segment.label;
    $('#proxy-message').textContent = segment.message.slice(0, Math.max(0, Math.ceil(segment.message.length * clamp(fraction / .58))));
    $('#proxy-message-note').textContent = segment.note;
    $('#proxy-message-note').style.opacity = String(clamp((fraction - .3) / .3));
    const observed = phase > 0 && fraction < .78 ? segments[phase - 1] : segment;
    $('#proxy-visible p').textContent = observed.visible;
    $('#proxy-hidden p').textContent = observed.hidden;
    $('#proxy-visible').classList.toggle('is-ready', observed !== segments[0]);
    $('#proxy-hidden').classList.toggle('is-ready', observed !== segments[0]);
    events.forEach((item, index) => {
      item.classList.toggle('is-active', index === phase);
      item.classList.toggle('is-complete', index < phase || (index === phase && fraction >= .99));
    });
    dialog.querySelectorAll('.proxy-demo-node').forEach((node) => node.classList.remove('is-active'));
    const focus = segment.returnPacket && fraction > .5 ? 'browser' : segment.focus;
    $('.proxy-demo-' + focus).classList.add('is-active');
    if (segment.packet) {
      const travel = clamp((fraction - (segment.delay || 0)) / (1 - (segment.delay || 0)));
      const position = segment.returnPacket && travel > .5
        ? segment.to + (segment.from - segment.to) * ease((travel - .5) * 2)
        : segment.from + (segment.to - segment.from) * ease(segment.returnPacket ? travel * 2 : travel);
      packet.textContent = segment.returnPacket && travel > .5 ? segment.returnPacket : segment.packet;
      packet.style.left = position + '%';
      packet.style.opacity = String(clamp(fraction * 9) * clamp((1 - fraction) * 12));
      packet.classList.add('is-visible');
    } else {
      packet.classList.remove('is-visible');
    }
    $('#proxy-time-now').textContent = formatTime(time);
    scrubber.value = String(Math.round(time / total * 1000));
    pauseButton.textContent = playing ? '暂停' : '继续';
    pauseButton.disabled = mode === 'manual' && time >= segment.end - .01;
    modeButton.textContent = mode === 'auto' ? '自动播放' : '手动逐段';
    modeButton.setAttribute('aria-label', '当前模式：' + modeButton.textContent + '；点击切换');
    $('[data-proxy-prev]').disabled = phase === 0;
    $('[data-proxy-next]').disabled = phase === segments.length - 1;
  }

  function stop() {
    playing = false;
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    lastStamp = 0;
  }
  function tick(stamp) {
    if (!playing || !dialog.open) return;
    const { segment } = locate();
    const limit = mode === 'manual' ? segment.end - .005 : total;
    if (lastStamp) time = Math.min(limit, time + Math.min(.08, (stamp - lastStamp) / 1000) * speed);
    lastStamp = stamp;
    if (time >= limit) stop();
    render();
    if (playing) frame = requestAnimationFrame(tick);
  }
  function play() {
    if (time >= total) time = 0;
    if (reducedMotion.matches) {
      const { segment } = locate();
      time = segment.end - .005;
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
    document.body.classList.add('proxy-demo-open');
    time = 0;
    $('#proxy-time-total').textContent = formatTime(total);
    if (mode === 'auto' && !reducedMotion.matches) play();
    else render();
  });
  $('[data-proxy-close]').addEventListener('click', closeDemo);
  $('[data-proxy-restart]').addEventListener('click', () => seek(0, true));
  pauseButton.addEventListener('click', () => { if (playing) { stop(); render(); } else play(); });
  $('[data-proxy-prev]').addEventListener('click', () => {
    const { phase } = locate();
    seek(segments[Math.max(0, phase - 1)].start, true);
  });
  $('[data-proxy-next]').addEventListener('click', () => {
    const { phase } = locate();
    seek(segments[Math.min(segments.length - 1, phase + 1)].start, true);
  });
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
    document.body.classList.remove('proxy-demo-open');
    stop();
    trigger.focus();
  });
})();
