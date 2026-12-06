'use strict';

// 题目数据和查询逻辑由独立的教学模块提供。
const stages = courseSqlStages;

const elements = {
  list: document.querySelector('#stage-list'),
  progressCount: document.querySelector('#progress-count'),
  progressBar: document.querySelector('#progress-bar'),
  breadcrumb: document.querySelector('#breadcrumb-current'),
  kicker: document.querySelector('#challenge-kicker'),
  title: document.querySelector('#challenge-title'),
  description: document.querySelector('#challenge-description'),
  difficulty: document.querySelector('#challenge-difficulty'),
  goal: document.querySelector('#stage-goal'),
  queryPreview: document.querySelector('#query-preview'),
  payloadLabel: document.querySelector('#payload-label'),
  payload: document.querySelector('#payload-input'),
  inputHelp: document.querySelector('#input-help'),
  run: document.querySelector('#run-query'),
  clear: document.querySelector('#clear-query'),
  runState: document.querySelector('#run-state'),
  resultLight: document.querySelector('#result-light'),
  responseTime: document.querySelector('#response-time'),
  resultEmpty: document.querySelector('#result-empty'),
  resultMessage: document.querySelector('#result-message'),
  tableWrap: document.querySelector('#table-wrap'),
  table: document.querySelector('#result-table'),
  answerPanel: document.querySelector('#answer-panel'),
  answerInstruction: document.querySelector('#answer-instruction'),
  answerForm: document.querySelector('#answer-form'),
  answerLabel: document.querySelector('#answer-label'),
  answerInput: document.querySelector('#answer-input'),
  answerFeedback: document.querySelector('#answer-feedback'),
  next: document.querySelector('#next-stage'),
  contract: document.querySelector('#contract-list'),
  principle: document.querySelector('#principle-hint'),
  payloadHint: document.querySelector('#payload-hint'),
  solution: document.querySelector('#solution-content')
};

const storageKey = 'cyber-studio-sqli-completed';
let completed = loadCompleted();
let activeIndex = indexFromHash();
let stageState = {};
let runToken = 0;

const portalScenes = [
  ['课程查询','课程资源 / 课程查询','输入课程编号，查看对应课程。','courses','查询课程','查询结果'],
  ['课程查询','课程资源 / 课程查询','输入课程编号，查看对应课程。','courses','查询课程','查询结果'],
  ['课程分类','课程资源 / 分类浏览','输入分类名称，查看相关课程。','categories','查询分类','课程列表'],
  ['学期课程','课程资源 / 学期筛选','选择分类，查看 2026 秋季课程。','semester','查询课程','课程列表'],
  ['账户登录','学习中心 / 账户登录','使用课程平台账户登录。','login','登录','登录结果'],
  ['课程查询','课程资源 / 课程查询','输入课程编号，查看对应课程。','courses','查询课程','查询结果'],
  ['课程分类','课程资源 / 分类浏览','输入分类名称，查看课程名称与分类。','categories','查询分类','课程列表'],
  ['课程状态','课程资源 / 查询状态','查询是否存在符合条件的课程。','availability','查询状态','查询结果'],
  ['课程标签报表','学习中心 / 标签报表','保存标签后，生成对应的课程报表。','reports','生成报表','报表结果'],
  ['课程查询','课程资源 / 课程查询','输入课程编号，查看对应课程。','courses','查询课程','查询结果']
];

function resetPortal() {
  document.querySelector('#portal-result-count').textContent = '等待操作';
  document.querySelector('#portal-result').innerHTML = '<div class="sql-portal-empty">输入信息并提交后，页面结果会显示在这里。</div>';
}

function riskRows(result, input) {
  if (result.kind !== 'table' || !result.rows.length) return new Set();
  const id = stages[activeIndex].id;
  const value = id === '09' ? (stageState.saved || '') : input;
  if ((id === '02' || id === '10') && !(id === '10' && stageState.mode === 'bound') && !/^\s*\d+\s*$/.test(value)) {
    const first = value.match(/^\s*(\d+)/); const requested = first ? first[1] : '';
    return new Set(result.rows.map((r,i)=>r[0] !== requested ? i : -1).filter(i=>i >= 0));
  }
  if ((id === '03' || id === '04' || id === '09') && value.includes("'")) {
    const requested = value.split("'")[0];
    return new Set(result.rows.map((r,i)=>r[2] !== requested || (id === '04' && r[3] !== '2026秋') ? i : -1).filter(i=>i >= 0));
  }
  if (id === '05' && result.rows.length) return new Set(result.rows.map((_,i)=>i));
  if (id === '07' && result.complete) return new Set([result.rows.length - 1]);
  return new Set();
}

