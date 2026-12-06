'use strict';

(() => {
  const dialog = document.getElementById('sm2-demo');
  if (!dialog) return;
  const heading = [...document.querySelectorAll('.book-minor-heading')].find((item) => item.textContent.includes('SM2算法'));
  if (!heading) return;
  const opener = document.createElement('button');
  opener.className = 'rsa-demo-trigger';
  opener.type = 'button';
  opener.dataset.sm2Open = '';
  opener.textContent = '播放演示';
  heading.append(' ', opener);

  const $ = (selector) => dialog.querySelector(selector);
  const duration = 7;
  const scenes = [
    ['先把身份纳入签名', 'SM2 不只对消息签名：它会把签名者身份、公钥和曲线参数一起写入身份摘要 Z_A。', '计算身份摘要 Z_A', '将 ID_A、曲线参数 a、b、基点 G 和公钥 P_A 按规定编码，再计算 SM3。身份与公钥因此被同一摘要绑定。', 'za', [
      ['收集公开且固定的上下文', 'ID_A、a、b、G、P_A'],
      ['按标准编码后计算 SM3', 'Z_A = SM3(ENTL_A ∥ ID_A ∥ a ∥ b ∥ G ∥ P_A)'],
      ['得到身份摘要', 'Z_A 之后会与消息一起进入摘要计算'],
    ], '这里的 Z_A 是 SM2 与 ECDSA 在签名输入上的重要差异。'],
    ['把身份与消息一起摘要', '签名的对象不是原消息本身，而是 Z_A 与消息 M 拼接后的 SM3 摘要 e。', '计算消息摘要 e', '验证方会用相同的 ID_A、P_A 和 M 独立重算 e；任何一项改变都会使摘要不同。', 'hash', [
      ['保留前一步的身份摘要', 'Z_A'],
      ['拼接待签名消息', 'Z_A ∥ M，其中 M = “确认设备配置”'],
      ['计算 SM3', 'e = SM3(Z_A ∥ M)'],
    ], 'ID、公钥或消息发生变化，e 都会变化。'],
    ['用私钥和一次性随机数签名', '签名者选取仅用一次的随机数 k，先计算椭圆曲线点 [k]G，再得到签名对 (r, s)。', '生成签名 (r, s)', 'd_A 是私钥，k 是本次签名专用随机数。两者都不通过网络发送；k 的重复使用会危及私钥。', 'sign', [
      ['本地选取一次性随机数', 'k（每次签名必须重新生成）'],
      ['计算临时点并得到 r', '(x_1, y_1) = [k]G；r = (e + x_1) mod n'],
      ['结合私钥得到 s', 's = (1 + d_A)^−1 · (k − r·d_A) mod n'],
    ], '真实实现还会检查 r、s 非零及其取值范围。'],
    ['发送可公开验证的内容', '网络中发送的是消息、签名和必要的身份信息；私钥 d_A 与随机数 k 始终留在签名者本地。', '发送 M、(r, s) 与身份信息', '验证者可从证书取得公钥 P_A，再使用约定的 ID_A 重建验证所需输入。', 'send', [
      ['发送原始消息', 'M = “确认设备配置”'],
      ['附上签名', '(r, s)'],
      ['提供或约定身份与公钥', 'ID_A 与证书中的 P_A'],
    ], '签名提供完整性与来源证明，不负责对消息保密。'],
    ['验证方从头重算关键量', '验证者先检查签名格式，重算 Z_A 和 e，再把签名与公钥带入椭圆曲线验证公式。', '用公钥执行验证', '令 t = (r + s) mod n；计算 (x_1, y_1) = [s]G + [t]P_A。这个计算只需要公开参数和公钥。', 'verify', [
      ['重算绑定身份的摘要', 'Z_A = SM3(… ∥ P_A)，e = SM3(Z_A ∥ M)'],
      ['组合签名分量', 't = (r + s) mod n'],
      ['计算验证点', '(x_1, y_1) = [s]G + [t]P_A'],
    ], '验证过程不需要也无法恢复私钥 d_A。'],
    ['比较结果并做出结论', '验证者把重算值 R 与签名中的 r 比较；相等才接受消息、身份和签名三者的绑定。', '最终判定', 'R = (e + x_1) mod n。若 R = r，验证通过；否则应拒绝消息或签名。', 'result', [
      ['从验证点得到比较值', 'R = (e + x_1) mod n'],
      ['与签名分量比较', 'R  ?=  r'],
      ['验证通过', '消息完整，且签名与 ID_A、P_A 相匹配'],
    ], 'SM2 还可以用于密钥交换与公钥加密；本演示聚焦最常见的数字签名流程。'],
  ];
  let index = 0, elapsed = 0, playing = false, mode = 'auto', speed = 1, frame = 0, last = 0, resume = false, renderedPhase = -1;
  const total = () => scenes.length * duration;
  const clock = (value) => `00:${String(Math.floor(value)).padStart(2, '0')}`;

  function render() {
    const scene = scenes[index];
    const phase = Math.min(2, Math.floor(elapsed / (duration / 3)));
    renderedPhase = phase;
    const rows = scene[5].map(([label, formula], rowIndex) => `<div class="sm2-step ${rowIndex <= phase ? 'is-show' : ''} ${index === scenes.length - 1 && rowIndex === 2 ? 'is-result' : ''}"><i>${rowIndex + 1}</i><div><strong>${label}</strong><span>${formula}</span></div></div>${rowIndex < 2 ? `<div class="sm2-transfer ${phase >= rowIndex + 1 ? 'is-show' : ''}"><span>作为下一步输入</span><b>↓</b></div>` : ''}`).join('');
    $('#sm2-stage').innerHTML = `<section class="sm2-panel"><div class="sm2-panel-head"><span>SM2 原理流程</span><span>逐步展开</span></div><div class="sm2-steps">${rows}</div><div class="sm2-callout">${scene[6]}</div></section>`;
    $('#sm2-index').textContent = `动画 ${String(index + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')} · ${mode === 'auto' ? '自动播放' : '手动逐段'}`;
    $('#sm2-title').textContent = scene[0]; $('#sm2-description').textContent = scene[1];
    $('#sm2-explanation-title').textContent = scene[2];
    $('#sm2-explanation').innerHTML = `<div class="sm2-explanation-item is-principle"><dt>核心原理</dt><dd>${scene[3]}</dd></div><div class="sm2-explanation-item is-next"><dt>下一步</dt><dd>${index < scenes.length - 1 ? scenes[index + 1][2] : '由比较结果决定是否接受签名。'}</dd></div>`;
    dialog.querySelectorAll('[data-sm2-flow]').forEach((item, itemIndex) => { item.classList.toggle('is-active', itemIndex === index); item.classList.toggle('is-complete', itemIndex < index); });
    $('#sm2-flow-caption').textContent = `当前：${scene[2]}`;
    $('#sm2-flow-note').textContent = '演示省略大整数计算，仅保留签名原理与数据依赖关系。';
    controls();
  }
  function controls() { $('#sm2-now').textContent = clock(index * duration + elapsed); $('#sm2-total').textContent = clock(total()); $('#sm2-scrubber').value = Math.round((index * duration + elapsed) / total() * 1000); $('[data-sm2-pause]').textContent = playing ? '暂停' : '继续'; $('[data-sm2-prev]').disabled = index === 0; $('[data-sm2-next]').disabled = index === scenes.length - 1; }
  function stop() { playing = false; cancelAnimationFrame(frame); last = 0; }
  function tick(now) { if (!playing || !dialog.open) return; if (last) elapsed += Math.min(.1, (now - last) / 1000) * speed; last = now; if (elapsed >= duration) { if (index === scenes.length - 1 || mode === 'manual') { elapsed = duration - .001; stop(); } else { elapsed = 0; index += 1; render(); } } const phase = Math.min(2, Math.floor(elapsed / (duration / 3))); if (phase !== renderedPhase) render(); controls(); if (playing) frame = requestAnimationFrame(tick); }
  function play() { if (index * duration + elapsed >= total()) { index = 0; elapsed = 0; render(); } if (playing) return; playing = true; last = 0; controls(); frame = requestAnimationFrame(tick); }
  function goTo(next, continuePlaying = playing) { stop(); index = Math.max(0, Math.min(scenes.length - 1, next)); elapsed = 0; render(); if (continuePlaying) play(); }
  opener.onclick = () => { dialog.showModal(); document.body.classList.add('des-demo-open'); index = 0; elapsed = 0; render(); play(); };
  $('[data-sm2-close]').onclick = () => { stop(); dialog.close(); };
  $('[data-sm2-restart]').onclick = () => goTo(0, true);
  $('[data-sm2-pause]').onclick = () => (playing ? (stop(), controls()) : play());
  $('[data-sm2-prev]').onclick = () => goTo(index - 1, true); $('[data-sm2-next]').onclick = () => goTo(index + 1, true);
  $('[data-sm2-mode]').onclick = () => { mode = mode === 'auto' ? 'manual' : 'auto'; render(); };
  $('#sm2-speed').onchange = (event) => { speed = Number(event.target.value); };
  $('#sm2-scrubber').oninput = (event) => { resume = playing; stop(); const position = Number(event.target.value) / 1000 * total(); index = Math.min(scenes.length - 1, Math.floor(position / duration)); elapsed = position - index * duration; render(); };
  $('#sm2-scrubber').onchange = () => { if (resume) play(); resume = false; };
  dialog.onclose = () => { document.body.classList.remove('des-demo-open'); stop(); opener.focus(); };
})();
