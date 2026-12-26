/* The cone rule from research on directed Theta-4 and Yao-4 graphs, next to ours.
   node lab/cone.mjs <screens> <first seed> <families> <rules>   e.g. node lab/cone.mjs 100 1 free,llama ours theta yao */
import {LAB,RULES,run} from './engine.mjs';
const ctr=r=>[r.x+r.width/2,r.y+r.height/2];
// Half-open 90° sectors around each arrow, on centers. ahead = projection on the arrow; Yao uses the straight distance.
const cone=(score)=>(o,list,dir)=>{const [a,b]=ctr(o.rect);let best=null,bs=Infinity;for(const c of list){const [x,y]=ctr(c.rect),dx=x-a,dy=y-b;const [f,s]={right:[dx,dy],left:[-dx,-dy],down:[dy,-dx],up:[-dy,dx]}[dir];if(!(f>0&&s>-f&&s<=f))continue;const v=score(f,s);if(v<bs-1e-9){bs=v;best=c}}return best};
RULES.theta=cone((f,s)=>f+Math.abs(s)*1e-6);RULES.yao=cone((f,s)=>Math.hypot(f,s));
const [,,n,from,fams,...rules]=process.argv;
for(const fam of fams.split(','))for(const rule of rules){let u=0,t=0,e=0,st=0,di=0,sk=0,k=0;let ex='';for(let s=+from;s<+from+ +n;s++){const sc=LAB.create(fam+':'+s),r=run(sc,rule);u+=r.unreachable.length;t+=r.trapped.length;e+=r.elements;if(r.unreachable.length&&!ex)ex=sc.id;st+=r.steps??0;di+=r.direct??0;sk+=(r.skipped?.length??r.skipped??0);k++}console.log(fam.padEnd(12),rule.padEnd(7),'elements',e,'unreachable',u,'trapped',t,'steps',(st/k).toFixed(3),'direct',(di/k).toFixed(3),'skipped',sk,ex)}
