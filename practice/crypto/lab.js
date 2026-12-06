'use strict';

const exercises = [
  {
    id: '01',
    slug: 'caesar',
    family: 'Classical',
    title: '凯撒密码：遍历全部移位',
    shortTitle: '凯撒密码',
    difficulty: '入门',
    topic: '单表替换',
    description: '破译一段只包含小写字母和空格的凯撒密文。',
    objective: '下面的英文句子经过同一位移量的凯撒加密，移位量未知。请恢复原文。',
    submission: '恢复出的完整英文句子，保留空格。',
    data: [
      { label: '密文', value: 'rzzo ncjaezrclasj mprtyd htes nwplc lddfxaetzyd' }
    ],
    format: [
      ['空格', '密文中的“空格”在明文中也是“空格”，空格不参与位移。']
    ],
    starter: [
      'ciphertext = "rzzo ncjaezrclasj mprtyd htes nwplc lddfxaetzyd"',
      '',
      'for shift in range(26):',
      '    # 对 a-z 反向移动 shift；遇到空格直接保留',
      '    plaintext = ""',
      '    print(shift, plaintext)'
    ].join('\n'),
    fields: [
      { id: 'plaintext', label: '恢复出的原文', placeholder: '输入完整英文句子', answer: 'good cryptography begins with clear assumptions' }
    ],
    principle: '凯撒密码把每个字母在 26 个字母的环上移动同样的距离。密钥空间只有 26 种，因此不需要猜密钥；依次尝试全部反向移位，再从输出中识别自然英文即可。',
    implementation: '对字母 <code>ch</code> 先计算 <code>ord(ch) - ord("a")</code>，再用 <code>(index - shift) % 26</code> 回到 0～25。空格不要参与取模。',
    solutionAnswer: 'good cryptography begins with clear assumptions',
    solutionExplain: '<p>正确移位量是 11。密文中的每个字母都向前移动 11 位得到明文，空格始终没有参与加密。</p><p>提交目标就是你真正恢复出来的英文句子，不需要额外添加包装文本。</p>',
    solutionCode: [
      'ciphertext = "rzzo ncjaezrclasj mprtyd htes nwplc lddfxaetzyd"',
      '',
      'for shift in range(26):',
      '    out = []',
      '    for ch in ciphertext:',
      '        if "a" <= ch <= "z":',
      '            out.append(chr((ord(ch) - 97 - shift) % 26 + 97))',
      '        else:',
      '            out.append(ch)',
      '    print(shift, "".join(out))'
    ].join('\n')
  },
  {
    id: '02',
    slug: 'vigenere',
    family: 'Classical',
    title: '维吉尼亚密码：长文本频率分析',
    shortTitle: '维吉尼亚密码',
    difficulty: '进阶',
    topic: '多表替换',
    description: '从一篇长英文密文中恢复维吉尼亚密钥和原文。',
    objective: '完整密文使用长度为 7 的小写英文密钥加密。下载密文文件，恢复密钥，并解密正文第一行。',
    submission: '两个结果：恢复出的 7 字母小写密钥，以及解密后正文的第一整行。第一行只含小写字母和单个空格。',
    data: [
      { label: '密文预览（前四行）', value: 'hyg jaihtln hnromjv jodsoigz cfpafp sekwsi rhtkhfeu iewrfv ullvfhzpn a clyvnf syltk hvr kks twyrvqh tqsudq\nhyg jaihtln hnromjv yetrfuu latk qfnbme rt kjl eeffpraeu psjuhgv xbkks tyh fvevnjwfleaeu vsevlnth fvcks edhlthlcb\nsreo prwwvpa skxrvpa cfxbku ahv pcjv sibhzp mly grgzvpoe vc kjht r zsrm nuvvg tcu bv usagjtvg srtsy\nr varns rvvsrtjh khod gcacxokgz rvssrvld wuoxolnkv we voe tddkwyeu wsov dhzos bglpzqu jrhcvv clvziuh hyg rep lbuge' },
      { label: '完整密文', type: 'download', href: './data/vigenere-ciphertext.txt', filename: 'vigenere-ciphertext.txt' },
      { label: '已知条件', value: '单词数：2459\n字母数：14087\n密钥长度：7\n语言：英语' }
    ],
    format: [
      ['文件', '密文文件只含小写字母、空格和换行。'],
      ['对齐', '空格和换行保持原样，不占用密钥位置。'],
      ['提交', '分别提交 7 个小写密钥字母和解密后的第一整行。']
    ],
    starter: [
      'from pathlib import Path',
      '',
      'ciphertext = Path("vigenere-ciphertext.txt").read_text(encoding="ascii")',
      'letters = "".join(ch for ch in ciphertext if ch.isalpha())',
      'columns = [letters[i::7] for i in range(7)]',
      '',
      'assert len(letters) == 14087',
      'print([len(column) for column in columns])'
    ].join('\n'),
    fields: [
      { id: 'key', label: '恢复出的密钥', placeholder: '7 个小写英文字母', help: '不要添加引号。', answer: 'orchard' },
      { id: 'firstLine', label: '解密后的第一行', placeholder: '输入完整第一行', help: '不包含行末换行符。', answer: 'the careful analyst compares common letter patterns before selecting a likely shift for the current column', multiline: true }
    ],
    principle: '密钥长度为 7 时，第 0、7、14…个字母都由同一个凯撒移位加密。把字母按位置模 7 分组后，每一列都是约 2,000 个字母的单表替换样本，可以用英文期望频率稳定地评价 26 个候选移位。',
    implementation: '对每列和每个候选移位，统计解密后 a～z 的计数，并计算卡方分数 <code>Σ(observed - expected)² / expected</code>。分数最低的移位作为该列密钥字母。空格与换行不参与分列。',
    solutionAnswer: '密钥：orchard\n第一行：the careful analyst compares common letter patterns before selecting a likely shift for the current column',
    solutionExplain: '<p>七列各有 2,012 或 2,013 个字母。对每列分别比较 26 个移位的英文卡方分数，最低分依次对应 <code>o r c h a r d</code>。</p><p>这里的样本量是题目可解性的组成部分，而不是装饰信息。维吉尼亚是重复密钥的多表替换；把密文分列只是恢复各个凯撒移位的分析方法。</p>',
    solutionCode: [
      'from collections import Counter',
      'from pathlib import Path',
      '',
      'english = {',
      '    "a": .08167, "b": .01492, "c": .02782, "d": .04253,',
      '    "e": .12702, "f": .02228, "g": .02015, "h": .06094,',
      '    "i": .06966, "j": .00153, "k": .00772, "l": .04025,',
      '    "m": .02406, "n": .06749, "o": .07507, "p": .01929,',
      '    "q": .00095, "r": .05987, "s": .06327, "t": .09056,',
      '    "u": .02758, "v": .00978, "w": .02360, "x": .00150,',
      '    "y": .01974, "z": .00074,',
      '}',
      '',
      'ciphertext = Path("vigenere-ciphertext.txt").read_text(encoding="ascii")',
      'letters = "".join(ch for ch in ciphertext if ch.isalpha())',
      '',
      'def score(column, shift):',
      '    decoded = [chr((ord(ch) - 97 - shift) % 26 + 97) for ch in column]',
      '    counts, n = Counter(decoded), len(decoded)',
      '    return sum((counts[ch] - english[ch] * n) ** 2 / (english[ch] * n)',
      '               for ch in english)',
      '',
      'shifts = [min(range(26), key=lambda s: score(letters[i::7], s))',
      '          for i in range(7)]',
      'key = "".join(chr(shift + 97) for shift in shifts)',
      '',
      'out, key_index = [], 0',
      'for ch in ciphertext:',
      '    if ch.isalpha():',
      '        out.append(chr((ord(ch) - 97 - shifts[key_index % 7]) % 26 + 97))',
      '        key_index += 1',
      '    else:',
      '        out.append(ch)',
      '',
      'plaintext = "".join(out)',
      'print(key)',
      'print(plaintext.splitlines()[0])'
    ].join('\n')
  },
  {
    id: '03',
    slug: 'cbc',
    family: 'Block cipher',
    title: 'CBC：补全十条消息的加解密',
    shortTitle: 'CBC 加密与解密',
    difficulty: '基础',
    topic: '密码分组链',
    description: '沿着 CBC 密文链，求出前五条密文与后五条明文。',
    diagram: { src: './images/cbc.svg', alt: 'CBC 加密与解密示意图：左侧发送方先异或再经过 E，右侧接收方先经过 D 再异或；两侧均反馈密文。', caption: 'CBC 模式 · 左：发送方；右：接收方', width: 1120, height: 660 },
    objective: '发送方依次发送十条消息，每条都是由 0 和 1 组成的 8 位字符串。本题把它们作为同一次 CBC 运算的十个连续分组，使用同一密钥 K，且只在开始时载入 IV。已知前五条明文和后五条密文，请补全表中十处待求值。',
    submission: '分别提交 C1～C5 和 P6～P10。每组按序填写五行，每行恰好 8 个 0 或 1，保留开头的 0，不加编号。也可以用空格分隔五个结果。',
    data: [
      { label: '初始化向量 IV（8 位）', value: '11001010' },
      { label: '密钥 K（8 位）', value: '10100110' },
      { label: '方框 E 与 D 的操作', value: 'Eₖ(X)：先将 X 与 K 逐位异或，再循环左移 1 位。\nDₖ(Y)：先将 Y 循环右移 1 位，再与 K 逐位异或。\n\n循环左移：最左边一位移到最右端。\n例如 10000001 → 00000011。\n循环右移：最右边一位移到最左端。\n例如 00000011 → 10000001。' },
      { label: '十条消息（按发送顺序）', type: 'blocks', rows: [
        ['01101001', null],
        ['10110100', null],
        ['00111100', null],
        ['11100010', null],
        ['01010111', null],
        [null, '00110001'],
        [null, '00000011'],
        [null, '11000000'],
        [null, '00101000'],
        [null, '01000110']
      ] }
    ],
    format: [
      ['符号', '<code>Pᵢ</code>、<code>Cᵢ</code> 分别表示第 i 条明文、密文。所有输入、输出和中间结果均为 8 位。<code>⊕</code> 表示逐位异或：相同为 0，不同为 1，没有进位。'],
      ['加密', 'CBC 加密：先将本条明文与上一条密文异或，再送入 <code>Eₖ</code>。第一条使用 IV 代替上一条密文。'],
      ['解密', 'CBC 解密：先将本条密文送入 <code>Dₖ</code>，再与上一条密文异或。'],
      ['连续反馈', '第 6 条仍使用你算出的 <code>C5</code>，不重新载入 IV。随后使用题目给出的 <code>C6</code>、<code>C7</code> 等密文继续解密。'],
      ['教学运算', '这里的 E 与 D 互为逆运算，沿用教材演示中的简化变换，仅用于练习模式流程，不是 AES，也不具备真实密码的安全性。']
    ],
    fields: [
      { id: 'ciphertexts', label: '前五条密文 C1～C5', placeholder: '按 C1、C2、C3、C4、C5 的顺序，每行填写 8 位', help: '保留前导 0，不添加 C1 = 等标签。', answer: '00001010\n00110000\n01010101\n00100010\n10100111', multiline: true, rows: 5 },
      { id: 'plaintexts', label: '后五条明文 P6～P10', placeholder: '按 P6、P7、P8、P9、P10 的顺序，每行填写 8 位', help: '第 6 条的上一密文是 C5。', answer: '10011001\n00010110\n11000101\n01110010\n10101101', multiline: true, rows: 5 }
    ],
    principle: '<code>C₀ = IV</code>。加密公式为 <code>Cᵢ = Eₖ(Pᵢ ⊕ Cᵢ₋₁)</code>；解密公式为 <code>Pᵢ = Dₖ(Cᵢ) ⊕ Cᵢ₋₁</code>。先顺序算出 C1～C5，才能接着求 P6。',
    implementation: '用一个变量保存上一条密文，初值为 IV。先循环处理五条已知明文，再继续处理五条已知密文。两个循环之间保留 C5；解密后把变量更新为刚刚处理的密文，而不是恢复出的明文。',
    solutionAnswer: 'C1 = 00001010\nC2 = 00110000\nC3 = 01010101\nC4 = 00100010\nC5 = 10100111\n\nP6 = 10011001\nP7 = 00010110\nP8 = 11000101\nP9 = 01110010\nP10 = 10101101',
    solutionExplain: '<p>第一条先计算 <code>P1 ⊕ IV = 10100011</code>。进入 E 后，与 K 异或得到 <code>00000101</code>，循环左移一位得到 <code>C1 = 00001010</code>。用 C1 作为下一条的反馈值，继续算到 <code>C5 = 10100111</code>。</p><p>第六条密文 <code>C6 = 00110001</code> 先循环右移一位得到 <code>10011000</code>，再与 K 异或得到 <code>Dₖ(C6) = 00111110</code>。最后与 C5 异或得到 <code>P6 = 10011001</code>。第七条使用已知的 C6 作为反馈，依次恢复剩余明文。</p><p>模式公式参考 <a href="https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-38a.pdf#page=17">NIST SP 800-38A §6.2</a>；本题替换了方框内的分组密码，以便手算。</p>',
    solutionCode: [
      'key = "10100110"',
      'iv = "11001010"',
      'known_plain = "01101001 10110100 00111100 11100010 01010111".split()',
      'known_cipher = "00110001 00000011 11000000 00101000 01000110".split()',
      '',
      'def xor(a, b):',
      '    return "".join("0" if x == y else "1" for x, y in zip(a, b))',
      '',
      'def encrypt(block):',
      '    mixed = xor(block, key)',
      '    return mixed[1:] + mixed[0]',
      '',
      'def decrypt(block):',
      '    rotated = block[-1] + block[:-1]',
      '    return xor(rotated, key)',
      '',
      'previous = iv',
      'for i, plain in enumerate(known_plain, 1):',
      '    cipher = encrypt(xor(plain, previous))',
      '    print(f"C{i} = {cipher}")',
      '    previous = cipher',
      '',
      '# previous 此时是 C5，继续用于第六条，不重置为 IV',
      'for i, cipher in enumerate(known_cipher, 6):',
      '    plain = xor(decrypt(cipher), previous)',
      '    print(f"P{i} = {plain}")',
      '    previous = cipher'
    ].join('\n')
  },
  {
    id: '04',
    slug: 'cfb',
    family: 'Block cipher',
    title: 'CFB：补全十条消息的加解密',
    shortTitle: 'CFB 加密与解密',
    difficulty: '基础',
    topic: '密文反馈',
    description: '沿着 CFB 的整块反馈，求出前五条密文与后五条明文。',
    diagram: { src: './images/cfb.svg', alt: 'CFB 加密与解密示意图：发送方与接收方都将反馈寄存器送入 E，再与明文或密文异或；两侧均反馈密文。', caption: 'CFB 模式 · 左：发送方；右：接收方', width: 1120, height: 640 },
    objective: '发送方依次发送十条消息，每条都是由 0 和 1 组成的 8 位字符串。本题把它们作为同一次 CFB 运算的十个连续分组，使用同一密钥 K，且只在开始时载入 IV。分组长度和反馈长度都为 8 位，每次反馈完整的一条密文。已知前五条明文和后五条密文，请补全表中十处待求值。',
    submission: '分别提交 C1～C5 和 P6～P10。每组按序填写五行，每行恰好 8 个 0 或 1，保留开头的 0，不加编号。也可以用空格分隔五个结果。',
    data: [
      { label: '初始化向量 IV（8 位）', value: '10110010' },
      { label: '密钥 K（8 位）', value: '01011001' },
      { label: '方框 E 与 D 的操作', value: 'Eₖ(X)：先将 X 与 K 逐位异或，再循环左移 1 位。\nDₖ(Y)：先将 Y 循环右移 1 位，再与 K 逐位异或。\n\n循环左移：最左边一位移到最右端。\n例如 10000001 → 00000011。\n循环右移：最右边一位移到最左端。\n例如 00000011 → 10000001。\n\nCFB 的加密和解密都使用 Eₖ，不调用 Dₖ。' },
      { label: '十条消息（按发送顺序）', type: 'blocks', rows: [
        ['10010110', null],
        ['00101101', null],
        ['11010011', null],
        ['01101000', null],
        ['11100101', null],
        [null, '11100110'],
        [null, '11001001'],
        [null, '00111101'],
        [null, '00001011'],
        [null, '11011110']
      ] }
    ],
    format: [
      ['符号', '<code>Pᵢ</code>、<code>Cᵢ</code> 分别表示第 i 条明文、密文。所有输入、输出和中间结果均为 8 位。<code>⊕</code> 表示逐位异或：相同为 0，不同为 1，没有进位。'],
      ['加密', 'CFB 加密：先将上一条密文送入 <code>Eₖ</code>，再将输出与本条明文异或。第一条使用 IV 代替上一条密文。'],
      ['解密', 'CFB 解密：仍将上一条密文送入 <code>Eₖ</code>，再将输出与本条密文异或。解密也使用 E。'],
      ['连续反馈', '反馈的始终是整条 8 位密文。第 6 条仍使用你算出的 <code>C5</code>，不重新载入 IV；后续依次使用题目给出的密文。'],
      ['教学运算', '这里的 E 与 D 互为逆运算，沿用教材演示中的简化变换，仅用于练习模式流程，不是 AES，也不具备真实密码的安全性。']
    ],
    fields: [
      { id: 'ciphertexts', label: '前五条密文 C1～C5', placeholder: '按 C1、C2、C3、C4、C5 的顺序，每行填写 8 位', help: '保留前导 0，不添加 C1 = 等标签。', answer: '01000001\n00011101\n01011011\n01101100\n10001111', multiline: true, rows: 5 },
      { id: 'plaintexts', label: '后五条明文 P6～P10', placeholder: '按 P6、P7、P8、P9、P10 的顺序，每行填写 8 位', help: '解密时也使用 E，并反馈密文。', answer: '01001011\n10110110\n00011100\n11000011\n01111010', multiline: true, rows: 5 }
    ],
    principle: '<code>C₀ = IV</code>，每条先求 <code>Zᵢ = Eₖ(Cᵢ₋₁)</code>。加密为 <code>Cᵢ = Pᵢ ⊕ Zᵢ</code>，解密为 <code>Pᵢ = Cᵢ ⊕ Zᵢ</code>。因为同一个值异或两次会抵消，接收方只需重建相同的 Zᵢ，不需要调用 D。',
    implementation: '上一密文的初值为 IV。每次先计算 E(上一密文)，再与本条已知值异或。处理前五条时保存算出的密文；处理后五条时保存题目给出的密文，不能保存恢复出的明文或 E 的输出。',
    solutionAnswer: 'C1 = 01000001\nC2 = 00011101\nC3 = 01011011\nC4 = 01101100\nC5 = 10001111\n\nP6 = 01001011\nP7 = 10110110\nP8 = 00011100\nP9 = 11000011\nP10 = 01111010',
    solutionExplain: '<p>第一条先计算 <code>IV ⊕ K = 11101011</code>，循环左移一位得到 <code>Z1 = Eₖ(IV) = 11010111</code>。再与 <code>P1 = 10010110</code> 异或得到 <code>C1 = 01000001</code>。将 C1 反馈给下一条，继续算到 <code>C5 = 10001111</code>。</p><p>第六条先计算 <code>C5 ⊕ K = 11010110</code>，循环左移一位得到 <code>Z6 = 10101101</code>。已知 <code>C6 = 11100110</code>，所以 <code>P6 = C6 ⊕ Z6 = 01001011</code>。下一条反馈的是 C6，不是 P6 或 Z6。解密全程使用 E，是因为收发双方需要生成相同的密钥流。</p><p>模式公式参考 <a href="https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-38a.pdf#page=18">NIST SP 800-38A §6.3</a>；本题的分组长度与反馈长度均为 8 位。</p>',
    solutionCode: [
      'key = "01011001"',
      'iv = "10110010"',
      'known_plain = "10010110 00101101 11010011 01101000 11100101".split()',
      'known_cipher = "11100110 11001001 00111101 00001011 11011110".split()',
      '',
      'def xor(a, b):',
      '    return "".join("0" if x == y else "1" for x, y in zip(a, b))',
      '',
      'def encrypt(block):',
      '    mixed = xor(block, key)',
      '    return mixed[1:] + mixed[0]',
      '',
      'previous = iv',
      'for i, plain in enumerate(known_plain, 1):',
      '    stream = encrypt(previous)',
      '    cipher = xor(plain, stream)',
      '    print(f"C{i} = {cipher}")',
      '    previous = cipher',
      '',
      '# previous 此时是 C5；解密仍然调用 encrypt',
      'for i, cipher in enumerate(known_cipher, 6):',
      '    stream = encrypt(previous)',
      '    plain = xor(cipher, stream)',
      '    print(f"P{i} = {plain}")',
      '    previous = cipher'
    ].join('\n')
  },
  {
    id: '05',
    slug: 'ctr',
    family: 'Block cipher',
    title: 'CTR：补全十条消息的加解密',
    shortTitle: 'CTR 加密与解密',
    difficulty: '基础',
    topic: '计数器模式',
    description: '按二进制规则递增计数器，求出前五条密文与后五条明文。',
    diagram: { src: './images/ctr.svg', alt: 'CTR 加密与解密示意图：双方计数器经过 E，输出与明文或密文异或；双方计数器同步递增。', caption: 'CTR 模式 · 左：发送方；右：接收方', width: 1120, height: 660 },
    objective: '发送方依次发送十条消息，每条都是由 0 和 1 组成的 8 位字符串。本题把它们作为同一次 CTR 运算的十个连续分组，使用同一密钥 K。收发双方对同一条消息使用相同的计数器值：第一条直接使用给定初值，每处理完一条消息，计数器按二进制递增规则加 1。已知前五条明文和后五条密文，请补全表中十处待求值。',
    submission: '分别提交 C1～C5 和 P6～P10。每组按序填写五行，每行恰好 8 个 0 或 1，保留开头的 0，不加编号。也可以用空格分隔五个结果。',
    data: [
      { label: '初始计数器 T1（8 位）', value: '00101110' },
      { label: '密钥 K（8 位）', value: '01101100' },
      { label: '计数器递增规则', value: '每处理完一条消息，计数器按照“二进制递增的规则”递增 1。\n从最右位开始加 1：遇到 1 就置 0 并向左进位，遇到 0 就置 1 并停止进位。\n例如：00101111 + 00000001 = 00110000。\n\n第一条直接使用 T1，不预先加 1。\n第六条接着使用 T6，不重新载入初值。\n本题十个计数器值均为 8 位，不发生溢出或重复。' },
      { label: '方框 E 与 D 的操作', value: 'Eₖ(X)：先将 X 与 K 逐位异或，再循环左移 1 位。\nDₖ(Y)：先将 Y 循环右移 1 位，再与 K 逐位异或。\n\n循环左移：最左边一位移到最右端。\n例如 10000001 → 00000011。\n循环右移：最右边一位移到最左端。\n例如 00000011 → 10000001。\n\nCTR 的加密和解密都使用 Eₖ，不调用 Dₖ。' },
      { label: '十条消息（按发送顺序）', type: 'blocks', rows: [
        ['11001010', null],
        ['00110101', null],
        ['10100111', null],
        ['01011000', null],
        ['11110000', null],
        [null, '10100011'],
        [null, '00111011'],
        [null, '11010100'],
        [null, '01100101'],
        [null, '10011000']
      ] }
    ],
    format: [
      ['符号', '<code>Pᵢ</code>、<code>Cᵢ</code>、<code>Tᵢ</code> 分别表示第 i 条明文、密文和计数器值。所有输入、输出和中间结果均为 8 位。<code>⊕</code> 表示逐位异或：相同为 0，不同为 1，没有进位。计数器加 1 则需要按二进制规则进位。'],
      ['加密', 'CTR 加密：先将本条计数器 <code>Tᵢ</code> 送入 <code>Eₖ</code>，再将输出与本条明文异或。'],
      ['解密', 'CTR 解密：仍将本条计数器 <code>Tᵢ</code> 送入 <code>Eₖ</code>，再将输出与本条密文异或。'],
      ['计数器', '第 i 条使用 <code>Tᵢ = T1 + (i − 1)</code>，即初值按二进制规则递增 i − 1 次。第 6 条使用初值加 5；明文和密文均不参与计数器更新。'],
      ['教学运算', '这里的 E 与 D 互为逆运算，沿用教材演示中的简化变换，仅用于练习模式流程，不是 AES，也不具备真实密码的安全性。']
    ],
    fields: [
      { id: 'ciphertexts', label: '前五条密文 C1～C5', placeholder: '按 C1、C2、C3、C4、C5 的顺序，每行填写 8 位', help: '保留前导 0，不添加 C1 = 等标签。', answer: '01001110\n10110011\n00011111\n11100010\n01001100', multiline: true, rows: 5 },
      { id: 'plaintexts', label: '后五条明文 P6～P10', placeholder: '按 P6、P7、P8、P9、P10 的顺序，每行填写 8 位', help: '使用 T6～T10 对应的计数器值，解密也调用 E。', answer: '00011101\n10001011\n01100110\n11010001\n00101110', multiline: true, rows: 5 }
    ],
    principle: '每条先求 <code>Zᵢ = Eₖ(Tᵢ)</code>。加密为 <code>Cᵢ = Pᵢ ⊕ Zᵢ</code>，解密为 <code>Pᵢ = Cᵢ ⊕ Zᵢ</code>。收发双方使用相同的计数器值和密钥，就能生成相同的 Zᵢ；同一个值异或两次会抵消。',
    implementation: '将初始计数器按二进制解析为整数，每处理完一条加 1；送入 E 前将它格式化为补足前导 0 的 8 位字符串。处理后五条时继续计数。也可直接按消息序号算出 T6～T10，无需先求 C5。',
    solutionAnswer: 'C1 = 01001110\nC2 = 10110011\nC3 = 00011111\nC4 = 11100010\nC5 = 01001100\n\nP6 = 00011101\nP7 = 10001011\nP8 = 01100110\nP9 = 11010001\nP10 = 00101110',
    solutionExplain: '<p>十个计数器值依次为 <code>00101110</code>、<code>00101111</code>、<code>00110000</code>、<code>00110001</code>、<code>00110010</code>、<code>00110011</code>、<code>00110100</code>、<code>00110101</code>、<code>00110110</code>、<code>00110111</code>。从第二条到第三条需要连续进位；这里只递增计数器，明文与密文均不参与更新。</p><p>第一条先计算 <code>T1 ⊕ K = 01000010</code>，循环左移一位得到 <code>Z1 = 10000100</code>。再与 <code>P1 = 11001010</code> 异或得到 <code>C1 = 01001110</code>。</p><p>第六条使用 <code>T6 = 00110011</code>。与 K 异或得到 <code>01011111</code>，循环左移一位得到 <code>Z6 = 10111110</code>。因此 <code>P6 = 10100011 ⊕ 10111110 = 00011101</code>。后四条同样使用各自的计数器值解密。</p><p>模式公式参考 <a href="https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-38a.pdf#page=22">NIST SP 800-38A §6.5</a>；本题采用完整 8 位计数器递增，E/D 为便于手算的教学变换。</p>',
    solutionCode: [
      'key = "01101100"',
      'counter = int("00101110", 2)',
      'known_plain = "11001010 00110101 10100111 01011000 11110000".split()',
      'known_cipher = "10100011 00111011 11010100 01100101 10011000".split()',
      '',
      'def xor(a, b):',
      '    return "".join("0" if x == y else "1" for x, y in zip(a, b))',
      '',
      'def encrypt(block):',
      '    mixed = xor(block, key)',
      '    return mixed[1:] + mixed[0]',
      '',
      'for i, plain in enumerate(known_plain, 1):',
      '    stream = encrypt(format(counter, "08b"))',
      '    cipher = xor(plain, stream)',
      '    print(f"C{i} = {cipher}")',
      '    counter += 1',
      '',
      '# counter 此时是 T6；继续计数，解密仍然调用 encrypt',
      'for i, cipher in enumerate(known_cipher, 6):',
      '    stream = encrypt(format(counter, "08b"))',
      '    plain = xor(cipher, stream)',
      '    print(f"P{i} = {plain}")',
      '    counter += 1'
    ].join('\n')
  },
  {
    id: '06',
    slug: 'cbc-bit-error',
    family: 'Block cipher',
    title: 'CBC：一位传输错误会影响哪些消息？',
    shortTitle: 'CBC 错误传播',
    difficulty: '进阶',
    topic: '单比特错误传播',
    description: '沿用练习 03 的十条消息，追踪一位密文错误对接收方的影响。',
    objective: '发送方使用练习 03 的明文、IV、K 和 E/D，连续加密十条 8 位消息。第 6 条密文 C6 在传输过程中受到干扰，从左往右第 2 个 bit 翻转（0 变 1，1 变 0）。其余密文均正确到达。接收方未检测或纠正这个错误，仍按收到的密文顺序进行 CBC 解密。请计算收到的 C6′、十条解密结果 P1′～P10′，找出与原明文不同的消息，并判断从哪一条开始，其自身及后续消息都恢复正确。',
    submission: '提交收到的 C6′、十条解密结果、所有受影响消息的序号，以及持续恢复正确的起始序号。二进制结果保留 8 位；多条结果按序用换行或空格分隔，不加标签。',
    data: [
      { label: '初始化向量 IV（与练习 03 相同）', value: '11001010' },
      { label: '密钥 K（与练习 03 相同）', value: '10100110' },
      { label: 'E 与 D 的操作（与练习 03 相同）', value: 'Eₖ(X)：先将 X 与 K 逐位异或，再循环左移 1 位（最左位移到最右端）。\nDₖ(Y)：先将 Y 循环右移 1 位（最右位移到最左端），再与 K 逐位异或。' },
      { label: '发送端的原明文与正确密文（尚未受干扰）', type: 'blocks', rows: [
        ['01101001', '00001010'],
        ['10110100', '00110000'],
        ['00111100', '01010101'],
        ['11100010', '00100010'],
        ['01010111', '10100111'],
        ['10011001', '00110001'],
        ['00010110', '00000011'],
        ['11000101', '11000000'],
        ['01110010', '00101000'],
        ['10101101', '01000110']
      ] }
    ],
    format: [
      ['符号', '<code>Pᵢ</code>、<code>Cᵢ</code> 是发送端的原明文与正确密文；<code>Cᵢ′</code> 是接收端实际收到的密文，<code>Pᵢ′</code> 是由它解密出的结果。位编号从最左边的第 1 位开始。'],
      ['干扰位置', '只有传输中的 <code>C6</code> 被翻转一位，IV、K 和其余密文均未改变，也没有分组丢失。发送方已经按正确密文生成完整序列，不会用受干扰的 C6′ 重新加密后续消息。'],
      ['接收方', '接收方从 IV 开始连续解密，每次保存实际收到的密文供下一条使用，不进行纠错或重传。'],
      ['恢复起点', '从受干扰的第 6 条开始查找，填写第一条“自身及其后全部解密正确”的消息序号。请自行比较 Pᵢ′ 与 Pᵢ，判断具体哪些 bit 改变。'],
      ['教学运算', '继续使用本题的可逆教学变换；具体错误位须按给定的 E/D 计算。']
    ],
    fields: [
      { id: 'receivedCiphertext', label: '接收方收到的第 6 条密文 C6′', placeholder: '翻转指定 bit 后的 8 位字符串', answer: '01110001' },
      { id: 'restoredPlaintexts', label: '接收方的十条解密结果 P1′～P10′', placeholder: '按消息序号，每行填写 8 位', help: '填接收方实际算出的结果，包括与原文不同的结果。', answer: '01101001\n10110100\n00111100\n11100010\n01010111\n10111001\n01010110\n11000101\n01110010\n10101101', multiline: true, rows: 10 },
      { id: 'affectedMessages', label: '与原明文不同的消息序号', placeholder: '按升序填序号，用空格分隔', help: '只填写序号，不加逗号或其他文字。', answer: '6 7' },
      { id: 'recoveryStart', label: '持续恢复正确的起始消息序号', placeholder: '从第 6 条开始查找，填一个十进制整数', answer: '8' }
    ],
    principle: '令 <code>C₀′ = IV</code>。接收方执行 <code>Pᵢ′ = Dₖ(Cᵢ′) ⊕ Cᵢ₋₁′</code>。把收到的密文与发送的密文逐项对照，检查哪一次运算的输入仍包含那一位错误。',
    implementation: '复制完整的正确密文序列，再只对第 6 项异或 <code>01000000</code>。独立模拟接收方：从 IV 开始，每解密一条，都保存刚收到的密文。逐条将结果与原明文比较。',
    solutionAnswer: 'C6′ = 01110001\nP1′ = 01101001\nP2′ = 10110100\nP3′ = 00111100\nP4′ = 11100010\nP5′ = 01010111\nP6′ = 10111001\nP7′ = 01010110\nP8′ = 11000101\nP9′ = 01110010\nP10′ = 10101101\n受影响消息 = 6 7\n恢复起点 = 8',
    solutionExplain: '<p>错误向量为 <code>δ = 01000000</code>。因此 <code>C6′ = 00110001 ⊕ δ = 01110001</code>。前五条的输入没有改变，解密结果都正确。</p><p>第六条先执行 D。循环右移使错误向量变成 <code>00100000</code>，再与相同的 K、C5 异或不会改变这个差异。所以 <code>P6′ = P6 ⊕ 00100000 = 10111001</code>，从左数第 3 位出错。</p><p>第七条的 C7 正确，但反馈使用的是 C6′，因此 <code>P7′ = P7 ⊕ δ = 01010110</code>，第 2 位出错。第八条使用正确的 C8 与 C7，已经没有错误输入；第八至第十条均恢复正确。这里的恢复只指后续消息，已经出错的第六、七条并未被纠正。</p><p>本题的 E/D 只有异或与循环移位，没有真实分组密码的雪崩效应，因而可精确定位上述错误位。使用强分组密码时，CBC 当前块通常会出现多位错误，下一块则在与密文错误相同的位置翻转。参见 <a href="https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-38a.pdf#page=28">NIST SP 800-38A 附录 D</a>。</p>',
    solutionCode: [
      'key, iv = "10100110", "11001010"',
      'plaintexts = "01101001 10110100 00111100 11100010 01010111 10011001 00010110 11000101 01110010 10101101".split()',
      'ciphertexts = "00001010 00110000 01010101 00100010 10100111 00110001 00000011 11000000 00101000 01000110".split()',
      '',
      'def xor(a, b):',
      '    return "".join("0" if x == y else "1" for x, y in zip(a, b))',
      '',
      'def decrypt(block):',
      '    return xor(block[-1] + block[:-1], key)',
      '',
      'received = ciphertexts.copy()',
      'received[5] = xor(received[5], "01000000")',
      'print(f"C6′ = {received[5]}")',
      'previous, restored = iv, []',
      'for i, cipher in enumerate(received, 1):',
      '    plain = xor(decrypt(cipher), previous)',
      '    restored.append(plain)',
      '    print(f"P{i}′ = {plain}")',
      '    previous = cipher',
      '',
      'affected = [str(i) for i, (a, b) in enumerate(zip(plaintexts, restored), 1) if a != b]',
      'recovery = next(i for i in range(6, 11) if restored[i-1:] == plaintexts[i-1:])',
      'print("受影响消息 = " + " ".join(affected))',
      'print(f"恢复起点 = {recovery}")'
    ].join('\n')
  },
  {
    id: '07',
    slug: 'cfb-bit-error',
    family: 'Block cipher',
    title: 'CFB：一位传输错误会影响哪些消息？',
    shortTitle: 'CFB 错误传播',
    difficulty: '进阶',
    topic: '单比特错误传播',
    description: '沿用练习 04 的十条消息，追踪一位密文错误对接收方的影响。',
    objective: '发送方使用练习 04 的明文、IV、K 和 E/D，连续加密十条 8 位消息，CFB 的分组长度与反馈长度均为 8 位。第 6 条密文 C6 在传输过程中受到干扰，从左往右第 2 个 bit 翻转（0 变 1，1 变 0）。其余密文均正确到达。接收方未检测或纠正这个错误，仍按收到的密文顺序进行 CFB 解密。请计算收到的 C6′、十条解密结果 P1′～P10′，找出与原明文不同的消息，并判断从哪一条开始，其自身及后续消息都恢复正确。',
    submission: '提交收到的 C6′、十条解密结果、所有受影响消息的序号，以及持续恢复正确的起始序号。二进制结果保留 8 位；多条结果按序用换行或空格分隔，不加标签。',
    data: [
      { label: '初始化向量 IV（与练习 04 相同）', value: '10110010' },
      { label: '密钥 K（与练习 04 相同）', value: '01011001' },
      { label: 'E 与 D 的操作（与练习 04 相同）', value: 'Eₖ(X)：先将 X 与 K 逐位异或，再循环左移 1 位（最左位移到最右端）。\nDₖ(Y)：先将 Y 循环右移 1 位（最右位移到最左端），再与 K 逐位异或。\nCFB 的加密和解密都使用 Eₖ，不调用 Dₖ。' },
      { label: '发送端的原明文与正确密文（尚未受干扰）', type: 'blocks', rows: [
        ['10010110', '01000001'],
        ['00101101', '00011101'],
        ['11010011', '01011011'],
        ['01101000', '01101100'],
        ['11100101', '10001111'],
        ['01001011', '11100110'],
        ['10110110', '11001001'],
        ['00011100', '00111101'],
        ['11000011', '00001011'],
        ['01111010', '11011110']
      ] }
    ],
    format: [
      ['符号', '<code>Pᵢ</code>、<code>Cᵢ</code> 是发送端的原明文与正确密文；<code>Cᵢ′</code> 是接收端实际收到的密文，<code>Pᵢ′</code> 是由它解密出的结果。位编号从最左边的第 1 位开始。'],
      ['干扰位置', '只有传输中的 <code>C6</code> 被翻转一位，IV、K 和其余密文均未改变，也没有分组丢失。发送方已经按正确密文生成完整序列，不会用受干扰的 C6′ 重新加密后续消息。'],
      ['接收方', '采用完整 8 位密文反馈。接收方从 IV 开始连续解密，每次将寄存器整体替换为实际收到的密文，不进行纠错或重传。'],
      ['恢复起点', '从受干扰的第 6 条开始查找，填写第一条“自身及其后全部解密正确”的消息序号。请自行比较 Pᵢ′ 与 Pᵢ，判断具体哪些 bit 改变。'],
      ['教学运算', '继续使用本题的可逆教学变换；具体错误位须按给定的 E/D 计算。']
    ],
    fields: [
      { id: 'receivedCiphertext', label: '接收方收到的第 6 条密文 C6′', placeholder: '翻转指定 bit 后的 8 位字符串', answer: '10100110' },
      { id: 'restoredPlaintexts', label: '接收方的十条解密结果 P1′～P10′', placeholder: '按消息序号，每行填写 8 位', help: '填接收方实际算出的结果，包括与原文不同的结果。', answer: '10010110\n00101101\n11010011\n01101000\n11100101\n00001011\n00110110\n00011100\n11000011\n01111010', multiline: true, rows: 10 },
      { id: 'affectedMessages', label: '与原明文不同的消息序号', placeholder: '按升序填序号，用空格分隔', help: '只填写序号，不加逗号或其他文字。', answer: '6 7' },
      { id: 'recoveryStart', label: '持续恢复正确的起始消息序号', placeholder: '从第 6 条开始查找，填一个十进制整数', answer: '8' }
    ],
    principle: '令 <code>C₀′ = IV</code>。接收方执行 <code>Pᵢ′ = Cᵢ′ ⊕ Eₖ(Cᵢ₋₁′)</code>。分别检查本条收到的密文和本条使用的反馈值是否与发送方一致。',
    implementation: '复制完整的正确密文序列，再只对第 6 项异或 <code>01000000</code>。接收方每次先用 E 处理当前寄存器，再与收到的密文异或；最后把寄存器整体替换为刚收到的密文。',
    solutionAnswer: 'C6′ = 10100110\nP1′ = 10010110\nP2′ = 00101101\nP3′ = 11010011\nP4′ = 01101000\nP5′ = 11100101\nP6′ = 00001011\nP7′ = 00110110\nP8′ = 00011100\nP9′ = 11000011\nP10′ = 01111010\n受影响消息 = 6 7\n恢复起点 = 8',
    solutionExplain: '<p>错误向量为 <code>δ = 01000000</code>，所以 <code>C6′ = 11100110 ⊕ δ = 10100110</code>。前五条的输入没有改变，解密结果都正确。</p><p>第六条仍使用正确的 C5 生成密钥流，因此密文中的错误直接传到相同位置：<code>P6′ = P6 ⊕ δ = 00001011</code>，从左数第 2 位出错。</p><p>第七条使用受干扰的 C6′ 生成密钥流。E 先异或相同的 K，再循环左移一位，因此密钥流的差异为 <code>10000000</code>。所以 <code>P7′ = P7 ⊕ 10000000 = 00110110</code>，第 1 位出错。</p><p>第七条解密结束后，寄存器整体被正确的 C7 替换；第八条使用正确的 C8 与 E(C7)，第八至第十条均恢复正确。已经出错的第六、七条并未被纠正。与练习 06 对照，两题受影响的消息相同，但错误进入 E/D 与异或节点的先后位置不同。</p><p>“第七条只有第 1 位出错”取决于本题的简化 E。使用强分组密码时，CFB 当前段仍在密文出错的相同位置翻转，后续受影响段通常出现多位错误；影响多少段取决于反馈长度，本题是整块反馈。参见 <a href="https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-38a.pdf#page=28">NIST SP 800-38A 附录 D</a>。</p>',
    solutionCode: [
      'key, iv = "01011001", "10110010"',
      'plaintexts = "10010110 00101101 11010011 01101000 11100101 01001011 10110110 00011100 11000011 01111010".split()',
      'ciphertexts = "01000001 00011101 01011011 01101100 10001111 11100110 11001001 00111101 00001011 11011110".split()',
      '',
      'def xor(a, b):',
      '    return "".join("0" if x == y else "1" for x, y in zip(a, b))',
      '',
      'def encrypt(block):',
      '    mixed = xor(block, key)',
      '    return mixed[1:] + mixed[0]',
      '',
      'received = ciphertexts.copy()',
      'received[5] = xor(received[5], "01000000")',
      'print(f"C6′ = {received[5]}")',
      'previous, restored = iv, []',
      'for i, cipher in enumerate(received, 1):',
      '    plain = xor(cipher, encrypt(previous))',
      '    restored.append(plain)',
      '    print(f"P{i}′ = {plain}")',
      '    previous = cipher',
      '',
      'affected = [str(i) for i, (a, b) in enumerate(zip(plaintexts, restored), 1) if a != b]',
      'recovery = next(i for i in range(6, 11) if restored[i-1:] == plaintexts[i-1:])',
      'print("受影响消息 = " + " ".join(affected))',
      'print(f"恢复起点 = {recovery}")'
    ].join('\n')
  }
];

