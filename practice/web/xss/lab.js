const stages = [];

// 三个教材场景，后续关卡由 course-stages.js 提供。
stages.unshift(
  {
    id: '0xA0', title: '反射型 XSS', difficulty: '入门',
    description: '课程平台把搜索词放入结果页。观察请求中的输入如何随响应回到浏览器。',
    principle: '反射型 XSS 的可控内容随请求进入应用，又被写入响应。风险发生在浏览器把这段内容当作页面结构或脚本解析时。',
    hint: '先看生成的 HTML：搜索词位于搜索结果说明中。试着让输入产生一个能触发教学提示的元素。',
    answer: '<svg onload=alert(1)>',
    explanation: '应用将搜索词直接放进 HTML。浏览器解析出新元素后触发事件；安全实现应将搜索词作为文本输出并进行上下文编码。',
    starter: '网络协议', mechanism: 'reflected',
    codeExample: `// 仅展示与搜索词有关的页面片段；导航和课程卡片已省略。
function render(input) {
  return '<p class="course-query">' +
    '与 <strong>' + input + '</strong> 相关的课程' +
    '</p>';
}`,
    render: function render(input) {
      return '<main class="course-preview"><header class="course-top"><b><span class="course-logo">N</span>网络安全课程平台</b><span class="course-nav">课程资源　　我的学习</span></header><section class="course-main"><div class="course-breadcrumb">课程资源 / 课程搜索</div><h2>探索课程</h2><p class="course-lead">搜索感兴趣的课程，开始学习网络协议与安全。</p><div class="course-search"><span class="course-search-icon">⌕</span><span>输入课程名称或关键词</span><b>搜索</b></div><div class="course-results"><div class="course-results-head"><h3>搜索结果</h3><span>找到 1 门课程</span></div><p class="course-query">与 <strong>' + input + '</strong> 相关的课程</p><article class="course-card"><div class="course-cover"><span>NETWORK<br>SECURITY</span></div><div class="course-card-body"><small>网络安全 · 基础课程</small><h4>网络协议安全分析</h4><p>从协议原理出发，理解常见安全问题与防护方法。</p><span class="course-tag">章节学习</span><span class="course-tag">交互实验</span></div><span class="course-more">查看课程 →</span></article></div></section></main>';
    }
  },
  {
    id: '0xA1', title: '存储型 XSS', difficulty: '基础',
    description: '先保存简介，再以访问者身份打开；观察输入的保存和触发是两个阶段。',
    principle: '存储型 XSS 中，攻击内容先被保存，之后展示给访问者。这里仅在当前页面内模拟保存，不连接服务器或其他用户。',
    hint: '保存后再点击“访问者查看”。简介在 HTML 元素内部被解释；尝试插入能够触发教学提示的元素。',
    answer: '<svg onload=alert(1)>',
    explanation: '内容先保存在本地模拟状态，随后访问者打开简介时被当作 HTML 解析。读取已有数据时仍需在输出位置进行安全处理。',
    starter: '我正在学习网络协议安全。', mechanism: 'stored',
    codeExample: `// 模拟保存的简介由访问者页面读取；其他页面元素已省略。
function render(savedProfile) {
  return '<p class="profile-intro">' +
    savedProfile +
    '</p>';
}`,
    render: function render(input) {
      return '<main class="course-preview"><header class="course-top"><b><span class="course-logo">N</span>网络安全课程平台</b><span class="course-nav">课程资源　　学习社区</span></header><section class="course-main"><div class="course-breadcrumb">学习社区 / 个人主页</div><div class="profile-head"><div class="profile-avatar">A</div><div><h2>学生主页</h2><p class="course-lead">Alice · 网络安全学习者</p></div><span class="profile-badge">学习中</span></div><article class="profile-card"><div class="course-results-head"><h3>个人简介</h3><span>对访问者可见</span></div><p class="profile-intro">' + input + '</p></article><article class="profile-card"><h3>正在学习</h3><div class="profile-course"><span class="profile-course-icon">▤</span><div><b>网络协议安全分析</b><small>了解协议原理与常见安全问题</small></div><span class="course-tag">进行中</span></div></article></section></main>';
    }
  },
  {
    id: '0xA2', title: 'DOM 型 XSS', difficulty: '基础',
    description: '前端读取页面片段并更新课程提示，观察数据如何进入 DOM。',
    principle: 'DOM 型 XSS 可在前端处理数据时形成：脚本读取可控数据，再把它交给会解析 HTML 的接口；不依赖服务端将输入插入响应。',
    hint: '观察前端更新代码：课程提示由 innerHTML 写入。尝试使写入内容创建一个带事件的元素。',
    answer: '<svg onload=alert(1)>',
    explanation: '示例使用 textContent 安全承载输入，再由前端脚本读取并赋给 innerHTML，浏览器解析时创建元素。普通文字应直接使用 textContent。',
    starter: '网络安全基础', mechanism: 'dom',
    render: function render(input) {
      return '<main class="course-preview"><header class="course-top"><b><span class="course-logo">N</span>网络安全课程平台</b><span class="course-nav">课程资源　　我的学习</span></header><section class="course-main"><div class="course-breadcrumb">我的学习 / 课程导航</div><h2>继续学习</h2><p class="course-lead">根据当前页面中的课程信息，为你展示学习提示。</p><article class="profile-card"><div class="course-results-head"><h3>当前学习内容</h3><span>课程导航</span></div><div class="course-notice"><small>正在查看</small><strong id="notice"></strong></div><p class="course-footnote">选择章节后，可继续阅读教材并完成配套练习。</p></article><div class="course-mini-links"><span>教材阅读</span><span>原理图解</span><span>配套练习</span></div></section></main>';
    }
  }
);
stages.push(...courseXssStages);
const storageKey = 'cyberStudio.xss.completed';
const elements = {
  stageList: document.querySelector('#stage-list'),
  progressCount: document.querySelector('#progress-count'),
  progressBar: document.querySelector('#progress-bar'),
  kicker: document.querySelector('#challenge-kicker'),
  title: document.querySelector('#challenge-title'),
  description: document.querySelector('#challenge-description'),
  difficulty: document.querySelector('#challenge-difficulty'),
  input: document.querySelector('#payload-input'),
  charCount: document.querySelector('#char-count'),
  run: document.querySelector('#run-preview'),
  reset: document.querySelector('#reset-input'),
  frame: document.querySelector('#preview-frame'),
  address: document.querySelector('#address-text'),
  previewStatus: document.querySelector('#preview-status'),
  serverCode: document.querySelector('#server-code'),
  rawOutput: document.querySelector('#raw-output'),
  principle: document.querySelector('#principle-text'),
  hint: document.querySelector('#hint-text'),
  answerPayload: document.querySelector('#answer-payload'),
  answerExplanation: document.querySelector('#answer-explanation'),
  principleDetails: document.querySelector('#principle-details'),
  answerDetails: document.querySelector('#answer-details'),
  copyCode: document.querySelector('#copy-code'),
  copyOutput: document.querySelector('#copy-output'),
  copyAnswer: document.querySelector('#copy-answer'),
  useAnswer: document.querySelector('#use-answer'),
  statusBanner: document.querySelector('#status-banner'),
  nextStage: document.querySelector('#next-stage'),
  toast: document.querySelector('#toast')
};

