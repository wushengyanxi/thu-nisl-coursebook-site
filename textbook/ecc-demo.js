'use strict';

(() => {
  const dialog = document.getElementById('ecc-demo');
  const opener = document.querySelector('[data-ecc-open]');
  if (!dialog || !opener) return;

  const $ = (selector) => dialog.querySelector(selector);
  const duration = 7;
  const scenes = [
    ['从基点开始', '先确定公开的曲线和基点 P。双方从同一个 P 出发，才能得到可比较的公钥。', '基点 P', 'P = (3, 10) 是公开约定的起点；它在教学曲线 y² = x³ + x + 1 mod 23 上。', '公开基点 P = (3, 10)', 0],
    ['把已有点加给自己', '先计算 P + P = 2P，再将 2P 加给自己得到 4P。每一步都遵循同一条曲线的点加法规则。', '倍点运算', '2P = (7, 12)，4P = (17, 3)。倍点把标量 1 依次变为 2、4，为后续拆分私钥做准备。', 'P + P = 2P；2P + 2P = 4P', 2],
    ['用二进制拆开私钥', '私钥 k = 5 可以写成 4 + 1，因此不必连续加五次 P，只需把 4P 与 P 相加。', '加点运算', '4P + P = 5P = (9, 16)。这就是“倍点—加点”计算标量乘法的基本思路。', '5 = 4 + 1，所以 5P = 4P + P', 3],
    ['发布公钥 Q', '结果 Q = 5P 可以公开。真实曲线使用远大于本例的参数，旁观者很难由 P 和 Q 反推出私钥 k。', '公钥与难题', '私钥 k = 5 保留在本地，公钥 Q = (9, 16) 可以发送给对方；难点在于椭圆曲线离散对数问题。', '私钥 k = 5  →  公钥 Q = (9, 16)', 3],
    ['用 ECDH 协商共享密钥', '双方各自生成私钥与公钥，只交换公钥；收到对方公钥后，再用自己的私钥计算共享结果。', 'ECDH / ECDHE', 'Alice 得到 S = aB，Bob 得到 S = bA。二者都等于 abP，但旁观者只看到 A 和 B。ECDHE 表示每次会话重新取 a、b。', 'A = aP，B = bP；S = aB = bA', 3, 'ecdh'],
    ['用 ECDSA 证明消息来自谁', '签名者先对消息求摘要，再用私钥和一次性随机数产生签名；验证者用公钥检查签名是否匹配摘要。', 'ECDSA', '签名由 (r, s) 构成。私钥 d 不离开签名者；随机数 k 必须仅使用一次，否则可能泄露 d。', '消息 → 摘要 h；私钥 d、随机数 k → 签名 (r, s)', 3, 'ecdsa'],
  ];
  const points = [
    ['P', 3, 10], ['2P', 7, 12], ['4P', 17, 3], ['Q = 5P', 9, 16],
  ];
  let index = 0, elapsed = 0, playing = false, mode = 'auto', speed = 1, frame = 0, last = 0, resume = false, renderedPhase = -1;
  const total = () => scenes.length * duration;
  const clock = (seconds) => `00:${String(Math.floor(seconds)).padStart(2, '0')}`;
  const flowTrack = dialog.querySelector('.dsa-flow-track');
  if (flowTrack && !flowTrack.querySelector('[data-ecc="ecdh"]')) {
    flowTrack.insertAdjacentHTML('beforeend', '<div data-ecc="ecdh">ECDH / ECDHE 协商</div><div data-ecc="ecdsa">ECDSA 签名与验证</div>');
  }

  function diagram(scene) {
    const phase = scene[6] ? Math.min(3, Math.floor(elapsed / (duration / 4))) : 3;
    if (scene[6] === 'ecdh') return ecdhDiagram(scene, phase);
    if (scene[6] === 'ecdsa') return ecdsaDiagram(scene, phase);
    let current = scene[5];
    if (index === 1) current = Math.min(2, Math.floor(elapsed / (duration / 3)));
    if (index === 2) current = elapsed < duration / 3 ? 2 : 3;
    const dots = points.map(([name, valueX, valueY], pointIndex) => {
      const state = pointIndex === current ? 'is-current' : pointIndex < current ? 'is-complete' : 'is-pending';
      const x = 68 + valueX * 18;
      const y = 184 - valueY * 7;
      return `<g class="ecc-point ${state}"><circle cx="${x}" cy="${y}" r="7"></circle><text x="${x + 11}" y="${y - 9}">${name}</text><text class="ecc-coordinate" x="${x + 11}" y="${y + 6}">(${valueX}, ${valueY})</text></g>`;
    }).join('');
    const grid = [0, 5, 10, 15, 20].map((value) => {
      const x = 68 + value * 18;
      const y = 184 - value * 7;
      return `<path class="ecc-grid" d="M${x} 30V184 M68 ${y}H464"></path><text class="ecc-tick" x="${x - 4}" y="200">${value}</text><text class="ecc-tick" x="44" y="${y + 4}">${value}</text>`;
    }).join('');
    return `<section class="ecc-curve" aria-label="椭圆曲线点运算示意">
      <div class="ecc-curve-head"><span>有限域点阵 · mod 23</span><span>离散坐标</span></div>
      <svg viewBox="0 0 520 210" role="img" aria-label="有限域内基点 P 经倍点和加点得到公钥 Q 的离散坐标图">
        ${grid}<path class="ecc-axis" d="M68 184H464 M68 30V184"></path>
        ${dots}<text class="ecc-axis-label" x="468" y="201">x</text><text class="ecc-axis-label" x="56" y="24">y</text>
      </svg>
      <div class="ecc-operation">${scene[4]}</div>
      <p>每个点都是有限域中的离散坐标；点加法由曲线方程定义，不表示在平面上沿线移动。</p>
    </section>`;
  }

  function ecdhDiagram(scene, phase) {
    return `<section class="ecc-usecase" aria-label="ECDH 密钥交换流程">
      <div class="ecc-curve-head"><span>ECDH / ECDHE · 密钥交换</span><span>双方得到相同秘密</span></div>
      <div class="ecc-exchange">
        <div class="ecc-party ecc-reveal ${phase >= 0 ? 'is-show' : ''}"><b>① Alice</b><span>本地选择私钥 a</span><strong>A = aP</strong></div>
        <div class="ecc-exchange-arrow ecc-reveal ${phase >= 2 ? 'is-show' : ''}"><span>③ 仅交换公开值</span><b>A　⇄　B</b></div>
        <div class="ecc-party ecc-reveal ${phase >= 1 ? 'is-show' : ''}"><b>② Bob</b><span>本地选择私钥 b</span><strong>B = bP</strong></div>
      </div>
      <div class="ecc-shared ecc-reveal ${phase >= 3 ? 'is-show' : ''}"><span>④ Alice：S = aB</span><b>=</b><span>④ Bob：S = bA</span><strong>共同结果：abP</strong></div>
      <p>ECDHE 使用一次性私钥 a、b；会话结束后即使长期密钥泄露，旧会话密钥仍更难被恢复。</p>
    </section>`;
  }

  function ecdsaDiagram(scene, phase) {
    return `<section class="ecc-usecase" aria-label="ECDSA 数字签名流程">
      <div class="ecc-curve-head"><span>ECDSA · 数字签名</span><span>签名与验证分离</span></div>
      <div class="ecc-sign-flow">
        <div class="ecc-reveal ${phase >= 0 ? 'is-show' : ''}"><small>① 消息</small><b>m</b></div><i class="ecc-reveal ${phase >= 0 ? 'is-show' : ''}">SHA-256</i><div class="ecc-reveal ${phase >= 1 ? 'is-show' : ''}"><small>② 摘要</small><b>h</b></div><i class="ecc-reveal ${phase >= 2 ? 'is-show' : ''}">私钥 d<br>随机数 k</i><div class="ecc-reveal ${phase >= 2 ? 'is-show' : ''}"><small>③ 签名</small><b>(r, s)</b></div><i class="ecc-reveal ${phase >= 3 ? 'is-show' : ''}">公钥 Q</i><div class="ecc-reveal ${phase >= 3 ? 'is-show' : ''}"><small>④ 验证</small><b>有效 / 无效</b></div>
      </div>
      <div class="ecc-sign-note"><span class="ecc-reveal ${phase >= 2 ? 'is-show' : ''}">签名者：h、d、k → (r, s)</span><span class="ecc-reveal ${phase >= 3 ? 'is-show' : ''}">验证者：h、(r, s)、Q → 检查结果</span></div>
      <p>私钥 d 与一次性随机数 k 都不会发送；若重复使用 k，攻击者可能据此推导私钥。</p>
    </section>`;
  }

  function controls() {
    $('#ecc-now').textContent = clock(index * duration + elapsed);
    $('#ecc-all').textContent = clock(total());
    $('#ecc-s').value = Math.round(((index * duration + elapsed) / total()) * 1000);
    $('[data-ecc-p]').textContent = playing ? '暂停' : '继续';
    $('[data-ecc-b]').disabled = index === 0;
    $('[data-ecc-n]').disabled = index === scenes.length - 1;
  }

  function render() {
    const scene = scenes[index];
    const phase = scene[6] ? Math.min(3, Math.floor(elapsed / (duration / 4))) : Math.min(2, Math.floor(elapsed / (duration / 3)));
    renderedPhase = phase;
    const intermediate = index === 1 ? ['准备复制基点 P', '2P = (7, 12)', '4P = (17, 3)'][phase] : index === 2 ? (phase === 0 ? '准备组合 4P 与 P' : '5P = (9, 16)') : null;
    $('#ecc-stage').innerHTML = `${diagram(scene)}<div class="dsa-card ecc-state"><b>当前结果</b>${intermediate || ['P = (3, 10)', '2P = (7, 12)，4P = (17, 3)', '5P = (9, 16)', 'Q = 5P = (9, 16)', '共享秘密 S = abP', '签名 (r, s) 可由公钥 Q 验证'][index]}</div>`;
    $('#ecc-i').textContent = `动画 ${String(index + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')} · ${mode === 'auto' ? '自动播放' : '手动逐段'}`;
    $('#ecc-t').textContent = scene[0]; $('#ecc-d').textContent = scene[1]; $('#ecc-et').textContent = scene[2];
    $('#ecc-e').innerHTML = `<dt>本步结果</dt><dd>${scene[4]}</dd><dt>为什么这样做</dt><dd>${scene[3]}</dd>`;
    dialog.querySelectorAll('[data-ecc]').forEach((item, itemIndex) => { item.classList.toggle('is-active', itemIndex === index); item.classList.toggle('is-complete', itemIndex < index); });
    $('#ecc-fc').textContent = `当前：${scene[2]}`;
    $('#ecc-f').textContent = '先按有限域规则完成点运算，再用“标量乘法易、反推私钥难”理解 ECC 的安全性。';
    controls();
  }

  function stop() { playing = false; cancelAnimationFrame(frame); last = 0; }
  function tick(now) {
    if (!playing || !dialog.open) return;
    if (last) elapsed += Math.min(0.1, (now - last) / 1000) * speed;
    last = now;
    if (elapsed >= duration) {
      if (index === scenes.length - 1 || mode === 'manual') { elapsed = duration - .001; stop(); }
      else { elapsed = 0; index += 1; render(); }
    }
    const activeScene = scenes[index];
    const nextPhase = activeScene[6] ? Math.min(3, Math.floor(elapsed / (duration / 4))) : Math.min(2, Math.floor(elapsed / (duration / 3)));
    if (nextPhase !== renderedPhase) render();
    controls();
    if (playing) frame = requestAnimationFrame(tick);
  }
  function play() { if (index * duration + elapsed >= total()) { index = 0; elapsed = 0; render(); } if (playing) return; playing = true; last = 0; controls(); frame = requestAnimationFrame(tick); }
  function goTo(next, continuePlaying = playing) { stop(); index = Math.max(0, Math.min(scenes.length - 1, next)); elapsed = 0; render(); if (continuePlaying) play(); }

  opener.onclick = () => { dialog.showModal(); document.body.classList.add('des-demo-open'); index = 0; elapsed = 0; render(); play(); };
  $('[data-ecc-close]').onclick = () => { stop(); dialog.close(); };
  $('[data-ecc-r]').onclick = () => goTo(0, true);
  $('[data-ecc-p]').onclick = () => (playing ? (stop(), controls()) : play());
  $('[data-ecc-b]').onclick = () => goTo(index - 1, true);
  $('[data-ecc-n]').onclick = () => goTo(index + 1, true);
  $('[data-ecc-m]').onclick = () => { mode = mode === 'auto' ? 'manual' : 'auto'; render(); };
  $('#ecc-v').onchange = (event) => { speed = Number(event.target.value); };
  $('#ecc-s').oninput = (event) => { resume = playing; stop(); const position = Number(event.target.value) / 1000 * total(); index = Math.min(scenes.length - 1, Math.floor(position / duration)); elapsed = position - index * duration; render(); };
  $('#ecc-s').onchange = () => { if (resume) play(); resume = false; };
  dialog.onclose = () => { document.body.classList.remove('des-demo-open'); stop(); opener.focus(); };
})();
