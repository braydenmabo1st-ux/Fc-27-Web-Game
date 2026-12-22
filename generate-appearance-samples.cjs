// Offline portrait sampling utility. Supply metadata.json and a directory containing
// js-objectdetect, jpeg-js and pngjs packages via FC27_IMAGE_TOOLS.
// Samples are estimates and never replace existing reviewed profiles.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const tools=process.env.FC27_IMAGE_TOOLS;
if(!tools||!process.argv[2])throw Error('Set FC27_IMAGE_TOOLS and pass portrait metadata JSON');
const jpeg=require(path.join(tools,'jpeg-js/package'));
const png=require(path.join(tools,'pngjs/package')).PNG;
let image;
const document={createElement(){
  const canvas={width:0,height:0};
  let data;
  canvas.getContext=()=>({
    drawImage(src,...args){
      const [sx,sy,sw,sh,dx,dy,dw,dh]=args.length===8?args:[0,0,src.width,src.height,...args];
      data=new Uint8ClampedArray(canvas.width*canvas.height*4);
      for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){
        let ox=Math.min(src.width-1,Math.max(0,Math.floor(sx+x*sw/dw)));
        let oy=Math.min(src.height-1,Math.max(0,Math.floor(sy+y*sh/dh)));
        let i=(oy*src.width+ox)*4,j=((y+dy)*canvas.width+x+dx)*4;
        data.set(src.data.subarray(i,i+4),j);
      }
    },getImageData(){return {data}}
  });
  return canvas;
}};
let ctx=vm.createContext({document,console});
let js=path.join(tools,'js-objectdetect/package/js');
for(let f of ['objectdetect.js','objectdetect.frontalface.js'])vm.runInContext(fs.readFileSync(path.join(js,f),'utf8'),ctx);
let detector=new ctx.objectdetect.detector(180,240,1.18,ctx.objectdetect.frontalface);
function median(a){return a.sort((x,y)=>x-y)[Math.floor(a.length/2)]}
function hex(rgb){return '#'+rgb.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')}
let out={},records=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));
for(let row of Array.isArray(records)?records:[records]){
  try{
    let b=fs.readFileSync(row.image);
    image=b[0]===137?png.sync.read(b):jpeg.decode(b,{useTArray:true,maxMemoryUsageInMB:512});
    // Keep aspect ratio, padding to the fixed detector canvas.
    let scale=Math.min(180/image.width,240/image.height),w=Math.round(image.width*scale),h=Math.round(image.height*scale);
    let dx=Math.floor((180-w)/2),dy=Math.floor((240-h)/2);
    let canvas=document.createElement('canvas');canvas.width=180;canvas.height=240;
    let context=canvas.getContext();context.drawImage(image,0,0,image.width,image.height,dx,dy,w,h);
    let scaled=context.getImageData().data,small={width:180,height:240,data:scaled};
    let boxes=detector.detect(small).filter(b=>b[4]>=3&&b[2]>=22);
    boxes.sort((a,b)=>b[2]*b[3]-a[2]*a[3]);
    if(!boxes.length)continue;
    let [x,y,fw,fh]=boxes[0];
    if(boxes[1]&&boxes[1][2]>fw*.75)continue;
    function sample(x0,y0,x1,y1,test){
      let pixels=[];
      for(let v=y0;v<y1;v+=2/fh)for(let u=x0;u<x1;u+=2/fw){
        let xx=Math.floor(x+u*fw),yy=Math.floor(y+v*fh);
        if(xx<dx||xx>=dx+w||yy<dy||yy>=dy+h)continue;
        let i=(yy*180+xx)*4,[r,g,b]=scaled.slice(i,i+3);
        if(test(r,g,b))pixels.push([r,g,b]);
      }
      return pixels;
    }
    let skin=sample(.13,.43,.87,.71,(r,g,b)=>r>g*1.04&&g>b*.94&&r-b>12&&r<248&&r>40);
    if(skin.length<8)continue;
    // Trim luminance outliers to reduce shadows and specular highlights.
    skin.sort((a,b)=>(a[0]+a[1]+a[2])-(b[0]+b[1]+b[2]));
    skin=skin.slice(Math.floor(skin.length*.2),Math.ceil(skin.length*.8));
    let tone=hex([0,1,2].map(i=>median(skin.map(p=>p[i]))));
    let hair=sample(.22,-.23,.78,.08,(r,g,b)=>Math.max(r,g,b)<125&&Math.max(r,g,b)-Math.min(r,g,b)<48);
    let color=hair.length>=8?hex([0,1,2].map(i=>median(hair.map(p=>p[i])))):'#30251f';
    out[row.id]={skinToneHex:tone,hairColorHex:color,hairStyle:'short_textured',facialHair:'none',
      source:'Wikipedia portrait estimate',photoReference:row.url,appearanceStatus:'needs review'};
  }catch(e){console.warn(row.name,e.message)}
}
fs.writeFileSync('appearance-samples.js','// Estimated from public portrait references; styles require review.\n' +
  'globalThis.FC27_APPEARANCE_SAMPLES='+JSON.stringify(out)+';\n');
console.log('Sampled',Object.keys(out).length,'profiles');