let currentIndex = 0;
let completed = loadCompleted();
let toastTimer;
let previewRun = 0;
let latestOutput = '';
let savedProfile = '';
let profileSubmitted = false;
let profileViewing = false;
let unsafeObservedInput = null;
let activeAttempt = null;
const storedActions = document.querySelector('#stored-actions');
const storedStatus = document.querySelector('#stored-status');
const defenseActions = document.querySelector('#defense-actions');
const defenseMode = document.querySelector('#defense-mode');
const defenseStatus = document.querySelector('#defense-status');

function loadCompleted() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return new Set(Array.isArray(value) ? value : []);
  } catch {
    return new Set();
  }
}

function saveCompleted() {
  try {
    localStorage.setItem(storageKey, JSON.stringify([...completed]));
  } catch {
    // The lab still works when storage is disabled.
  }
}

function stageCode(stage) {
  if (stage.defense) {
    const safe = defenseMode.value === 'safe';
    if (stage.defense.kind === 'dom-text') return `// 不可信的输入通过前端更新页面。\nconst value = readInput();\n\n// ${safe ? '作为文字写入' : '解析为 HTML'}\nprobe.${safe ? 'textContent' : 'innerHTML'} = value;`;
    const isAttr = stage.defense.kind === 'attribute';
    const tag = isAttr ? 'input' : 'p';
    const before = isAttr ? '<input id="defense-probe" value="' : '<p id="defense-probe">';
    const after = isAttr ? '">' : '</p>';
    return `// 对照示意：${safe ? '按输出上下文编码' : '直接拼接输入'}。\nfunction render(input) {\n  return ${JSON.stringify(before)} +\n    ${safe ? 'htmlEscape(input)' : 'input'} +\n    ${JSON.stringify(after)};\n}\n// 当前输出位置：${tag}`;
  }
  if (stage.mechanism === 'dom') {
    return `// 示意：前端先读取可控内容，再更新页面。
const value = readFragment();

// 不安全：innerHTML 会将内容解析为 HTML。
notice.innerHTML = value;`;
  }
  if (stage.codeExample) return stage.codeExample;
  return stage.render.toString()
    .replace(/^function render/, 'function render')
    .replace(/\n {6}/g, '\n');
}

