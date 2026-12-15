import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type {ModelPose} from '../types';
import {cloth,hardware,panel,piping,type Pattern} from '../heroes/surfaces';
import {bone,joint} from './colossusBone';
import {deathMask,TAU} from './relics';

const iron='#29303f',brass='#c68c55',skin='#788586',soul='#3bffdd',hide='#502f32';

function gibbet(body:THREE.Group,color:string){
 const cage=node(body,'gibbet',[0,.488,.142]);
 const skull=group(cage,[0,.012,.027]);
 skull.scale.setScalar(.188);
 deathMask(skull,soul);
 for(const y of [-.143,.159]){
 hardware(cage,geo.cyl(.208,.211,.041,12),iron,[0,y,0]);
 hardware(cage,geo.torus(.209,.011,TAU,12),brass,[0,y+.014,0],[1.57,0,0]);
 }
 for(let i=0;i<10;i++){
 const post=group(cage,undefined,[0,i*TAU/10,0]);
 hardware(post,geo.cyl(.012,.015,.306,7),color,[0,.006,.194]);
 for(const y of [-.139,.154])hardware(post,geo.sphere(.015,7,5),brass,[0,y,.205]);
 }
 hardware(cage,geo.dome(.193,12,6),color,[0,.173,0],undefined,[1,.49,1]);
 for(let i=0;i<8;i++){
 const rib=group(cage,undefined,[0,i*TAU/8,0]);
 piping(rib,t=>[0,.174+.094*Math.cos(t*1.57),.194*Math.sin(t*1.57)],iron,.013);
 }
 hardware(cage,geo.torus(.053,.016,TAU,12),brass,[0,.289,0]);
}

function coffin(body:THREE.Group,color:string){
 const box=group(body,[0,.339,-.319],[-.25,0,-.124]);
 const lid:Pattern=(u,v)=>{
 const width=v<.241?.172+.449*v:.28-.139*(v-.241);
 return [(2*u-1)*width,.532-1.042*v,-.112-.034*Math.sin(u*Math.PI)];
 };
 panel(box,lid,12,25,hide,u=>.74+.23*Math.sin(u*Math.PI));
 for(const edge of [0,1]){
 for(const side of [(t:number)=>lid(edge,t),(t:number)=>lid(t,edge)]){
 panel(box,(u,v)=>{const [x,y,z]=side(u);return [x,y,z+.232*v]},25,2,iron,()=>1,true);
 piping(box,side,color,.027,25);
 }
 }
 panel(box,(u,v)=>{const [x,y,z]=lid(u,v);return [x,y,z+.231]},12,25,iron,()=>.93,true);
 for(const t of [.24,.72]){
 const [x,y]=lid(1,t);
 hardware(box,geo.box(x*2+.067,.059,.303),color,[0,y,-.009]);
 for(let i=-2;i<=2;i++)hardware(box,geo.sphere(.019,8,5),brass,[x*i*.44,y,-.16]);
 }
 hardware(box,geo.octa(.159),brass,[0,.012,-.151],undefined,[.83,2.43,.29]);
 hardware(box,geo.octa(.128),iron,[0,.012,-.18],undefined,[.76,2.37,.27]);
 part(box,geo.octa(.087),glow(soul,1.85),[0,.012,-.207],undefined,[.62,2.45,.31]);
}

function shackle(body:THREE.Group,s:number,color:string){
 const arm=node(body,s<0?'weapon':'grip',[s*.347,.34,0]);
 joint(arm,[0,0,0],[.17,.162,.171],skin);
 bone(arm,[[0,0,0,.136],[s*.095,-.254,.014,.089],[s*.084,-.329,.097,.119],[s*.048,-.44,.206,.074]],{tint:skin});
 const cuff=group(arm,[s*.063,-.36,.134],[-.8,0,-s*.215]);
 hardware(cuff,geo.cyl(.142,.115,.179,12),iron);
 for(const y of [-.073,.073])hardware(cuff,geo.cyl(.137+.177*y,.137+.177*y,.032,12),brass,[0,y,0]);
 hardware(cuff,geo.octa(.061),color,[0,0,.131]);
 joint(arm,[s*.045,-.466,.241],[.096,.103,.091],skin);
 for(let i=-1;i<=1;i++)joint(arm,[s*.041,-.469+.043*i,.297],[.082,.032,.041],skin);
 const chain=node(arm,'chain'+s,[s*.045,-.499,.269]);
 for(let i=0;i<5;i++)hardware(chain,geo.torus(.046,.013,TAU,12),i%2?brass:color,[0,-i*.073,0],[0,i%2?1.29:-.164,0],[.82,1.24,1]);
 const end=group(chain,[0,-.396,0]);
 if(s<0){
 hardware(end,geo.cyl(.086,.119,.154,8),iron);
 for(const y of [-.069,.071])hardware(end,geo.cyl(.114-y*.18,.116-y*.18,.03,8),brass,[0,y,0]);
 for(let i=0;i<8;i++){
 const stud=group(end,undefined,[0,i*TAU/8,0]);
 hardware(stud,geo.octa(.041),color,[0,0,.118],undefined,[.76,1.39,1.54]);
 }
 part(end,geo.octa(.058),glow(soul,1.85),[0,-.096,0]);
 anchor(arm,ANCHOR_HAND,[s*.045,-.461,.324]);
 }else{
 hardware(end,geo.torus(.095,.022,Math.PI*1.62,18),color,undefined,[0,0,-.71]);
 mirrored(side=>hardware(end,geo.octa(.034),brass,[side*.059,-.075,0]));
 }
 const spell=node(chain,'seal'+s,[0,-.37,0]);
 part(spell,geo.torus(.151,.009,TAU,8),glow(soul,1.85));
}

