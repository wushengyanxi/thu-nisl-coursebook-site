'use strict';
// 课程用有限表达式解释器：不执行 SQL，不访问网络或真实数据库。
const CourseQuery = (() => {
  const courses = [
    { id: 101, title: '网络协议基础', category: '基础', semester: '2026秋' },
    { id: 102, title: '密码学概论', category: '安全', semester: '2026秋' },
    { id: 103, title: 'Web 安全', category: '安全', semester: '2025秋' }
  ];
  const accounts = [
    { username: 'teacher', password: 'demo-expected', role: '教师' },
    { username: 'student', password: 'demo-student', role: '学生' }
  ];
  function tokenize(text) {
    const tokens=[]; let i=0;
    while(i<text.length){
      const rest=text.slice(i); if(/^\s/.test(rest)){i++;continue;} if(rest.startsWith('--'))break;
      let m=rest.match(/^'((?:''|[^'])*)'/); if(m){tokens.push({type:'value',value:m[1].replace(/''/g,"'")});i+=m[0].length;continue;}
      m=rest.match(/^\d+/); if(m){tokens.push({type:'value',value:Number(m[0])});i+=m[0].length;continue;}
      m=rest.match(/^[a-z_][a-z_0-9]*/i); if(m){const v=m[0].toLowerCase();tokens.push({type:['and','or','union','select'].includes(v)?v:'field',value:v});i+=m[0].length;continue;}
      m=rest.match(/^(?:<=|>=|!=|<>|=|<|>|\(|\)|,)/); if(m){tokens.push({type:m[0]});i+=m[0].length;continue;}
      throw Error('模拟器不支持此语法，或字符串引号未闭合。');
    }
    return tokens;
  }
  function parse(tokens, fields) {
    let pos=0;
    function atom(){const t=tokens[pos++];if(!t)throw Error('表达式不完整。');if(t.type==='value')return()=>t.value;if(t.type==='field'&&fields.includes(t.value))return row=>row[t.value];throw Error('表达式包含不支持的字段或值。');}
    function condition(){if(tokens[pos]?.type==='('){pos++;const fn=or();if(tokens[pos++]?.type!==')')throw Error('括号未闭合。');return fn;}const a=atom(),op=tokens[pos++]?.type,b=atom();if(!['=','!=','<>','<','>','<=','>='].includes(op))throw Error('比较符号无效。');return row=>{const x=a(row),y=b(row);switch(op){case '=':return x===y;case '!=':case '<>':return x!==y;case '<':return x<y;case '>':return x>y;case '<=':return x<=y;default:return x>=y;}};}
    function and(){let fn=condition();while(tokens[pos]?.type==='and'){pos++;const left=fn,right=condition();fn=row=>left(row)&&right(row);}return fn;}
    function or(){let fn=and();while(tokens[pos]?.type==='or'){pos++;const left=fn,right=and();fn=row=>left(row)||right(row);}return fn;}
    const fn=or();if(pos!==tokens.length)throw Error('模拟器不支持此表达式。');return fn;
  }
  function filter(table,expression) {
    const rows=table==='courses'?courses:table==='accounts'?accounts:null;
    if(!rows)throw Error('未知模拟数据表。');
    const fields=table==='courses'?['id','title','category','semester']:['username','password','role'];
    return rows.filter(parse(tokenize(expression),fields));
  }
  function run(field,input,bound){
    if(!['id','category'].includes(field))throw Error('未知查询字段。');
    if(bound)return courses.filter(row=>String(row[field])===input);
    return filter('courses',field==='id'?`id = ${input}`:`category = '${input}'`);
  }
  function union(input){
    const tokens=tokenize(`category = '${input}'`), at=tokens.findIndex(t=>t.type==='union');
    if(at<0)return {rows:courses.filter(parse(tokens,['id','title','category','semester'])).map(c=>[c.title,c.category]),added:false};
    const base=courses.filter(parse(tokens.slice(0,at),['id','title','category','semester'])).map(c=>[c.title,c.category]);
    const tail=tokens.slice(at+1);
    if(tail.length!==4||tail[0].type!=='select'||tail[1].type!=='value'||tail[2].type!==','||tail[3].type!=='value')throw Error('本关仅支持 UNION SELECT 加两个常量列。');
    const added=[String(tail[1].value),String(tail[3].value)];
    const isNew=!base.some(row=>row[0]===added[0]&&row[1]===added[1]);
    return {rows:isNew?base.concat([added]):base,added:isNew};
  }
  return {run,filter,union};
})();
if (typeof module !== 'undefined') module.exports=CourseQuery;
