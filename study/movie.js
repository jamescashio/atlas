// The film runs on one absolute clock. Rig positions, camera, atmosphere,
// focus and narration are sampled from it, including on a reverse seek.
import {track,openingPose,openingShots} from './cinema.js?v=21';
import {followFeature} from './moment.js?v=20';
import {presentation} from './exhibit-motion.js?v=21';
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=(x,a,b)=>{const f=clamp((x-a)/(b-a));return f*f*(3-2*f)};
const mix=(a,b,k)=>a+(b-a)*k;
// Per-shot times in seconds. Camera keys give bearing, elevation, zoom,
// a focal point in fractions of the measured envelope, and the rig sample.
const programs={
 'a-10':{
  title:'From hangar to hover',
  captions:[
    [0,'Hangar','Look behind the cockpit. A closed panel hides the lift fan.'],
    [5,'Sweep','The fan sits forward of the engine, near the middle of the aircraft.'],
    [10,'Cutaway','The illustrated cutaway reveals a shaft linking the engine and lift fan.'],
    [20,'Lift fan','The door opens above the spinning fan. A column of air pushes down.'],
    [25,'Nozzle','Move past the engine to the rear nozzle. Watch it turn downward.'],
    [30,'Hover','Lift from the fan and thrust from the nozzle support the aircraft together.'],
    [40,'Touchdown','Watch the shadow meet the wheels as the aircraft settles onto the illustrated ship deck.'],
    [50,'Inspect','Follow the line from the open fan door to the turned nozzle. Drag to inspect the model.']
  ],
  keys:[
   [0,'',1.36,.075,.83,0,0,0,0],[5,'',.81,.16,1.12,0,.05,0,.052],
   [10,'',.15,.36,1.26,.045,.07,0,.134],[15,'',.01,.21,1.74,-.024,0,0,.254],
   [20,'',.42,.92,2.42,.084,.13,0,.372],[22.6,'',.28,1.26,2.58,.079,.13,0,.455],
   [25,'',-.28,.56,1.68,-.16,0,0,.532],[28,'',-.94,.08,1.97,-.389,-.18,0,.624],
   [30,'',-1.07,.155,1.52,-.272,-.12,0,.653],[35,'',-.46,.18,.986,0,-.065,0,.69],
   [40,'',-.013,.12,.892,0,-.148,0,.755],[45,'',.38,.19,.94,0,-.105,0,.852],
   [48.5,'',.6,.122,1.07,0,-.042,0,.94],[50,'',.68,.114,1.09,0,-.02,0,.962],
   [55,'',.93,.34,1.02,0,.031,0,.993],[60,'',.51,.45,1,0,0,0,1]
  ]
 },
 'a-02':{
  title:'A wing from tip to tip',
  captions:[
   [0,'Hangar','Start at the nose of this estimated outline. The tips stretch to either side.'],
   [7,'Daylight','As the doors part, look for the shallow rise of the cockpit.'],
   [14,'Departure','The wheels draw up. Watch the doors close flush with the skin.'],
   [21,'Climb','Follow the leading edge out to the wingtip. The body blends into the wing.'],
   [29,'Planform','Look straight down at the change in direction along the back edge.'],
   [36,'Split panels','Watch the upper and lower surfaces part near the tip of the wing.'],
   [45,'Bank','As the wing banks, compare the two tips against the horizon.'],
   [53,'Cruise','From behind, the entire profile narrows to a shallow line.']
  ],
  keys:[
   [0,'',1.52,.051,.76,0,.09,0,0],[7,'',1.19,.118,1.22,.14,.05,0,.144],
   [14,'',.64,.154,.94,.04,.02,0,.27],[18,'',.25,-.32,1.42,.042,-.16,.057,.36],
   [22,'',-.235,.13,1,0,0,0,.446],[29,'',-1.15,1.24,.95,0,0,0,.548],
   [33,'',-1.42,1.33,1.04,0,0,0,.6],[38,'',-1.15,.73,1.91,-.281,0,.289,.666],
   [42,'',-.83,.371,2.06,-.325,0,.318,.718],[45,'',-.98,.483,1.49,-.19,0,.185,.771],
   [50,'',-1.38,.63,.873,0,0,0,.852],[55,'',-1.82,.244,.957,0,0,0,.934],
   [60,'',-2.14,.11,.748,0,0,0,1]
  ]
 },
 'l-04':{
  title:'From rotor to propeller',
  captions:[
    [0,'Hover','Look at the two large discs above the wing. The proprotors face up in hover.'],
    [8,'Wingtip','Move out along the wing to the rotor hub.'],
    [15,'Pivot','Find the joint between the front of the rotor assembly and the engine housing.'],
    [23,'Conversion','Keep an eye on the engine housing as the rotor starts to tip forward.'],
    [32,'Halfway','The rotor axis now points between the vertical and the direction of flight.'],
    [39,'Level engines','The engine stays level as the blades turn to face forward.'],
    [46,'Forward flight','From below, watch both discs settle into their new orientation.'],
    [53,'Cruise','The wing carries the aircraft and the proprotors pull it forward.']
  ],
  keys:[
   [0,'',1.45,.136,.77,0,.04,0,0],[8,'',1.07,.47,1.02,0,0,0,.132],
   [15,'',.66,.39,1.82,.152,.223,.23,.225],[20,'',.39,.21,2.03,.172,.186,.24,.31],
   [26,'',.105,.24,1.73,.19,.106,.229,.419],[32,'',-.262,.27,1.41,.207,.065,.21,.531],
   [39,'',-.38,.148,1.82,.253,.016,.233,.67],[43,'',-.14,.073,1.41,.175,.008,.174,.748],
   [47,'',-.52,-.31,.89,0,0,0,.814],[53,'',-1.12,-.11,.97,0,0,0,.921],
   [60,'',-1.43,.27,.716,0,.031,0,1]
  ]
 },
 'x-04':{
  title:'The long glide home',
  captions:[
    [0,'Orbit','The open bay faces space. Above it, the solar array catches the light.'],
    [6,'Stow','Watch the panels fold together and lower into the bay.'],
    [13,'Doors','The doors meet along the centerline, smoothing the top of the spaceplane.'],
    [19,'Reentry','Now look underneath. The dark tiles face the heat of reentry.'],
    [29,'Shield','Follow that protective surface from the nose to the edges of the wings.'],
    [37,'Glide','The short wings carry the vehicle through its final glide.'],
    [45,'Gear','The doors open underneath. The wheels swing into view.'],
    [54,'Touchdown','The landing gear meets the runway, bringing the spaceplane back to Earth.']
  ],
  keys:[
   [0,'',-.91,.364,.74,0,0,0,0],[6,'',-.43,.59,1.56,-.051,.18,0,.076],
   [10,'',-.17,.93,1.85,-.041,.128,0,.129],[14,'',.126,1.062,1.61,-.048,.113,0,.193],
   [18,'',.45,.288,.976,0,0,0,.258],[22,'',.074,-.69,1.05,0,-.107,0,.337],
   [29,'',.44,-1.06,1.36,.079,-.126,0,.463],[34,'',.891,-.42,1.15,.125,-.086,0,.56],
   [38,'',1.16,.148,.82,0,-.041,0,.632],[42,'',.86,.136,.799,0,-.075,0,.685],
   [47,'',.27,.033,1.25,.03,-.215,0,.789],[51,'',-.12,.089,1.12,0,-.126,0,.874],
   [55,'',-.327,.12,.95,0,-.038,0,.942],[60,'',-.53,.24,.87,0,0,0,1]
  ]
 },
 's-05':{
  title:'From the lift to the bow',
  captions:[
   [0,'At sea','From the bow, trace the long lines of the flight deck.'],
   [6,'Deck edge','Watch the lift platform on the side of the carrier.'],
   [13,'Rise','The platform carries an aircraft up to the flight deck.'],
   [19,'Deck level','As the platform reaches the deck, follow the tracks toward the bow.'],
   [25,'Catapult','Find the aircraft on the launch track. Ford uses an electromagnetic launch system.'],
   [33,'Deck run','Follow the aircraft as it gathers speed along the deck.'],
   [42,'Departure','Watch the aircraft clear the bow and climb above the ship.'],
   [51,'Underway','Pull back to see how much of the ship is devoted to the flight deck.']
  ],
  keys:[
   [0,'',1.12,.165,.76,0,0,0,0],[6,'',.79,.24,1.36,.087,-.093,.148,.069],
   [11,'',.39,.32,2.47,.166,-.174,.294,.161],[15,'',.184,.423,2.62,.166,-.121,.294,.242],
   [19,'',.09,.629,1.81,.169,-.096,.212,.321],[23,'',-.165,.847,1.57,.171,-.067,.078,.39],
   [27,'',-.41,.784,2.33,.205,-.062,.063,.458],[33,'',-.38,.59,2.74,.243,-.06,.063,.563],
   [38,'',-.21,.429,2.53,.317,-.058,.063,.654],[42,'',-.14,.36,2.11,.421,-.057,.063,.744],
   [46,'',-.376,.291,1.51,.396,.023,.052,.817],[51,'',-.841,.384,.922,.04,.048,0,.9],
   [60,'',-.27,.178,.747,0,0,0,1]
  ]
 }
};
// Each opening shot introduces a particular feature of that exhibit.
// Use what the model shows, including the limitations of a concept outline.
const firstLook={
 'a-01':['Exhausts','Look at the shape of the two openings at the back of the aircraft.'],
 'a-03':['Profile','What clues does this concept give about the kind of flight it was drawn for?'],
 'a-04':['Nacelles','Count the engine housings under one wing. How many engines fit in each pair?'],
 'a-05':['Nose','Where would you expect to see the canopy on a crewed aircraft?'],
 'a-06':['Airflow','Look for a much smaller rotor than the ones inside the engines.'],
 'a-07':['Refueling','Follow the line behind the tanker to the basket at its end.'],
 'a-08':['Wingtips','Imagine extending the edges of the wing until they meet. Where is the point missing?'],
 'a-09':['Span','How much of the wing would fit above the rest of the aircraft?'],
 'a-11':['Concept','Look for a small pair of surfaces ahead of the main wing in this interpretation.'],
 'a-12':['Tail','Imagine the whole aircraft standing upright. Which end would touch the ground?'],
 'a-13':['Cargo','Follow the long, nearly level section of the aircraft from the side.'],
 'a-14':['Blades','Picture the full circle each rotor traces. Where could the blades go when folded?'],
 'a-15':['Sweep','Trace one wing from root to tip. Does it sweep toward the nose or the tail?'],
 'a-16':['Outline','Look along the length of the model. Which section keeps a constant width?'],
 'a-17':['Wing','Trace the turns in the rear edge of the wing, starting at the tip.'],
 'a-18':['Underside','Look for the boundary where the light upper surface gives way to dark tiles.'],
 'a-19':['Probe','Start at the tip of the narrow probe and trace the profile back toward the cockpit.'],
 'a-20':['Edges','Look along the edges of the wing. Where would you expect a hinged panel?'],
 'a-21':['Span','Compare the width of the central body with the changing span of the wings.'],
 'a-22':['Ridges','Watch how the light catches the lines that run along the body.'],
 'a-23':['Cockpit','Find the canopy high above the nose. What could the pilot see directly ahead?'],
 'x-01':['Carrier','Look beneath the aircraft as well as along its wings.'],
 'x-02':['Curve','Watch the reflection move around the curved side of this schematic model.'],
 'x-03':['Array','Which flat faces stand out against the smaller details above the deck?'],
 's-01':['Pair','Compare the outline of the submarine with the shape of its smaller companion.'],
 's-02':['Hull','Follow the long, smooth curve from the bow toward the upper structure.'],
 's-03':['Midsection','How long does the hull stay almost parallel before it tapers?'],
 's-04':['Mast','Start at the highest point above the deck and work down toward the hull.'],
 's-06':['Bow','Follow the line of the bow down to the water. Which part projects the farthest?'],
 's-07':['Module','Look at the space between the curved ends of the vehicle.'],
 's-08':['Glide','Where would you expect to see wings on a vehicle that moves underwater?'],
 's-09':['Deckhouse','Trace the small structure above the deck. Where would a crew normally stand?'],
 's-10':['Beam','Imagine fitting a walkway and living space inside the narrow hull.'],
 's-11':['Length','Use the height of the sail as a visual reference for the length of this estimated hull.'],
 's-12':['Shore','Look for the place where a load could move from the ship to land.'],
 's-13':['Sway','Watch the ends of the instrument as it sways around its suspension point.'],
 's-14':['Center','Find the break in the outline near the middle of the hull.'],
 's-15':['Hangar','Where does the open flight deck meet the enclosed part of the ship?'],
 'l-01':['Taper','Look along the profile for the point where the narrow end begins to widen.'],
 'l-02':['Tracks','Trace the continuous loop that carries the vehicle over the ground.'],
 'l-03':['Transport','Compare the height of the cab with the length of the complete vehicle.'],
 'l-05':['Wheels','Start at the cab and follow the row of wheels toward the rear.'],
 'l-06':['Arms','How much wider does the outline become when the arms spread out?'],
 'l-07':['Shape','Keep the outline of this one object in mind as the viewing angle changes.'],
 'l-08':['Profile','Look for the break in the contour between the upper and lower sections.'],
 'l-09':['Turret','Compare the shape above the hull with the enclosed space below it.'],
 'l-10':['Chassis','Look at the front of the vehicle. Where would a driver usually sit?'],
 'l-11':['Supports','Follow the platform down to the points where it meets the ground.'],
 'l-12':['Rims','What can you see through the sides of these wheels?'],
 'n-01':['Sections','Follow the visible joins along the body of this illustrated model.'],
 'n-02':['Cylinder','How does the width of the curved body appear to change as it turns?'],
 'e-01':['Wing','Compare the narrow shape of the body with the span of the wing.'],
 'e-02':['Optics','Find the small head carried above the rest of the structure.'],
 'e-03':['Display','Look at the transparent surface in front of the eyes.'],
 'e-04':['Panel','Compare the broad face of the array with its narrow side.'],
 'i-01':['Lineup','Keep the length of this silhouette in mind for the original side-by-side view.'],
 'i-02':['Concept','Which surfaces in this interpretation catch the light as the viewing angle changes?'],
 'r-01':['Outline','Trace the wing all the way around. Where would a separate tail fit?'],
 'r-05':['Wing root','Find the sections where the leading edges meet the body of the aircraft.'],
 'r-06':['Sensor','Watch the head above the main body as the model turns.'],
 'r-07':['Concept','Look for a distinct boundary between the body and wing in this proposed outline.'],
 'r-08':['Outline','Which contours stand out most clearly when the illustrated sections draw apart?'],
 'r-09':['Span','Compare the distance between the tips with the length of the body.'],
 'r-10':['Engine','Trace the raised contour along the upper side of the model.'],
 'c-01':['Delta','Count the changes in direction along the leading edge of one wing.'],
 'c-02':['Islands','How many distinct structures rise above the open flight deck?'],
 'c-03':['Tail','Look at the line joining the two upright surfaces at the rear.'],
 'c-04':['Profile','Follow the transition from a round section to the flatter shape at one end.'],
 'c-05':['Wingtips','Look at the outer ends of the wings. Which edges move with the tips?'],
 'c-06':['Bow','Follow the long lines on the deck toward the front of the ship.'],
 'c-07':['Wing','Watch where the trailing edge changes direction each time it reaches a point.'],
 'c-08':['Legs','Which parts of each leg stay close to the body as the joints bend?'],
 'c-09':['Span','Compare the distance between the tips with the length of the fuselage.'],
 'c-10':['Hull','Where does the long curve of this illustrated hull change?'],
 'c-11':['Wing','Trace the edge of the wing from one tip to the other without leaving the outline.'],
 'c-12':['Stern','Follow the hull as it narrows toward the surfaces at the rear.'],
 'ir-01':['Wheels','Count the wheels on one side, then compare their spacing with their diameter.'],
 'p-01':['Deck','Look for the different shapes of the equipment carried above deck.'],
 'p-02':['Carrier','How much of the vehicle is taken up by the cab and how much by its load?'],
 'p-03':['Optics','Look closely at the smaller housings on the roof of the shelter.'],
 'p-04':['Dome','Find the rounded surface above the flat sides of the structure.'],
 'p-05':['Nose','Look at the upper contour where the cockpit might be on a crewed aircraft.'],
 'p-06':['Canards','Find the smaller pair of surfaces between the nose and the main wing.'],
 'p-07':['Tail','Trace each sloping surface outward from the rear of the aircraft.'],
 'p-08':['Notch','Follow one leading edge. What interrupts the smooth sweep of the wing?'],
 'p-09':['Axles','Compare the spacing of the three wheels along one side.'],
 'p-10':['Cargo','Look at the space between the top of the chassis and the load it can carry.'],
 'p-11':['Nose','Follow the curved nose back to the seam that outlines the front cover.'],
 'p-12':['Chassis','Compare the top of the track with the height of the body above it.'],
 'p-13':['Bow','Look for a small opening through the curved side of the bow.'],
 'p-14':['Delta','Where is the widest part of the wing in this concept?'],
 'p-15':['Canards','Look for the gap between each forward surface and the main wing.'],
 'p-16':['Plan view','Trace the outline from the nose to one wingtip and back to the tail.'],
 'p-17':['Fins','Compare the space between the bases of the two fins with the space between their tips.'],
 'p-18':['Deck','Follow the long, straight markings in this proposed deck layout. How many separate tracks can you see?'],
 'p-19':['Stern','Look past the long body of the hull toward the diagonal surfaces at the back.'],
 'p-20':['Stern','Follow the sloping surfaces where the hull narrows. What letter do they form?'],
 'p-21':['Stern','Find the upright surface at the rear and compare it with the horizontal pair.'],
 'p-22':['Sections','Follow the joins between sections of the concept model as the parts move apart.'],
 'p-23':['Intake','Watch the light move along the lip of the illustrated opening.'],
 'p-24':['Bow','Look for the outline of a large opening near the front of the hull.'],
 'p-25':['Stern','Compare the lines of the tail with the long axis of the hull.'],
 'p-26':['Stern','Trace one diagonal across the end of the hull, then the other.'],
 'p-27':['Shroud','Find the circular housing at the narrow end of the hull.'],
 'p-28':['Intake','Trace the change in the contour around the opening in this illustration.'],
 'p-29':['Tower','Compare the different flat faces that rise above the deck in one tower.'],
 'p-30':['Hangar','Look for the transition from the open deck to the enclosed space at the stern.'],
 'p-31':['Pod','Follow the outline of the small pod alongside the body of the model.'],
 'p-32':['Fold','Look for a joint partway along each wing, between the body and the tip.']
};
function projection(pose,extent,width,height){
 const [l,h,s]=extent,{az,alt}=pose;
 const a=Math.sin(az),b=Math.cos(az),c=Math.sin(alt),d=Math.cos(alt);
 const abs=x=>Math.hypot(x,.037);
 const W=abs(b)*l+abs(a)*s,H=abs(c)*(abs(a)*l+abs(b)*s)+d*h;
 const f=Math.min(.868*width/W,.784*height/H)*pose.zoom;
 return (u,v,z)=>[-f*(b*u*l-a*z*s)/width,f*(d*v*h-c*(a*u*l+b*z*s))/height]
}
export function program(id,entry,base){
 const custom=programs[id],study=presentation(id);
 const marks=openingShots(id,base.shots)||base.shots;
 const captions=custom?.captions||[
   [0,...(firstLook[id]||['Arrival',entry.title+'.'])],
   [10,firstLook[id]?.[0]==='Profile'?'Silhouette':'Profile',entry.lines[0]],
   [26,study==='Surface study'?'Contour':'Detail',entry.lines[1]],
   [46,'Return',study==='Surface study'?'As the model turns, compare the two sides of the outline.':study==='Exploded view'?'The illustrated sections come back together. Compare the edges as they meet.':'Compare this view with the starting shape. Pause at any point to inspect the model.']
 ];
 const rig=t=>custom?clamp(track(custom.keys,60*t)(8)):clamp(t);
 const toFilm=target=>{
   if(!custom||target<=0||target>=1)return clamp(target);
   let a=0,b=1;
   for(let i=0;i<23;i++){const m=(a+b)*.5;if(rig(m)<target)a=m;else b=m}
   return (a+b)*.5
 };
 function sample(t,zone,extent,width,height,wide=false,reduced=false){
   const sec=t*60,clock=rig(t),time=reduced?.52:t;
   const u=60*time,w=width||700,h=height||450;
   let pose,close=false;
   if(custom){
     const read=track(custom.keys,u);
     const factor=.72+.28*Math.min(1,1.6*Math.min(w/h,h/w));
     const zoom=wide||reduced?Math.min(.95,read(4)):read(4)<=1?read(4):mix(1,read(4),factor);
     pose={az:read(2),alt:read(3),zoom,panX:0,panY:0};
     if(!wide&&!reduced){
       [pose.panX,pose.panY]=projection(pose,extent,w,h)(read(5),read(6),read(7));
       close=zoom>1.02||Math.abs(pose.panX)>.025||Math.abs(pose.panY)>.025
     }
   }else{
     const blend=ease(time,.114,.39)-ease(time,.67,.92);
     const original=base.at(time,true),sweep=openingPose(id,time,original,marks);
     // Follow the actual feature on its own side of the mesh. The tour
     // starts and ends wide enough to see the full outline.
     const aim=wide||reduced||study?original:followFeature(id,time,original,zone,extent,w,h);
     const k=wide||reduced?0:blend;
     pose={};
     for(const key of ['az','alt','zoom','panX','panY'])pose[key]=mix(sweep[key],aim[key],k);
     close=k>.05&&!study
   }
   const focusDepth=reduced?0:clamp((pose.zoom-.84)*.58);
   const peel=id==='a-10'?(.81*(ease(sec,10,13.2)-ease(sec,16.3,20.5))):0;
   return {pose,clock,sec,focusDepth,close,peel}
 }
 return {captions,title:custom?.title||entry.title,rig,toFilm,sample,shots:[...captions.map(([sec,label])=>[sec/60,label]),[1,'End']]}
}
