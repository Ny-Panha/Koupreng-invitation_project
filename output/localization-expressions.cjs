const fs=require('fs'),parser=require('../apps/frontend-user/node_modules/@babel/parser'),traverse=require('../apps/frontend-user/node_modules/@babel/traverse').default;
const pairs=JSON.parse(fs.readFileSync('output/localization-copy.json','utf8'));
const files=[...Object.keys(JSON.parse(fs.readFileSync('output/localization-literals.json','utf8'))),'features/organizations/components/ChangeRoleModal.jsx','features/auth/components/SocialAuthButtons.jsx','features/invitations/LivePhoneSimulator.jsx','features/seating/components/SeatingFloorPlan.jsx','features/seating/components/SeatingFloorPlanModal.jsx'];
const attrs=new Set(['title','subtitle','label','placeholder','aria-label','ariaLabel','description','closeLabel','emptyMessage','retryLabel']);
for(const file of files){
 const filename='apps/frontend-user/src/'+file,s=fs.readFileSync(filename,'utf8'), ast=parser.parse(s,{sourceType:'module',plugins:['jsx']});const edits=[],components=new Set();
 function comp(p){return p.findParent(x=>x.isFunction()&&x.node.body.type==='BlockStatement'&&/^[A-Z]/.test(x.node.id?.name||(x.parentPath.isVariableDeclarator()?x.parentPath.node.id.name:'')));}
 function expression(value){return 'uiCopy('+pairs[value].map(x=>JSON.stringify(x)).join(', ')+')';}
 function add(p,text){const c=comp(p);if(!c)return;edits.push({start:p.node.start,end:p.node.end,text});components.add(c.node);}
 traverse(ast,{
 JSXText(p){const v=p.node.value.trim().replace(/\s+/g,' ');if(pairs[v]&&p.node.value.includes(v))add(p,p.node.value.replace(v,'{'+expression(v)+'}'));},
 StringLiteral(p){if(!pairs[p.node.value])return;
  if(p.parentPath.isJSXAttribute()){if(attrs.has(p.parentPath.node.name.name))add(p,'{'+expression(p.node.value)+'}');return;}
  if(!p.findParent(x=>x.isJSXExpressionContainer()))return;
  const attr=p.findParent(x=>x.isJSXAttribute());if(attr&&!attrs.has(attr.node.name.name))return;
  if(p.findParent(x=>x.isCallExpression()&&['uiCopy','copy','t','text','label'].includes(x.node.callee.name)))return;
  add(p,expression(p.node.value));
 }
 });
 if(!edits.length)continue;
 for(const c of components)if(!c.body.body.some(n=>n.type==='VariableDeclaration'&&n.declarations.some(d=>d.id.name==='uiCopy')))edits.push({start:c.body.start+1,end:c.body.start+1,text:'\n  const uiCopy = useUiCopy();'});
 if(!s.includes('import { useUiCopy }'))edits.push({start:0,end:0,text:'import { useUiCopy } from "@/shared/i18n/useUiCopy";\n'});
 let next=s;for(const e of edits.sort((a,b)=>b.start-a.start))next=next.slice(0,e.start)+e.text+next.slice(e.end);fs.writeFileSync(filename,next);console.log(file,edits.length);
}
