'use strict';

const Aes128Demo = (() => {
  const plaintext = '00112233445566778899aabbccddeeff';
  const key = '000102030405060708090a0b0c0d0e0f';
  const fromHex = (value) => value.match(/../g).map((byte) => parseInt(byte, 16));
  const toHex = (bytes) => bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
  const byte = (value) => value.toString(16).padStart(2, '0').toUpperCase();
  function multiply(a, b) {
    let result = 0;
    for (let bit = 0; bit < 8; bit += 1) {
      if (b & 1) result ^= a;
      a = (a << 1) ^ ((a & 0x80) ? 0x11b : 0);
      b >>= 1;
    }
    return result & 0xff;
  }
  function power(value, exponent) {
    let result = 1;
    while (exponent) {
      if (exponent & 1) result = multiply(result, value);
      value = multiply(value, value);
      exponent >>= 1;
    }
    return result;
  }
  const rotate = (value, shift) => ((value << shift) | (value >>> (8 - shift))) & 0xff;
  const sbox = Array.from({ length: 256 }, (_, input) => {
    const inverse = input ? power(input, 254) : 0;
    return inverse ^ rotate(inverse, 1) ^ rotate(inverse, 2) ^
      rotate(inverse, 3) ^ rotate(inverse, 4) ^ 0x63;
  });
  const subBytes = (state) => state.map((value) => sbox[value]);
  function shiftRows(state) {
    const output = Array(16);
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        output[4 * col + row] = state[4 * ((col + row) % 4) + row];
      }
    }
    return output;
  }
  function mixColumns(state) {
    const output = Array(16);
    for (let col = 0; col < 4; col += 1) {
      const [a, b, c, d] = state.slice(4 * col, 4 * col + 4);
      output.splice(4 * col, 4,
        multiply(a, 2) ^ multiply(b, 3) ^ c ^ d,
        a ^ multiply(b, 2) ^ multiply(c, 3) ^ d,
        a ^ b ^ multiply(c, 2) ^ multiply(d, 3),
        multiply(a, 3) ^ b ^ c ^ multiply(d, 2));
    }
    return output;
  }
  const addRoundKey = (state, roundKey) => state.map((value, index) => value ^ roundKey[index]);
  function expandKey(input) {
    const words = Array.from({ length: 4 }, (_, index) => input.slice(index * 4, index * 4 + 4));
    let rcon = 1;
    for (let index = 4; index < 44; index += 1) {
      let previous = [...words[index - 1]];
      if (index % 4 === 0) {
        previous = previous.slice(1).concat(previous[0]).map((value) => sbox[value]);
        previous[0] ^= rcon;
        rcon = multiply(rcon, 2);
      }
      words.push(words[index - 4].map((value, offset) => value ^ previous[offset]));
    }
    return { words, keys: Array.from({ length: 11 }, (_, round) => words.slice(round * 4, round * 4 + 4).flat()) };
  }
  function encrypt(input, cipherKey) {
    const { words, keys } = expandKey(cipherKey);
    const initial = addRoundKey(input, keys[0]);
    const rounds = [];
    let state = initial;
    for (let number = 1; number <= 10; number += 1) {
      const start = state;
      const sub = subBytes(start);
      const shifted = shiftRows(sub);
      const mixed = number === 10 ? null : mixColumns(shifted);
      state = addRoundKey(mixed || shifted, keys[number]);
      rounds.push({ number, start, sub, shifted, mixed, end: state, key: keys[number] });
    }
    return { words, keys, initial, rounds, ciphertext: state };
  }
  const inverseSbox = Array(256);
  sbox.forEach((value, index) => { inverseSbox[value] = index; });
  function inverseShiftRows(state) {
    const output = Array(16);
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        output[4 * col + row] = state[4 * ((col - row + 4) % 4) + row];
      }
    }
    return output;
  }
  function inverseMixColumns(state) {
    const output = Array(16);
    for (let col = 0; col < 4; col += 1) {
      const [a, b, c, d] = state.slice(4 * col, 4 * col + 4);
      output.splice(4 * col, 4,
        multiply(a, 14) ^ multiply(b, 11) ^ multiply(c, 13) ^ multiply(d, 9),
        multiply(a, 9) ^ multiply(b, 14) ^ multiply(c, 11) ^ multiply(d, 13),
        multiply(a, 13) ^ multiply(b, 9) ^ multiply(c, 14) ^ multiply(d, 11),
        multiply(a, 11) ^ multiply(b, 13) ^ multiply(c, 9) ^ multiply(d, 14));
    }
    return output;
  }
  // FIPS 197 §5.3: INVCIPHER, using the encryption round keys in reverse order.
  function decrypt(input, cipherKey) {
    const { keys } = expandKey(cipherKey);
    let state = addRoundKey(input, keys[10]);
    for (let number = 9; number >= 0; number -= 1) {
      state = inverseShiftRows(state).map((value) => inverseSbox[value]);
      state = addRoundKey(state, keys[number]);
      if (number > 0) state = inverseMixColumns(state);
    }
    return state;
  }
  return { plaintext, key, fromHex, toHex, byte, multiply, sbox, encrypt, decrypt };
})();

