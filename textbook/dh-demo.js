'use strict';

const DhDemo = (() => {
  function modPow(base, exponent, modulus) {
    let result = 1;
    let factor = ((base % modulus) + modulus) % modulus;
    for (let rest = exponent; rest > 0; rest = Math.floor(rest / 2)) {
      if (rest % 2) result = result * factor % modulus;
      factor = factor * factor % modulus;
    }
    return result;
  }
  return { modPow };
})();

if (typeof module !== 'undefined') module.exports = DhDemo;

if (typeof document !== 'undefined') (() => {
  const dialog = document.getElementById('dh-demo');
  const trigger = document.querySelector('[data-dh-open]');
  if (!dialog || !trigger) return;
  const $ = (selector) => dialog.querySelector(selector);
  const body = $('.dh-body');
  const stage = $('#dh-stage');
  const explanationPanel = $('.dh-explanation');
  const ledger = $('.dh-ledger');
  const workspace = document.createElement('section');
  const board = document.createElement('main');
  const flow = document.createElement('aside');
  workspace.className = 'dh-workspace';
  workspace.setAttribute('aria-label', 'DH 协商工作区');
  board.className = 'dh-board';
  board.setAttribute('aria-label', '当前 DH 协商过程');
  flow.className = 'dh-flow';
  flow.setAttribute('aria-label', 'DH 协商流程图');
  flow.innerHTML = '<h4>DH 协商流程</h4><p class="dh-flow-caption" id="dh-flow-caption">当前：问题背景</p><div class="dh-flow-track">' +
    '<div data-dh-flow="problem">没有预共享秘密</div><div data-dh-flow="parameters">公开参数 p、g</div>' +
    '<div data-dh-flow="public">本地生成 A、B</div><div data-dh-flow="exchange">公开交换 A、B</div>' +
    '<div data-dh-flow="secret">各自计算共享秘密</div><div data-dh-flow="principle">同一指数乘积</div>' +
    '<div data-dh-flow="boundary">需要身份认证</div></div><p class="dh-flow-current" id="dh-flow-current"></p>';
  body.insertBefore(workspace, stage);
  workspace.append(ledger, board, flow);
  board.append(stage, explanationPanel);
  const normalSteps = [
    ['没有预共享密钥，如何建立会话秘密？', 'Alice 和 Bob 希望在公开网络上得到相同的秘密。旁观者 Eve 能看见网络消息，但双方的私有指数不会发送。', '问题背景'],
    ['先约定公开参数 p 和 g', 'p = 23、g = 5 可以公开给所有人。它们限定了计算所在的群；本演示的数很小，只为手算看清过程。', '公共参数'],
    ['各自在本地生成私钥和公开值', 'Alice 用 a 算 A = gᵃ mod p；Bob 用 b 算 B = gᵇ mod p。只有 A、B 会进入公开信道。', '生成私钥与公开值'],
    ['交换公开值，私钥仍留在本地', 'Alice 把 A 发送给 Bob，Bob 把 B 发送给 Alice。Eve 可以记录两者，却没有得到 a 或 b。', '公开值交换'],
    ['双方各自计算共享秘密', 'Alice 计算 Bᵃ mod p；Bob 计算 Aᵇ mod p。两条独立计算路径都得到同一个数。', '计算共享秘密'],
    ['为什么两个结果相同？', '(gᵇ)ᵃ mod p 与 (gᵃ)ᵇ mod p 都等于 gᵃᵇ mod p。这是双方无需传送秘密本身也能会合的原因。', '数学原理'],
    ['协商完成，但还缺少身份认证', '被动旁观者只能看到公开值；但若 Eve 主动替换公开值，DH 本身无法发现。切换“查看中间人攻击”可单独观察这一分支。', '安全边界'],
  ];
  const attackSteps = [
    ['攻击者从“观察”变成“插入”', 'Eve 不再只记录消息，而是在 Alice 与 Bob 之间分别冒充对方。下面的 e₁、e₂ 为教学用攻击私钥。', '攻击起点'],
    ['Eve 替换双方收到的公开值', 'Alice 发出的 A 没有原样交给 Bob；Bob 发出的 B 也没有原样交给 Alice。双方看见的是 Eve 构造的新公开值。', '替换公开值'],
    ['Alice、Bob 分别与 Eve 建立不同秘密', 'Alice 计算的是与 Eve 左侧私钥对应的秘密；Bob 计算的是与 Eve 右侧私钥对应的秘密。两者不再相等。', '两条秘密'],
    ['结论：DH 需要绑定身份', '攻击者可解密一边、重新加密后转发到另一边。TLS 等协议会用证书签名等认证公开值，避免把 Eve 当成对端。', '认证缺失'],
  ];
  let branch = 'normal'; let index = 0; let mode = 'auto'; let playing = false; let speed = 1; let timer = null; let elapsed = 0; let last = 0; let scrubWasPlaying = false;
  let lastValidParameters = { p: 23, g: 5 };
  const duration = 6;
  const number = (id, fallback) => { const value = Number($(id).value); return Number.isInteger(value) ? value : fallback; };
  function values() {
    const p = Math.max(5, Math.min(97, number('#dh-p', 23)));
    const g = Math.max(2, Math.min(p - 1, number('#dh-g', 5)));
    const a = Math.max(1, Math.min(96, number('#dh-a', 6)));
    const b = Math.max(1, Math.min(96, number('#dh-b', 15)));
    const A = DhDemo.modPow(g, a, p); const B = DhDemo.modPow(g, b, p);
    return { p, g, a, b, A, B, aliceSecret: DhDemo.modPow(B, a, p), bobSecret: DhDemo.modPow(A, b, p) };
  }
  function isPrime(value) {
    if (value < 2) return false;
    for (let divisor = 2; divisor * divisor <= value; divisor += 1) if (value % divisor === 0) return false;
    return true;
  }
  function primeFactors(value) {
    const factors = [];
    for (let divisor = 2; divisor * divisor <= value; divisor += 1) {
      if (value % divisor === 0) { factors.push(divisor); while (value % divisor === 0) value /= divisor; }
    }
    if (value > 1) factors.push(value);
    return factors;
  }
  function isGenerator(generator, prime) {
    return generator > 1 && generator < prime && primeFactors(prime - 1)
      .every((factor) => DhDemo.modPow(generator, (prime - 1) / factor, prime) !== 1);
  }
  function firstGenerator(prime) {
    for (let candidate = 2; candidate < prime; candidate += 1) if (isGenerator(candidate, prime)) return candidate;
    return 2;
  }
  function normalizeParameters() {
    let p = number('#dh-p', lastValidParameters.p);
    let g = number('#dh-g', lastValidParameters.g);
    let notice = '';
    if (p < 5 || p > 97 || !isPrime(p)) { p = lastValidParameters.p; notice = '公共素数 p 需要是 5—97 之间的素数，已恢复为 p = ' + p + '。'; }
    if (g < 2 || g >= p || !isGenerator(g, p)) {
      g = firstGenerator(p);
      notice += (notice ? ' ' : '') + '生成元 g 需要生成模 p 的全部非零元素，已设为 g = ' + g + '。';
    }
    lastValidParameters = { p, g };
    $('#dh-p').value = p; $('#dh-g').value = g;
    return notice;
  }
  function attack(v) { const e1 = 7; const e2 = 11; const left = DhDemo.modPow(v.g, e1, v.p); const right = DhDemo.modPow(v.g, e2, v.p); return { e1, e2, left, right, alice: DhDemo.modPow(left, v.a, v.p), eveAlice: DhDemo.modPow(v.A, e1, v.p), bob: DhDemo.modPow(right, v.b, v.p), eveBob: DhDemo.modPow(v.B, e2, v.p) }; }
  const notation = (text) => String(text).replaceAll('ᵃ', '<sup>a</sup>').replaceAll('ᵇ', '<sup>b</sup>')
    .replaceAll('ₐ', '<sub>a</sub>').replaceAll('ᵦ', '<sub>β</sub>');
  const power = (base, exponent) => String(base) + '<sup>' + exponent + '</sup>';
  const card = (label, value, type = '') => '<div class="dh-card ' + type + '">' + notation(label) + '<br><strong>' + notation(value) + '</strong></div>';
  function messageMotion(direction) { return playing ? ' is-moving ' + direction : ''; }
  function stagePhase() { return Math.min(2, Math.floor(elapsed / (duration / 3))); }
  function phaseRail(labels) {
    const phase = stagePhase();
    return '<ol class="dh-phase-rail">' + labels.map((label, position) => '<li class="' + (position < phase ? 'is-done' : position === phase ? 'is-current' : '') + '"><span>' + (position + 1) + '</span>' + label + '</li>').join('') + '</ol>';
  }
  function liveNote(v) {
    const phase = stagePhase();
    const normal = [
      ['确认起点：公开网络中没有预共享秘密。', '明确目标：双方要独立得到同一会话秘密。', '准备进入公开参数的约定。'],
      ['写入公开参数：p = ' + v.p + '，g = ' + v.g + '。', 'Alice、Bob 与 Eve 都能知道 p、g；它们不是秘密。', '参数一致后，双方才可在同一数学结构中计算。'],
      ['Alice 在本地计算 A = ' + v.g + '^' + v.a + ' mod ' + v.p + ' = ' + v.A + '。', 'Bob 在本地计算 B = ' + v.g + '^' + v.b + ' mod ' + v.p + ' = ' + v.B + '。', 'A、B 已形成；只有它们会进入公开信道。'],
      ['Alice 把 A = ' + v.A + ' 放入公开信道，私钥 a 不发送。', 'Bob 把 B = ' + v.B + ' 放入公开信道，私钥 b 不发送。', 'Eve 可记录 A、B，但未直接取得 a、b。'],
      ['Alice 用收到的 B 与自己的 a 计算 Kₐ = ' + v.aliceSecret + '。', 'Bob 用收到的 A 与自己的 b 计算 Kᵦ = ' + v.bobSecret + '。', '两条本地计算都到达同一结果 K = ' + v.aliceSecret + '。'],
      ['Alice 的式子是 (gᵇ)ᵃ，指数相乘得到 ab。', 'Bob 的式子是 (gᵃ)ᵇ，指数相乘同样得到 ab。', '因此两边会合到同一个 gᵃᵇ mod p。'],
      ['被动观察者只能看到 p、g、A、B。', 'DH 已协商出 K，但尚未确认对端身份。', '接下来可切换到中间人分支，查看攻击者如何替换公开值。'],
    ];
    const attack = [
      ['Eve 先准备两份自己的私有指数。', '她位于公开信道中间，可以截获公开值。', '攻击目标不是求解 a、b，而是分别冒充双方。'],
      ['Eve 截获 Alice 发出的 A = ' + v.A + '。', '她截获 Bob 发出的 B = ' + v.B + '。', '随后把两份伪造公开值分别送往两端。'],
      ['Alice 与 Eve 左侧建立秘密。', 'Bob 与 Eve 右侧建立另一份秘密。', '两端表面都完成协商，实际密钥却不同。'],
      ['问题不在 DH 的数学计算出错。', '问题在公开值没有绑定发送者身份。', '证书、签名或预共享密钥用来补上认证。'],
    ];
    const text = (branch === 'normal' ? normal : attack)[index][phase];
    const labels = branch === 'normal'
      ? [['确认条件', '明确目标', '进入参数'], ['给出 p', '给出 g', '参数就绪'], ['Alice 计算', 'Bob 计算', '公开值就绪'], ['Alice 发送', 'Bob 发送', '交换完成'], ['Alice 计算', 'Bob 计算', '秘密一致'], ['展开左式', '展开右式', '得到 ab'], ['确认可见信息', '指出身份缺口', '进入攻击分支']][index]
      : [['准备攻击参数', '截获公开值', '开始冒充'], ['截获 A', '截获 B', '替换发送'], ['形成左侧秘密', '形成右侧秘密', '攻击可转发'], ['定位根因', '补上认证', '阻断冒充']][index];
    return '<div class="dh-live-note" aria-live="polite"><div><span class="dh-live-kicker">正在进行</span><strong>' + labels[phase] + '</strong><p>' + notation(text) + '</p></div>' + phaseRail(labels) + '</div>';
  }
  function normalScene(v) {
    const visible = index >= 2; const sent = index >= 3; const secret = index >= 4; const phase = stagePhase();
    const alicePublic = index === 2 && phase === 0 ? card('正在计算 A = gᵃ mod p', power(v.g, v.a) + ' mod ' + v.p) : card('公开值 A = gᵃ mod p', v.A);
    const bobPublic = index === 2 && phase < 2 ? card(phase === 0 ? '等待 Alice 的本地计算' : '正在计算 B = gᵇ mod p', phase === 0 ? '仍在本地' : power(v.g, v.b) + ' mod ' + v.p) : card('公开值 B = gᵇ mod p', v.B);
    const aliceSecret = index === 4 && phase === 0 ? card('正在计算 Kₐ = Bᵃ mod p', power(v.B, v.a) + ' mod ' + v.p, 'secret') : card('Kₐ = Bᵃ mod p', v.aliceSecret, 'secret');
    const bobSecret = index === 4 && phase < 2 ? card(phase === 0 ? '等待 Alice 的计算完成' : '正在计算 Kᵦ = Aᵇ mod p', phase === 0 ? '仍在本地' : power(v.A, v.b) + ' mod ' + v.p, 'secret') : card('Kᵦ = Aᵇ mod p', v.bobSecret, 'secret');
    let middle = '<span class="dh-channel-title">公开信道 · Eve 可以观察这里</span><div class="dh-line">';
    if (index === 3 && phase === 0) middle += '<span class="dh-message' + messageMotion('to-bob') + '">A = ' + v.A + '　→　Bob</span>';
    else if (index === 3 && phase === 1) middle += '<span class="dh-message' + messageMotion('to-alice') + '">Alice　←　B = ' + v.B + '</span>';
    else if (sent) middle += '<span class="dh-message is-settled">A = ' + v.A + '　⇄　B = ' + v.B + '</span>';
    else middle += '<span class="dh-message">等待公开值</span>';
    const formula = index === 5
      ? (phase === 0 ? '<div class="dh-formula">Alice： (gᵇ)ᵃ mod p = gᵃᵇ mod p</div>' : phase === 1 ? '<div class="dh-formula">Bob： (gᵃ)ᵇ mod p = gᵃᵇ mod p</div>' : '<div class="dh-formula">两边会合： (gᵇ)ᵃ = gᵃᵇ = (gᵃ)ᵇ mod p</div>')
      : index === 1 && phase === 0 ? '<div class="dh-formula">先约定：p = ' + v.p + '</div>'
        : index === 1 && phase === 1 ? '<div class="dh-formula">再约定：g = ' + v.g + '</div>'
          : '<div class="dh-formula">公开参数：p = ' + v.p + '，g = ' + v.g + '</div>';
    middle += '</div>' + notation(formula);
    return '<section class="dh-person"><h4>Alice</h4><p>私钥始终在本地。</p>' + (visible ? card('私钥 a', v.a, 'private') + alicePublic : card('准备选择私钥', '尚未开始')) + (secret ? aliceSecret : '') + '</section><section class="dh-channel">' + middle + '</section><section class="dh-person"><h4>Bob</h4><p>私钥始终在本地。</p>' + (visible ? card('私钥 b', v.b, 'private') + bobPublic : card('准备选择私钥', '尚未开始')) + (secret ? bobSecret : '') + '</section>' + liveNote(v) + (index >= 6 ? '<div class="dh-result" style="grid-column:1/-1">正常流程：双方得到相同的教学共享秘密 K = ' + v.aliceSecret + '；它仍没有证明“对端是谁”。</div>' : '');
  }
  function attackScene(v) {
    const x = attack(v); const replace = index >= 1; const secrets = index >= 2;
    const phase = stagePhase();
    const attackMessage = index === 1 && phase === 0 ? 'A = ' + v.A + '　→　Eve' : index === 1 && phase === 1 ? 'Eve　→　Bob：' + x.right : 'A → Eve → ' + x.right + '　　' + x.left + ' ← Eve ← B';
    return '<section class="dh-person"><h4>Alice</h4>' + card('发送的公开值 A', v.A) + (replace ? card('实际收到的“B”', x.left, 'warning') : card('等待接收公开值', '—')) + (secrets ? card('Alice 得到的秘密', x.alice, 'secret') : '') + '</section><section class="dh-person eve"><h4>Eve · 主动攻击者</h4><p>她分别与两端建立秘密，而非求解 a 或 b。</p>' + card('攻击私钥 e₁ / e₂', x.e1 + ' / ' + x.e2, 'private') + (replace ? card('替换后发给 Alice / Bob', x.left + ' / ' + x.right, 'warning') : '') + (secrets ? card('Eve 左 / 右秘密', x.eveAlice + ' / ' + x.eveBob, 'danger') : '') + '</section><section class="dh-person"><h4>Bob</h4>' + card('发送的公开值 B', v.B) + (replace ? card('实际收到的“A”', x.right, 'warning') : card('等待接收公开值', '—')) + (secrets ? card('Bob 得到的秘密', x.bob, 'secret') : '') + '</section><div class="dh-channel" style="grid-column:1/-1"><span class="dh-channel-title">被 Eve 替换的公开信道</span><div class="dh-line"><span class="dh-message danger is-settled">' + attackMessage + '</span></div></div>' + liveNote(v) + (secrets ? '<div class="dh-result" style="grid-column:1/-1">Alice 的秘密 ' + x.alice + ' ≠ Bob 的秘密 ' + x.bob + '；Eve 分别得到 ' + x.eveAlice + ' 和 ' + x.eveBob + '，可在两端之间转发。</div>' : '');
  }
  function explanation(v, step) {
    const data = branch === 'normal' ? [
      ['这一步做什么', '确认双方没有共同秘密，却必须在公开网络中建立会话密钥。', '哪些信息可见', '通信内容、后续公开参数都会暴露给网络观察者。', '为什么关键', 'DH 的目标不是隐藏网络，而是在网络不可信的前提下协商秘密。'],
      ['这一步做什么', '约定 p = ' + v.p + '、g = ' + v.g + '，作为双方进行模运算的共同环境。', '哪些信息可见', 'p、g 可以公开；Eve 知道它们并不破坏 DH 的基本设想。', '为什么关键', '双方必须使用同一组参数，公开值才会在同一个数学群中对应。'],
      ['这一步做什么', 'Alice 计算 A = ' + v.g + '^' + v.a + ' mod ' + v.p + ' = ' + v.A + '；Bob 计算 B = ' + v.g + '^' + v.b + ' mod ' + v.p + ' = ' + v.B + '。', '哪些信息可见', 'a = ' + v.a + '、b = ' + v.b + ' 只保留在各自本地；将公开的是 A、B。', '为什么关键', '公开值可由私钥生成，却不应让观察者在现实参数下反推出私钥。'],
      ['这一步做什么', 'Alice 发送 A = ' + v.A + '，Bob 发送 B = ' + v.B + '；双方接收对方的公开值。', '哪些信息可见', 'A、B 完全公开，旁观者可以记录、复制或转发它们。', '为什么关键', 'DH 的安全性不能依赖“公开值没人看见”，而依赖私钥指数始终不发送。'],
      ['这一步做什么', 'Alice 算 Bᵃ = ' + v.aliceSecret + '；Bob 算 Aᵇ = ' + v.bobSecret + '，两人独立完成。', '哪些信息可见', '共享结果只在两端本地出现，不作为网络报文传输。', '为什么关键', '该结果通常还会送入 KDF 派生出加密、认证等不同用途的会话密钥。'],
      ['这一步做什么', 'Alice 计算 (gᵇ)ᵃ，Bob 计算 (gᵃ)ᵇ。', '哪些信息可见', 'A、B 可见，但指数 a、b 仍不可见。', '为什么关键', '两式都等于 gᵃᵇ mod p，解释了为何两条独立路径会得到同一秘密。'],
      ['这一步做什么', 'DH 已得到共享秘密，但还没有证明协商对端确实是预期对象。', '哪些信息可见', '攻击者仍可观察或替换公开值；DH 本身不提供身份信息。', '为什么关键', '真实协议要用证书、签名或预共享密钥把公开值与身份绑定。'],
    ][index] : (() => { const x = attack(v); return [
      ['攻击者位置', 'Eve 位于公开信道中间。', '操作', '准备自己的 e₁ = ' + x.e1 + '、e₂ = ' + x.e2 + '。', '结果如何进入下一步', '她可拦截双方的公开值。'],
      ['输入', 'Alice 的 A = ' + v.A + '；Bob 的 B = ' + v.B + '。', '操作', 'Eve 发给 Alice: ' + x.left + '；发给 Bob: ' + x.right + '。', '结果如何进入下一步', '双方在不知情时用替换值继续计算。'],
      ['Alice 的计算', x.left + '^' + v.a + ' mod ' + v.p + ' = ' + x.alice + '。', 'Bob 的计算', x.right + '^' + v.b + ' mod ' + v.p + ' = ' + x.bob + '。', '结果如何进入下一步', 'Eve 分别算出相同的两条秘密。'],
      ['结论', '密钥协商不等于身份认证。', '防护', '对 DH 公开值做证书签名、消息认证或使用预共享密钥。', '结果', '通信方可验证收到的公开值确实来自对端。'],
    ][index]; })();
    $('#dh-explanation-title').textContent = step[2];
    $('#dh-explanation-content').innerHTML = data.reduce((html, item, position) => position % 2 ? html + '<dd>' + notation(item) + '</dd>' : html + '<dt>' + notation(item) + '</dt>', '');
  }
  function activeSteps() { return branch === 'normal' ? normalSteps : attackSteps; }
  function renderFlow() {
    const names = branch === 'normal'
      ? ['problem', 'parameters', 'public', 'exchange', 'secret', 'principle', 'boundary']
      : ['boundary', 'exchange', 'secret', 'boundary'];
    const active = names[index];
    flow.querySelectorAll('[data-dh-flow]').forEach((item) => {
      const position = names.indexOf(item.dataset.dhFlow);
      item.classList.toggle('is-active', item.dataset.dhFlow === active);
      item.classList.toggle('is-complete', position >= 0 && position < index);
      item.classList.toggle('is-attack', branch === 'attack' && item.dataset.dhFlow === active);
    });
    $('#dh-flow-caption').textContent = '当前：' + activeSteps()[index][2];
    $('#dh-flow-current').textContent = branch === 'normal'
      ? '公开值在信道中可见；私有指数始终留在 Alice 和 Bob 本地。'
      : '攻击者不需要求解私钥，只需把公开值替换成自己的值。';
  }
  function renderIntroMeta(v) {
    const notes = branch === 'normal' ? [
      ['学习目标', '在公开网络中建立会话秘密'],
      ['本段焦点', 'p、g 可公开，不属于秘密'],
      ['本段焦点', '私钥留在本地，A、B 才会发送'],
      ['观察位置', '公开信道只出现 A = ' + v.A + ' 与 B = ' + v.B],
      ['验证结果', 'Kₐ = Kᵦ = ' + v.aliceSecret],
      ['关键等式', '(gᵇ)ᵃ = (gᵃ)ᵇ'],
      ['安全提醒', '共享秘密不等于身份可信'],
    ] : [
      ['攻击前提', '公开信道可被主动插入'],
      ['替换结果', 'Alice、Bob 收到的是 Eve 的公开值'],
      ['风险结果', '两端分别与 Eve 建立不同秘密'],
      ['防护要点', '用签名或证书绑定身份'],
    ];
    const note = notes[index];
    $('#dh-intro-meta').innerHTML = '<span>' + note[0] + '</span><strong>' + notation(note[1]) + '</strong>';
  }
  function clock(seconds) { return '00:' + String(Math.floor(seconds)).padStart(2, '0'); }
  function updateTimeline() {
    const total = activeSteps().length * duration;
    const current = Math.min(total, index * duration + elapsed);
    $('#dh-time-now').textContent = clock(current);
    $('#dh-time-total').textContent = clock(total);
    $('#dh-scrubber').value = String(Math.round(current / total * 1000));
  }
  function currentTime() { return index * duration + elapsed; }
  function render() {
    const v = values(); const steps = activeSteps(); const step = steps[index];
    $('#dh-step-index').textContent = (branch === 'normal' ? '正常协商' : '中间人攻击') + ' · 动画 ' + String(index + 1).padStart(2, '0') + ' / ' + String(steps.length).padStart(2, '0') + ' · ' + (mode === 'auto' ? '自动播放' : '手动逐段');
    $('#dh-step-title').textContent = step[0]; $('#dh-step-description').innerHTML = notation(step[1]); renderIntroMeta(v); $('#dh-stage').innerHTML = branch === 'normal' ? normalScene(v) : attackScene(v); explanation(v, step); renderFlow();
    $('#dh-fact-public').textContent = 'p = ' + v.p + '，g = ' + v.g; $('#dh-fact-alice').textContent = index >= 2 || branch === 'attack' ? 'A = ' + v.A : '等待生成'; $('#dh-fact-bob').textContent = index >= 2 || branch === 'attack' ? 'B = ' + v.B : '等待生成'; $('#dh-fact-secret').textContent = index >= 4 && branch === 'normal' ? 'K = ' + v.aliceSecret : '等待协商';
    updateTimeline();
    $('[data-dh-pause]').textContent = playing ? '暂停' : '继续'; $('[data-dh-mode]').textContent = mode === 'auto' ? '自动播放' : '手动逐段'; $('[data-dh-prev]').disabled = index === 0; $('[data-dh-next]').disabled = index === steps.length - 1; $('[data-dh-attack]').setAttribute('aria-pressed', String(branch === 'attack')); $('[data-dh-attack]').textContent = branch === 'attack' ? '返回正常协商' : '查看中间人攻击';
  }
  function stop() { playing = false; if (timer) cancelAnimationFrame(timer); timer = null; last = 0; }
  function tick(stamp) {
    if (!playing || !dialog.open) return;
    const previousIndex = index; const previousPhase = stagePhase();
    if (last) elapsed += Math.min(.1, (stamp - last) / 1000) * speed;
    last = stamp;
    if (elapsed >= duration) { elapsed = 0; if (index === activeSteps().length - 1 || mode === 'manual') stop(); else index += 1; }
    if (index !== previousIndex || stagePhase() !== previousPhase || !playing) render(); else updateTimeline();
    if (playing) timer = requestAnimationFrame(tick);
  }
  function play() {
    if (currentTime() >= activeSteps().length * duration - .001) { index = 0; elapsed = 0; }
    if (playing) return;
    playing = true; last = 0; render(); timer = requestAnimationFrame(tick);
  }
  function seek(step, resume = playing) {
    stop(); index = Math.max(0, Math.min(activeSteps().length - 1, step)); elapsed = 0; render();
    if (resume) play();
  }
  function seekToTimeline(value) {
    stop();
    const total = activeSteps().length * duration;
    const second = Math.min(total, Math.max(0, Number(value) / 1000 * total));
    if (second >= total) { index = activeSteps().length - 1; elapsed = duration; }
    else { index = Math.floor(second / duration); elapsed = second - index * duration; }
    render();
  }
  function close() { stop(); dialog.close(); }
  trigger.addEventListener('click', () => { dialog.showModal(); document.body.classList.add('des-demo-open'); branch = 'normal'; index = 0; elapsed = 0; render(); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) play(); });
  $('[data-dh-close]').addEventListener('click', close); $('[data-dh-restart]').addEventListener('click', () => seek(0, true)); $('[data-dh-pause]').addEventListener('click', () => { if (playing) { stop(); render(); } else play(); }); $('[data-dh-prev]').addEventListener('click', () => seek(index - 1, true)); $('[data-dh-next]').addEventListener('click', () => seek(index + 1, true));
  $('[data-dh-mode]').addEventListener('click', () => { mode = mode === 'auto' ? 'manual' : 'auto'; if (mode === 'auto' && !playing) play(); else render(); }); $('#dh-speed').addEventListener('change', (event) => { speed = Number(event.target.value); }); $('[data-dh-attack]').addEventListener('click', () => { stop(); branch = branch === 'normal' ? 'attack' : 'normal'; index = 0; elapsed = 0; render(); });
  ['#dh-p','#dh-g','#dh-a','#dh-b'].forEach((selector) => $(selector).addEventListener('change', () => {
    const notice = normalizeParameters(); const v = values();
    ['p','g','a','b'].forEach((key) => $('#dh-' + key).value = v[key]);
    $('#dh-parameter-note').textContent = notice || '这是小参数手算示例，不具备真实安全性。可修改 p、g、a、b；p 需为素数，g 需为该模数的生成元。';
    render();
  }));
  $('#dh-scrubber').addEventListener('input', (event) => {
    const scrubber = event.currentTarget;
    if (!scrubber.dataset.dragging) { scrubWasPlaying = playing; scrubber.dataset.dragging = 'true'; }
    seekToTimeline(scrubber.value);
  });
  $('#dh-scrubber').addEventListener('change', (event) => {
    delete event.currentTarget.dataset.dragging;
    if (scrubWasPlaying && currentTime() < activeSteps().length * duration) play();
    scrubWasPlaying = false;
  });
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); }); dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); }); dialog.addEventListener('close', () => { document.body.classList.remove('des-demo-open'); stop(); trigger.focus(); });
})();
