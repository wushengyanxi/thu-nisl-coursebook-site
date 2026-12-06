'use strict';
(() => {
  const dialog = document.getElementById('dsa-demo'); const trigger = document.querySelector('[data-dsa-open]');
  if (!dialog || !trigger) return;
  const $ = (selector) => dialog.querySelector(selector);
  const p = 23, q = 11, g = 2, x = 3, y = 8, hash = 9, k = 7, r = 2, s = 10;
  const steps = [
    ['先把消息压缩为摘要', '原消息先经过 SHA-256；DSA 再取摘要左侧 N 位作为签名输入 z。本例 q 很小，因此 N = 4，z = 9。', '消息摘要'],
    ['用一次性随机数生成 r', '签名方选取秘密且只用一次的 k = 7，先得到 r = (gᵏ mod p) mod q = 2。', '生成 r'],
    ['用私钥和摘要生成 s', '把 k 的模逆元、摘要 H(m) 和私钥 x 合在一起，得到第二个签名分量 s = 10。', '生成 s'],
    ['发送 (r, s)，验证者用公钥核验', '验证者只拿到消息、签名和公钥 y；验证通过说明签名与该公钥相符。', '公钥验证'],
    ['同一个 k 绝不能再次签名', '若另一条消息复用 k = 7，两个签名的 r 会相同，攻击者可恢复私钥 x。', '随机数风险'],
  ];
  const duration = 7; let index = 0, elapsed = 0, playing = false, mode = 'auto', speed = 1, frame = null, last = 0, scrubWasPlaying = false, renderedPhase = -1;
  const clock = (seconds) => '00:' + String(Math.floor(seconds)).padStart(2, '0');
  const total = () => steps.length * duration;
  function stage(phase) {
    const show = (needed, content, kind = '') => `<div class="signature-node ${kind} ${phase >= needed ? 'is-show' : ''}">${content}</div>`;
    const arrow = (needed, label) => `<div class="signature-arrow ${phase >= needed ? 'is-show' : ''}"><span>${label}</span><b>→</b></div>`;
    if (index === 0) return `<section class="signature-flow"><div class="signature-flow-head">签名方 · 从消息得到 DSA 输入 z</div><div class="signature-flow-row">${show(0,'<small>原始消息</small><b>m</b><em>网络安全教材示例消息 2</em>','source')}${arrow(1,'SHA-256')}${show(1,'<small>256 位摘要</small><b>90aa…f943</b><em>固定长度输出</em>','process')}${arrow(2,'取左侧 N 位')}${show(2,'<small>签名输入</small><b>z = 9</b><em>1001</em>','result')}</div><div class="signature-caption">摘要是可验证的公共输入；签名方不会直接对整段原文做模运算。</div></section>`;
    if (index === 1) return `<section class="signature-flow"><div class="signature-flow-head">签名方 · 用临时秘密生成 r</div><div class="signature-flow-row">${show(0,'<small>本次临时秘密</small><b>k = 7</b><em>不发送、不可复用</em>','secret')}${arrow(1,'与 g、p、q 运算')}${show(1,'<small>椭圆 / 模幂计算</small><b>g<sup>k</sup> mod p</b><em>2<sup>7</sup> mod 23</em>','process')}${arrow(2,'取模 q')}${show(2,'<small>签名分量</small><b>r = 2</b><em>将公开发送</em>','result')}</div><div class="signature-caption">r 可以公开；真正要保密的是只使用一次的 k。</div></section>`;
    if (index === 2) return `<section class="signature-flow"><div class="signature-flow-head">签名方 · 合成第二个签名分量</div><div class="signature-flow-row">${show(0,'<small>秘密与摘要</small><b>x = 3，z = 9</b><em>另有 k<sup>−1</sup> = 8</em>','secret')}${arrow(1,'代入签名方程')}${show(1,'<small>签名计算器</small><b>s = k<sup>−1</sup>(z + xr)</b><em>mod q</em>','process')}${arrow(2,'输出')}${show(2,'<small>完整签名</small><b>(r, s) = (2, 10)</b><em>可与消息一起发送</em>','result')}</div><div class="signature-caption">私钥 x 和随机数 k 留在本地，网络中只出现 (r, s)。</div></section>`;
    if (index === 3) return `<section class="signature-flow"><div class="signature-flow-head">网络传递 · 验证者只用公开数据核验</div><div class="signature-flow-row">${show(0,'<small>签名方发送</small><b>m ＋ (2, 10)</b><em>公开传输</em>','source')}${arrow(1,'网络')}${show(1,'<small>验证计算</small><b>y = 8，z = 9</b><em>以及签名 (r, s)</em>','process')}${arrow(2,'比较')}${show(2,'<small>验证结果</small><b>v = r = 2</b><em>签名有效</em>','result')}</div><div class="signature-caption">验证者不需要 x 或 k；公钥 y 足以检查签名关系。</div></section>`;
    return `<section class="signature-flow signature-risk"><div class="signature-flow-head">错误案例 · 两次签名复用了同一个 k</div><div class="signature-flow-row">${show(0,'<small>第一条签名</small><b>z = 9，r = 2，s = 10</b><em>k = 7</em>','source')}${arrow(1,'相同 r 暴露关联')}${show(1,'<small>第二条签名</small><b>z′ = 4，r′ = 2，s′ = 3</b><em>仍然 k = 7</em>','secret')}${arrow(2,'联立方程')}${show(2,'<small>攻击结果</small><b>恢复私钥 x = 3</b><em>签名密钥泄露</em>','danger')}</div><div class="signature-caption">同一个 r 出现在不同 DSA / ECDSA 签名中，是必须立即排查的危险信号。</div></section>`;
  }
  function explanation() {
    const data = [
      ['这一步做什么','对原消息计算 SHA-256，再取摘要左侧 N 位；本例 q 的位长 N = 4，故 1001 作为 z = 9。','哪些信息可见','消息、SHA-256 摘要和取位规则都可由验证者重新得到。','为什么关键','DSA 签的是摘要代表值 z，不是直接对原文做模运算；真实 DSA 的 q 足够大，N 通常远大于 4。'],
      ['这一步做什么','使用秘密随机数 k 计算第一个签名分量 r = 2。','哪些信息可见','r 最终公开，但 k 永远不能公开。','为什么关键','k 是每次签名的临时秘密，不能重复。'],
      ['这一步做什么','将 H(m)、私钥 x、r 与 k 的模逆组合，算出 s = 10。','哪些信息可见','签名 (r, s) 会随消息发送。','为什么关键','只有持有 x 的签名方可产生匹配的 s。'],
      ['这一步做什么','验证者用公钥 y、摘要和 (r, s) 重新计算 v。','哪些信息可见','验证者不需要 x 或 k。','为什么关键','v = r 表示签名满足 DSA 的验证关系。'],
      ['这一步做什么','对比两条使用相同 k 的签名。','哪些信息可见','攻击者能看到两条消息摘要和签名。','为什么关键','相同 r 是危险信号，可导致私钥泄露。'],
    ][index];
    $('#dsa-explanation-title').textContent = steps[index][2];
    $('#dsa-explanation-content').innerHTML = data.reduce((html, item, i) => html + (i % 2 ? '<dd>' + item + '</dd>' : '<dt>' + item + '</dt>'), '');
  }
  function renderFlow() {
    const names = ['hash','r','s','verify','risk'];
    dialog.querySelectorAll('[data-dsa-flow]').forEach((node) => { const position = names.indexOf(node.dataset.dsaFlow); node.classList.toggle('is-active', position === index); node.classList.toggle('is-complete', position < index); });
    $('#dsa-flow-caption').textContent = '当前：' + steps[index][2];
    $('#dsa-flow-current').textContent = index === 4 ? '重复的 k 会留下相同的 r；这不是小瑕疵，而是私钥泄露。' : '签名方持有 x、k；验证者只使用公钥 y 与公开签名。';
  }
  function updateTimeline() { $('#dsa-time-now').textContent = clock(Math.min(total(), index * duration + elapsed)); $('#dsa-time-total').textContent = clock(total()); $('#dsa-scrubber').value = String(Math.round((index * duration + elapsed) / total() * 1000)); }
  function render() { const phase = Math.min(2, Math.floor(elapsed / (duration / 3))); renderedPhase = phase; $('#dsa-step-index').textContent = '动画 ' + String(index + 1).padStart(2,'0') + ' / 05 · ' + (mode === 'auto' ? '自动播放' : '手动逐段'); $('#dsa-step-title').textContent = steps[index][0]; $('#dsa-step-description').textContent = steps[index][1]; $('#dsa-stage').innerHTML = stage(phase); explanation(); renderFlow(); updateTimeline(); $('[data-dsa-pause]').textContent = playing ? '暂停' : '继续'; $('[data-dsa-mode]').textContent = mode === 'auto' ? '自动播放' : '手动逐段'; $('[data-dsa-prev]').disabled = index === 0; $('[data-dsa-next]').disabled = index === steps.length - 1; }
  function stop() { playing = false; if (frame) cancelAnimationFrame(frame); frame = null; last = 0; }
  function tick(stamp) { if (!playing || !dialog.open) return; if (last) elapsed += Math.min(.1,(stamp-last)/1000)*speed; last=stamp; if (elapsed >= duration) { if (index === steps.length-1 || mode === 'manual') { elapsed = duration-.001; stop(); } else { elapsed = 0; index += 1; render(); } } const phase = Math.min(2, Math.floor(elapsed / (duration / 3))); if (phase !== renderedPhase) render(); else updateTimeline(); if (playing) frame=requestAnimationFrame(tick); }
  function play() { if (index * duration + elapsed >= total()-.001) { index=0; elapsed=0; } if (playing) return; playing=true; last=0; render(); frame=requestAnimationFrame(tick); }
  function seek(step, resume=playing) { stop(); index=Math.max(0,Math.min(steps.length-1,step)); elapsed=0; render(); if(resume) play(); }
  function seekTime(value) { stop(); const time=Math.min(total(),Math.max(0,Number(value)/1000*total())); if(time>=total()) { index=steps.length-1; elapsed=duration; } else { index=Math.floor(time/duration); elapsed=time-index*duration; } render(); }
  function close() { stop(); dialog.close(); }
  trigger.addEventListener('click',()=>{ dialog.showModal(); document.body.classList.add('des-demo-open'); index=0; elapsed=0; render(); if(!matchMedia('(prefers-reduced-motion: reduce)').matches) play(); });
  $('[data-dsa-close]').addEventListener('click',close); $('[data-dsa-restart]').addEventListener('click',()=>seek(0,true)); $('[data-dsa-pause]').addEventListener('click',()=>playing?(stop(),render()):play()); $('[data-dsa-prev]').addEventListener('click',()=>seek(index-1,true)); $('[data-dsa-next]').addEventListener('click',()=>seek(index+1,true)); $('[data-dsa-mode]').addEventListener('click',()=>{mode=mode==='auto'?'manual':'auto';if(mode==='auto'&&!playing)play();else render();}); $('#dsa-speed').addEventListener('change',(event)=>speed=Number(event.target.value)); $('#dsa-scrubber').addEventListener('input',(event)=>{const input=event.currentTarget;if(!input.dataset.dragging){scrubWasPlaying=playing;input.dataset.dragging='true';}seekTime(input.value);}); $('#dsa-scrubber').addEventListener('change',(event)=>{delete event.currentTarget.dataset.dragging;if(scrubWasPlaying&&index*duration+elapsed<total())play();scrubWasPlaying=false;}); dialog.addEventListener('cancel',(event)=>{event.preventDefault();close();}); dialog.addEventListener('click',(event)=>{if(event.target===dialog)close();}); dialog.addEventListener('close',()=>{document.body.classList.remove('des-demo-open');stop();trigger.focus();});
})();
