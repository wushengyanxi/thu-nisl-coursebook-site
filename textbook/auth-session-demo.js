'use strict';
(() => {
  const heading = [...document.querySelectorAll('h4.book-minor-heading')].find(el => el.textContent.includes('认证会话攻击与防范'));
  if (!heading) return;
  const opener = document.createElement('button');
  opener.type = 'button'; opener.className = 'threat-demo-trigger'; opener.textContent = '播放认证会话演示'; heading.append(' ', opener);
  document.body.insertAdjacentHTML('beforeend', `<dialog class="threat-demo" id="auth-session-demo" aria-labelledby="auth-title"><div class="threat-demo-shell"><header class="threat-demo-header"><div><span>交互演示 · 8.4.2 认证会话攻击与防范</span><h2 id="auth-title">从身份认证到会话管理</h2><p>通过虚拟网站观察认证、会话与服务端状态的变化。</p></div><button type="button" data-close aria-label="关闭演示">×</button></header><div class="threat-demo-body"><section class="threat-intro"><span id="auth-index"></span><h3 id="auth-step"></h3><p id="auth-description"></p></section><section class="threat-workspace"><aside class="threat-ledger"><span>选择子场景</span><div class="auth-tabs"><button data-scenario="storage">密码存储</button><button data-scenario="recovery">密码找回</button><button data-scenario="session">会话标识</button><button data-scenario="logout">退出登录</button></div><dl><dt>观察重点</dt><dd>身份凭据与会话状态</dd></dl></aside><main class="threat-board"><div class="auth-compare"><span>实现方式</span><button data-security="unsafe">存在风险</button><button data-security="safe">安全对照</button></div><div id="auth-stage"></div><section class="threat-explanation"><span>本步讲解</span><h4 id="auth-explanation-title"></h4><p id="auth-explanation"></p></section></main><aside class="threat-flow"><h4>动画步骤</h4><div id="auth-flow"></div></aside></section></div><footer class="threat-footer"><div class="threat-progress"><span id="auth-now">00:00</span><input id="auth-progress" type="range" min="0" max="1000" value="0" aria-label="演示进度"><span id="auth-total"></span></div><div class="threat-controls"><button data-restart>重播</button><button data-pause>暂停</button><button data-mode>自动播放</button><label>速度 <select data-speed><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label><button data-prev>上一段</button><button data-next>下一段</button></div></footer></div></dialog>`);
  const dialog = document.querySelector('#auth-session-demo');
  const $ = selector => dialog.querySelector(selector);
  const cases = {
    storage: { name: '密码存储', steps: [
      ['创建账户','用户在注册页面设置密码。','注册账户','邮箱','alice@example.test','密码','••••••••','创建账户','提交注册信息','注册信息等待提交。','注册时密码会传给服务端；这里使用虚拟数据，不发送真实请求。'],
      ['保存密码','观察服务端如何保存账户凭据。','注册成功','邮箱','alice@example.test','密码','••••••••','进入登录','保存账户凭据','账户记录已写入虚拟数据库。','风险实现把密码原文写入数据库；安全对照为每个账户生成独立随机盐，使用 Argon2id 等密码专用 KDF 保存计算结果及参数。'],
      ['数据库泄露','假设攻击者获取了账户数据库。','账户资料','邮箱','alice@example.test','账户状态','正常','查看资料','查看泄露记录','数据库记录已被复制。','明文密码可直接使用，还可能危及其他复用密码的网站；加盐的密码哈希不会直接暴露密码，但弱密码仍可能被离线猜测。'],
      ['防范要点','比较两种存储方式的后果。','账户安全','邮箱','alice@example.test','安全建议','使用独立密码','完成','检查存储方式','查看服务端保存的凭据。','使用随机盐和适当成本的密码专用 KDF，并根据需要升级参数。传输过程也应使用 HTTPS，不能将普通快速散列直接当作密码存储方案。']
    ]},
    recovery: { name: '密码找回', steps: [
      ['发起找回','用户在登录页面申请重置密码。','找回密码','账户邮箱','alice@example.test','操作','申请重置密码','继续','收到找回请求','请输入账户信息。','找回流程同样需要验证身份，不能因为知道邮箱就允许修改密码。'],
      ['验证身份','对照两种不同的身份验证方式。','验证身份','账户邮箱','alice@example.test','验证方式','验证信息','验证','校验身份凭据','等待验证结果。','风险实现仅依赖容易猜测或公开获得的安全问题答案；安全对照通过已验证渠道发送一次性、短期有效的重置链接。'],
      ['提交重置','攻击者知道安全问题答案，却无法访问账户邮箱。','重置密码','账户邮箱','alice@example.test','验证信息','已知安全问题答案','提交','核验重置资格','正在检查验证信息。','示例假设攻击者知道安全问题答案，但无法取得邮箱中的一次性令牌。安全实现不应仅凭安全问题授予重置资格。'],
      ['查看结果','观察是否能够继续修改密码。','重置密码','账户邮箱','alice@example.test','验证信息','未持有邮箱令牌','确认','返回验证结果','验证结果已返回。','风险实现可能允许攻击者接管账户；安全对照拒绝缺少有效令牌的请求。令牌应随机、短期有效、单次使用，并对找回请求限速。']
    ]},
    session: { name: '会话标识', steps: [
      ['用户登录','Alice 使用账户登录虚拟网站。','登录','邮箱','alice@example.test','密码','••••••••','登录','验证账户','等待登录。','身份认证确认用户是谁；认证成功后，网站通过会话标识关联后续请求。'],
      ['建立会话','服务端创建会话并返回标识。','个人中心','当前账户','alice@example.test','登录状态','已登录','查看资料','签发会话标识','浏览器已收到会话标识。','风险示例使用连续编号；安全实现使用不可预测的随机会话标识，通过安全 Cookie 传递。标识本身不能包含敏感信息。'],
      ['猜测标识','另一个访问者尝试构造会话标识。','个人中心','请求身份','另一位访问者','提交的标识','SID-101','访问资料','查找会话记录','访问请求已发送。','如果会话标识可预测，攻击者可能猜到有效标识并冒用会话。随机标识使其难以猜测，服务端仍需检查对应会话是否有效。'],
      ['访问结果','服务端根据会话记录决定是否允许访问。','个人中心','请求身份','另一位访问者','提交的标识','SID-101','访问资料','校验并返回结果','服务端已处理访问请求。','风险示例中猜到的 SID-101 恰好对应 Alice 的有效会话；安全示例中该值不是有效标识，服务端拒绝请求。HTTPS、Cookie 属性和会话过期也不可忽视。']
    ]},
    logout: { name: '退出登录', steps: [
      ['已登录状态','Alice 正在访问个人中心。','个人中心','当前账户','alice@example.test','登录状态','已登录','退出登录','读取会话记录','当前会话有效。','浏览器保存会话 Cookie，服务端也保存相应会话状态。两端共同决定后续访问是否有效。'],
      ['退出登录','用户点击退出，浏览器清除会话 Cookie。','已退出登录','账户','alice@example.test','浏览器 Cookie','已清除','返回登录','处理退出请求','浏览器已清除 Cookie。','仅清除浏览器 Cookie 并不等于服务端会话失效。安全实现还需要在服务端撤销对应会话。'],
      ['重放旧标识','假设旧会话标识此前已被复制。','个人中心','请求身份','持有旧标识的访问者','旧标识','SID-101','访问资料','查询旧会话','请求已发送至服务端。','攻击者若已获得旧会话标识，仍可能在别处发送它；是否能访问取决于服务端是否仍接受该会话。'],
      ['查看结果','比较退出后旧会话的状态。','个人中心','请求身份','持有旧标识的访问者','旧标识','SID-101','访问资料','返回访问结果','服务端已处理请求。','风险实现的服务端记录仍有效，旧标识可能继续访问；安全对照在退出时使会话失效，重放请求被拒绝。']
    ]}
  };
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let scenario = 'storage', safe = false, step = 0, elapsed = 0, playing = false, manual = false, speed = 1, last = 0, frame = 0, resume = false;
  const duration = 10, total = () => cases[scenario].steps.length * duration;
  const time = seconds => `${String(Math.floor(seconds / 60)).padStart(2,'0')}:${String(Math.floor(seconds % 60)).padStart(2,'0')}`;
  function details() {
    if (scenario === 'storage') return {store: step === 0 ? '等待注册' : safe ? 'alice@example.test\nsalt: 7f2a…（示意）\nArgon2id: $argon2id$…' : 'alice@example.test\npassword: Campus123!（示例）', result: step === 0 ? '请填写信息以创建账户。' : step === 2 ? (safe ? '记录泄露：密码没有以明文保存。' : '记录泄露：密码明文直接暴露。') : '账户已创建。', note: safe ? '独立随机盐 + 密码专用 KDF' : '数据库保存了密码明文'};
    if (scenario === 'recovery') return {store: safe ? '验证方式：邮箱一次性令牌\n令牌状态：未提供' : '验证方式：安全问题\n答案：已知', result: step < 3 ? '请完成身份验证。' : safe ? '验证未通过，请使用邮件中的重置链接。' : '验证通过。新密码：••••••••　[确认修改]', note: safe ? '缺少有效令牌，不能重置' : '仅凭已知答案即可重置'};
    if (scenario === 'session') return {store: step === 0 ? '等待登录' : safe ? 'Alice：SID-r4K9…（随机示意）\n状态：有效\nSID-101：不存在' : 'Alice：SID-101\n状态：有效\n编号方式：连续递增', result: step < 2 ? (step === 0 ? '请输入登录信息。' : '欢迎，Alice。') : step === 2 ? '正在验证会话…' : safe ? '请先登录后查看个人资料。' : 'Alice 的个人资料\n邮箱：alice@example.test\n账户设置　订单记录', note: safe ? '随机标识，猜测值未匹配' : '可预测的标识被猜中'};
    return {store: step === 0 ? 'SID-101 → Alice\n状态：有效' : safe ? 'SID-101 → Alice\n状态：已失效' : 'SID-101 → Alice\n状态：仍然有效', result: step === 0 ? '欢迎，Alice。' : step === 1 ? '您已退出登录。' : step === 2 ? '正在验证旧会话…' : safe ? '会话已失效，请重新登录。' : 'Alice 的个人资料\n邮箱：alice@example.test\n账户设置　订单记录', note: safe ? '退出时服务端撤销会话' : '仅清除浏览器 Cookie'};
  }
  function attackView() {
    const views = {
      storage: {actor:'数据库泄露后的攻击者', action: safe ? '获取盐和密码哈希' : '获取明文密码', target:'账户数据库', weak:'password: Campus123!', protected:'salt + Argon2id 哈希', outcome: safe ? '无法直接读取原密码；弱密码仍可能遭离线猜测。' : '拿到明文密码，可尝试登录或利用其他网站上的密码复用。'},
      recovery: {actor:'冒充 Alice 的访问者', action:'提交已知的安全问题答案', target:'密码找回验证', weak:'只检查安全问题答案', protected:'要求有效的一次性邮件令牌', outcome: safe ? '没有邮箱令牌，无法进入重置流程。' : '安全问题验证通过，可进入设置新密码页面。'},
      session: {actor:'另一位访问者', action:'尝试猜测 SID-101', target:'会话校验', weak:'SID-101 → Alice', protected:'随机会话标识，SID-101 不匹配', outcome: safe ? '猜测的标识无效，个人资料未开放。' : '猜中的标识对应 Alice，个人资料被访问。'},
      logout: {actor:'持有旧标识的访问者', action:'重放已复制的 SID-101', target:'退出后的会话校验', weak:'SID-101 仍然有效', protected:'SID-101 已在服务端失效', outcome: safe ? '旧标识被拒绝，个人资料未开放。' : '旧标识仍有效，个人资料再次被访问。'}
    };
    const v = views[scenario];
    const active = step >= 2;
    return `<section class="auth-attack ${active ? 'is-active' : ''} ${step === 3 ? 'is-final' : ''} ${safe ? 'is-safe' : 'is-risk'}"><div class="auth-attack-heading"><strong>${active ? '攻击过程' : '接下来观察'}</strong><span>${escape(v.actor)}</span></div><div class="auth-attack-path"><div><small>攻击者操作</small><b>${escape(v.action)}</b></div><span class="auth-arrow">→</span><div><small>${escape(v.target)}</small><b class="auth-risk-mark">${escape(safe ? v.protected : v.weak)}</b></div><span class="auth-arrow">→</span><div><small>实际影响</small><b>${escape(v.outcome)}</b></div></div></section>`;
  }
  function render() {
    const current = cases[scenario].steps[step], detail = details();
    let record = escape(detail.store);
    if (!safe && ((scenario === 'storage' && step >= 1) || (scenario !== 'storage' && step >= 2))) {
      const target = scenario === 'storage' ? 'password: Campus123!（示例）' : scenario === 'recovery' ? '答案：已知' : scenario === 'session' ? 'Alice：SID-101' : '状态：仍然有效';
      record = record.replace(escape(target), `<span class="auth-inline-risk">${escape(target)}</span>`);
    }
    const result = !safe && step === 3 && scenario !== 'storage' ? `<span class="auth-inline-risk">${escape(detail.result)}</span>` : escape(detail.result);
    $('#auth-index').textContent = `动画 ${String(step + 1).padStart(2,'0')} / 04 · ${manual ? '手动逐段' : '自动播放'}`;
    $('#auth-step').textContent = current[0]; $('#auth-description').textContent = current[1];
    $('#auth-stage').innerHTML = `<div class="auth-web-demo" data-phase="0"><section class="auth-browser"><div class="auth-browser-bar"><i></i><i></i><i></i><span>account.example.test / ${scenario}</span></div><div class="auth-browser-body"><div class="auth-site-head"><b>校园服务平台</b><span>帮助中心</span></div><h4>${escape(current[2])}</h4><p>安全、便捷地管理您的账户</p><label>${escape(current[3])}<span class="auth-input">${escape(current[4])}</span></label><label>${escape(current[5])}<span class="auth-input">${escape(current[6])}</span></label><button class="auth-page-button" type="button" data-action>${escape(current[7])}</button><div class="auth-result"><small>页面显示</small><div>${result}</div></div></div></section><section class="auth-server"><div class="auth-server-head"><strong>服务端处理</strong><span>虚拟状态</span></div><div class="auth-transfer"><span>网页请求</span><i>→</i><span>认证服务</span><i>→</i><span>状态记录</span><b>请求</b></div><div class="auth-record"><small>${scenario === 'storage' ? '账户数据库' : scenario === 'recovery' ? '身份验证' : '会话记录'}</small><pre>${record}</pre></div><div class="auth-status"><small>${escape(current[8])}</small><strong>${escape(detail.note)}</strong></div></section></div><p class="auth-phase"></p>`;
    $('#auth-stage').insertAdjacentHTML('beforeend', attackView());
    $('#auth-explanation-title').textContent = current[0]; $('#auth-explanation').textContent = current[10];
    $('#auth-flow').innerHTML = cases[scenario].steps.map((item, i) => `<div class="${i === step ? 'is-active' : i < step ? 'is-complete' : ''}">${escape(item[0])}</div>`).join('');
    dialog.querySelectorAll('[data-scenario]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.scenario === scenario)));
    dialog.querySelectorAll('[data-security]').forEach(button => button.setAttribute('aria-pressed', String((button.dataset.security === 'safe') === safe)));
    $('[data-action]').onclick = () => { stop(); elapsed = 0; controls(); play(); };
    controls();
  }
  function controls() {
    $('#auth-now').textContent = time(step * duration + elapsed); $('#auth-total').textContent = time(total());
    $('#auth-progress').value = Math.round((step * duration + elapsed) / total() * 1000);
    $('[data-pause]').textContent = playing ? '暂停' : '继续'; $('[data-mode]').textContent = manual ? '手动逐段' : '自动播放';
    $('[data-prev]').disabled = step === 0; $('[data-next]').disabled = step === cases[scenario].steps.length - 1;
    const stage = $('.auth-web-demo'); if (stage) { const phase = Math.min(3, Math.floor(elapsed / duration * 4)); stage.dataset.phase = phase; $('.auth-attack').dataset.phase = phase; $('.auth-phase').textContent = ['① 查看网页与当前信息','② 网页向服务端提交请求','③ 服务端检查并更新状态','④ 网页显示处理结果'][phase]; }
  }
  function stop() { playing = false; cancelAnimationFrame(frame); last = 0; controls(); }
  function tick(now) { if (!playing || !dialog.open) return; if (last) elapsed += Math.min((now-last)/1000,.1)*speed; last = now; if (elapsed >= duration) { if (manual || step === cases[scenario].steps.length - 1) { elapsed = duration; stop(); } else { step++; elapsed = 0; render(); } } controls(); if (playing) frame = requestAnimationFrame(tick); }
  function play() { if (step === cases[scenario].steps.length - 1 && elapsed >= duration) { step = 0; elapsed = 0; render(); } if (!playing) { playing = true; last = 0; controls(); frame = requestAnimationFrame(tick); } }
  function go(next) { const was = playing; stop(); step = Math.max(0, Math.min(cases[scenario].steps.length - 1, next)); elapsed = 0; render(); if (was) play(); }
  opener.onclick = () => { step = 0; elapsed = 0; dialog.showModal(); render(); play(); };
  $('[data-close]').onclick = () => dialog.close(); dialog.addEventListener('close', () => { stop(); opener.focus(); });
  dialog.querySelectorAll('[data-scenario]').forEach(button => button.onclick = () => { const was = playing; stop(); scenario = button.dataset.scenario; step = 0; elapsed = 0; render(); if (was) play(); });
  dialog.querySelectorAll('[data-security]').forEach(button => button.onclick = () => { const was = playing; stop(); safe = button.dataset.security === 'safe'; step = 0; elapsed = 0; render(); if (was) play(); });
  $('[data-restart]').onclick = () => { stop(); step = 0; elapsed = 0; render(); play(); }; $('[data-pause]').onclick = () => playing ? stop() : play(); $('[data-mode]').onclick = () => { manual = !manual; controls(); }; $('[data-speed]').onchange = event => { speed = Number(event.target.value); }; $('[data-prev]').onclick = () => go(step - 1); $('[data-next]').onclick = () => go(step + 1);
  $('#auth-progress').oninput = event => { const value = Number(event.target.value); if (playing) resume = true; stop(); const position = value / 1000 * total(); step = Math.min(cases[scenario].steps.length - 1, Math.floor(position / duration)); elapsed = position - step * duration; render(); };
  $('#auth-progress').onchange = () => { if (resume && step * duration + elapsed < total()) play(); resume = false; };
})();
