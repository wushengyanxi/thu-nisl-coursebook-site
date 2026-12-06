'use strict';

(() => {
  const trigger = document.querySelector('[data-clickjack-open]');
  const dialog = document.getElementById('clickjack-demo');
  if (!trigger || !dialog) return;
  const $ = (name) => dialog.querySelector('[data-cj-' + name + ']');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const segments = [
    { title: '先正常登录：浏览器如何记住小林的身份？', duration: 12,
      description: '小林的云盘里有一个私人文件 research.docx（ID 42）。先看正常登录：云盘验证身份、下发会话 Cookie，浏览器保存它。',
      caption: '文件和权限保存在云盘服务器。浏览器保存的是会话标识；云盘通过它把后续请求关联到小林的账户。',
      owner: '用户浏览器 ⇄ 云盘服务器', label: '正常登录建立会话',
      tasks: ['小林向云盘正常登录', '云盘验证身份并下发 Cookie', '浏览器保存云盘的会话标识'],
      code: '用户 → 云盘：正常登录\n服务器验证身份\nresearch.docx：仅小林可访问' },
    { title: '攻击者知道页面地址，但没有文件权限', duration: 7,
      description: '假设攻击者已掌握文件 ID 42 和分享页的按钮位置。它准备礼包网页，诱导小林访问；浏览器里仍保存着云盘会话。',
      caption: '攻击者只能布置 gifts.example 的页面。它预先知道分享页地址，却不能以自己的身份访问小林的私人文件。',
      owner: '攻击者控制的外层页面', label: '准备诱饵与嵌入地址',
      tasks: ['预先掌握文件 ID 42', '了解分享页面的按钮位置', '用礼包页面诱导小林访问'],
      code: '<iframe>\n  cloud.example/files/42/share\n</iframe>\n只指定地址，不读取云盘 Cookie' },
    { title: '加载 iframe：浏览器按规则携带云盘 Cookie', duration: 12,
      description: '暂时拿开诱饵，观察页面加载。iframe 指定云盘地址；浏览器向云盘发出 GET 请求，按 Cookie 规则附带已有的会话标识。',
      caption: '本例假设跨站 iframe 中可以使用该会话。Cookie 发往 cloud.example；外层 gifts.example 并不因此获得 Cookie 或跨源页面的读取权限。',
      owner: '用户浏览器 → 云盘服务器', label: '加载真正的分享设置页',
      tasks: ['浏览器向云盘发出 GET 请求', '云盘用会话识别小林并检查权限', 'iframe 显示已登录的真实页面'],
      code: 'GET /files/42/share\nHost: cloud.example\nCookie: session=<会话标识>' },
    { title: '盖上礼物遮罩，让两个按钮完全重合', duration: 8,
      description: '云盘页面加载完成后，攻击脚本把礼包遮罩铺在 iframe 上方，让“领取阅读礼包”与“确认公开分享”重合。',
      caption: '遮罩使用 pointer-events: none：它挡住视线，但不接收鼠标事件。底下仍是云盘自己的分享按钮。',
      owner: '攻击者控制外层布局', label: '只伪装用户看到的内容',
      tasks: ['嵌入真正的云盘分享页', '对齐真实按钮与诱饵按钮', '覆盖不接收点击的礼包遮罩'],
      code: '诱饵与分享按钮坐标重合\n.cover {\n  pointer-events: none;\n}' },
    { title: '用户移动鼠标，准备领取礼包', duration: 6,
      description: '小林只看见阅读活动，把鼠标移向“领取阅读礼包”。此时，云盘服务器上的文件权限仍是“仅小林可访问”。',
      caption: '浏览器里已有云盘身份，iframe 里已有真实页面，但这些条件本身不会修改文件权限；还需要用户的真实点击。',
      owner: '攻击者控制外层布局', label: '等待用户的真实点击',
      tasks: ['会话仍保存在用户浏览器中', '真实的云盘页面已经加载', '鼠标移向与真实按钮重合的位置'],
      code: '眼睛看到：领取阅读礼包\n同一坐标：确认公开分享\n文件权限：尚未改变' },
    { title: '同一次点击，实际交给云盘的分享按钮', duration: 7,
      description: '小林点击礼包位置。点击穿过遮罩，落到 iframe 里的“确认公开分享”；随后揭开遮罩，核对实际命中的按钮。',
      caption: '橙色圆环标记同一次点击。此时只触发了云盘页面的按钮，服务器还没有完成权限修改。',
      owner: 'iframe 内的真实云盘页面', label: '按钮收到用户点击',
      tasks: ['用户以为自己在领取礼包', '真实按钮收到这次鼠标点击', '由云盘页面处理后续操作'],
      code: '用户意图：领取礼包\n实际命中：确认公开分享\n处理者：云盘页面自身的代码' },
    { title: '云盘页面提交请求，服务器核验身份与权限', duration: 11,
      description: '云盘页面自己的 JavaScript 或表单提交修改请求。浏览器为发往云盘的请求附带会话 Cookie；服务器检查小林是否有权修改文件 42。',
      caption: '请求由云盘自己的页面生成，也可携带合法表单的 CSRF Token。服务器按小林的会话处理请求，却无法从中看出用户刚才看到的是礼物诱饵。',
      owner: '云盘页面 → 云盘服务器', label: '请求修改分享权限',
      tasks: ['云盘页面提交修改权限的 POST', '服务器验证会话身份与文件归属', '校验通过，准备修改访问范围'],
      code: 'POST /files/42/share\nHost: cloud.example\nCookie: session=<会话标识>\n\nvisibility=public' },
    { title: '服务器修改权限：私人文件变为公开分享', duration: 10,
      description: '验证通过后，云盘服务器把文件 42 改为公开，再把成功响应送回浏览器。小林以为领取了礼包，实际扩大了文件的访问范围。',
      caption: '先看服务器更新权限，再看成功响应回到 iframe。攻击者利用了小林原本拥有的权限，完成了小林并不知情的操作。',
      owner: '云盘服务器 → 用户浏览器', label: '修改权限并返回结果',
      tasks: ['服务器将文件访问范围改为公开', '成功响应返回 iframe', '真实云盘页面显示分享成功'],
      code: '等待服务器写入权限变更\n文件：research.docx（ID 42）\n当前范围：仅小林可访问' },
  ];
  let total = 0;
  segments.forEach((segment) => { segment.start = total; total += segment.duration; segment.end = total; });
  const stepButtons = [...dialog.querySelectorAll('[data-cj-step]')];
  const tasks = [...dialog.querySelectorAll('[data-cj-task]')];
  let time = 0;
  let playing = false;
  let manual = reducedMotion.matches;
  let speed = 1;
  let frame = null;
  let lastStamp = null;
  let renderedPhase = -1;
  let scrubWasPlaying = false;
  let scrubbing = false;
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const ease = (value) => { const n = clamp(value); return n * n * (3 - 2 * n); };
  const formatTime = (value) => String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(Math.floor(value % 60)).padStart(2, '0');
  const locate = () => {
    const index = segments.findIndex((segment) => time < segment.end);
    return index < 0 ? segments.length - 1 : index;
  };

  function render() {
    const phase = locate();
    const segment = segments[phase];
    const progress = clamp((time - segment.start) / segment.duration);
    const loginReply = phase > 0 || progress >= .28;
    const cookieSaved = phase > 0 || progress >= .62;
    const frameReady = phase > 2 || (phase === 2 && progress >= .66);
    const clicked = phase > 5 || (phase === 5 && progress >= .3);
    const publicOnServer = phase === 7 && progress >= .28;
    const publicInBrowser = phase === 7 && progress >= .65;
    const attack = phase >= 1;
    const cover = phase === 1 || phase >= 3;
    const peel = phase >= 6 ? 1 : phase === 5 ? ease((progress - .6) / .4) : 0;
    let code = segment.code;
    let caption = segment.caption;
    let owner = segment.owner;
    let ready = [true, true, true];
    if (phase === 0) {
      code = cookieSaved ? '浏览器已保存云盘 Cookie\n归属：cloud.example\n后续云盘请求可携带此会话' : loginReply ? 'HTTP/1.1 200 OK\nSet-Cookie: session=<会话标识>\n会话在服务器上关联“小林”' : code;
      owner = cookieSaved ? '用户浏览器管理的存储' : loginReply ? '云盘服务器 → 用户浏览器' : owner;
      caption = cookieSaved ? '底部 Cookie 栏已保存 cloud.example 的会话。身份凭据留在用户的浏览器中，服务器也记录了这个会话与小林账户的关联。' : caption;
      ready = [true, loginReply, cookieSaved];
    } else if (phase === 2) {
      code = frameReady ? 'HTTP/1.1 200 OK\n返回已登录的分享设置页\n文件 42：research.docx\n访问范围：仅小林可访问' : progress >= .35 ? '云盘服务器校验会话\n会话关联用户：小林\n文件 42 所有者：小林\n响应：200 OK + 分享设置页' : code;
      owner = progress >= .35 ? '云盘服务器 → iframe' : owner;
      ready = [true, progress >= .35, frameReady];
    } else if (phase === 5) {
      ready = [true, clicked, progress >= .6];
    } else if (phase === 6) {
      code = progress >= .78 ? '服务器校验通过\n有效会话 → 小林\n文件 42 归小林所有\n允许执行分享权限修改' : code;
      owner = progress >= .4 ? '云盘服务器处理用户请求' : owner;
      ready = [true, progress >= .4, progress >= .78];
    } else if (phase === 7) {
      code = publicInBrowser ? 'HTTP/1.1 200 OK\n分享权限修改成功\niframe 已显示公开状态\nresearch.docx：公开分享' : publicOnServer ? '服务器已更新文件 42\n访问范围：公开\nHTTP/1.1 200 OK\n响应正在返回用户浏览器' : code;
      caption = publicInBrowser ? '文件权限已经改为公开。攻击者后续能否获取文件，还取决于能否获得公开链接以及云盘的访问规则。' : caption;
      ready = [publicOnServer, publicInBrowser, publicInBrowser];
    }
    if (phase !== renderedPhase) {
      $('number').textContent = '动画 ' + String(phase + 1).padStart(2, '0') + ' / ' + String(segments.length).padStart(2, '0');
      $('title').textContent = segment.title;
      $('description').textContent = segment.description;
      $('script-title').textContent = segment.label;
      tasks.forEach((task, index) => { task.textContent = segment.tasks[index]; });
      stepButtons.forEach((button, index) => {
        if (index === phase) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
        button.classList.toggle('is-complete', index < phase);
      });
      renderedPhase = phase;
    }
    $('caption').textContent = caption;
    $('code').textContent = code;
    $('inspector-kicker').textContent = owner;
    tasks.forEach((task, index) => task.classList.toggle('is-ready', ready[index]));
    $('tab').textContent = attack ? '阅读俱乐部 · 免费礼包' : cookieSaved ? '云盘 · 文件分享设置' : '云盘 · 账号登录';
    $('url').textContent = attack ? 'https://gifts.example/reading' : cookieSaved ? 'https://cloud.example/files/42/share' : 'https://cloud.example/login';
    $('host').hidden = !attack;
    $('frame').hidden = !frameReady;
    $('target').hidden = attack && !frameReady;
    $('target').classList.toggle('is-framed', frameReady);
    $('loading').hidden = phase !== 2 || frameReady;
    $('account').textContent = cookieSaved ? '已登录 · 小林' : '尚未登录';
    $('target-kicker').textContent = cookieSaved ? '文件分享设置 · ID 42' : '正常访问 · 先建立登录身份';
    $('target-title').textContent = cookieSaved ? 'research.docx' : '小林登录自己的云盘';
    $('target-description').textContent = cookieSaved ? '公开后，访问范围将从仅本人扩大到公开访问。' : '云盘验证身份后，向浏览器下发会话 Cookie。';
    $('cover').hidden = !cover;
    $('cover').style.opacity = String(phase === 3 ? ease(progress / .35) : 1 - peel * .75);
    $('cover').style.transform = 'translateY(' + (-peel * 66) + '%)';
    $('cover-note').hidden = peel < .5;
    $('hit').hidden = !clicked;
    $('hit').style.opacity = String(phase === 5 ? 1 - clamp((progress - .3) / .4) * .5 : .5);
    $('real').classList.toggle('is-hit', clicked);
    $('real').textContent = !cookieSaved ? '登录云盘' : publicInBrowser ? '已确认公开分享 ✓' : clicked ? '已点击，等待服务器' : '确认公开分享';
    $('status').classList.toggle('is-public', publicInBrowser);
    $('status').textContent = !cookieSaved ? '尚未保存登录会话' : publicInBrowser ? '当前：公开分享' : '当前：仅小林可访问';
    $('cookie').textContent = cookieSaved ? '已保存会话 · 请求云盘时使用' : '尚未保存登录会话';
    $('cookie-store').classList.toggle('is-saved', cookieSaved);
    $('session').textContent = loginReply ? '会话已关联：小林' : '尚未建立登录会话';
    $('result').textContent = publicOnServer ? '公开分享 · 访问范围已扩大' : '仅小林可访问';
    dialog.querySelector('.cj-observation').classList.toggle('is-hit', publicOnServer);
    $('cursor').hidden = phase < 4;
    const travel = phase === 4 ? ease(progress / .72) : 1;
    $('cursor').style.left = 'calc(' + (12 + 38 * travel) + '% - 2px)';
    // Both buttons share the same bottom/height; keep the cursor tip at their centre.
    $('cursor').style.top = 'calc(' + (87 * (1 - travel) + 100 * travel) + '% - ' + (47 * travel + 2) + 'px)';
    $('cursor').style.transformOrigin = '2px 2px';
    $('cursor').style.transform = phase === 5 && progress >= .3 && progress < .42 ? 'scale(.9)' : 'none';
    $('cursor-label').textContent = clicked ? '实际点中分享' : '想领取礼包';
    $('packet').hidden = true;
    if (phase === 0 && progress >= .28 && progress < .62) {
      movePacket('Set-Cookie → 浏览器', $('server'), $('cookie-store'), (progress - .28) / .34);
    } else if (phase === 2 && progress < .35) {
      movePacket('GET + Cookie → 云盘', $('cookie-store'), $('server'), progress / .35);
    } else if (phase === 2 && progress < .66) {
      movePacket('200 · 已登录的页面', $('server'), $('layers'), (progress - .35) / .31);
    } else if (phase === 6 && progress >= .04 && progress < .4) {
      movePacket('POST + Cookie → 云盘', $('layers'), $('server'), (progress - .04) / .36);
    } else if (phase === 7 && progress >= .28 && progress < .65) {
      movePacket('200 · 权限已更新', $('server'), $('layers'), (progress - .28) / .37);
    }
    $('now').textContent = formatTime(time);
    $('scrubber').value = String(Math.round(time / total * 1000));
    $('scrubber').setAttribute('aria-valuetext', formatTime(time) + '，' + segment.title);
    $('pause').textContent = playing ? '暂停' : '继续';
    $('pause').disabled = manual && time >= segment.end - .02;
    $('mode').textContent = manual ? '手动逐段' : '自动播放';
    $('mode').setAttribute('aria-label', '当前模式：' + $('mode').textContent + '；点击切换');
    $('prev').disabled = phase === 0;
    $('next').disabled = phase === segments.length - 1;
  }
  function movePacket(label, from, to, progress) {
    const scene = $('workspace').getBoundingClientRect();
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    const position = ease(progress);
    const packet = $('packet');
    packet.hidden = false;
    packet.textContent = label;
    packet.style.left = (a.x + a.width / 2 - scene.x + (b.x + b.width / 2 - a.x - a.width / 2) * position) + 'px';
    packet.style.top = (a.y + a.height / 2 - scene.y + (b.y + b.height / 2 - a.y - a.height / 2) * position) + 'px';
    packet.style.opacity = String(clamp(progress * 12) * clamp((1 - progress) * 12));
  }
  function stop() {
    playing = false;
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    lastStamp = null;
  }
  function tick(stamp) {
    if (!playing || !dialog.open) return;
    const limit = manual ? segments[locate()].end - .01 : total;
    if (lastStamp !== null) time = Math.min(limit, time + Math.min(.1, (stamp - lastStamp) / 1000) * speed);
    lastStamp = stamp;
    if (time >= limit) stop();
    render();
    if (playing) frame = requestAnimationFrame(tick);
  }
  function play() {
    if (time >= total) time = 0;
    if (reducedMotion.matches) {
      time = segments[locate()].end - .01;
      render();
      return;
    }
    if (playing) return;
    playing = true;
    lastStamp = null;
    render();
    frame = requestAnimationFrame(tick);
  }
  function seek(nextTime, resume = playing) {
    stop();
    time = Math.max(0, Math.min(total, nextTime));
    render();
    if (resume) play();
  }
  function goTo(phase) {
    seek(segments[phase].start, true);
  }
  trigger.addEventListener('click', () => {
    dialog.showModal();
    document.body.classList.add('proxy-demo-open');
    $('total').textContent = formatTime(total);
    seek(0, !manual);
  });
  $('close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    stop();
    scrubbing = false;
    scrubWasPlaying = false;
    document.body.classList.remove('proxy-demo-open');
    trigger.focus();
  });
  $('restart').addEventListener('click', () => seek(0, true));
  $('pause').addEventListener('click', () => { if (playing) { stop(); render(); } else play(); });
  $('mode').addEventListener('click', () => { manual = !manual; stop(); render(); });
  $('speed').addEventListener('change', () => { speed = Number($('speed').value); });
  $('prev').addEventListener('click', () => goTo(Math.max(0, locate() - 1)));
  $('next').addEventListener('click', () => goTo(Math.min(segments.length - 1, locate() + 1)));
  stepButtons.forEach((button) => button.addEventListener('click', () => goTo(Number(button.dataset.cjStep))));
  $('scrubber').addEventListener('input', () => {
    if (!scrubbing) { scrubWasPlaying = playing; scrubbing = true; }
    seek(Number($('scrubber').value) / 1000 * total, false);
  });
  $('scrubber').addEventListener('change', () => {
    scrubbing = false;
    if (scrubWasPlaying && time < total) play();
    scrubWasPlaying = false;
  });
  window.addEventListener('resize', () => { if (dialog.open) render(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); if (dialog.open) render(); } });
})();
