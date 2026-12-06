'use strict';
// 教材场景仅在 iframe 中生成虚拟页面，不提交用户输入。
const courseXssStages = (() => {
  const event = '<svg onload=alert(1)>';
  const doubleAttr = '"><svg onload=alert(1)>';
  const singleAttr = "'><svg onload=alert(1)>";
  const entries = [
    ['课程公告','课程助理在公告中显示用户提交的提醒。','notice','<p class="notice-text">','</p>','课程将于周五更新',event,'输入进入公告段落，浏览器会重新解析拼接后的 HTML。','先观察输入位于哪一对标签之间。','公告内容需要作为文本输出，不能因为它看起来是普通文字就直接拼接。'],
    ['搜索关键词','平台将搜索关键词放入标记元素。','search','<p>你搜索了：<mark>','</mark></p>','密码学',event,'标记元素里的内容仍处在 HTML 文本上下文。','标记元素中的尖括号会被当成什么？','将关键词作为文本写入，避免它变成新的 DOM 元素。'],
    ['讨论区引用','讨论区在引用消息时直接插入用户内容。','quote','<blockquote>','</blockquote>','这个问题很有意思',event,'引用区的外观不会改变浏览器对其内部 HTML 的解析方式。','看引号包围的是视觉内容还是 HTML 结构。','引用内容应按普通文本展示。'],
    ['作业备注编辑','作业页面把上次输入的备注放回文本区域。','textarea','<label>作业备注</label><textarea>','</textarea>','完成实验一','</textarea><svg onload=alert(1)>','文本区域中出现正确的结束标签后，后面的内容会回到 HTML 上下文。','先结束当前文本区域，再观察后面的页面内容。','文本区域内容仍需进行适当的 HTML 编码。'],
    ['昵称输入框','资料页面将昵称放入双引号属性。','double','<label>昵称</label><input value="','">','Alice',doubleAttr,'双引号决定属性值的结束位置，提前结束会改变页面结构。','关注输入两侧的双引号，再观察生成的 HTML。','对 HTML 属性使用适当编码，并优先通过 DOM 属性赋值。'],
    ['课程标签编辑','页面在单引号属性中展示已有标签。','single',"<label>标签</label><input value='", "'>",'网络安全',singleAttr,'属性使用单引号时，对应的单引号也属于结构边界。','看清模板采用的是哪一种引号。','属性编码必须覆盖实际使用的引号。'],
    ['课程详情提示','课程卡片将文字直接放进标题属性。','title','<p title="','">把鼠标移到这里查看提示</p>','课程简介',doubleAttr,'即便属性只是用于提示，未经处理的数据也可能破坏 HTML 结构。','输入位于 title 属性里，先找属性的结束位置。','使用安全的 DOM 属性接口，并限制输入用途。'],
    ['讨论区署名','讨论区将昵称作为自定义数据属性。','data','<p data-author="','">讨论内容：欢迎交流</p>','learner',doubleAttr,'自定义 data 属性仍然遵循 HTML 属性解析规则。','属性名不同，但引号边界有什么共同点？','不要把可控数据直接拼入属性。'],
    ['图像说明文字','课程资料的图片说明被写入属性。','alt','<img src="data:," alt="','"><p>课程插图</p>','课程插图',doubleAttr,'HTML 属性里的可控输入需要维持属性边界。','观察 alt 的双引号，尝试回到 HTML 结构。','以 DOM 属性赋值或正确编码属性值。'],
    ['课程通知脚本','页面把提示语写入脚本中的字符串。','script-string','<script>const courseNote = "','"; console.log(courseNote);<\/script>','欢迎学习','";alert(1);//','JavaScript 字符串与外层 HTML 是两个不同的解析上下文。','输入位于 JavaScript 的双引号字符串中，注意语句末尾。','避免拼接脚本；用安全的数据传递方式及上下文编码。'],
    ['课程配置表达式','页面把课程配置直接作为 JavaScript 表达式。','expression','<script>window.courseSetting = ',';<\/script>','1','alert(1)','赋值语句会先求值右侧表达式。','输入不在引号中，也不需要生成 HTML 标签。','不要将不可信输入当作可执行表达式。'],
    ['实验记录注释','服务端把备注拼进脚本的单行注释。','comment-js','<script>// 课程记录：','\n<\/script>','普通备注','\nalert(1)','单行注释到换行结束，下一行可能重新作为代码解析。','考虑换行符能否改变注释范围。','不要把不可信内容拼进脚本源码或注释。'],
    ['页面说明注释','模板把课程备注拼在 HTML 注释中。','comment-html','<!-- 课程备注：',' --> <p>欢迎进入课程</p>','课程备注','--><svg onload=alert(1)>','HTML 注释结束后，后面的内容会重新按 HTML 解析。','先看注释如何结束，再看后续内容。','不要把不可信数据直接拼入注释。'],
    ['主题样式预览','页面把自定义样式放入 style 元素。','style','<style>','</style><p>课程样式预览</p>','.example { color: blue; }','</style><svg onload=alert(1)>','HTML 解析器先识别 style 元素的结束标签。','注意输入处于样式内容中，先观察外层元素边界。','不可信样式应通过受限、安全的样式接口处理。'],
    ['课程筛选选项','页面把筛选项名称直接放进 option。','option','<label>分类</label><select><option>','</option></select>','网络基础','</option></select><svg onload=alert(1)>','下拉选项有自己的解析环境，离开外层元素后才进入普通页面内容。','依次查看 option 和 select 的边界。','创建选项时使用 DOM API 设置文本。'],
    ['课程资源链接','页面使用输入作为资源链接地址。','url','<a href="','">打开课程资料</a>','https://example.test/material','javascript:alert(1)','URL 上下文需要检验协议；合法 HTML 属性不代表链接目标安全。','先构造链接，然后在预览中点击“打开课程资料”。','使用 URL API 校验协议和允许的目标，拒绝 javascript: 等不需要的协议。']
  ];
  function readable(text){return JSON.stringify(text).replace(/</g,'<');}
  const result=entries.map((e,i)=>{
    const [title,description,kind,before,after,starter,answer,principle,hint,explanation]=e;
    const technicalTitle = ({notice:'无过滤拼接',search:'HTML 标记上下文',quote:'HTML 引用上下文',textarea:'Textarea 上下文',double:'双引号属性上下文',single:'单引号属性上下文',title:'Title 属性上下文',data:'Data 属性上下文',alt:'图片属性上下文','script-string':'JavaScript 字符串',expression:'JavaScript 表达式','comment-js':'JavaScript 单行注释','comment-html':'HTML 注释',style:'Style 上下文',option:'下拉选项上下文',url:'URL 协议校验'})[kind];
    return {id:'B'+String(i+1).padStart(2,'0'),title:technicalTitle,difficulty:i<6?'基础':'进阶',description,principle,hint,answer,starter,
      explanation:`${explanation} 本关仅在浏览器沙箱中运行。`,
      codeExample:`// 仅展示本关处理输入的核心片段。\nfunction render(input) {\n  return ${readable(before)} +\n    input +\n    ${readable(after)};\n}`,
      render: input => before + input + after};
  });
  function htmlEscape(value){return String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
  function dataLiteral(value){return JSON.stringify(value).replace(/</g,'\\u003c');}
  const protections=[
    {title:'防御对照：公告内容编码',kind:'text',description:'先观察不安全拼接，再让相同的公告内容作为普通文字显示。',principle:'用户文字进入 HTML 文本位置时，应按该上下文进行编码或使用文本 API。',hint:'用能产生元素的输入先运行不安全处理，再切换安全处理并保持输入不变。',
      insecure:v=>'<p id="defense-probe">'+v+'</p>',safe:v=>'<p id="defense-probe">'+htmlEscape(v)+'</p>',
      explanation:'HTML 编码后，输入中的特殊字符不会在该文本位置形成新标签。真实应用应使用可靠的上下文编码工具。'},
    {title:'防御对照：昵称属性赋值',kind:'attribute',description:'比较直接拼接属性和对属性值进行编码的结果。',principle:'属性值中引号等字符可能改变 HTML 结构，属性编码需要处理实际使用的引号。',hint:'先使用双引号结束属性产生新元素，再使用安全处理并保持同一输入。',answer:doubleAttr,
      insecure:v=>'<input id="defense-probe" value="'+v+'">',safe:v=>'<input id="defense-probe" value="'+htmlEscape(v)+'">',
      explanation:'安全处理保留了完整的属性值；页面没有因为输入产生额外元素。也可通过 DOM 属性赋值避免拼接。'},
    {title:'防御对照：安全更新 DOM',kind:'dom-text',description:'对同一段内容比较 innerHTML 和 textContent。',principle:'innerHTML 会解析标签，textContent 则把输入作为文本。',hint:'先在不安全模式下触发，再切换到安全模式重新运行相同输入。',
      insecure:v=>'<p id="defense-probe"></p><script>document.getElementById("defense-probe").innerHTML = '+dataLiteral(v)+';<\/script>',
      safe:v=>'<p id="defense-probe"></p><script>document.getElementById("defense-probe").textContent = '+dataLiteral(v)+';<\/script>',
      explanation:'textContent 将输入作为文字放入节点，不会创建输入中描述的元素。需要展示用户 HTML 时应使用可靠的净化方案。'}
  ];
  const protectionTitles = ['防御：HTML 文本编码', '防御：属性值编码', '防御：安全更新 DOM'];
  protections.forEach((p,i)=>result.push({id:'B'+String(i+17).padStart(2,'0'),title:protectionTitles[i],difficulty:'防御',description:p.description,principle:p.principle,hint:p.hint,answer:p.answer||event,starter:'课程通知',explanation:p.explanation,defense:p,
    render(input,mode){return mode==='safe'?p.safe(input):p.insecure(input);}}));
  return result;
})();
