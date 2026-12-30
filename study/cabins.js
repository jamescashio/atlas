// Composed museum illustrations. Scene coordinates and screen motion are
// visual aids only. No source geometry is modified by these galleries.
export function windshield(T,obj,material,lower,upper){
 const [w,y,z]=lower,[u,h,d]=upper;
 const face=new T.BufferGeometry();
 face.setAttribute('position',new T.Float32BufferAttribute([-w,y,z,w,y,z,u,h,d,-u,h,d],3));
 face.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
 face.setIndex([0,1,2,0,2,3]);
 obj(face,material,0,0,0)
}
export function cabins(id,api){
 const {T,group,box,line,lamp,mat,obj,glass,values,views,display,light,props,rib,chair,dash}=api;
 const {slate,pale,ink,panel,steel,gold,teal}=values,{crew,ellipsoid,contact}=props;
 const moving=()=>{
   const root=new T.Group();root.userData.mobile=true;group.add(root);return root
 };
 const wheel=(x,y,z,r,c,root=group)=>{
   const geo=new T.TorusGeometry(r,.014,6,light?20:36);obj(geo,mat(c),x,y,z,root)
 };
 if(['a-01','a-06','a-04'].includes(id)){
   const twin=id==='a-04',tandem=id==='a-06',w=twin?1.685:.905,end=tandem?3.063:1.079;
   const start=-2.079,length=end-start,center=(start+end)/2;
   box(0,-.082,center,2*w,.154,length,panel);
   const horizon=display('horizon');
   windshield(T,obj,horizon,[w*.811,1.275,start],[w*.788,1.984,-1.426]);
   for(const s of [-1,1]){
     box(s*w,.312,center,.12,.783,length,slate);
     box(s*w,.74,center,.17,.073,length,pale);
     box(s*(w-.18),.403,center,.285,.724,length,ink);
     line([s*w,.73,-1.48],[s*w*.811,1.264,start],.05,panel);
     line([s*w*.811,1.275,start],[s*w*.788,1.984,-1.426],.047,steel);
     line([s*w*.788,1.984,-1.426],[s*w,.762,-1.426],.046,slate);
     for(let i=0;i<(tandem?12:8);i++){
       const z=-1.769+i*.385;
       box(s*w,.32,z,.171,.776,.034,panel);
       line([s*(w-.157),.771,z],[s*(w-.157),.808,z],.042,steel);
       for(let j=0;j<4;j++){
         const x=s*(w-.19);
         lamp(x,.772,z+.087*j,.133,.02,.026,(i+j)%5?0x80b8ba:gold)
       }
     }
     for(const x of twin?[s*.738]:[0]){
       box(x+s*.16,.259,-.944,.184,.066,.268,steel,-.49);
       box(x+s*.245,.009,center,.042,.032,length,steel)
     }
   }
   box(0,1.269,start,w*1.691,.07,.088,slate);
   box(0,1.988,-1.425,w*1.64,.06,.067,panel);
   if(twin){
     // Pair of linked hand wheels. The horizontal reference stays level
     // as the visitor compares their motion from either chair.
     const yokes=[];
     box(0,.368,-.645,.523,.724,1.88,ink);
     box(0,.737,-.645,.496,.051,1.83,slate);
     for(let i=0;i<8;i++){
       const x=(i-3.5)*.05;
       line([x,.745,-.617],[x,.963,-.541],.012,steel);
       box(x,.963,-.541,.044,.063,.091,i%4?ink:gold,.275)
     }
     for(const s of [-1,1]){
       const x=s*.743;chair(x,.075,0,1.063);dash(x,1.215,-1.398);
       line([x,.013,-.832],[x,.86,-.633],.066,slate);
       for(let j=0;j<5;j++)box(x,.277+j*.077,-.767+j*.018,.174,.042,.175,ink,.236);
       const yoke=moving();yokes.push(yoke);yoke.position.set(x,.886,-.573);
       line([0,0,-.114],[0,0,.025],.08,panel,yoke);
       line([0,0,.022],[0,0,.045],.047,steel,yoke);
       for(const a of [-1,1]){
         line([0,0,0],[a*.251,-.064,0],.03,steel,yoke);
         line([a*.253,-.078,0],[a*.262,.162,0],.036,ink,yoke);
         lamp(a*.262,.169,0,.053,.022,.043,a<0?gold:teal,yoke)
       }
       line([s*.54,1.287,start+.011],[s*.536,1.969,-1.384],.036,ink);
       for(const z of [-1.41,.816]){
         line([s*w,.747,z],[s*w*.786,1.995,z],.054,steel);
         line([s*w*.786,1.995,z],[0,2.113,z],.056,steel)
       }
       box(s*w*.786,1.995,-.307,.072,.08,2.246,slate);
       for(let i=0;i<4;i++)box(s*.682,2.02,-1.18+i*.235,.697,.082,.215,ink)
     }
     box(0,2.092,-.298,.536,.071,2.274,panel);
     for(let i=0;i<6;i++)lamp(0,2.048,-1.162+i*.257,.314,.022,.074,i%3?pale:gold);
     views.push([[4.85,3.15,3.561],[0,1,-.412]],[[-.731,1.674,.087],[-.722,1.084,-1.341]],[[0,1.928,.744],[0,.949,-.751]]);
     return v=>{for(const yoke of yokes)yoke.rotation.z=(v-.5)*-1.4}
   }
   // Two cockpit lengths, each with its own hinged frame and glazing.
   chair(0,.089);dash(0,1.107,-1.339);
   if(tandem){
     chair(0,2.031);dash(0,1.083,.835);
     for(const s of [-1,1])line([s*.58,.772,.819],[s*.498,1.403,.753],.03,pale);
     line([-.5,1.405,.753],[.5,1.405,.753],.03,slate)
   }else{
     box(0,1.557,-1.287,.458,.254,.026,glass,-.171);
     box(0,1.425,-1.263,.498,.047,.093,ink);
     for(const s of [-1,1]){
       line([s*.231,1.426,-1.261],[s*.231,1.684,-1.308],.012,steel);
       lamp(s*.039,1.549,-1.249,.078,.004,.009,teal)
     }
     line([.492,.309,-.318],[.492,.973,-.479],.025,steel);
     line([.492,.959,-.479],[.457,1.081,-.523],.041,ink)
   }
   const hood=moving(),size=end+1.327,roof=1.386;
   hood.position.set(0,.798,end-.04);
   const part=new T.CylinderGeometry(1,1,size,light?24:48,1,true,Math.PI/2,Math.PI);
   part.rotateX(Math.PI/2);part.scale(w,roof,1);obj(part,glass,0,0,-size*.5,hood);
   const hoops=tandem?[-size,.742-end,0]:[-size,0];
   for(const z of hoops){
     const pt=i=>[Math.cos(i*Math.PI/23)*w,Math.sin(i*Math.PI/23)*roof,z];
     for(let j=0;j<23;j++)line(pt(j),pt(j+1),.033,steel,hood)
   }
   for(const s of [-1,1]){
     box(s*w,0,-size*.5,.089,.055,size,panel,0,0,0,hood);
     line([s*(w-.114),.788,end-.04],[s*(w+.147),.788,end-.04],.073,steel)
   }
   if(tandem)views.push([[7.051,3.197,3.147],[0,1.368,.475]],[[0,1.657,-.102],[0,1.201,-1.364]],[[0,1.63,1.891],[0,1.241,.837]]);
   else views.push([[3.473,2.49,3.648],[0,1.277,-.477]],[[0,1.625,-.124],[0,1.281,-1.304]],[[2.477,1.94,-.971],[0,.957,-.527]]);
   return v=>{hood.rotation.x=.564*v}
 }
 if(id==='s-01'){
   // Human-scale berthing and dining section. The arched shell and fittings
   // only convey how the curved boundary changes the use of floor space.
   const end=4;
   box(0,-.069,0,5,.127,8.2,panel);
   box(0,1.208,-4.026,4.934,2.42,.104,0x506b73);
   box(0,.086,-4.092,4.98,.117,.157,steel);
   for(const side of [-1,1]){
     box(side*2.471,.747,0,.073,1.496,8.09,slate);
     for(let j=0;j<9;j++){
       const z=end-j;
       box(side*2.413,.773,z,.076,1.593,.083,steel);
       if(side===1)rib(z,2.415,1.377,1.556,steel)
     }
     for(const x of [1.144,1.348,1.557]){
       const h=1.513+1.34*Math.sqrt(1-(x/2.414)**2);
       line([side*x,h,-4.05],[side*x,h,4],.064,x===1.348?gold:slate);
       for(let j=-3;j<=3;j+=2)line([side*x,h,j-.054],[side*x,h,j+.049],.082,pale)
     }
     for(let i=0;i<4;i++)lamp(side*.615,2.809,-3.471+2*i,.156,.022,.987);
     box(side*.691,.008,0,.046,.017,8.048,0xe7ac6a);
     for(let j=0;j<17;j++)box(side*.395,.011,-3.87+.48*j,.41,.012,.014,steel)
   }
   // A rounded passage and a row of cabinets close the forward end.
   box(-.274,1,-3.951,1.12,1.989,.079,ink);
   for(const s of [-1,1]){
     line([-.274+s*.585,.137,-3.871],[-.274+s*.585,1.962,-3.871],.043,pale);
     line([-.274+s*.742,.703,-3.81],[-.274+s*.742,1.325,-3.81],.029,gold);
     for(const y of [.699,1.335])line([-.274+s*.742,y,-3.844],[-.274+s*.742,y,-3.986],.024,steel)
   }
   lamp(-.274,2.113,-3.914,.591,.074,.078);
   const sheets=[],cloth=new T.BoxGeometry();
   for(const z of [-2.233,.053,2.339]){
     contact(1.706,z,1.415,2.726);
     for(const d of [-1,1])box(1.628,1.133,z+d*1.104,1.28,2.254,.039,steel);
     for(let j=0;j<3;j++){
       const y=.172+j*.703;
       box(1.65,y,z,1.307,.065,2.18,slate);
       box(1.645,y+.089,z,1.246,.117,2.12,0xc9c2ae);
       box(1.621,y+.169,z+.291,1.195,.086,1.501,j===1?0x285467:0x477275);
       ellipsoid(1.636,y+.205,z-.739,.853,.16,.516,0xf2eddb);
       line([1.034,y+.692,z-1.088],[1.034,y+.692,z+1.088],.018,pale);
       lamp(1.629,y+.647,z-.905,.348,.026,.041,0xf8d997);
       const curtain=moving();curtain.position.set(.991,y+.385,z-1.073);
       const clothMat=mat(0x386370);
       // Corrugate the fold so the privacy screen keeps a soft edge.
       for(let k=0;k<26;k++){
         const strip=obj(cloth,clothMat,.013*Math.pow(-1,k),0,(k+.5)*2.141/26,curtain);
         strip.scale.set(.029,.601,.083)
       }
       sheets.push(curtain)
     }
   }
   for(const z of [-1.748,1.532]){
     contact(-1.62,z,2.25,3.597);
     box(-1.549,.384,z,.18,.768,.249,steel);
     box(-1.549,.785,z,1.419,.095,1.169,0xac8058);
     for(const d of [-1,1]){
       box(-1.549,.297,z+d*.938,1.392,.589,.454,panel);
       box(-1.549,.62,z+d*.938,1.392,.133,.482,0x426a64);
       box(-1.549,.827,z+d*1.161,1.392,.662,.117,0x335557,.118*d);
       const x=-1.549+d*.337;
       for(const side of [-1,1])box(x+side*.049,.842,z-d*.217,.012,.009,.249,steel);
       line([x,.835,z+d*.222],[x,.858,z+d*.222],.186,pale);
       line([x,.863,z+d*.222],[x,.868,z+d*.222],.145,0xdfebe8);
       line([x+.218,.845,z+d*.222],[x+.218,.999,z+d*.222],.071,0x6c98a6)
     }
     box(-2.217,1.347,z,.132,.929,1.825,ink);
     for(const d of [-1,1]){
       box(-2.126,1.348,z+d*.441,.061,.841,.851,0x72939e);
       box(-2.082,1.333,z+d*.096,.03,.257,.044,pale);
       for(let j=0;j<6;j++)box(-2.086,1.523+.031*j,z+d*.441,.029,.014,.439,panel);
       box(-2.085,1.084,z+d*.441,.036,.121,.253,ink);
       lamp(-2.066,1.088,z+d*.441,.014,.031,.147,teal)
     }
   }
   views.push([[-3.791,3.413,7.644],[0,1.259,.532]],[[.065,1.239,2.056],[1.501,1.094,.032]],[[-.413,1.45,-.14],[-1.603,.989,1.541]]);
   return v=>{for(const c of sheets)c.scale.z=.11+.89*v}
 }
 if(['c-06','p-29'].includes(id)){
   const carrier=id==='c-06',w=carrier?4.67:3.837;
   box(0,-.071,-.044,w*2,.129,5.361,panel);
   box(0,.464,-2.66,w*2,.954,.133,slate);
   box(0,2.67,-.154,w*2+.138,.123,5.303,panel);
   const sea=display('sea');
   windshield(T,obj,sea,[w,.931,-2.688],[w,2.622,-3.035]);
   const glassMat=new T.MeshBasicMaterial({color:0xbddbdb,transparent:true,opacity:.066,depthWrite:false});
   windshield(T,obj,glassMat,[w,.932,-2.626],[w,2.625,-2.984]);
   for(let j=0;j<=8;j++){
     const x=(j-4)*w/4;
     line([x,.916,-2.583],[x,2.653,-2.962],.047,steel);
     if(j!==8)box(x+w*.125,2.613,-2.853,w*.257,.122,.425,slate)
   }
   const compass=display('instruments');
   function consoleAt(x,z,width,angle=0){
     const base=moving();base.position.set(x,0,z);base.rotation.y=angle;
     contact(0,0,width*1.19,1.66,.011,base);
     const slab=(y,z,a,h,d,c,tilt=0)=>box(0,y,z,a,h,d,c,tilt,0,0,base);
     slab(.41,0,width*.97,.795,.711,slate);
     slab(.827,0,width,.084,.863,ink);
     slab(1.06,-.163,width*.954,.569,.134,panel,-.34);
     const face=obj(new T.PlaneGeometry(width*.783,.413),compass,0,1.077,-.084,base);face.rotation.x=-.34;
     for(let j=0;j<12;j++){
       const u=(j-5.5)*width*.072;
       box(u,.892,.226,width*.059,.036,.158,slate,0,0,0,base);
       lamp(u,.913,.242,width*.033,.009,.033,j%3?teal:gold,base)
     }
   }
   for(const s of [-1,1]){
     box(s*w,.441,-.126,.106,.896,5.096,slate);
     box(s*w,1.816,-.126,.043,1.878,5.096,glass);
     for(const z of [-2.665,-1.41,0,1.268,2.393]){
       line([s*w,.915,z],[s*w,2.655,z],.046,steel);
       line([s*(w-.18),.933,z],[s*(w-.18),1.256,z],.025,pale)
     }
     line([s*(w-.18),1.253,-2.672],[s*(w-.18),1.253,2.402],.027,gold);
     for(const i of [0,1]){
       lamp(s*w*.393,2.588,-1.243+i*2.28,1.989,.033,.215);
       box(s*w*.388,2.549,-1.086+i*2.22,2.051,.05,.04,steel)
     }
     consoleAt(s*w*.695,-1.53,carrier?2.16:1.831,-s*.253);
     chair(s*w*.687,-.205,-s*.253,1.067);
     box(.787*s,.011,-.068,.033,.014,5.087,pale)
   }
   const helm=moving();
   if(carrier){
     consoleAt(0,-1.736,2.875);
     chair(.705,-.372);chair(-.705,-.372);
     // Tabletop exhibit on a central spindle. The visible wedge, offset
     // island and stripe distinguish the flight deck from the waterline.
     box(0,.709,-2.369,2.036,.321,.32,slate);
     const x=2.21,z=1.42;
     box(x,.447,z,.63,.873,.818,slate);
     box(x,.917,z,2.604,.061,1.411,steel);
     box(x,.956,z,2.527,.027,1.319,0x315867);
     for(let j=-5;j<=5;j++)box(x+j*.211,.973,z,.008,.005,1.284,0x739092);
     for(let j=-3;j<=3;j++)box(x,.974,z+j*.189,2.494,.005,.008,0x739092);
     helm.position.set(x,1.211,z);
     line([x,.98,z],[x,1.029,z],.258,ink);
     line([x,1.029,z],[x,1.094,z],.128,steel);
     const edge=[[-.975,-.121],[-.917,-.164],[-.56,-.215],[-.357,-.215],[-.211,-.323],[.403,-.323],[.604,-.208],[.927,-.208],[.927,.117],[.71,.173],[.572,.232],[.052,.234],[-.11,.184],[-.697,.174],[-.976,.103]];
     const shape=new T.Shape(edge.map(([a,b])=>new T.Vector2(a,-b)));
     const deck=new T.ExtrudeGeometry(shape,{depth:.029,bevelEnabled:false});
     deck.rotateX(-Math.PI/2);
     obj(deck,mat(slate),0,0,0,helm);
     const ribs=[[-.953,.014],[-.708,.079],[-.535,.131],[-.236,.149],[.642,.142],[.893,.103]];
     const hull=new T.BufferGeometry(),pos=[],ix=[];
     for(const [a,b] of ribs){
       const n=pos.length/3;
       pos.push(a,-.002,-b,a*.96,-.141,-b*.7,a*.96,-.141,b*.7,a,-.002,b);
       if(n)for(let j=0;j<3;j++)ix.push(n+j-4,n+j,n+j+1,n+j-4,n+j+1,n+j-3)
     }
     ix.push(0,1,2,0,2,3,20,21,22,20,22,23);
     hull.setAttribute('position',new T.Float32BufferAttribute(pos,3));hull.setIndex(ix);hull.computeVertexNormals();
     obj(hull,new T.MeshStandardMaterial({color:steel,side:T.DoubleSide}),0,0,0,helm);
     for(const a of [-1,1])box(.013,.033,-.04+a*.067,1.593,.006,.009,pale,0,-.076,0,helm);
     for(let i=0;i<12;i++)box(-.696+i*.126,.034,-.094+i*.0096,.085,.006,.012,gold,0,-.134,0,helm);
     for(const a of [-1,1])for(let j=0;j<6;j++)lamp(-.51+j*.21,.034,a*.162,.021,.007,.009,0xffdf96,helm);
     box(.359,.078,.173,.373,.109,.11,steel,0,0,0,helm);
     box(.322,.147,.173,.249,.041,.124,ink,0,0,0,helm);
     box(.322,.175,.173,.272,.024,.131,pale,0,0,0,helm);
     box(.376,.237,.173,.113,.121,.093,steel,0,0,0,helm);
     line([.378,.287,.173],[.378,.398,.173],.009,ink,helm);
     line([.288,.331,.173],[.469,.331,.173],.006,ink,helm);
     for(const i of [-1,1])ellipsoid(.379+i*.083,.227,.173,.046,.042,.046,pale,helm)
     crew(-2.233,.82,-1.036,0xe5ad56);
     views.push([[1.287,2.295,6.41],[0,1.166,-.948]],[[-.694,1.643,-.42],[-.507,1.255,-2.038]],[[2.673,2.436,3.317],[2.237,1.204,1.422]]);
     return v=>{helm.rotation.y=(v-.5)*Math.PI*1.512}
   }
   consoleAt(0,-1.536,1.396);
   helm.position.set(0,1.013,-.858);wheel(0,0,0,.253,ink,helm);
   for(let j=0;j<5;j++){
     const a=j*Math.PI*.4;
     line([0,0,0],[.251*Math.cos(a),.251*Math.sin(a),0],.017,steel,helm)
   }
   line([0,0,-.336],[0,0,.053],.057,steel,helm);
   lamp(0,.245,.011,.036,.046,.034,gold,helm);
   chair(0,.239);
   for(const x of [-2.321,2.321])for(let j=0;j<4;j++){
     box(x,.253+j*.51,1.792,1.143,.489,.821,slate);
     box(x,.251+j*.51,2.216,.121,.243,.052,steel)
   }
   views.push([[.699,1.824,5.467],[0,1.271,-1.226]],[[0,1.59,.092],[0,1.044,-1.33]],[[.797,1.35,-.176],[.021,1.021,-.937]]);
   return v=>{helm.rotation.z=(v-.5)*-2.86}
 }
 // Unhandled IDs use the existing rear ramp and hangar galleries.
}
