'use strict';

const StreamCipherDemo = (() => {
  const xorBits = (left, right) => [...left].map((bit, index) => bit === right[index] ? '0' : '1').join('');
  const example = (plain = '0110', stream = '1011') => {
    const cipher = xorBits(plain, stream);
    return { plain, stream, cipher, restored: xorBits(cipher, stream) };
  };
  const motion = (fraction) => ({
    feed: Math.min(1, fraction / .36),
    showInputs: fraction < .36,
    pulse: fraction >= .36 && fraction < .56,
    showOutput: fraction >= .56,
    output: Math.max(0, Math.min(1, (fraction - .56) / .34)),
    complete: fraction >= .9,
  });
  return { xorBits, example, motion };
})();

if (typeof module !== 'undefined') module.exports = StreamCipherDemo;

if (typeof document !== 'undefined') (() => {
  const dialog = document.getElementById('stream-demo');
  const trigger = document.querySelector('[data-stream-open]');
  if (!dialog || !trigger) return;
  const $ = (selector) => dialog.querySelector(selector);
  const sample = StreamCipherDemo.example();
  const stages = [
    { kind: 'intro', duration: 6, title: '先看要解决的问题', description: '已有明文比特 p = 0110。沿图观察：密钥从右侧进入生成器，密钥流从上路到达 XOR，明文从左下方到达 XOR。' },
    { kind: 'stream', duration: 5, title: '生成对应的密钥流', description: '生成器输出本例的 k = 1011。这里直接给出教学用 0/1；真实算法还需密钥、nonce 等参数。接下来让 p 和 k 的对应位一同进入 XOR。' },
    ...Array.from({ length: 4 }, (_, index) => ({ kind: 'encrypt', index, duration: 6,
      title: '加密第 ' + (index + 1) + ' 位', description: '第 ' + (index + 1) + ' 位明文和同位置密钥流一起进入 ⊕。两个输入相同得 0，不同得 1。' })),
    { kind: 'summary', duration: 7, title: '核对结果', description: '四个蓝色结果依次组成密文 c = ' + sample.cipher + '。接收方用同一段 k 再异或即可恢复 p；同一密钥下不得重复 nonce，以免重用密钥流。' },
  ];
  let total = 0;
  stages.forEach((stage) => { stage.start = total; total += stage.duration; stage.end = total; });
  let time = 0;
  let speed = 1;
  let mode = 'auto';
  let playing = false;
  let frame = null;
  let lastStamp = 0;
  let shownPhase = -1;
  let scrubWasPlaying = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clock = (seconds) => String(Math.floor(seconds / 60)).padStart(2, '0') + ':' +
    String(Math.floor(seconds % 60)).padStart(2, '0');
  function locate() {
    const index = stages.findIndex((stage) => time < stage.end);
    const phase = index < 0 ? stages.length - 1 : index;
    const stage = stages[phase];
    return { phase, stage, fraction: Math.max(0, Math.min(1, (time - stage.start) / stage.duration)) };
  }
  function render() {
    const { phase, stage, fraction } = locate();
    if (shownPhase !== phase) {
      $('.des-body').scrollTop = 0;
      shownPhase = phase;
    }
    const movement = StreamCipherDemo.motion(fraction);
    const ready = movement.complete;
    const encryptedCount = stage.kind === 'encrypt' ? stage.index + Number(ready)
      : stage.kind === 'summary' ? 4 : 0;
    const current = stage.kind === 'encrypt' ? stage.index : -1;
    $('#stream-step-index').textContent = '第 ' + (phase + 1) + ' / ' + stages.length + ' 段';
    $('#stream-step-title').textContent = stage.title;
    $('#stream-step-description').textContent = stage.description;
    const moving = current >= 0;
    function placeToken(tokenId, pathId, bit, progress, visible) {
      const token = $(tokenId);
      token.classList.toggle('is-visible', visible);
      if (!visible) return;
      const path = $(pathId);
      const point = path.getPointAtLength(path.getTotalLength() * progress);
      token.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')');
      token.querySelector('text').textContent = bit;
    }
    placeToken('#stream-key-token', '#stream-key-path', sample.stream[current], movement.feed,
      moving && movement.showInputs);
    placeToken('#stream-input-token', '#stream-input-path', sample.plain[current], movement.feed,
      moving && movement.showInputs);
    placeToken('#stream-output-token', '#stream-output-path', sample.cipher[current], movement.output,
      moving && movement.showOutput);
    $('#stream-accumulated').textContent = encryptedCount ? '已得 c = ' + sample.cipher.slice(0, encryptedCount) : '';
    const inBit = current < 0 ? '' : sample.plain[current];
    const keyBit = current < 0 ? '' : sample.stream[current];
    const outBit = current < 0 ? '' : sample.cipher[current];
    $('#stream-equation').textContent = current >= 0
      ? 'p' + (current + 1) + ' ⊕ k' + (current + 1) + ' = c' + (current + 1) + '：' + inBit + ' ⊕ ' + keyBit +
        (movement.showOutput ? ' = ' + outBit : ' = ?')
      : stage.kind === 'summary' ? 'c = p ⊕ k = ' + sample.cipher + '；p = c ⊕ k = ' + sample.restored : '';
    $('.stream-generator').classList.toggle('is-active', stage.kind === 'stream');
    $('.stream-xor').classList.toggle('is-pulsing', moving && movement.pulse);
    $('.stream-xor-mark').classList.toggle('is-pulsing', moving && movement.pulse);
    dialog.classList.toggle('is-playing', playing);
    $('#stream-time-now').textContent = clock(time);
    $('#stream-scrubber').value = String(Math.round(time / total * 1000));
    $('[data-stream-pause]').textContent = playing ? '暂停' : '继续';
    $('[data-stream-mode]').textContent = mode === 'auto' ? '自动播放' : '手动逐段';
    $('[data-stream-mode]').setAttribute('aria-label', '当前模式：' + (mode === 'auto' ? '自动播放' : '手动逐段') + '；点击切换');
    $('[data-stream-prev]').disabled = phase === 0;
    $('[data-stream-next]').disabled = phase === stages.length - 1;
  }
  function stop() {
    playing = false;
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    lastStamp = 0;
  }
  function tick(stamp) {
    if (!playing || !dialog.open) return;
    const { stage } = locate();
    const limit = mode === 'manual' ? stage.end - .001 : total;
    if (lastStamp) time = Math.min(limit, time + Math.min(.08, (stamp - lastStamp) / 1000) * speed);
    lastStamp = stamp;
    if (time >= limit) stop();
    render();
    if (playing) frame = requestAnimationFrame(tick);
  }
  function play() {
    if (time >= total) time = 0;
    if (reducedMotion.matches) {
      time = locate().stage.end - .001;
      render();
      return;
    }
    if (playing) return;
    playing = true;
    lastStamp = 0;
    render();
    frame = requestAnimationFrame(tick);
  }
  function seek(value, resume = playing) {
    stop();
    time = Math.max(0, Math.min(total, value));
    render();
    if (resume && time < total) play();
  }
  function close() { stop(); dialog.close(); }
  trigger.addEventListener('click', () => {
    time = 0;
    shownPhase = -1;
    dialog.showModal();
    document.body.classList.add('des-demo-open');
    $('#stream-time-total').textContent = clock(total);
    if (mode === 'auto' && !reducedMotion.matches) play(); else render();
  });
  $('[data-stream-close]').addEventListener('click', close);
  $('[data-stream-restart]').addEventListener('click', () => seek(0, true));
  $('[data-stream-pause]').addEventListener('click', () => { if (playing) { stop(); render(); } else play(); });
  $('[data-stream-prev]').addEventListener('click', () => seek(stages[Math.max(0, locate().phase - 1)].start, true));
  $('[data-stream-next]').addEventListener('click', () => seek(stages[Math.min(stages.length - 1, locate().phase + 1)].start, true));
  $('[data-stream-mode]').addEventListener('click', () => {
    mode = mode === 'auto' ? 'manual' : 'auto';
    if (mode === 'auto' && !playing) play(); else render();
  });
  $('#stream-speed').addEventListener('change', (event) => { speed = Number(event.target.value); });
  const scrubber = $('#stream-scrubber');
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
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
  dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
  dialog.addEventListener('close', () => { document.body.classList.remove('des-demo-open'); stop(); });
})();
