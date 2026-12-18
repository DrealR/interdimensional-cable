import {test} from 'node:test'
import assert from 'node:assert/strict'
import {aperture} from '../src/lens.mjs'
import {direct} from '../src/director.mjs'
for (const ratio of [.425,.563,.9,1,1.7778,2.4,3.5]) test('glass passes both edges without a cut at ratio '+ratio,()=>{
  let last=aperture(direct(0),ratio)
  assert.ok(last.w<1&&last.h<1)
  for(let tick=1;tick<=12000;tick++){
    const a=aperture(direct(tick),ratio)
    assert.ok(a.w>0 && a.h>0 && a.w<=1 && a.h<=1)
    assert.ok(Math.abs(last.w-a.w)<.023 && Math.abs(last.h-a.h)<.023)
    assert.ok(Math.abs(a.ratio*a.h/(a.w*ratio)-1)<1e-7)
    if(tick===900)assert.deepEqual([a.w,a.h,a.glass,a.on],[1,1,0,1])
    last=a
  }
})
