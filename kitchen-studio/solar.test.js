import test from 'node:test'
import assert from 'node:assert/strict'
import {solarPosition} from './solar.js'
const at=(month,day,hour)=>solarPosition(new Date(2024,month-1,day,hour))
test('Northern Hemisphere solar noon and seasonal change',()=>{
 for(const [m,d,angle] of [[3,20,55],[6,21,78.44],[12,21,31.56]]){
  const noon=at(m,d,12),am=at(m,d,9),pm=at(m,d,15)
  assert.ok(Math.abs(noon.elevation-angle)<.6)
  assert.equal(noon.azimuth,180)
  assert.ok(am.azimuth<180 && pm.azimuth>180)
  assert.ok(am.direction[0]<0 && pm.direction[0]>0)
  assert.ok(am.elevation<noon.elevation && pm.elevation<noon.elevation)
 }
})
test('South window rejects night and summer light from behind',()=>{
 assert.equal(at(6,21,0).dayLight,0)
 assert.equal(at(6,21,6).beam,0)
 assert.ok(at(6,21,6).elevation>0)
 assert.equal(at(12,21,12).beam,1)
 assert.ok(at(12,21,7).amber>0)
})
test('Stable directions through leap day, twilight and midnight',()=>{
 for(const date of [new Date(2024,1,29),new Date(2025,5,21),new Date(2025,11,31)]){
  for(let i=0;i<1440;i++){
   const s=solarPosition(date,i)
   assert.ok(Math.abs(Math.hypot(...s.direction)-1)<1e-10)
   assert.ok([s.beam,s.dayLight,s.amber].every(x=>x>=0&&x<=1))
   if(s.elevation<=0||s.direction[2]>=0)assert.equal(s.beam,0)
  }
 }
})
