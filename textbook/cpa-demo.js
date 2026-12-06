'use strict';

const CpaDemo = (() => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function transform(message, key, direction) {
    let index = 0;
    key = key.toUpperCase();
    return message.toUpperCase().replace(/[A-Z]/g, (letter) => {
      const shift = alphabet.indexOf(key[index++ % key.length]);
      return alphabet[(alphabet.indexOf(letter) + direction * shift + 26) % 26];
    });
  }
  const encrypt = (message, key) => transform(message, key, 1);
  const decrypt = (message, key) => transform(message, key, -1);
  const example = () => {
    const key = 'LEMON', query = 'AAAAA', plaintext = 'ATTACK AT DAWN';
    return { key, query, plaintext, response: encrypt(query, key), ciphertext: encrypt(plaintext, key) };
  };
  const stages = [
    { duration: 9, title: '截获一条密文，目标是读出原文。', label: '攻击条件', caption: '攻击者不知道目标消息与密钥，但知道算法和五位密钥的长度。他还能指定明文，让同一系统加密，并取得返回密文。' },
    { duration: 10, title: '先理解规则：字母编号，再与密钥相加。', label: '为什么选 A？', caption: '维吉尼亚把字母编号为 A = 0 到 Z = 25。每个明文字母与对应密钥字母相加，结果对 26 取模。于是，选择数值为 0 的 A，就不会改变相加的密钥数值。' },
    { duration: 9, title: '攻击者主动选择 AAAAA，并提交加密请求。', label: '明文由谁选？', caption: '已知密钥有五位，且每条消息都从密钥首位开始，所以选择五个 A，恰好覆盖五个密钥位置。这是攻击者特意设计的输入。' },
    { duration: 11, title: '系统用秘密密钥加密，返回五个密文字母。', label: '先观察输出', caption: '系统收到 AAAAA，用内部保管的同一密钥加密，再把结果返回。攻击者先记录返回的五个密文字母，接下来用加密规则推导它们与密钥的关系。' },
    { duration: 14, title: '把 A = 0 代入公式，逐位推得密钥。', label: '结论从哪里来？', caption: '每一位都满足 Cᵢ = (0 + Kᵢ) mod 26。因为 Kᵢ 本就在 0 到 25 之间，Cᵢ 就等于 Kᵢ。依次把返回密文 L、E、M、O、N 还原为五个密钥字母。' },
    { duration: 17, title: '重复使用恢复的密钥，解开原先截获的消息。', label: '验证攻击结果', caption: '把 LEMON 循环排在目标密文下面，逐位计算 Pᵢ = (Cᵢ − Kᵢ + 26) mod 26。空格不占密钥位置；这一次恢复的是攻击者此前不知道的消息。' },
    { duration: 9, title: '选择明文攻击：自己选输入，从输出推断秘密。', label: '回到 CPA 定义', caption: '关键能力是主动选择明文，并取得对应密文。本例只需一次五字母查询就能恢复循环密钥。CPA 描述攻击者的能力；现代加密方案应在这种能力下仍保护消息内容。' },
  ];
  let total = 0;
  stages.forEach((stage) => { stage.start = total; total += stage.duration; stage.end = total; });
  return { alphabet, encrypt, decrypt, example, stages, total };
})();

if (typeof module !== 'undefined') module.exports = CpaDemo;

