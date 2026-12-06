'use strict';

if (typeof document !== 'undefined') (() => {
  const dialog = document.getElementById('kpa-demo');
  const trigger = document.querySelector('[data-kpa-open]');
  if (!dialog || !trigger) return;
  const $ = (selector) => dialog.querySelector(selector);
  const clamp = (n) => Math.max(0, Math.min(1, n));
  const ramp = (n, a, b) => clamp((n - a) / (b - a));
  const ease = (n) => { n = clamp(n); return n * n * (3 - 2 * n); };
  const stages = [
    { duration: 7, title: '攻击者拿到备份 ZIP，却不知道密码。', focus: '目标：读取源码', caption: '假设攻击者此前取得一份公司备份。里面有图片和源码；他能看到文件目录，文件内容仍然锁住。' },
    { duration: 8, title: '先读目录：里面有一张 logo.tif 图片。', focus: '目录提供线索', caption: '本例的旧式 ZIP 目录未加密，文件名与 CRC-32 可直接读取。CRC-32 是原始文件的校验值，读取它无需先解密图片。' },
    { duration: 10, title: '下载官网图片，与 ZIP 里的记录比对。', focus: '已知明文从这里来', caption: '官网公开提供 logo.tif。攻击者下载后计算 CRC-32，与目录记录比对。校验值相符只是线索；本演示明确假设两份图片的原始字节完全相同。' },
    { duration: 10, title: '跳过加密头，让图片的 P 与 C 按位置对齐。', focus: '建立明密文对', caption: '本例假设图片以 Stored 方式存放，不再压缩。跳过 ZIP 条目的 12 字节加密头，就能让公开图片 P 与对应位置的图片密文 C 逐字节对齐。' },
    { duration: 12, title: 'P 与 C 一起进入 XOR，得到这几个位置的 S。', focus: '局部密钥流', caption: '逐字节计算 Pᵢ ⊕ Cᵢ = Sᵢ。蓝色结果属于这张图片的已知位置；单靠这些密钥流字节，还不能直接解开另一个文件。' },
    { duration: 15, title: '利用 ZipCrypto 的结构弱点，恢复内部状态。', focus: '解密能力如何出现', caption: '密码初始化三个 32 位状态，状态再随明文字节更新并输出密钥流。Biham–Kocher 攻击利用这些递推与输出关系的弱点，排除与已知字节不相容的状态。下图是筛选过程示意。' },
    { duration: 10, title: '用恢复的内部状态，解开同密码的源码。', focus: '读取此前未知的内容', caption: '图片与源码共用 ZIP 密码，是本例的明确条件。恢复内部状态后，可以解密同密码的其他文件；攻击者此前不知道源码内容，也未必恢复了原始密码。' },
  ];
  let total = 0;
  stages.forEach((s) => { s.start = total; total += s.duration; s.end = total; });
  let time = 0, playing = false, speed = 1, mode = 'auto', frame = null, stamp = null, seen = -1, scrubPlaying = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clock = (n) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(Math.floor(n % 60)).padStart(2, '0');
  const position = () => { let phase = stages.findIndex((s) => time < s.end); if (phase < 0) phase = 6; return { phase, stage: stages[phase], t: time - stages[phase].start }; };
  const attr = (el, name, value) => el.setAttribute(name, String(value));
  function visible(el, alpha) { alpha = clamp(alpha); attr(el, 'opacity', alpha); attr(el, 'visibility', alpha > .001 ? 'visible' : 'hidden'); }
  function move(el, x, y, scale = 1) { attr(el, 'transform', 'translate(' + x + ' ' + y + ') scale(' + scale + ')'); }
  function node(tag, attrs, parent, text) { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.entries(attrs).forEach(([k, v]) => attr(el, k, v)); if (text !== undefined) el.textContent = text; parent.append(el); return el; }
  function cell(parent, label, x, y, blue = false) {
    const g = node('g', {}, parent);
    node('rect', { x: -32, y: -22, width: 64, height: 44, rx: 8, fill: blue ? '#e5f2fc' : '#fff', stroke: blue ? '#67a9db' : '#bfcfdd' }, g);
    node('text', { y: 7, 'text-anchor': 'middle', class: 'kpa-mono' }, g, label); move(g, x, y); return g;
  }
  const plain = ['49', '49', '2A', '00'];
  const pairs = plain.map((p, i) => ({ p: cell($('#kpa-byte-rows'), p, 281 + 90 * i, 77), c: cell($('#kpa-byte-rows'), 'C' + (i + 1), 281 + 90 * i, 175), s: cell($('#kpa-output-row'), 'S' + (i + 1), 770 + 80 * i, 275, true) }));
  const flyP = cell($('#kpa-byte-flights'), 'Pᵢ', 0, 0, true), flyC = cell($('#kpa-byte-flights'), 'Cᵢ', 0, 0, true), flyS = cell($('#kpa-byte-flights'), 'Sᵢ', 0, 0, true);
  const bridge = Array.from({ length: 4 }, (_, i) => cell($('#kpa-state-bridge'), 'S' + (i + 1), 0, 0, true));
  const stateBytes = Array.from({ length: 4 }, (_, i) => cell($('#kpa-state-bytes'), 'S' + (i + 1), 90 + 55 * (i % 2), 110 + 80 * Math.floor(i / 2), true));
  const candidates = Array.from({ length: 12 }, (_, i) => { const g = node('g', {}, $('#kpa-candidates')); node('rect', { x: 410 + i % 4 * 71, y: 174 + Math.floor(i / 4) * 32, width: 60, height: 23, rx: 4, fill: '#e9f1f7', stroke: '#b9cfdf' }, g); node('text', { x: 440 + i % 4 * 71, y: 191 + Math.floor(i / 4) * 32, 'text-anchor': 'middle', class: 'kpa-small' }, g, '···'); return g; });
  ['function start() {', '  loadConfig();', '  connect();', '  return ready;', '}'].forEach((line, i) => {
    node('text', { x: 735, y: 166 + i * 30, class: 'kpa-small' }, $('#kpa-cipher-source'), '▒▒ ▒▒▒▒ ▒▒ ▒▒▒▒');
    node('text', { x: 735, y: 166 + i * 30, class: 'kpa-small' }, $('#kpa-plain-source'), line);
  });
  function render() {
    const { phase, stage, t } = position();
    // Text is replaced only while its single layer is fully hidden; scenes never crossfade over one another.
    if (seen !== phase) { seen = phase; $('#kpa-stage-title').textContent = stage.title; $('#kpa-stage-kicker').textContent = String(phase + 1).padStart(2, '0') + ' / 07'; $('#kpa-focus').textContent = stage.focus; $('#kpa-caption').textContent = stage.caption; $('#kpa-caption-index').textContent = String(phase + 1).padStart(2, '0') + ' / 07'; $('#kpa-announcement').textContent = stage.title + ' ' + stage.caption; }
    const textIn = playing ? ease(ramp(t, 0, .35)) : 1;
    const textOut = playing ? 1 - ease(ramp(time, stage.end - .3, stage.end)) : 1;
    $('.kpa-heading').style.opacity = String(textIn * textOut); $('#kpa-caption').style.opacity = String(textIn * textOut);
    dialog.querySelectorAll('[data-kpa-chapter]').forEach((b) => { const n = Number(b.dataset.kpaChapter); b.classList.toggle('is-current', n === phase); b.classList.toggle('is-past', n < phase); });
    const scene = phase < 3 ? 0 : phase < 5 ? 1 : phase === 5 ? 2 : 3;
    const starts = [0, 25, 47, 62], ends = [25, 47, 62, 72];
    ['#kpa-overview', '#kpa-pair-scene', '#kpa-state-scene', '#kpa-unlock-scene'].forEach((id, i) => {
      const enter = i === 0 ? 1 : ease(ramp(time, starts[i], starts[i] + .6));
      const leave = i === 3 || mode === 'manual' || reducedMotion.matches ? 1 : 1 - ease(ramp(time, ends[i] - .6, ends[i]));
      visible($(id), i === scene ? enter * leave : 0); move($(id), 0, i === scene ? 12 * (1 - enter) - 12 * (1 - leave) : 0);
    });
    const intro = ease(ramp(time, .3, 1.6)); move($('#kpa-archive'), -40 * (1 - intro), 0); visible($('#kpa-archive'), intro);
    visible($('#kpa-directory'), ease(ramp(time, 1.8, 3.2)));
    const webIn = ease(ramp(time, 15.3, 16.7)); visible($('#kpa-website'), webIn); move($('#kpa-website'), 35 * (1 - webIn), 0);
    const scan = ramp(time, 7.5, 13.8); attr($('#kpa-scan'), 'y', 154 + 155 * scan); visible($('#kpa-scan'), phase === 1 ? Math.sin(Math.PI * scan) : 0);
    move($('#kpa-source-lock'), 378 + (phase === 0 && t > 3 && t < 4.5 ? Math.sin(t * 18) * 4 : 0), 266);
    const download = ease(ramp(time, 17.3, 20.8)); visible($('#kpa-download-path'), phase === 2 ? .6 : 0); visible($('#kpa-image-flight'), phase === 2 ? ramp(t, 2, 2.6) * (1 - ramp(t, 6.4, 7)) : 0);
    move($('#kpa-image-flight'), 685 - 300 * download, 205 + 105 * Math.sin(Math.PI * download));
    const matched = ease(ramp(time, 21.5, 22.6)); visible($('#kpa-crc-match'), matched); move($('#kpa-crc-match'), 0, 15 * (1 - matched));
    $('#kpa-overview-note').textContent = phase === 2 ? '图片内容是公开的；源码内容仍然未知。' : 'ZIP 是容器；能读目录，不等于能读里面的文件。';
    const align = ease(ramp(time, 27, 30.5)); move($('#kpa-header-block'), -190 * align, 0); visible($('#kpa-header-block'), 1 - align);
    pairs.forEach((pair, i) => { visible(pair.p, ease(ramp(time, 25.7 + i * .4, 26.3 + i * .4))); visible(pair.c, ease(ramp(time, 26.1 + i * .4, 26.7 + i * .4))); move(pair.c, 281 + 90 * i + 115 * (1 - align), 175); });
    visible($('#kpa-align-guide'), ease(ramp(time, 30.8, 32))); visible($('#kpa-xor-node'), ease(ramp(time, 33, 34.5)));
    let glow = 0;
    pairs.forEach((pair, i) => { visible(pair.s, ease(ramp(time, 37 + i * 2.15, 37.4 + i * 2.15)) * (mode === 'manual' || reducedMotion.matches ? 1 : 1 - ease(ramp(time, 46.1 + i * .12, 46.5 + i * .12)))); });
    const cycle = (time - 35) / 2.15, index = Math.floor(cycle), f = cycle - index;
    const running = phase === 4 && index >= 0 && index < 4;
    visible(flyP, running ? 1 - ramp(f, .43, .55) : 0); visible(flyC, running ? 1 - ramp(f, .43, .55) : 0); visible(flyS, running ? ramp(f, .54, .62) * (1 - ramp(f, .90, 1)) : 0);
    if (running) { flyP.children[1].textContent = plain[index]; flyC.children[1].textContent = 'C' + (index + 1); flyS.children[1].textContent = 'S' + (index + 1); const x = 281 + 90 * index, incoming = ease(ramp(f, 0, .48)), outgoing = ease(ramp(f, .6, .95)); move(flyP, x + (640 - x) * incoming, 77 + 184 * incoming); move(flyC, x + (660 - x) * incoming, 175 + 114 * incoming); move(flyS, 685 + (770 + 80 * index - 685) * outgoing, 275); glow = Math.sin(Math.PI * ramp(f, .38, .72)); }
    attr($('#kpa-xor-glow'), 'r', 37 + 13 * glow); attr($('#kpa-xor-glow'), 'opacity', .28 * glow);
    $('#kpa-pair-note').textContent = phase === 4 ? 'Pᵢ ⊕ Cᵢ = Sᵢ → 仅得到图片这些位置的密钥流。' : 'Stored：图片不再压缩，原始字节才能直接对应密文。';
    bridge.forEach((el, i) => { const p = ease(ramp(time, 46.2 + i * .12, 48.5 + i * .12)); const targetX = 90 + 90 * (i % 2), targetY = 120 + 90 * Math.floor(i / 2); visible(el, mode === 'auto' && !reducedMotion.matches ? ramp(time, 46.1 + i * .12, 46.5 + i * .12) * (1 - ramp(time, 48.5 + i * .12, 48.9 + i * .12)) : 0); move(el, 770 + 80 * i + (targetX - 770 - 80 * i) * p, 275 + (targetY - 275) * p - 100 * Math.sin(Math.PI * p)); });
    stateBytes.forEach((el, i) => { const n = ease(ramp(time, 48.5 + i * .12, 48.9 + i * .12)); visible(el, n); move(el, 90 + 90 * (i % 2), 120 + 90 * Math.floor(i / 2)); });
    const filtering = ramp(time, 50, 58.5); candidates.forEach((el, i) => { const gone = i === 9 ? 0 : ease(ramp(filtering, i / 15, i / 15 + .14)); visible(el, 1 - gone); move(el, 0, -12 * gone); });
    const stateCycle = (time - 49) / 1.8, stateF = stateCycle - Math.floor(stateCycle); visible($('#kpa-state-packet'), phase === 5 && t > 2 && t < 11.5 ? Math.sin(Math.PI * stateF) : 0); move($('#kpa-state-packet'), 230 + 150 * ease(stateF), 180);
    const recovered = ease(ramp(time, 58.8, 60.2)); visible($('#kpa-recovered'), recovered); move($('#kpa-recovered'), -20 * (1 - recovered), 0);
    $('#kpa-candidate-note').textContent = time >= 59 ? '留下与已知字节相容的状态' : '筛除与已知字节不相容的状态';
    const keyFlight = ease(ramp(time, 63, 65.5)); visible($('#kpa-key-flight'), ramp(time, 62.8, 63.2) * (1 - ramp(time, 65.4, 66))); move($('#kpa-key-flight'), 300 + 430 * keyFlight, 200);
    const decrypt = ease(ramp(time, 65.6, 69.8)); attr($('#kpa-source-reveal'), 'width', 300 * decrypt); attr($('#kpa-decrypt-scan'), 'x1', 735 + 300 * decrypt); attr($('#kpa-decrypt-scan'), 'x2', 735 + 300 * decrypt); visible($('#kpa-decrypt-scan'), phase === 6 && decrypt < 1 && decrypt > 0 ? 1 : 0); visible($('#kpa-cipher-source'), 1 - decrypt);
    $('#kpa-secret-status').textContent = decrypt >= 1 ? '源码内容已解密' : decrypt > 0 ? '正在读取此前未知的源码…' : '源码仍加密';
    $('#kpa-time-now').textContent = clock(time); $('#kpa-time-total').textContent = clock(total); $('#kpa-scrubber').value = String(Math.round(time / total * 1000));
    $('[data-kpa-pause]').textContent = playing ? '暂停' : time >= total ? '重播' : '播放';
    $('[data-kpa-mode]').textContent = mode === 'auto' ? '自动播放' : '手动逐段'; $('[data-kpa-mode]').setAttribute('aria-label', mode === 'auto' ? '当前模式：自动播放；点击切换到手动逐段' : '当前模式：手动逐段；点击切换到自动播放');
    $('[data-kpa-prev]').disabled = phase === 0; $('[data-kpa-next]').disabled = phase === 6;
  }
  function stop() { playing = false; if (frame !== null) cancelAnimationFrame(frame); frame = null; stamp = null; }
  function tick(now) { if (!playing || !dialog.open) return; const limit = mode === 'manual' ? position().stage.end - .001 : total; if (stamp !== null) time = Math.min(limit, time + Math.min(.15, (now - stamp) / 1000) * speed); stamp = now; if (time >= limit) stop(); render(); if (playing) frame = requestAnimationFrame(tick); }
  function play() { if (playing) return; if (time >= total - .01) time = 0; const { phase, stage } = position(); if ((mode === 'manual' || reducedMotion.matches) && stage.end - time < .01 && phase < 6) time = stages[phase + 1].start; if (reducedMotion.matches) { time = position().stage.end - .001; render(); return; } playing = true; stamp = null; render(); frame = requestAnimationFrame(tick); }
  function seek(value, resume = false) { stop(); time = Math.max(0, Math.min(total, value)); render(); if (resume) play(); }
  function jump(index) { seek(stages[index].start + (index === 3 ? 2.5 : index === 5 ? 2 : .7)); }
  function close() { stop(); dialog.close(); }
  trigger.addEventListener('click', () => { stop(); time = 0; seen = -1; mode = reducedMotion.matches ? 'manual' : mode; dialog.showModal(); document.body.classList.add('des-demo-open'); render(); if (mode === 'auto') play(); $('[data-kpa-pause]').focus(); });
  $('[data-kpa-close]').addEventListener('click', close);
  $('[data-kpa-pause]').addEventListener('click', () => { if (playing) { stop(); render(); } else play(); });
  $('[data-kpa-restart]').addEventListener('click', () => seek(0, true));
  $('[data-kpa-prev]').addEventListener('click', () => jump(Math.max(0, position().phase - 1)));
  $('[data-kpa-next]').addEventListener('click', () => jump(Math.min(6, position().phase + 1)));
  dialog.querySelectorAll('[data-kpa-chapter]').forEach((b) => b.addEventListener('click', () => jump(Number(b.dataset.kpaChapter))));
  $('[data-kpa-mode]').addEventListener('click', () => { mode = mode === 'auto' ? 'manual' : 'auto'; stop(); render(); });
  $('#kpa-speed').addEventListener('change', (e) => { speed = Number(e.target.value); });
  $('#kpa-scrubber').addEventListener('input', (e) => { if (!e.target.dataset.dragging) { scrubPlaying = playing; e.target.dataset.dragging = 'true'; } seek(Number(e.target.value) / 1000 * total); });
  $('#kpa-scrubber').addEventListener('change', (e) => { delete e.target.dataset.dragging; if (scrubPlaying && time < total) play(); scrubPlaying = false; });
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  dialog.addEventListener('close', () => { stop(); document.body.classList.remove('des-demo-open'); trigger.focus(); });
})();
