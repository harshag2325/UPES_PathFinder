// Run with node tests/routes.cjs. No dependencies.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const assert=require('node:assert/strict');
const source=['campus.js','router.js'].map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')).join('\n');
const {points,edges,route,modeFor}=vm.runInThisContext(source+'\n;({points,edges,route,modeFor})');
assert.equal(modeFor(true,true,8),1);
assert.equal(modeFor(false,true,8),2);
for(let i=0;i<24;i++)assert.equal(modeFor(false,false,i),i>=8&&i<=10?8:4);
assert.equal(route(1,12,2).distance,182);
assert.equal(route(1,12,4).distance,161);
assert.equal(route(1,12,8).distance,296);
assert.equal(route(1,12,1),null);
assert.equal(route(0,239,4),null);
let checks=0;
for(const mode of [1,2,4,8]){
  const nodes=points.flatMap((p,i)=>p?[i]:[]);
  const matrix=points.map((_,i)=>points.map((_,j)=>i===j?0:Infinity));
  for(const [i,j,w,m] of edges)if(m&mode)matrix[i][j]=matrix[j][i]=w;
  const direct=matrix.map(row=>row.slice());
  // Independent Floyd–Warshall reference for every mapped endpoint pair.
  for(const k of nodes)for(const i of nodes){
    if(matrix[i][k]===Infinity)continue;
    for(const j of nodes)matrix[i][j]=Math.min(matrix[i][j],matrix[i][k]+matrix[k][j]);
  }
  for(const i of nodes)for(const j of nodes){
    const actual=route(i,j,mode);
    assert.equal(actual?.distance??Infinity,matrix[i][j]);
    if(actual){
      assert.equal(actual.path[0],i);
      assert.equal(actual.path.at(-1),j);
      assert.equal(actual.path.slice(1).reduce((s,n,k)=>s+direct[actual.path[k]][n],0),actual.distance);
    }
    checks++;
  }
}
console.log(checks,'route comparisons passed');
