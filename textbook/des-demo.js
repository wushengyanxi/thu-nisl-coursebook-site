'use strict';

(() => {
  const trigger = document.querySelector('[data-des-open]');
  const dialog = document.getElementById('des-demo');
  if (!trigger || !dialog) return;

  const $ = (selector) => dialog.querySelector(selector);
  const board = $('#des-stage-content');
  const facts = [...dialog.querySelectorAll('[data-des-fact]')];
  const flowNodes = [...dialog.querySelectorAll('[data-flow-node]')];
  const flowEdges = [...dialog.querySelectorAll('[data-flow-edge]')];
  const factThresholds = {
    m: [0,.22], k: [0,.52], l0: [1,.49], r0: [1,.90],
    c0: [2,.85], d0: [2,.92], k1: [3,.89], f: [6,.97],
    l1: [7,.38], r1: [7,.92],
  };
  const scrubber = $('#des-scrubber');
  const pauseButton = $('[data-des-pause]');
  const modeButton = $('[data-des-mode]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const M = '0123456789ABCDEF';
  const K = '133457799BBCDFF1';
  const IP = [58,50,42,34,26,18,10,2,60,52,44,36,28,20,12,4,62,54,46,38,30,22,14,6,64,56,48,40,32,24,16,8,57,49,41,33,25,17,9,1,59,51,43,35,27,19,11,3,61,53,45,37,29,21,13,5,63,55,47,39,31,23,15,7];
  const PC1 = [57,49,41,33,25,17,9,1,58,50,42,34,26,18,10,2,59,51,43,35,27,19,11,3,60,52,44,36,63,55,47,39,31,23,15,7,62,54,46,38,30,22,14,6,61,53,45,37,29,21,13,5,28,20,12,4];
  const PC2 = [14,17,11,24,1,5,3,28,15,6,21,10,23,19,12,4,26,8,16,7,27,20,13,2,41,52,31,37,47,55,30,40,51,45,33,48,44,49,39,56,34,53,46,42,50,36,29,32];
  const E = [32,1,2,3,4,5,4,5,6,7,8,9,8,9,10,11,12,13,12,13,14,15,16,17,16,17,18,19,20,21,20,21,22,23,24,25,24,25,26,27,28,29,28,29,30,31,32,1];
  const P = [16,7,20,21,29,12,28,17,1,15,23,26,5,18,31,10,2,8,24,14,32,27,3,9,19,13,30,6,22,11,4,25];
  const IP_INVERSE = [40,8,48,16,56,24,64,32,39,7,47,15,55,23,63,31,38,6,46,14,54,22,62,30,37,5,45,13,53,21,61,29,36,4,44,12,52,20,60,28,35,3,43,11,51,19,59,27,34,2,42,10,50,18,58,26,33,1,41,9,49,17,57,25];
  const S1_ROW0 = [14,4,13,1,2,15,11,8,3,10,6,12,5,9,0,7];
  const sOutputs = ['0101','1100','1000','0010','1011','0101','1001','0111'];
  const roundValues = [
    ['79AED9DBC9E5','3CAB87A3','EF4A6544','CC017709'],
    ['55FC8A42CF99','4D166EB0','CC017709','A25C0BF4'],
    ['72ADD6DB351D','BB23774C','A25C0BF4','77220045'],
    ['7CEC07EB53A8','2813ADC3','77220045','8A4FA637'],
    ['63A53E507B2F','9E45CD2C','8A4FA637','E967CD69'],
    ['EC84B7F618BC','8C051C27','E967CD69','064ABA10'],
    ['F78A3AC13BFB','3C0E86F9','064ABA10','D5694B90'],
    ['E0DBEBEDE781','22367C6A','D5694B90','247CC67A'],
    ['B1F347BA464F','62BC9C22','247CC67A','B7D5D7B2'],
    ['215FD3DED386','E104FA02','B7D5D7B2','C5783C78'],
    ['7571F59467E9','C268CFEA','C5783C78','75BD1858'],
    ['97C5D1FABA41','DDBB2922','75BD1858','18C3155A'],
    ['5F43B7F2E73A','B7318E55','18C3155A','C28C960D'],
    ['BF918D3D3F0A','5B81276E','C28C960D','43423234'],
    ['CB3D8B0E17F5','C8C04F98','43423234','0A4CD995'],
  ];

  const bits = (hex) => [...hex].map((digit) => parseInt(digit, 16).toString(2).padStart(4, '0')).join('');
  const hex = (binary) => BigInt('0b' + binary).toString(16).toUpperCase().padStart(binary.length / 4, '0');
  const permute = (binary, positions) => positions.map((position) => binary[position - 1]).join('');
  const xor = (left, right) => [...left].map((bit, index) => bit === right[index] ? '0' : '1').join('');
  const keyBits = bits(K);
  const messageBits = bits(M);
  const ipBits = permute(messageBits, IP);
  const l0 = ipBits.slice(0, 32);
  const r0 = ipBits.slice(32);
  const pc1Bits = permute(keyBits, PC1);
  const c0 = pc1Bits.slice(0, 28);
  const d0 = pc1Bits.slice(28);
  const c1 = c0.slice(1) + c0[0];
  const d1 = d0.slice(1) + d0[0];
  const k1 = permute(c1 + d1, PC2);
  const shifts = [1,1,2,2,2,2,2,2,1,2,2,2,2,2,2,1];
  const keySchedule = [];
  let keyLeft = c0;
  let keyRight = d0;
  shifts.forEach((shift) => {
    keyLeft = keyLeft.slice(shift) + keyLeft.slice(0, shift);
    keyRight = keyRight.slice(shift) + keyRight.slice(0, shift);
    keySchedule.push({ shift, left: hex(keyLeft), right: hex(keyRight),
      key: hex(permute(keyLeft + keyRight, PC2)) });
  });
  const expanded = permute(r0, E);
  const b = xor(expanded, k1);
  const sBits = sOutputs.join('');
  const f1 = permute(sBits, P);
  const r1 = xor(l0, f1);
  const lastRound = roundValues[roundValues.length - 1];
  const preoutput = bits(lastRound[3] + lastRound[2]);
  const ciphertext = permute(preoutput, IP_INVERSE);
  const expected = [
    [hex(ipBits), 'CC00CCFFF0AAF0AA'], [hex(c0), 'F0CCAAF'],
    [hex(d0), '556678F'], [hex(c1), 'E19955F'], [hex(d1), 'AACCF1E'],
    [hex(k1), '1B02EFFC7072'], [hex(expanded), '7A15557A1555'],
    [hex(b), '6117BA866527'], [hex(sBits), '5C82B597'],
    [hex(f1), '234AA9BB'], [hex(r1), 'EF4A6544'],
    [hex(ciphertext), '85E813540F0AB405'],
  ];
  if (expected.some(([actual, wanted]) => actual !== wanted)
      || keySchedule[0].key !== hex(k1)
      || roundValues.some(([key, result, left, right], index) => {
        const oldLeft = index ? roundValues[index - 1][2] : hex(r0);
        const oldRight = index ? roundValues[index - 1][3] : hex(r1);
        return left !== oldRight || hex(xor(bits(oldLeft), bits(result))) !== right ||
          key !== keySchedule[index + 1].key;
      })) {
    throw new Error('DES 演示的中间值不一致');
  }
  const sInputs = Array.from({ length: 8 }, (_, index) => b.slice(index * 6, index * 6 + 6));
  const permutations = {
    ip: { source: messageBits, positions: IP, start: .12, end: .86 },
    pc1: { source: keyBits, positions: PC1, start: .13, end: .80 },
    pc2: { source: c1 + d1, positions: PC2, start: .40, end: .85 },
    e: { source: r0, positions: E, start: .08, end: .52 },
    p: { source: sBits, positions: P, start: .12, end: .87 },
    inverse: { source: preoutput, positions: IP_INVERSE, start: .18, end: .86 },
  };
  const xors = {
    b: { left: hex(expanded), right: hex(k1), result: hex(b), start: .75, end: .91 },
    r1: { left: hex(l0), right: hex(f1), result: hex(r1), start: .68, end: .90 },
  };

  const line = (label, value, at) => '<div class="des-line"' +
    (at === null ? '' : ' data-at="' + at + '"') +
    '><span>' + label + '</span><strong>' + value + '</strong></div>';
  const note = (message, at) => '<p class="des-note" data-at="' + at + '">' + message + '</p>';
  const bitsMarkup = (binary, type) => '<div class="des-bit-row" data-' + type + '>' +
    (binary.match(/.{1,8}/g) || []).map((byte) => '<span class="des-byte">' +
      [...byte].map((bit) => '<i>' + (type === 'output' ? '·' : bit) + '</i>').join('') +
      '</span>').join('') + '</div>';
  function xorMarkup(id) {
    const { left, right, result } = xors[id];
    return '<div class="des-xor" data-xor="' + id + '">' +
      '<div><span>' + left + '</span><small>左操作数</small></div>' +
      '<div><span>⊕ ' + right + '</span><small>右操作数</small></div>' +
      '<div class="des-xor-result"><span>= ' +
      [...result].map(() => '<b>·</b>').join('') +
      '</span><small>逐位异或的结果</small></div></div>';
  }
  function permutationMarkup(id, label, sourceLabel, tableTitle, perRow, visibleAt = null) {
    const { source, positions } = permutations[id];
    const rows = [];
    for (let start = 0; start < positions.length; start += perRow) {
      const taken = positions.slice(start, start + perRow);
      rows.push('<tr><th>' + (start + 1) + '—' + (start + taken.length) + '</th><td>' + taken.join('　') + '</td></tr>');
    }
    const output = id === 'ip'
      ? '<div class="des-half" data-des-half="left"><p class="des-small-label">IP 输出第 1—32 位 → 左半边 L₀（32 位）</p>' +
        bitsMarkup('0'.repeat(32), 'output') + '</div>' +
        '<div class="des-half" data-des-half="right"><p class="des-small-label">IP 输出第 33—64 位 → 右半边 R₀（32 位）</p>' +
        bitsMarkup('0'.repeat(32), 'output') + '</div>'
      : '<p class="des-small-label">' + label + '</p>' +
        bitsMarkup('0'.repeat(positions.length), 'output');
    return '<div class="des-permutation" data-permutation="' + id + '"' +
      (visibleAt === null ? '' : ' data-at="' + visibleAt + '"') + '>' +
      '<p class="des-small-label">' + sourceLabel + '</p>' + bitsMarkup(source, 'source') +
      '<p class="des-perm-status" data-perm-status>准备按取位表填入输出。</p>' +
      output +
      '<details class="des-table"><summary>查看' + tableTitle + '完整取位表</summary>' +
      '<table><thead><tr><th>输出位号</th><th>依次取用的输入位号</th></tr></thead><tbody>' +
      rows.join('') + '</tbody></table></details></div>';
  }

  const stages = [
    {
      title: '这次要加密什么',
      description: '一块 64 位明文、一把 64 位表示的密钥；先认识输入，再看它们如何进入第 1 轮。',
      duration: 7,
      html: () => [
        '<p class="des-kicker">输入</p>',
        line('目标', '把一块明文变成密文', .08),
        line('明文 M · 64 位', M, .22),
        note('16 个十六进制字符，每个对应 4 个二进制位。', .34),
        line('原始密钥 K · 64 位表示', K, .52),
        note('每个字节末尾有 1 位用于奇偶校验；DES 实际使用其中的 56 位。', .70),
        note('接下来先走明文路线，再走密钥路线；两条路线在第 1 轮相遇。', .86),
      ].join(''),
    },
    {
      title: '明文经初始置换，得到 L₀ 和 R₀',
      description: '原始明文共有 64 位。IP 先生成左半边 L₀ 的 32 位，再生成右半边 R₀ 的 32 位。',
      duration: 24,
      html: () => [
        '<p class="des-kicker">明文路线 · IP 初始置换</p>',
        note('IP 按固定表重排明文的全部 64 位。先填左半边 32 位，再填右半边 32 位；取位序号从左到右、从 1 开始。', .02),
        permutationMarkup('ip', '', '原始明文 M · 全部 64 位 = ' + M, 'IP', 8),
        line('先得到左半边 L₀', hex(l0), .49),
        line('再得到右半边 R₀', hex(r0), .90),
        line('合起来是 IP(M)', hex(ipBits), .95),
        note('L₀、R₀ 的下标 0 表示第 1 轮开始之前。', .97),
      ].join(''),
    },
    {
      title: '原始密钥经 PC-1，得到 C₀ 和 D₀',
      description: 'C、D 是密钥排程的两半；它们与明文路线的 L、R 属于不同的计算。',
      duration: 16,
      html: () => [
        '<p class="des-kicker">密钥路线 · PC-1</p>',
        note('PC-1 按表从原始密钥的 64 位中选出 56 位；第 8、16、…、64 位的奇偶校验位不在表里。前 28 位是 C₀，后 28 位是 D₀。', .02),
        note('例如 C₀ 的第 1 位取原密钥第 57 位；D₀ 的第 1 位取第 63 位。', .07),
        permutationMarkup('pc1', 'PC-1 后的 56 位 · 逐位填入', '原始密钥 K = ' + K, 'PC-1', 7),
        line('前 28 位 → C₀', hex(c0), .85),
        line('后 28 位 → D₀', hex(d0), .92),
      ].join(''),
    },
    {
      title: '循环左移和 PC-2，得到 K₁',
      description: 'K₁ 是从原始密钥推导出的第 1 轮密钥，并不是另一把凭空出现的密钥。',
      duration: 18,
      html: () => [
        '<p class="des-kicker">密钥路线 · 第 1 轮密钥排程</p>',
        line('C₀ · 28 位', c0, .03),
        line('左循环移 1 位 → C₁', c1, .14),
        line('D₀ · 28 位', d0, .21),
        line('左循环移 1 位 → D₁', d1, .29),
        note('循环左移把最左边的位挪到最右边，不丢弃。把 C₁ 接在 D₁ 前面，PC-2 再从 56 位中选出 48 位。', .35),
        note('PC-2 的输出第 1 位取 C₁∥D₁ 的第 14 位，第 2 位取第 17 位。', .37),
        permutationMarkup('pc2', '第 1 轮轮密钥 · 逐位填入', 'C₁ ∥ D₁ · 共 56 位', 'PC-2', 6, .38),
        line('K₁ · 48 位', hex(k1), .89),
      ].join(''),
    },
    {
      title: 'R₀ 扩展后与 K₁ 异或',
      description: '第 1 轮开始：明文的右半边与由原始密钥生成的 K₁ 在这里相遇。',
      duration: 16,
      html: () => [
        '<p class="des-kicker">轮函数 · 扩展与异或</p>',
        note('E 按表从 R₀ 取位，将 32 位扩为 48 位；边缘位会重复选中。', .02),
        permutationMarkup('e', 'E(R₀) · 扩展为 48 位', 'R₀ = ' + hex(r0), 'E 扩展', 6),
        line('E(R₀)', hex(expanded), .57),
        line('⊕ K₁', hex(k1), .67),
        note('⊕ 是逐位异或：相同得 0，不同得 1。第一组：011110 ⊕ 000110 = 011000。', .72),
        xorMarkup('b'),
        line('B = E(R₀) ⊕ K₁', hex(b), .93),
        note('B 是 S 盒的输入，还不是密文。', .95),
      ].join(''),
    },
    {
      title: 'S 盒把每组 6 位变成 4 位',
      description: '48 位的 B 分成八组，各交给一个 S 盒；先详细查第一组。',
      duration: 20,
      html: () => [
        '<p class="des-kicker">轮函数 · S 盒</p>',
        line('B₁ 的 6 位', sInputs[0] + ' = 0｜1100｜0', .04),
        note('首尾 00 选 S₁ 的第 0 行；中间 1100 是十进制 12，选第 12 列。', .18),
        '<div class="des-sbox-table" data-at=".28"><p class="des-small-label">S₁ · 第 0 行</p><table><thead><tr><th>列</th>' +
          S1_ROW0.map((_, index) => '<th' + (index === 12 ? ' data-s1-col' : '') + '>' + index + '</th>').join('') +
          '</tr></thead><tbody><tr><th>值</th>' +
          S1_ROW0.map((value, index) => '<td' + (index === 12 ? ' data-s1-cell' : '') + '>' + value + '</td>').join('') +
          '</tr></tbody></table></div>',
        line('S₁[0,12]', '5 → 0101', .49),
        '<div class="des-s-groups" data-s-groups></div>',
        line('八组 4 位依次拼接', sBits + ' = ' + hex(sBits), .94),
      ].join(''),
    },
    {
      title: 'P 置换得到轮函数结果',
      description: 'S 盒输出 32 位，P 只改变位的位置；到这里才算完第 1 轮的轮函数。',
      duration: 16,
      html: () => [
        '<p class="des-kicker">轮函数 · P 置换</p>',
        note('输入是 S 盒输出的 5C82B597。输出第 1 位取输入第 16 位，第 2 位取第 7 位。', .02),
        permutationMarkup('p', 'P 后的 32 位 · 逐位填入', 'S 盒输出 = ' + hex(sBits), 'P', 4),
        line('P 的输出', hex(f1), .91),
        line('这一整段轮函数 f(R₀,K₁)', hex(f1), .97),
      ].join(''),
    },
    {
      title: '第 1 轮结束，得到 L₁ 和 R₁',
      description: '下标 1 表示第 1 轮结束后。L₁ 直接复制 R₀；R₁ 才需要异或。',
      duration: 11,
      html: () => [
        '<p class="des-kicker">Feistel 更新 · 第 1 轮</p>',
        line('旧左半边 L₀', hex(l0), .04),
        line('旧右半边 R₀', hex(r0), .12),
        line('轮函数 f(R₀,K₁)', hex(f1), .20),
        note('新的左半边直接复制旧右半边。', .30),
        line('新左半边 L₁ = R₀', hex(r0), .38),
        note('新的右半边把旧左半边与轮函数结果逐位异或。核对首位：C 是 1100，2 是 0010；1100 ⊕ 0010 = 1110，即 E。', .54),
        xorMarkup('r1'),
        line('新右半边 R₁ = L₀ ⊕ f', hex(r1), .92),
      ].join(''),
    },
    {
      title: '第 2 至第 16 轮',
      description: '每轮使用新的 Kᵢ，重复同一结构；此处保留每轮的密钥、轮函数结果和左右半边。',
      duration: 30,
      html: () => [
        '<p class="des-kicker">其余十五轮 · 同一规则</p>',
        '<p class="des-formula">Lᵢ = Rᵢ₋₁<br>Rᵢ = Lᵢ₋₁ ⊕ f(Rᵢ₋₁, Kᵢ)</p>',
        '<p class="des-round-caption" id="des-round-caption"></p>',
        '<div id="des-round-steps"></div>',
        '<div class="des-round-track" id="des-round-track" aria-label="第 2 至 16 轮进度"></div>',
      ].join(''),
    },
    {
      title: '交换、逆置换，得到密文',
      description: '最后交换左右半边，再按 IP 的逆取位顺序填出 64 位密文。',
      duration: 16,
      html: () => [
        '<p class="des-kicker">输出 · IP⁻¹</p>',
        line('第 16 轮结束', 'L₁₆ = ' + lastRound[2] + '　R₁₆ = ' + lastRound[3], .03),
        line('交换后 R₁₆ ∥ L₁₆', lastRound[3] + lastRound[2], .10),
        note('IP⁻¹ 使用初始置换的逆取位表。密文第 1 位取交换后序列的第 40 位。', .14),
        permutationMarkup('inverse', '密文 · 逐位填入', '交换后的 64 位', 'IP⁻¹', 8, .16),
        line('密文', hex(ciphertext), .91),
      ].join(''),
    },
  ];
  let total = 0;
  stages.forEach((stage) => { stage.start = total; total += stage.duration; stage.end = total; });
  let time = 0;
  let mode = 'auto';
  let playing = false;
  let speed = 1;
  let frame = null;
  let lastStamp = 0;
  let activeStage = -1;
  let roundFrame = '';
  let scrubWasPlaying = false;
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const clock = (seconds) => String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');

  function locate() {
    const found = stages.findIndex((stage) => time < stage.end);
    const phase = found < 0 ? stages.length - 1 : found;
    return { phase, stage: stages[phase], fraction: clamp((time - stages[phase].start) / stages[phase].duration) };
  }

  function showStage(phase) {
    if (activeStage === phase) return;
    activeStage = phase;
    roundFrame = '';
    board.innerHTML = stages[phase].html();
    $('.des-body').scrollTop = 0;
    const groupContainer = board.querySelector('[data-s-groups]');
    if (groupContainer) {
      groupContainer.innerHTML = sInputs.map((input, index) =>
        '<div data-s-group="' + index + '"><span>S' + (index + 1) + '</span><span>' +
        input + '</span><span>→</span><strong>' + sOutputs[index] + '</strong></div>').join('');
    }
    const track = $('#des-round-track');
    if (track) {
      track.innerHTML = roundValues.map((_, index) => '<span data-round-mark="' + index + '">' +
        String(index + 2).padStart(2, '0') + '</span>').join('');
    }
  }

  function renderPermutation(fraction) {
    const container = board.querySelector('[data-permutation]');
    if (!container) return;
    const config = permutations[container.dataset.permutation];
    const progress = clamp((fraction - config.start) / (config.end - config.start));
    const pacedCount = (portion, length) => {
      const demonstration = Math.min(8, length);
      return Math.min(length, portion < .45
        ? Math.floor(portion / .45 * (demonstration + 1))
        : demonstration + Math.floor((portion - .45) / .55 *
          (length - demonstration + 1)));
    };
    const isIP = container.dataset.permutation === 'ip';
    const betweenHalves = isIP && fraction >= .46 && fraction < .54;
    const written = isIP
      ? fraction < .46
        ? pacedCount(clamp((fraction - .12) / .34), 32)
        : fraction < .54 ? 32 : 32 + pacedCount(clamp((fraction - .54) / .32), 32)
      : pacedCount(progress, config.positions.length);
    const sourceSpans = container.querySelectorAll('[data-source] i');
    const outputSpans = container.querySelectorAll('[data-output] i');
    const nextPosition = config.positions[Math.min(written, config.positions.length - 1)];
    sourceSpans.forEach((item, index) => item.classList.toggle('is-current',
      !betweenHalves && written < config.positions.length && index === nextPosition - 1));
    outputSpans.forEach((item, index) => {
      item.textContent = index < written ? config.source[config.positions[index] - 1] : '·';
      item.classList.toggle('is-current', !betweenHalves &&
        written < config.positions.length && index === written - 1);
      item.classList.toggle('is-written', index < written);
    });
    const status = container.querySelector('[data-perm-status]');
    if (isIP) {
      const left = container.querySelector('[data-des-half="left"]');
      const right = container.querySelector('[data-des-half="right"]');
      left.classList.toggle('is-active', written < 32);
      left.classList.toggle('is-complete', written >= 32);
      right.classList.toggle('is-active', fraction >= .54 && written < 64);
      right.classList.toggle('is-complete', written >= 64);
      if (written >= 64) status.textContent = '左、右两半各 32 位已填完；现在合起来看完整的 IP 输出。';
      else if (betweenHalves) status.textContent = '左半边 L₀ 已完成：' + hex(l0) + '。接下来单独生成右半边 R₀。';
      else {
        const leftSide = written < 32;
        const localPosition = leftSide ? written + 1 : written - 31;
        status.textContent = '正在生成' + (leftSide ? '左半边 L₀' : '右半边 R₀') +
          ' · 本半边第 ' + String(localPosition).padStart(2, '0') + ' / 32 位' +
          '（IP 输出第 ' + String(written + 1).padStart(2, '0') + ' 位）' +
          ' ← 原始明文第 ' + String(nextPosition).padStart(2, '0') +
          ' 位 = ' + config.source[nextPosition - 1];
      }
    } else {
      const demonstration = Math.min(8, config.positions.length);
      status.textContent = written >= config.positions.length ? '全部取位完成。'
        : '输出第 ' + String(written + 1).padStart(2, '0') + ' 位 ← 输入第 ' +
          String(nextPosition).padStart(2, '0') + ' 位 = ' + config.source[nextPosition - 1] +
          (written >= demonstration ? ' · 其余位按同一规则填入' : '');
    }
  }

  function renderSbox(fraction) {
    const cell = board.querySelector('[data-s1-cell]');
    if (!cell) return;
    cell.classList.toggle('is-selected', fraction >= .43);
    board.querySelector('[data-s1-col]').classList.toggle('is-selected', fraction >= .43);
    board.querySelectorAll('[data-s-group]').forEach((item, index) => {
      item.classList.toggle('is-visible', fraction >= .54 + index * .043);
    });
  }
  function renderXor(fraction) {
    const container = board.querySelector('[data-xor]');
    if (!container) return;
    const config = xors[container.dataset.xor];
    const progress = clamp((fraction - config.start) / (config.end - config.start));
    const written = Math.min(config.result.length, Math.floor(progress * (config.result.length + 1)));
    container.classList.toggle('is-visible', fraction >= config.start);
    container.querySelectorAll('.des-xor-result b').forEach((item, index) => {
      item.textContent = index < written ? config.result[index] : '·';
      item.classList.toggle('is-current', index === written - 1);
    });
  }

  function renderRounds(fraction) {
    const caption = $('#des-round-caption');
    if (!caption) return;
    const progress = Math.min(14, Math.floor(fraction * 15));
    const withinRound = fraction >= 1 ? 1 : fraction * 15 - progress;
    const [key, result, left, right] = roundValues[progress];
    const number = progress + 2;
    const schedule = keySchedule[number - 1];
    const previousSchedule = keySchedule[number - 2];
    const previousLeft = progress ? roundValues[progress - 1][2] : hex(r0);
    const previousRight = progress ? roundValues[progress - 1][3] : hex(r1);
    const substep = withinRound >= .80 ? 4 : withinRound >= .60 ? 3 :
      withinRound >= .40 ? 2 : withinRound >= .20 ? 1 : 0;
    const nextFrame = progress + ':' + substep;
    if (roundFrame === nextFrame) return;
    roundFrame = nextFrame;
    caption.textContent = '第 ' + number + ' 轮';
    $('#des-round-steps').innerHTML =
      line('C' + (number - 1) + '、D' + (number - 1) + ' 各左移 ' + schedule.shift + ' 位',
        previousSchedule.left + '、' + previousSchedule.right + ' → ' +
        (withinRound >= .20 ? schedule.left + '、' + schedule.right : '…'), null) +
      line('PC-2 得到 K' + number, withinRound >= .20 ? key : '…', null) +
      line('轮函数 f(R' + (number - 1) + ',K' + number + ')', withinRound >= .40 ? result : '…', null) +
      line('L' + number + ' = R' + (number - 1), withinRound >= .60 ? previousRight + ' = ' + left : '…', null) +
      line('R' + number + ' = L' + (number - 1) + ' ⊕ f',
        withinRound >= .80 ? previousLeft + ' ⊕ ' + result + ' = ' + right : '…', null);
    board.querySelectorAll('[data-round-mark]').forEach((item, index) => {
      item.classList.toggle('is-done', index < progress);
      item.classList.toggle('is-current', index === progress);
    });
  }

  function renderFlow(phase, fraction) {
    const reached = (step, at = 0) => phase > step || (phase === step && fraction >= at);
    const sub = (number) => String(number).replace(/[0-9]/g,
      (digit) => '₀₁₂₃₄₅₆₇₈₉'[Number(digit)]);
    const active = new Set();
    const activeEdges = new Set();
    let caption = '';
    let explanation = '';
    if (phase === 0) {
      active.add(fraction < .52 ? 'm' : 'k');
      caption = '当前：明文与密钥输入';
      explanation = 'M 是明文数据；K 是原始密钥。它们先分别处理。';
    } else if (phase === 1) {
      active.add('ip');
      active.add(fraction < .54 ? 'l0' : 'r0');
      activeEdges.add('ip');
      caption = fraction < .54 ? '当前：生成左半边 L₀' : '当前：生成右半边 R₀';
      explanation = fraction < .54
        ? 'L₀ 位于 IP 之后的左路，共 32 位；先填完它，再走右路。'
        : 'R₀ 位于 IP 之后的右路，共 32 位；稍后它会进入轮函数 f。';
    } else if (phase === 2) {
      active.add('pc1');
      active.add('c0d0');
      activeEdges.add('pc1');
      caption = '当前：原始密钥分成 C₀、D₀';
      explanation = reached(2,.92)
        ? '密钥路线：C₀ = ' + hex(c0) + '，D₀ = ' + hex(d0) + '；各 28 位。'
        : 'C、D 是生成轮密钥的两半；L、R 才是明文数据的两半。';
    } else if (phase === 3) {
      const part = fraction < .38 ? 'shift' : fraction < .89 ? 'pc2' : 'k1';
      active.add(part);
      active.add(part === 'shift' ? 'c1d1' : 'k1');
      activeEdges.add(part === 'shift' ? 'shift' : 'pc2');
      caption = part === 'shift' ? '当前：C₀、D₀ 循环左移'
        : part === 'pc2' ? '当前：PC-2 选出 K₁' : '当前：K₁ 已生成';
      explanation = reached(3,.89)
        ? 'K₁ = ' + hex(k1) + '，从密钥支路送入第 1 轮的 f。'
        : 'C₁、D₁ 仍是密钥材料；经过 PC-2 才得到本轮密钥 K₁。';
    } else if (phase >= 4 && phase <= 6) {
      const part = phase === 4 ? (fraction < .67 ? 'expand' : 'keyxor')
        : phase === 5 ? 'sbox' : 'pbox';
      active.add('f');
      active.add(part);
      activeEdges.add(part === 'expand' ? 'expand' : 'keyxor');
      caption = '当前：第 1 轮 · ' +
        ({ expand: 'E 扩展', keyxor: '与 K₁ 异或', sbox: 'S 盒', pbox: 'P 置换' })[part];
      explanation = 'R₀ 沿数据右路进入 f，K₁ 从密钥支路进入 f；依次进行 E、异或、S、P。';
    } else if (phase === 7) {
      active.add(fraction < .54 ? 'l1' : 'xor');
      if (fraction >= .92) active.add('r1');
      activeEdges.add(fraction < .54 ? 'copy' : 'xor');
      caption = fraction < .54 ? '当前：R₀ 原样成为 L₁' : '当前：异或得到 R₁';
      explanation = 'R₀ 的旁路直达 L₁；L₀ 与 f 的结果在 ⊕ 相遇，得到 R₁。';
    } else if (phase === 8) {
      const index = Math.min(14, Math.floor(fraction * 15));
      const number = index + 2;
      const withinRound = fraction >= 1 ? 1 : fraction * 15 - index;
      const oldLeft = index ? roundValues[index - 1][2] : hex(r0);
      const oldRight = index ? roundValues[index - 1][3] : hex(r1);
      active.add('repeat');
      activeEdges.add('repeat');
      caption = '当前：第 ' + number + ' / 16 轮';
      explanation = '输入 L' + sub(number - 1) + ' = ' + oldLeft + '，R' +
        sub(number - 1) + ' = ' + oldRight + '；' +
        (withinRound >= .80
          ? '输出 L' + sub(number) + ' = ' + roundValues[index][2] +
            '，R' + sub(number) + ' = ' + roundValues[index][3] + '。'
          : '输出正在计算。');
    } else {
      const part = fraction < .18 ? 'last' : fraction < .40 ? 'swap'
        : fraction < .91 ? 'inverse' : 'cipher';
      active.add(part);
      activeEdges.add(part === 'last' ? 'repeat' : part);
      caption = '当前：' + ({ last: '第 16 轮结束', swap: '交换左右',
        inverse: '逆初始置换', cipher: '得到密文' })[part];
      explanation = 'L₁₆ = ' + lastRound[2] + '，R₁₆ = ' + lastRound[3] +
        '；交换成 R₁₆∥L₁₆，再经 IP⁻¹ 得到密文。';
    }
    flowNodes.forEach((node) => {
      const name = node.dataset.flowNode;
      node.classList.toggle('is-active', active.has(name));
      node.classList.toggle('is-complete',
        (name === 'm' && reached(0,.22)) || (name === 'k' && reached(0,.52)) ||
        (name === 'l0' && reached(1,.49)) || (name === 'r0' && reached(1,.90)) ||
        (name === 'c0d0' && reached(2,.92)) || (name === 'c1d1' && reached(3,.35)) ||
        (name === 'k1' && reached(3,.89)) || (name === 'l1' && reached(7,.38)) ||
        (name === 'r1' && reached(7,.92)) || (name === 'last' && reached(8,.987)) ||
        (name === 'cipher' && reached(9,.91)));
    });
    flowEdges.forEach((edge) => edge.classList.toggle('is-active', activeEdges.has(edge.dataset.flowEdge)));
    const value = (name, content) => { $('[data-flow-value="' + name + '"]').textContent = content; };
    value('l0', reached(1,.49) ? hex(l0) : '—');
    value('r0', reached(1,.90) ? hex(r0) : '—');
    value('c0d0', reached(2,.92) ? '各 28 位' : '密钥分半');
    value('c1d1', reached(3,.35) ? '左移之后' : '轮密钥材料');
    value('k1', reached(3,.89) ? hex(k1) : '—');
    value('l1', reached(7,.38) ? hex(r0) : '—');
    value('r1', reached(7,.92) ? hex(r1) : '—');
    value('last', reached(8,.987) ? '第 16 轮结果' : '—');
    value('repeat', phase === 8
      ? '第 ' + (Math.min(14, Math.floor(fraction * 15)) + 2) + ' 轮 / 16'
      : '第 2—16 轮');
    $('#des-flow-caption').textContent = caption;
    $('#des-flow-current').textContent = explanation;
  }

  function render() {
    const { phase, stage, fraction } = locate();
    showStage(phase);
    $('#des-step-index').textContent = '动画 ' + String(phase + 1).padStart(2, '0') + ' / ' +
      String(stages.length).padStart(2, '0') + ' · ' + (mode === 'auto' ? '自动播放' : '手动逐段');
    $('#des-step-title').textContent = stage.title;
    $('#des-step-description').textContent = stage.description;
    board.querySelectorAll('[data-at]').forEach((item) => {
      const visible = fraction >= Number(item.dataset.at);
      item.classList.toggle('is-visible', visible);
      item.setAttribute('aria-hidden', String(!visible));
    });
    facts.forEach((item) => {
      const [introduced, at] = factThresholds[item.dataset.desFact];
      item.classList.toggle('is-visible', phase > introduced || (phase === introduced && fraction >= at));
    });
    renderPermutation(fraction);
    renderSbox(fraction);
    renderXor(fraction);
    renderRounds(fraction);
    renderFlow(phase, fraction);
    $('#des-time-now').textContent = clock(time);
    scrubber.value = String(Math.round(time / total * 1000));
    pauseButton.textContent = playing ? '暂停' : '继续';
    pauseButton.disabled = mode === 'manual' && time >= stage.end - .01;
    modeButton.textContent = mode === 'auto' ? '自动播放' : '手动逐段';
    modeButton.setAttribute('aria-label', '当前模式：' + modeButton.textContent + '；点击切换');
    $('[data-des-prev]').disabled = phase === 0;
    $('[data-des-next]').disabled = phase === stages.length - 1;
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
    const limit = mode === 'manual' ? stage.end - .005 : total;
    if (lastStamp) time = Math.min(limit, time + Math.min(.08, (stamp - lastStamp) / 1000) * speed);
    lastStamp = stamp;
    if (time >= limit) stop();
    render();
    if (playing) frame = requestAnimationFrame(tick);
  }
  function play() {
    if (time >= total) time = 0;
    if (reducedMotion.matches) {
      const { stage } = locate();
      time = stage.end - .005;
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
    dialog.showModal();
    document.body.classList.add('des-demo-open');
    time = 0;
    activeStage = -1;
    $('#des-time-total').textContent = clock(total);
    if (mode === 'auto' && !reducedMotion.matches) play(); else render();
  });
  $('[data-des-close]').addEventListener('click', close);
  $('[data-des-restart]').addEventListener('click', () => seek(0, true));
  pauseButton.addEventListener('click', () => { if (playing) { stop(); render(); } else play(); });
  $('[data-des-prev]').addEventListener('click', () => seek(stages[Math.max(0, locate().phase - 1)].start, true));
  $('[data-des-next]').addEventListener('click', () => seek(stages[Math.min(stages.length - 1, locate().phase + 1)].start, true));
  modeButton.addEventListener('click', () => {
    mode = mode === 'auto' ? 'manual' : 'auto';
    if (mode === 'auto' && !playing) play(); else render();
  });
  $('#des-speed').addEventListener('change', (event) => { speed = Number(event.target.value); });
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
  dialog.addEventListener('close', () => {
    document.body.classList.remove('des-demo-open');
    stop();
    trigger.focus();
  });
})();