const elements = {
  list: document.querySelector('#exercise-list'),
  progressCount: document.querySelector('#progress-count'),
  progressBar: document.querySelector('#progress-bar'),
  breadcrumb: document.querySelector('#breadcrumb-current'),
  kicker: document.querySelector('#challenge-kicker'),
  title: document.querySelector('#challenge-title'),
  difficulty: document.querySelector('#challenge-difficulty'),
  topic: document.querySelector('#topic-chip'),
  objective: document.querySelector('#challenge-objective'),
  dataList: document.querySelector('#data-list'),
  submission: document.querySelector('#submission-target'),
  fields: document.querySelector('#answer-fields'),
  form: document.querySelector('#answer-form'),
  feedback: document.querySelector('#answer-feedback'),
  clear: document.querySelector('#clear-answer'),
  next: document.querySelector('#next-exercise'),
  notes: document.querySelector('#exercise-notes'),
  principle: document.querySelector('#principle-panel'),
  implementation: document.querySelector('#implementation-panel'),
  showSolution: document.querySelector('#show-solution'),
  solution: document.querySelector('#solution-content')
};

const storageKey = 'cyber-studio-crypto-completed';
let completed = loadCompleted();
let activeIndex = indexFromHash();

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function loadCompleted() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return new Set(Array.isArray(stored)
      ? stored.filter((slug) => exercises.some((exercise) => exercise.slug === slug))
      : []);
  } catch {
    return new Set();
  }
}

