import test from 'node:test'
import assert from 'node:assert/strict'
import {newDemo, demoAction, activeTokens, cleanName, readDemo} from '../src/demo-model.js'

test('visitor can join once, cancel and join another service',()=>{
  let s=newDemo('Punith')
  s=demoAction(s,{type:'join',serviceId:1})
  assert.equal(activeTokens(s).filter(t=>t.mine).length,1)
  assert.equal(demoAction(s,{type:'join',serviceId:2}),s)
  const id=s.tokens.find(t=>t.mine).id
  s=demoAction(s,{type:'cancel',tokenId:id})
  s=demoAction(s,{type:'join',serviceId:2})
  assert.equal(activeTokens(s).find(t=>t.mine).serviceId,2)
})
test('role permissions and queue lifecycle are enforced, including repeated calls',()=>{
  let s=newDemo('Visitor')
  assert.equal(demoAction(s,{type:'call',serviceId:1}),s)
  assert.equal(demoAction(s,{type:'toggle',serviceId:1}),s)
  s=demoAction(s,{type:'role',role:'operator'})
  assert.equal(demoAction(s,{type:'toggle',serviceId:1}),s)
  s=demoAction(s,{type:'call',serviceId:1})
  assert.equal(s.tokens[0].status,'CALLED')
  assert.equal(demoAction(s,{type:'call',serviceId:1}),s)
  assert.equal(demoAction(s,{type:'complete',tokenId:101}),s)
  s=demoAction(s,{type:'start',tokenId:101})
  s=demoAction(s,{type:'complete',tokenId:101})
  assert.equal(s.tokens[0].status,'COMPLETED')
  s=demoAction(s,{type:'call',serviceId:1})
  assert.equal(s.tokens[1].status,'CALLED')
  s=demoAction(s,{type:'skip',tokenId:102})
  assert.equal(s.tokens[1].status,'NO_SHOW')
})
test('paused services reject joins and resume without losing history',()=>{
  let s=demoAction(newDemo('Visitor'),{type:'role',role:'admin'})
  s=demoAction(s,{type:'toggle',serviceId:3})
  assert.equal(demoAction(s,{type:'join',serviceId:3}),s)
  s=demoAction(s,{type:'toggle',serviceId:3})
  s=demoAction(s,{type:'join',serviceId:3})
  assert.equal(activeTokens(s).filter(t=>t.mine).length,1)
  assert.equal(newDemo('Visitor').tokens.some(t=>t.mine),false)
})
test('name validation accepts international names and rejects markup and listed abuse',()=>{
  for(const name of ['Punith','Shaad','O’Connor','अनन्या','María-José']) assert.equal(cleanName(name),name)
  for(const name of ['','a','<script>alert(1)</script>','fuck','John asshole']) assert.equal(cleanName(name),'')
  assert.equal(cleanName('  Shaad   Khan '),'Shaad Khan')
})
test('demo restoration tolerates unavailable, corrupt and incompatible storage',()=>{
  assert.equal(readDemo({getItem(){throw new Error('disabled')}}),null)
  assert.equal(readDemo({getItem:()=>'{bad'}),null)
  assert.equal(readDemo({getItem:()=>JSON.stringify({version:1,name:'Name',role:'admin'})}),null)
  const s=newDemo('Shaad')
  assert.deepEqual(readDemo({getItem:()=>JSON.stringify(s)}),s)
  s.tokens[0].status='INVALID'
  assert.equal(readDemo({getItem:()=>JSON.stringify(s)}),null)
})
