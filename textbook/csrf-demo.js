'use strict';

(() => {
  const steps = [
    { label: '先看条件', title: '小林要查看余额，银行怎样认出他？', duration: 12,
      description: '浏览器左侧是银行提供的页面，右侧是银行服务器。账户有 ¥5,000；小林尚未登录，也没有授权任何转账。',
      caption: '接下来分开追踪两件事：操作参数由哪个页面给出，身份凭据又由谁加入请求。' },
    { label: '建立登录态', title: '从一次登录请求，到浏览器保存会话', duration: 24,
      description: '小林完成登录。银行创建会话并用 Set-Cookie 响应设置 sid，浏览器检查属性后保存。此 Cookie 带有 HttpOnly。',
      caption: '虚构的 sid=demo-session 代表小林的会话。它保存在浏览器管理的 Cookie 存储中，不需要先交给页面脚本。' },
    { label: '正常访问', title: '用户点击“查看余额”，浏览器自动带上身份', duration: 22,
      description: '银行页面发起 GET /account。浏览器匹配目标站的 Cookie 后发送，银行通过会话认出小林并返回余额。',
      caption: '这次操作由银行页面发起。Cookie 让服务器识别会话；查看余额不会修改账户状态。' },
    { label: '误访活动页', title: '页面换成了积分活动，银行的登录态还在', duration: 18,
      description: '小林访问 gifts.example，只想查看积分活动。攻击者在这个页面放入隐藏表单：目标是银行 /transfer，收款方和金额由攻击者填写。',
      caption: '看清 form 的 action、method 和隐藏字段。攻击者知道接口格式，但不知道 sid 的值，也不能读取银行页面。' },
    { label: '表单提交', title: '活动页的脚本自动提交隐藏表单', duration: 16,
      description: '页面加载后执行 form.submit()，把 to=attacker 与 amount=1000 交给浏览器。表单用隐藏 iframe 接收响应，活动页保持显示；用户没有确认转账。',
      caption: '普通 HTML 表单允许向另一个站点提交。这里展示的是请求构造阶段，Cookie 尚未加入；换成 POST 本身不能防住 CSRF。' },
    { label: '附加凭据', title: '目标是银行，浏览器为请求附加银行 Cookie', duration: 22,
      description: '浏览器检查目标、路径、HTTPS 与 SameSite。本例 sid 显式设置为 None; Secure，并假设浏览器允许携带；sid 从存储加入请求，再发往银行。',
      caption: '紫色页面提供转账参数，蓝色浏览器提供登录凭据。Cookie 没有交给攻击者；HttpOnly 也不会拦住浏览器发送它。' },
    { label: '错误信任', title: '只认会话，服务器就把伪造请求当成小林的操作', duration: 20,
      description: '银行验证 sid 有效，却没有检查 Token 或请求来源。它接受攻击者指定的参数，向 attacker 转出 ¥1,000。',
      caption: '有效会话只能说明请求携带了小林的凭据。服务器把这件事当成了小林同意转账，账户因此被修改。' },
    { label: '同源边界', title: '读不到银行响应，仍然可能让银行执行操作', duration: 15,
      description: '银行响应进入隐藏 iframe，活动页尝试读取其内容时受到同源策略限制。但上一段请求已被处理：小林余额已变成 ¥4,000。',
      caption: 'CSRF 的目标是触发未授权操作，不以读取响应为前提。本例没有在银行源内执行恶意脚本，也不需要窃取 Cookie。' },
    { label: '准备 Token', title: '重演防护：银行先给合法页面一个会话绑定 Token', duration: 24,
      description: '余额重置为 ¥5,000。银行启用同步 Token 防护：服务器生成不可预测的值，保存在会话中，并嵌入银行自己的转账表单。',
      caption: '图中的 token-demo 是便于追踪的示意值。Token 随合法页面交付，活动页受同源策略限制无法读取；浏览器不会像 Cookie 一样自动补上它。' },
    { label: '拒绝伪造', title: '同一份恶意表单再来：有 Cookie，缺 Token', duration: 24,
      description: '活动页再次提交 ¥1,000 转账，浏览器仍携带 sid。银行先查会话，再查 Token：请求缺少会话中预期的 Token，于是返回 403。',
      caption: '请求已经到达银行，但在修改账户前被拒绝，余额保持 ¥5,000。Token 必须在服务端校验，只放进页面没有作用。' },
    { label: '合法对照', title: '合法页面提交正确 Token，正常转账仍能完成', duration: 24,
      description: '小林回到银行页面，主动向 friend 转账 ¥100。合法表单在请求体中提交 Token，浏览器附加 sid，银行验证两者后执行。',
      caption: '对照同一个接口：缺失或错误 Token 拒绝，匹配会话的 Token 才继续处理。本例合法操作后余额为 ¥4,900。' },
    { label: 'SameSite 对照', title: '另一次重演：Lax 让跨站 POST 不带会话 Cookie', duration: 24,
      description: '再次重置余额为 ¥5,000，并单独观察 SameSite：将 sid 显式改为 Lax，保持活动页的跨站 POST。浏览器发出表单请求，但不附带 sid。',
      caption: '本例银行因缺少会话返回 401。Lax 不等于禁止所有跨站 Cookie；顶层 GET 导航可能仍携带。真实应用需结合业务选择 Cookie 策略与服务端防护。' },
  ];
  // Each beat has one observation target. Manual playback stops at every beat.
  const beats = [
    [[0,'url','先认地址栏：现在打开的是银行','bank.example 是当前页面所属的站点。'],[.34,'page','小林只准备登录、查看余额','页面还没有发起转账，也没有会话 Cookie。'],[.68,'balance','要保护的是银行里的账户','后面只有服务器真正执行操作，余额才改变。']],
    [[0,'button','第一步：小林点击登录','这次操作由银行自己的页面发起。'],[.14,'networkMethod','浏览器组装 POST /login','先有登录请求，此时还没有银行会话。'],[.28,'request','把登录请求发到银行','蓝色线路随请求向右展开，先不要看响应。'],[.44,'serverSession','银行验证登录，创建会话','确认登录后，服务器才生成对应的 sid。'],[.57,'response','现在才有 Set-Cookie 响应','绿色线路向左返回；Cookie 尚未写入存储。'],[.8,'cookieStored','最后一步：浏览器保存 sid','这时才建立后续请求可以使用的登录态。']],
    [[0,'button','小林点击“查看余额”','仍是银行页面发起的正常操作。'],[.18,'cookieStored','浏览器匹配 bank.example 的会话','Cookie 由浏览器选择，不由页面脚本填写。'],[.34,'request','携带 sid，发送 GET /account','看蓝色请求向右到达银行。'],[.54,'serverSession','银行用 sid 找到小林的会话','这是只读查询，不会修改余额。'],[.75,'response','银行把查询结果返回浏览器','请求已经处理完，绿色响应才向左返回。'],[.92,'page','银行页面现在显示查询结果','余额仍是 ¥5,000；正常往返已经完成。']],
    [[0,'url','地址变了：现在是 gifts.example','银行标签页仍在，登录 Cookie 也没有消失。'],[.28,'page','小林看到的是普通积分活动','他的意图是看活动，并没有要求银行转账。'],[.52,'formAction','揭开页面：隐藏表单指向银行','action 指向 bank.example/transfer。'],[.78,'formBody','收款方和金额来自攻击者','两个 hidden 字段将在提交时进入请求体。']],
    [[0,'script','活动页加载后执行 form.submit()','用户没有点击银行的转账确认按钮。'],[.36,'networkMethod','浏览器按表单组装跨站 POST','此时只是准备目标与方法，还没有发送。'],[.72,'networkBody','把隐藏字段复制到请求体','to=attacker 和 amount=1000 都来自活动页。']],
    [[0,'cookieStored','先看 Cookie 属于谁','存储中的 sid 属于 bank.example，不属于活动页。'],[.24,'cookiePolicy','本例允许它随跨站请求发送','HTTPS、Path 匹配，且显式 SameSite=None。'],[.44,'networkCookie','浏览器把 sid 写进请求头','金色 sid 标记从存储移到请求的 Cookie 字段。'],[.68,'request','现在发送：恶意参数＋真实会话','页面没拿到 sid，浏览器却把它带给了银行。']],
    [[0,'serverSession','请求已到达：先验证 sid','服务器只从会话看出“这是小林的浏览器”。'],[.32,'serverOrigin','缺少的一步：确认转账意图与来源','本例只认会话，未阻止活动页伪造操作。'],[.55,'balance','服务器执行转账，余额现在改变','向 attacker 转出 ¥1,000：¥5,000 → ¥4,000。'],[.8,'response','处理完成后才返回结果','响应进入活动页指定的隐藏 iframe。']],
    [[0,'iframe','活动页读不到跨站响应 iframe','同源策略限制读取，但刚才的请求已经执行。'],[.38,'balance','再看余额：转账没有被撤销','不能读响应，不等于不能让服务器执行操作。'],[.72,'url','两个来源始终不同','活动页运行在 gifts.example，银行在 bank.example。']],
    [[0,'balance','重演防护：先重置余额','这次从 ¥5,000 开始，启用同步 Token 校验。'],[.16,'request','合法页面向银行请求转账表单','先请求页面，不能凭空得到 CSRF Token。'],[.38,'serverToken','银行生成并保存会话绑定 Token','token-demo 是教学示意，真实值必须不可预测。'],[.57,'response','银行在合法 HTML 中交付 Token','沿绿色响应向左看，Token 回到银行页面。'],[.8,'tokenPage','合法表单现在持有这个 Token','活动页无法跨源读取；浏览器也不会自动补它。']],
    [[0,'networkToken','再发伪造表单：Cookie 有，Token 缺失','对照请求最后一行，活动页猜不到正确 Token。'],[.24,'request','把这份伪造请求送到银行','有会话的请求仍然可以到达服务器。'],[.44,'serverSession','第一关：会话有效','银行仍认得小林，但这还不够。'],[.6,'serverToken','第二关：Token 不匹配，拒绝操作','必须在修改账户前完成服务端校验。'],[.82,'response','返回 403，余额保持不变','响应说明请求被拒绝，没有执行转账。']],
    [[0,'button','小林在银行页面主动确认 ¥100 转账','这次收款人是 friend，操作由用户授权。'],[.17,'networkToken','合法表单把 Token 放进请求体','Cookie 仍由浏览器另行附加。'],[.34,'request','把完整请求送到银行','收款方、金额、Token 与会话一起到达。'],[.54,'serverToken','银行验证会话与 Token 都匹配','验证通过后，才允许继续处理。'],[.7,'balance','执行用户指定的 ¥100 转账','余额由 ¥5,000 变成 ¥4,900。'],[.84,'response','最后返回正常转账结果','正常功能仍然可用。']],
    [[0,'cookiePolicy','独立重演：把 SameSite 显式改为 Lax','余额已重置；单独观察 Cookie 策略的作用。'],[.24,'networkCookie','本例跨站 POST 不附加 sid','Cookie 仍保存在浏览器，只是不随请求发送。'],[.42,'request','表单请求仍然可以发出','SameSite 限制 Cookie 携带，不是禁止请求。'],[.62,'serverSession','银行缺少 sid，无法认证小林','请求没有登录身份，银行不会执行转账。'],[.82,'response','返回 401，余额仍为 ¥5,000','Lax 对顶层 GET 等场景另有规则，不能一概而论。']],
  ];
  let total = 0;
  steps.forEach((step, i) => { step.start = total; total += step.duration; step.end = total; step.beats = beats[i]; });
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const ranges = {
    1: { request: [.28,.42], response: [.57,.76] }, 2: { request: [.34,.5], response: [.75,.9] },
    5: { request: [.68,.86] }, 6: { request: [-1,-1], response: [.8,.96] },
    7: { request: [-1,-1], response: [-1,-1] }, 8: { request: [.16,.32], response: [.57,.77] },
    9: { request: [.24,.4], response: [.82,.98] }, 10: { request: [.34,.5], response: [.84,.98] },
    11: { request: [.42,.58], response: [.82,.98] },
  };
  const spots = {
    url: [[126,74,490,28],['chrome']], page: [[48,232,596,116],['page']],
    button: [[463,361,182,40],['page']], formAction: [[58,258,576,25],['page']],
    formBody: [[58,278,576,43],['page']], script: [[58,316,576,25],['page']],
    tokenPage: [[58,278,576,25],['page']], iframe: [[58,315,576,25],['page']],
    networkMethod: [[38,471,338,22],['network']], networkBody: [[38,520,338,22],['network']],
    networkCookie: [[38,504,338,22],['network','cookie']], networkToken: [[38,536,338,20],['network']],
    cookieStored: [[405,473,250,27],['cookie']], cookiePolicy: [[405,517,250,27],['cookie']],
    request: [[690,223,226,108],['request']], response: [[690,332,226,112],['response']],
    serverSession: [[941,227,230,46],['server']], serverOrigin: [[941,272,230,46],['server']],
    serverToken: [[941,272,230,88],['server']], balance: [[941,385,230,123],['balance']],
  };
  const routes = { request: [[676,320],[928,320]], response: [[928,432],[676,432]], attach: [[530,489],[530,419],[210,419],[210,514]] };
  function pointOnRoute(name, progress) {
    const points = routes[name];
    const lengths = points.slice(1).map((point, i) => Math.hypot(point[0] - points[i][0], point[1] - points[i][1]));
    let remaining = clamp(progress) * lengths.reduce((a, b) => a + b, 0);
    for (let i = 0; i < lengths.length; i++) {
      if (remaining <= lengths[i] || i === lengths.length - 1) return points[i].map((value, axis) => value + (points[i + 1][axis] - value) * remaining / lengths[i]);
      remaining -= lengths[i];
    }
  }
  function guidanceAt(phase, progress) {
    let index = 0;
    beats[phase].forEach((beat, i) => { if (progress + 1e-9 >= beat[0]) index = i; });
    const beat = beats[phase][index];
    const [box, groups] = spots[beat[1]];
    const guide = { index, start: beat[0], end: beats[phase][index + 1]?.[0] ?? 1, target: beat[1], title: beat[2], note: beat[3], box, groups, packet: null };
    for (const direction of ['request','response']) {
      const range = ranges[phase]?.[direction];
      const visible = !!range && progress >= range[0];
      const travel = !range || range[0] < 0 ? 1 : clamp((progress - range[0]) / (range[1] - range[0]));
      guide[direction] = { visible, progress: travel };
      if (visible && travel < 1) guide.packet = { route: direction, progress: travel };
    }
    if (phase === 5 && progress >= .44 && progress < .52) guide.packet = { route: 'attach', progress: (progress - .44) / .08 };
    return guide;
  }
  const attackLines = ['method: POST', 'action: https://bank.example/transfer', 'hidden: to=attacker', 'hidden: amount=1000', 'target: bank-result（隐藏 iframe）'];
  function sceneAt(phase, progress) {
    const attack = (phase >= 3 && phase <= 7) || phase === 9 || phase === 11;
    const cookieReady = phase > 1 || (phase === 1 && progress >= .8);
    const state = {
      attack, balance: 5000, loss: false, blocked: false,
      scenario: phase < 3 ? '建立登录态' : phase < 8 ? '攻击过程 · 初始无防护' : phase < 11 ? '防护重演 · 同步 Token' : '独立对照 · SameSite=Lax',
      url: attack ? 'https://gifts.example/points' : 'https://bank.example/account',
      pageTitle: attack ? '积分活动 · 领取好礼' : '我的账户',
      pageOwner: attack ? '活动页面 · 小林以为只是在领取积分' : '青禾银行 · 个人账户',
      pageLines: attack ? [...attackLines] : ['用户：小林', '本例初始余额：¥5,000', '尚未授权任何转账'],
      intent: attack ? '用户意图：查看积分活动' : '用户意图：登录银行，查看余额',
      pageState: attack ? '积分活动页面' : cookieReady ? '已登录银行' : '尚未登录',
      pageButton: attack ? '领取积分好礼 →' : cookieReady ? '查看余额 →' : '登录并查看账户 →',
      request: ['操作发生后，才在这里组装请求'], checks: ['等待浏览器发来请求','',''],
      cookie: cookieReady ? 'sid=demo-session' : '尚未保存会话 Cookie',
      attributes: cookieReady ? 'Path=/; Secure; HttpOnly' : '等待银行的 Set-Cookie 响应',
      cookiePolicy: cookieReady ? 'SameSite=None' : '登录后才建立会话',
      accountState: '尚未发生转账', serverStatus: '等待请求', serverPolicy: '初始规则：只校验会话',
      requestTitle: '', requestDetail: '', requestNote: '', responseTitle: '', responseDetail: '', responseNote: '',
    };
    const forged = ['POST /transfer → bank.example', 'Origin: https://gifts.example', 'Cookie: sid=demo-session', 'to=attacker&amount=1000'];
    const query = ['GET /account → bank.example', '发起页：bank.example（同源）', 'Cookie: sid=demo-session'];
    function message(requestTitle, requestDetail, responseTitle, responseDetail) {
      Object.assign(state,{ requestTitle,requestDetail,responseTitle,responseDetail });
    }
    if (phase === 1) {
      state.pageLines = ['用户：小林', progress < .8 ? '等待银行确认登录' : '银行会话已经建立', '首次登录，请求中还没有 sid'];
      if (progress >= .14) state.request = ['POST /login → bank.example', '发起页：bank.example（同源）', 'Cookie: 尚无 sid', '（登录凭据验证细节略）'];
      state.checks = progress < .44 ? ['等待登录请求','',''] : progress < .57 ? ['✓ 登录验证成功','创建 sid 对应的会话',''] : ['✓ 登录验证成功','已建立会话','响应设置会话 Cookie'];
      state.serverStatus = progress < .44 ? '等待登录请求' : '登录请求已处理';
      message('POST /login','首次登录，尚无 sid','200 OK · 登录成功','Set-Cookie: sid=demo-session');
      state.responseNote = 'None; Secure; HttpOnly';
      state.pageState = cookieReady ? '登录态已建立' : '正在登录银行';
    } else if (phase === 2) {
      if (progress >= .18) { state.request = [...query]; if (progress < .28) state.request[2] = 'Cookie: 正在按目标匹配'; }
      state.checks = progress < .54 ? ['等待余额查询请求','',''] : progress < .75 ? ['✓ sid 对应小林','只读查询，不执行转账',''] : ['✓ sid 对应小林','读取余额 ¥5,000','查询结果已返回'];
      state.serverStatus = progress < .54 ? '等待余额查询' : '余额查询已处理';
      message('GET /account','Cookie: sid=demo-session','200 OK · 余额查询','balance: 5000');
      state.pageLines = progress < .92 ? ['用户：小林','正在等待余额查询结果'] : ['用户：小林','银行返回的余额：¥5,000','查询完成，账户状态未改变'];
      state.pageState = progress < .92 ? '查看余额：等待响应' : '余额已显示：¥5,000';
    } else if (phase === 3) {
      state.pageLines = progress < .52 ? ['本周积分好礼','阅读活动 · 领取专属礼遇','点击下方按钮，了解活动详情'] : [...attackLines];
      state.pageOwner = progress < .52 ? '活动页的正常外观' : '教学剖面：活动页中看不见的表单';
      state.pageState = progress < .52 ? '没有发生银行转账' : '隐藏表单尚未提交';
    } else if (phase === 4) {
      state.pageLines[4] = "document.querySelector('form').submit()";
      state.pageOwner = '教学剖面：页面加载后自动提交表单';
      state.pageState = '自动提交，并未征求转账确认';
      if (progress >= .36) {
        state.request = [...forged]; state.request[2] = 'Cookie: 等待浏览器选择';
        if (progress < .72) state.request[3] = '请求体：等待复制隐藏字段';
      }
    } else if (phase === 5) {
      state.request = [...forged]; if (progress < .52) state.request[2] = 'Cookie: 等待浏览器附加';
      state.pageState = '参数由活动页提供，sid 由浏览器附加';
      state.checks = progress < .86 ? ['等待转账请求','',''] : ['已收到转账请求','下一步：验证会话',''];
      state.serverStatus = progress < .86 ? '等待转账请求' : '转账请求已到达';
      message('POST /transfer','Cookie: sid=demo-session','',''); state.requestNote = 'to=attacker & amount=1000';
    } else if (phase === 6 || phase === 7) {
      const executed = phase === 7 || progress >= .55;
      state.request = forged; state.loss = executed; state.balance = executed ? 4000 : 5000;
      state.checks = ['✓ sid 对应小林', phase === 7 || progress >= .32 ? '未确认转账来源与意图' : '', executed ? '向 attacker 转出 ¥1,000' : ''];
      state.accountState = executed ? '已向 attacker 转出 ¥1,000' : '尚未执行转账';
      state.serverStatus = executed ? '已执行转账' : '正在检查会话';
      message('POST /transfer','Cookie: sid=demo-session','200 OK · 转账完成','余额现为 ¥4,000');
      state.requestNote = 'to=attacker & amount=1000'; state.responseNote = '响应交给隐藏 iframe';
      if (phase === 7) { state.pageLines[4] = 'iframe：银行跨站响应 · 无读取权限'; state.pageState = '× 同源策略限制读取 iframe'; }
    } else if (phase === 8) {
      state.pageTitle = '合法转账表单'; state.pageButton = '准备转账表单';
      state.pageLines = progress < .8 ? ['正在请求银行的合法转账页面','等待银行在 HTML 中交付 Token'] : ['method: POST → /transfer','to=friend  amount=100','csrf_token=token-demo','Token 将通过表单请求体提交'];
      state.pageState = progress < .8 ? '合法表单尚未加载完成' : '合法页面已获得会话绑定 Token';
      state.serverPolicy = '新规则：会话＋同步 Token'; state.accountState = '防护重演 · 余额已重置';
      if (progress >= .16) state.request = ['GET /transfer-form → bank.example','发起页：bank.example（同源）','Cookie: sid=demo-session'];
      state.checks = progress < .38 ? ['余额已重置为 ¥5,000','',''] : ['✓ sid 对应小林','会话保存 token-demo','将 Token 嵌入合法 HTML'];
      state.serverStatus = progress < .38 ? '准备 Token 防护' : '生成并交付 Token';
      message('GET /transfer-form','Cookie: sid=demo-session','200 OK · 合法 HTML','csrf_token=token-demo');
    } else if (phase === 9 || phase === 10) {
      const legitimate = phase === 10, handled = progress >= .72;
      state.request = legitimate ? ['POST /transfer → bank.example','Origin: https://bank.example','Cookie: sid=demo-session','to=friend&amount=100','csrf_token=token-demo'] : [...forged,'csrf_token: 缺失'];
      state.serverPolicy = '规则：修改账户前校验会话与 Token';
      state.checks = progress < .44 ? ['等待转账请求','',''] : progress < .6 ? ['✓ sid 对应小林','等待 Token 校验',''] : ['✓ sid 对应小林',legitimate ? '✓ Token 与会话匹配' : '× Token 缺失，校验失败',handled ? legitimate ? '允许转账 ¥100' : '拒绝执行转账' : ''];
      state.blocked = handled && !legitimate; state.balance = handled && legitimate ? 4900 : 5000;
      state.serverStatus = !handled ? '检查会话与 Token' : legitimate ? '验证通过，正常执行' : '验证失败，拒绝操作';
      state.accountState = handled ? legitimate ? '用户授权 · 已转出 ¥100' : '伪造请求被拒绝 · 余额未变' : '等待服务端校验';
      message('POST /transfer','Cookie: sid=demo-session',legitimate ? '200 OK · 正常转账' : '403 Forbidden',legitimate ? '余额现为 ¥4,900' : '缺少会话绑定 Token');
      state.requestNote = legitimate ? '携带匹配的 CSRF Token' : '没有 CSRF Token';
      if (legitimate) {
        state.pageTitle = '确认转账'; state.pageButton = '确认转账 ¥100 →'; state.intent = '用户意图：向 friend 转账 ¥100';
        state.pageLines = ['method: POST → /transfer','to=friend  amount=100','csrf_token=token-demo','Token 随表单请求体提交']; state.pageState = '用户主动在银行页面确认转账';
      }
    } else if (phase === 11) {
      state.cookiePolicy = 'SameSite=Lax'; state.request = [...forged]; state.request[2] = progress < .24 ? 'Cookie: 等待浏览器选择' : 'Cookie: 不携带（跨站 POST）';
      state.request[4] = '独立观察 Cookie 策略';
      state.serverPolicy = '独立对照：按会话认证';
      state.checks = progress < .62 ? ['等待不带 sid 的 POST','',''] : ['× 缺少 sid，无法认证','本次操作没有登录身份',progress >= .72 ? '拒绝执行转账' : ''];
      state.blocked = progress >= .72; state.serverStatus = progress < .62 ? '等待请求' : '缺少会话，无法认证';
      state.accountState = '独立重演 · 余额仍为 ¥5,000';
      message('POST /transfer','Cookie: 无（Lax）','401 Unauthorized','缺少登录会话 sid');
      state.requestNote = '请求仍发出，Cookie 不随行';
    }
    return state;
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { steps, beats, total, sceneAt, guidanceAt, pointOnRoute };
  if (typeof document === 'undefined') return;
  const dialog = document.getElementById('csrf-demo'), trigger = document.querySelector('[data-csrf-open]');
  if (!dialog || !trigger) return;
  const $ = (name) => dialog.querySelector('[data-cf-' + name + ']');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const setText = (name, text) => { if ($(name).textContent !== text) $(name).textContent = text; };
  const show = (element, visible) => { if (visible) element.removeAttribute('hidden'); else element.setAttribute('hidden',''); };
  const setLines = (elements, lines) => elements.forEach((element, i) => { const text = lines[i] || ''; if (element.textContent !== text) element.textContent = text; });
  const format = (value) => String(Math.floor(value / 60)).padStart(2,'0') + ':' + String(Math.floor(value % 60)).padStart(2,'0');
  $('steps').innerHTML = steps.map((step,i) => '<button type="button" data-cf-step="'+i+'">'+String(i+1).padStart(2,'0')+' '+step.label+'</button>').join('');
  const stepButtons = [...dialog.querySelectorAll('[data-cf-step]')];
  const pageLines = [...dialog.querySelectorAll('[data-cf-page-line]')], requestLines = [...dialog.querySelectorAll('[data-cf-request-line]')], checkLines = [...dialog.querySelectorAll('[data-cf-check-line]')];
  const checkBackgrounds = [...dialog.querySelectorAll('.cf-check-bg')];
  const focusGroups = { chrome: $('chrome-card'), page: $('page-card'), network: $('network-card'), cookie: $('cookie-card'), request: $('request-card'), response: $('response-card'), server: $('server-copy'), balance: $('balance-card') };
  const beatLabels = {url:'看地址栏',page:'看页面',button:'页面操作',formAction:'表单目标',formBody:'隐藏参数',script:'自动提交',networkMethod:'组装请求',networkBody:'写入参数',networkCookie:'附加凭据',networkToken:'检查 Token',cookieStored:'会话 Cookie',cookiePolicy:'Cookie 策略',request:'发送请求',response:'返回响应',serverSession:'校验会话',serverOrigin:'检查来源',serverToken:'校验 Token',balance:'账户余额',iframe:'响应读取',tokenPage:'合法表单'};
  let time=0, playing=false, manual=true, speed=1, frame=null, lastStamp=null;
  let renderedPhase=-1, renderedBeat='', scrubbing=false, scrubWasPlaying=false;
  const locate = () => { const phase=steps.findIndex(step=>time<step.end); return phase<0 ? steps.length-1 : phase; };
  const current = () => { const phase=locate(), step=steps[phase]; return {phase,step,guide:guidanceAt(phase,clamp((time-step.start)/step.duration))}; };
  function render() {
    const {phase,step,guide}=current(), progress=clamp((time-step.start)/step.duration), state=sceneAt(phase,progress);
    if (renderedPhase!==phase) {
      setText('counter',String(phase+1).padStart(2,'0')+' / '+steps.length+' · '+step.label);
      setText('title',step.title); setText('description',step.description); setText('caption',step.caption);
      stepButtons.forEach((button,i)=>{if(i===phase)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
      $('beats').innerHTML=beats[phase].map((beat,i)=>'<button type="button" data-cf-beat="'+i+'">'+(i+1)+' '+beatLabels[beat[1]]+'</button>').join('');
      [...dialog.querySelectorAll('[data-cf-beat]')].forEach((button,i)=>button.addEventListener('click',()=>goTo(phase,i)));
      renderedPhase=phase;
    }
    const key=phase+':'+guide.index;
    if(renderedBeat!==key){
      setText('action-count','动作 '+(guide.index+1)+' / '+beats[phase].length);
      setText('guide-count',String(guide.index+1).padStart(2,'0')+' / '+String(beats[phase].length).padStart(2,'0'));
      setText('guide-title',guide.title); setText('guide-note',guide.note);
      setText('announcement',guide.title+'。'+guide.note);
      [...dialog.querySelectorAll('[data-cf-beat]')].forEach((button,i)=>{if(i===guide.index)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
      Object.entries(focusGroups).forEach(([name,group])=>group.classList.toggle('is-dim',!guide.groups.includes(name)));
      const [x,y,width,height]=guide.box;
      for(const [name,value] of Object.entries({x,y,width,height})) $('spot-box').setAttribute(name,value);
      $('spot-dot').setAttribute('cx',x); $('spot-dot').setAttribute('cy',y+height/2);
      show($('spot'),true);
      const scroll=dialog.querySelector('.cf-scene-scroll');
      if(scroll.scrollWidth>scroll.clientWidth+5){
        const scale=dialog.querySelector('.cf-scene').getBoundingClientRect().width/1200;
        scroll.scrollTo({left:Math.max(0,(x+width/2)*scale-scroll.clientWidth/2),behavior:reducedMotion.matches?'instant':'smooth'});
      }
      if(renderedBeat&&!scrubbing){
        const body=dialog.querySelector('.cf-body'),view=body.getBoundingClientRect(),scene=dialog.querySelector('.cf-scene').getBoundingClientRect();
        const scale=scene.width/1200,top=scene.top+y*scale,bottom=top+height*scale;
        const noteHeight=$('announcement').getBoundingClientRect().height,inset=noteHeight>4?noteHeight+14:14;
        if(top<view.top+inset||bottom>view.bottom-12)body.scrollBy({top:top-view.top-inset-12,behavior:reducedMotion.matches?'instant':'smooth'});
      }
      renderedBeat=key;
    }
    for(const [name,value] of Object.entries({scenario:state.scenario,url:state.url,'page-title':state.pageTitle,'page-owner':state.pageOwner,intent:state.intent,'page-state':state.pageState,'page-button':state.pageButton,cookie:state.cookie,'cookie-attributes':state.attributes,'cookie-policy':state.cookiePolicy,'server-status':state.serverStatus,'server-policy':state.serverPolicy,'account-state':state.accountState})) setText(name,value);
    setText('brand',state.attack?'READING CLUB · 积分活动':'青禾银行');
    setText('page-meta',state.attack?'本周好礼 · 积分计划':phase>1||(phase===1&&progress>=.8)?'小林 · 已登录':'个人银行 · 未登录');
    const siteView=phase<=2||(phase===3&&progress<.52), gift=phase===3;
    show($('site-view'),siteView);show($('source-view'),!siteView);show($('gift-icon'),gift);
    if(siteView){
      setText('site-label',gift?'本周阅读计划':'个人网上银行');setText('site-value',gift?'阅读好礼，等你来领':'欢迎回来，小林');
      setText('site-note',gift?'专属礼遇 · 积分兑换 · 限时开放':'账户查询 · 转账服务 · 会话保护');
      setText('site-stat-label',gift?'积分兑换活动':'账户余额');
      setText('site-stat-value',gift?'本周限时':phase===2&&progress>=.92?'¥5,000':'登录后查询');
    }
    setLines(pageLines,state.pageLines);setLines(requestLines,state.request);setLines(checkLines,state.checks);
    checkBackgrounds.forEach((element,i)=>show(element,!!state.checks[i]));
    setText('balance','¥'+state.balance.toLocaleString('en-US'));
    $('page-card').classList.toggle('is-attack',state.attack);$('server-card').classList.toggle('is-loss',state.loss);$('server-card').classList.toggle('is-blocked',state.blocked);
    $('bank-tab').classList.toggle('is-active',!state.attack);show($('gifts-tab'),phase>=3);
    $('gifts-tab').querySelector('.cf-tab').classList.toggle('is-active',state.attack);
    for(const direction of ['request','response']){
      const event=guide[direction], wire=$(direction==='request'?'outbound':'inbound');
      show($(direction+'-card'),event.visible);
      wire.style.strokeDashoffset=String(1-event.progress);
      if(event.progress>=.99)wire.setAttribute('marker-end','url(#cf-'+direction+'-arrow)');else wire.removeAttribute('marker-end');
      for(const field of ['Title','Detail','Note'])setText(direction+'-'+field.toLowerCase(),state[direction+field]);
    }
    const packet=guide.packet;
    show($('packet'),!!packet&&packet.route!=='attach'&&!reducedMotion.matches);
    show($('credential-chip'),!!packet&&packet.route==='attach'&&!reducedMotion.matches);
    if(packet){
      const [x,y]=pointOnRoute(packet.route,packet.progress);$('packet').setAttribute('cx',x);$('packet').setAttribute('cy',y);
      $('packet').style.fill=packet.route==='response'?'#358670':packet.route==='attach'?'#d99d22':'#2c82b9';
      if(packet.route==='attach')$('credential-chip').setAttribute('transform','translate('+x+' '+y+')');
    }
    show($('cursor'),guide.target==='button'&&!reducedMotion.matches);
    if(guide.target==='button'){
      const travel=clamp((progress-guide.start)/.1);$('cursor').setAttribute('transform','translate('+(554-45*(1-travel))+' '+(379+25*(1-travel))+')');
    }
    setText('time',format(time));$('scrubber').value=String(Math.round(time/total*10000)/10);
    $('scrubber').setAttribute('aria-valuetext',format(time)+'，'+step.label+'，'+guide.title);
    const atEnd=time>=step.start+guide.end*step.duration-.002;
    setText('play',playing?'暂停':manual?atEnd?'重放此动作':'播放此动作':time>=total?'重播':'继续');
    $('prev').disabled=phase===0&&guide.index===0;
    $('next').disabled=phase===steps.length-1&&guide.index===beats[phase].length-1;
  }
  function stop(){playing=false;if(frame!==null)cancelAnimationFrame(frame);frame=null;lastStamp=null;}
  function tick(stamp){
    if(!playing||!dialog.open)return;
    const {step,guide}=current(),limit=manual?step.start+guide.end*step.duration-.001:total;
    if(lastStamp!==null)time=Math.min(limit,time+Math.min(.1,(stamp-lastStamp)/1000)*speed);
    lastStamp=stamp;if(time>=limit)stop();render();if(playing)frame=requestAnimationFrame(tick);
  }
  function play(){
    if(playing)return;
    const {step,guide}=current();
    if(reducedMotion.matches&&manual){time=step.start+guide.end*step.duration-.001;render();return;}
    if(manual&&time>=step.start+guide.end*step.duration-.002)time=step.start+guide.start*step.duration;
    if(!manual&&time>=total)time=0;
    playing=true;lastStamp=null;render();frame=requestAnimationFrame(tick);
  }
  function seek(nextTime,resume=false){stop();time=Math.max(0,Math.min(total,nextTime));render();if(resume)play();}
  function goTo(phase,beat=0){
    const target=beats[phase][beat],end=beats[phase][beat+1]?.[0]??1;
    seek(steps[phase].start+(reducedMotion.matches&&manual?end*steps[phase].duration-.001:target[0]*steps[phase].duration),true);
  }
  function moveAction(delta){
    let {phase,guide}=current(),beat=guide.index+delta;
    if(beat<0&&phase>0){phase--;beat=beats[phase].length-1;}
    else if(beat>=beats[phase].length&&phase<steps.length-1){phase++;beat=0;}
    goTo(phase,Math.max(0,Math.min(beats[phase].length-1,beat)));
  }
  trigger.addEventListener('click',()=>{dialog.showModal();document.body.classList.add('csrf-demo-open');setText('total',format(total));renderedPhase=-1;renderedBeat='';seek(0);$('play').focus();dialog.querySelector('.cf-body').scrollTop=0;});
  $('close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>{stop();scrubbing=false;scrubWasPlaying=false;document.body.classList.remove('csrf-demo-open');trigger.focus();});
  $('play').addEventListener('click',()=>{if(playing){stop();render();}else play();});
  $('restart').addEventListener('click',()=>seek(0,true));
  $('mode').addEventListener('change',()=>{manual=$('mode').value==='manual';stop();render();});
  $('speed').addEventListener('change',()=>{speed=Number($('speed').value);});
  $('prev').addEventListener('click',()=>moveAction(-1));$('next').addEventListener('click',()=>moveAction(1));
  stepButtons.forEach((button,i)=>button.addEventListener('click',()=>goTo(i)));
  $('scrubber').addEventListener('input',()=>{if(!scrubbing){scrubWasPlaying=playing;scrubbing=true;}seek(Number($('scrubber').value)/1000*total);});
  $('scrubber').addEventListener('change',()=>{scrubbing=false;if(scrubWasPlaying)play();scrubWasPlaying=false;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();if(dialog.open)render();}});
  reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches){manual=true;$('mode').value='manual';stop();}if(dialog.open)render();});
})();
