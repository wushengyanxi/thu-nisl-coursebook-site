'use strict';

const BlockModesDemo = (() => {
  // Public teaching inputs, not application secrets. This reversible 8-bit
  // transform illustrates mode wiring; it is not AES or a secure block cipher.
  const key = 0b10100110;
  const iv = 0b11001010;
  const firstCounter = 0b00000001;
  const plaintext = [0b01010101];
  const bits = (value) => value.toString(2).padStart(8, '0');
  const xor = (left, right) => left ^ right;
  const rotateLeft = (value) => ((value << 1) | (value >>> 7)) & 255;
  const rotateRight = (value) => (value >>> 1) | ((value & 1) << 7);
  const encryptBlock = (value) => rotateLeft(value ^ key);
  const decryptBlock = (value) => rotateRight(value) ^ key;
  const incrementCounter = (counter) => (counter + 1) & 255;
  function trace(mode, messages = plaintext) {
    const width = 8;
    const encrypted = [];
    let previous = iv;
    let counter = firstCounter;
    for (let index = 0; index < messages.length; index += 1) {
      const m = messages[index];
      if (mode === 'ecb') {
        encrypted.push({ m, c: encryptBlock(m) });
      } else if (mode === 'cbc') {
        const mixed = xor(m, previous);
        const c = encryptBlock(mixed);
        encrypted.push({ m, previous, mixed, c });
        previous = c;
      } else if (mode === 'cfb') {
        const register = previous;
        const stream = encryptBlock(register);
        const c = xor(m, stream);
        encrypted.push({ m, c, register, stream, next: c });
        previous = c;
      } else if (mode === 'ctr') {
        const stream = encryptBlock(counter);
        const next = incrementCounter(counter);
        encrypted.push({ m, c: xor(m, stream), counter, stream, next });
        counter = next;
      } else {
        throw new Error('未知的分组密码模式');
      }
    }
    const decrypted = [];
    previous = iv;
    counter = firstCounter;
    for (let index = 0; index < messages.length; index += 1) {
      const c = encrypted[index].c;
      if (mode === 'ecb') {
        decrypted.push({ c, m: decryptBlock(c) });
      } else if (mode === 'cbc') {
        const mixed = decryptBlock(c);
        decrypted.push({ c, previous, mixed, m: xor(mixed, previous) });
        previous = c;
      } else if (mode === 'cfb') {
        const register = previous;
        const stream = encryptBlock(register);
        decrypted.push({ c, m: xor(c, stream), register, stream, next: c });
        previous = c;
      } else {
        const stream = encryptBlock(counter);
        const next = incrementCounter(counter);
        decrypted.push({ c, m: xor(c, stream), counter, stream, next });
        counter = next;
      }
    }
    return { width, messages, encrypted, decrypted };
  }
  return { key, iv, firstCounter, bits, encryptBlock, decryptBlock, trace };
})();

if (typeof module !== 'undefined') module.exports = BlockModesDemo;

