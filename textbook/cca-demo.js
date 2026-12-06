'use strict';

const CcaDemo = (() => {
  const stages = [
    { duration: 13, title: 'Alice 正在通过 HTTPS 登录银行网站。', label: '三方场景', caption: 'Alice 用银行的 RSA 公钥加密一段随机的连接秘密，再发送给 Bob。Eve 能监听这段通信，也能主动连接 Bob，但不知道连接秘密和银行私钥。' },
    { duration: 19, title: '服务器没有返回明文，却泄露了格式对错。', label: '漏洞所在', caption: 'Bob 解密后会检查 PKCS#1 v1.5 填充。有漏洞的实现可能在格式错误时提前断开，在格式正确时继续处理。即使最后都失败，外部表现也可能不同。' },
    { duration: 24, title: 'Eve 在自己的连接里，反复提交构造的密文。', label: '攻击流程', caption: 'Eve 保留截获的 C，用它和公开的 RSA 公钥构造 C₁、C₂、…。这些密文进入 Bob 的真实解密流程，反馈则成为逐步排除可能性的线索。' },
    { duration: 18, title: '选择密文，能让解密结果发生有关系的变化。', label: '为何有效', caption: '原始密文 C 对应未知的秘密块 M。Eve 选择 s，用公钥计算 C′；Bob 解密得到的 M′ 与 M 满足乘法关系。格式反馈因此提供了关于原始 M 的数学约束。' },
    { duration: 12, title: '恢复连接秘密，解开此前录下的 HTTPS 数据。', label: '攻击结果', caption: '经过大量自适应查询，Eve 最终可能恢复 Alice 的连接秘密，再生成本次通信的密钥，解密录下的登录信息。全过程不要求 Bob 返回明文，也不要求取走 RSA 私钥。' },
    { duration: 12, title: 'ROBOT 说明：这类漏洞确实存在于互联网服务。', label: '真实案例', caption: '1998 年提出的 Bleichenbacher 攻击，在 2017 年以 ROBOT 再次引起关注，研究发表于 USENIX Security 2018。不同报错、连接重置和超时，都曾构成可利用的判断信号。' },
    { duration: 10, title: '多出的能力：把自选密文送进真实解密流程。', label: '理解 CCA', caption: 'Eve 能决定提交哪个密文，观察解密反馈，再据此调整下一次查询。这就是自适应选择密文攻击。数学算法本身足够强，不代表协议实现不会通过错误处理泄露信息。' },
  ];
  let total = 0;
  stages.forEach((stage) => { stage.start = total; total += stage.duration; stage.end = total; });
  const clamp = (n) => Math.max(0, Math.min(1, n));
  const ramp = (n, a, b) => clamp((n - a) / (b - a));
  const ease = (n) => { n = clamp(n); return n * n * (3 - 2 * n); };
  function frameAt(time) {
    time = Math.max(0, Math.min(total, time));
    const phase = time >= total ? stages.length - 1 : stages.findIndex((stage) => time < stage.end);
    return { phase, stage: stages[phase], t: time - stages[phase].start };
  }
  // Representative requests only; neither the count nor the range width models attack complexity.
  const probes = [false, true, false, true, false, true];
  function queryAt(phase, t) {
    if (phase === 1 && t < 14) { const index = Math.floor(t / 7); return { f: t / 7 - index, valid: index === 1, label: index === 0 ? 'C₁' : 'C₂' }; }
    if (phase === 2 && t < 24) { const index = Math.floor(t / 4); return { f: t / 4 - index, valid: probes[index], label: 'C' + '₁₂₃₄₅₆'[index] }; }
    if (phase === 3 && t < 16) { const index = Math.floor(t / 8); return { f: t / 8 - index, valid: index === 1, label: 'C′' }; }
    return null;
  }
  function constraintsAt(t) {
    let completed = 0, adding = 0;
    probes.forEach((valid, index) => { if (!valid) return; const progress = ramp(t, index * 4 + 3.55, index * 4 + 3.95); if (progress >= 1) completed += 1; else if (progress > 0) adding = progress; });
    return { completed, adding };
  }
  return { stages, total, clamp, ramp, ease, frameAt, queryAt, constraintsAt };
})();
if (typeof module !== 'undefined') module.exports = CcaDemo;

