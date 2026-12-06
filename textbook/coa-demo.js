'use strict';

const CoaDemo = (() => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const rotate = (message, shift) => message.toUpperCase().replace(/[A-Z]/g, (letter) =>
    alphabet[(alphabet.indexOf(letter) + shift % 26 + 26) % 26]);
  const countLetters = (lines) => {
    const counts = Object.fromEntries([...alphabet].map((letter) => [letter, 0]));
    for (const letter of lines.join('')) if (Object.hasOwn(counts, letter)) counts[letter] += 1;
    return counts;
  };
  const shiftFromPeak = (cipherLetter, plainLetter = 'E') =>
    (alphabet.indexOf(cipherLetter) - alphabet.indexOf(plainLetter) + 26) % 26;
  const plainLines = [
    'THE NORTH GATE WILL OPEN AT SIX IN THE MORNING.',
    'GUARDS WILL CHECK EACH TRUCK BEFORE IT GOES INSIDE.',
    'DRIVERS MUST SHOW A PASS AT THE FRONT DESK.',
    'ONE SMALL VAN WILL CARRY TOOLS TO THE OLD HARBOR.',
    'THE LOADING TEAM WILL WAIT BY THE WEST WALL.',
    'IF RAIN BEGINS MOVE THE BOXES UNDER THE ROOF.',
    'ALL PACKAGES MUST STAY DRY DURING TRANSPORT.',
    'THE RADIO CHANNEL WILL CHANGE AFTER SUNSET.',
    'REPORT ANY DELAY TO THE OFFICE BY PHONE.',
    'FOUR WORKERS WILL ARRIVE WITH NEW PARTS.',
    'THE FIRST TRUCK MUST RETURN BEFORE MIDNIGHT.',
    'A GUARD WILL LOCK THE MAIN DOOR AT NINE.',
    'CHECK THE FUEL TANK BEFORE THE VAN LEAVES.',
    'THE CREW CAN USE THE BACK ROAD IF TRAFFIC IS SLOW.',
    'NO VEHICLE SHOULD STOP NEAR THE BRIDGE.',
    'SEND A FINAL STATUS REPORT WHEN THE JOB IS DONE.',
  ];
  const examples = () => {
    const shortPlain = 'MEET AT NOON';
    const shortCipher = rotate(shortPlain, 3);
    const longCipher = plainLines.map((line) => rotate(line, 7));
    const counts = countLetters(longCipher);
    const totalLetters = Object.values(counts).reduce((sum, count) => sum + count, 0);
    const peak = alphabet.split('').sort((left, right) => counts[right] - counts[left])[0];
    return { shortPlain, shortCipher, plainLines, longCipher, counts, totalLetters, peak,
      inferredShift: shiftFromPeak(peak) };
  };
  return { alphabet, rotate, countLetters, shiftFromPeak, examples };
})();

if (typeof module !== 'undefined') module.exports = CoaDemo;