if (typeof document !== 'undefined') (() => {
  const dialog = document.getElementById('modes-demo');
  const triggers = [...document.querySelectorAll('[data-modes-open]')];
  if (!dialog || !triggers.length) return;
  const $ = (selector) => dialog.querySelector(selector);
  const names = { ecb: 'ECB · 电子密码本', cbc: 'CBC · 密码分组链',
    cfb: 'CFB · 密文反馈', ctr: 'CTR · 计数器' };
  const descriptions = {
    ecb: '每块直接进入分组加密；块与块之间没有连线，解密使用 Dₖ。',
    cbc: '加密先异或上一密文，再将结果送入 E 方框；解密先让密文经过 D 方框，再异或上一密文。第一块用 IV 代替上一密文。',
    cfb: '本例采用整块反馈：8 位寄存器经 Eₖ 得到 8 位密钥流，再与明文或密文异或。反馈的是密文；解密也使用 Eₖ。',
    ctr: '递增计数器进入 Eₖ，输出作为密钥流；加密和解密都与同一密钥流异或。密文不参与计数器更新。',
  };
  const formulas = {
    ecb: '加密 Cᵢ = Eₖ(Pᵢ)；解密 Pᵢ = Dₖ(Cᵢ)。',
    cbc: 'C₀ = IV；加密 Cᵢ = Eₖ(Pᵢ ⊕ Cᵢ₋₁)；解密 Pᵢ = Dₖ(Cᵢ) ⊕ Cᵢ₋₁。',
    cfb: 'C₀ = IV；Zᵢ = Eₖ(Cᵢ₋₁)；加密 Cᵢ = Pᵢ ⊕ Zᵢ；解密 Pᵢ = Cᵢ ⊕ Zᵢ。',
    ctr: 'Zᵢ = Eₖ(Tᵢ)；加密 Cᵢ = Pᵢ ⊕ Zᵢ；解密 Pᵢ = Cᵢ ⊕ Zᵢ。',
  };
  const conditions = {
    ecb: 'ECB 无 IV。同一密钥下相同明文块产生相同密文块，会暴露重复结构。',
    cbc: '第一块使用 IV。本例固定 IV 便于手算；真实使用时 IV 必须不可预测，并保护其完整性。',
    cfb: '本教学例的分组长度与反馈长度均为 8 位。第一块使用 IV；真实使用时 IV 必须不可预测。',
    ctr: '本例计数器按 8 位二进制数递增。同一密钥下，所有消息的完整计数器块都不得重复。',
  };
  const stages = [
    { kind: 'intro', duration: 16 },
    { kind: 'encrypt', index: 0, duration: 20 },
    { kind: 'decrypt', index: 0, duration: 20 },
    { kind: 'summary', duration: 12 },
  ];
  let total = 0;
  stages.forEach((stage) => { stage.start = total; total += stage.duration; stage.end = total; });
  let selectedMode = 'ecb';
  let values = BlockModesDemo.trace(selectedMode);
  let time = 0;
  let speed = 1;
  let mode = 'auto';
  let playing = false;
  let frame = null;
  let lastStamp = 0;
  let shownStage = -1;
  let shownCount = -1;
  let scrubWasPlaying = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const bits = BlockModesDemo.bits;
  const sub = (number) => '₀₁₂₃₄₅₆₇₈₉'[number];
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const clock = (seconds) => String(Math.floor(seconds / 60)).padStart(2, '0') + ':' +
    String(Math.floor(seconds % 60)).padStart(2, '0');
  function locate() {
    const found = stages.findIndex((stage) => time < stage.end);
    const phase = found < 0 ? stages.length - 1 : found;
    return { phase, stage: stages[phase], fraction: clamp((time - stages[phase].start) / stages[phase].duration) };
  }
  const register = (x, y, name, part, lane = '', labelSide = 'above', tone = '') =>
    '<g class="modes-register' + (tone ? ' modes-' + tone : name.startsWith('密文') || name.startsWith('C') ? ' modes-cipher' : '') +
    '" data-part="' + part + '" data-label="' + name + '"' + (lane === '' ? '' : ' data-lane="' + lane + '"') +
    '><text class="modes-reg-label modes-label-' + labelSide + '" x="' +
    (labelSide === 'left' ? x - 8 : labelSide === 'right' ? x + 144 : x + 68) +
    '" y="' + (labelSide === 'left' || labelSide === 'right' ? y + 15 : y - 7) + '">' + name + '</text>' +
    Array.from({ length: 8 }, (_, n) => {
      const left = x + n * 17;
      return '<rect x="' + left + '" y="' + y + '" width="17" height="22"></rect>' +
        '<text class="modes-bit" x="' + (left + 8.5) + '" y="' + (y + 15) + '" data-bit="' + n + '"></text>';
    }).join('') + '</g>';
  const gate = (x, y, name, part, lane = '') => '<g class="modes-gate" data-part="' + part + '"' +
    (lane === '' ? '' : ' data-lane="' + lane + '"') + '><rect x="' + x + '" y="' + y +
    '" width="36" height="29"></rect><text x="' + (x + 18) + '" y="' + (y + 19) + '">' + name + '</text></g>';
  const xorNode = (x, y) => '<g class="modes-xor" data-part="xor"><circle cx="' + x +
    '" cy="' + y + '" r="16"></circle><text x="' + x + '" y="' + (y + 5) + '">⊕</text></g>';
  const wire = (path, part, marker, lane = '') => '<path data-part="' + part + '"' +
    (lane === '' ? '' : ' data-lane="' + lane + '"') + ' d="' + path +
    '" marker-end="url(#' + marker + ')"></path>';
  const label = (x, y, value) => '<text class="modes-side-label" x="' + x + '" y="' + y + '">' + value + '</text>';
  const stepMark = (x, y, number, part) => '<g class="modes-step-mark" data-part="' + part + '"><circle cx="' + x +
    '" cy="' + y + '" r="10"></circle><text x="' + x + '" y="' + (y + 4) + '">' + number + '</text></g>';
  function diagram(modeName, direction, index = 0) {
    const dec = direction === 'decrypt';
    const i = sub(index + 1);
    const previous = index === 0 ? 'IV' : 'C' + sub(index);
    const marker = 'modes-arrow-' + modeName + '-' + direction;
    let pieces = '';
    const add = (part) => { pieces += part; };
    if (modeName === 'ecb') {
      add(register(152, 22, (dec ? 'C' : 'P') + i, 'input'));
      add(gate(202, 106, dec ? 'D' : 'E', 'block'));
      add(register(152, 180, (dec ? 'P' : 'C') + i, 'result', '', 'left'));
      add(wire('M220 44 V106', 'block', marker));
      add(wire('M220 135 V180', 'result', marker));
      add(label(160, 125, 'K'));
      add(wire('M170 120 H202', 'block', marker));
      add(label(220, 240, '本例只处理一块 8 位数据，无 IV 和反馈'));
    } else if (modeName === 'cbc') {
      if (!dec) {
        add(register(152, 20, previous, 'previous'));
        add(xorNode(220, 89));
        add(register(152, 129, 'P' + i + ' ⊕ ' + previous, 'xor', '', 'left', 'dark'));
        add(gate(202, 177, 'E', 'block'));
        add(wire('M220 42 V73', 'previous', marker));
        add(label(78, 94, 'P' + i));
        add(wire('M95 89 H204', 'input', marker));
        add(wire('M220 105 V129', 'xor', marker));
        add(wire('M220 151 V177', 'block', marker));
        add(label(158, 196, 'K'));
        add(wire('M169 191 H202', 'block', marker));
        add(label(327, 213, 'C' + i));
        add(wire('M238 191 H390', 'result', marker));
        add(wire('M361 191 V31 H288', 'feedback', marker));
        add(label(395, 90, 'C' + i + ' → 下一块的'));
        add(label(395, 104, '上一密文'));
      } else {
        add(register(152, 27, previous, 'previous'));
        add(xorNode(220, 93));
        add(register(152, 135, 'Dₖ(C' + i + ')', 'block', '', 'right', 'dark'));
        add(gate(202, 184, 'D', 'block'));
        add(wire('M220 49 V77', 'previous', marker));
        add(wire('M220 135 V109', 'xor', marker));
        add(wire('M220 184 V157', 'block', marker));
        add(label(326, 112, 'P' + i));
        add(wire('M236 93 H389', 'result', marker));
        add(label(73, 217, 'C' + i));
        add(wire('M94 198 H202', 'input', marker));
        add('<circle class="modes-junction" data-part="feedback" cx="116" cy="198" r="2.5"></circle>');
        add(label(273, 204, 'K'));
        add(wire('M266 198 H238', 'block', marker));
        add(wire('M116 198 V8 H370 V38 H288', 'feedback', marker));
        add(label(63, 96, 'C' + i + ' → 下一块的'));
        add(label(63, 110, '上一密文'));
      }
    } else if (modeName === 'cfb') {
      add(register(152, 20, '寄存器 ' + previous, 'register'));
      add(gate(202, 72, 'E', 'block'));
      add(register(152, 128, 'Z' + i + ' = Eₖ(' + previous + ')', 'stream', '', dec ? 'right' : 'left', 'dark'));
      add(xorNode(220, 189));
      add(wire('M220 42 V72', 'block', marker));
      add(label(158, 91, 'K'));
      add(wire('M169 86 H202', 'block', marker));
      add(wire('M220 101 V128', 'stream', marker));
      add(wire('M220 150 V173', 'xor', marker));
      add(label(80, 208, (dec ? 'C' : 'P') + i));
      add(wire('M96 189 H204', 'input', marker));
      add(label(331, 208, (dec ? 'P' : 'C') + i));
      add(wire('M236 189 H389', 'result', marker));
      add(wire(dec ? 'M116 189 V31 H152' : 'M359 189 V31 H288', 'feedback', marker));
      add('<circle class="modes-junction" data-part="feedback" cx="' + (dec ? 116 : 359) + '" cy="189" r="2.5"></circle>');
      add(label(dec ? 63 : 395, 91, 'C' + i + ' → 下一块'));
      add(label(dec ? 63 : 395, 105, '寄存器'));
    } else {
      add(register(152, 20, '计数器 T' + i, 'counter'));
      add(gate(202, 74, 'E', 'block'));
      add(register(152, 132, 'Z' + i + ' = Eₖ(T' + i + ')', 'stream', '', 'left', 'dark'));
      add(xorNode(220, 190));
      add(wire('M220 42 V74', 'block', marker));
      add(label(157, 93, 'K'));
      add(wire('M169 88 H202', 'block', marker));
      add(wire('M220 103 V132', 'stream', marker));
      add(wire('M220 154 V174', 'xor', marker));
      add(label(80, 209, (dec ? 'C' : 'P') + i));
      add(wire('M96 190 H204', 'input', marker));
      add(label(332, 209, (dec ? 'P' : 'C') + i));
      add(wire('M236 190 H389', 'result', marker));
      add(gate(350, 18, '+1', 'advance'));
      add(wire('M288 31 H350', 'advance', marker));
      add(label(411, 17, 'T' + sub(index + 2)));
      add(wire('M386 32 H423', 'advance', marker));
    }
    if (modeName === 'cbc') {
      add(stepMark(317, dec ? 60 : 11, 1, 'previous'));
      add(stepMark(dec ? 317 : 267, dec ? 178 : 88, 2, dec ? 'block' : 'xor'));
      add(stepMark(dec ? 267 : 317, dec ? 116 : 166, 3, dec ? 'xor' : 'block'));
      add(stepMark(dec ? 86 : 390, dec ? 148 : 136, 4, 'feedback'));
    } else if (modeName === 'cfb') {
      add(stepMark(317, 11, 1, 'register'));
      add(stepMark(263, 78, 2, 'block'));
      add(stepMark(267, 216, 3, 'xor'));
      add(stepMark(dec ? 86 : 391, 136, 4, 'feedback'));
    } else if (modeName === 'ctr') {
      add(stepMark(317, 11, 1, 'counter'));
      add(stepMark(263, 80, 2, 'block'));
      add(stepMark(267, 217, 3, 'xor'));
      add(stepMark(415, 69, 4, 'advance'));
    }
    return '<svg viewBox="0 0 440 250" role="img" aria-label="' + names[modeName] +
      (dec ? '解密' : '加密') + '线路图"><defs><marker id="' + marker +
      '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z"></path></marker></defs>' + pieces + '</svg>';
  }
  const row = (part, title, equation) => ({ part, title, equation });
  const xorEquation = (left, right, output) => bits(left) + ' ⊕ ' + bits(right) + ' = ' + bits(output);
  const blockEquation = (input, output, dec = false) => dec
    ? bits(input) + ' 循环右移 1 位 → ' + bits(output ^ BlockModesDemo.key) + '\n' +
      xorEquation(output ^ BlockModesDemo.key, BlockModesDemo.key, output)
    : xorEquation(input, BlockModesDemo.key, input ^ BlockModesDemo.key) + '\n循环左移 1 位 → ' + bits(output);
  function rowsFor(modeName, direction, index) {
    const current = values[direction === 'encrypt' ? 'encrypted' : 'decrypted'][index];
    const i = sub(index + 1);
    const dec = direction === 'decrypt';
    const previous = index === 0 ? 'IV' : 'C' + sub(index);
    if (modeName === 'ecb') {
      return [
        row('input', '读取' + (dec ? '密文 C' : '明文 P') + i, bits(dec ? current.c : current.m)),
        row('block', dec ? '方框 Dₖ(C' + i + ')：执行教学逆变换' : '方框 Eₖ(P' + i + ')：执行教学变换',
          blockEquation(dec ? current.c : current.m, dec ? current.m : current.c, dec)),
        row('result', (dec ? '还原明文 P' : '得到密文 C') + i, bits(dec ? current.m : current.c)),
      ];
    }
    if (modeName === 'cbc') {
      return dec ? [
        row('previous', '准备本块使用的 ' + previous, bits(current.previous)),
        row('input', '读取密文 C' + i, bits(current.c)),
        row('block', '先经过 Dₖ(C' + i + ')：教学逆变换', blockEquation(current.c, current.mixed, true)),
        row('xor', '再与 ' + previous + ' 异或，得到 P' + i, xorEquation(current.mixed, current.previous, current.m)),
        row('result', '还原明文 P' + i, bits(current.m)),
        row('feedback', '若继续处理下一块：保存收到的 C' + i, bits(current.c)),
      ] : [
        row('previous', '准备本块使用的 ' + previous, bits(current.previous)),
        row('input', '读取明文 P' + i, bits(current.m)),
        row('xor', '先计算 P' + i + ' ⊕ ' + previous, xorEquation(current.m, current.previous, current.mixed)),
        row('block', '将异或结果送入 Eₖ：教学变换', blockEquation(current.mixed, current.c)),
        row('result', '得到密文 C' + i, bits(current.c)),
        row('feedback', '若继续处理下一块：保存 C' + i, bits(current.c)),
      ];
    }
    if (modeName === 'cfb') {
      return [
        row('register', '输入寄存器：' + previous, bits(current.register)),
        row('block', 'Eₖ(' + previous + ')：教学变换；收发双方都用 Eₖ', blockEquation(current.register, current.stream)),
        row('stream', '8 位输出作为密钥流 Z' + i, bits(current.stream)),
        row('input', '读取' + (dec ? '密文 C' : '明文 P') + i, bits(dec ? current.c : current.m)),
        row('xor', (dec ? 'C' : 'P') + i + ' ⊕ Z' + i,
          xorEquation(dec ? current.c : current.m, current.stream, dec ? current.m : current.c)),
        row('result', (dec ? '还原明文 P' : '得到密文 C') + i, bits(dec ? current.m : current.c)),
        row('feedback', '若继续处理下一块：用 8 位密文 C' + i + ' 更新输入寄存器', bits(current.c)),
      ];
    }
    return [
      row('counter', '读取本块计数器 T' + i, bits(current.counter)),
      row('block', 'Eₖ(T' + i + ')：教学变换；收发双方都用 Eₖ', blockEquation(current.counter, current.stream)),
      row('stream', '8 位输出作为密钥流 Z' + i, bits(current.stream)),
      row('input', '读取' + (dec ? '密文 C' : '明文 P') + i, bits(dec ? current.c : current.m)),
      row('xor', (dec ? 'C' : 'P') + i + ' ⊕ Z' + i,
        xorEquation(dec ? current.c : current.m, current.stream, dec ? current.m : current.c)),
      row('result', (dec ? '还原明文 P' : '得到密文 C') + i, bits(dec ? current.m : current.c)),
      row('advance', '若继续处理下一块：计数器加 1',
        bits(current.counter) + ' + 00000001 = ' + bits(current.next)),
    ];
  }
  function fillRegisters(phase, stage, visible, rows) {
    const parts = new Set(rows.slice(0, visible).map((item) => item.part));
    dialog.querySelectorAll('.modes-register').forEach((element) => {
      const direction = element.closest('[data-modes-branch]').dataset.modesBranch;
      const lane = element.getAttribute('data-lane');
      const index = lane === null ? (stage.index ?? 0) : Number(lane);
      const current = values[direction === 'encrypt' ? 'encrypted' : 'decrypted'][index];
      const active = direction === stage.kind && (lane === null || index === stage.index);
      const complete = stage.kind === 'summary' || (direction === 'encrypt' && stage.kind === 'decrypt') ||
        (direction === stage.kind && lane !== null && index < stage.index);
      const part = element.dataset.part;
      const initial = ['previous', 'register', 'counter'].includes(part);
      let known = complete || (active && parts.has(part)) ||
        (initial && (phase > 0 || visible >= 2)) ||
        (selectedMode === 'ecb' && direction === 'encrypt' && part === 'input' && visible > 0);
      let value = { previous: current.previous, register: current.register, counter: current.counter,
        stream: current.stream, xor: current.mixed, block: current.mixed,
        input: direction === 'encrypt' ? current.m : current.c,
        result: direction === 'encrypt' ? current.c : current.m }[part];
      const feedback = (part === 'previous' || part === 'register') && (complete || (active && parts.has('feedback')));
      let name = element.dataset.label;
      if (feedback) {
        value = current.c;
        name = '下一块输入 C' + sub(index + 1);
        known = true;
      }
      element.querySelector('.modes-reg-label').textContent = name;
      element.querySelectorAll('[data-bit]').forEach((cell, offset) => {
        cell.textContent = known && value !== undefined ? bits(value)[offset] : '';
      });
    });
  }
  function render() {
    const { phase, stage, fraction } = locate();
    const title = phase === 0 ? '先看这一块 8 位明文和两条线路' : stage.kind === 'summary' ? '核对：还原这一块 8 位明文'
      : (stage.kind === 'encrypt' ? '加密' : '解密') + '这一块 8 位数据';
    $('#modes-step-index').textContent = names[selectedMode] + ' · 动画 ' + String(phase + 1).padStart(2, '0') +
      ' / 04 · ' + (mode === 'auto' ? '自动播放' : '手动逐段');
    $('#modes-step-title').textContent = title;
    $('#modes-step-description').textContent = descriptions[selectedMode];
    $('#modes-formula').textContent = formulas[selectedMode];
    $('#modes-fixed-key').textContent = bits(BlockModesDemo.key);
    $('#modes-fixed-initial').hidden = selectedMode === 'ecb';
    $('#modes-fixed-initial').textContent = selectedMode === 'ctr'
      ? 'T₁ = ' + bits(BlockModesDemo.firstCounter) : 'IV = ' + bits(BlockModesDemo.iv);
    $('#modes-condition').textContent = conditions[selectedMode];
    $('#modes-fixed-decrypt').hidden = selectedMode === 'cfb' || selectedMode === 'ctr';
    let rows = [];
    let intro = '';
    let note = '';
    let branch = '';
    if (phase === 0) {
      rows = [
        row('', '本例只有一块明文 P₁，共 8 位', 'P₁ = ' + bits(values.messages[0])),
        ...(selectedMode === 'ecb' ? [] : [row('', selectedMode === 'ctr' ? '首个计数器 T₁' : '初始化向量 IV',
          bits(selectedMode === 'ctr' ? BlockModesDemo.firstCounter : BlockModesDemo.iv))]),
        row('', '方框 Eₖ 内的教学变换', '输入与 K 异或 → 循环左移 1 位（最左位移到最右端）'),
        row('', selectedMode === 'ecb' || selectedMode === 'cbc' ? '方框 Dₖ 内的教学逆变换' : '解密也使用 Eₖ',
          selectedMode === 'ecb' || selectedMode === 'cbc' ? '循环右移 1 位（最右位移到最左端）→ 与 K 异或'
            : '收发双方重建相同的 Zᵢ，再通过 Cᵢ ⊕ Zᵢ 恢复 Pᵢ'),
      ];
      intro = '只加密、解密这一块明文，观察它经过哪些方框与异或节点。Pᵢ、Cᵢ 分别表示第 i 块明文、密文；⊕ 表示逐位异或，相同为 0，不同为 1。';
      note = '每个格子只放一位 0 或 1；从左到右读取，共 8 位。E/D 内使用可逆教学变换，不是 AES，也不具备真实密码的安全性。';
    } else if (stage.kind === 'summary') {
      rows = values.encrypted.map((item, index) => row('', '第 ' + (index + 1) + ' 块：原明文、密文、解密结果',
        'P₁ = ' + bits(item.m) + '\nC₁ = ' + bits(item.c) + '\nP₁ = ' + bits(values.decrypted[index].m)));
      intro = '对照最初的 01010101：解密后的 8 个比特逐位相同。本例到此结束，不再计算第二块。';
      note = selectedMode === 'ecb' ? 'ECB 直接调用 Eₖ 加密、Dₖ 解密，不使用 IV，也没有反馈。'
        : selectedMode === 'cbc' ? 'CBC 加密先异或前一密文，再调用 Eₖ；解密先调用 Dₖ，再异或前一密文。第一块使用 IV。'
          : selectedMode === 'cfb' ? 'CFB 的反馈对象始终是密文 Cᵢ；加密和解密都调用 Eₖ，均不调用 Dₖ。'
            : 'CTR 不反馈密文。计数器和密钥流可预先生成，各分组可以并行处理；逐块播放只用于展示计算顺序。';
    } else {
      rows = rowsFor(selectedMode, stage.kind, stage.index);
      branch = stage.kind;
      intro = '沿箭头逐步计算这一块；每个数据都是 8 位二进制数。方框内的教学变换也列出每一步，便于手算核对。';
      note = selectedMode === 'ecb' ? '加密与解密使用同一个 K；Dₖ 撤销 Eₖ 的两步操作，恢复原来的 8 位明文。'
        : selectedMode === 'cbc' ? '本块完成异或后才更新上方保存的密文；解密时保存收到的 Cᵢ，供下一块使用。'
          : selectedMode === 'cfb' ? '用当前密文 Cᵢ 更新上方输入寄存器；下方 Zᵢ 是 Eₖ 输出，不参与反馈。'
            : '本块使用 Tᵢ；+1 支路生成的是下一块的 Tᵢ₊₁。递增不依赖明文或密文，可以提前完成。';
    }
    const visible = stage.kind === 'summary' ? rows.length : Math.ceil(clamp(fraction / .85) * rows.length);
    const renderKey = selectedMode + ':' + phase + ':' + visible;
    if (shownStage !== phase) {
      $('.des-body').scrollTop = 0;
      const diagramIndex = stage.index ?? 0;
      $('#modes-encrypt-diagram').innerHTML = diagram(selectedMode, 'encrypt', diagramIndex);
      $('#modes-decrypt-diagram').innerHTML = diagram(selectedMode, 'decrypt', diagramIndex);
      shownStage = phase;
    }
    if (shownCount !== renderKey) {
      $('#modes-calc-rows').innerHTML = rows.slice(0, visible).map((item, index) =>
        '<div data-row-part="' + item.part + '" class="modes-calc-row is-visible ' + (index === visible - 1 ? 'is-current' : '') +
        '"><span>' + item.title + '</span><strong>' + item.equation + '</strong></div>').join('');
      fillRegisters(phase, stage, visible, rows);
      shownCount = renderKey;
    }
    $('#modes-calc-intro').textContent = intro;
    $('#modes-calc-note').textContent = note;
    $('#modes-current-block').textContent = phase === 0 ? '已有条件'
      : stage.kind === 'summary' ? '核对结果' : (branch === 'encrypt' ? '加密' : '解密') + ' · 仅 1 块';
    dialog.querySelectorAll('[data-modes-branch]').forEach((figure) => {
      figure.classList.toggle('is-active', figure.dataset.modesBranch === branch);
    });
    const currentPart = visible ? rows[visible - 1].part : '';
    dialog.querySelectorAll('.modes-diagram [data-part]').forEach((element) => {
      const figure = element.closest('[data-modes-branch]');
      const lane = element.getAttribute('data-lane');
      const feedbackTarget = element.classList.contains('modes-register') &&
        ['previous', 'register'].includes(element.dataset.part) && currentPart === 'feedback';
      element.classList.toggle('is-active', branch && figure.dataset.modesBranch === branch &&
        (element.dataset.part === currentPart || feedbackTarget) && (lane === null || Number(lane) === stage.index));
    });
    dialog.classList.toggle('is-playing', playing);
    $('#modes-time-now').textContent = clock(time);
    $('#modes-scrubber').value = String(Math.round(time / total * 1000));
    $('[data-modes-pause]').textContent = playing ? '暂停' : '继续';
    $('[data-modes-mode]').textContent = mode === 'auto' ? '自动播放' : '手动逐段';
    $('[data-modes-mode]').setAttribute('aria-label', '当前模式：' + (mode === 'auto' ? '自动播放' : '手动逐段') + '；点击切换');
    $('[data-modes-prev]').disabled = phase === 0;
    $('[data-modes-next]').disabled = phase === stages.length - 1;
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
  triggers.forEach((trigger) => trigger.addEventListener('click', () => {
    selectedMode = trigger.dataset.modesOpen;
    values = BlockModesDemo.trace(selectedMode);
    $('#modes-demo-title').textContent = names[selectedMode] + ' · 加密与解密';
    shownCount = -1;
    shownStage = -1;
    time = 0;
    dialog.showModal();
    document.body.classList.add('des-demo-open');
    $('#modes-time-total').textContent = clock(total);
    if (mode === 'auto' && !reducedMotion.matches) play(); else render();
  }));
  $('[data-modes-close]').addEventListener('click', close);
  $('[data-modes-restart]').addEventListener('click', () => seek(0, true));
  $('[data-modes-pause]').addEventListener('click', () => { if (playing) { stop(); render(); } else play(); });
  $('[data-modes-prev]').addEventListener('click', () => seek(stages[Math.max(0, locate().phase - 1)].start, true));
  $('[data-modes-next]').addEventListener('click', () => seek(stages[Math.min(stages.length - 1, locate().phase + 1)].start, true));
  $('[data-modes-mode]').addEventListener('click', () => {
    mode = mode === 'auto' ? 'manual' : 'auto';
    if (mode === 'auto' && !playing) play(); else render();
  });
  $('#modes-speed').addEventListener('change', (event) => { speed = Number(event.target.value); });
  const scrubber = $('#modes-scrubber');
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
  });
})();
