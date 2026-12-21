import assert from "node:assert/strict";
import {meta} from "./progressao.mjs";
const base={start:20000,logs:{},tests:{0:[10,12,15,30]},rest:[0,3]};
for(const d of [0,21,49]){
  const plan={...base,levels:{[d]:{level:1,target:2}}};
  for(let i=0;i<4;i++) assert.equal(meta(plan,d,i),meta(base,d,i)+(i===2&&d===0?1:0));
}
const hard={...base,logs:{0:{rate:["Muito difícil"]}}};
assert.equal(meta({...hard,levels:{1:{level:1,target:-1}}},1,0),meta(hard,1,0));