if (typeof module !== 'undefined') module.exports = Aes128Demo;

if (typeof document !== 'undefined') (() => {
  const dialog = document.getElementById('aes-demo');
  const trigger = document.querySelector('[data-aes-open]');
  if (!dialog || !trigger) return;
  const $ = (selector) => dialog.querySelector(selector);
  const trace = Aes128Demo.encrypt(Aes128Demo.fromHex(Aes128Demo.plaintext), Aes128Demo.fromHex(Aes128Demo.key));
  const { byte, toHex } = Aes128Demo;
  const first = trace.rounds[0];
  const sourceValues = {
    m: Aes128Demo.plaintext.toUpperCase(), k: Aes128Demo.key.toUpperCase(),
    initial: toHex(trace.initial), k1: toHex(trace.keys[1]),
    sub: toHex(first.sub), shift: toHex(first.shifted),
    mix: toHex(first.mixed), round1: toHex(first.end), cipher: toHex(trace.ciphertext),
  };
  const stages = [
    { title: '一块明文，一把密钥', description: 'AES-128 每次处理 128 位明文；这把密钥也是 128 位。先把 16 个字节按列填入 4×4 状态矩阵。', duration: 9, flow: 'input' },
    { title: '先加初始轮密钥 K₀', description: 'K₀ 就是原始密钥。状态与 K₀ 在相同位置逐字节异或，得到第 1 轮的输入。', duration: 14, flow: 'initial' },
    { title: '从原始密钥推导第 1 轮密钥 K₁', description: '把密钥分为四个 32 位字；旋转、代换并加入轮常量后，依次求出新的四个字。', duration: 16, flow: 'schedule' },
    { title: '第 1 轮：字节代换 SubBytes', description: '状态中的每个字节独立查 S 盒；位置不变，字节值改变。', duration: 16, flow: 'sub' },
    { title: '第 1 轮：行移位 ShiftRows', description: '第 0 行不动；第 1、2、3 行分别向左循环移动 1、2、3 格。', duration: 13, flow: 'shift' },
    { title: '第 1 轮：列混合 MixColumns', description: '每一列的四个字节参与有限域运算，生成这一列的新四个字节。', duration: 17, flow: 'mix' },
    { title: '第 1 轮：加轮密钥 AddRoundKey', description: '列混合后的状态与 K₁ 逐字节异或，得到第 1 轮结束时的状态。', duration: 14, flow: 'add' },
    ...Array.from({ length: 8 }, (_, index) => ({
      title: '第 ' + (index + 2) + ' 轮：沿用相同的四步',
      description: '按字节代换、行移位、列混合、加本轮密钥的顺序计算；本轮各步结果会一直保留到下一段。',
      duration: 9, flow: 'repeat', number: index + 2,
    })),
    { title: '第 10 轮省略列混合', description: '最后一轮只做字节代换、行移位和加轮密钥 K₁₀。', duration: 15, flow: 'final' },
    { title: '得到 128 位密文', description: '把最终状态矩阵按列读出，得到与原明文等长的密文。', duration: 8, flow: 'cipher' },
  ];
  let total = 0;
  stages.forEach((stage) => { stage.start = total; total += stage.duration; stage.end = total; });
  let time = 0;
  let speed = 1;
  let mode = 'auto';
  let playing = false;
  let frame = null;
  let lastStamp = 0;
  let boardFrame = '';
  let activeStage = -1;
  let scrubWasPlaying = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const clock = (seconds) => String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  const count = (fraction, length, begin = .12, end = .9) =>
    Math.min(length, Math.floor(clamp((fraction - begin) / (end - begin)) * (length + 1)));
  function locate() {
    const found = stages.findIndex((stage) => time < stage.end);
    const phase = found < 0 ? stages.length - 1 : found;
    return { phase, stage: stages[phase], fraction: clamp((time - stages[phase].start) / stages[phase].duration) };
  }
  function matrix(values, visible = 16, focus = -1, source = -1) {
    return '<div class="aes-matrix" role="table" aria-label="4 行 4 列的 AES 状态矩阵">' +
      Array.from({ length: 4 }, (_, row) => Array.from({ length: 4 }, (_, col) => {
        const index = 4 * col + row;
        const classes = ['aes-cell'];
        if (index === focus) classes.push('is-current');
        if (index === source) classes.push('is-source');
        return '<span class="' + classes.join(' ') + '" title="第 ' + (row + 1) + ' 行，第 ' + (col + 1) + ' 列">' +
          (index < visible ? byte(values[index]) : '··') + '</span>';
      }).join('')).join('') + '</div>';
  }
  function matrixPair(before, after, beforeLabel, afterLabel, visible, focus, source = focus) {
    return '<div class="aes-matrix-pair"><div><p class="aes-small">' + beforeLabel + '</p>' +
      matrix(before, 16, -1, source) + '</div><span class="aes-arrow">→</span><div><p class="aes-small">' +
      afterLabel + '</p>' + matrix(after, visible, focus) + '</div></div>';
  }
  function matrixTriplet(before, roundKey, after, visible, focus) {
    return '<div class="aes-matrix-triplet"><div><p class="aes-small">原状态</p>' +
      matrix(before, 16, -1, focus) + '</div><span class="aes-arrow">⊕</span>' +
      '<div><p class="aes-small">本轮密钥</p>' + matrix(roundKey, 16, -1, focus) +
      '</div><span class="aes-arrow">→</span><div><p class="aes-small">新状态 · ' +
      visible + ' / 16</p>' + matrix(after, visible, focus) + '</div></div>';
  }
  function fact(label, value) { return '<p class="aes-formula"><span>' + label + '</span><strong>' + value + '</strong></p>'; }
  function renderBoard(phase, fraction) {
    const board = $('#aes-stage-content');
    let key = phase + ':';
    let html = '';
    if (phase === 0) {
      const visible = count(fraction, 16, .18, .82);
      key += visible;
      html = '<p class="des-kicker">输入 · 16 个字节按列填入</p>' +
        fact('明文 M', sourceValues.m) + fact('原始密钥 K', sourceValues.k) +
        '<p class="des-note">每两位十六进制数是 1 字节；按第 1 列从上到下、第 2 列从上到下的顺序填入。</p>' +
        '<p class="aes-small">明文状态矩阵 · 已填 ' + visible + ' / 16 字节</p>' +
        matrix(Aes128Demo.fromHex(Aes128Demo.plaintext), visible, visible - 1) +
        '<p class="des-note">例如左上角是 00，第一行第二列是 44；矩阵按列排列，并非把十六进制串每四字节写成一行。</p>';
    } else if (phase === 1) {
      const visible = count(fraction, 16);
      const focus = visible - 1;
      key += visible;
      html = '<p class="des-kicker">初始轮 · AddRoundKey</p>' +
        fact('逐字节规则', '状态字节 ⊕ K₀ 同位置字节') +
        matrixTriplet(Aes128Demo.fromHex(Aes128Demo.plaintext), trace.keys[0], trace.initial, visible, focus) +
        (focus >= 0 ? fact('刚算出的字节', byte(Aes128Demo.fromHex(Aes128Demo.plaintext)[focus]) +
          ' ⊕ ' + byte(trace.keys[0][focus]) + ' = ' + byte(trace.initial[focus])) : '') +
        '<p class="des-note">K₀ = 原始密钥；每次只把相同位置的两个字节异或。此时还没有进入第 1 轮的 S 盒。</p>';
    } else if (phase === 2) {
      const step = count(fraction, 7, .1, .87);
      key += step;
      const words = trace.words;
      const previous = words[3];
      const rotated = previous.slice(1).concat(previous[0]);
      const substituted = rotated.map((value) => Aes128Demo.sbox[value]);
      const g = [...substituted]; g[0] ^= 1;
      const lines = [
        ['原始密钥分成四字', 'w₀=' + toHex(words[0]) + '　w₁=' + toHex(words[1]) + '　w₂=' + toHex(words[2]) + '　w₃=' + toHex(words[3])],
        ['旋转最后一字 RotWord(w₃)', toHex(previous) + ' → ' + toHex(rotated)],
        ['逐字节查 S 盒 SubWord', toHex(rotated) + ' → ' + toHex(substituted)],
        ['首字节再异或轮常量 01', toHex(substituted) + ' ⊕ 01000000 = ' + toHex(g)],
        ['求新字 w₄ = w₀ ⊕ 上一步', toHex(words[0]) + ' ⊕ ' + toHex(g) + ' = ' + toHex(words[4])],
        ['接着 w₅ = w₁ ⊕ w₄，w₆ = w₂ ⊕ w₅，w₇ = w₃ ⊕ w₆',
          toHex(words[5]) + '　' + toHex(words[6]) + '　' + toHex(words[7])],
        ['四个新字合成 K₁', toHex(trace.keys[1])],
      ];
      html = '<p class="des-kicker">密钥支路 · KeyExpansion</p><p class="des-note">w 表示一个 4 字节的字。K₁ 是第 1 轮的 16 字节密钥，不是额外输入。</p>' +
        '<div class="aes-derivation">' + lines.map(([label, value], index) =>
          '<div class="aes-derive-line ' + (index < step ? 'is-done ' : '') +
          (index === step - 1 ? 'is-current' : '') + '"><span>' + label + '</span><strong>' +
          (index < step ? value : '等待计算') + '</strong></div>').join('') + '</div>';
    } else if (phase >= 3 && phase <= 6) {
      const visible = count(fraction, 16);
      const focus = visible - 1;
      key += visible;
      const config = {
        3: [trace.initial, first.sub, '第 1 轮输入', 'S 盒输出', '字节代换',
          '每个字节把自身的高 4 位作为 S 盒行、低 4 位作为列。00 查第 0 行第 0 列，得到 63。'],
        4: [first.sub, first.shifted, 'S 盒输出', '行移位后', '行移位',
          '矩阵的行从上往下编号 0—3。第 1 行：CA 53 60 E1 → 53 60 E1 CA。'],
        5: [first.shifted, first.mixed, '行移位后', '列混合后', '列混合',
          '第一列输入 63、53、E0、8C。首字节 = (02×63) ⊕ (03×53) ⊕ E0 ⊕ 8C = 5F。'],
        6: [first.mixed, first.end, '列混合后', '异或 K₁ 后', '加轮密钥',
          '同位置字节异或：第一字节 5F ⊕ D6 = 89。每轮使用不同的轮密钥。'],
      }[phase];
      let source = focus;
      if (phase === 4 && focus >= 0) {
        const row = focus % 4;
        const col = Math.floor(focus / 4);
        source = 4 * ((col + row) % 4) + row;
      }
      html = '<p class="des-kicker">第 1 轮 · ' + config[4] + '</p>' +
        (phase === 6
          ? matrixTriplet(config[0], first.key, config[1], visible, focus)
          : matrixPair(config[0], config[1], config[2], config[3] + ' · ' + visible + ' / 16', visible, focus, source)) +
        '<p class="des-note">' + config[5] + '</p>';
      if (phase === 3 && focus >= 0) {
        const input = config[0][focus];
        html += fact('当前查表 · 第 ' + (input >> 4).toString(16).toUpperCase() + ' 行、第 ' +
          (input & 15).toString(16).toUpperCase() + ' 列', byte(input) + ' → ' + byte(config[1][focus]));
      }
      if (phase === 4 && focus >= 0) {
        const row = focus % 4;
        const rowHex = (state) => Array.from({ length: 4 }, (_, col) => byte(state[4 * col + row])).join(' ');
        html += fact('第 ' + row + ' 行左移 ' + row + ' 格', rowHex(config[0]) + ' → ' + rowHex(config[1]));
      }
      if (phase === 5) {
        if (focus >= 0) {
          const row = focus % 4;
          const col = Math.floor(focus / 4);
          const coefficients = [[2,3,1,1],[1,2,3,1],[1,1,2,3],[3,1,1,2]][row];
          const inputs = config[0].slice(col * 4, col * 4 + 4);
          const products = inputs.map((value, index) => Aes128Demo.multiply(value, coefficients[index]));
          html += fact('第 ' + (col + 1) + ' 列 · 第 ' + (row + 1) + ' 字节',
            coefficients.map((coefficient, index) =>
              (coefficient === 1 ? '' : '0' + coefficient + '×') + byte(inputs[index])).join(' ⊕ ') +
            ' = ' + products.map(byte).join(' ⊕ ') + ' = ' + byte(config[1][focus]));
        }
        html += '<p class="des-note">乘法在 GF(2⁸) 中进行；02×字节是左移一位，溢出时再异或 1B；03×字节 = 02×字节 ⊕ 原字节。</p>';
      }
      if (phase === 6 && focus >= 0) {
        html += fact('刚算出的字节', byte(config[0][focus]) + ' ⊕ ' + byte(first.key[focus]) +
          ' = ' + byte(config[1][focus]));
      }
      if (phase === 6 && visible === 16) html += fact('第 1 轮结束状态', toHex(first.end));
    } else if (phase >= 7 && phase <= 14) {
      const number = phase - 5;
      const visible = count(fraction, 4, .12, .9);
      const round = trace.rounds[number - 1];
      const names = ['字节代换 SubBytes', '行移位 ShiftRows', '列混合 MixColumns', '加轮密钥 AddRoundKey'];
      const results = [round.sub, round.shifted, round.mixed, round.end];
      key += visible;
      html = '<p class="des-kicker">第 ' + number + ' / 10 轮 · 完整运算轨迹</p>' +
        fact('本轮密钥 K' + number, toHex(round.key)) +
        fact('本轮输入状态', toHex(round.start)) +
        '<div class="aes-derivation">' + names.map((name, index) =>
          '<div class="aes-derive-line ' + (index < visible ? 'is-done ' : '') +
          (index === visible - 1 ? 'is-current' : '') + '"><span>' + (index + 1) + '. ' + name +
          '</span><strong>' + (index < visible ? toHex(results[index]) : '等待计算') +
          '</strong></div>').join('') + '</div>' +
        '<p class="des-note">本轮第 4 步的输出作为下一轮输入；点击“下一段”可单独进入下一轮。</p>' +
        '<div class="aes-round-track">' + Array.from({ length: 8 }, (_, index) =>
          '<span class="' + (index + 2 === number ? 'is-current' : index + 2 < number ? 'is-done' : '') +
          '">' + (index + 2) + '</span>').join('') + '</div>';
    } else if (phase === 15) {
      const step = Math.min(2, Math.floor(fraction * 3));
      const within = step === 2 ? fraction * 3 - 2 : fraction * 3 - step;
      const visible = count(within, 16, .05, .9);
      const focus = visible - 1;
      const round = trace.rounds[9];
      const names = ['字节代换 SubBytes', '行移位 ShiftRows', '加轮密钥 AddRoundKey'];
      const before = [round.start, round.sub, round.shifted][step];
      const after = [round.sub, round.shifted, round.end][step];
      const row = focus % 4;
      const col = Math.floor(focus / 4);
      const source = step === 1 && focus >= 0 ? 4 * ((col + row) % 4) + row : focus;
      key += step + ':' + visible;
      html = '<p class="des-kicker">第 10 / 10 轮 · ' + names[step] + '</p>' +
        fact('本轮密钥 K₁₀', toHex(round.key)) +
        (step === 2
          ? matrixTriplet(before, round.key, after, visible, focus)
          : matrixPair(before, after, '这一步的输入', '这一步的输出 · ' + visible + ' / 16', visible, focus, source)) +
        (step === 2 && focus >= 0 ? fact('刚算出的字节',
          byte(before[focus]) + ' ⊕ ' + byte(round.key[focus]) + ' = ' + byte(after[focus])) : '') +
        '<p class="des-note">最后一轮只执行 SubBytes → ShiftRows → AddRoundKey；不执行 MixColumns。</p>';
    } else {
      const visible = count(fraction, 16, .15, .82);
      key += visible;
      html = '<p class="des-kicker">输出 · 按列读出</p>' +
        '<p class="aes-small">第 10 轮结束后的状态 · 已读出 ' + visible + ' / 16 字节</p>' +
        matrix(trace.ciphertext, 16, visible < 16 ? visible : -1) +
        fact('最终密文', visible === 16 ? sourceValues.cipher :
          toHex(trace.ciphertext.slice(0, visible)) + '···') +
        '<p class="des-note">按列依次读出矩阵，得到 16 字节密文。AES 的逆向操作可以用同一把密钥将其还原成明文。</p>';
    }
    if (boardFrame !== key) {
      board.innerHTML = html;
      boardFrame = key;
    }
  }
  function render() {
    const { phase, stage, fraction } = locate();
    if (activeStage !== phase) {
      activeStage = phase;
      boardFrame = '';
      $('.des-body').scrollTop = 0;
    }
    $('#aes-step-index').textContent = '动画 ' + String(phase + 1).padStart(2, '0') + ' / ' +
      String(stages.length).padStart(2, '0') + ' · ' + (mode === 'auto' ? '自动播放' : '手动逐段');
    $('#aes-step-title').textContent = stage.title;
    $('#aes-step-description').textContent = stage.description;
    renderBoard(phase, fraction);
    dialog.querySelectorAll('[data-aes-fact]').forEach((element) => {
      const thresholds = { m: [0,.18], k: [0,.5], initial: [1,.9], k1: [2,.9],
        sub: [3,.9], shift: [4,.9], mix: [5,.9], round1: [6,.9], cipher: [15,.98] };
      const [step, at] = thresholds[element.dataset.aesFact];
      element.classList.toggle('is-visible', phase > step || (phase === step && fraction >= at));
    });
    const finalStep = Math.min(2, Math.floor(fraction * 3));
    const currentFlow = phase === 15
      ? ['final-sub', 'final-shift', 'final-add'][finalStep] : stage.flow;
    const flowPositions = { input: 0, initial: 1, schedule: 2, sub: 3, shift: 4,
      mix: 5, add: 6, repeat: 14.99, 'final-sub': 15,
      'final-shift': 15 + 1 / 3, 'final-add': 15 + 2 / 3, cipher: 16 };
    dialog.querySelectorAll('[data-aes-flow], [data-aes-path]').forEach((element) => {
      const name = element.dataset.aesFlow || element.dataset.aesPath;
      const active = name === currentFlow;
      element.classList.toggle('is-active', active);
      element.classList.toggle('is-complete', !active && phase + fraction > flowPositions[name]);
    });
    $('[data-aes-round]').textContent = phase >= 7 && phase <= 14
      ? '当前：第 ' + (phase - 5) + ' 轮' : '第 2—9 轮';
    const flowDetail = phase >= 7 && phase <= 14
      ? '第 ' + (phase - 5) + ' 轮 · ' +
        ['准备输入', '字节代换', '行移位', '列混合', '加轮密钥'][count(fraction, 4, .12, .9)]
      : phase === 15 ? '第 10 轮 · ' + ['字节代换', '行移位', '加轮密钥'][Math.min(2, Math.floor(fraction * 3))]
        : stage.title;
    $('#aes-flow-current').textContent = '当前位置：' + flowDetail;
    $('#aes-time-now').textContent = clock(time);
    $('#aes-scrubber').value = String(Math.round(time / total * 1000));
    $('[data-aes-pause]').textContent = playing ? '暂停' : '继续';
    $('[data-aes-mode]').textContent = mode === 'auto' ? '自动播放' : '手动逐段';
    $('[data-aes-mode]').setAttribute('aria-label', '当前模式：' + (mode === 'auto' ? '自动播放' : '手动逐段') + '；点击切换');
    $('[data-aes-prev]').disabled = phase === 0;
    $('[data-aes-next]').disabled = phase === stages.length - 1;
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
      time = locate().stage.end - .005;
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
    $('#aes-time-total').textContent = clock(total);
    if (mode === 'auto' && !reducedMotion.matches) play(); else render();
  });
  $('[data-aes-close]').addEventListener('click', close);
  $('[data-aes-restart]').addEventListener('click', () => seek(0, true));
  $('[data-aes-pause]').addEventListener('click', () => { if (playing) { stop(); render(); } else play(); });
  $('[data-aes-prev]').addEventListener('click', () => seek(stages[Math.max(0, locate().phase - 1)].start, true));
  $('[data-aes-next]').addEventListener('click', () => seek(stages[Math.min(stages.length - 1, locate().phase + 1)].start, true));
  $('[data-aes-mode]').addEventListener('click', () => {
    mode = mode === 'auto' ? 'manual' : 'auto';
    if (mode === 'auto' && !playing) play(); else render();
  });
  $('#aes-speed').addEventListener('change', (event) => { speed = Number(event.target.value); });
  const scrubber = $('#aes-scrubber');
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
