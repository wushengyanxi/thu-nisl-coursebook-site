'use strict';
const courseSqlStages = (() => {
  const columns=['编号','课程','分类','学期'];
  const asRows=rows=>rows.map(c=>[String(c.id),c.title,c.category,c.semester]);
  const table=(headers,rows,message,complete=false)=>({kind:'table',columns:headers,rows,message,complete,delay:35});
  const message=(text,complete=false)=>({kind:'message',message:text,tone:complete?'success':'notice',complete,delay:35});
  const failure=(error,complete=false)=>({kind:'error',message:error.message||String(error),complete,delay:28});
  const defaultContract=[['输入位置','输入会替换查询中的 [INPUT]。'],['运行环境','仅解析本题约定的有限语法，不访问真实数据库。']];
  function stage(id,title,shortTitle,description,goal,template,inputLabel,placeholder,principle,payloadHint,solution,explanation,fix,simulate,extra={}) {
    return {id:String(id).padStart(2,'0'),slug:`course-lab-${String(id).padStart(2,'0')}`,family:'SQL INJECTION',title,shortTitle,difficulty:id<4?'入门':id<9?'基础':'进阶',description,goal,template,inputLabel,placeholder,inputHelp:'输入会在本地教学模拟器中处理；仅支持本题说明的语法。',contract:defaultContract,principle,payloadHint,solution,explanation:`<p>${explanation}</p>`,fix,simulate,...extra};
  }
  function get(field,input,bound=false){return CourseQuery.run(field,input,bound);}
  return [
    stage(1,'正常查询：课程编号','正常查询','课程平台根据编号查询一门课程。','输入 101，观察一条课程记录。','SELECT id, title, category, semester\nFROM courses\nWHERE id = [INPUT];','课程编号','例如 101','用户输入预期只提供编号的值，查询结构由应用确定。','本题先使用一个普通数字，不需要构造额外条件。','101','编号 101 对应一条虚拟课程记录。','参数应通过绑定方式传入。',
      (input)=>{try{const rows=get('id',input);return table(columns,asRows(rows),`查询返回 ${rows.length} 条记录。`,input.trim()==='101'&&rows.length===1);}catch(e){return failure(e);}}),
    stage(2,'数值条件：改变查询范围','数值条件','编号被直接拼接到查询条件。','让查询返回全部三条课程记录。','SELECT id, title, category, semester\nFROM courses\nWHERE id = [INPUT];','课程编号','例如 101','当用户输入参与条件表达式时，输入可能改变每一行的筛选结果。','从一个不存在的编号开始，再用 OR 连接一个为真的比较。','0 OR 2=2','拼接后的条件对三条课程均成立，因此结果超出原本的单条查询。','校验编号并使用参数绑定。',
      input=>{try{const rows=get('id',input);return table(columns,asRows(rows),`查询返回 ${rows.length} 条记录。`,rows.length===3);}catch(e){return failure(e);}}),
    stage(3,'字符串条件：引号边界','字符串条件','按课程分类名称查找课程。','构造输入，让查询返回所有课程。',"SELECT id, title, category, semester\nFROM courses\nWHERE category = '[INPUT]';",'课程分类','例如 安全','分类值位于单引号中；不安全拼接可能让输入改变字符串边界。','先找出分类字符串的结束位置，再观察查询尾部。',"未知' OR 'a'='a' -- ",'条件被改变后，模拟数据中的三条课程均被返回。','使用绑定参数，不要自行拼接引号。',
      input=>{try{const rows=get('category',input);return table(columns,asRows(rows),`查询返回 ${rows.length} 条记录。`,rows.length===3);}catch(e){return failure(e);}}),
    stage(4,'组合条件：固定筛选失效','组合条件','平台本来只显示 2026 秋季的指定分类课程。','使查询结果中出现 2025 秋季的课程。',"SELECT id, title, category, semester\nFROM courses\nWHERE category = '[INPUT]' AND semester = '2026秋';",'课程分类','例如 安全','用户输入和系统固定条件共同组成查询，不安全拼接可能改变固定条件的作用。','思考如何让固定学期条件不再参与判断；本模拟支持行注释。',"未知' OR 1=1 -- ",'模拟结果包含 2025 秋季课程，说明原有学期限制没有发挥作用。','对用户输入使用绑定参数，并在服务端验证访问范围。',
      input=>{try{const rows=CourseQuery.filter('courses',`category = '${input}' AND semester = '2026秋'`);return table(columns,asRows(rows),`查询返回 ${rows.length} 条记录。`,rows.some(c=>c.semester==='2025秋'));}catch(e){return failure(e);}}),
    stage(5,'认证查询：条件被绕过','认证查询','虚拟平台把用户名和一个固定错误口令拼接进查询。','在不知道示例口令的情况下，让模拟结果出现 teacher。',"SELECT username, role\nFROM accounts\nWHERE username = '[INPUT]' AND password = '固定错误值';",'用户名','例如 teacher','只检查用户名而忽略口令条件，会改变认证逻辑。','观察用户名后的固定条件及行注释的作用。',"teacher' -- ",'固定口令条件成为注释，模拟结果只保留用户名筛选。','账户查询应使用参数绑定，口令应通过专用密码哈希验证。',
      input=>{try{const rows=CourseQuery.filter('accounts',`username = '${input}' AND password = '固定错误值'`);return table(['用户名','角色'],rows.map(x=>[x.username,x.role]),`查询返回 ${rows.length} 条记录。`,rows.some(x=>x.username==='teacher'));}catch(e){return failure(e);}}),
    stage(6,'错误反馈：观察查询边界','错误反馈','比较有效表达式和不完整表达式的反馈。','分别得到一次成功响应和一次语法错误。','SELECT id, title, category, semester\nFROM courses\nWHERE id = [INPUT];','课程编号或表达式','例如 101','错误反馈可能揭示处理阶段，但具体响应取决于应用和数据库。','先运行一个有效编号，再尝试输入不完整的比较表达式。','101；再运行 101 AND','前者可以求值；后者缺少条件，模拟器返回错误。两次运行顺序不限。','服务端应使用绑定参数，并避免向用户暴露详细内部错误。',
      (input,state)=>{try{const rows=get('id',input);state.validSeen=true;return table(columns,asRows(rows),'表达式可处理。',Boolean(state.validSeen&&state.errorSeen));}catch(e){state.errorSeen=true;return failure(e,Boolean(state.validSeen&&state.errorSeen));}}),
    stage(7,'联合查询：结果列对齐','联合查询','课程列表通过两列展示名称与分类。','在结果中增加一行由两个常量组成的教学记录。',"SELECT title, category\nFROM courses\nWHERE category = '[INPUT]';",'分类输入','输入分类或联合查询','联合结果需要与原查询的结果列相匹配。','本模拟只支持 UNION SELECT 后跟两个常量；注意字符串边界和行注释。',"未知' UNION SELECT '课程导读','公开' -- ",'追加的两个常量占据结果表中的两列，形成一条教学记录。','使用参数绑定，禁止用户输入改变查询结构。',
      input=>{try{const r=CourseQuery.union(input);return table(['课程名称','分类'],r.rows,`模拟查询返回 ${r.rows.length} 条记录。`,r.added);}catch(e){return failure(e);}},
      {contract:[...defaultContract,['支持范围','仅支持 <code>UNION SELECT</code> 后跟两个常量；不模拟任意 SQL。']]}),
    stage(8,'布尔反馈：只观察真假','布尔反馈','页面不显示课程信息，只提示是否存在记录。','分别构造一次“有结果”和一次“无结果”。','SELECT id FROM courses\nWHERE id = 101 AND ([INPUT]);','判断条件','例如 1=1','页面反馈可随条件真假变化，但不直接显示数据库内容。','尝试两个只有真假不同的常量比较。','1=1；再运行 1=2','两次响应不同，展示了真假条件与页面反馈之间的关系。','防止输入改变查询结构；统一反馈不能代替参数绑定。',
      (input,state)=>{try{const rows=CourseQuery.filter('courses',`id = 101 AND (${input})`),yes=rows.length>0;if(yes)state.trueSeen=true;else state.falseSeen=true;return message(yes?'页面反馈：有符合条件的课程。':'页面反馈：没有符合条件的课程。',Boolean(state.trueSeen&&state.falseSeen));}catch(e){return failure(e);}}),
    stage(9,'二次注入：保存与后续使用','二次注入','课程标签先被保存，随后报表重新读取并拼入查询。','先保存一段标签，再生成报表并使结果包含三条课程。',"-- 第二阶段：读取已保存的标签\nSELECT id, title, category, semester\nFROM courses\nWHERE category = '[INPUT]';",'待保存的课程标签','例如 安全','保存时和后续查询是两个不同环节；之前安全保存的数据在后续使用时仍需参数化。','先保存一个能改变字符串条件的标签，再点击生成报表。',"未知' OR 1=1 -- ",'第一阶段只保存文本；第二阶段把该文本拼进查询后，筛选条件改变。','每次执行查询都使用参数绑定，包括读取已有数据后的后续查询。',
      (input,state)=>{if(!state.hasSaved)return failure('请先保存课程标签。');try{const rows=get('category',state.saved);return table(columns,asRows(rows),`报表读取已保存的标签，返回 ${rows.length} 条课程。`,rows.length===3);}catch(e){return failure(e);}}, {secondary:true}),
    stage(10,'安全对照：参数绑定','参数绑定','对同一课程编号输入，分别运行拼接和参数绑定。','同一输入在拼接模式下返回多条课程，在绑定模式下没有匹配。','SELECT id, title, category, semester\nFROM courses\nWHERE id = [INPUT];','课程编号','例如 0 OR 2=2','参数绑定先确定查询结构，再把用户输入作为一个值传入。','先运行不安全拼接，再保持输入不变并切换参数绑定。','0 OR 2=2','拼接时输入改变了条件；绑定时整段输入作为编号值，不会成为 OR 表达式。','统一使用参数绑定，并遵循数据库账户最小权限原则。',
      (input,state)=>{try{if(state.lastInput!==input){state.lastInput=input;state.unsafeSeen=false;state.boundSeen=false;}const bound=state.mode==='bound',rows=get('id',input,bound);if(!bound&&rows.length===3)state.unsafeSeen=true;if(bound&&rows.length===0)state.boundSeen=true;return table(columns,asRows(rows),bound?'参数绑定：整段输入作为编号值。':`不安全拼接返回 ${rows.length} 条记录。`,Boolean(state.unsafeSeen&&state.boundSeen));}catch(e){return failure(e);}}, {compareMode:true})
  ];
})();
