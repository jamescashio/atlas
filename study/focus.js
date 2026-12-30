import {demonstration} from './cinema.js?v=21';
// Each area is a fraction of the displayed model envelope, symmetric across z.
// Camera, lighting and highlight share the same clock and projection.
const zones={
 jet:[-.37,0,.08,.23,.41,.2,-.96,.23],wing:[-.02,0,.28,.51,.56,.28,.05,1.37],
 lift:[.07,.16,0,.11,.38,.13,.29,.68],fins:[-.37,.29,.17,.18,.32,.19,-1.38,.19],
 return:[0,-.25,0,.49,.32,.49,.38,-.84],air:[.09,.02,0,.45,.47,.48,.75,.61],
 nose:[.34,.04,0,.21,.4,.38,.54,.34],top:[.06,.28,0,.27,.29,.25,.6,.6],
 tail:[-.39,.01,0,.18,.5,.5,-1.16,.35],tip:[-.09,0,.425,.32,.52,.11,.32,1.02],
 lower:[.06,-.28,0,.42,.3,.42,.35,-.67],back:[-.3,0,0,.26,.43,.38,-.84,.46],
 body:[.02,.01,0,.32,.49,.47,.52,.38],hull:[0,-.21,0,.49,.33,.53,.32,.17],
 wheel:[0,-.29,.38,.5,.25,.22,.31,.07],rotor:[-.02,.17,.32,.34,.48,.25,.85,.6],
 deck:[0,.09,0,.47,.24,.48,.67,1.03],mast:[0,.31,0,.31,.32,.43,.43,.39],
 sail:[.17,.27,0,.31,.36,.33,.42,.26],bay:[0,.05,0,.21,.48,.42,.48,.89],
 bow:[.36,0,0,.18,.5,.49,.64,.31],stern:[-.405,0,0,.145,.48,.49,-1.23,.3],
 glass:[.26,.21,0,.18,.27,.21,.52,.42],front:[.32,0,0,.215,.42,.46,.89,.27]
};
export const regionKeys=Object.keys(zones);

// The ring follows the projected joint, including body roll and heave.
// Keep the flow lines independent, and leave manual inspection uncluttered.
export function spotlight(g,frame,info,id){
 const t=info.time;
 const label=id==='a-10'?(t<.19?'Lift fan door':t<.5?'Lift fan':'Swiveling nozzle'):
   id==='a-02'&&t>.48?(t<.62?'Elevons':'Split tip surfaces'):
   id==='x-04'?(t<.166?'Solar array':t<.233?'Bay doors':t>.775?'Landing gear':''):
   id==='s-05'?(t<.345?'Deck elevator':'Deck aircraft'):'';
 const target=label&&info.regions?.find(r=>r.label===label);
 if(!target||info.intro||info.cut||!['surface','flow','heat'].includes(info.layer)){
   demonstration(g,frame,info);return
 }
 demonstration(g,frame,{...info,anchors:[],moving:null});
 const {x,y}=target,u=Math.min(frame.w,frame.h);
 const r=u*(.028+.003*Math.sin(t*16));
 g.save();g.lineCap='round';
 g.beginPath();
 for(let i=0;i<4;i++){
   const a=i*Math.PI/2;
   g.moveTo(x+r*Math.cos(a+.31),y+r*Math.sin(a+.31));
   g.arc(x,y,r,a+.31,a+1.26)
 }
 g.lineWidth=Math.max(2.5,u*.005);g.strokeStyle='#0920329c';g.stroke();
 g.lineWidth=Math.max(1.2,u*.0025);g.strokeStyle='#ffdc87';g.stroke();
 g.restore()
}
export function zoneFor(id,entry){
   const zone=zones[entry.kind]?.slice();if(!zone)throw Error('Unknown focus');
   const specific={
     'a-02':[0,0,.27,.49,.57,.32,-1.51,1.26],
     'a-04':[-.02,-.09,.3,.34,.47,.28,.47,-.41],
     'a-20':[-.21,0,.25,.32,.46,.3,.37,1.04],
     'a-23':[.04,.042,0,.085,.15,.095,.32,.26],
     's-05':[.15,.05,.18,.38,.21,.23,.38,1.19],
     's-09':[.02,.2,0,.26,.24,.26,.41,.51],
     's-15':[-.27,.05,0,.26,.36,.37,-.3,.75],
     's-13':[0,.04,0,.43,.4,.46,.38,.34],
     'c-02':[-.03,.21,.29,.36,.35,.27,.18,.79],
     'l-01':[.12,0,0,.47,.51,.52,.1,.33],
     'l-02':[-.14,-.19,.35,.33,.41,.51,.25,-.22],
     'p-12':[-.05,-.28,.405,.51,.38,.31,.31,-.16],
     'x-02':[.02,.08,.44,.34,.82,.8,.31,.18],
     'n-02':[.01,.1,.45,.34,.72,.76,.33,.19],
     'x-03':[.21,.035,.15,.21,.23,.38,.47,.28],
     'e-02':[.015,.47,.05,.23,.11,.28,.31,.24],
     'c-04':[.33,.09,.24,.22,.53,.66,.32,.37],
     'p-01':[-.18,-.08,.1,.28,.22,.46,.47,.81],
     'p-23':[.02,-.29,.09,.27,.34,.48,.37,-.56],
     'p-32':[-.03,.08,.39,.21,.4,.18,.29,1],
     'e-03':[.35,.09,0,.21,.32,.45,.88,.33],
     'c-08':[0,-.25,.42,.49,.37,.28,.49,.08],
     'p-11':[.39,0,0,.15,.25,.17,.52,.17]
   }[id];if(specific)zone.splice(0,8,...specific);
   return zone
}
