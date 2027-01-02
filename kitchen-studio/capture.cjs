const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
const W=+process.env.W||1200,H=Math.round(W/1.5)
const seasons=process.argv[2]==='--seasons'
const p=await b.newPage({timezoneId:seasons?'Asia/Tokyo':undefined,reducedMotion:'reduce',viewport:{width:W+272,height:H+199}})
const errs=[]
p.on('pageerror',e=>{console.log(e);errs.push(e)})
p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'){console.log(m.text().slice(0,1100));if(m.type()==='error')errs.push(m.text())}})
const ready=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))
const studies={
 spring:['spring'],summer:['summer'],autumn:['autumn'],winter:['winter'],
 snow:['winter','snow'],cloudy:['autumn','cloudy'],rain:['summer','rain'],shower:['spring','rain'],
 dusk:['winter','clear',992],night:['winter','clear',1290],nightRain:['summer','rain',1290]
}
const shots=seasons?Object.keys(studies):process.argv.length>2?process.argv.slice(2):fs.readFileSync('views.txt','utf8').trim().split(/\s+/)
const out=process.env.OUT||(seasons?'preview/seasons-1555/':'studio/views/')
fs.mkdirSync(out,{recursive:true})
const {recipes,fillings}=require('./menu.cjs')
const route=name=>{if(seasons)return '#stage=rise&part=Window';if(fillings[name])return fillings[name][1];let [k,s='rise']=name.split('-');if(k!=='C'&&recipes[k])return '#stage=serve&view=C&recipe='+k;return '#stage='+s+'&'+(['all','plan','sun','B','A','C','table'].includes(k)?'view=':'part=')+k}
if(!process.env.URL)await p.route('http://127.0.0.1:31415/Kitchen.html**',r=>r.fulfill({path:'studio/Kitchen.html'}))
await p.goto((process.env.URL||'http://127.0.0.1:31415/Kitchen.html')+(process.env.URL?'':seasons?'?season=spring&time=12:00':'?light=studio')+route(shots[0]))
await p.waitForSelector('canvas[data-ready]',{timeout:150000})
for(const [i,name] of shots.entries()){
 if(seasons){
  const [season,weather='clear',minutes=720]=studies[name]
  if(await p.inputValue('#season')!==season)await p.selectOption('#season',season)
  if(await p.inputValue('#weather')!==weather)await p.selectOption('#weather',weather)
  if(await p.inputValue('#clockTime')!==String(minutes))await p.locator('#clockTime').fill(String(minutes))
  await p.waitForSelector('canvas[data-season="'+season+'"][data-weather="'+weather+'"]',{timeout:150000})
 }else if(i)await p.evaluate(hash=>{location.hash=hash},route(name))
 const routeInfo=new URLSearchParams(route(name).slice(1))
 const marker='canvas[data-ready="'+(routeInfo.get('view')||'all')+'-'+routeInfo.get('stage')+'"][data-part="'+(routeInfo.get('part')||'')+'"]'
 await p.waitForSelector(marker+'[data-recipe="'+(routeInfo.get('recipe')||'C')+'"]',{timeout:150000})
 await ready()
 const clip=await p.locator('#display').boundingBox()
 await p.screenshot({clip,type:'jpeg',quality:seasons?94:name==='Tomato-fill'?78:name==='Tartine-serve'?98:name==='C-serve'?96:name.endsWith('-serve')?89:name.endsWith('-slice')?90:91,path:out+name+'.jpg',timeout:150000});console.log(name)
 if(errs.length)throw errs[0]
}
if(seasons)fs.copyFileSync('seasons.html',out+'index.html')
if(process.env.FULL)await p.screenshot({path:'tests/viewer.jpg',quality:95})
}finally{await b.close()}
})()
