const INITIAL={score:0,humans:50,artifacts:0,power:false};
const copy=x=>JSON.parse(JSON.stringify(x));
function checked(s){
 if(!s||Object.keys(INITIAL).some(k=>!(k in s)))throw Error('Incomplete state');
 for(const k of ['score','humans','artifacts'])if(!Number.isInteger(s[k])||s[k]<0||s[k]>(k==='score'?999999:1000))throw Error('Invalid '+k);
 if(typeof s.power!=='boolean')throw Error('Invalid power');
 return {score:s.score,humans:s.humans,artifacts:s.artifacts,power:s.power};
}
export class CheckpointBook{
 constructor(raw=''){
  this.live=copy(INITIAL);this.points={};this.latest=null;
  if(raw){const d=JSON.parse(raw);if(d.schema!==1||d.kind!=='mechanic_samples_checkpoint'||!d.points)throw Error('Unsupported save');
   const points={};for(const [k,v]of Object.entries(d.points)){if(!['A','B'].includes(k))throw Error('Invalid checkpoint');points[k]=checked(v);}
   if(d.latest!==null&&!points[d.latest])throw Error('Missing latest checkpoint');
   this.points=points;this.latest=d.latest;this.live=checked(d.live);
  }
 }
 set(patch){this.live=checked({...this.live,...patch});return copy(this.live);}
 save(node){if(!['A','B'].includes(node))throw Error('Invalid checkpoint');this.points[node]=copy(this.live);this.latest=node;return copy(this.live);}
 restore(node=this.latest){
  if(node===null){this.live=copy(INITIAL);return copy(this.live);}
  if(!this.points[node])throw Error('Checkpoint not reached');
  this.live=copy(this.points[node]);this.latest=node;if(node==='A')delete this.points.B;
  return copy(this.live);
 }
 restart(){this.live=copy(INITIAL);this.points={};this.latest=null;}
 serialize(){return JSON.stringify({schema:1,kind:'mechanic_samples_checkpoint',latest:this.latest,live:this.live,points:this.points});}
 snapshot(){return {live:copy(this.live),latest:this.latest,points:copy(this.points)};}
}
export class StreamGate{
 constructor(){this.state='unloaded';this.open=false;this.retire=false;this.at=0;this.used=false;}
 request(now){
  if(this.state==='unloaded'){this.state='loading';this.at=now;this.retire=false;this.used=false;return 'load';}
  if(this.state==='ready'){this.retire=true;return null;}
  return null;
 }
 observe(now,exists,occupied){
  if(this.state==='loading'&&exists){this.state='ready';this.open=true;this.at=now;}
  if(this.state==='loading'&&now-this.at>60){this.state='failed';this.open=false;}
  if(this.state==='ready'&&this.retire&&!occupied){this.state='closing';this.open=false;this.at=now;}
  if(this.state==='closing'&&occupied){this.state='ready';this.open=true;this.at=now;return null;}
  if(this.state==='closing'&&now-this.at>=2){this.state='unloading';this.at=now;return 'unload';}
  if(this.state==='unloading'&&!exists){this.state='unloaded';this.at=now;this.retire=false;this.used=false;}
  if(this.state==='unloading'&&now-this.at>60){this.state='failed';this.open=false;}
  return null;
 }
 snapshot(){return {state:this.state,open:this.open,retire:this.retire,used:this.used};}
}
export function lightFrame(t){
 if(t<0||t>=24)return {on:false,angle:0,x:0,pressure:false,phase:'待机'};
 return {on:true,angle:t*42,x:Math.sin(t*.65)*88,pressure:t>=8&&t<12,
  phase:t<3?'恢复供电':t<8?'检修扫光':t<12?'隔离舱泄压':'活动遮挡轮 / 动态阴影'};
}
