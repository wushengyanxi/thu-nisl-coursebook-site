'use strict';

(() => {
  const trigger = document.querySelector('[data-rsa-open]');
  const dialog = document.getElementById('rsa-demo');
  if (!trigger || !dialog) return;

  const message = '清华大学';
  const p = 61;
  const q = 53;
  const n = p * q;
  const phi = (p - 1) * (q - 1);
  const e = 17;
  const d = 2753;
  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const $ = (selector) => dialog.querySelector(selector);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const clamp = (value) => Math.max(0, Math.min(1, value));
  const ease = (value) => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };
  const mix = (from, to, progress) => from + (to - from) * progress;

  function modPow(base, exponent, modulus) {
    let result = 1;
    let factor = base % modulus;
    let remaining = exponent;
    while (remaining > 0) {
      if (remaining % 2) result = (result * factor) % modulus;
      factor = (factor * factor) % modulus;
      remaining = Math.floor(remaining / 2);
    }
    return result;
  }

  function squareTrace(base, exponent) {
    const squares = [];
    let residue = base % n;
    for (let power = 1; power <= exponent; power *= 2) {
      squares.push({ power, residue, selected: Boolean(exponent & power) });
      residue = (residue * residue) % n;
    }
    return squares;
  }

  const letters = [...message].map((character) => {
    const bytes = [...encoder.encode(character)];
    const cipher = bytes.map((value) => modPow(value, e, n));
    const restored = cipher.map((value) => modPow(value, d, n));
    return { character, bytes, cipher, restored };
  });
  const roundTrip = decoder.decode(new Uint8Array(letters.flatMap((item) => item.restored)));
  if (roundTrip !== message || (e * d) % phi !== 1) return;

  const segments = [
    { key: 'primes', duration: 10, title: '先选两个质数，再算模数 n', description: '观察右侧的每一步；算出的 p、q、n 会依次记到左侧。' },
    { key: 'totient', duration: 10, title: '用 p、q 计算 R = φ(n)', description: '右侧继续算 p − 1 与 q − 1，再把 R 的结果记到左侧。' },
    { key: 'exponentChoice', duration: 12, title: '检验候选公钥指数 e', description: '公钥指数要与 R = 3120 互质；依次检验本例选定的三个候选值。' },
    { key: 'privateInverse', duration: 14, title: '计算私钥指数 d', description: 'd 是 e 在模 R 下的乘法逆元；写出条件，再验证本例采用的数。' },
    { key: 'encode', duration: 8, title: '把“清华大学”变成 RSA 可处理的整数', description: '每个汉字按 UTF-8 编成三个字节；12 个字节依次落入明文位置。' },
    { key: 'encrypt', duration: 20, title: '明文字节穿过公钥加密区', description: 'm 是明文的 UTF-8 字节；公钥对每个 m 计算 c = m^17 mod 3233，得到密文整数 c。' },
    { key: 'transmit', duration: 6, title: '只把密文送到接收端', description: '12 个密文整数沿网络路径移动；私钥始终留在接收端。' },
    { key: 'decrypt', duration: 20, title: '密文穿过私钥解密区', description: 'c 是收到的密文整数；私钥对每个 c 计算 m = c^2753 mod 3233，恢复明文字节 m。' },
    { key: 'decode', duration: 8, title: '重新解码，读出“清华大学”', description: '解密得到的字节逐个聚拢；UTF-8 解码后，最终明文与最初完全一致。' },
  ];
  const keyStageCount = 4;
  let total = 0;
  segments.forEach((segment) => {
    segment.start = total;
    total += segment.duration;
  });

  const animation = $('#rsa-animation');
  const keyScene = $('#rsa-key-scene');
  const messageScene = $('#rsa-message-scene');
  const keyLedgerRows = Object.fromEntries([...dialog.querySelectorAll('[data-key-ledger]')].map((row) => [row.dataset.keyLedger, row]));
  const keyLedgerResult = $('#rsa-key-ledger-result');
  const keyFlowNodes = [...dialog.querySelectorAll('[data-rsa-key-flow]')];
  const keyWork = $('.rsa-key-work');
  const keyWorkKicker = $('#rsa-key-work-kicker');
  const keyWorkTitle = $('#rsa-key-work-title');
  const keyWorkLead = $('#rsa-key-work-lead');
  const keyWorkLines = $('#rsa-key-work-lines');
  const keyWorkConclusion = $('#rsa-key-work-conclusion');
  const byteLayer = $('#rsa-byte-layer');
  const topTrack = $('#rsa-letter-track-top');
  const bottomTrack = $('#rsa-letter-track-bottom');
  const floatingFormula = $('#rsa-floating-formula');
  const packet = $('#rsa-packet');
  const mathTitle = $('#rsa-math-title');
  const mathContent = $('#rsa-math-content');
  const scrubber = $('#rsa-scrubber');
  const modeButton = $('[data-rsa-mode]');
  const pauseButton = $('[data-rsa-pause]');
  const speedSelect = $('#rsa-speed');
  const previousButton = $('[data-rsa-prev]');
  const nextButton = $('[data-rsa-next]');
  const cipherHeading = $('#rsa-cipher-heading');
  const restoredHeading = $('#rsa-restored-heading');

  const rows = (selector, labels) => {
    $(selector).innerHTML = labels.map((label) =>
      `<div class="rsa-byte-placeholder-row"><span>${label}</span><i></i><i></i><i></i></div>`).join('');
  };
  rows('#rsa-plain-placeholders', letters.map((item) => item.character));
  rows('#rsa-cipher-placeholders', letters.map((_, index) => String(index + 1)));
  rows('#rsa-receiver-placeholders', letters.map((_, index) => String(index + 1)));
  rows('#rsa-restored-placeholders', letters.map((_, index) => String(index + 1)));
  const restoredRowLabels = [...dialog.querySelectorAll('#rsa-restored-placeholders .rsa-byte-placeholder-row span')];
  const decodedLetters = [...dialog.querySelectorAll('#rsa-restored-placeholders .rsa-byte-placeholder-row')].map((row, index) => {
    const letter = document.createElement('b');
    letter.className = 'rsa-decoded-letter';
    letter.textContent = letters[index].character;
    row.append(letter);
    return letter;
  });

  const chips = letters.flatMap((item, letterIndex) => item.bytes.map((value, byteIndex) => {
    const upper = document.createElement('span');
    const lower = document.createElement('span');
    upper.className = 'rsa-byte-chip';
    lower.className = 'rsa-byte-chip';
    upper.textContent = String(value);
    lower.textContent = String(item.cipher[byteIndex]);
    byteLayer.append(upper, lower);
    return { upper, lower, letterIndex, byteIndex, plain: value, cipher: item.cipher[byteIndex] };
  }));

  let time = 0;
  let playing = false;
  let mode = 'auto';
  let speed = 1;
  let frame = null;
  let lastStamp = 0;
  let scrubActive = false;
  let scrubWasPlaying = false;
  let closingTimer = null;
  let metaKey = '';
  let formulaText = '';
  let canvasWidth = 1;
  let canvasHeight = 1;

  function measure() {
    canvasWidth = animation.clientWidth || 1;
    canvasHeight = animation.clientHeight || 1;
    if (dialog.open) render();
  }
  new ResizeObserver(measure).observe(animation);

  const keyGroups = {
    primes: {
      kicker: '第 1 步 · 从质数到模数',
      title: '任选两个不同的质数',
      lead: '质数只能被 1 和自身整除。教学演示选 61 和 53；真实 RSA 使用足够大的随机质数。',
      lines: [
        [0.6, '选取 p = 61'],
        [2.0, '选取 q = 53'],
        [3.7, '模数公式：n = p × q'],
        [5.4, '代入：n = 61 × 53'],
        [6.7, '算得 n = 3233'],
      ],
      conclusionAt: 8.0,
      conclusion: '把 p、q、n 依次记到左侧。后续加密与解密都要使用模数 n。',
      duration: 10,
    },
    totient: {
      kicker: '第 2 步 · 计算欧拉函数',
      title: '用 p 和 q 算出 R = φ(n)',
      lead: '令 R = φ(n)。n 是两个不同质数的乘积时，R 可以用下面的公式计算。',
      lines: [
        [0.8, 'φ(n) = (p − 1)(q − 1)'],
        [2.4, 'p − 1 = 61 − 1 = 60'],
        [4.0, 'q − 1 = 53 − 1 = 52'],
        [6.0, 'R = φ(n) = 60 × 52 = 3120'],
      ],
      conclusionAt: 7.9,
      conclusion: '得到 R = 3120，记到左侧。接下来用它检验 e，并求 d。',
      duration: 10,
    },
    exponentChoice: {
      kicker: '第 3 步 · 确定公钥指数',
      title: '逐个检验候选值 3、5、17',
      lead: '公钥是 (n, e)。e 要与 R = 3120 互质，也就是它们的最大公因数必须是 1。',
      lines: [
        [1.0, '候选 e = 3：最大公因数是 3 → 不可用'],
        [3.2, '候选 e = 5：最大公因数是 5 → 不可用'],
        [5.5, '候选 e = 17：最大公因数是 1 → 互质，可用'],
      ],
      conclusionAt: 8.4,
      conclusion: '本例取 e = 17，公钥 (n, e) = (3233, 17)。这些是示例候选值，并非按大小穷举。',
      duration: 12,
    },
    privateInverse: {
      kicker: '第 4 步 · 计算模逆元',
      title: '计算私钥指数 d',
      lead: '已选 e = 17，R = 3120。d 是 e 在模 R 下的乘法逆元，满足下面的公式。',
      lines: [
        [1.1, 'e × d ≡ 1 (mod R)'],
        [2.9, '代入本例：17 × d ≡ 1 (mod 3120)'],
        [5.1, '意思是：找一个 d，使 17 × d 除以 3120 后余 1'],
        [7.5, '2753 是一个符合条件的数：17 × 2753 = 46801'],
        [9.8, '46801 = 3120 × 15 + 1，余数确实是 1'],
      ],
      conclusionAt: 11.5,
      conclusion: '因此本例取 d = 2753，私钥 (n, d) = (3233, 2753)。',
      duration: 14,
    },
  };
  let keyGroupName = '';
  let keyLineElements = [];

  function renderKeyFlow(phase) {
    const names = ['primes', 'totient', 'exponentChoice', 'privateInverse', 'complete'];
    const active = phase < keyStageCount ? names[phase] : 'complete';
    keyFlowNodes.forEach((node) => {
      const position = names.indexOf(node.dataset.rsaKeyFlow);
      node.classList.toggle('is-active', node.dataset.rsaKeyFlow === active);
      node.classList.toggle('is-complete', position < names.indexOf(active));
    });
    const captions = ['选择质数 p、q', '计算 φ(n)', '确定公钥指数 e', '求私钥指数 d', '密钥对已经生成'];
    $('#rsa-key-flow-caption').textContent = '当前：' + captions[names.indexOf(active)];
    $('#rsa-key-flow-current').textContent = phase < keyStageCount
      ? 'p、q 只用于生成密钥；公开的是 n、e，d 必须保密。'
      : '密钥生成完成：发送方使用公钥 (n, e)，接收方保留私钥 d。';
  }

  function reveal(element, amount, distance = 28) {
    element.style.opacity = amount.toFixed(3);
    element.style.transform = `translate3d(${((1 - amount) * distance).toFixed(1)}px,0,0)`;
  }

  function renderKeys(phase, local) {
    const keyPhase = Math.min(phase, 3);
    const groupName = segments[keyPhase].key;
    const group = keyGroups[groupName];
    const groupLocal = phase >= 4 ? group.duration : local;
    keyScene.classList.toggle('is-ledger-open', phase > 0 || local >= 7);
    if (groupName !== keyGroupName) {
      keyGroupName = groupName;
      keyWorkKicker.textContent = group.kicker;
      keyWorkTitle.textContent = group.title;
      keyWorkLead.textContent = group.lead;
      keyWorkConclusion.textContent = group.conclusion;
      keyWorkLines.replaceChildren(...group.lines.map(([, content]) => {
        const line = document.createElement('div');
        line.className = 'rsa-key-work-line';
        line.textContent = content;
        return line;
      }));
      keyLineElements = [...keyWorkLines.children];
    }
    const arrival = ease(groupLocal / .55);
    keyWork.style.opacity = arrival.toFixed(3);
    let currentLine = -1;
    keyLineElements.forEach((line, index) => {
      const amount = ease((groupLocal - group.lines[index][0]) / .65);
      reveal(line, amount, 24);
      line.classList.toggle('is-visible', amount > .01);
      if (amount > .4) currentLine = index;
    });
    keyLineElements.forEach((line, index) => line.classList.toggle('is-current', index === currentLine));
    const conclusionReveal = ease((groupLocal - group.conclusionAt) / .7);
    reveal(keyWorkConclusion, conclusionReveal, 0);
    keyWorkConclusion.classList.toggle('is-visible', conclusionReveal > .01);
    renderKeyFlow(phase);

    const ledgerReveal = (targetPhase, start) => phase > targetPhase ? 1 : phase === targetPhase ? ease((local - start) / .8) : 0;
    reveal(keyLedgerRows.p, ledgerReveal(0, 7.0));
    reveal(keyLedgerRows.q, ledgerReveal(0, 7.5));
    reveal(keyLedgerRows.n, ledgerReveal(0, 8.1));
    reveal(keyLedgerRows.phi, ledgerReveal(1, 8.1));
    reveal(keyLedgerRows.e, ledgerReveal(2, 9.1));
    reveal(keyLedgerRows.d, ledgerReveal(3, 10.6));
    reveal(keyLedgerResult, ledgerReveal(3, 12.0), 0);
  }

  function chipPose(element, x, y, opacity = 1, scale = 1) {
    element.style.opacity = opacity.toFixed(3);
    element.style.transform = `translate3d(${(canvasWidth * x / 100).toFixed(1)}px,${(canvasHeight * y / 100).toFixed(1)}px,0) translate(-50%,-50%) scale(${scale.toFixed(3)})`;
  }

  function route(startX, startY, endX, endY, progress, middleY) {
    const u = ease(progress);
    if (u < .5) {
      const part = ease(u * 2);
      return [mix(startX, 50, part), mix(startY, middleY, part) - Math.sin(part * Math.PI) * 2];
    }
    const part = ease((u - .5) * 2);
    return [mix(50, endX, part), mix(middleY, endY, part) - Math.sin(part * Math.PI) * 2];
  }

  function setFloating(text, visible) {
    if (formulaText !== text) {
      floatingFormula.textContent = text;
      formulaText = text;
    }
    floatingFormula.style.opacity = visible ? '1' : '0';
    floatingFormula.style.transform = `translate(-50%,-50%) scale(${visible ? 1 : .85})`;
  }

  function cellGrid(selector, canvasRect) {
    return [...$(selector).querySelectorAll('.rsa-byte-placeholder-row')].map((row) =>
      [...row.querySelectorAll('i')].map((cell) => {
        const rect = cell.getBoundingClientRect();
        return {
          x: (rect.left + rect.width / 2 - canvasRect.left) / canvasRect.width * 100,
          y: (rect.top + rect.height / 2 - canvasRect.top) / canvasRect.height * 100,
          width: rect.width,
          height: rect.height,
        };
      }));
  }

  function renderMessage(phase, local) {
    messageScene.classList.toggle('is-encryption-stage', phase === 3 || phase === 4);
    messageScene.classList.toggle('is-transmitting', phase === 5);
    const canvasRect = animation.getBoundingClientRect();
    const cells = {
      plain: cellGrid('#rsa-plain-placeholders', canvasRect),
      cipher: cellGrid('#rsa-cipher-placeholders', canvasRect),
      receiver: cellGrid('#rsa-receiver-placeholders', canvasRect),
      restored: cellGrid('#rsa-restored-placeholders', canvasRect),
    };
    const upperActive = phase === 4;
    const lowerActive = phase === 6;
    const upperLetter = upperActive ? Math.min(3, Math.floor(local / 5)) : -1;
    const lowerLetter = lowerActive ? Math.min(3, Math.floor(local / 5)) : -1;
    const upperDone = phase > 4 ? 4 : upperActive ? local >= 19.9 ? 4 : Math.floor(local / 5) : 0;
    const lowerDone = phase > 6 ? 4 : lowerActive ? local >= 19.9 ? 4 : Math.floor(local / 5) : 0;

    $('#rsa-encrypt-machine').style.transform = `scale(${upperActive ? 1 + .045 * Math.sin(local * 7) : 1})`;
    $('#rsa-decrypt-machine').style.transform = `scale(${lowerActive ? 1 + .045 * Math.sin(local * 7) : 1})`;
    $('#rsa-encrypt-machine').style.opacity = phase >= 3 ? '1' : '.35';
    $('#rsa-decrypt-machine').style.opacity = phase >= 5 ? '1' : '.35';
    cipherHeading.textContent = upperDone ? `已加密 ${upperDone} / 4 字` : '等待加密';
    restoredHeading.textContent = phase === 7
      ? message.slice(0, Math.min(4, Math.floor(local / 1.7)))
      : lowerDone ? `已还原 ${lowerDone} / 4 字` : '等待解密';
    if (phase === 7 && local >= 7) restoredHeading.textContent = message;
    restoredRowLabels.forEach((label, index) => {
      label.textContent = index < lowerDone || (phase === 7 && local > index * 1.7 + 1)
        ? letters[index].character : String(index + 1);
    });
    decodedLetters.forEach((letter, index) => {
      const reveal = phase === 7 ? ease((local - index * 1.65 - .9) / .8) : 0;
      letter.style.opacity = reveal.toFixed(3);
      letter.style.transform = `translateY(${((1 - reveal) * 7).toFixed(1)}px)`;
    });

    topTrack.textContent = upperActive ? `正在加密“${letters[upperLetter].character}” · 第 ${upperLetter + 1} / 4 字` : '';
    topTrack.style.opacity = upperActive ? '1' : '0';
    bottomTrack.textContent = lowerActive ? `正在解密第 ${lowerLetter + 1} / 4 组密文` : '';
    bottomTrack.style.opacity = lowerActive ? '1' : '0';

    if (phase === 5) {
      const move = ease((local - .45) / 4.8);
      chipPose(packet, 82, mix(46, 56, move), ease(local / 1.2) * (1 - ease((local - 5) / 1)), 1 + .05 * Math.sin(local * 4));
    } else {
      chipPose(packet, 82, 51, 0);
    }

    let floating = '';
    if (upperActive) {
      const charTime = local - upperLetter * 5;
      const byteIndex = Math.min(2, Math.max(0, Math.floor((charTime - .35) / 1.15)));
      const item = letters[upperLetter];
      floating = `m = ${item.bytes[byteIndex]} → c = ${item.cipher[byteIndex]}`;
    } else if (lowerActive) {
      const charTime = local - lowerLetter * 5;
      const byteIndex = Math.min(2, Math.max(0, Math.floor((charTime - .35) / 1.15)));
      const item = letters[lowerLetter];
      floating = `c = ${item.cipher[byteIndex]} → m = ${item.restored[byteIndex]}`;
    }
    setFloating(floating, Boolean(floating));

    chips.forEach((chip) => {
      const i = chip.letterIndex;
      const j = chip.byteIndex;
      const source = cells.plain[i][j];
      const cipherCell = cells.cipher[i][j];
      const receiverCell = cells.receiver[i][j];
      const restoredCell = cells.restored[i][j];
      const sx = source.x;
      const sy = source.y;
      const dx = cipherCell.x;
      const dy = cipherCell.y;
      const rx = receiverCell.x;
      const ry = receiverCell.y;
      const fx = restoredCell.x;
      const fy = restoredCell.y;
      chip.upper.style.width = `${Math.max(32, source.width - 4).toFixed(1)}px`;
      chip.upper.style.height = `${Math.max(20, source.height - 2).toFixed(1)}px`;
      chip.lower.style.width = `${Math.max(32, receiverCell.width - 4).toFixed(1)}px`;
      chip.lower.style.height = `${Math.max(20, receiverCell.height - 2).toFixed(1)}px`;
      let x = sx;
      let y = sy;
      let upperOpacity = phase >= 4 ? 1 : 0;
      let upperCipher = false;
      let upperScale = 1;

      if (phase === 3) {
        const appear = ease((local - i * 1.7 - j * .14) / 1.35);
        x = mix(13 + i * 3.5, sx, appear);
        y = mix(14, sy, appear);
        upperOpacity = appear;
        upperScale = .55 + .45 * appear;
      } else if (phase === 4) {
        const charTime = local - i * 5;
        const travel = clamp((charTime - .32 - j * .34) / 2.9);
        [x, y] = route(sx, sy, dx, dy, travel, 49);
        upperCipher = travel >= .5;
        upperScale = travel > .02 && travel < .98 ? 1.12 : 1;
      } else if (phase > 4) {
        x = dx;
        y = dy;
        upperCipher = true;
      }
      chip.upper.textContent = String(upperCipher ? chip.cipher : chip.plain);
      chip.upper.classList.toggle('is-cipher', upperCipher);
      chipPose(chip.upper, x, y, upperOpacity, upperScale);

      let lowerOpacity = 0;
      let lowerX = rx;
      let lowerY = ry;
      let restored = false;
      let lowerScale = 1;
      if (phase === 5) {
        const fan = ease((local - 3.3 - i * .16 - j * .08) / 1.8);
        lowerX = mix(82, rx, fan);
        lowerY = mix(56, ry, fan);
        lowerOpacity = fan;
      } else if (phase === 6) {
        lowerOpacity = 1;
        const charTime = local - i * 5;
        const travel = clamp((charTime - .32 - j * .34) / 2.9);
        [lowerX, lowerY] = route(rx, ry, fx, fy, travel, 76);
        restored = travel >= .5;
        lowerScale = travel > .02 && travel < .98 ? 1.12 : 1;
      } else if (phase === 7) {
        const collapse = ease((local - i * 1.65 - j * .1) / 1.35);
        lowerX = mix(fx, cells.restored[i][1].x, collapse);
        lowerY = fy;
        lowerOpacity = 1 - collapse;
        lowerScale = 1 - .5 * collapse;
        restored = true;
      }
      chip.lower.textContent = String(restored ? chip.plain : chip.cipher);
      chip.lower.classList.toggle('is-restored', restored);
      chipPose(chip.lower, lowerX, lowerY, lowerOpacity, lowerScale);
    });
  }

  function mathRows(entries) {
    return `<div class="rsa-math-grid">${entries.map(([label, value]) =>
      `<div class="rsa-math-row">${label} <code>${value}</code></div>`).join('')}</div>`;
  }

  function renderMath(phase, letterIndex) {
    if (phase < 3) {
      mathTitle.textContent = '';
      mathContent.replaceChildren();
    } else if (phase === 3) {
      mathTitle.textContent = 'UTF-8：汉字 → 十进制字节';
      mathContent.innerHTML = mathRows(letters.map((item) => [
        `“${item.character}”`, `${item.bytes.map((byte) => byte.toString(16).toUpperCase().padStart(2, '0')).join(' ')}₁₆ → ${item.bytes.join(', ')}`,
      ]));
    } else if (phase === 4) {
      const item = letters[letterIndex];
      const trace = squareTrace(item.bytes[0], e);
      mathTitle.textContent = `公钥加密“${item.character}”：c = m^e mod n`;
      mathContent.innerHTML = mathRows(item.bytes.map((value, index) => [
        `第 ${index + 1} 字节`, `m = ${value} → c = ${value}^17 mod 3233 = ${item.cipher[index]}`,
      ])) + `<p class="rsa-math-detail">以首字节为例：17 = 16 + 1；${trace.map((entry) => `${item.bytes[0]}^${entry.power} ≡ ${entry.residue}`).join('；')}（均 mod 3233），所以 ${trace[4].residue} × ${trace[0].residue} mod 3233 = ${item.cipher[0]}。</p>`;
    } else if (phase === 5) {
      mathTitle.textContent = '网络中传输的只是密文';
      mathContent.innerHTML = mathRows(letters.map((item, index) => [
        `第 ${index + 1} 组`, item.cipher.join(' · '),
      ])) + '<p class="rsa-math-detail">公钥中的 n 和 e 可以公开；私钥指数 d = 2753 不随密文发送。</p>';
    } else if (phase === 6) {
      const item = letters[letterIndex];
      const trace = squareTrace(item.cipher[0], d);
      const selected = trace.filter((entry) => entry.selected);
      mathTitle.textContent = `私钥解密第 ${letterIndex + 1} 组：m = c^d mod n`;
      mathContent.innerHTML = mathRows(item.cipher.map((value, index) => [
        `第 ${index + 1} 个密文`, `c = ${value} → m = ${value}^2753 mod 3233 = ${item.restored[index]}`,
      ])) + `<p class="rsa-math-detail">以首个密文为例：2753 = ${selected.map((entry) => entry.power).reverse().join(' + ')}；所选平方余数为 ${selected.map((entry) => entry.residue).join(' × ')}，其乘积 mod 3233 = ${item.restored[0]}。</p>`;
    } else {
      mathTitle.textContent = '逐字节核对，重新读出原文';
      mathContent.innerHTML = mathRows([
        ['原始字节', letters.flatMap((item) => item.bytes).join(' · ')],
        ['解密字节', letters.flatMap((item) => item.restored).join(' · ')],
        ['UTF-8 解码', `“${roundTrip}”`],
      ]) + '<p class="rsa-math-detail">12 个字节完全一致，因此最终明文 = 初始明文。</p>';
    }
  }

  function locate() {
    if (time >= total) return { phase: segments.length - 1, local: segments.at(-1).duration };
    const phase = segments.findIndex((segment) => time < segment.start + segment.duration);
    return { phase, local: time - segments[phase].start };
  }

  function formatTime(seconds) {
    const whole = Math.floor(seconds);
    return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
  }

  function render() {
    if (!dialog.open) return;
    dialog.classList.toggle('is-paused', !playing);
    const { phase, local } = locate();
    const messagePhase = phase - keyStageCount + 3;
    dialog.classList.toggle('is-message-stage', phase >= keyStageCount);
    dialog.classList.toggle('is-key-stage', phase < keyStageCount);
    modeButton.textContent = mode === 'auto' ? '自动播放' : '手动逐段';
    modeButton.setAttribute('aria-label', `当前模式：${mode === 'auto' ? '自动播放；点击切换到手动逐段' : '手动逐段；点击切换到自动播放'}`);
    const segment = segments[phase];
    const atManualBoundary = mode === 'manual' && time >= segment.start + segment.duration - .0015;
    pauseButton.textContent = playing ? '暂停' : time >= total ? '重播' : atManualBoundary ? '重播本段' : '继续';
    pauseButton.setAttribute('aria-label', playing ? '暂停动画' : pauseButton.textContent === '继续' ? '继续播放动画' : pauseButton.textContent);
    const letterIndex = messagePhase === 4 || messagePhase === 6 ? Math.min(3, Math.floor(local / 5)) : -1;
    const currentMeta = `${phase}-${letterIndex}-${mode}`;
    if (currentMeta !== metaKey) {
      metaKey = currentMeta;
      $('#rsa-step-label').textContent = `动画 ${String(phase + 1).padStart(2, '0')} / ${String(segments.length).padStart(2, '0')} · ${formatTime(segment.start)}—${formatTime(segment.start + segment.duration)} · ${mode === 'auto' ? '自动播放' : '手动逐段'}`;
      $('#rsa-step-title').textContent = messagePhase === 4
        ? `正在加密“${letters[letterIndex].character}”的三个字节`
        : messagePhase === 6 ? `正在解密第 ${letterIndex + 1} 组密文` : segment.title;
      $('#rsa-step-description').textContent = segment.description;
      renderMath(messagePhase, Math.max(0, letterIndex));
    }
    const transition = phase === keyStageCount ? ease(local / 1.3) : phase > keyStageCount ? 1 : 0;
    keyScene.style.opacity = String(1 - transition);
    messageScene.style.opacity = String(transition);
    renderKeys(phase, local);
    renderMessage(messagePhase, local);
    $('#rsa-time-now').textContent = formatTime(time);
    scrubber.value = String(Math.round(time / total * 1000));
    scrubber.style.setProperty('--progress', `${time / total * 100}%`);
    previousButton.disabled = time <= 0;
    nextButton.disabled = phase === segments.length - 1;
  }

  function stop() {
    playing = false;
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    lastStamp = 0;
  }

  function tick(stamp) {
    if (!playing || !dialog.open) return;
    const { phase } = locate();
    const limit = mode === 'manual' ? segments[phase].start + segments[phase].duration - .001 : total;
    if (lastStamp) time = Math.min(limit, time + Math.min(.08, (stamp - lastStamp) / 1000) * speed);
    lastStamp = stamp;
    if (time >= limit) stop();
    render();
    if (playing) frame = requestAnimationFrame(tick);
  }

  function play() {
    if (time >= total) time = 0;
    playing = true;
    lastStamp = 0;
    render();
    frame = requestAnimationFrame(tick);
  }

  function seek(nextTime, resume = playing) {
    stop();
    time = Math.max(0, Math.min(total, nextTime));
    render();
    if (resume && time < total) play();
  }

  function closeDemo() {
    if (!dialog.open || dialog.classList.contains('is-closing')) return;
    stop();
    if (reducedMotion.matches) {
      dialog.close();
      return;
    }
    dialog.classList.add('is-closing');
    closingTimer = window.setTimeout(() => dialog.close(), 210);
  }

  trigger.addEventListener('click', () => {
    window.clearTimeout(closingTimer);
    dialog.classList.remove('is-closing');
    dialog.showModal();
    document.body.classList.add('rsa-demo-open');
    time = 0;
    metaKey = '';
    measure();
    $('#rsa-time-total').textContent = formatTime(total);
    if (reducedMotion.matches || mode === 'manual') render();
    else play();
  });
  $('[data-rsa-close]').addEventListener('click', closeDemo);
  $('[data-rsa-restart]').addEventListener('click', () => {
    stop();
    time = 0;
    if (reducedMotion.matches) render();
    else play();
  });
  pauseButton.addEventListener('click', () => {
    if (playing) {
      stop();
      render();
      return;
    }
    const { phase } = locate();
    const segment = segments[phase];
    if (time >= total) seek(0, !reducedMotion.matches);
    else if (mode === 'manual' && time >= segment.start + segment.duration - .0015) seek(segment.start, !reducedMotion.matches);
    else if (!reducedMotion.matches) play();
  });
  previousButton.addEventListener('click', () => {
    const { phase } = locate();
    seek(segments[Math.max(0, phase - 1)].start, !reducedMotion.matches);
  });
  nextButton.addEventListener('click', () => {
    const { phase } = locate();
    seek(segments[Math.min(phase + 1, segments.length - 1)].start, !reducedMotion.matches);
  });
  modeButton.addEventListener('click', () => {
    mode = mode === 'auto' ? 'manual' : 'auto';
    metaKey = '';
    if (mode === 'auto' && !playing && !reducedMotion.matches) play();
    else render();
  });
  speedSelect.addEventListener('change', () => {
    speed = Number(speedSelect.value);
  });
  scrubber.addEventListener('input', () => {
    if (!scrubActive) {
      scrubWasPlaying = playing;
      scrubActive = true;
    }
    stop();
    time = Number(scrubber.value) / 1000 * total;
    render();
  });
  scrubber.addEventListener('change', () => {
    if (scrubWasPlaying && !reducedMotion.matches && time < total) play();
    scrubActive = false;
    scrubWasPlaying = false;
  });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeDemo();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDemo();
  });
  dialog.addEventListener('close', () => {
    window.clearTimeout(closingTimer);
    dialog.classList.remove('is-closing');
    document.body.classList.remove('rsa-demo-open');
    stop();
    trigger.focus();
  });
})();