function renderPortalResult(result, input) {
  const area = document.querySelector('#portal-result');
  const count = document.querySelector('#portal-result-count');
  if (result.kind === 'error') {
    count.textContent = '操作未完成';
    area.innerHTML = '<div class="sql-portal-notice error">暂时无法完成操作，请检查输入后重试。</div>';
    return;
  }
  if (result.kind !== 'table') {
    count.textContent = '查询完成';
    area.innerHTML = '<div class="sql-portal-notice">' + escapeHtml(result.message.replace(/^页面反馈：/,'')) + '</div>';
    return;
  }
  count.textContent = result.rows.length ? `${result.rows.length} 条结果` : '没有匹配结果';
  if (!result.rows.length) {
    area.innerHTML = '<div class="sql-portal-empty">没有找到符合条件的内容。</div>';
    return;
  }
  const highlights = riskRows(result, input);
  const login = stages[activeIndex].id === '05';
  area.innerHTML = result.rows.map((row, index) => {
    const main = login ? `欢迎，${row[0]}` : row.length === 2 ? row[0] : row[1];
    const secondary = login ? `当前身份：${row[1]}` : row.length === 2 ? `课程分类：${row[1]}` : `课程编号 ${row[0]} · ${row[2]} · ${row[3]}`;
    return `<div class="sql-portal-card${highlights.has(index) ? ' risk' : ''}"><span class="sql-portal-icon" aria-hidden="true">${login ? '✓' : '▤'}</span><div class="sql-portal-card-info"><strong>${escapeHtml(main)}</strong><small>${escapeHtml(secondary)}</small></div><span class="sql-portal-card-detail">${login ? '登录成功' : '课程详情'}</span></div>`;
  }).join('');
}

function escapeHtml(value) {
  return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
}