// 只创建文本节点和样式节点，输入内容不会被当作代码区的 HTML 执行。
function paintCode(target, text, language) {
  const pattern = language === 'html'
    ? /<!--[\s\S]*?-->|<\/?[a-zA-Z][\w:-]*|\/?>|\b[a-zA-Z_:][\w:.-]*(?=\s*=)|"[^"]*"|'[^']*'/g
    : /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:function|return|const|let|if|else|new|true|false|null)\b/g;
  const fragment = document.createDocumentFragment();
  let cursor = 0, match;
  while ((match = pattern.exec(text))) {
    fragment.append(document.createTextNode(text.slice(cursor, match.index)));
    const token = match[0];
    const span = document.createElement('span');
    span.className = 'syntax-' + (token.startsWith('//') || token.startsWith('/*') || token.startsWith('<!--') ? 'comment'
      : token.startsWith('"') || token.startsWith("'") || token.startsWith('`') ? 'string'
        : language === 'html' ? (token.startsWith('<') || token === '>' || token === '/>' ? 'tag' : 'attribute') : 'keyword');
    span.textContent = token;
    fragment.append(span);
    cursor = match.index + token.length;
  }
  fragment.append(document.createTextNode(text.slice(cursor)));
  target.replaceChildren(fragment);
}

function formatHtmlForDisplay(value) {
  // 此格式只用于阅读，预览和复制始终使用原始 HTML。
  const tokens = value.match(/<!--[\s\S]*?-->|<\/?[a-zA-Z][\w:-]*(?:\s+(?:"[^"]*"|'[^']*'|[^'">])*)?\s*\/?>|[^<]+|</g) || [];
  const voidTags = new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
  const lines = []; let depth = 0, previous = '';
  for (const token of tokens) {
    const tag = token.match(/^<\s*(\/?)\s*([a-zA-Z][\w:-]*)/);
    if (!tag) {
      if (lines.length && previous === 'open') lines[lines.length - 1] += token;
      else lines.push('  '.repeat(depth) + token);
      previous = 'text';
      continue;
    }
    const closing = Boolean(tag[1]);
    if (closing) depth = Math.max(0, depth - 1);
    if (closing && previous === 'text' && lines.length) lines[lines.length - 1] += token;
    else lines.push('  '.repeat(depth) + token);
    const selfClosing = closing || /\/\s*>$/.test(token) || voidTags.has(tag[2].toLowerCase());
    if (!selfClosing) depth++;
    previous = closing ? 'close' : selfClosing ? 'void' : 'open';
  }
  return lines.join('\n');
}

function renderStageList() {
  elements.stageList.innerHTML = '';
  stages.forEach((stage, index) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'stage-button';
    button.dataset.index = String(index);
    const number = String(index + 1).padStart(2, '0');
    button.setAttribute('aria-label', `第 ${number} 关 ${stage.title}`);
    button.innerHTML = `
      <span class="stage-id">${number}</span>
      <span class="stage-name">${stage.title}</span>
      <span class="stage-check" aria-hidden="true">✓</span>
    `;
    button.addEventListener('click', () => selectStage(index));
    item.appendChild(button);
    elements.stageList.appendChild(item);
  });
  updateStageListState();
}

function updateStageListState() {
  const buttons = elements.stageList.querySelectorAll('.stage-button');
  buttons.forEach((button, index) => {
    button.classList.toggle('active', index === currentIndex);
    button.classList.toggle('complete', completed.has(stages[index].id));
    button.setAttribute('aria-current', index === currentIndex ? 'step' : 'false');
  });
  const completedCount = stages.filter((stage) => completed.has(stage.id)).length;
  elements.progressCount.textContent = `${completedCount} / ${stages.length}`;
  elements.progressBar.style.width = `${(completedCount / stages.length) * 100}%`;
}

