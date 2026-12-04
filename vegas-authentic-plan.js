import {fictionalPlanBusiness} from './fictional-businesses.js';
import {SPHERE_LANDMARK} from './sphere-landmark.js';
// Source imagery controls placement. Architecture is an authored approximation,
// with physical windows, cornices and landmark structure, not photogrammetry.
export const VEGAS_PLAN_ORIGIN=[666449.782,4001061.814];
// OSM way 135457469 v8 maps the tower's 350 m building footprint. Its
// EPSG:32611 centroid is 31.8479 m west and 64.9127 m south of the source
// anchor used for the resort group, so only the tower components are shifted.
// See world/quality-reports/strip-source-model-review/strat-osm-tower-footprint-audit.json.
const STRAT_TOWER_OFFSET_XZ=[-31.8479235,64.9126839];
// The mapped tower footprint is 51.67 x 51.43 m. Keep the 13-story pod
// inside that measured horizontal envelope instead of the former 68 m radius.
const STRAT_POD_RADIUS=25;
// Operator-published Sphere pin projected to the city's EPSG:32611 grid.
// Keep the authored replacement on the same coordinate as the real landmark.
export const VEGAS_LANDMARK_ANCHORS={sphere:{easting:SPHERE_LANDMARK.easting,northing:SPHERE_LANDMARK.northing}};
export const VEGAS_MATERIALS={
 limestone:{color:0xe4d8bc,roughness:.82},cream:{color:0xf1e8d6,roughness:.75},travertine:{color:0xcbbc9e,roughness:.82},
 glass:{color:0x284653,roughness:.22,metalness:.28},blueglass:{color:0x346176,roughness:.2,metalness:.4},bronze:{color:0x806035,roughness:.21,metalness:.62},
 gold:{color:0xc0a164,roughness:.25,metalness:.72},green:{color:0x155c4a,roughness:.25,metalness:.36},blackglass:{color:0x122731,roughness:.19,metalness:.48},
 white:{color:0xede9de,roughness:.63},roof:{color:0x575754,roughness:.92},terracotta:{color:0x9d6653,roughness:.88},slate:{color:0x344451,roughness:.6},
 red:{color:0xa93435,roughness:.6},blue:{color:0x2e5d9e,roughness:.5},pink:{color:0xd08a99,roughness:.65},water:{color:0x408485,roughness:.16,metalness:.35},
 asphalt:{color:0x34383b,roughness:.95},paving:{color:0xa69c8b,roughness:.94},soil:{color:0x777c55,roughness:1},leaf:{color:0x506e37,roughness:.9},trunk:{color:0x816f51,roughness:1},
 steel:{color:0x5b615e,roughness:.45,metalness:.65},light:{color:0xffd79a,roughness:.35,emissive:0xffbc66,night:2.2},litwindow:{color:0x8d957f,roughness:.28,emissive:0xffdba3,night:.8}
};
const TAU=Math.PI*2;
export function createVegasAuthenticPlan(){
 const properties=[],signs=[];let current;
 const add=(s,m,p,d,r=[0,0,0])=>current.parts.push({s,m,p,d,r});
 const box=(x,y,z,w,h,d,m='limestone',ry=0)=>add('box',m,[x,y,z],[w,h,d],[0,ry,0]);
 const cylinder=(x,y,z,r,h,m='limestone',top=r)=>add(top===r?'cylinder':top===0?'cone':'taper',m,[x,y,z],[r,h,top]);
 const ball=(x,y,z,rx,ry,rz,m='limestone')=>add('sphere',m,[x,y,z],[rx,ry,rz]);
 const beam=(a,b,r=.1,m='steel')=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz);add('beam',m,a,[...b,r,len]);};
 const ring=(x,y,z,r,t=.15,m='steel',rx=0)=>add('torus',m,[x,y,z],[r,t],[rx,0,0]);
 const sign=(x,y,z,w,h=4,rotation=0,font='serif')=>signs.push({property:properties.length-1,text:fictionalPlanBusiness(current.key).name,p:[x,y,z],w,h,rotation,font});
 const begin=(key,x,y,z,rotation=0,zone=null)=>{const name=key==='streets'?'Las Vegas Boulevard streetscape':fictionalPlanBusiness(key).name;current={name,key,position:[x,y,z],rotation,parts:[],zone};properties.push(current);return current;};
 const transform=(x,z,a,ox=0,oz=0)=>[ox+x*Math.cos(a)+z*Math.sin(a),oz-x*Math.sin(a)+z*Math.cos(a)];
 function windows(cx,cz,w,d,h,{base=12,stone='limestone',glass='glass',bay=3.1,floor=3.65,rotation=0}={}){
  const place=(x,y,z,ww,hh,dd,m)=>{const [xx,zz]=transform(x,z,rotation,cx,cz);box(xx,y,zz,ww,hh,dd,m,rotation);};
  // The backing volume meets the ground; base only controls the window zone.
  place(0,h/2,0,w,h,d,stone);
  for(const side of [-1,1]){
   const columns=Math.floor((w-3)/bay),rows=Math.floor((h-base-3)/floor);
   for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
    const x=(col-(columns-1)/2)*bay,y=base+2.2+row*floor;
    place(x,y,side*(d/2+.045),bay*.52,floor*.59,.095,(row*17+col*23)%19<3?'litwindow':glass);
   }
   for(let y=base;y<h;y+=floor)place(0,y,side*(d/2+.09),w+.4,.16,.23,stone);
   for(let x=-w/2;x<=w/2;x+=bay*4)place(x,(h+base)/2,side*(d/2+.12),.23,h-base,.35,stone);
  }
  for(const x of [-w/2,w/2])for(let y=base+2;y<h-2;y+=floor)for(let z=-d/2+2;z<d/2-1;z+=bay)place(x,y,z,.12,floor*.6,bay*.5,glass);
  place(0,h+.5,0,w+1.8,1.2,d+1.8,stone);place(0,h-1.8,0,w+1,.35,d+1,stone);
 }
 function curved(cx,cz,w,d,h,{stone='bronze',glass='bronze',bend=28,base=12,floors=48,punched=false,bay=3}={}){
  const steps=32;
  for(let i=0;i<steps;i++){
   const t=(i+.5)/steps,x=(t-.5)*w,z=bend*(1-(2*t-1)**2),slope=-8*bend*(t-.5)/w,angle=-Math.atan(slope),length=w/steps*Math.sqrt(1+slope*slope)+.12;
   const put=(xx,yy,zz,ww,hh,dd,m)=>{const [wx,wz]=transform(xx,zz,angle,cx+x,cz+z);box(wx,yy,wz,ww,hh,dd,m,angle);};
   put(0,h/2,0,length,h,d,punched?stone:glass);
   for(let floor=0;floor<=floors;floor++){const y=base+(h-base)*floor/floors;for(const side of [-1,1])put(0,y,side*(d/2+.10),length+.08,.18,.20,stone);}
   if(punched){
    const columns=Math.max(1,Math.floor(length/bay)),pitch=length/columns,rowHeight=(h-base)/floors;
    for(const side of [-1,1])for(let floor=0;floor<floors;floor++)for(let col=0;col<columns;col++){
     const xx=(col-(columns-1)/2)*pitch,yy=base+(floor+.54)*rowHeight;
     put(xx,yy,side*(d/2+.035),pitch*.52,rowHeight*.60,.09,(floor*7+col*11+i*13)%23<3?'litwindow':glass);
     put(xx,yy-rowHeight*.34,side*(d/2+.09),pitch*.66,.14,.27,stone);
    }
   }
   for(const side of [-1,1])put(0,(h+base)/2,side*(d/2+.15),.11,h-base,.15,stone);
   put(0,h+.65,0,length+1,1.3,d+1.2,stone);put(0,h-3.1,0,length+.5,.3,d+.5,stone);
  }
 }
 function colonnade(x,z,width,count=16,rotation=0,height=9){
  for(let i=0;i<count;i++){const [xx,zz]=transform((i/(count-1)-.5)*width,0,rotation,x,z);cylinder(xx,height/2,zz,.58,height,'cream');box(xx,.3,zz,1.7,.6,1.7,'cream',rotation);box(xx,height-.2,zz,1.8,.6,1.8,'cream',rotation);}
  box(x,height+.5,z,width+4,1.4,4,'cream',rotation);
 }
 function podium(w,d,{m='limestone',h=12,front=d/2}={}){
  box(0,h/2,-8,w,h,d-16,m);box(0,h+.4,-8,w+1.5,.8,d-15,m);
  const frontFace=front-16,backFace=-d/2;
  // Keep glazing and mullions outside the solid podium shell. The previous
  // inset positions were fully occluded by the wall box in live rendering.
  for(let x=-w/2+5;x<w/2;x+=7){
   box(x,3.8,frontFace+.08,5.8,6,.18,'glass');box(x,7.8,frontFace+.22,6.3,.65,.4,m);box(x+3.1,4.2,frontFace+.38,.55,8,1,m);
   box(x,9.8,frontFace+.08,5.8,2,.18,'glass');box(x,8.55,frontFace+.22,6.3,.45,.4,m);
   box(x,3.8,backFace-.08,5.8,6,.18,'glass');box(x,7.8,backFace-.22,6.3,.65,.4,m);box(x+3.1,4.2,backFace-.38,.55,8,1,m);
   box(x,9.8,backFace-.08,5.8,2,.18,'glass');box(x,8.55,backFace-.22,6.3,.45,.4,m);
  }
  box(0,7.6,front-6,54,1,22,m);for(const side of [-1,1])for(const z of [front-14,front+3])cylinder(side*24,3.7,z,.52,7.4,m);
  for(const side of [-1,1]){box(side*21,1.3,front+7,4,2.6,4,'travertine');ball(side*21,3,front+7,1.6,1.5,1.6,'leaf');}
  for(let x=-w/2+8;x<w/2;x+=22){box(x,1.2,front+4,5,2.4,3,'travertine');ball(x,3,front+4,2,1.8,1.5,'leaf');}
 }
 function palm(x,z,height=11){
  cylinder(x,height/2,z,.22,height,'trunk',.15);ball(x,height,z,.7,.6,.7,'leaf');
  for(let i=0;i<7;i++){const angle=i*TAU/7;const top=[x,height+.7,z],mid=[x+Math.cos(angle)*2.1,height+.2,z+Math.sin(angle)*2.1],end=[x+Math.cos(angle)*3.3,height-1.6,z+Math.sin(angle)*3.3];add('frond','leaf',top,[...mid,...end,2.0]);}
 }
 function latticeTower(x,z,h=164){
  const sections=22,corner=(i,t)=>[x+(i%2?1:-1)*(1.5+29*(1-t)**1.55),8+h*t,z+(i<2?-1:1)*(1.5+29*(1-t)**1.55)];
  const adjacent=[1,3,0,2];
  for(let level=0;level<sections;level++)for(let i=0;i<4;i++){
   const a=level/sections,b=(level+1)/sections,j=adjacent[i];beam(corner(i,a),corner(i,b),level<6?.58:.28,'steel');beam(corner(i,a),corner(j,b),.18,'steel');beam(corner(j,a),corner(i,b),.18,'steel');beam(corner(i,b),corner(j,b),.22,'steel');
  }
  for(const t of [.2,.48,.87]){const span=3+58*(1-t)**1.55;box(x,8+h*t,z,span+3,1.6,span+3,'steel');for(const side of [-1,1])for(let n=0;n<18;n++){const q=(n/17-.5)*(span+3);box(x+q,10+h*t,z+side*(span+3)/2,.08,2,.08,'steel');box(x+side*(span+3)/2,10+h*t,z+q,.08,2,.08,'steel');}}
  cylinder(x,h+14,z,.2,10,'steel');
 }
 function roofEquipment(x,z,w,d,y){for(let i=0;i<Math.max(2,w/28);i++){const xx=x-w*.4+i*25;box(xx,y+1.2,z,5,2.4,3,'roof');for(let j=0;j<3;j++)cylinder(xx+(j-1)*1.2,y+2.45,z,.4,.15,'steel');}}

 // Main tower geometry follows the tall GIS component (about120m east-west
 // including its rear stem, and173m north-south); the former365m glass slab
 // doubled the aerial footprint and erased the stone window facade.
 begin('bellagio',-2357.32,141.2,3027.31,Math.PI/2,[-2495,-2050,2810,3335]);
 podium(430,156,{m:'limestone',front:95});
 curved(0,50,190,24,136,{stone:'limestone',glass:'glass',bend:-28,base:12,floors:34,punched:true,bay:2.9});
 windows(0,-24,30,134,132,{base:12,stone:'limestone',bay:2.85,floor:3.55});
 for(const side of [-1,1]){windows(side*96,55,28,30,119,{base:12,stone:'limestone',bay:2.8,floor:3.55});box(side*96,121,55,31,3,33,'cream');ball(side*96,126,55,5,4.5,5,'travertine');}
 windows(0,42,25,28,145,{base:12,stone:'limestone',bay:2.7,floor:3.55});
 cylinder(0,149,42,8,6,'cream');ball(0,155,42,9,6,9,'travertine');cylinder(0,163,42,.35,5,'gold');
 // The southern Spa Tower is a separate mapped mass, not part of the lake wall.
 box(-241,6,-45,142,12,90,'limestone');
 windows(-241,-45,124,31,128,{base:12,stone:'limestone',bay:2.85,floor:3.55});box(-241,130,-45,127,3,34,'cream');
 for(const side of [-1,1])windows(-241+side*55,-45,16,35,132,{base:12,stone:'limestone',bay:2.7,floor:3.55});
 sign(0,139,65,33,4);colonnade(0,91,230,24);roofEquipment(0,-55,100,50,15);
 // Low restaurants and terraces hug the western lake edge.
 for(let n=0;n<7;n++){const x=(n-3)*28;box(x,6,113,27,12,28,'limestone');add('cone','terracotta',[x,14,113],[20,6,0],[0,Math.PI/4,0]);for(let k=0;k<4;k++)box(x+(k-1.5)*5.7,5.4,127.2,4.2,7,.12,'glass');}
 add('sphere','water',[0,.3,211],[176,.8,98]);
 for(let i=0;i<200;i++){const a=TAU*i/200,x=Math.cos(a)*152,z=211+Math.sin(a)*75;heightJet(x,z,2+(i%17)*.72);}
 function heightJet(x,z,h){cylinder(x,h/2+.8,z,.085,h,'white');}
 for(let i=0;i<37;i++)palm((i-18)*8,145,10+(i%3));
 for(const side of [-1,1])for(let i=0;i<12;i++)palm(side*184,151+i*12,11);

 begin('paris',-1800,139.5,3100,0,[-1995,-1620,2935,3260]);
 podium(300,250,{m:'limestone',front:125});
 windows(0,0,218,29,112,{base:13,stone:'cream',rotation:Math.PI/4});windows(0,0,218,29,112,{base:13,stone:'cream',rotation:-Math.PI/4});
 for(const a of [Math.PI/4,-Math.PI/4]){box(0,115,0,224,6,34,'slate',a);for(const side of [-1,1]){const [x,z]=transform(side*100,0,a);cylinder(x,62,z,10,100,'cream');cylinder(x,119,z,13,17,'slate',0);}}
 latticeTower(-113,-4,164);sign(-115,60,27,25,5);
 ball(-151,36,-70,15,20,15,'blue');for(let i=0;i<8;i++){const a=i*TAU/8;beam([-151+14*Math.cos(a),34,-70+14*Math.sin(a)],[-151,15,-70],.2,'gold');}cylinder(-151,10,-70,2,13,'gold');sign(-151,38,-54,24,7,0,'script');

 begin('caesars',-2250,143,2640,0,[-2495,-2030,2430,2820]);
 podium(370,310,{m:'cream',front:155});windows(-90,-35,160,37,112,{stone:'cream',bay:3.8});windows(65,-50,155,40,136,{stone:'cream',bay:3.8});windows(5,70,170,35,91,{stone:'cream',bay:3.8});
 for(const [x,z,w,h] of [[-90,-35,160,112],[65,-50,155,136],[5,70,170,91]]){box(x,h+2,z,w+4,4,42,'cream');for(let i=0;i<7;i++)box(x+(i-3)*w/8,h+7,z,4,7,5,'cream');roofEquipment(x,z,w,30,h+4);}
 colonnade(0,155,230,24);add('cone','cream',[0,25,146],[52,17,0],[0,Math.PI/4,0]);sign(0,21,158,86,5);
 for(const side of [-1,1]){cylinder(side*100,4,190,19,8,'travertine');cylinder(side*100,9,190,9,2,'water');for(let i=0;i<12;i++){const a=i*TAU/12;cylinder(side*100+16*Math.cos(a),6,190+16*Math.sin(a),.4,12,'cream');}palm(side*145,183,12);}

 // Distinct mapped tower positions leave Vdara's western site unclaimed.
 begin('cosmopolitan',-2250,143.23,3380,0,[-2380,-2015,3260,3530]);
 podium(420,190,{m:'travertine',front:95});
 for(const [x,z,w,d,h] of [[-31,13,165,40,178.8],[149,-28,55,47,173.2]]){
  windows(x,z,w,d,h,{base:15,stone:'blueglass',glass:'blueglass',bay:3.3,floor:3.25});
  for(let y=16;y<h-4;y+=3.25)for(let i=0;i<Math.floor(w/3.65);i++){const xx=x+(i-(Math.floor(w/3.65)-1)/2)*3.65;box(xx,y,z+d/2+1,3.6,.16,2.1,'steel');box(xx,y+.65,z+d/2+2.05,3.6,1.05,.08,'glass');}
  box(x,h+1,z,w+4,3,d+4,'cream');
 }
 sign(70,15,96,100,4);

 begin('flamingo',-1730,139,2650,0,[-1990,-1520,2475,2820]);
 podium(320,205,{m:'cream',front:105});windows(0,-20,310,34,88,{base:12,stone:'cream',glass:'glass',bay:3.4});
 for(let i=0;i<21;i++)box((i-10)*14.5,49,0,1.7,74,2,'pink');box(0,89,-20,314,3,39,'pink');sign(0,95,0,94,11,0,'script');
 for(let i=0;i<22;i++)palm((i-10.5)*13,115,10+(i%4));

 begin('venetian',-1705,134,2090,0,[-1990,-1460,1915,2300]);
 podium(370,265,{m:'cream',front:135});windows(20,-20,280,42,145,{base:17,stone:'travertine',bay:3.5});windows(-95,-40,36,120,134,{base:17,stone:'travertine'});
 for(let y=28;y<146;y+=19)box(20,y,2,284,1.4,1.8,'cream');box(20,147,-20,287,4,49,'cream');
 // St Mark's Campanile, belfry arches, pyramidal roof, and canal arcade.
 box(-153,34,90,15,68,15,'terracotta');box(-153,69,90,19,3,19,'cream');box(-153,76,90,16,12,16,'cream');
 for(const side of [-1,1])for(let i=0;i<3;i++){box(-153+(i-1)*4,76,90+side*8.1,2,7,.15,'glass');box(-153+side*8.1,76,90+(i-1)*4,.15,7,2,'glass');}
 add('cone','green',[-153,89,90],[15,15,0],[0,Math.PI/4,0]);cylinder(-153,99,90,.2,6,'gold');
 colonnade(0,136,250,32);box(0,.5,170,282,1,27,'water');
 for(let i=0;i<28;i++){const x=(i-13.5)*9;box(x,8.2,146,6.7,8,.2,'glass');cylinder(x-4.3,6.5,147,.36,13,'cream');}
 for(let i=0;i<20;i++){const t=(i+.5)/20,x=(t-.5)*57,y=4+Math.sin(t*Math.PI)*6;box(x,y,170,3,1.1,30,'cream');for(const z of [154,186])box(x,y+1.4,z,3,1.7,.3,'cream');}
 sign(20,151,6,80,5);roofEquipment(20,-20,250,40,149);

 begin('palazzo',-1564,133,1808,0,[-1700,-1440,1660,1950]);podium(240,190,{m:'cream'});windows(0,-12,225,43,195,{base:15,stone:'travertine',bay:3.5});
 for(let y=30;y<195;y+=22)box(0,y,10,229,1.4,1.1,'cream');box(0,197,-12,234,4,51,'cream');box(0,202,-12,180,6,42,'cream');sign(0,200,15,70,5);

 for(const [key,x,y,z,h] of [['wynn',-1429,133,1441,187],['encore',-1356,132,1190,192]]){
  begin(key,x,y,z,Math.PI/2,[-1600,-1200,z-130,z+130]);podium(230,180,{m:'travertine'});curved(0,-10,245,32,h,{stone:'gold',glass:'bronze',bend:31,base:12,floors:48});
  sign(45,h-17,36,65,12,0,'script');for(let i=0;i<18;i++)palm((i-8.5)*12,107,11+(i%3));
 }

 begin('aria',-2350,142,3670,0,[-2570,-2150,3510,3830]);podium(355,210,{m:'travertine'});curved(0,0,320,39,180,{stone:'steel',glass:'blueglass',bend:45,base:14,floors:51});curved(30,-75,280,35,154,{stone:'steel',glass:'blueglass',bend:-32,base:14,floors:43});sign(80,184,43,42,8);

 begin('mgm',-1740,148,4250,0,[-2000,-1450,4000,4490]);podium(400,330,{m:'travertine'});for(const a of [0,Math.PI/2])windows(0,-30,380,44,89,{base:13,stone:'green',glass:'green',bay:3.1,floor:3.1,rotation:a});box(0,93,-30,48,6,48,'green');sign(0,94,8,93,8);cylinder(-130,5,177,18,10,'travertine');ball(-130,16,177,7,6,9,'gold');ball(-130,23,181,5,5,5,'gold');

 begin('newyork',-2145,148,4215,0,[-2380,-2010,4000,4440]);podium(300,250,{m:'travertine'});
 for(let i=0;i<13;i++){const x=(i-6)*21,z=(i%3-1)*28,h=[65,93,127,90,160,118,145,103,126,78,113,72,66][i];windows(x,z,23+(i%3)*5,26,h,{base:12,stone:i%2?'terracotta':'travertine',bay:3.2});for(let j=0;j<4;j++)box(x,h+j*3,z,25-j*4,3,25-j*4,'travertine');if(i===4)cylinder(x,h+27,z,.45,32,'steel');}
 // Statue of Liberty's pedestal, robe, head, crown and raised torch.
 box(109,9,137,19,18,19,'travertine');add('cone','green',[109,29,137],[8,24,0]);ball(109,45,137,3,4,3,'green');beam([112,39,137],[119,52,137],1,'green');beam([119,52,137],[120,59,137],.5,'green');ball(120,62,137,1.2,2,1.2,'gold');for(let i=0;i<7;i++){const a=i*TAU/7;beam([109+Math.cos(a)*2,48,137+Math.sin(a)*2],[109+Math.cos(a)*5,50,137+Math.sin(a)*5],.14,'green');}
 for(let i=0;i<160;i++){const a=i*TAU/160,b=(i+1)*TAU/160;const point=t=>[Math.cos(t)*153,25+Math.sin(t*3)*14,Math.sin(t)*120];beam(point(a),point(b),.4,'red');if(i%4===0)beam(point(a),[Math.cos(a)*153,0,Math.sin(a)*120],.4,'steel');}sign(0,17,128,120,5);

 begin('excalibur',-2202,151,4605,0,[-2430,-2015,4430,4790]);podium(300,230,{m:'cream'});
 for(const side of [-1,1])windows(side*82,-20,147,35,73,{base:12,stone:'cream',glass:'glass',bay:3.4});
 for(const x of [-142,-47,47,142])for(const z of [-85,95]){cylinder(x,40,z,10,80,'cream');add('cone',((x+z)%3===0?'blue':'red'),[x,91,z],[14,24,0]);cylinder(x,108,z,.18,10,'gold');box(x+2,111,z,4,2,.08,'red');}
 for(let x=-145;x<150;x+=6)box(x,25,116,3,5,4,'cream');box(0,18,114,300,14,8,'cream');sign(0,37,120,78,7);

 begin('luxor',-2225,153,4985,0,[-2400,-2020,4790,5190]);
 add('pyramid','blackglass',[0,55,0],[195,110,195],[0,Math.PI/4,0]);
 for(let floor=1;floor<29;floor++){const t=floor/29,span=195*(1-t),yy=t*110;for(const side of [-1,1]){box(0,yy,side*span/2,span,.12,.22,'steel');box(side*span/2,yy,0,.22,.12,span,'steel');}}
 for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;beam([Math.cos(a)*138,0,Math.sin(a)*138],[0,110,0],.28,'steel');}
 box(0,4,129,70,8,28,'travertine');ball(0,15,137,9,9,20,'travertine');ball(0,32,145,9,13,9,'travertine');box(0,24,151,9,14,9,'travertine');
 for(const side of [-1,1]){box(side*11,7,151,8,5,32,'travertine');box(side*7,16,146,5,24,8,'travertine');}sign(0,7,151,40,5);

 begin('mandalay',-2135,152,5350,0,[-2390,-1910,5195,5570]);podium(360,260,{m:'travertine'});
 for(const a of [0,TAU/3,-TAU/3]){const [x,z]=transform(0,68,a);windows(x,z,39,190,147,{base:13,stone:'gold',glass:'bronze',bay:3.2,floor:3.3,rotation:a});}cylinder(0,78,0,24,145,'gold');sign(0,152,29,98,6);

 begin('highroller',-1530,134,2440,0,[-1640,-1420,2330,2530]);
 ring(0,85,0,79,.7,'white');ring(0,85,0,77,.4,'steel');cylinder(0,85,0,4,6,'steel');
 for(let i=0;i<28;i++){const a=i*TAU/28,x=Math.cos(a)*79,y=85+Math.sin(a)*79;beam([0,85,0],[x,y,0],.12,'steel');ball(x,y,0,4.5,3,3,'glass');ring(x,y,0,3,.13,'white');}
 for(const side of [-1,1]){beam([side*36,0,-24],[0,85,0],1.1,'white');beam([side*36,0,24],[0,85,0],1.1,'white');}

 const sphereX=VEGAS_LANDMARK_ANCHORS.sphere.easting-VEGAS_PLAN_ORIGIN[0],sphereZ=VEGAS_PLAN_ORIGIN[1]-VEGAS_LANDMARK_ANCHORS.sphere.northing;
 begin('sphere',sphereX,SPHERE_LANDMARK.foundation,sphereZ,0,[sphereX-115,sphereX+115,sphereZ-115,sphereZ+115]);
 const {radius:sphereRadius,verticalRadius:sphereVerticalRadius,podiumWidth,podiumHeight}=SPHERE_LANDMARK;
 ball(0,sphereVerticalRadius,0,sphereRadius,sphereVerticalRadius,sphereRadius,'blackglass');for(let i=0;i<36;i++){const a=i*TAU/36;beam([Math.cos(a)*sphereRadius,sphereVerticalRadius,Math.sin(a)*sphereRadius],[Math.cos(a)*(sphereRadius-15),sphereVerticalRadius-41,Math.sin(a)*(sphereRadius-15)],.12,'steel');}box(0,podiumHeight/2,0,podiumWidth,podiumHeight,podiumWidth,'roof');sign(0,24,75,40,8);

 // Central and north Strip extensions are anchored to source tile components.
 // Their exteriors are authored approximations; audited source and operator
 // references are recorded in docs/strip-architecture-audit.json.
 begin('planet-hollywood',-1851.68,140,3388.08,-Math.PI/2,[-1990,-1670,3255,3535]);
 podium(270,245,{m:'travertine',front:126});
 windows(0,0,142,32,118.7,{base:18,stone:'cream',glass:'glass',bay:3.1,floor:3.25});
 for(const side of [-1,1])windows(side*58,-17,62,28,113,{base:18,stone:'cream',glass:'glass',bay:3.1,floor:3.25,rotation:side*.30});
 for(const side of [-1,1]){box(side*69,119,0,12,4,38,'travertine');box(side*69,126,0,7,10,13,'cream');}
 box(0,14,125,119,16,1.6,'blackglass');sign(0,17,126.1,104,8,0,'script');
 for(let i=0;i<15;i++)palm((i-7)*15,137,10+(i%3));roofEquipment(0,-23,130,25,120);

 begin('horseshoe',-1651.5,139,2893,-Math.PI/2,[-1840,-1500,2785,2960]);
 podium(200,260,{m:'travertine',front:139});
 windows(0,-15,222,30,83,{base:15,stone:'cream',glass:'glass',bay:3.4,floor:3.5,rotation:Math.PI/2});
 for(let floor=0;floor<19;floor++)box(-16,18+floor*3.5,-15,1.7,.28,200,'travertine');
 box(0,86,-15,36,4,228,'cream');sign(-16,92,40,72,6);
 box(0,4,174,130,8,80,'travertine');for(let i=0;i<16;i++)box((i-7.5)*7.6,9,174,6.8,2.4,63,'white');
 sign(0,16,216,70,6);for(let i=0;i<11;i++)palm((i-5)*17,222,10);

 begin('linq',-1762.5,138,2437,-Math.PI/2,[-1925,-1560,2388,2515]);
 podium(124,280,{m:'cream',front:143});
 windows(-18,-22,110,33,72,{base:12,stone:'cream',glass:'glass',bay:3.2,floor:3.4});
 windows(23,-73,108,30,75,{base:12,stone:'white',glass:'glass',bay:3.2,floor:3.4});
 for(let y=14;y<73;y+=3.4)box(-18,y,-4.9,113,.22,.2,'white');
 sign(0,23,144,72,9);for(let i=0;i<9;i++)palm((i-4)*13,151,10);

 begin('harrahs',-1762.5,138,2316.4,-Math.PI/2,[-1925,-1580,2225,2390]);
 podium(150,275,{m:'travertine',front:140});
 windows(0,-10,101,40,92.9,{base:13,stone:'cream',glass:'glass',bay:3.1,floor:3.2});
 windows(-40,-57,73,28,89,{base:13,stone:'limestone',glass:'glass',bay:3.1,floor:3.2});
 box(0,95,-10,107,4,46,'cream');sign(0,100,13,70,7);
 for(let i=0;i<5;i++){box((i-2)*24,11,134,20,13,14,'cream');add('cone','gold',[(i-2)*24,21,134],[15,8,0]);}
 sign(0,28,144,69,7);for(let i=0;i<9;i++)palm((i-4)*16,151,11);

 begin('treasure-island',-1951.72,135.92,1735.26,Math.PI/2,[-2110,-1810,1590,1910]);
 podium(220,200,{m:'limestone',front:112});
 for(const a of [0,TAU/3,-TAU/3]){const [x,z]=transform(0,34,a);windows(x,z,27,94,106.3,{base:13,stone:'travertine',glass:'glass',bay:3.1,floor:3.15,rotation:a});}
 cylinder(0,60,0,15,100,'travertine');cylinder(0,112,0,17,4,'cream');
 sign(0,119,22,93,6);
 box(0,.5,145,145,1,52,'water');for(const side of [-1,1]){box(side*46,4,145,51,6,16,'roof');cylinder(side*46,17,145,.35,24,'steel');beam([side*46,28,145],[side*46+19,10,145],.14,'steel');}
 for(let i=0;i<15;i++)palm((i-7)*13,182,12);

 begin('park-mgm',-2289.26,148.51,3958.72,Math.PI/2,[-2450,-2070,3830,4065]);
 podium(215,265,{m:'limestone',front:143});
 for(const a of [0,TAU/3,-TAU/3]){const [x,z]=transform(0,36,a);windows(x,z,28,110,92.6,{base:12,stone:'limestone',glass:'glass',bay:3.2,floor:3.15,rotation:a});}
 cylinder(0,49,0,16,91,'limestone');box(0,95,0,34,4,34,'cream');sign(0,100,22,73,7);
 for(let i=0;i<20;i++)palm((i-9.5)*10,146,10+(i%3));

 begin('waldorf',-2112.15,146.51,3788.43,0,[-2180,-2045,3710,3855]);
 podium(94,95,{m:'travertine',front:52});
 windows(0,0,74,34,168.7,{base:16,stone:'blueglass',glass:'blackglass',bay:3.1,floor:3.5});
 windows(19,-18,34,72,164,{base:16,stone:'blueglass',glass:'blackglass',bay:3.1,floor:3.5});
 for(let y=20;y<169;y+=3.5)box(0,y,17.2,75,.16,.22,'steel');box(0,170,0,79,3,40,'steel');
 sign(0,20,49,79,4);

 begin('vdara',-2455.09,146.37,3433.14,-.15,[-2555,-2370,3330,3515]);
 podium(168,100,{m:'travertine',front:55});
 curved(0,0,154,28,176,{stone:'steel',glass:'blueglass',bend:14,base:12,floors:53});
 box(0,178,8,155,3,31,'steel');sign(0,181,26,45,6);roofEquipment(0,-12,145,20,179);

 begin('vanderpump',-1907.01,139.56,2799.32,-Math.PI/2,[-1980,-1835,2738,2865]);
 podium(113,124,{m:'travertine',front:65});
 windows(0,-10,104,88,41,{base:9,stone:'travertine',glass:'blackglass',bay:3.6,floor:3.6});
 box(0,42,-10,108,2.6,92,'travertine');box(0,44,-10,55,1,32,'water');
 for(const side of [-1,1])for(let i=0;i<9;i++)box((i-4)*11,43.5,-10+side*45,8,2,.4,'steel');
 sign(0,12,66,105,4);for(let i=0;i<7;i++)palm((i-3)*15,72,9);

 begin('casino-royale',-1826.03,137.04,2208.95,-Math.PI/2,[-1900,-1750,2160,2252]);
 podium(84,122,{m:'travertine',h:8,front:63});windows(0,-16,75,53,14.1,{base:3,stone:'cream',glass:'glass',bay:3.3,floor:3.1});
 sign(0,18,65,77,5);for(let i=0;i<5;i++)palm((i-2)*16,70,9);

 begin('trump',-2014.43,136.77,1194.95,0,[-2080,-1940,1070,1280]);
 podium(107,95,{m:'travertine',front:54});
 windows(0,0,73.6,39.8,188.6,{base:13,stone:'gold',glass:'bronze',bay:2.85,floor:3.0});box(0,191,0,78,5,44,'gold');
 sign(0,178,20.1,60,9);for(let i=0;i<7;i++)palm((i-3)*13,59,11);

 begin('w-las-vegas',-2360.01,157.5,5249.54,-.52,[-2445,-2285,5160,5360]);
 podium(121,115,{m:'travertine',front:64});
 windows(0,0,98,28,146.9,{base:12,stone:'gold',glass:'bronze',bay:3.1,floor:3.15});
 windows(29,-24,27,88,142,{base:12,stone:'gold',glass:'bronze',bay:3.1,floor:3.15});
 box(0,149,0,103,4,33,'gold');sign(0,137,14.2,17,14);sign(0,19,65,84,6);
 for(let i=0;i<8;i++)palm((i-3.5)*13,73,11);

 begin('resorts-world',-1455.14,124,650,Math.PI/2,[-1720,-1220,435,910]);
 podium(382,240,{m:'travertine',front:128});
 for(const side of [-1,1]){const x=side*88;curved(x,-15,172,35,210,{stone:'red',glass:'blackglass',bend:side*9,base:18,floors:60});box(x+side*84,116,-15,8,196,39,'red');box(x,212,-15,178,4,39,'red');}
 box(88,128,12,126,143,.32,'blackglass');sign(88,201,7,63,8);sign(-88,201,7,57,10,0,'script');
 sign(0,23,130,170,9);ball(-112,19,139,7.6,7.6,7.6,'blueglass');
 for(let i=0;i<24;i++)palm((i-11.5)*15,146,11+(i%3));roofEquipment(0,-42,350,40,20);

 begin('circus-circus',-1330,129.5,250,Math.PI/2,[-1560,-1070,65,470]);
 podium(282,230,{m:'cream',front:129});
 windows(56,0,110,27,84.9,{base:12,stone:'cream',glass:'glass',bay:3.25,floor:3.0,rotation:Math.PI/2});
 windows(-27,-52,108,29,94.3,{base:12,stone:'cream',glass:'glass',bay:3.25,floor:3.0,rotation:-Math.PI/4});
 windows(-88,73,75,26,55,{base:10,stone:'cream',glass:'glass',bay:3.1,floor:3.0});
 for(let i=0;i<13;i++){const a=i*TAU/13;add('cone',i%2?'white':'red',[(i-6)*8,15,129],[7,12,0]);}
 sign(-88,62,88,78,8);sign(0,23,139,123,8);
 for(let i=0;i<16;i++)palm((i-7.5)*16,149,10);

 begin('fontainebleau',-835.93,120.63,222.64,.22,[-1015,-650,38,450]);
 podium(235,210,{m:'travertine',h:20,front:114});
 curved(0,0,166,38,224,{stone:'steel',glass:'blueglass',bend:22,base:20,floors:60});
 box(0,226,18,170,4,44,'blueglass');sign(0,216,44,135,6);
 box(0,11,115,119,16,6,'limestone');sign(0,16,118.2,112,5);
 for(let i=0;i<18;i++)palm((i-8.5)*12,135,12);roofEquipment(0,-15,145,23,229);

 begin('sahara',-720,121.5,-350,-Math.PI/2,[-925,-490,-525,-175]);
 podium(250,250,{m:'cream',front:135});
 windows(-64,-35,129,29,100,{base:13,stone:'white',glass:'glass',bay:3.15,floor:3.05});
 windows(54,-24,105,31,86,{base:13,stone:'cream',glass:'glass',bay:3.15,floor:3.05});
 windows(9,-81,27,119,79,{base:13,stone:'white',glass:'glass',bay:3.15,floor:3.05});
 for(const x of [-125,-4,107])box(x,54,-15,2.4,81,3,'terracotta');
 sign(0,28,137,104,12);for(let i=0;i<19;i++)palm((i-9)*12,147,11+(i%3));

 begin('strat',-480.5,120.32,-877.39,0,[-680,-280,-1090,-700]);
 podium(260,185,{m:'travertine',front:102});windows(-58,-35,129,29,76,{base:12,stone:'white',glass:'glass',bay:3.2,floor:3.15});
 // Three structural legs and a tapered shaft meet the observation pod.
 const stratTowerPartStart=current.parts.length;
 for(let i=0;i<3;i++){const a=i*TAU/3;beam([Math.cos(a)*15,0,Math.sin(a)*15],[Math.cos(a)*7,233,Math.sin(a)*7],4.2,'white');}
 cylinder(0,123,0,8,246,'cream',6.5);cylinder(0,240,0,17,14,'white',STRAT_POD_RADIUS);
 cylinder(0,253,0,STRAT_POD_RADIUS,12,'blackglass',STRAT_POD_RADIUS);cylinder(0,263,0,STRAT_POD_RADIUS,8,'glass',STRAT_POD_RADIUS);cylinder(0,273,0,STRAT_POD_RADIUS,12,'white',18);
 for(let i=0;i<80;i++){const a=i*TAU/80;beam([Math.cos(a)*(STRAT_POD_RADIUS-.5),247,Math.sin(a)*(STRAT_POD_RADIUS-.5)],[Math.cos(a)*STRAT_POD_RADIUS,267,Math.sin(a)*STRAT_POD_RADIUS],.18,'white');}
 cylinder(0,283,0,18,8,'white',6);cylinder(0,312,0,1.6,62,'steel',.7);cylinder(0,346,0,.48,8,'steel',.12);
 for(const y of [288,318,340])ball(0,y,0,.65,.65,.65,'light');
 for(const part of current.parts.slice(stratTowerPartStart)){
  part.p[0]+=STRAT_TOWER_OFFSET_XZ[0];part.p[2]+=STRAT_TOWER_OFFSET_XZ[1];
  if(part.s==='beam'){part.d[0]+=STRAT_TOWER_OFFSET_XZ[0];part.d[2]+=STRAT_TOWER_OFFSET_XZ[1];}
 }
 sign(-50,83,-18,72,7);
 for(let i=0;i<14;i++)palm((i-6.5)*16,112,11);
 

 // Source-aligned boulevard: fine street furniture and planting, without moving roads.
 begin('streets',0,0,0);
 for(let z=2600;z<3500;z+=20){
  const x=-2010+(z-2600)*.025,y=140+(z-3000)*.003;
  for(const side of [-1,1]){const sx=x+side*28;box(sx,y-.05,z,10,.18,20,'paving');for(let i=0;i<4;i++)box(sx-4+i*2.5,y+.05,z,.025,.018,20,'travertine');
   if(Math.round(z)%40===0){const before=current.parts.length;palm(sx,z,11);for(let i=before;i<current.parts.length;i++){const part=current.parts[i];part.p[1]+=y;if(part.s==='beam')part.d[1]+=y;else if(part.s==='frond'){part.d[1]+=y;part.d[4]+=y;}}}
   if(Math.round(z)%60===0){cylinder(sx,y+5,z,.13,10,'steel');box(sx-side*1.6,y+10,z,3.4,.14,.18,'steel');box(sx-side*3,y+9.8,z,1,.16,.5,'light');box(sx,y+.45,z+4,.35,.9,.35,'steel');}
  }
 }
 return {version:2,origin:VEGAS_PLAN_ORIGIN,materials:VEGAS_MATERIALS,properties,signs,note:'Source-aligned, authored approximate exteriors. Not surveyed models or photogrammetry.'};
}
