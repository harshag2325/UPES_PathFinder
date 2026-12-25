const icons={
 arrow:'M6 18 18 6M6 6h12v12',
 reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
 swap:'M7 21V3L3 7M17 3v18l4-4',
 walk:'M14 4a1.5 1.5 0 1 0 0-3 1.5 1.5 0 1 0 0 3M5 12l2-4 5-1 3 5h4M12 7l-2 7 5 3 1 5M10 14l-2 5-4 3',
 car:'M4 11l2-6h12l2 6M3 11h18v7H3zM5 18v2m14-2v2M6 14h1m10 0h1',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 rain:'M6 15a4 4 0 0 1 0-8 6 6 0 0 1 11.5 1A3.5 3.5 0 0 1 18 15H6M8 18l-1 3m6-3-1 3m6-3-1 3',
 route:'M6 19h11a3.5 3.5 0 0 0 0-7H7a3.5 3.5 0 0 1 0-7h10M15 2l3 3-3 3M6 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 expand:'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',
 fit:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5M12 10v4m-2-2h4'
};
for (const el of document.querySelectorAll('[data-icon]')) {
  el.setAttribute('aria-hidden','true');
  el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[el.dataset.icon]+'"/></svg>';
}
const routeButton=$('focus').innerHTML;
const from=$('from'),to=$('to'),picker=document.querySelector('.picker');
const walk=document.querySelector('[value=walk]'),dry=document.querySelector('[value=dry]');
const namedIds=Object.keys(places).map(Number).sort((a,b)=>places[a].localeCompare(places[b],'en',{numeric:true}));
const otherIds=points.flatMap((p,n)=>p && !places[n] && edges.some(([a,b])=>a===n||b===n)?[n]:[]);
for(const field of [from,to]){
  for(const [name,ids] of [['Campus locations',namedIds],['Other map nodes',otherIds]]){
    const group=document.createElement('optgroup');
    group.label=name;
    for(const n of ids)group.append(new Option(places[n] ? places[n]+' · '+n : labelOf(n),n));
    field.append(group);
  }
}
const hours=h=>(h%12||12)+':00 '+(h<12?'AM':'PM');
function update(){
  const a=+from.value,b=+to.value,h=+$('hour').value;
  $('startID').value=a;
  $('endID').value=b;
  $('invalid').textContent='';
  const mode=modeFor(!walk.checked,!dry.checked,h);
  const answer=route(a,b,mode);
  const wasFocused=showingRoute;
  picker.hidden=true;
  $('weather').hidden=!walk.checked;
  $('schedule').hidden=!walk.checked||!dry.checked;
  $('time').textContent=hours(h);
  $('hour').setAttribute('aria-valuetext',hours(h));
  draw(answer?.path);
  if(wasFocused && answer && a!==b)focusPath();else if(!$('ids').checked)fit();
  const status=$('status'),action=$('focus');
  $('steps').hidden=!answer||a===b;
  action.hidden=a===b;
  $('via').replaceChildren();
  $('path').textContent='';
  if(!answer){
    const canWalk=!walk.checked && route(a,b,modeFor(false,!dry.checked,h));
    status.textContent=canWalk?'No connected driving route. A walking route is available.':'No route connects these points with these settings. Try another location or mode.';
    action.hidden=!canWalk;
    if(canWalk){
      action.textContent='Switch to walking';
      action.onclick=()=>{walk.checked=true;update();};
    }
    return;
  }
  if(a===b){status.textContent='You’re already at your destination. Choose a different endpoint.';return;}
  const {distance,path}=answer;
  const length=document.createElement('strong');
  length.textContent=distance+' m';
  status.replaceChildren(length,walk.checked?'≈ '+Math.ceil(distance/75)+' min walk':'Driving route');
  action.innerHTML=routeButton;
  action.onclick=showRoute;
  for(const n of path){
    if(n!==a && n!==b && !places[n])continue;
    const row=document.createElement('li');
    row.textContent=labelOf(n);
    $('via').append(row);
  }
  $('path').textContent='Nodes · '+path.join(' → ')+(walk.checked?' · Walking time assumes 75 m/min.':'');
}
function pick(id){
  if(![...from.options].some(o=>o.value===String(id)))return;
  $('picked').textContent=labelOf(id);
  picker.hidden=false;
  $('origin').onclick=()=>{from.value=id;update();};
  $('dest').onclick=()=>{to.value=id;update();};
}
$('close').onclick=()=>picker.hidden=true;
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(!picker.hidden)picker.hidden=true;
  else if(!$('key').hidden)$('layers').click();
  else expand(false);
});
$('swap').onclick=()=>{[from.value,to.value]=[to.value,from.value];update();};
document.querySelectorAll('.preferences input,#hour,.planner select').forEach(el=>el.addEventListener('input',update));
function showRoute(){
  if (!currentPath.length) update();
  focusPath();
  if(innerWidth<=800)$('map').scrollIntoView({block:'start'});
}
function reset(){
  from.value=0;to.value=190;
  walk.checked=dry.checked=true;
  $('hour').value=8;
  $('steps').open=$('manual').open=false;
  $('ids').checked=true;
  $('ids').onchange();
  if(!$('key').hidden)$('layers').click();
  fit();update();
  // Open with the full campus unobstructed until a route is requested.
  draw(null);
  $('steps').hidden=true;
  $('status').textContent='Choose two places or select points on the map.';
  $('focus').onclick=showRoute;
}
$('reset').onclick=reset;
reset();
$('numbers').onsubmit=event=>{
  event.preventDefault();
  const a=$('startID').valueAsNumber,b=$('endID').valueAsNumber;
  for (const id of [a,b]) {
    if(![...from.options].some(o=>Number(o.value)===id)){
      $('invalid').textContent='Node '+id+' has no mapped connections. Choose a numbered point from Layers.';
      return;
    }
  }
  from.value=a;
  to.value=b;
  update();
};
