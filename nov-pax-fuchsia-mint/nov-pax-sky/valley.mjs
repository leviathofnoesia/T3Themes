// Daylight artwork. Only the season changes the baked sheet.
import { Px, rng } from "./px.mjs";

export const valleyColors = {
  haze: "#b3cbef", ice: "#ffefd9", snow: "#e1f4ff", slate: "#6778a8", ridge: "#8398c9",
  pine: "#356776", fir: "#43867f", mist: "#80b5af", pale: "#b4d79b", canopy: "#215759",
  reed: "#479962", jade: "#69c66b", lime: "#bee76e", moss: "#83b654", soil: "#673f4b",
  ink: "#293752", ocean: "#285782", blue: "#3a92b6", foam: "#a4fff1", shoal: "#58d8ca",
  clay: "#a45043", cedar: "#74404a", copper: "#dc7450", apricot: "#ffb86b", cream: "#fff1bf",
  petal: "#ff79ba", berry: "#c33771", grape: "#9461cc", iris: "#c7aeff", pearl: "#fff9ed",
};

// Broken ridgelines, sunlit snow tongues, blue cirques and successive bands of fir forest.
export function highlands(L, ground) {
  const random = rng(272);
  const peaks = [[-5,123,61],[73,139,41],[121,115,61],[187,138,38],[246,96,85],
    [296,128,46],[343,118,69],[405,135,55],[458,104,80],[515,133,50],[621,114,76]];
  const distant = L();
  distant.hill("haze", x => 134 + 11*Math.sin(x/15) + 7*Math.sin(x/7) + 3*Math.cos(x/3), { bottom:190 });
  for (const [cx, top, span] of peaks) {
    const p = L(), light = L();
    let seam = cx, left = cx, right = cx;
    for (let y = top; y < 186; y++) {
      const d = y-top;
      left -= random() * 2.6;
      right += random() * 2.5;
      seam += random() * 2.7 - 1.55;
      const x = Math.max(cx-span, Math.round(left)), end = Math.min(cx+span, Math.round(right));
      p.r("ridge",x,y,end-x+1).r("slate",seam,y,end-seam+1);
      const cap = (160-top)*.32;
      if (d < cap) {
        const cut = Math.max(0, (d-cap*.46)*1.6);
        light.r("snow",x+cut,y,seam-x-cut+1).r("haze",seam+1,y,end-seam-cut);
        if (d < cap*.65) light.r("ice",x,y,Math.max(1,(seam-x)*.38));
      }
      for (const slope of [-1.02,-.75,-.32,.36,.81]) {
        const sx = cx+slope*d + Math.sin(d/4+slope)*2;
        if (sx < x || sx >= end-2 || d < 3) continue;
        if (d < cap*(1.2+Math.abs(slope))) light.r(slope<0?"snow":"haze",sx,y,1+random()*2);
        else if (random()<.62) light.r(slope<0?"haze":"ridge",sx,y,1+random()*3);
      }
    }
  }
  const ridge = L();
  for (let x=0; x<640; x++) {
    const y=158+7*Math.sin(x/30)+4*Math.cos(x/17)+random()*2;
    ridge.r("mist",x,y,1,208-y).r("fir",x,y+6+random()*5,1,40);
    if (random()<.52) ridge.r("pine",x,ground.far(x)-random()*6,1,9);
  }
}

export function canopy(L,x,y,size,random,seasonal=false) {
  const [shadow,mid,light,tip] = seasonal ? ["c3","c2","c1","c4"] : ["canopy","reed","jade","lime"];
  const p=L();
  p.ellipse(shadow,x,y,size,Math.ceil(size*.76));
  for(let i=0;i<12;i++){
    const a=i* Math.PI/6;
    const cx=x+Math.cos(a)*size*.72, cy=y+Math.sin(a)*size*.53;
    const r=Math.ceil(size*(.28+random()*.22));
    p.disc(shadow,cx,cy,r).disc(mid,cx-1,cy-r*.35,r-1);
    if (cy<=y+size*.25) p.ellipse(light,cx-2,cy-r*.72,r-1,Math.max(1,Math.floor(r*.45)));
  }
  const specks=L();
  for(let i=0;i<size*2;i++) {
    const dx=(random()-.5)*size*1.85;
    const dy=(random()-.6)*size*1.1;
    specks.r(i%4?light:tip,x+dx,y+dy,1+random()*1.6);
  }
}

