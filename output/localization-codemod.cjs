const fs=require('fs');
const parser=require('../apps/frontend-user/node_modules/@babel/parser');
const traverse=require('../apps/frontend-user/node_modules/@babel/traverse').default;
const pairs=JSON.parse(fs.readFileSync('output/localization-copy.json','utf8'));
const files=[...Object.keys(JSON.parse(fs.readFileSync('output/localization-literals.json','utf8'))),'features/events/onboarding/EventDetails.jsx','features/events/onboarding/EventCreatePage.jsx'];
const attrs=new Set(['title','subtitle','label','placeholder','aria-label','ariaLabel','description','closeLabel','emptyMessage','retryLabel']);
for(const file of files){
 const filename='apps/frontend-user/src/'+file;
 const source=fs.readFileSync(filename,'utf8');
 const ast=parser.parse(source,{sourceType:'module',plugins:['jsx']});
 const edits=[], components=new Set();
 function component(p){return p.findParent(x=>{
  if(!x.isFunction()||x.node.body.type!=='BlockStatement')return false;
  const name=x.node.id?.name||(x.parentPath.isVariableDeclarator()?x.parentPath.node.id.name:'');
  return /^[A-Z]/.test(name);
 });}
 function replace(p,value,attribute=false){
  const pair=pairs[value];if(!pair)return;
  const c=component(p);if(!c)return;
  const expression='uiCopy('+pair.map(x=>JSON.stringify(x)).join(', ')+')';
  edits.push({start:p.node.start,end:p.node.end,text:attribute?'{'+expression+'}':p.node.value.replace(value,'{'+expression+'}')});
  components.add(c.node);
 }
 traverse(ast,{
  JSXText(p){const value=p.node.value.trim().replace(/\s+/g,' ');if(p.node.value.includes(value))replace(p,value);},
  JSXAttribute(p){if(attrs.has(p.node.name.name)&&p.node.value?.type==='StringLiteral')replace(p.get('value'),p.node.value.value,true);}
 });
 if(!edits.length)continue;
 for(const c of components)edits.push({start:c.body.start+1,end:c.body.start+1,text:'\n  const uiCopy = useUiCopy();'});
 edits.push({start:0,end:0,text:'import { useUiCopy } from "@/shared/i18n/useUiCopy";\n'});
 let next=source;for(const e of edits.sort((a,b)=>b.start-a.start))next=next.slice(0,e.start)+e.text+next.slice(e.end);
 fs.writeFileSync(filename,next);
 console.log(file+': '+(edits.length-components.size-1)+' labels');
}
