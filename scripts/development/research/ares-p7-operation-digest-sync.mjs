// Synchronous SHA-256 for boundary algorithms whose historical API is
// synchronous. The async operation admission path keeps Web Crypto.
// Standard FIPS 180-4 compression; TextEncoder matches Node UTF-8 encoding.
// No runtime dependency, archive, caller witness or global mutable cache.
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
const K=new Uint32Array([
 0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
 0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
 0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
 0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
 0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
 0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
 0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
 0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
]);
const rotr=(x,n)=>(x>>>n)|(x<<(32-n));
export function digestAresTextSync(text,budget=null){
 const bytes=new TextEncoder().encode(text),length=bytes.length;
 if(budget)budget.spend(Math.max(1,Math.ceil(length/64)));
 const h=new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
 const w=new Uint32Array(64),padded=Math.ceil((length+9)/64)*64,bitLength=length*8;
 // Full blocks read directly; at most two final blocks need padding.
 const view=new DataView(bytes.buffer,bytes.byteOffset,length);
 for(let offset=0;offset<padded;offset+=64){
  if(offset+64<=length){for(let i=0;i<16;i++)w[i]=view.getUint32(offset+i*4);}
  else{
   for(let i=0;i<16;i++){
    let word=0;
    for(let j=0;j<4;j++){
     const at=offset+i*4+j;
     const v=at<length?bytes[at]:at===length?128:at>=padded-8?Math.floor(bitLength/2**(8*(padded-1-at)))&255:0;
     word=(word<<8)|v;
    }
    w[i]=word;
   }
  }
  for(let i=16;i<64;i++){
   const a=w[i-15],z=w[i-2];
   w[i]=(w[i-16]+(rotr(a,7)^rotr(a,18)^(a>>>3))+w[i-7]+(rotr(z,17)^rotr(z,19)^(z>>>10)))>>>0;
  }
  let [a,b,c,d,e,f,g,z]=h;
  for(let i=0;i<64;i++){
   const t1=(z+(rotr(e,6)^rotr(e,11)^rotr(e,25))+((e&f)^(~e&g))+K[i]+w[i])>>>0;
   const t2=((rotr(a,2)^rotr(a,13)^rotr(a,22))+((a&b)^(a&c)^(b&c)))>>>0;
   z=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;
  }
  h[0]+=a;h[1]+=b;h[2]+=c;h[3]+=d;h[4]+=e;h[5]+=f;h[6]+=g;h[7]+=z;
 }
 return Array.from(h,n=>n.toString(16).padStart(8,'0')).join('');
}
export function digestAresValueSync(value,budget=null){
 return digestAresTextSync(aresReplayJson(value,budget),budget);
}
// Existing structural functions historically meter traversal only.
export function digestAresTraversalSync(value,budget){
 return digestAresTextSync(aresReplayJson(value,budget));
}