if (typeof document !== 'undefined') (() => {
  const dialog = document.getElementById('cpa-demo');
  const trigger = document.querySelector('[data-cpa-open]');
  if (!dialog || !trigger) return;
  const $ = (selector) => dialog.querySelector(selector);
  const { alphabet, stages, total } = CpaDemo;
  const sample = CpaDemo.example();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const ramp = (value, start, end) => clamp((value - start) / (end - start));
  const ease = (value) => { const x = clamp(value); return x * x * (3 - 2 * x); };
  const clock = (value) => String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(Math.floor(value % 60)).padStart(2, '0');
  let time = 0, playing = false, mode = 'auto', speed = 1, frame = null, stamp = null, seen = -1, scrubPlaying = false;
  const position = () => {
    const index = stages.findIndex((stage) => time < stage.end);
    const phase = index < 0 ? stages.length - 1 : index;
    return { phase, stage: stages[phase], local: time - stages[phase].start };
  };
  const attr = (element, name, value) => element.setAttribute(name, String(value));
  function visible(element, alpha) {
    alpha = clamp(alpha);
    attr(element, 'opacity', alpha);
    attr(element, 'visibility', alpha > .001 ? 'visible' : 'hidden');
  }
  function move(element, x, y) { attr(element, 'transform', 'translate(' + x + ' ' + y + ')'); }
  function node(tag, attributes, parent, text) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attributes).forEach(([name, value]) => attr(element, name, value));
    if (text !== undefined) element.textContent = text;
    parent.append(element);
    return element;
  }
  function cell(parent, letter, x, y, width = 46, key = false) {
    const group = node('g', { class: 'cpa-cell' + (key ? ' is-key' : '') }, parent);
    node('rect', { x: -width / 2, y: -25, width, height: 50, rx: 7 }, group);
    node('text', { y: 8, 'text-anchor': 'middle', class: 'cpa-mono' }, group, letter);
    move(group, x, y);
    return group;
  }
  const letters = ['A', 'B', 'C', 'D', '…', 'Z'];
  const alphabetCells = letters.map((letter, i) => {
    const group = node('g', {}, $('#cpa-alphabet'));
    cell(group, letter, 190 + i * 144, 80, 60);
    node('text', { x: 190 + i * 144, y: 125, 'text-anchor': 'middle', class: 'cpa-number' }, group, letter === '…' ? '…' : alphabet.indexOf(letter));
    return group;
  });
  const inputCells = [...sample.query].map((letter, i) => {
    const group = cell($('#cpa-input-cells'), letter, 92 + i * 51, 162, 43);
    node('text', { y: 58, 'text-anchor': 'middle', class: 'cpa-number' }, group, '0');
    return group;
  });
  const returnCells = [...sample.response].map((letter, i) => cell($('#cpa-return-cells'), letter, 802 + i * 51, 162, 43));
  const recovery = [...sample.response].map((letter, i) => {
    const x = 290 + i * 150;
    cell($('#cpa-recovery-columns'), 'A · 0', x, 63, 105);
    const cipher = cell($('#cpa-recovery-columns'), letter, x, 137, 105);
    node('text', { y: 14, x: 34, 'text-anchor': 'middle', class: 'cpa-number' }, cipher, alphabet.indexOf(letter));
    const arrow = node('path', { d: 'M' + x + ' 169V193', class: 'cpa-wire' }, $('#cpa-recovery-columns'));
    const key = cell($('#cpa-recovery-columns'), letter, x, 228, 105, true);
    const flight = cell($('#cpa-recovery-columns'), letter, x, 137, 55, true);
    return { x, cipher, arrow, key, flight };
  });
  const cipherLetters = sample.ciphertext.replace(/ /g, '');
  const plainLetters = CpaDemo.decrypt(sample.ciphertext, sample.response).replace(/ /g, '');
  const decryptCells = [...cipherLetters].map((letter, i) => {
    const x = 218 + i * 72;
    return { cipher: cell($('#cpa-decrypt-columns'), letter, x, 55),
      key: cell($('#cpa-decrypt-columns'), sample.key[i % sample.key.length], x, 124, 46, true),
      plain: cell($('#cpa-decrypt-columns'), plainLetters[i], x, 193) };
  });
  const summary = [
    ['主动选明文', sample.query, '攻击者设计输入'],
    ['取得密文', sample.response, '系统加密后返回'],
    ['推得密钥', sample.response, 'A = 0，所以 C = K'],
    ['读出目标消息', sample.plaintext, '用密钥解密目标'],
  ].map(([label, value, note], i) => {
    const group = node('g', {}, $('#cpa-summary-items'));
    const x = 35 + i * 270;
    node('rect', { x, y: 50, width: 235, height: 145, rx: 12, class: 'cpa-card' }, group);
    node('text', { x: x + 118, y: 85, 'text-anchor': 'middle', class: 'cpa-label' }, group, label);
    node('text', { x: x + 118, y: 132, 'text-anchor': 'middle', class: i === 3 ? 'cpa-mono cpa-key' : 'cpa-mono', 'font-size': 22 }, group, value);
    node('text', { x: x + 118, y: 169, 'text-anchor': 'middle', class: 'cpa-note' }, group, note);
    if (i < 3) node('path', { d: 'M' + (x + 241) + ' 120h20', class: 'cpa-wire' }, group);
    return group;
  });

  function render() {
    const { phase, stage, local } = position();
    if (seen !== phase) {
      seen = phase;
      $('#cpa-stage-title').textContent = stage.title;
      $('#cpa-step-index').textContent = String(phase + 1).padStart(2, '0') + ' / 07';
      $('#cpa-caption-label').textContent = stage.label;
      $('#cpa-caption').textContent = stage.caption;
    }
    dialog.querySelectorAll('[data-cpa-chapter]').forEach((button) => {
      const index = Number(button.dataset.cpaChapter);
      button.classList.toggle('is-current', index === phase);
      button.classList.toggle('is-past', index < phase);
      if (index === phase) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    const scene = ['setup', 'rule', 'query', 'query', 'recover', 'decrypt', 'summary'][phase];
    for (const name of ['setup', 'rule', 'query', 'recover', 'decrypt', 'summary']) visible($('#cpa-' + name + '-scene'), name === scene ? 1 : 0);
    alphabetCells.forEach((element, i) => visible(element, phase === 1 ? ease(ramp(local, i * .45, i * .45 + .7)) : 0));
    visible($('#cpa-rule-equation'), ease(ramp(local, 3.2, 4.2)));
    const queryTime = time - stages[2].start;
    inputCells.forEach((element, i) => visible(element, ease(ramp(queryTime, .5 + i * .4, 1.1 + i * .4))));
    const request = ease(ramp(queryTime, 5, 7.5));
    visible($('#cpa-request-route'), phase === 2 && queryTime >= 5 ? 1 : 0);
    visible($('#cpa-request-packet'), queryTime >= 5 && queryTime < 8.2 ? ramp(queryTime, 5, 5.4) * (1 - ramp(queryTime, 7.5, 8.2)) : 0);
    move($('#cpa-request-packet'), 195 + 355 * request, 28);
    const responseTime = time - stages[3].start;
    const response = ease(ramp(responseTime, 1.5, 4.5));
    visible($('#cpa-response-route'), phase === 3 && responseTime >= 1.5 ? 1 : 0);
    visible($('#cpa-response-packet'), phase === 3 ? ramp(responseTime, 1.5, 2) * (1 - ramp(responseTime, 4.5, 5.2)) : 0);
    move($('#cpa-response-packet'), 550 + 355 * response, 28);
    returnCells.forEach((element, i) => visible(element, phase === 3 ? ease(ramp(responseTime, 4.8 + i * .35, 5.4 + i * .35)) : 0));
    $('#cpa-return-note').textContent = phase === 3 ? responseTime >= 6.8 ? '先记下这五个密文字母。' : '系统正在处理并返回密文。' : '等待系统返回密文。';
    $('#cpa-query-note').textContent = phase === 3 ? '同一密钥只在系统内部使用；攻击者看到的是加密输出。' : '选择 A 的原因：在加密加法中，0 不改变密钥数值。';
    const recoveryTime = time - stages[4].start;
    const recovered = recovery.map((column, i) => {
      const progress = ease(ramp(recoveryTime, 2 + i * 1.8, 3.1 + i * 1.8));
      visible(column.arrow, progress > 0 ? 1 : 0);
      visible(column.key, progress >= 1 ? 1 : 0);
      visible(column.flight, progress > 0 && progress < 1 ? 1 : 0);
      move(column.flight, column.x, 137 + 91 * progress);
      column.cipher.classList.toggle('is-active', phase === 4 && progress > 0 && progress < 1);
      return progress >= 1;
    });
    $('#cpa-known-key').textContent = [...sample.response].map((letter, i) => recovered[i] ? letter : '?').join(' ');
    const complete = recovered.every(Boolean);
    $('#cpa-key-label').textContent = complete ? '由查询结果恢复的密钥' : '尚不知道的密钥';
    $('#cpa-known-key').classList.toggle('is-recovered', complete);
    $('#cpa-recovery-formula').textContent = complete ? 'K = C = L E M O N → 密钥已恢复' : 'Cᵢ = (0 + Kᵢ) mod 26 → Kᵢ = Cᵢ';
    const decryptTime = time - stages[5].start;
    const current = Math.max(0, Math.min(cipherLetters.length - 1, Math.floor((decryptTime - 2) / .85)));
    decryptCells.forEach((column, i) => {
      visible(column.key, ease(ramp(decryptTime, .15 + i * .09, .6 + i * .09)));
      visible(column.plain, ease(ramp(decryptTime, 2.3 + i * .85, 2.8 + i * .85)));
      column.cipher.classList.toggle('is-active', phase === 5 && i === current && decryptTime < 12.7);
      column.key.classList.toggle('is-active', phase === 5 && i === current && decryptTime < 12.7);
    });
    const c = alphabet.indexOf(cipherLetters[current]), k = alphabet.indexOf(sample.key[current % sample.key.length]);
    $('#cpa-decrypt-formula').textContent = decryptTime < 2 || decryptTime >= 12.7 ? 'Pᵢ = (Cᵢ − Kᵢ + 26) mod 26' : cipherLetters[current] + '(' + c + ') − ' + sample.key[current % sample.key.length] + '(' + k + ') → (' + c + ' − ' + k + ' + 26) mod 26 = ' + ((c - k + 26) % 26) + ' → ' + plainLetters[current];
    visible($('#cpa-plaintext'), ease(ramp(decryptTime, 13, 14)));
    summary.forEach((element, i) => visible(element, ease(ramp(local, .3 + i * 1.1, 1 + i * 1.1))));
    $('#cpa-time-now').textContent = clock(time);
    $('#cpa-time-total').textContent = clock(total);
    $('#cpa-scrubber').value = String(Math.round(time / total * 1000));
    const atEnd = mode === 'manual' && time >= stage.end - .0011;
    $('[data-cpa-pause]').textContent = playing ? '暂停' : atEnd ? '本段结束' : time >= total ? '重播' : '播放';
    $('[data-cpa-pause]').disabled = atEnd;
    $('[data-cpa-mode]').textContent = mode === 'auto' ? '自动播放' : '手动逐段';
    $('[data-cpa-mode]').setAttribute('aria-label', '当前模式：' + (mode === 'auto' ? '自动播放；点击切换到手动逐段' : '手动逐段；点击切换到自动播放'));
    $('[data-cpa-prev]').disabled = phase === 0;
    $('[data-cpa-next]').disabled = phase === stages.length - 1;
  }
  function stop() {
    playing = false;
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    stamp = null;
  }
  function tick(now) {
    if (!playing || !dialog.open) return;
    const limit = mode === 'manual' ? position().stage.end - .001 : total;
    if (stamp !== null) time = Math.min(limit, time + Math.min(.15, (now - stamp) / 1000) * speed);
    stamp = now;
    if (time >= limit) stop();
    render();
    if (playing) frame = requestAnimationFrame(tick);
  }
  function play() {
    if (playing) return;
    if (mode === 'manual' && time >= position().stage.end - .0011) return;
    if (time >= total) time = 0;
    if (reducedMotion.matches) { time = position().stage.end - .001; render(); return; }
    playing = true;
    stamp = null;
    render();
    frame = requestAnimationFrame(tick);
  }
  function seek(value, resume = false) {
    stop();
    time = Math.max(0, Math.min(total, value));
    render();
    if (resume) play();
  }
  function jump(index) {
    seek(reducedMotion.matches ? stages[index].end - .001 : stages[index].start, !reducedMotion.matches);
  }
  function close() { stop(); dialog.close(); }
  trigger.addEventListener('click', () => {
    stop();
    time = 0;
    seen = -1;
    if (reducedMotion.matches) { mode = 'manual'; time = stages[0].end - .001; }
    dialog.showModal();
    document.body.classList.add('des-demo-open');
    render();
    if (mode === 'auto') play();
    $('[data-cpa-close]').focus();
  });
  $('[data-cpa-close]').addEventListener('click', close);
  $('[data-cpa-pause]').addEventListener('click', () => { if (playing) { stop(); render(); } else play(); });
  $('[data-cpa-restart]').addEventListener('click', () => { seek(0); if (mode === 'auto') play(); else jump(0); });
  $('[data-cpa-prev]').addEventListener('click', () => jump(Math.max(0, position().phase - 1)));
  $('[data-cpa-next]').addEventListener('click', () => jump(Math.min(stages.length - 1, position().phase + 1)));
  dialog.querySelectorAll('[data-cpa-chapter]').forEach((button) => button.addEventListener('click', () => jump(Number(button.dataset.cpaChapter))));
  $('[data-cpa-mode]').addEventListener('click', () => { mode = mode === 'auto' ? 'manual' : 'auto'; stop(); render(); });
  $('#cpa-speed').addEventListener('change', (event) => { speed = Number(event.target.value); });
  $('#cpa-scrubber').addEventListener('input', (event) => {
    if (!event.target.dataset.dragging) { scrubPlaying = playing; event.target.dataset.dragging = 'true'; }
    seek(Number(event.target.value) / 1000 * total);
  });
  $('#cpa-scrubber').addEventListener('change', (event) => {
    delete event.target.dataset.dragging;
    if (scrubPlaying && time < total) play();
    scrubPlaying = false;
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches && dialog.open) { stop(); mode = 'manual'; time = position().stage.end - .001; render(); }
  });
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
  dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
  dialog.addEventListener('close', () => { stop(); document.body.classList.remove('des-demo-open'); trigger.focus(); });
})();