function selectStage(index) {
  currentIndex = Math.max(0, Math.min(index, stages.length - 1));
  const stage = stages[currentIndex];
  savedProfile = ''; profileSubmitted = false; profileViewing = false;
  unsafeObservedInput = null; activeAttempt = null;
  defenseActions.hidden = !stage.defense;
  defenseMode.value = 'unsafe';
  defenseStatus.textContent = '先在不安全处理下观察风险，再切换安全处理并使用相同输入。';
  storedActions.hidden = stage.mechanism !== 'stored';
  elements.run.hidden = stage.mechanism === 'stored';
  elements.useAnswer.textContent = stage.mechanism === 'stored' ? '填入参考内容' : '填入答案并运行';
  storedStatus.textContent = '尚未提交简介；保存后可切换到访问者视角。';
  elements.kicker.textContent = `XSS 实验 · 第 ${String(currentIndex + 1).padStart(2, '0')} 关`;
  elements.title.textContent = stage.title;
  elements.description.textContent = stage.description;
  elements.difficulty.textContent = stage.difficulty;
  paintCode(elements.serverCode, stageCode(stage), 'javascript');
  document.querySelector('#code-heading').textContent = stage.mechanism === 'dom' ? '前端代码片段' : stage.mechanism ? '页面生成代码片段' : '服务端 render(input)';
  document.querySelector('#output-heading').textContent = stage.mechanism ? '生成的 HTML' : '生成的 HTML（不含页面外壳）';
  elements.principle.textContent = stage.principle;
  elements.hint.textContent = stage.hint;
  elements.answerPayload.textContent = stage.answer;
  elements.answerExplanation.textContent = stage.explanation;
  elements.principleDetails.open = false;
  elements.answerDetails.open = false;
  elements.input.value = stage.starter;
  elements.statusBanner.classList.remove('visible');
  elements.previewStatus.classList.remove('success');
  updateStageListState();
  updateCharCount();
  runPreview();
  history.replaceState(null, '', `#${stage.id}`);
  const activeButton = elements.stageList.querySelector(`[data-index="${currentIndex}"]`);
  activeButton?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function updateCharCount() {
  elements.charCount.textContent = String(elements.input.value.length);
}

function buildPreviewDocument(output, stage, runId, input, mode) {
  const previewContent = stage.mechanism ? output : `<main class="course-preview"><header class="course-top"><b><span class="course-logo">N</span>网络安全课程平台</b><span class="course-nav">课程资源　　我的学习</span></header><section class="course-main"><div class="course-breadcrumb">实践练习 / 页面交互</div><h2>课程互动页面</h2><p class="course-lead">在页面中观察用户输入经过处理后的呈现方式。</p><article class="profile-card"><div class="course-results-head"><h3>${escapeText(stage.title)}</h3><span>实验预览</span></div><div class="course-experiment">${output}</div><p class="course-footnote">页面中的内容由当前关卡的输入和处理逻辑生成。</p></article><div class="course-mini-links"><span>教材阅读</span><span>原理提示</span><span>配套练习</span></div></section></main>`;
  const defenseCheck = stage.defense && mode === 'safe' ? `
      window.addEventListener('load', () => {
        const probe = document.getElementById('defense-probe');
        const expected = ${JSON.stringify(input).replace(/</g, '\\u003c')};
        const actual = probe && ${stage.defense.kind === 'attribute' ? 'probe.value' : 'probe.textContent'};
        const noElements = probe && ${stage.defense.kind === 'attribute' ? "!document.querySelector('.course-experiment svg, .course-experiment script')" : 'probe.children.length === 0'};
        report('defense-check', actual === expected && noElements ? 'safe' : 'unexpected');
      });` : '';
  const policy = [
    "default-src 'none'",
    "script-src 'unsafe-inline'",
    "style-src 'unsafe-inline'",
    "img-src data:",
    "font-src 'none'",
    "connect-src 'none'",
    "media-src 'none'",
    "object-src 'none'",
    "frame-src 'none'",
    "base-uri 'none'",
    "form-action 'none'"
  ].join('; ');

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="${policy}">
  <style>
    :root { color-scheme: light; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; padding: 28px; color: #1d1d1f; background: #fff; }
    input, textarea, button { font: inherit; }
    textarea, input { max-width: 100%; padding: 8px 10px; border: 1px solid #d2d2d7; border-radius: 8px; }
    .course-preview { overflow: hidden; border: 1px solid #e3eaf1; border-radius: 10px; background: #f7f9fc; color: #233b53; }
    .course-top { min-height: 49px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 18px; border-bottom: 1px solid #e7edf3; background: #fff; font-size: 12px; }
    .course-top b { display: flex; align-items: center; gap: 8px; color: #233f5c; white-space: nowrap; }
    .course-logo { display: inline-grid; place-items: center; width: 25px; height: 25px; border-radius: 7px; background: #e8f3ff; color: #1a71bc; font-size: 13px; }
    .course-nav { color: #7a8d9d; font-size: 11px; white-space: nowrap; }
    .course-main { padding: 20px; }
    .course-breadcrumb { color: #93a2af; font-size: 11px; margin-bottom: 12px; }
    .course-main h2 { margin: 0; color: #1f3953; font-size: 19px; line-height: 1.4; }
    .course-lead { margin: 6px 0 15px; color: #8192a1; font-size: 12px; line-height: 1.5; }
    .course-search { display: flex; align-items: center; gap: 9px; height: 36px; padding-left: 11px; border: 1px solid #d6e2ed; border-radius: 6px; background: #fff; color: #a0acb8; font-size: 11px; }
    .course-search-icon { color: #6d8ca4; font-size: 19px; line-height: 1; }
    .course-search b { display: grid; place-items: center; align-self: stretch; min-width: 49px; margin-left: auto; border-radius: 0 5px 5px 0; background: #2278bc; color: white; font-size: 11px; }
    .course-results { margin-top: 18px; }
    .course-results-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
    .course-main h3 { margin: 0; color: #29465f; font-size: 13px; }
    .course-results-head > span { color: #99a9b6; font-size: 10px; }
    .course-query { margin: 8px 0 10px; color: #8596a5; font-size: 11px; overflow-wrap: anywhere; }
    .course-query strong { color: #386987; font-weight: 600; }
    .course-card { display: flex; gap: 12px; align-items: center; padding: 11px; border: 1px solid #e2eaf1; border-radius: 8px; background: #fff; }
    .course-cover { display: flex; align-items: end; flex: 0 0 74px; height: 67px; padding: 8px; border-radius: 5px; background: linear-gradient(145deg,#dfeffa,#b9d7ee); color: #397399; font: 700 9px/1.3 Arial,sans-serif; letter-spacing: .04em; }
    .course-card-body { min-width: 0; flex: 1; }
    .course-card-body small { color: #8fa1af; font-size: 10px; }
    .course-card-body h4 { margin: 4px 0; color: #28455f; font-size: 12px; }
    .course-card-body p { margin: 0 0 6px; color: #8a9aa8; font-size: 10px; line-height: 1.5; }
    .course-tag { display: inline-block; margin-right: 5px; padding: 3px 6px; border-radius: 4px; background: #edf5fb; color: #5a88a8; font-size: 10px; }
    .course-more { color: #5d97bf; font-size: 10px; white-space: nowrap; }
    .profile-head { display: flex; align-items: center; gap: 11px; margin: 3px 0 15px; }
    .profile-head .course-lead { margin-bottom: 0; }
    .profile-avatar { display: grid; place-items: center; width: 45px; height: 45px; border-radius: 50%; background: #e0effb; color: #387dad; font-size: 18px; font-weight: 700; }
    .profile-badge { margin-left: auto; color: #6a9a8b; font-size: 10px; }
    .profile-card { margin-top: 10px; padding: 14px; border: 1px solid #e2eaf1; border-radius: 8px; background: #fff; }
    .profile-intro { margin: 12px 0 1px; color: #587186; font-size: 12px; line-height: 1.6; overflow-wrap: anywhere; }
    .profile-course { display: flex; align-items: center; gap: 9px; margin-top: 12px; color: #3b5a70; font-size: 11px; }
    .profile-course-icon { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 6px; background: #e8f4fc; color: #5187a9; font-size: 18px; }
    .profile-course div { flex: 1; }.profile-course small { display: block; margin-top: 4px; color: #99a8b3; font-size: 10px; }
    .course-notice { display: grid; gap: 6px; margin-top: 12px; padding: 11px; border-left: 3px solid #69a8d5; background: #f0f7fc; color: #35627f; font-size: 12px; overflow-wrap: anywhere; }
    .course-notice small,.course-footnote { color: #899eae; font-size: 10px; }.course-footnote { margin: 10px 0 0; line-height: 1.5; }
    .course-mini-links { display: flex; gap: 8px; margin-top: 12px; }.course-mini-links span { flex: 1; padding: 8px; border: 1px solid #e2eaf1; border-radius: 6px; background: #fff; color: #66869b; text-align: center; font-size: 10px; }
    @media (max-width: 440px) { .course-nav,.course-more { display: none; } .course-main { padding: 14px; } .course-cover { flex-basis: 55px; } }
    /* 在现有预览窗口内展示课程场景，旧关卡的布局不受影响。 */
    body.course-scenario { padding: 8px 12px; }
    .course-scenario .course-top { min-height: 35px; padding: 0 12px; }
    .course-scenario .course-logo { width: 22px; height: 22px; }
    .course-scenario .course-main { padding: 10px 14px; }
    .course-scenario .course-breadcrumb { margin-bottom: 5px; }
    .course-scenario .course-main h2 { font-size: 16px; line-height: 1.3; }
    .course-scenario .course-lead { margin: 3px 0 8px; }
    .course-scenario .course-search { height: 28px; }
    .course-scenario .course-results { margin-top: 8px; }
    .course-scenario .course-query { margin: 4px 0 6px; }
    .course-scenario .course-card { gap: 9px; padding: 7px; }
    .course-scenario .course-cover { height: 50px; flex-basis: 62px; }
    .course-scenario .course-card-body h4 { margin: 2px 0; }
    .course-scenario .course-card-body p { margin-bottom: 3px; }
    .course-scenario .course-tag { padding: 1px 5px; }
    .course-scenario .profile-head { margin: 2px 0 7px; }
    .course-scenario .profile-avatar { width: 34px; height: 34px; }
    .course-scenario .profile-card { margin-top: 6px; padding: 9px; }
    .course-scenario .profile-intro,.course-scenario .profile-course,.course-scenario .course-notice { margin-top: 6px; }
    .course-scenario .profile-course-icon { width: 28px; height: 28px; }
    .course-scenario .course-mini-links { margin-top: 7px; }
    .course-scenario .course-mini-links span { padding: 6px; }
    .course-experiment { min-height: 44px; margin-top: 8px; padding: 10px; border: 1px solid #e2edf5; border-radius: 6px; background: #f5f9fc; color: #355b76; font-size: 13px; line-height: 1.55; overflow-wrap: anywhere; }
    .course-experiment textarea { width: 100%; min-height: 56px; resize: vertical; }
    .course-experiment input { max-width: 100%; }
  </style>
  <script>
    (() => {
      const report = (type, value) => parent.postMessage({ source: 'cyber-studio-xss', runId: ${runId}, type, value }, '*');

      const showAlertNotice = (value) => {
        const passed = String(value).trim() === '1';
        const previous = document.getElementById('__lab_alert_notice');
        if (previous) previous.remove();

        const overlay = document.createElement('div');
        overlay.id = '__lab_alert_notice';
        overlay.setAttribute('role', 'alertdialog');
        Object.assign(overlay.style, {
          position: 'fixed', inset: '0', zIndex: '2147483647', display: 'grid', placeItems: 'center',
          padding: '20px', background: 'rgba(244, 248, 246, .76)', backdropFilter: 'blur(7px)'
        });

        const card = document.createElement('div');
        Object.assign(card.style, {
          width: 'min(330px, 100%)', padding: '24px', border: '1px solid rgba(36, 138, 61, .2)',
          borderRadius: '18px', color: '#1d1d1f', background: '#fff',
          boxShadow: '0 22px 60px rgba(0, 0, 0, .18)', textAlign: 'center'
        });

        const icon = document.createElement('div');
        icon.textContent = passed ? '✓' : '!';
        Object.assign(icon.style, {
          width: '40px', height: '40px', margin: '0 auto 13px', borderRadius: '50%', display: 'grid',
          placeItems: 'center', color: '#fff', background: passed ? '#34c759' : '#ff9f0a', fontSize: '21px', fontWeight: '700'
        });

        const label = document.createElement('div');
        label.textContent = passed ? '执行成功' : '已捕获弹窗';
        Object.assign(label.style, { color: passed ? '#248a3d' : '#9a5b00', fontSize: '12px', fontWeight: '700', letterSpacing: '.08em' });

        const title = document.createElement('div');
        title.textContent = passed ? 'alert(1) 已触发' : 'alert 已触发，但参数不是 1';
        Object.assign(title.style, { marginTop: '7px', fontSize: '22px', fontWeight: '700', letterSpacing: '-.03em' });

        const detail = document.createElement('div');
        detail.textContent = passed
          ? '浏览器执行了 payload 中的弹窗调用，当前关卡判定通过。'
          : '你的代码已经调用 alert，但本关只在参数严格等于 1 时通过。';
        Object.assign(detail.style, { marginTop: '8px', color: '#6e6e73', fontSize: '12px', lineHeight: '1.55' });

        const code = document.createElement('code');
        code.textContent = 'alert(' + String(value) + ')';
        Object.assign(code.style, {
          margin: '15px 0', padding: '8px 11px', borderRadius: '8px', display: 'block',
          color: passed ? '#166b2b' : '#8a5200', background: passed ? '#effaf2' : '#fff7e8', font: '12px ui-monospace, SFMono-Regular, Menlo, monospace'
        });

        const close = document.createElement('button');
        close.type = 'button';
        close.textContent = '关闭提示';
        Object.assign(close.style, {
          minHeight: '34px', padding: '0 16px', border: '0', borderRadius: '999px', cursor: 'pointer',
          color: '#fff', background: passed ? '#248a3d' : '#b66a00', fontSize: '12px', fontWeight: '650'
        });
        close.addEventListener('click', () => overlay.remove());

        card.append(icon, label, title, detail, code, close);
        overlay.appendChild(card);
        document.documentElement.appendChild(overlay);
      };

      window.alert = (value) => {
        showAlertNotice(value);
        report('alert', String(value));
      };
      window.confirm = (value) => { report('confirm', String(value)); return false; };
      window.prompt = (value) => { report('prompt', String(value)); return ''; };
      window.addEventListener('error', (event) => report('error', event.message || 'Runtime error'));
      {
        const reportHeight = () => report('height', Math.ceil(Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)));
        window.addEventListener('load', reportHeight);
        window.addEventListener('DOMContentLoaded', () => {
          reportHeight();
          if (window.ResizeObserver) new ResizeObserver(reportHeight).observe(document.body);
        });
      }
      ${defenseCheck}
    })();
  <\/script>
</head>
<body class="course-scenario">${previewContent}</body>
</html>`;
}

function runPreview() {
  const stage = stages[currentIndex];
  const input = elements.input.value;
  const mode = stage.defense ? defenseMode.value : '';
  let output = '';
  elements.statusBanner.classList.remove('visible');
  elements.previewStatus.classList.remove('success');
  try {
    output = stage.render(stage.mechanism === 'stored' ? (profileViewing ? savedProfile : '请保存简介并以访问者身份查看') : input, mode);
    elements.previewStatus.textContent = '已隔离';
  } catch (error) {
    output = `<pre>${escapeText(error.message)}</pre>`;
    elements.previewStatus.textContent = '渲染错误';
  }
  elements.address.textContent = `https://xss.local/?input=${encodeURIComponent(input)}`;
  if (stage.mechanism === 'dom') {
    const encoded = JSON.stringify(input).replace(/</g, '\\u003c');
    output += `<script>document.getElementById('notice').innerHTML = ${encoded};<\/script>`;
  }
  latestOutput = output;
  paintCode(elements.rawOutput, formatHtmlForDisplay(output), 'html');
  elements.frame.style.height = '';
  const runId = ++previewRun;
  activeAttempt = { runId, input, mode, stageId: stage.id };
  elements.frame.srcdoc = buildPreviewDocument(output, stage, runId, input, mode);
}

function escapeText(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function markCurrentComplete() {
  const stage = stages[currentIndex];
  if (!completed.has(stage.id)) {
    completed.add(stage.id);
    saveCompleted();
  }
  elements.statusBanner.classList.add('visible');
  document.querySelector('#success-title').textContent = stage.defense ? '已完成安全处理对照' : '已触发 alert(1)';
  document.querySelector('#success-description').textContent = stage.defense ? '相同输入在安全处理后保持为数据。' : '观察输入如何改变页面，再继续下一关。';
  elements.previewStatus.classList.add('success');
  updateStageListState();
}

function nextStage() {
  if (currentIndex < stages.length - 1) {
    selectStage(currentIndex + 1);
  } else {
    showToast('你已到达最后一关');
  }
}

async function copyText(value, message) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
    } else {
      const helper = document.createElement('textarea');
      helper.value = value;
      helper.setAttribute('readonly', '');
      Object.assign(helper.style, { position: 'fixed', opacity: '0', pointerEvents: 'none' });
      document.body.appendChild(helper);
      helper.select();
      if (!document.execCommand('copy')) throw new Error('Copy command failed');
      helper.remove();
    }
    showToast(message);
  } catch {
    showToast('复制失败，请手动选择文本');
  }
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => elements.toast.classList.remove('visible'), 1600);
}

elements.input.addEventListener('input', () => {
  updateCharCount();
  elements.statusBanner.classList.remove('visible');
  elements.previewStatus.classList.remove('success');
  elements.previewStatus.textContent = '输入已修改，待运行';
  if (stages[currentIndex].defense && elements.input.value !== unsafeObservedInput) {
    unsafeObservedInput = null;
    defenseStatus.textContent = '输入已更改，请先在不安全模式下运行，再用相同内容进行对照。';
  }
});

defenseMode.addEventListener('change', () => {
  const stage = stages[currentIndex];
  if (!stage.defense) return;
  paintCode(elements.serverCode, stageCode(stage), 'javascript');
  elements.statusBanner.classList.remove('visible');
  elements.previewStatus.classList.remove('success');
  elements.previewStatus.textContent = '处理方式已更改，待运行';
  defenseStatus.textContent = defenseMode.value === 'safe' ? '保留同一段输入，点击运行以检查安全处理结果。' : '在不安全模式下运行，观察输入是否改变了页面行为。';
});

elements.run.addEventListener('click', runPreview);
elements.reset.addEventListener('click', () => {
  elements.input.value = stages[currentIndex].starter;
  if (stages[currentIndex].mechanism === 'stored') {
    savedProfile = ''; profileSubmitted = false; profileViewing = false;
    storedStatus.textContent = '尚未提交简介；保存后可切换到访问者视角。';
  }
  updateCharCount();
  elements.statusBanner.classList.remove('visible');
  runPreview();
  elements.input.focus();
});
elements.nextStage.addEventListener('click', nextStage);
document.querySelector('#save-profile').addEventListener('click', () => {
  savedProfile = elements.input.value; profileSubmitted = true; profileViewing = false;
  storedStatus.textContent = '简介已保存到本次模拟中；点击“访问者查看”加载。';
  elements.statusBanner.classList.remove('visible');
});
document.querySelector('#visit-profile').addEventListener('click', () => {
  if (!profileSubmitted) { storedStatus.textContent = '请先保存简介。'; return; }
  profileViewing = true; storedStatus.textContent = '当前为访问者视角，正在读取已保存的简介。';
  runPreview();
});
elements.copyCode.addEventListener('click', () => copyText(stageCode(stages[currentIndex]), '服务端代码已复制'));
elements.copyOutput.addEventListener('click', () => copyText(latestOutput, '原始 HTML 已复制'));
elements.copyAnswer.addEventListener('click', () => copyText(stages[currentIndex].answer, '参考答案已复制'));
elements.useAnswer.addEventListener('click', () => {
  elements.input.value = stages[currentIndex].answer;
  updateCharCount();
  if (stages[currentIndex].mechanism === 'stored') {
    elements.statusBanner.classList.remove('visible');
    elements.previewStatus.classList.remove('success');
    elements.previewStatus.textContent = '输入已修改，等待保存';
    storedStatus.textContent = '参考内容已填入，请先保存简介，再以访问者身份查看。';
    elements.input.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return;
  }
  runPreview();
  elements.input.scrollIntoView({ block: 'center', behavior: 'smooth' });
});

window.addEventListener('message', (event) => {
  const data = event.data;
  if (event.source !== elements.frame.contentWindow || !data || data.source !== 'cyber-studio-xss' || data.runId !== previewRun) return;
  if (data.type === 'height') {
    const height = Number(data.value);
    if (Number.isFinite(height) && height > 0 && height <= 20000) elements.frame.style.height = `${Math.ceil(height)}px`;
    return;
  }
  const stage = stages[currentIndex];
  if (!activeAttempt || activeAttempt.runId !== data.runId || activeAttempt.stageId !== stage.id || activeAttempt.input !== elements.input.value) return;
  if (data.type === 'defense-check' && stage.defense && activeAttempt.mode === 'safe') {
    if (data.value === 'safe' && unsafeObservedInput === activeAttempt.input) {
      defenseStatus.textContent = '相同输入已作为数据安全显示，未产生额外元素。';
      elements.previewStatus.textContent = '安全对照通过';
      markCurrentComplete();
    } else {
      defenseStatus.textContent = data.value !== 'safe' ? '未通过安全检查，请检查输入和处理方式。' : '安全处理已生效；请先用相同输入在不安全模式下观察风险。';
    }
    return;
  }
  if (data.type === 'alert' && String(data.value).trim() === '1') {
    elements.previewStatus.textContent = 'alert(1) 已触发';
    if (stage.defense) {
      if (activeAttempt.mode === 'unsafe') { unsafeObservedInput = activeAttempt.input; defenseStatus.textContent = '已观察到不安全处理的风险；保持输入不变，切换安全处理后再次运行。'; }
      return;
    }
    markCurrentComplete();
  }
});

window.addEventListener('hashchange', () => {
  const requestedId = location.hash.slice(1).toUpperCase().replace('X', 'x');
  const index = stages.findIndex((stage) => stage.id === requestedId);
  if (index >= 0 && index !== currentIndex) selectStage(index);
});

renderStageList();
const requestedId = location.hash.slice(1);
const requestedIndex = stages.findIndex((stage) => stage.id.toLowerCase() === requestedId.toLowerCase());
selectStage(requestedIndex >= 0 ? requestedIndex : 0);