if (typeof document !== 'undefined') (() => {
  const dialog = document.getElementById('cca-demo'), trigger = document.querySelector('[data-cca-open]');
  if (!dialog || !trigger) return;
  const { stages, total, clamp, ramp, ease, frameAt, queryAt, constraintsAt } = CcaDemo;
  const $ = (selector) => dialog.querySelector(selector);
  const chapters = [...dialog.querySelectorAll('[data-cca-chapter]')], panels = [...dialog.querySelectorAll('[data-cca-panel]')];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let time = 0, playing = false, mode = reduced.matches ? 'manual' : 'auto', speed = 1, frame = null, stamp = null, seen = -1, scrubPlaying = false;
  const attr = (el, key, value) => el.setAttribute(key, String(value));
  function visible(el, alpha) { alpha = clamp(alpha); attr(el, 'opacity', alpha); attr(el, 'visibility', alpha > .001 ? 'visible' : 'hidden'); }
  const move = (el, x, y) => attr(el, 'transform', 'translate(' + x + ' ' + y + ')');
  function travel(el, path, progress, alpha) { const point = path.getPointAtLength(path.getTotalLength() * clamp(progress)); move(el, point.x, point.y); visible(el, alpha); }
  const paths = ['normal', 'copy', 'request', 'response'].reduce((all, name) => { all[name] = $('#cca-' + name + '-route'); return all; }, {});
  const clock = (n) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(Math.floor(n % 60)).padStart(2, '0');
  function render() {
    const { phase, stage, t } = frameAt(time), manual = mode === 'manual' || reduced.matches;
    const enter = playing ? ease(ramp(t, 0, .35)) : 1, leave = playing && !manual ? 1 - ease(ramp(t, stage.duration - .35, stage.duration)) : 1;
    if (seen !== phase) {
      seen = phase; $('#cca-step').textContent = String(phase + 1).padStart(2, '0') + ' / 07'; $('#cca-title').textContent = stage.title; $('#cca-caption-label').textContent = stage.label;
      chapters.forEach((button, i) => { button.classList.toggle('is-current', i === phase); button.classList.toggle('is-past', i < phase); if (i === phase) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current'); });
    }
    $('.cca-heading').style.opacity = String(enter * leave);
    let caption = stage.caption, captionStart = 0, captionEnd = stage.duration;
    const beats = phase === 2 ? [
      [0, stage.caption],
      [8, 'Eve 用自己的 TLS 连接提交探测请求，Alice 不参与。Bob 只泄露可区分的反馈，没有把解密出的内容交给 Eve。下方范围带仅示意逐步排除可能。'],
      [16, '每次反馈都会影响下一次构造。经过大量这样的查询，零散线索可以累积成恢复秘密的能力。画面只展示少数探测，不代表真实查询次数。'],
    ] : null;
    if (beats) { const index = beats.findLastIndex(([start]) => t >= start); captionStart = beats[index][0]; captionEnd = beats[index + 1]?.[0] ?? stage.duration; caption = beats[index][1]; }
    $('#cca-caption').textContent = caption;
    const copyIn = playing ? ease(ramp(t, captionStart, captionStart + .3)) : 1;
    const copyOut = playing && (!manual || captionEnd < stage.duration) ? 1 - ease(ramp(t, captionEnd - .3, captionEnd)) : 1;
    $('.cca-caption').style.opacity = String(copyIn * copyOut);
    panels.forEach((panel, i) => visible(panel, phase === i ? ease(ramp(t, 0, .5)) * (manual || !playing ? 1 : leave) : 0));
    visible($('#cca-normal-flow'), 1 - ramp(time, 10.5, 11.5));
    travel($('#cca-normal-packet'), paths.normal, ease(ramp(time, 1, 5)), 1 - ramp(time, 5, 5.5));
    travel($('#cca-copy-packet'), paths.copy, ease(ramp(time, 4, 6.8)), ramp(time, 3.9, 4.2) * (1 - ramp(time, 6.7, 7.1)));
    visible($('#cca-recorded'), ease(ramp(time, 7, 8.2)));
    $('#cca-target').textContent = time < 6.8 ? '等待截获 C' : '目标密文 C';
    $('#cca-secret-status').textContent = phase >= 4 ? '连接秘密：已恢复' : '连接秘密：未知';
    visible($('#cca-query-flow'), phase >= 1 ? 1 : 0);
    const query = queryAt(phase, t), f = query?.f ?? 0;
    $('#cca-request-label').textContent = query?.label ?? 'C′'; $('#cca-response-label').textContent = query?.valid ? '稍后失败' : '提前断开';
    $('#cca-response-bg').style.fill = query?.valid ? '#e7f3ff' : '#f9eeea';
    travel($('#cca-request-packet'), paths.request, ease(ramp(f, .05, .38)), query ? ramp(f, .01, .05) * (1 - ramp(f, .38, .42)) : 0);
    travel($('#cca-response-packet'), paths.response, ease(ramp(f, .57, .85)), query ? ramp(f, .53, .57) * (1 - ramp(f, .89, .94)) : 0);
    const pulse = query ? Math.sin(Math.PI * ramp(f, .39, .54)) : 0;
    $('#cca-format-check').style.fill = 'rgb(' + Math.round(244 - 31 * pulse) + ',' + Math.round(248 - 10 * pulse) + ',' + Math.round(252 + 3 * pulse) + ')'; $('#cca-format-check').style.strokeWidth = String(1.3 + pulse * 2);
    visible($('#cca-invalid'), ease(ramp(t, 5.9, 6.5))); visible($('#cca-valid'), ease(ramp(t, 12.9, 13.5))); visible($('#cca-oracle'), ease(ramp(t, 13.6, 14.4)));
    const feedback = query && f > .84 ? ramp(f, .84, .96) : 0;
    attr($('#cca-feedback-loop'), 'stroke-dashoffset', -24 * feedback);
    const constraints = constraintsAt(t), widths = [860, 580, 320, 85];
    const width = widths[constraints.completed] + ((widths[constraints.completed + 1] ?? widths[constraints.completed]) - widths[constraints.completed]) * constraints.adding;
    attr($('#cca-candidates'), 'x', 550 - width / 2); attr($('#cca-candidates'), 'width', width);
    $('#cca-range-note').textContent = constraints.completed > 0 || constraints.adding > 0 ? '反馈排除不相容的可能；范围带仅为示意，不按真实比例。' : '原始明文的可能范围；等待探测反馈。';
    visible($('#cca-equation-original'), ease(ramp(t, .8, 2))); visible($('#cca-equation-chosen'), ease(ramp(t, 4.5, 6))); visible($('#cca-equation-related'), ease(ramp(t, 8.5, 10))); visible($('#cca-math-result'), ease(ramp(t, 12, 13.5)));
    visible($('#cca-recovered'), ease(ramp(t, .5, 1.7))); visible($('#cca-session-key'), ease(ramp(t, 2.5, 3.8)));
    move($('#cca-key-flight'), 545 + 200 * ease(ramp(t, 4, 6.5)), 399); visible($('#cca-key-flight'), phase === 4 ? ramp(t, 3.9, 4.2) * (1 - ramp(t, 6.4, 6.8)) : 0);
    const decrypt = ease(ramp(t, 6.7, 10)); attr($('#cca-plaintext-reveal'), 'width', 264 * decrypt); attr($('#cca-cipher-cover'), 'x', 757 + 264 * decrypt); attr($('#cca-cipher-cover'), 'width', 264 * (1 - decrypt));
    visible($('#cca-history-1998'), ease(ramp(t, .5, 1.5))); visible($('#cca-history-2017'), ease(ramp(t, 2.5, 4))); visible($('#cca-history-2018'), ease(ramp(t, 4.7, 6.2))); visible($('#cca-history-signal'), ease(ramp(t, 6.5, 8)));
    const historyLength = $('#cca-history-line').getTotalLength(); attr($('#cca-history-line'), 'stroke-dasharray', historyLength); attr($('#cca-history-line'), 'stroke-dashoffset', historyLength * (1 - ease(ramp(t, 1.2, 6))));
    visible($('#cca-summary-passive'), ease(ramp(t, .4, 1.4))); visible($('#cca-summary-active'), ease(ramp(t, 2, 3.5))); visible($('#cca-summary-takeaway'), ease(ramp(t, 4.5, 6)));
    $('#cca-time-now').textContent = clock(time); $('#cca-time-total').textContent = clock(total); $('#cca-scrubber').value = String(Math.round(time / total * 1000));
    $('[data-cca-pause]').textContent = playing ? '暂停' : time >= total ? '重播' : '播放'; $('[data-cca-mode]').textContent = mode === 'auto' ? '自动播放' : '手动逐段';
    $('[data-cca-mode]').setAttribute('aria-label', mode === 'auto' ? '当前自动播放，点击切换手动逐段' : '当前手动逐段，点击切换自动播放');
    $('[data-cca-prev]').disabled = phase === 0; $('[data-cca-next]').disabled = phase === stages.length - 1;
  }
  function stop() { playing = false; if (frame !== null) cancelAnimationFrame(frame); frame = null; stamp = null; }
  function tick(now) {
    if (!playing || !dialog.open) return;
    const limit = mode === 'manual' ? frameAt(time).stage.end - .001 : total;
    if (stamp !== null) time = Math.min(limit, time + Math.min(.15, (now - stamp) / 1000) * speed);
    stamp = now; if (time >= limit) stop(); render(); if (playing) frame = requestAnimationFrame(tick);
  }
  function play() {
    if (playing) return;
    if (time >= total - .01) time = 0;
    const { phase, stage } = frameAt(time);
    if ((mode === 'manual' || reduced.matches) && stage.end - time < .01 && phase < stages.length - 1) time = stages[phase + 1].start;
    if (reduced.matches) { time = frameAt(time).stage.end - .001; render(); return; }
    playing = true; stamp = null; render(); frame = requestAnimationFrame(tick);
  }
  function seek(value, resume = false) { stop(); time = Math.max(0, Math.min(total, value)); render(); if (resume) play(); }
  function jump(index) { seek(stages[index].start + .7); }
  function close() { stop(); dialog.close(); }
  trigger.addEventListener('click', () => { stop(); time = 0; seen = -1; dialog.showModal(); document.body.classList.add('des-demo-open'); render(); if (mode === 'auto') play(); $('[data-cca-pause]').focus(); });
  $('[data-cca-close]').addEventListener('click', close);
  $('[data-cca-pause]').addEventListener('click', () => { if (playing) { stop(); render(); } else play(); });
  $('[data-cca-restart]').addEventListener('click', () => seek(0, true));
  $('[data-cca-prev]').addEventListener('click', () => jump(Math.max(0, frameAt(time).phase - 1)));
  $('[data-cca-next]').addEventListener('click', () => jump(Math.min(stages.length - 1, frameAt(time).phase + 1)));
  chapters.forEach((button, index) => button.addEventListener('click', () => jump(index)));
  $('[data-cca-mode]').addEventListener('click', () => { mode = mode === 'auto' ? 'manual' : 'auto'; stop(); render(); });
  $('#cca-speed').addEventListener('change', (event) => { speed = Number(event.target.value); });
  $('#cca-scrubber').addEventListener('input', (event) => { if (!event.target.dataset.dragging) { scrubPlaying = playing; event.target.dataset.dragging = 'true'; } seek(Number(event.target.value) / 1000 * total); });
  $('#cca-scrubber').addEventListener('change', (event) => { delete event.target.dataset.dragging; if (scrubPlaying && time < total) play(); scrubPlaying = false; });
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); }); dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
  dialog.addEventListener('close', () => { stop(); document.body.classList.remove('des-demo-open'); trigger.focus(); });
})();
