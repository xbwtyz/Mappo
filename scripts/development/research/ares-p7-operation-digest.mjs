// One browser-native SHA-256 implementation; identical canonical bytes and
// byte-based charges to the offline Node adapters.
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
export async function digestAresText(text,budget){
 const bytes=new TextEncoder().encode(text);
 if(budget)budget.spend(Math.max(1,Math.ceil(bytes.byteLength/64)));
 if(!globalThis.crypto?.subtle)throw Error('ARES detached fingerprint unavailable');
 const digest=await globalThis.crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}
export function digestAresValue(value,budget){
 return digestAresText(aresReplayJson(value,budget),budget);
}
