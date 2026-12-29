// The museum groups exterior geometry by position. Labels describe the area
// being isolated. The original five detailed assemblies have their own names.
const layouts={
 aircraft:['Airframe','Upper fuselage','Port wing area','Starboard wing area','Aft section','Underside','Nose section'],
 wing:['Center body','Upper skin','Port wing','Starboard wing','Trailing edge','Lower skin','Leading edge'],
 rotor:['Fuselage','Wing center','Port wing and rotor area','Starboard wing and rotor area','Tail section','Lower fuselage','Flight deck area'],
 ship:['Hull and deck','Superstructure','Port deck edge','Starboard deck edge','Stern','Lower hull','Bow'],
 carrier:['Hull and flight deck','Island area','Port deck edge','Starboard deck edge','Aft deck','Lower hull','Forward deck'],
 sub:['Hull outline','Upper hull','Port surfaces','Starboard surfaces','Stern','Lower hull','Bow'],
 uuv:['Hull shell','Top fittings','Port surfaces','Starboard surfaces','Rear fairing','Lower hull','Forebody'],
 chassis:['Chassis','Upper body','Left side','Right side','Rear frame','Undercarriage','Front frame'],
 wheels:['Chassis','Upper platform','Left wheel area','Right wheel area','Rear frame','Undercarriage','Front frame'],
 tracks:['Chassis','Upper body','Left track area','Right track area','Rear hull','Lower hull','Front hull'],
 profile:['Body outline','Upper contour','Port profile','Starboard profile','Base section','Lower contour','Forward section'],
 equipment:['Housing','Top assembly','Left face','Right face','Rear cover','Support base','Front face']
};
const groups={
 rotor:'l-04 a-14',
 carrier:'s-05 c-02 c-06 p-18',
 aircraft:'a-03 a-04 a-05 a-06 a-07 a-11 a-12 a-13 a-15 a-17 a-18 a-19 a-20 a-23 x-01 l-06 r-05 r-10 c-03 c-05 p-05 p-06 p-32 p-07 p-11 p-14 p-15 p-16',
 wing:'a-08 r-01 r-07 c-01 c-07 c-09 c-11 p-08 s-08',
 ship:'s-04 s-06 s-09 s-10 s-12 s-15 x-03 p-01 p-29 p-30',
 sub:'s-01 s-02 s-03 s-11 c-12 p-20 p-21 p-19 p-24 p-25 p-26 p-27',
 uuv:'s-07 c-10 p-13 s-14',
 chassis:'l-10 e-04 c-08',
 wheels:'l-03 l-05 l-12 p-02 p-10 p-09 ir-01',
 tracks:'l-02 l-09 r-06 p-12',
 profile:'a-09 a-16 x-02 n-01 n-02 l-01 l-07 l-08 e-01 a-21 a-22 r-08 r-09 c-04 p-23 p-22 p-31 p-28',
 equipment:'s-13 l-11 e-02 e-03 i-01 i-02 p-03 p-04'
};
const areas={
 'l-04':{2:'Port proprotor area',3:'Starboard proprotor area'},
 's-05':{1:'Carrier island',6:'Forward flight deck'},
 'a-03':{0:'Blended airframe'},
 'a-04':{2:'Port wing and engine area',3:'Starboard wing and engine area'},
 'a-05':{6:'Uncrewed nose section'},
 'a-06':{5:'Underside and pod area'},
 'a-07':{4:'Aft refueling area'},
 'a-08':{0:'Cropped delta body'},
 'a-09':{2:'Port wing area',3:'Starboard wing area'},
 'a-11':{6:'Concept forebody'},
 'a-12':{4:'Tail landing area'},
 'a-13':{4:'Aft cargo opening'},
 'a-14':{2:'Port folding rotor area',3:'Starboard folding rotor area'},
 'a-15':{2:'Port swept wing',3:'Starboard swept wing'},
 'a-16':{0:'Long body profile'},
 'a-17':{0:'Lambda wing outline'},
 'a-18':{6:'Test vehicle forebody'},
 'a-19':{6:'Nose and probe area'},
 'a-20':{2:'Port planform',3:'Starboard planform'},
 'a-21':{2:'Port folding surface',3:'Starboard folding surface'},
 'a-22':{0:'Ribbed outer profile'},
 'a-23':{1:'Raised canopy area',6:'Elongated nose'},
 's-01':{1:'Sail area'},'s-02':{1:'Sail and upper casing'},'s-03':{0:'Extended middle hull'},
 's-04':{1:'Integrated mast area'},'s-06':{6:'Inverted bow'},
 's-07':{0:'Modular hull'},'s-08':{0:'Glider body'},
 's-09':{1:'Uncrewed deckhouse'},'s-10':{0:'Uncrewed vessel hull'},
 's-11':{0:'Concept hull outline'},'s-12':{6:'Landing bow'},
 's-13':{0:'Sensor housing',5:'Seabed support'},
 's-14':{0:'Configurable center hull'},'s-15':{4:'Hangar and aft deck'},
 'x-01':{0:'Launch aircraft body'},'x-02':{0:'Illustrated outer profile'},'x-03':{1:'Panel and mast area'},
 'n-01':{0:'Illustrated body sections'},'n-02':{0:'Cylindrical exterior'},
 'l-01':{0:'Flight body profile'},'l-02':{5:'Tracked underbody'},'l-03':{0:'Tractor and trailer'},
 'l-05':{0:'Carrier chassis'},'l-06':{2:'Port folding arm',3:'Starboard folding arm'},
 'l-07':{0:'Single body outline'},'l-08':{6:'Tapered upper stage'},
 'l-09':{1:'Turret area'},'l-10':{6:'Low front platform'},'l-11':{5:'Four-point support'},
 'l-12':{2:'Left airless wheels',3:'Right airless wheels'},
 'e-01':{0:'Body and wing area'},'e-02':{0:'Tower shaft',1:'Sensor head',5:'Tower base'},
 'e-03':{0:'Eyewear frame',1:'Brow',2:'Left temple',3:'Right temple',4:'Rear frame',5:'Lower rim',6:'Display area'},
 'e-04':{0:'Trailer frame',1:'Flat array area'},'i-01':{0:'Main casing',5:'Lower profile'},'i-02':{0:'Concept body',5:'Lower outline'},
 'r-01':{4:'Tailless trailing edge'},'r-05':{2:'Port wing root area',3:'Starboard wing root area'},
 'r-06':{1:'Sensor mast area'},'r-07':{0:'Proposed center body'},'r-08':{0:'Estimated body outline'},
 'r-09':{2:'Port wing area',3:'Starboard wing area'},'r-10':{1:'Upper engine area'},
 'c-01':{0:'Double delta planform'},'c-02':{1:'Twin island area'},'c-03':{4:'H-tail area'},
 'c-04':{6:'Glider outline'},'c-05':{2:'Port wingtip area',3:'Starboard wingtip area'},'c-06':{6:'Flat forward deck'},
 'c-07':{4:'Sawtooth trailing edge'},'c-08':{2:'Left legs',3:'Right legs',5:'Underside and feet'},
 'c-09':{2:'Port outer span',3:'Starboard outer span'},'c-10':{0:'Proposed hull sections'},
 'c-11':{0:'Continuous wing outline'},'c-12':{4:'Tapered stern'},
 'p-01':{0:'Trials ship hull'},'p-02':{0:'Truck frame'},'p-03':{0:'Shelter walls',1:'Roof area'},
 'p-04':{1:'Optical dome area'},'p-05':{6:'Uncrewed forebody'},'p-06':{6:'Foreplane area'},
 'p-07':{4:'V-tail area'},'p-08':{4:'Notched trailing edge'},'p-09':{0:'Six-wheel chassis'},
 'p-10':{1:'Cargo platform'},'p-11':{6:'Nose fairing'},'p-12':{0:'Low tracked chassis'},
 'p-13':{6:'Bow tunnel area'},'p-14':{0:'Broad delta concept'},'p-15':{6:'Canard area'},
 'p-16':{0:'Diamond planform'},'p-18':{0:'Angled flight deck'},'p-19':{4:'Diagonal stern surfaces'},
 'p-20':{4:'X-shaped stern'},'p-21':{4:'Cross-shaped stern'},'p-22':{0:'Illustrated layers'},
 'p-23':{5:'Proposed lower intake'},'p-24':{6:'Bow opening area'},'p-25':{4:'Cross-shaped stern'},
 'p-26':{4:'X-shaped stern'},'p-27':{4:'Covered propulsor area'},'p-28':{5:'Illustrated intake area'},
 'p-29':{1:'Sensor tower area'},'p-30':{4:'Aft working deck'},'p-31':{1:'Upper pod area'},
 'p-32':{2:'Port folding wingtip',3:'Starboard folding wingtip'},'ir-01':{0:'Eight-wheel chassis'}
};
const names=new Map();
for(const [group,keys] of Object.entries(groups)){
 for(const key of keys.split(' '))names.set(key,Object.assign(layouts[group].slice(),areas[key]))
}
export const partNames=id=>names.get(id);
const tips=[
 'Turn the model to compare the full silhouette with the separated layers.',
 'Look down from above to see where this area meets the main body.',
 'Compare the outline with the opposite side. Use the front view to see the span.',
 'Rotate to a front view to compare the shapes on both sides.',
 'Look along the centerline to see how the outline ends.',
 'Turn the model over to see the lower profile in relation to the main body.',
 'Compare this end of the model in side view and from above.'
];
export function partNote(id,part,feature){
 const labels=partNames(id);
 if(!labels||!labels[part])return '';
 const custom=Object.hasOwn(areas[id]||{},part);
 return labels[part]+'. '+(custom&&feature?feature.lines[0]:tips[part])
}
