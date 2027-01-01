const fs=require('fs'),esbuild=require('esbuild')
const root='studio/',get=f=>fs.readFileSync(f,'utf8'),b64=f=>fs.readFileSync(f).toString('base64')
const css=get('studio.css').replace('FONT',b64('node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2'))
const html=get('index.html').replace('/*styles*/',()=>css)
function bundle(src){return esbuild.buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,format:'iife',minify:true,write:false,target:'es2022'}).outputFiles[0].text}
const js=get('studio.js')
fs.writeFileSync(root+'app.js',bundle(js))
fs.writeFileSync(root+'index.html',html.replace('<script>/*code*/</script>','<script src="app.js?v=1549"></script>'))
// Store the GLB exactly once in the offline kit. Keep the payload outside
// esbuild so it stays byte-for-byte recoverable without a JS interpreter.
// Deflate before base64 so repeated mesh data still compresses efficiently.
const packed=require('node:zlib').deflateSync(fs.readFileSync(root+'stages.glb'),{level:9})
const data='<script type="application/octet-stream" id="stages" data-codec="deflate">'+packed.toString('base64')+'</script>'
const parts=require('node:child_process').execFileSync('python3',['stage_files.py'],{encoding:'utf8',maxBuffer:16*1024*1024})
const files='<script type="application/json" id="exports">'+parts+'</script>'
const local=js.replace("fetch('scene.json?v=1549').then(r=>r.json())",()=>get(root+'scene.json'))
const offline=html.replace('<script>/*code*/</script>',()=>data+files+'<script>'+bundle(local)+'</script>')
fs.writeFileSync(root+'Kitchen.html',offline.replace(/<a class="dl".*?<\/a>/,'').replace('ink.html?v=1549','ink.html'))
const shots=get('views.txt').trim().split(/\s+/)
fs.writeFileSync(root+'ink.html',get('ink.html').replace('/*styles*/',()=>css).replace('/*shots*/[]',JSON.stringify(shots)).replace('/*fillings*/{}',JSON.stringify(require('./menu.cjs').fillings)).replace('/*breakfast*/{}',JSON.stringify(require('./menu.cjs').captions)))
if(fs.existsSync('README.md')) fs.copyFileSync('README.md',root+'guide.md')
fs.mkdirSync('preview',{recursive:true})
if(!fs.existsSync('preview/kitchen-3d'))fs.symlinkSync('../studio','preview/kitchen-3d','dir')
fs.cpSync('reference',root+'source/reference',{recursive:true})