function highlightCode(value, language) {
  const pattern = language === 'sql'
    ? /--[^\n]*|'(?:''|[^'])*'|\b(?:SELECT|FROM|WHERE|AND|OR|UNION|AS)\b/gim
    : /\/\/[^\n]*|`[^`]*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:const|let|return)\b/g;
  let result = '', cursor = 0, match;
  while ((match = pattern.exec(value))) {
    result += escapeHtml(value.slice(cursor, match.index));
    const word = match[0];
    const kind = word.startsWith('//') || word.startsWith('--') ? 'comment' : /^[`"']/.test(word) ? 'string' : 'keyword';
    result += `<span class="sql-syntax-${kind}">${escapeHtml(word)}</span>`;
    cursor = match.index + word.length;
  }
  return result + escapeHtml(value.slice(cursor));
}

function applicationCode(stage, bound) {
  if (bound) return '// 参数绑定示意：先固定查询结构，再传入数据。\nconst sql = `SELECT id, title, category, semester\nFROM courses\nWHERE id = ?`;\nconst params = [input];';
  const variable = stage.secondary ? 'savedLabel' : 'input';
  return '// 本地教学示意：输入被拼入查询语句。\nconst sql = `' + stage.template.replace('[INPUT]', '${' + variable + '}') + '`;';
}

function errorResult(message) {
  return { kind: 'error', message, complete: false, delay: 28 };
}

function loadCompleted() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return new Set(Array.isArray(stored) ? stored : []);
  } catch {
    return new Set();
  }
}

function saveCompleted() {
  try {
    localStorage.setItem(storageKey, JSON.stringify([...completed]));
  } catch {
    // Progress persistence is optional when file storage is restricted.
  }
}

function indexFromHash() {
  const slug = window.location.hash.replace(/^#/, '');
  const found = stages.findIndex((stage) => stage.slug === slug);
  return found >= 0 ? found : 0;
}

function renderList() {
  elements.list.innerHTML = stages.map((stage, index) => {
    const classes = [
      'stage-button',
      index === activeIndex ? 'active' : '',
      completed.has(stage.slug) ? 'complete' : ''
    ].filter(Boolean).join(' ');
    return '<li><button class="' + classes + '" type="button" data-index="' + index + '">' +
      '<span class="stage-number">' + stage.id + '</span>' +
      '<span class="stage-name">' + escapeHtml(stage.shortTitle) + '</span>' +
      '<span class="stage-check" aria-label="' + (completed.has(stage.slug) ? '已完成' : '未完成') + '">✓</span>' +
      '</button></li>';
  }).join('');

  elements.list.querySelectorAll('.stage-button').forEach((button) => {
    button.addEventListener('click', () => selectStage(Number(button.dataset.index)));
  });
}

function renderQuery() {
  const stage = stages[activeIndex];
  const raw = stage.secondary ? (stageState.hasSaved ? stageState.saved : '[INPUT]') : (elements.payload.value || '[INPUT]');
  const bound = stage.compareMode && document.querySelector('#query-method-select').value === 'bound';
  document.querySelector('#application-code').innerHTML = highlightCode(applicationCode(stage, bound), 'js');
  if (bound) {
    const query = 'SELECT id, title, category, semester\nFROM courses\nWHERE id = ?;';
    elements.queryPreview.innerHTML = highlightCode(query, 'sql') + '\n\n绑定参数：<mark>' + escapeHtml(raw) + '</mark>';
    return;
  }
  const html = highlightCode(stage.template, 'sql').replaceAll(
    escapeHtml('[INPUT]'),
    '<mark>' + escapeHtml(raw) + '</mark>'
  );
  elements.queryPreview.innerHTML = html;
}

function renderContract(stage) {
  elements.contract.innerHTML = stage.contract.map((row) =>
    '<div class="contract-row"><dt>' + escapeHtml(row[0]) + '</dt><dd>' + row[1] + '</dd></div>'
  ).join('');
}

function renderSolution(stage) {
  const examples = stage.solution.split('；再运行 ');
  elements.solution.innerHTML =
    examples.map((example, index) => '<div class="sql-answer-heading"><h4>' + (examples.length > 1 ? '参考输入 ' + (index + 1) : '参考输入') + '</h4><button type="button" class="sql-copy" data-copy-solution="' + index + '">复制</button></div><div class="solution-payload">' + escapeHtml(example) + '</div>').join('') +
    '<h4>为什么有效</h4>' + stage.explanation +
    '<div class="fix-box"><strong>修复：</strong>' + stage.fix + '</div>';
  elements.solution.querySelectorAll('[data-copy-solution]').forEach((button) => {
    button.addEventListener('click', () => copyCode(button, examples[Number(button.dataset.copySolution)]));
  });
}

function closeHelp() {
  document.querySelectorAll('.sql-learning-disclosure').forEach((details) => { details.open = false; });
}

function resetResult() {
  elements.resultEmpty.hidden = false;
  elements.resultMessage.hidden = true;
  elements.tableWrap.hidden = true;
  elements.resultMessage.textContent = '';
  elements.table.innerHTML = '';
  elements.resultLight.className = 'result-light';
  elements.responseTime.textContent = '— ms';
  elements.runState.textContent = '尚未运行';
  resetPortal();
}

function renderStage() {
  const stage = stages[activeIndex];
  runToken++;
  stageState = {};
  elements.run.disabled = false;
  document.querySelector('#query-method').hidden = !stage.compareMode;
  document.querySelector('#query-method-select').value = 'unsafe';
  document.querySelector('#secondary-actions').hidden = !stage.secondary;
  document.querySelector('#saved-course-label').textContent = '尚未保存标签';
  const scene = portalScenes[activeIndex];
  document.querySelector('#portal-title').textContent = scene[0];
  document.querySelector('#portal-breadcrumb').textContent = scene[1];
  document.querySelector('#portal-intro').textContent = scene[2];
  document.querySelector('#portal-address').textContent = 'course.example.test / ' + scene[3];
  document.querySelector('#portal-result-title').textContent = scene[5];
  const extra = document.querySelector('#portal-extra');
  extra.hidden = stage.id !== '05';
  extra.textContent = stage.id === '05' ? '密码：••••••••（本关固定为错误的模拟值）' : '';
  elements.run.textContent = scene[4];
  document.title = stage.shortTitle + ' · SQL Injection Lab';
  elements.breadcrumb.textContent = 'SQL Injection Lab';
  elements.kicker.textContent = 'STAGE ' + stage.id + ' · ' + stage.family;
  elements.title.textContent = stage.title;
  elements.description.textContent = stage.description;
  elements.difficulty.textContent = stage.difficulty;
  elements.goal.textContent = stage.goal;
  elements.payloadLabel.textContent = stage.inputLabel;
  elements.payload.placeholder = stage.placeholder;
  elements.payload.value = '';
  elements.inputHelp.textContent = stage.inputHelp;
  elements.principle.innerHTML = stage.principle;
  elements.payloadHint.innerHTML = stage.payloadHint;
  elements.answerFeedback.textContent = '';
  elements.answerFeedback.className = 'answer-feedback';
  elements.next.hidden = true;
  elements.next.textContent = activeIndex === stages.length - 1 ? '返回第一题 ↻' : '进入下一题 →';

  if (stage.answer) {
    elements.answerPanel.hidden = false;
    elements.answerInstruction.textContent = stage.answer.instruction;
    elements.answerLabel.textContent = stage.answer.label;
    elements.answerInput.placeholder = stage.answer.placeholder;
    elements.answerInput.value = '';
  } else {
    elements.answerPanel.hidden = true;
  }

  renderContract(stage);
  renderSolution(stage);
  renderQuery();
  resetResult();
  closeHelp();
  renderList();
  updateProgress();
}

function selectStage(index) {
  activeIndex = Math.max(0, Math.min(stages.length - 1, index));
  const slug = stages[activeIndex].slug;
  if (window.location.hash !== '#' + slug) history.pushState(null, '', '#' + slug);
  renderStage();
}

function updateProgress() {
  const count = stages.filter(stage => completed.has(stage.slug)).length;
  elements.progressCount.textContent = count + ' / ' + stages.length;
  elements.progressBar.style.width = (count / stages.length * 100) + '%';
}

function markComplete(stage) {
  completed.add(stage.slug);
  saveCompleted();
  renderList();
  updateProgress();
  elements.next.hidden = false;
}

function renderResponse(result) {
  renderPortalResult(result, elements.payload.value);
  elements.resultEmpty.hidden = true;
  elements.responseTime.textContent = result.delay + ' ms';
  elements.runState.textContent = result.kind === 'error' ? '查询失败' : '查询完成';
  elements.resultLight.className = 'result-light ' + (result.kind === 'error' ? 'error' : 'success');

  if (result.kind === 'table') {
    elements.resultMessage.hidden = false;
    elements.resultMessage.className = 'result-message ' + (result.complete ? 'success' : '');
    elements.resultMessage.textContent = result.message;
    elements.tableWrap.hidden = false;
    const head = '<thead><tr>' + result.columns.map((column) => '<th>' + escapeHtml(column) + '</th>').join('') + '</tr></thead>';
    const body = result.rows.length
      ? '<tbody>' + result.rows.map((row) => '<tr>' + row.map((cell) => '<td>' + escapeHtml(cell) + '</td>').join('') + '</tr>').join('') + '</tbody>'
      : '<tbody><tr><td colspan="' + result.columns.length + '">0 rows</td></tr></tbody>';
    elements.table.innerHTML = head + body;
  } else {
    elements.tableWrap.hidden = true;
    elements.resultMessage.hidden = false;
    const tone = result.kind === 'error' ? 'error' : (result.tone === 'success' ? 'success' : result.tone === 'notice' ? 'notice' : '');
    elements.resultMessage.className = 'result-message ' + tone;
    elements.resultMessage.textContent = result.message;
  }
}

async function runCurrentStage() {
  const stage = stages[activeIndex];
  const payload = elements.payload.value;
  if (!stage.secondary && !payload.trim()) {
    renderResponse(errorResult('请输入要替换 [INPUT] 的内容。'));
    return;
  }

  const token = ++runToken;
  stageState.mode = document.querySelector('#query-method-select').value;
  const result = stage.simulate(payload, stageState);
  elements.run.disabled = true;
  elements.resultEmpty.hidden = true;
  elements.resultMessage.hidden = false;
  elements.resultMessage.className = 'result-message notice';
  elements.resultMessage.textContent = '正在执行模拟查询…';
  document.querySelector('#portal-result-count').textContent = '处理中';
  document.querySelector('#portal-result').innerHTML = '<div class="sql-portal-empty">正在处理请求…</div>';
  elements.tableWrap.hidden = true;
  elements.resultLight.className = 'result-light pending';
  elements.runState.textContent = '运行中';
  elements.responseTime.textContent = '…';

  await new Promise((resolve) => window.setTimeout(resolve, result.delay));
  if (token !== runToken) return;
  elements.run.disabled = false;
  renderResponse(result);
  if (result.complete) markComplete(stage);
}

function validateAnswer(stage) {
  const value = elements.answerInput.value.trim().toLowerCase();
  if (!value) return { ok: false, message: '请先填写你推断出的结果。' };
  if (stage.answer.requireProbe && (!stageState.validProbe || !stageState.invalidProbe)) {
    return { ok: false, message: '请先实际运行至少一个成功列号和一个越界列号，再提交结论。' };
  }
  if (value === stage.answer.value.toLowerCase()) {
    return { ok: true, message: '推断正确。你的结果与模拟数据库中的隐藏值一致。' };
  }
  return { ok: false, message: '还不匹配。继续根据查询成功/失败、MATCH 或响应时间缩小范围。' };
}

elements.payload.addEventListener('input', () => {
  runToken++;
  elements.run.disabled = false;
  renderQuery();
  resetResult();
});
document.querySelector('#save-course-label').addEventListener('click', () => {
  if (!stages[activeIndex].secondary) return;
  const value = elements.payload.value;
  if (!value.trim()) { document.querySelector('#saved-course-label').textContent = '请先输入课程标签。'; return; }
  runToken++; elements.run.disabled = false; stageState.saved = value; stageState.hasSaved = true;
  document.querySelector('#saved-course-label').textContent = '标签已保存；生成报表时将读取已保存的内容。';
  renderQuery(); resetResult();
});
document.querySelector('#query-method-select').addEventListener('change', () => { runToken++; elements.run.disabled=false; renderQuery(); resetResult(); });
elements.run.addEventListener('click', runCurrentStage);
elements.clear.addEventListener('click', () => {
  runToken++;
  elements.run.disabled = false;
  elements.payload.value = '';
  renderQuery();
  resetResult();
  elements.payload.focus();
});

elements.answerForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const stage = stages[activeIndex];
  if (!stage.answer) return;
  const result = validateAnswer(stage);
  elements.answerFeedback.textContent = result.message;
  elements.answerFeedback.className = 'answer-feedback ' + (result.ok ? 'success' : 'error');
  if (result.ok) markComplete(stage);
});

elements.next.addEventListener('click', () => selectStage((activeIndex + 1) % stages.length));

async function copyCode(button, text) {
  const original = button.textContent;
  try {
    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
    else {
      const helper = document.createElement('textarea');
      helper.value = text; helper.style.position = 'fixed'; helper.style.opacity = '0';
      document.body.appendChild(helper); helper.select();
      const copied = document.execCommand('copy'); helper.remove();
      if (!copied) throw Error('copy failed');
    }
    button.textContent = '已复制';
  } catch { button.textContent = '复制失败'; }
  window.setTimeout(() => { button.textContent = original; }, 1500);
}
document.querySelector('#copy-query-code').addEventListener('click', (event) => copyCode(event.currentTarget, document.querySelector('#application-code').textContent));
document.querySelector('#copy-query').addEventListener('click', (event) => copyCode(event.currentTarget, elements.queryPreview.textContent));

window.addEventListener('hashchange', () => {
  const nextIndex = indexFromHash();
  if (nextIndex !== activeIndex) {
    activeIndex = nextIndex;
    renderStage();
  }
});

renderStage();
if (!window.location.hash) history.replaceState(null, '', '#' + stages[0].slug);