export function terraces(L, towers) {
  const random=rng(146);
  for(const [x,w,top] of towers) {
    const p=L();
    for(let y=top+7;y<177;y+=14) {
      p.r("pine",x-2,y,w+4,2).r("foam",x-2,y,w+4);
      for(let i=0;i<w;i+=3) {
        const h=1+random()*5;
        p.r("fir",x+i,y-1,2,h).r("jade",x+i,y-2,2,2);
        if(random()<.32)p.r("petal",x+i,y-3);
      }
    }
    if (x===550||x===589) continue;
    p.r("pine",x-1,top-1,w+2,2).r("lime",x,top-2,w);
    if(w>10)canopy(L,x+w/2,top-5,5,random);
  }
  const arc=L();
  for(const [cx,y,r] of [[553,91,15],[598,88,22]]) {
    for(let i=0;i<85;i++) {
      const a=i*Math.PI/42;
      const x=cx+r*Math.cos(a), py=y+Math.sin(a)*r*.32;
      arc.r("ocean",x,py,2,2).r("cream",x,py-1,2);
      if(i%5===0)arc.r("apricot",x,py+1);
    }
    arc.r("cedar",cx-1,y,3,13).r("cream",cx-1,y,1,12);
  }
  canopy(L,598,83,15,random);
}

export function viaduct(L) {
  const p=L();
  for(let x=10;x<640;x+=48){
    for(let i=0;i<10;i++){
      const h=1+Math.round(10*(1-Math.sqrt(1-(1-i/10)**2)));
      p.r("pine",x+i,191,1,h+1).r("pine",x+48-i,191,1,h+1);
      p.r("mist",x+i,191,1,h).r("mist",x+48-i,191,1,h);
    }
    p.r("cream",x,191,2,16).r("fir",x+2,191,2,16).r("cuf",x-1,192,6,2);
  }
  p.r("pine",0,190,640).r("foam",0,188,640);
}

export function meadow(L, ground) {
  const r=rng(918), p=L();
  for(let i=0;i<1950;i++){
    const x=r()*640,y=ground.near(x)+r()*116;
    const w=1+r()*5;
    p.r(y<278?"g4":"g5",x,y,w);
    if(i%3===0)p.r(y<278?"g2":"reed",x+1,y-1,w*.64);
    if(i%11===0)p.r("pale",x,y-2);
  }
  for(let x=0;x<640;x+=2){
    const y=ground.mid(x);
    for(let k=0;k<6;k++){
      if(x>228&&x<410)continue;
      p.r(k%2?"cream":"pale",x,y+5+k*5+k*k*.3+r()*3,1+r());
    }
  }
  for(let x=5;x<640;x+=11+Math.floor(r()*13)){
    const y=ground.far(x)+6;
    p.r("pine",x,y-6,1,8).ellipse("fir",x,y-7,4,5).ellipse("mist",x-1,y-9,3,3);
  }
}

export function riverside(L,ground) {
  const random=rng(89), bank=L();
  for(let y=238;y<360;y++){
    const [cx,w]=ground.river(y), [px,pw]=ground.path(y);
    if(y>284 || y<269){
      for(const side of [-1,1]){
        const x=cx+side*w/2;
        bank.r("canopy",x-1,y,3).r("reed",x+side*2,y,2);
        bank.r(side<0?"blue":"shoal",x-side*2,y,2);
        if(random()<.32)bank.r("foam",x-side*3,y,1+random()*3);
        if(y>290 && random()<.24)bank.r("lime",x+side*4,y-2,1,3);
      }
      if(y>286 && y%3===0)bank.r("wa2",cx-w*.25+random()*w*.45,y,random()*w*.26+1);
    }
    if(y>280 || y<263){
      bank.r("w3",px+pw-1,y,2).r("cream",px-pw,y,1);
      if(y%2===0)bank.r("sd2",px-pw+random()*pw*1.5,y,random()*pw*.45+1);
    }
  }
  const b=L();
  for(const x of [295,304,317,325]) b.r("cedar",x,268,2,14).r("apricot",x,268,2,2).r("cream",x,267,2);
  b.r("cedar",295,271,32).r("cuf",295,270,32).r("cud",295,281,32,2);
}

