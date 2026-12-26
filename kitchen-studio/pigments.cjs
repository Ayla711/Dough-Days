const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
fs.mkdirSync('textures',{recursive:true})
let canvas,c,W,H,state=72193
const r=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296),U=(a,b)=>a+r()*(b-a)
function begin(w,h,col){W=w;H=h;canvas=createCanvas(w,h);c=canvas.getContext('2d');c.fillStyle=col;c.fillRect(0,0,w,h)}
function save(k,grain=4){
 const px=c.getImageData(0,0,W,H)
 for(let i=0;i<px.data.length;i+=4){let q=grain*(r()-.5);for(let j=0;j<3;j++)px.data[i+j]+=q}
 c.putImageData(px,0,0)
 fs.writeFileSync('textures/'+k+'.jpg',canvas.toBuffer('image/jpeg',95))
}
function dot(x,y,a,b,col){c.beginPath();c.ellipse(x,y,a,b,U(0,3),0,Math.PI*2);c.fillStyle=col;c.fill()}
function fleck(count,cols,a,b){for(let i=0;i<count;i++){let s=U(a,b);dot(r()*W,r()*H,s,s*U(.3,1),cols[i%cols.length])}}
begin(780,600,'#ffe5be')
for(const axis of [0,1]){
 c.save();if(axis){c.translate(W,0);c.rotate(Math.PI/2)}
 const s=axis?H:W
 for(let [x,w] of [[.08,16],[.92,16],[.11,3],[.89,3],[.13,2],[.87,2],[.27,5],[.5,6],[.73,5]]){
  c.fillStyle=x<.2||x>.8?'#ae4925d0':'#bb79467a';c.fillRect(x*s-w/2,0,w,900)}
 for(let i=0;i<s;i+=3){c.fillStyle='#a0794829';c.fillRect(i,0,1,900)}c.restore()
}
save('linen',21)
