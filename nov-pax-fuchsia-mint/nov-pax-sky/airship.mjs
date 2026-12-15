// Four 64x48 frames occupy the two spare columns alongside the kraken.
import { Px, paint, LINE_CSS } from "./px.mjs";

const colors = {
  hull:"#263556", brass:"#c67549", gold:"#ffcb73", light:"#fff5ce", shadow:"#9d6287",
  glass:"#4294b3", mint:"#79f9d1", pine:"#276057", leaf:"#84cc5e", pink:"#ff7dc4",
  iris:"#aa92ff", sky:"#61d8ff", peach:"#ff927a", solar:"#315d94", cell:"#89bce2",
};

export function airshipFrame(frame) {
  const ribs=new Px(), envelope=new Px(), cabin=new Px(), trim=new Px();
  for (const x of [17,27,44,53]) ribs.line("hull",x,22, x<32?26:45,33);
  for (const side of [-1,1]) {
    for (let i=0;i<9;i++) ribs.r("hull",6+i,17+side*(11-i),3+i,3);
    ribs.line("gold",7,18+side*10,16,18+side*2);
  }
  envelope.ellipse("hull",34,18,26,12).ellipse("shadow",34,18,25,11);
  envelope.ellipse("gold",34,16,24,9).ellipse("light",34,14,21,7);
  const spectrum=["pink","iris","sky","mint","gold","peach"];
  for(let i=0;i<6;i++){
    const x=16+i*6;
    for(let j=0;j<6;j++){
      const y=15+Math.round((x+j-34)**2/72);
      trim.r(spectrum[i],x+j,y,1,6);
    }
  }
  for(const x of [19,27,40,48]){
    const edge=x<24||x>45;
    trim.r("brass",x,edge?10:8,1,edge?15:19).r("light",x-1,edge?11:9,1,5);
  }
  trim.r("hull",23,5,21,4).r("solar",24,5,19,3).r("cell",24,5,19);
  for(let x=25;x<44;x+=4)trim.r("cell",x,5,1,3);
  trim.r("gold",57,17,4,3).r("light",60,17,2,2);
  cabin.r("hull",22,32,28,7).r("hull",25,39,21,2).r("brass",23,34,26,4);
  cabin.r("gold",23,38,24).r("light",21,32,27);
  for(let x=26;x<48;x+=4)cabin.r("glass",x,34,3,3).r("mint",x,34,2,2);
  for(let i=0;i<4;i++)cabin.disc("pine",27+4*i,31,2).r("leaf",26+i*4,29,3,2).r("pink",28+i*4,29);
  cabin.r("hull",17,35,6,2).r("gold",16,35,3,2);
  const blade=[6,3,1,4][frame];
  trim.r("hull",16,36-blade,1,blade*2).r("light",16,36-blade,1,2).r("peach",16,35+blade,1,2);
  for(let i=0;i<8;i++)trim.r(i<4?"pink":"gold",9-i,18+Math.round(1.5*Math.sin(frame*1.57+i*.6)),1,2);
  trim.r(frame%2?"light":"pink",34,3,2,2);
  const css=Object.entries(colors).map(([key,value])=>paint(key,value)).join("")+LINE_CSS;
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 48' shape-rendering='crispEdges'><style>${css}</style>${ribs.svg()}${envelope.svg()}${cabin.svg()}${trim.svg()}</svg>`;
}

// Background percentages refer to the difference between sheet and frame dimensions.
export function airshipCss(selector, env, zIndex = -1) {
  const offset = n => -(Math.floor(env.T * 4) / 4 + 54) % n;
  const poses = Array.from({length:4}, (_,i) => {
    const x = (8 + i%2)/9*100, y = (360 + Math.floor(i/2)*48)/408*100;
    return `${i*25}%{background-position:${+x.toFixed(5)}% ${+y.toFixed(5)}%}`;
  }).join("");
  return `${selector}{content:"";position:fixed;pointer-events:none;z-index:${zIndex};top:12%;left:32%;width:clamp(80px,10vw,192px);aspect-ratio:4/3;image-rendering:pixelated;background:var(--theme-background-image) 88.88889% 88.23529%/1000% auto no-repeat;filter:brightness(${(1-env.night*.38-env.gloom*.15).toFixed(2)})}
  @media(prefers-reduced-motion:no-preference){${selector}{animation:npFly 180s steps(720) ${offset(180)}s infinite,npProp 1s steps(1) ${offset(1)}s infinite}}
  @keyframes npFly{from{transform:translateX(calc(-32vw - 100%))}to{transform:translateX(68vw)}}
  @keyframes npProp{${poses}}`.replace(/\s*\n\s*/g,"");
}