export function homestead(L) {
  const r=rng(33), p=L();
  p.r("cedar",260,235,60,3).r("cuf",261,235,57).r("cud",261,213,58,2);
  for(const x of [262,282,297,317])p.r("cedar",x,214,2,22).r("cuf",x,215,1,19);
  for(let i=0;i<12;i++) {
    p.r("cedar",278+i,205-i,25-i*2,2).r("cream",280+i,207-i,21-i*2,2);
  }
  const loft=L();
  loft.r("hw",280,206,21,8).r("cedar",278,213,25,2).r("cuf",279,213,23);
  loft.disc("cedar",290,206,5).disc("blue",290,206,4).disc("foam",289,205,2);
  loft.r("cud",290,202,1,9).r("cud",286,206,9).r("cn",286,227,9,10).r("cuf",287,227,7,9);
  loft.r("pv",288,228,5,4).r("foam",289,228,2,3).r("cream",292,234);
  for(const x of [265,303]){
    loft.r("clay",x,227,12,3).r("apricot",x-1,226,14);
    for(let j=0;j<12;j++)loft.r("reed",x+j,225,1,2+r()*3).r(j%2?"petal":"cream",x+j,224+r()*2);
  }
  for(let x=259;x<324;x+=3) {
    if(x>275&&x<305)continue;
    loft.r("canopy",x,210,2,3+r()*5).r("lime",x+1,209,1,3).r("petal",x,211);
  }
  loft.r("w2",283,238,15,2).r("w3",282,239,17).r("cream",284,237,13);
}

export function garden(L) {
  const r=rng(64);
  for(const [x,y,w] of [[58,300,138],[70,318,138],[404,304,186],[418,324,186]]){
    const p=L();
    p.r("cedar",x,y+10,w,4).r("apricot",x,y+9,w).r("cud",x,y+10,w,2);
    for(let i=1;i<w;i+=20)p.r("w2",x+i,y+8,3,6).r("cuf",x+i,y+8,2);
    for(let i=4;i<w-3;i+=6){
      const cx=x+i, cy=y+5-r()*3;
      p.ellipse("soil",cx,cy+2,3,2).ellipse("canopy",cx,cy,3,2);
      p.r("jade",cx-2,cy-2,2,3).r("lime",cx+1,cy-1,2,2);
      if(x===404)p.disc("rd",cx,cy-2,2).r("cream",cx-1,cy-3);
      if(x===418)p.r("iris",cx,cy-5,2,5).r("grape",cx+1,cy-3,2,3);
      if(x===70)p.r("or",cx,cy+1,2,3);
    }
  }
  for(const [x,y,size] of [[12,166,24],[35,180,17],[7,197,15],[627,229,24],[602,243,13]]){
    if (x>600) L().r("cedar",x-3,y,6,285-y).r("w3",x-2,y,2,282-y);
    canopy(L,x,y,size,r,true);
  }
  for(let x=-5;x<645;x+=5+Math.floor(r()*7)){
    const y=357+3*Math.sin(x/20)-r()*5;
    if(x>201&&x<403)continue;
    const p=L(), h=4+Math.floor(r()*14);
    p.r("canopy",x,y-h,2,h+6).ellipse("reed",x-2,y-h/2,3,2).ellipse("jade",x+2,y-h/3,3,2);
    p.disc(["petal","iris","apricot","cream"][Math.floor(r()*4)],x,y-h,2+r()*2|0).r("yl",x-1,y-h-1,2,2);
  }
}

// The cottages use the same window coordinates for baked blue glass and evening light.
export function village({L,glow,ground}) {
  const r=rng(317), windows=new Px(), lamps=new Px();
  for(const start of [73, 203, 366, 458]){
    for(let k=0;k<4;k++){
      const x=start+k*12, y=Math.round(ground.far(x))+5;
      const h=5+Math.floor(r()*5), w=8+Math.floor(r()*4);
      const house=L();
      house.r("pine",x,y-h,w,h).r("hw",x,y-h,w-2,h-1);
      for(let j=0;j<4;j++)house.r(k%2?"cud":"pv",x-1+j,y-h-j,w+2-2*j);
      house.r("cuf",x-1,y-h,w+2).r("tw",x+2,y-4,2,2).r("fir",x+5,y-4,2,4);
      windows.r("xw",x+2,y-4,2,2);
    }
  }
  const mill=L();
  mill.r("cedar",431,216,5,6).r("blue",432,217,3,4).r("cream",433,217,1,4);
  mill.r("clay",428,225,16,2).r("cedar",429,231,15,2);
  for(let x=429;x<445;x+=3)mill.r("sp2",x,209,1,3).r("reed",x,205,2,3).r("petal",x,204);
  windows.r("xw",432,217,3,4).r("xw",289,228,3,3).r("xF",289,204,3,4);
  for(const [x,y] of [[290,205],[433,219],[272,221],[308,221],[290,231]])lamps.disc("xg",x,y,8,2);
  glow(`<g opacity='.16'>${lamps.svg()}</g>`+windows.svg());
}