if (typeof document !== 'undefined') (() => {
  const dialog = document.getElementById('coa-demo');
  const trigger = document.querySelector('[data-coa-open]');
  if (!dialog || !trigger) return;
  const $ = (selector) => dialog.querySelector(selector);
  const sample = CoaDemo.examples();
  const alphabet = CoaDemo.alphabet;
  const stream = sample.longCipher.join('').replace(/[^A-Z]/g, '');
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const ease = (value) => { const x = clamp(value); return x * x * (3 - 2 * x); };
  const between = (time, start, end) => clamp((time - start) / (end - start));
  const steppedPosition = (progress, first, last) => {
    const raw = first + (last - first) * progress;
    const key = Math.floor(raw);
    return key + ease((raw - key - .72) / .28);
  };
  const stages = [
    { start: 0, end: 5, label: '截获电报', text: '唯一证据是这条密文。已知使用凯撒密码，位移只有 0 到 25：可以全部试一次。' },
    { start: 5, end: 13, label: '看懂一次尝试', text: '先看前四个字母：每次向左多移一格。右侧保留整句尝试结果；原密文始终不变。' },
    { start: 13, end: 25, label: '穷举剩余位移', text: '继续试完所有位移。每个候选都来自同一条密文，不需要事先知道原文。' },
    { start: 25, end: 33, label: '核对可读结果', text: '回看 k = 3：「MEET AT NOON」意为“中午见”。语言的可读性帮助我们从候选中作出判断。' },
    { start: 33, end: 41, label: '截获更长密文', text: '另一批电报使用同一个未知位移。16 行密文陆续到达；看看它们留下了什么语言规律。' },
    { start: 41, end: 51, label: '统计字母', text: '只统计 A—Z。字母进入计数器，柱子随次数增长；空格和标点不参与统计。' },
    { start: 51, end: 57, label: '找到统计线索', text: 'L 出现 67 次，是这批密文中最多的字母。凯撒替换保留了次数，最高峰可能来自英语常见的 E。' },
    { start: 57, end: 68, label: '推一个位移候选', text: '将密文字母表向左移动，让 L 对齐 E。观察移动了多少格，再把这个位移作为候选，用整段文字检验。' },
    { start: 68, end: 86, label: '用实际解密验证', text: '用候选位移逐字还原。先读第一行，再核对其余电报；频率推测必须接受可读性的检验。' },
    { start: 86, end: 92, label: '理解这条线索', text: '这次频率线索找对了位移。短文本或特殊文体未必如此；最高频字母并不总是 E。' },
  ];
  const total = stages[stages.length - 1].end;
  let time = 0, speed = 1, mode = 'auto', playing = false, frame = null, stamp = null, seen = -1, dragging = false, resumeAfterScrub = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) mode = 'manual';
  const svgNS = 'http://www.w3.org/2000/svg';
  const node = (tag, attrs, parent, text) => {
    const element = document.createElementNS(svgNS, tag);
    Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, value));
    if (text !== undefined) element.textContent = text;
    parent.append(element);
    return element;
  };
  const visibility = (element, value) => {
    element.setAttribute('opacity', value);
    element.setAttribute('visibility', value > .001 ? 'visible' : 'hidden');
  };
  const clock = (seconds) => String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  const phaseAt = () => { const index = stages.findIndex((stage) => time < stage.end); return index < 0 ? stages.length - 1 : index; };
  // All motion is a pure function of playback time, so pause and seeking freeze every object.
  const output = [...'PHHW'].map((letter, i) => {
    const x = 65 + i * 72;
    node('rect', { x, y: 170, width: 61, height: 51, rx: 7, class: 'coa-slot' }, $('#coa-letter-slots'));
    node('text', { x: x + 30, y: 205, class: 'coa-letter' }, $('#coa-letter-slots'), letter);
    node('rect', { x, y: 263, width: 61, height: 51, rx: 7, class: 'coa-slot' }, $('#coa-output-slots'));
    return [node('text', { x: x + 30, y: 298, class: 'coa-letter' }, $('#coa-output-slots')),
      node('text', { x: x + 30, y: 298, class: 'coa-letter' }, $('#coa-output-slots'))];
  });
  const trials = Array.from({ length: 26 }, (_, i) => {
    const group = node('g', { transform: 'translate(0 ' + i * 45 + ')' }, $('#coa-trials'));
    node('text', { x: 510, y: 243, class: 'coa-trial-key' }, group, 'k = ' + String(i).padStart(2, '0'));
    return node('text', { x: 595, y: 243, class: 'coa-trial-text' }, group);
  });
  const captureLines = sample.longCipher.map((line, i) => node('text', { x: 82, y: 80 + i * 27, class: 'coa-capture-text' }, $('#coa-cipher-lines'), String(i + 1).padStart(2, '0') + '   ' + line));
  const bars = [...alphabet].map((letter, i) => {
    const x = 76 + i * 33.3;
    return { rect: node('rect', { x, y: 350, width: 22, height: 0, rx: 3, fill: '#9cb7ca' }, $('#coa-bars')),
      count: node('text', { x: x + 11, y: 333, class: 'coa-bar-count' }, $('#coa-bars'), ''),
      letter: node('text', { x: x + 11, y: 374, class: 'coa-bar-letter' }, $('#coa-bars'), letter) };
  });
  const particles = Array.from({ length: 7 }, () => node('text', { class: 'coa-particle', x: 0, y: 0 }, $('#coa-flying-letters')));
  for (let i = 0; i < 52; i++) node('text', { x: 150 + i * 28, y: 215, class: 'coa-rail-letter' }, $('#coa-cipher-rail'), alphabet[i % 26]);
  [...alphabet].forEach((letter, i) => node('text', { x: 150 + i * 28, y: 272, class: 'coa-rail-letter' }, $('#coa-plain-rail'), letter));
  const firstLine = sample.longCipher[0];
  const decode = [...firstLine].map((letter, i) => ({
    cipher: node('text', { x: 65 + i * 18.5, y: 177, class: 'coa-decode-letter' }, $('#coa-decode-cipher'), letter),
    plain: node('text', { x: 65 + i * 18.5, y: 287, class: 'coa-decode-letter' }, $('#coa-decode-plain'), sample.plainLines[0][i]),
  }));
  const following = sample.plainLines.slice(1).map((line, i) => node('text', { x: 65, y: 326 + i * 23, class: 'coa-follow-text' }, $('#coa-follow-lines'), line));
  const highlight = node('rect', { x: 60, y: 152, width: 23, height: 146, rx: 5, fill: '#1674c8', opacity: .08 }, $('#coa-decode'));
  $('#coa-decode').insertBefore(highlight, $('#coa-decode-cipher'));

  function render() {
    const phase = time >= total ? stages.length - 1 : phaseAt();
    const stage = stages[phase];
    if (phase !== seen) {
      $('#coa-step-index').textContent = String(phase + 1).padStart(2, '0') + ' / ' + stage.label;
      seen = phase;
    }
    const guidance = stage.text;
    if ($('#coa-step-description').textContent !== guidance) $('#coa-step-description').textContent = guidance;
    const copyAlpha = playing ? ease(between(time, stage.start, stage.start + .3)) * (1 - ease(between(time, stage.end - .25, stage.end))) : 1;
    $('.coa-guidance').style.opacity = String(copyAlpha);
    const machineIn = ease(between(time, .8, 2));
    visibility($('#coa-shift-machine'), machineIn);
    $('#coa-shift-machine').setAttribute('transform', 'translate(0 ' + (18 * (1 - machineIn)) + ')');
    const trialsIn = ease(between(time, 2.5, 4));
    visibility($('#coa-trial-panel'), trialsIn);
    $('#coa-trial-panel').setAttribute('transform', 'translate(' + (24 * (1 - trialsIn)) + ' 0)');
    dialog.querySelectorAll('[data-coa-case]').forEach((button) => button.setAttribute('aria-pressed', String(Number(button.dataset.coaCase) === (time < 33 ? 0 : 1))));
    const caseBlend = ease(between(time, 33.5, 34.1));
    visibility($('#coa-brute-scene'), 1 - ease(between(time, 33, 33.45)));
    visibility($('#coa-frequency-scene'), caseBlend);
    $('#coa-brute-scene').setAttribute('transform', 'translate(' + (-35 * caseBlend) + ' 0)');
    $('#coa-frequency-scene').setAttribute('transform', 'translate(' + (35 * (1 - caseBlend)) + ' 0)');
    let position = steppedPosition(between(time, 5, 11), 0, 3);
    if (time >= 13) position = steppedPosition(between(time, 13, 24), 3, 25);
    if (time >= 25) position = 25 - 22 * ease(between(time, 25, 28));
    const key = Math.floor(position + .00001);
    const fraction = position - key;
    const next = Math.min(25, key + 1);
    const tested = time >= 24 ? 26 : Math.min(26, key + 1);
    const calculated = Math.min(26, tested + (fraction > 0 ? 1 : 0));
    $('#coa-trials').setAttribute('transform', 'translate(0 ' + (-position * 45) + ')');
    trials.forEach((element, i) => {
      element.textContent = i < calculated ? CoaDemo.rotate(sample.shortCipher, -i) : '等待尝试';
      element.style.fill = time >= 28 && i === 3 ? '#176fc1' : i < calculated ? '#294456' : '#b0bec7';
      element.style.fontWeight = time >= 28 && i === 3 ? '700' : '500';
    });
    output.forEach(([current, incoming], i) => {
      current.textContent = CoaDemo.rotate(sample.shortCipher, -key)[i];
      incoming.textContent = CoaDemo.rotate(sample.shortCipher, -next)[i];
      current.setAttribute('transform', 'translate(0 ' + (-15 * fraction) + ')');
      incoming.setAttribute('transform', 'translate(0 ' + (15 * (1 - fraction)) + ')');
      current.setAttribute('opacity', clamp(1 - 2 * fraction)); incoming.setAttribute('opacity', clamp(2 * fraction - 1));
      current.style.fill = incoming.style.fill = time >= 28 ? '#176fc1' : '#294456';
    });
    $('#coa-shift-label').textContent = '向左移 ' + key + ' 位';
    $('#coa-trial-count').textContent = time < 5 ? '从 k = 0 开始，逐个尝试' : '已试 ' + tested + ' / 26 个位移';
    $('#coa-readable').textContent = time >= 28 ? '读得通的一行 ↑' : '';
    visibility($('#coa-brute-result'), ease(between(time, 28, 29)));

    const capture = 16 * between(time, 34, 41);
    const captured = Math.min(16, Math.ceil(capture));
    captureLines.forEach((line, i) => line.setAttribute('opacity', clamp((capture - i) * 2)));
    $('#coa-cipher-lines').setAttribute('transform', 'translate(0 ' + (-Math.max(0, capture - 2.5) * 27) + ')');
    $('#coa-captured-count').textContent = '已截获 ' + captured + ' / 16 行';
    const counted = Math.floor(sample.totalLetters * between(time, 41, 50));
    const counts = CoaDemo.countLetters([stream.slice(0, counted)]);
    const peak = ease(between(time, 51, 53));
    $('#coa-letter-total').textContent = '已统计 ' + counted + ' / ' + sample.totalLetters + ' 个字母';
    bars.forEach((bar, i) => {
      const letter = alphabet[i], height = counts[letter] / sample.counts.L * 130;
      bar.rect.setAttribute('height', height); bar.rect.setAttribute('y', 350 - height);
      bar.rect.setAttribute('fill', letter === 'L' && peak > 0 ? '#1674c8' : '#9cb7ca');
      bar.rect.setAttribute('opacity', letter === 'L' ? 1 : 1 - .7 * peak);
      bar.count.textContent = counts[letter] ? String(counts[letter]) : '';
      bar.count.setAttribute('y', 342 - height);
      bar.count.setAttribute('opacity', letter === 'L' ? 1 : 1 - .7 * peak);
      bar.letter.setAttribute('opacity', letter === 'L' ? 1 : 1 - .4 * peak);
    });
    particles.forEach((particle, i) => {
      const cycle = (time - 41) * 1.7 - i * .21;
      const p = cycle - Math.floor(cycle);
      const index = Math.max(0, Math.min(stream.length - 1, Math.floor((cycle + i * .21) * 31) + i * 7));
      const letter = stream[index], targetX = 87 + alphabet.indexOf(letter) * 33.3;
      particle.textContent = letter;
      particle.setAttribute('x', 140 + (targetX - 140) * ease(p));
      const targetY = 350 - counts[letter] / sample.counts.L * 130;
      particle.setAttribute('y', 138 + (targetY - 138) * p - 45 * Math.sin(p * Math.PI));
      particle.setAttribute('opacity', time >= 41 && time < 50 && cycle > 0 ? Math.sin(p * Math.PI) : 0);
    });
    const peakFlight = ease(between(time, 57, 58.8));
    const peakToken = $('#coa-peak-flight');
    peakToken.setAttribute('x', 453.3 + (65 - 453.3) * peakFlight);
    peakToken.setAttribute('y', 374 + (83 - 374) * peakFlight - Math.sin(peakFlight * Math.PI) * 30);
    peakToken.style.fontSize = (15 + 19 * peakFlight) + 'px';
    visibility(peakToken, time >= 57 && time < 58.8 ? Math.min(1, (time - 57) * 3) : 0);
    visibility($('#coa-statistical-peak'), time >= 58.8 ? 1 : 0);
    const alignBlend = ease(between(time, 57, 58.8));
    const decodeBlend = ease(between(time, 68.5, 69));
    visibility($('#coa-capture-panel'), 1 - ease(between(time, 57, 57.45)));
    visibility($('#coa-chart'), 1 - ease(between(time, 57, 57.45)));
    $('#coa-chart').setAttribute('transform', 'translate(0 ' + (-22 * alignBlend) + ')');
    visibility($('#coa-align'), ease(between(time, 57.5, 58.2)) * (1 - ease(between(time, 68, 68.45))));
    const alignment = ease(between(time, 59, 64));
    $('#coa-cipher-rail').setAttribute('transform', 'translate(' + (-7 * 28 * alignment) + ' 0)');
    [...$('#coa-cipher-rail').children].forEach((element, i) => { element.style.fill = i === 11 ? '#1674c8' : '#72899b'; });
    [...$('#coa-plain-rail').children].forEach((element, i) => { element.style.fill = i === 4 ? '#1674c8' : '#72899b'; });
    visibility($('#coa-shift-proof'), ease(between(time, 64, 65)));
    visibility($('#coa-decode'), decodeBlend);
    const decodeProgress = firstLine.length * between(time, 69.5, 76);
    decode.forEach(({ cipher, plain }, i) => {
      const p = clamp((decodeProgress - i) * 1.2);
      cipher.setAttribute('opacity', 1 - p * .55);
      plain.setAttribute('opacity', p);
      plain.setAttribute('transform', 'translate(0 ' + (-80 * (1 - ease(p))) + ')');
      plain.style.fill = '#1674c8';
    });
    highlight.setAttribute('x', 60 + Math.min(firstLine.length - 1, Math.floor(decodeProgress)) * 18.5);
    highlight.setAttribute('opacity', time >= 69.5 && time < 76 ? .08 : 0);
    following.forEach((line, i) => {
      const p = ease(between(time, 76 + i * .55, 76.5 + i * .55));
      line.setAttribute('opacity', p); line.setAttribute('transform', 'translate(0 ' + (12 * (1 - p)) + ')');
    });
    $('#coa-follow-lines').setAttribute('transform', 'translate(0 ' + (-Math.max(0, 15 * between(time, 76, 84.5) - 3) * 23) + ')');
    visibility($('#coa-verdict'), ease(between(time, 85, 86)));
    $('#coa-time-now').textContent = clock(time);
    $('#coa-time-total').textContent = clock(total);
    $('#coa-scrubber').value = String(Math.round(time / total * 1000));
    $('[data-coa-pause]').textContent = playing ? '暂停' : time >= total ? '重播' : '播放';
    $('[data-coa-mode]').textContent = mode === 'auto' ? '自动播放' : '手动逐段';
    $('[data-coa-mode]').setAttribute('aria-label', mode === 'auto' ? '当前模式：自动播放；点击切换到手动逐段' : '当前模式：手动逐段；点击切换到自动播放');
    $('[data-coa-prev]').disabled = phase === 0;
    $('[data-coa-next]').disabled = phase === stages.length - 1;
  }
  function stop() { playing = false; if (frame !== null) cancelAnimationFrame(frame); frame = null; stamp = null; }
  function tick(now) {
    if (!playing || !dialog.open) return;
    const phase = phaseAt();
    const limit = mode === 'manual' && phase < stages.length - 1 ? stages[phase].end - .001 : total;
    if (stamp !== null) time = Math.min(limit, time + Math.min(.1, (now - stamp) / 1000) * speed);
    stamp = now;
    if (time >= limit) stop();
    render();
    if (playing) frame = requestAnimationFrame(tick);
  }
  function play() {
    if (playing) return;
    if (time >= total) time = 0;
    else if (mode === 'manual' || reducedMotion.matches) {
      const phase = phaseAt();
      if (time >= stages[phase].end - .002) time = stages[Math.min(stages.length - 1, phase + 1)].start;
    }
    if (reducedMotion.matches) { const phase = phaseAt(); time = phase === stages.length - 1 ? total : stages[phase].end - .001; render(); return; }
    playing = true; stamp = null; render(); frame = requestAnimationFrame(tick);
  }
  function seek(value, resume = false) { stop(); time = Math.max(0, Math.min(total, value)); render(); if (resume) play(); }
  function close() { stop(); dialog.close(); }
  trigger.addEventListener('click', () => {
    stop(); time = 0; seen = -1; dialog.showModal(); document.body.classList.add('des-demo-open'); render(); if (mode === 'auto') play(); $('[data-coa-pause]').focus();
  });
  $('[data-coa-close]').addEventListener('click', close);
  $('[data-coa-pause]').addEventListener('click', () => { if (playing) { stop(); render(); } else play(); });
  $('[data-coa-restart]').addEventListener('click', () => seek(0, true));
  $('[data-coa-prev]').addEventListener('click', () => seek(stages[Math.max(0, phaseAt() - 1)].start, false));
  $('[data-coa-next]').addEventListener('click', () => seek(stages[Math.min(stages.length - 1, phaseAt() + 1)].start, false));
  dialog.querySelectorAll('[data-coa-case]').forEach((button) => button.addEventListener('click', () => seek(Number(button.dataset.coaCase) === 0 ? 0 : 34)));
  $('#coa-speed').addEventListener('change', (event) => { speed = Number(event.target.value); });
  $('[data-coa-mode]').addEventListener('click', () => { mode = mode === 'auto' ? 'manual' : 'auto'; stop(); render(); });
  $('#coa-scrubber').addEventListener('input', (event) => {
    if (!dragging) { resumeAfterScrub = playing; dragging = true; }
    seek(Number(event.target.value) / 1000 * total);
  });
  $('#coa-scrubber').addEventListener('change', () => { dragging = false; if (resumeAfterScrub && time < total) play(); resumeAfterScrub = false; });
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
  dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
  dialog.addEventListener('close', () => { stop(); document.body.classList.remove('des-demo-open'); });
})();