function saveCompleted() {
  try {
    localStorage.setItem(storageKey, JSON.stringify([...completed]));
  } catch {
    // Progress persistence is optional when a browser restricts file:// storage.
  }
}

function indexFromHash() {
  const slug = window.location.hash.replace(/^#/, '');
  const found = exercises.findIndex((exercise) => exercise.slug === slug);
  return found >= 0 ? found : 0;
}

function renderList() {
  elements.list.innerHTML = exercises.map((exercise, index) => {
    const state = [
      'exercise-button',
      index === activeIndex ? 'active' : '',
      completed.has(exercise.slug) ? 'complete' : ''
    ].filter(Boolean).join(' ');
    return '<li><button class="' + state + '" type="button" data-index="' + index + '">' +
      '<span class="exercise-number">' + exercise.id + '</span>' +
      '<span class="exercise-name">' + escapeHtml(exercise.shortTitle) + '</span>' +
      '<span class="exercise-check" aria-label="' + (completed.has(exercise.slug) ? '已完成' : '未完成') + '">✓</span>' +
      '</button></li>';
  }).join('');

  elements.list.querySelectorAll('.exercise-button').forEach((button) => {
    button.addEventListener('click', () => selectExercise(Number(button.dataset.index)));
  });
}

function renderData(exercise) {
  const diagram = exercise.diagram;
  elements.dataList.innerHTML = (diagram
    ? '<figure class="exercise-diagram"><a href="' + escapeHtml(diagram.src) + '" target="_blank" rel="noopener" title="查看大图">' +
      '<img src="' + escapeHtml(diagram.src) + '" alt="' + escapeHtml(diagram.alt) + '" width="' + diagram.width + '" height="' + diagram.height + '"></a>' +
      '<figcaption>' + escapeHtml(diagram.caption) + '<span>点击查看大图 ↗</span></figcaption></figure>'
    : '') + exercise.data.map((item, index) => {
    if (item.type === 'download') {
      return '<a class="download-link" href="' + escapeHtml(item.href) + '" download="' + escapeHtml(item.filename) + '">' +
        '<span>' + escapeHtml(item.filename) + '</span><span>下载文件 ↓</span></a>';
    }
    if (item.type === 'blocks') {
      return '<div class="block-data"><table class="block-table"><caption>' + escapeHtml(item.label) + '</caption>' +
        '<thead><tr><th scope="col">序号 i</th><th scope="col">明文 Pᵢ</th><th scope="col">密文 Cᵢ</th></tr></thead><tbody>' +
        item.rows.map((row, rowIndex) => '<tr><th scope="row">' + (rowIndex + 1) + '</th>' +
          row.map((value) => '<td>' + (value === null ? '<span class="block-unknown">待求</span>' : '<code>' + escapeHtml(value) + '</code>') + '</td>').join('') +
          '</tr>').join('') + '</tbody></table></div>';
    }
    return '<div class="data-block">' +
      '<div class="data-label"><span>' + escapeHtml(item.label) + '</span>' +
      '<button class="copy-text-button" type="button" data-copy-index="' + index + '">复制</button></div>' +
      '<pre class="data-value">' + escapeHtml(item.value) + '</pre></div>';
  }).join('');

  elements.dataList.querySelectorAll('[data-copy-index]').forEach((button) => {
    button.addEventListener('click', async () => {
      const item = exercise.data[Number(button.dataset.copyIndex)];
      await copyText(item.value, button);
    });
  });
}

function renderFields(exercise) {
  elements.fields.innerHTML = exercise.fields.map((field) => {
    const input = field.multiline
      ? '<textarea id="field-' + field.id + '" name="' + field.id + '" placeholder="' + escapeHtml(field.placeholder) + '"' + (field.rows ? ' rows="' + field.rows + '"' : '') + ' spellcheck="false"></textarea>'
      : '<input id="field-' + field.id + '" name="' + field.id + '" type="text" placeholder="' + escapeHtml(field.placeholder) + '" autocomplete="off" spellcheck="false">';
    return '<div class="answer-field"><label for="field-' + field.id + '">' + escapeHtml(field.label) + '</label>' +
      input + (field.help ? '<p class="field-help">' + escapeHtml(field.help) + '</p>' : '') + '</div>';
  }).join('');
}

function renderNotes(exercise) {
  elements.notes.innerHTML = '<h4>题目约定</h4><ul>' + exercise.format.map((row) =>
    '<li>' + row[1] + '</li>'
  ).join('') + '</ul>';
}

function renderSolution(exercise) {
  elements.solution.innerHTML =
    '<div class="solution-answer">' + escapeHtml(exercise.solutionAnswer) + '</div>' +
    '<h4>为什么这样做</h4>' + exercise.solutionExplain +
    '<h4>参考实现</h4><pre class="solution-code">' + escapeHtml(exercise.solutionCode) + '</pre>';
}

function closeDisclosures() {
  document.querySelectorAll('.disclosure-button').forEach((button) => {
    button.setAttribute('aria-expanded', 'false');
    button.querySelector('b').textContent = '＋';
  });
  document.querySelectorAll('.disclosure-panel').forEach((panel) => {
    panel.hidden = true;
  });
  elements.showSolution.setAttribute('aria-expanded', 'false');
  elements.showSolution.textContent = '查看答案与解析';
  elements.solution.hidden = true;
}

function renderExercise() {
  const exercise = exercises[activeIndex];
  document.title = exercise.shortTitle + ' · Crypto Lab';
  elements.breadcrumb.textContent = '练习 ' + exercise.id;
  elements.kicker.textContent = 'EXERCISE ' + exercise.id + ' · ' + exercise.family;
  elements.title.textContent = exercise.title;
  elements.difficulty.textContent = exercise.difficulty;
  elements.topic.textContent = exercise.topic;
  elements.objective.textContent = exercise.objective;
  elements.submission.textContent = exercise.submission;
  elements.principle.innerHTML = exercise.principle;
  elements.implementation.innerHTML = exercise.implementation;
  elements.feedback.textContent = '';
  elements.feedback.className = 'answer-feedback';
  elements.next.hidden = true;
  elements.next.textContent = activeIndex === exercises.length - 1 ? '返回第一题 ↻' : '进入下一题 →';

  renderData(exercise);
  renderFields(exercise);
  renderNotes(exercise);
  renderSolution(exercise);
  closeDisclosures();
  renderList();
  updateProgress();
}

function selectExercise(index) {
  activeIndex = Math.max(0, Math.min(exercises.length - 1, index));
  const slug = exercises[activeIndex].slug;
  if (window.location.hash !== '#' + slug) {
    history.pushState(null, '', '#' + slug);
  }
  renderExercise();
  document.querySelector('.crypto-content').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function normalize(value) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function checkAnswer(exercise) {
  const values = {};
  let hasEmpty = false;
  exercise.fields.forEach((field) => {
    const value = elements.form.elements[field.id].value;
    if (!value.trim()) hasEmpty = true;
    values[field.id] = normalize(value);
  });
  if (hasEmpty) {
    return { ok: false, message: '请先填写所有要求提交的内容。' };
  }
  const ok = exercise.fields.every((field) => values[field.id] === normalize(field.answer));
  return ok
    ? { ok: true, message: '答案正确。' }
    : { ok: false, message: '还没有匹配。请检查计算结果和题目约定。' };
}

function updateProgress() {
  const count = completed.size;
  elements.progressCount.textContent = count + ' / ' + exercises.length;
  elements.progressBar.style.width = (count / exercises.length * 100) + '%';
}

async function copyText(value, button) {
  let copied = false;
  try {
    await navigator.clipboard.writeText(value);
    copied = true;
  } catch {
    const helper = document.createElement('textarea');
    helper.value = value;
    helper.style.position = 'fixed';
    helper.style.opacity = '0';
    document.body.appendChild(helper);
    helper.select();
    copied = document.execCommand('copy');
    helper.remove();
  }
  const original = button.textContent;
  button.textContent = copied ? '已复制' : '复制失败';
  window.setTimeout(() => { button.textContent = original; }, 1200);
}

elements.form.addEventListener('submit', (event) => {
  event.preventDefault();
  const exercise = exercises[activeIndex];
  const result = checkAnswer(exercise);
  elements.feedback.textContent = result.message;
  elements.feedback.className = 'answer-feedback ' + (result.ok ? 'success' : 'error');
  elements.next.hidden = !result.ok;
  if (result.ok) {
    completed.add(exercise.slug);
    saveCompleted();
    renderList();
    updateProgress();
  }
});

elements.clear.addEventListener('click', () => {
  elements.form.reset();
  elements.feedback.textContent = '';
  elements.feedback.className = 'answer-feedback';
  elements.next.hidden = true;
  const firstField = elements.fields.querySelector('input, textarea');
  if (firstField) firstField.focus();
});

elements.next.addEventListener('click', () => {
  selectExercise((activeIndex + 1) % exercises.length);
});

document.querySelectorAll('.disclosure-button').forEach((button) => {
  button.addEventListener('click', () => {
    const panel = document.querySelector('#' + button.dataset.panel);
    const expanded = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!expanded));
    button.querySelector('b').textContent = expanded ? '＋' : '−';
    panel.hidden = expanded;
  });
});

elements.showSolution.addEventListener('click', () => {
  const expanded = elements.showSolution.getAttribute('aria-expanded') === 'true';
  elements.showSolution.setAttribute('aria-expanded', String(!expanded));
  elements.showSolution.textContent = expanded ? '查看答案与解析' : '收起答案与解析';
  elements.solution.hidden = expanded;
});

window.addEventListener('hashchange', () => {
  const nextIndex = indexFromHash();
  if (nextIndex !== activeIndex) {
    activeIndex = nextIndex;
    renderExercise();
  }
});

renderExercise();
if (!window.location.hash) {
  history.replaceState(null, '', '#' + exercises[0].slug);
}
