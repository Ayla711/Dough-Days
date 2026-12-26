const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
const W=+process.env.W||1050,H=Math.round(W/1.5)
const p=await b.newPage({viewport:{width:W+272,height:H+199}})
const errs=[]
p.on('pageerror',e=>{console.log(e);errs.push(e)})
p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'){console.log(m.text().slice(0,1100));if(m.type()==='error')errs.push(m.text())}})
const ready=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))
const shots=process.argv.slice(2)
const route=name=>{let [k,s='rise']=name.split('-');return '#stage='+s+'&'+(['all','plan','sun','B','A','table'].includes(k)?'view=':'part=')+k}
await p.goto((process.env.URL||'http://127.0.0.1:3094/')+route(shots[0]))
await p.waitForSelector('canvas[data-ready]',{timeout:90000})
for(const [i,name] of shots.entries()){
 if(i)await p.evaluate(hash=>{location.hash=hash},route(name))
 await ready()
 const clip=await p.locator('#display').boundingBox()
 await p.screenshot({clip,type:'jpeg',quality:96,path:(process.env.OUT||'tests/')+name+'.jpg',timeout:90000});console.log(name)
 if(errs.length)throw errs[0]
}
if(process.env.FULL)await p.screenshot({path:'tests/viewer.jpg',quality:95})
}finally{await b.close()}
})()
