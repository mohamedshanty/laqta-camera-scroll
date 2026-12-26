const sharp=require('sharp');
(async()=>{
const src='/tmp/glbwork/body_full.png';
const {data,info}=await sharp(src).raw().toBuffer({resolveWithObject:true});
const C=info.channels,W=info.width,H=info.height;
const px=(x,y)=>{const i=(y*W+x)*C;return [data[i],data[i+1],data[i+2]];};
// median color of the ring around a rect
function bg(x0,y0,x1,y1,pad=3){const a=[[],[],[]];for(let y=y0-pad;y<=y1+pad;y++)for(let x=x0-pad;x<=x1+pad;x++){if(x>=x0&&x<=x1&&y>=y0&&y<=y1)continue;const p=px(x,y);for(let k=0;k<3;k++)a[k].push(p[k]);}return a.map(v=>{v.sort((p,q)=>p-q);return v[v.length>>1];});}
const hex=c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');
const parts=[]; // svg fragments
function erase(x0,y0,x1,y1,pad){const c=bg(x0,y0,x1,y1,pad);parts.push(`<rect x="${x0}" y="${y0}" width="${x1-x0+1}" height="${y1-y0+1}" rx="2" fill="${hex(c)}" filter="url(#f)"/>`);return c;}
const gold='#c9a35a', white='#d8d8d8';
// 1 lens: "Nikon" -> LAQTA
erase(357,258,404,274,3);
parts.push(`<text x="380" y="272" font-family="DejaVu Sans" font-weight="bold" font-style="italic" font-size="13" fill="${gold}" text-anchor="middle" letter-spacing="0.5">LAQTA</text>`);
// lens model line
erase(357,284,546,296,2);
parts.push(`<text x="452" y="295" font-family="Liberation Sans" font-size="11.5" fill="${gold}" text-anchor="middle" letter-spacing="0.3" textLength="184" lengthAdjust="spacingAndGlyphs">LAQTA ZOOM  24-85mm  1:3.5-4.5</text>`);
// 2 bottom plate mirrored "Nikon" -> mirrored LAQTA
erase(307,721,354,737,3);
parts.push(`<text transform="translate(331,734)" font-family="DejaVu Sans" font-weight="bold" font-size="12" fill="${white}" text-anchor="middle">LAQTA</text>`);
// 3 prism plate "VR" (mirrored) -> mirrored LAQTA
erase(1081,586,1131,607,2);
parts.push(`<text transform="translate(1106,603)" font-family="DejaVu Sans" font-weight="bold" font-size="14" fill="${gold}" text-anchor="middle" textLength="44" lengthAdjust="spacingAndGlyphs">LAQTA</text>`);
// 4 model badge "D//" rotated -> X1
erase(1120,965,1156,1003,4);
parts.push(`<text transform="translate(1139,992) rotate(-28)" font-family="DejaVu Sans" font-weight="bold" font-size="20" fill="${white}" text-anchor="middle">X1</text>`);
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><filter id="f" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="0.9"/></filter></defs>${parts.join('')}</svg>`;
await sharp(src).composite([{input:Buffer.from(svg)}]).png().toFile('/tmp/glbwork/body_laqta.png');
for(const [n,x,y,w,h] of [['lens',330,240,240,70],['bottom',280,700,100,60],['vr',1060,570,90,50],['x1',1100,945,80,70]])
  await sharp('/tmp/glbwork/body_laqta.png').extract({left:x,top:y,width:w,height:h}).resize({width:w*4}).toFile('/tmp/glbwork/n_'+n+'.png');
})();