export function tombWarden(color:string):ModelSpec{
 const root=new THREE.Group(),body=node(root,'burden',[0,.557,-.065]);
 joint(body,[0,.163,0],[.307,.326,.243],skin);
 joint(body,[0,.34,-.053],[.376,.21,.249],skin);
 coffin(body,color);
 gibbet(body,color);
 mirrored(s=>{
 const leg=node(root,'leg'+s,[s*.177,.482,0]);
 bone(leg,[[0,0,0,.137],[s*.046,-.203,.059,.113],[s*.083,-.382,0,.082]],{tint:skin});
 hardware(leg,geo.cyl(.125,.107,.169,10),iron,[s*.066,-.298,.03],[.26,0,0]);
 hardware(leg,geo.cyl(.13,.13,.031,10),brass,[s*.054,-.239,.048],[.26,0,0]);
 hardware(leg,geo.cyl(.119,.131,.117,10),hide,[s*.08,-.4235,.054],undefined,[1,1,1.54]);
 hardware(leg,geo.sphere(.123,10,6),color,[s*.08,-.381,.084],undefined,[1,.677,1.31]);
 for(let i=0;i<3;i++){
 const y=.066+.077*i;
 piping(body,t=>[s*.305*t,y+.136*t*t,.245-.174*t*t],iron,.026);
 }
 piping(body,t=>[s*(.268-.244*t),.45-.343*t,.103+.161*Math.sin(t*1.54)],hide,.041);
 shackle(body,s,color);
 });
 hardware(body,geo.torus(.071,.022,TAU,10),brass,[0,.168,.271]);
 part(body,geo.octa(.058),glow(soul,1.85),[0,.168,.279],undefined,[.83,1.4,.57]);
 hardware(root,geo.cyl(.273,.294,.105,14),iron,[0,.511,0]);
 for(let i=0;i<12;i++){
 const flap=group(root,[0,.477,0],[0,i*TAU/12,0]);
 const pattern:Pattern=(u,v)=>[(u-.5)*.178,-v*(.137+.037*Math.cos(8*u)+(i===0?.135:.018*(i%3))),.282+.048*v+.012*Math.sin(6*u)];
 panel(flap,pattern,10,6,i%2?hide:'#39465b',u=>.9+.19*Math.sin(6*u));
 hardware(flap,geo.octa(.029),brass,[0,-.017,.302]);
 }
 anchor(root,ANCHOR_HEAD,[0,1.48,0]);
 return {root,height:1.48,radius:.44,bindPose};
}

function bindPose(root:THREE.Group){
 const find=(name:string)=>root.getObjectByName(name)!;
 const body=find('burden'),head=find('gibbet');
 const sides=[-1,1].map(s=>({s,arm:find(s<0?'weapon':'grip'),leg:find('leg'+s),chain:find('chain'+s),seal:find('seal'+s)}));
 const pose=({time,cast,strike,step=0,abilityId}:ModelPose)=>{
 const sway=Math.sin(time*2.32),walk=Math.sin(8*time)*step;
 const hook=abilityId==='e_warden_shackle',lash=hook?Math.max(cast,strike):0,wind=hook?0:cast*(1-strike),hit=hook?0:strike;
 body.rotation.set(.197+.027*sway-.165*wind+.214*hit,-.219*wind+.429*hit,.063*walk);
 head.rotation.set(-body.rotation.x-.206,-body.rotation.y*.72,.086*sway);
 for(const {s,arm,leg,chain,seal} of sides){
 leg.position.y=.482+.102*Math.max(0,s*walk);
 arm.rotation.set(-.723+s*.092+.103*s*walk-(s<0?1.361:.42)*wind-(s<0?.93:.26)*hit-.872*lash,0,s*(.271+.145*wind));
 chain.rotation.set(-arm.rotation.x-body.rotation.x-.107-.138*sway-.927*lash-(s<0?1.114:.22)*hit,0,-arm.rotation.z+.128*Math.sin(time*3+s));
 seal.visible=lash>0;seal.scale.setScalar(lash);
 }
 };
 pose({time:0,dt:0,cast:0,strike:0,windingUp:false,bloodied:false});
return pose;
}
