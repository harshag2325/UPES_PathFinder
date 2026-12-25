const $ = id => document.getElementById(id);
const svg = $('canvas');
const palette = [
  ['Academic buildings','#dae8fc'],['Hostels','#fff2cc'],
  ['Sports & grounds','#d5e8d4'],['Cafés','#bac8d3'],
  ['Services & food courts','#f8cecc'],['Shared spaces','#b0e3e6']
];
const alias = {'Ground':128,'Laboratory Block':153,'Boys Hostel 1':157,'Girls Hostel 1':137,'7th Block':94,'8th Block':94,'GYM':11};
const named = new Map(Object.entries(places).map(([id,title])=>[title,+id]));
const labelOf = n => places[n] || 'Node '+n;
function shape(parent,tag,attributes={},label='') {
  const el=document.createElementNS(svg.namespaceURI,tag);
  for (const [k,v] of Object.entries(attributes)) el.setAttribute(k,v);
  if(label) el.textContent=label;
  parent.append(el);
  return el;
}
for(const [label,fill] of palette) {
  const row=document.createElement('div');
  const dot=document.createElement('b');
  dot.style.background=fill;
  row.append(dot,label);
  $('legend').append(row);
}
// Preserve bends and boundaries from the campus drawing.
roadPaths.forEach((d,index)=>shape(svg,'path',{
  d,stroke:index?'#555':'#818783','stroke-width':index?1.55:1,
  'vector-effect':'non-scaling-stroke','stroke-dasharray':index?'5 4':'none',
  'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'
}));
const labels=shape(svg,'g');
const compact=shape(svg,'g',{display:'none'});
const sites=shape(svg,'g');
svg.append(labels,compact);
for(const [x,y,w,h,title,fill,stroke,ellipse,rounded] of buildings) {
  const ink='#212b2b';
  const id=named.get(title) ?? alias[title];
  const group=shape(sites,'g',id==null?{}:{class:'place','data-point':id});
  shape(group,'title',{},id==null?title:'Select '+labelOf(id));
  const outline={fill,stroke,'stroke-width':1.4};
  if(ellipse)shape(group,'ellipse',{cx:x+w/2,cy:y+h/2,rx:w/2,ry:h/2,...outline});
  else shape(group,'rect',{x,y,width:w,height:h,rx:rounded?11:0,...outline});
  if(!title) continue;
  const short={'Ground':'Ground','Library':'Library','1st Block':'Block 1','11th Block':'Block 11','Food Court 1':'Food','Fire Station':'Fire Stn','Girls Hostel 2':'Hostels','Boys Hostel 1':'Hostel','MAC':'MAC','Main Gate':'Gate','Laboratory Block':'Lab','10th Block':'Block 10','Team Orange':'Team Orange','Gandhi Chowk':'Chowk'};
  if(short[title]){
    shape(compact,'text',{x:x+w/2-(title==='Main Gate'?48:0),y:y+h/2+13,fill:ink,stroke:'#ffffff','stroke-width':8,'paint-order':'stroke','font-size':45},short[title]);
  }
  const vertical=w<66 && h>2*w;
  const width=vertical?h:w, height=vertical?w:h;
  let lines=[title];
  if (title.includes(' ') && title.length*9>width && height>45) {
    const parts=title.split(' ');
    const at=parts.length===2?1:parts.length-1;
    lines=[parts.slice(0,at).join(' '),parts.slice(at).join(' ')];
  }
  const size=Math.min(17,(width-9)/(Math.max(...lines.map(l=>l.length))*.56),height/(lines.length*1.28));
  // Shift text only, keeping the underlying locations fixed.
  const offsets={'Main Gate':[-45,0],'9th Block':[0,-5],'11th Block':[-20,0],
    '10th Block':[0,-21],'Hubble':[0,-12],'Food Court 1':[0,-15],
    '6th Block':[8,0],'Temple':[9,0],'Frisco':[0,-7],'2nd Block':[-10,-10]};
  const [dx,dy]=offsets[title] || [0,0];
  const cx=x+w/2+dx,cy=y+h/2+dy;
  lines.forEach((line,i)=>shape(labels,'text',{x:cx,y:cy+(i-(lines.length-1)/2)*size*1.07,
    'dominant-baseline':'central',fill:ink,'font-size':size,
    transform:vertical?'rotate(-90 '+cx+' '+cy+')':''},line));
}
const nodeLayer=shape(svg,'g',{display:'none'});
const routeLayer=shape(svg,'g',{'pointer-events':'none'});
const pins=shape(svg,'g',{'pointer-events':'none'});
let currentPath=[],showingRoute=false;
let cx=915,cy=708,zoom=1,base=1,width=1,height=1;
function render(){
  const z=base*zoom;
  const overview=z<.34;
  nodeLayer.classList.toggle('dots',overview);
  if (overview !== (compact.getAttribute('display')==='inline')) {
    compact.setAttribute('display',overview?'inline':'none');
    labels.setAttribute('display',overview?'none':'inline');
  }
  svg.classList.toggle('overview',zoom===1);

  svg.setAttribute('viewBox',[cx-width/(2*z),cy-height/(2*z),width/z,height/z].join(' '));
  $('level').textContent=Math.round(zoom*100)+'%';
  pins.querySelectorAll('g').forEach(pin=>{
    pin.setAttribute('transform','translate('+points[pin.dataset.id]+') scale('+((width < 550 ? 0.8 : 1)/z)+')');
  });
}
function draw(path){
  currentPath=path || [];
  routeLayer.replaceChildren();
  pins.replaceChildren();
  if(!currentPath.length)return;
  const coords=currentPath.map(n=>points[n]).join(' ');
  if(currentPath.length>1){
    for(const [stroke,weight] of [['#fff',10],['#129656',5]]){
      shape(routeLayer,'polyline',{points:coords,fill:'none',stroke,'stroke-width':weight,
        'stroke-linejoin':'round','stroke-linecap':'round','vector-effect':'non-scaling-stroke',
        pathLength:1,'stroke-dasharray':'1 1',class:'trace'});
    }
  }
  const ends=currentPath.length===1?[path[0]]:[path[0],path[path.length-1]];
  ends.forEach((id,i)=>{
    const group=shape(pins,'g',{'data-id':id});
    shape(group,'path',{d:'M0 0C-3 -5 -15 -13 -15 -24a15 15 0 1 1 30 0C15 -13 3 -5 0 0Z',fill:i?'#b23d20':'#305deb',stroke:'white','stroke-width':2});
    shape(group,'text',{y:-19,fill:'white','font-size':14},i?'B':'A');
  });
  render();
}
function fit(){
  cx=915;cy=706;zoom=1;showingRoute=false;render();
}
function focusPath(){
  if(!currentPath.length)return fit();
  const xs=currentPath.map(n=>points[n][0]),ys=currentPath.map(n=>points[n][1]);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
  zoom=Math.min(9,Math.max(1,Math.min((width-140)/Math.max(10,right-left),(height-145)/Math.max(10,bottom-top))/base));
  cx=(left+right)/2+14/(zoom*base);
  cy=(top+bottom)/2-16/(zoom*base);
  showingRoute=true;render();
}
new ResizeObserver(()=>{
  width=svg.clientWidth;height=svg.clientHeight;
  base=Math.min((width-38)/1810,(height-90)/1410);
  if(showingRoute)focusPath();else if(zoom===1)fit();else render();
}).observe(svg);
function adjust(factor,x=width/2,y=height/2,dx=0,dy=0){
  showingRoute=false;
  const old=zoom;
  zoom=Math.min(12,Math.max(1,zoom*factor));
  if(zoom===1 && factor<1)return fit();
  cx+=(x-width/2)/base*(1/old-1/zoom)-dx/(zoom*base);
  cy+=(y-height/2)/base*(1/old-1/zoom)-dy/(zoom*base);
  cx=Math.min(1810,Math.max(0,cx));
  cy=Math.min(1410,Math.max(0,cy));
  render();
}
$('fit').onclick=fit;
$('plus').onclick=()=>adjust(1.4);
$('minus').onclick=()=>adjust(1/1.4);
function expand(on){
  $('map').classList.toggle('expanded',on);
  $('expand').title=on?'Exit expanded map':'Expand map';
  $('expand').setAttribute('aria-label',$('expand').title);
  document.body.style.overflow=on?'hidden':'';
  document.querySelector('.planner').inert=on;
  document.querySelector('header').inert=on;
}
$('expand').onclick=()=>expand(!$('map').classList.contains('expanded'));
$('layers').onclick=()=>{
  $('key').hidden=!$('key').hidden;
  $('layers').setAttribute('aria-expanded',String(!$('key').hidden));
};
$('ids').onchange=event=>{
  if($('ids').checked && !nodeLayer.childElementCount){
    points.forEach((point,id)=>{
      if(!point)return;
      const active=edges.some(([a,b])=>a===id||b===id);
      const g=shape(nodeLayer,'g',{transform:'translate('+point+')',...(active?{'data-point':id,cursor:'pointer'}:{'pointer-events':'none'})});
      shape(g,'title',{},labelOf(id)+(active?'':' · Not connected'));
      shape(g,'circle',{r:10.5,fill:'#ffffffed',stroke:'#555','stroke-width':1.2});
      shape(g,'text',{y:4,'font-size':id>99?10:12},String(id));
    });
  }
  nodeLayer.setAttribute('display',$('ids').checked?'inline':'none');
  if(event && $('ids').checked && base*zoom<.85)adjust(.85/(base*zoom));
};
svg.addEventListener('wheel',e=>{
  if(innerWidth<=800 && !$('map').classList.contains('expanded') && !e.ctrlKey)return;
  e.preventDefault();
  const box=svg.getBoundingClientRect();
  adjust(Math.exp(-Math.sign(e.deltaY)*.14),e.clientX-box.left,e.clientY-box.top);
},{passive:false});
svg.onkeydown=e=>{
  const shifts={ArrowUp:[0,65],ArrowDown:[0,-65],ArrowLeft:[65,0],ArrowRight:[-65,0]};
  if(shifts[e.key]){
    e.preventDefault();
    adjust(1,width/2,height/2,...shifts[e.key]);
  } else if(['+','=','-'].includes(e.key))adjust(e.key==='-'?1/1.4:1.4);
};
const pointers=new Map();
let pressed=null;
function gesture(){
  const [a,b]=pointers.values();
  if(!b)return [a.x,a.y,1];
  return [(a.x+b.x)/2,(a.y+b.y)/2,Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))];
}
svg.ondblclick=e=>{
  if(e.target.closest('[data-point]'))return;
  const box=svg.getBoundingClientRect();
  adjust(1.8,e.clientX-box.left,e.clientY-box.top);
};
svg.onpointerdown=e=>{
  if(e.button!==0)return;
  svg.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,e);
  pressed=pointers.size===1?{id:e.target.closest('[data-point]')?.dataset.point,x:e.x,y:e.y}:null;
  if(!$('key').hidden)$('layers').click();
  document.querySelector('.picker').hidden=true;
};
svg.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  if(pressed && Math.hypot(e.x-pressed.x,e.y-pressed.y)<5)return;
  pressed=null;
  const [x,y,d]=gesture();
  pointers.set(e.pointerId,e);
  const [nx,ny,nd]=gesture(),box=svg.getBoundingClientRect();
  adjust(nd/d,x-box.left,y-box.top,nx-x,ny-y);
};
svg.onpointerup=e=>{
  pointers.delete(e.pointerId);
  if(pressed?.id!=null)pick(+pressed.id);
  pressed=null;
};
svg.onpointercancel=e=>{pointers.delete(e.pointerId);pressed=null;};
