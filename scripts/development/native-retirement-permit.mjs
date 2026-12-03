// HK-05C1B: historical-output-only permit, dormant until separately authorized.
// Not a production gate exemption or authorization to delete.
// Owner explicitly authorized this exact five-file pilot after full native qualification.
export const PILOT_APPROVAL='8319348fb47f8ea38adba91a87bb19788c12565c';
export const PILOT_ARCHIVE='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9';
export const PILOT_ARCHIVE_TREE='15fe5eded449e8c59d25cdd9b3abfec64c856609';
export const PILOT_FILES=Object.freeze({
 'dist/mappo-0.1-dev.1.html':'fa3b24870202f5350f73608d8b143a6699faeae7',
 'dist/mappo-0.1-dev.2.html':'953b5f382104d5bfdfcc6034569196e412dad357',
 'dist/mappo-0.1-dev.3a.html':'30332331863a1564e29894862d0349b2019b84ad',
 'dist/mappo-0.1-dev.3a1.html':'731f36fffa21eda371cbfa1147f878ae241c9eff',
 'dist/mappo-0.1-dev.3a2.html':'ce8014962a9f52a44534ac47b79a3d75692b2174'
});
const files=Object.keys(PILOT_FILES).sort();
const catalog=new Set(['docs/plans/0.4x/housekeeping-retirement-decree.md','docs/plans/0.4x/operation-housekeeping.md']);
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x)&&!/^0+$/.test(x);
export function exactPilotPaths(paths){
 return Array.isArray(paths)&&paths.length===files.length&&JSON.stringify([...paths].sort())===JSON.stringify(files);
}
export function parseRetirementDiff(raw){
 if(typeof raw!=='string')throw Error('Malformed retirement diff');
 if(raw==='')return [];
 if(!raw.endsWith('\0'))throw Error('Malformed retirement diff');
 const tokens=raw.slice(0,-1).split('\0'),rows=[];
 if(tokens.length%2)throw Error('Malformed retirement diff');
 for(let i=0;i<tokens.length;i+=2){
  if(!/^[DT]$/.test(tokens[i])||!tokens[i+1])throw Error('Unexpected destructive diff status');
  rows.push({status:tokens[i],path:tokens[i+1]});
 }
 if(new Set(rows.map(r=>r.path)).size!==rows.length)throw Error('Duplicate destructive path');
 return rows;
}
const deletes=rows=>Array.isArray(rows)&&rows.every(r=>r?.status==='D')&&exactPilotPaths(rows.map(r=>r.path));
const present=x=>x&&files.every(p=>x[p]===PILOT_FILES[p]);
const absent=x=>x&&files.every(p=>Object.hasOwn(x,p)&&x[p]===null);
export function verifyPilotRetirement(e){
 if(!e||!sha(e.approval)||e.approvalAncestor!==true||e.branch!=='feature/new-world-native-foundation'||
    e.archiveTree!==PILOT_ARCHIVE_TREE||!present(e.archive)||!present(e.approvedTree)||
    !absent(e.current)||!deletes(e.cumulative)||!Array.isArray(e.push)||
    !Array.isArray(e.pushPaths)||new Set(e.pushPaths).size!==e.pushPaths.length)return null;
 if(present(e.before)){
  if(e.singleParent!==true||!deletes(e.push)||
     !exactPilotPaths(e.pushPaths.filter(p=>Object.hasOwn(PILOT_FILES,p)))||
     e.pushPaths.some(p=>!Object.hasOwn(PILOT_FILES,p)&&!catalog.has(p)))return null;
 }else if(absent(e.before)){
  if(e.push.length||e.pushPaths.some(p=>Object.hasOwn(PILOT_FILES,p)))return null;
 }else return null;
 return [...files];
}
function readPilot(git,ref){
 const map={};
 for(const path of files){
  const line=git(['ls-tree',ref,'--',path]).trim();
  if(!line){map[path]=null;continue;}
  const m=/^100644 blob ([a-f0-9]{40})\t(.+)$/.exec(line);
  if(!m||m[2]!==path)throw Error('Invalid pilot blob identity');
  map[path]=m[1];
 }
 return map;
}
export function inspectPilotRetirement({git,ancestor,branch,head,base,pushPaths,baseline}){
 if(PILOT_APPROVAL===null||!sha(base)||!sha(head)||baseline!==PILOT_ARCHIVE)return null;
 const diff=from=>parseRetirementDiff(git(['diff','--no-renames','--diff-filter=DT','--name-status','-z',from,head,'--']));
 const parents=git(['show','-s','--format=%P',head]).trim().split(/\s+/);
 return verifyPilotRetirement({approval:PILOT_APPROVAL,approvalAncestor:ancestor(PILOT_APPROVAL,base),branch,
  archiveTree:git(['rev-parse',PILOT_ARCHIVE+'^{tree}']).trim(),archive:readPilot(git,PILOT_ARCHIVE),
  approvedTree:readPilot(git,PILOT_APPROVAL),before:readPilot(git,base),current:readPilot(git,head),
  cumulative:diff(baseline),push:diff(base),pushPaths,singleParent:parents.length===1&&parents[0]===base});
}


// Great Demolition: exact owner-authorized 99-file distribution batch.
// The atomic transition includes only its three permit implementation files.
// Subsequent stages require distinct manifests; no research or source retirement.
export const DIST_APPROVAL='d20504dae111d099c846d80e4ee59ebf82e0d849';
export const DIST_FILES=Object.freeze({
 "dist/mappo-0.1-dev.3fa.html": "97a910d2916c4fd0129656b3938a2b6a70467ad3",
 "dist/mappo-0.1-dev.3faa.html": "d4fbd1ab44e0d267934d61b0ef3b8f1fc121dba3",
 "dist/mappo-0.1-dev.3fb.html": "c42bbc16c5e6a5d457ce3d42513d5a7792d3fa30",
 "dist/mappo-0.1-dev.3fc.html": "20ff5c19b8dfd16063bf81ebaeb386f580945ea3",
 "dist/mappo-0.1-dev.3fd.html": "5b14cd066df712b579dc607250820cce0852dc1a",
 "dist/mappo-0.1-dev.3ga.html": "4c68d82ea16e08c32c54e987d1c94070ab798678",
 "dist/mappo-0.1-dev.3gb.html": "ca727f76f884b4d677e115205188629a746c2e35",
 "dist/mappo-0.1-dev.3gc.html": "74b3c3545317fa19f687c314d509f573235af3db",
 "dist/mappo-0.1-dev.3gd.html": "070ffa9444fb83cd87dc04ce465146b3738d976b",
 "dist/mappo-0.1-dev.3he.html": "23df014786dd5ce5ac7a2aba59302f40da04847d",
 "dist/mappo-0.1-dev.3ia.html": "a9f07fe7b9fde03d7f3a5157b9f12f12a6a7e2ef",
 "dist/mappo-0.1-dev.3ib.html": "51a4ec66661c60cfa789a355641d853aadb23c94",
 "dist/mappo-0.1-dev.3ic.html": "3df9268a0f8b2c420256531ca054e26607410e1c",
 "dist/mappo-0.1-dev.3id.html": "d56ff72bf2b18ab0b02b2a6f672f9b7e9f84a6e1",
 "dist/mappo-0.1-dev.3ie.html": "f02aa74c34fdf60f84a56ddfd6a42476160bd1ec",
 "dist/mappo-0.1-dev.4b.html": "b70edb54efa2384f792ff83ec38dce3303f31dcb",
 "dist/mappo-0.1-dev.4c.html": "2baefc45f5d36dbcd67a752bdb08009a2a465098",
 "dist/mappo-0.1-dev.4d.html": "caab7f60aa36a7aff45b766370ec4bd06ddcbe8b",
 "dist/mappo-0.1-dev.4e.html": "f28d75d208b787376e7cc134191c6a5740f12140",
 "dist/mappo-0.1-dev.4f.html": "b4d0563596cd950994fa407bea05bd8bc7cf3de8",
 "dist/mappo-0.1-dev.ui5b.html": "c3f1deb40ae0b80da59ed5dfcb291a0a157e3a91",
 "dist/mappo-0.1-dev.ui5c.html": "8ea128d8be1fa00d09ba36adc6fff521d095fd48",
 "dist/mappo-0.1-dev.ui5d.html": "822c752b6177ba678ba1ae5e1d9217827a471940",
 "dist/mappo-0.1-dev.ui6a.html": "36ce502b3d05582db42705928185b5c79f9cf50b",
 "dist/mappo-0.1-dev.ui6b.html": "8cd137fbc0ae3f7391d86e7111695e8047f0e785",
 "dist/mappo-0.1-dev.ui6c.html": "9bf088b56e2431e64f555b773ba914ada1cb0813",
 "dist/mappo-0.1-dev.ui6d.html": "65c11d52db1cafd764e297bf3947a3502a3c5de7",
 "dist/mappo-0.1-dev.ui7a.html": "aa63b83a49ee06ceb6675eaa2751fd03bc82bb81",
 "dist/mappo-0.1-dev.ui7b.html": "3d6278ea9241bced88ad8142c0a6aa80d985f30f",
 "dist/mappo-0.1-dev.ui7c.html": "622b34b28f4fddbff001c4db164a92c431e13b4d",
 "dist/mappo-0.1-dev.ui7d.html": "12baf5b3ea1cc27c2d1780cea91c2c593fd23546",
 "dist/mappo-0.2-dev.a1.html": "2299f974d7c1d6236c3f9ad52683a7b220ad13b1",
 "dist/mappo-0.2-dev.a2.html": "1dec8b80f52760b6ebb5abd795fc3fd5a2084e44",
 "dist/mappo-0.2-dev.a3.html": "52355b3c75f839f8ef7fb0aaa61154a1f4c052b0",
 "dist/mappo-0.2-dev.a4.html": "f694fec5021ff943ef1b8c1ce2268007dd84f85d",
 "dist/mappo-0.2-dev.a5.html": "c87c94cc7d10b032dec9e89bb77cecfe4b625bb3",
 "dist/mappo-0.2-dev.b1.html": "6287335efb5085ff6467762525cfb0ae62b130b1",
 "dist/mappo-0.2-dev.b2.html": "99a776b6bc0cae97b6ff1dcb5adce84d1709168b",
 "dist/mappo-0.2-dev.b3.html": "1bfa234757bbbc3ed6cb20214c2e398276fc8a82",
 "dist/mappo-0.2-dev.b4.html": "a713de34453465063abbf3bfc91a76350f72b301",
 "dist/mappo-0.2-dev.b5.html": "fcb2f9bf83082bc6f853fd1a7668ff47351127de",
 "dist/mappo-0.2-dev.c1-roadfirst.html": "8a2ca073c8417ccf8dfbc36b76130260516e7a64",
 "dist/mappo-0.2-dev.c2-reflow.html": "eca76d8934725ff4ef221b670ded1acc2c3f78d8",
 "dist/mappo-0.2-dev.c3-adaptive.html": "2d92931885c5586857b5c99a844465d3968c9271",
 "dist/mappo-0.2-dev.c3-buildings.html": "e3a81cbe967da48df8cdc61de492e51a6565531b",
 "dist/mappo-0.2-dev.c3-topology.html": "c1b8e76fe0f9381752370b026d31a1ce896f81da",
 "dist/mappo-0.2-dev.c4-shaping.html": "84a9a70f4bca3c6607c60edafeb3f741d539fb04",
 "dist/mappo-0.2-dev.c5-buildings.html": "6d973e6bf3c7ac24df66aa9266a4b38985291307",
 "dist/mappo-0.2-dev.c6-road-editor.html": "6444ed93b0484946231d8dfb14180fd3f52554e5",
 "dist/mappo-0.2-dev.c7-finalization.html": "6f6abe560d0dfb6b1d3ce1aaba9876f0ff4ad419",
 "dist/mappo-0.2-dev.c7-junctions.html": "86ee9b94af9237e5b40aa44cd89f9b36e51bcdf5",
 "dist/mappo-0.2-dev.c7-p1.html": "f84aaf3d48bc66bec0d6e32421618041487d3435",
 "dist/mappo-0.2-dev.c7-p2.html": "bf0bf2ce0b217675c9ee998b11c6e436b92ae1bf",
 "dist/mappo-0.2-dev.c7-p4.html": "8cd483113ed5546653afd4ff4f190da3b811a175",
 "dist/mappo-0.2-dev.c7-p5.html": "81520a61720b79df5b1f81bdfb6cd6c84e1280b0",
 "dist/mappo-0.2-dev.c7-p6.html": "b0b36dfc3cd0423b425f65fe520b566c3458df20",
 "dist/mappo-0.2-dev.c7-p7.html": "7ffd946e680894359882047929df335fab9941d7",
 "dist/mappo-0.2-dev.d1.html": "27f30c86b0e2f923435fae05330a4fb127bff1b2",
 "dist/mappo-0.2-dev.d2.html": "732b3c9d1cc7b64b390015dbde9d5c6ba9295533",
 "dist/mappo-0.2-dev.d3.html": "625c38acc6d71153cd09f3160dfe9e5dcb455acc",
 "dist/mappo-0.2-dev.d4.html": "fdd7d67c3c233438514c8b853e98924ae11ed201",
 "dist/mappo-0.2-dev.e1.html": "20bc975a122f4ca87c7e2dcfdb47e3e69f61fc20",
 "dist/mappo-0.2-dev.e2.html": "1860dc14cb7ede218bd717cacf96b47cf8deba19",
 "dist/mappo-0.2-dev.e3.html": "2016812a791f23380d8b68b274f47126dc6c5aee",
 "dist/mappo-0.2-dev.e4.html": "a392b332a561ccff6bb35b3ef14c3a92620c9fab",
 "dist/mappo-0.2-dev.e5.html": "d83f801a5f946c1dfa14f582fb743c1e084ec10b",
 "dist/mappo-0.2-dev.f1.html": "761312dc914e2703fe7624f03ec1b81618d07c4b",
 "dist/mappo-0.2-dev.f2.html": "ac8984793de4f5b258db159caf96c71ca8e89d3b",
 "dist/mappo-0.2-dev.f3.html": "05a57ccbbab3437a9b5a4c0816fe714c42f86115",
 "dist/mappo-0.2-dev.f4.html": "ed2a1a4a4a6008f2c50930763137d056a699ce29",
 "dist/mappo-0.2-dev.g2.html": "f6d6c2946f46dfb6f36f783776f226fe11bb120c",
 "dist/mappo-0.2-dev.g2f.html": "90abc8fd48c2fc8c2d237afefde1603454654168",
 "dist/mappo-0.2-dev.g3a.html": "162ed960cd56a1349c156e70aeb00bcbd205458b",
 "dist/mappo-0.2-dev.g3b.html": "c66ce6dcf473c613c188255d0f570dcc3fcc7254",
 "dist/mappo-0.2-dev.g3b2.html": "ccb543d1ee2e5502acac09f14b8b059553fd02ca",
 "dist/mappo-0.2-dev.g3c.html": "ba487e5f44bcb60d4706d9e1478fdb34ebd3d175",
 "dist/mappo-0.2-dev.g3d.html": "110345dcadc33a94acc9b211ee2b910b0305d627",
 "dist/mappo-0.2-dev.g3e.html": "9e829640c7432021dcadb1e48138944dd2165349",
 "dist/mappo-0.2-dev.g3g.html": "836fa4088fc83a9e04c098c7bd51bfcef7f66809",
 "dist/mappo-0.2.1-dev.html": "eb8057b1ed2a38870164d466c1b3398e52560728",
 "dist/mappo-0.2.10-dev.html": "f6be42b4a89260d3faba39b7b11639bc20166c3d",
 "dist/mappo-0.2.11-dev.html": "560126caee4e291a333dd02ec15563f1786836ee",
 "dist/mappo-0.2.12-dev.html": "929aaf4db5b7ae4e375760cd48b71636470d7df3",
 "dist/mappo-0.2.13-dev.html": "5eb381a8579342baafa93be3f3f082faf65a3de9",
 "dist/mappo-0.2.17-dev.html": "0932f35605c3ae68a9655b7d33577ac062ef359a",
 "dist/mappo-0.2.18-dev.html": "a14275fd215c3631c72292486c7a0a4c78a3a048",
 "dist/mappo-0.2.2-dev.html": "7854388fcdbe3d82c465d694272453d93b793a9d",
 "dist/mappo-0.2.20-dev.html": "675dd8d294f17c5d747467680388814b961de70a",
 "dist/mappo-0.2.21-dev.html": "2230fe1a7085c67f61d337e5e3e98570f8f08dec",
 "dist/mappo-0.2.22-dev.html": "31608d49ec99ca38fe61caaa78370ff5042087af",
 "dist/mappo-0.2.23-dev.html": "0c48062c5abdcfbf9b1316fa5cb75ffa51787b43",
 "dist/mappo-0.2.24-dev.html": "51a596f6ba0b6af31b462024b3a3bd6b628f27d4",
 "dist/mappo-0.2.3-dev.html": "412ec3d9e0adb38bc61c7dec6f988e90b14464e9",
 "dist/mappo-0.2.4-dev.html": "73627e5be29cd55584d580b37b5c4aa8827ef18f",
 "dist/mappo-0.2.5-dev.html": "a85b48f7fdf6767aa9ac477578476b055461e21d",
 "dist/mappo-0.2.6-dev.html": "b4e51d9e5b7e386468f39082c4656a6f0c9f8bc4",
 "dist/mappo-0.2.7-dev.html": "9f85560ce335c5753c484431226e9627420b414b",
 "dist/mappo-0.2.8-dev.html": "d18bcb26cdf69bcea8bf8b5a9135efce5c80db31",
 "dist/mappo-0.2.9-dev.html": "8abb9e66eeb22134ba026d172d0c9b3ed2905dab"
});
const distCompanions=Object.freeze(["scripts/development/native-retirement-permit.mjs","scripts/ci-focused.mjs","tests/ci-focused.test.js"]);
const distManifest=Object.freeze({...PILOT_FILES,...DIST_FILES});
const sortedKeys=o=>Object.keys(o).sort();
const samePaths=(a,b)=>Array.isArray(a)&&a.length===b.length&&JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
const distPaths=sortedKeys(distManifest);
const onlyDeletes=(rows,paths)=>Array.isArray(rows)&&rows.every(r=>r?.status==='D')&&samePaths(rows.map(r=>r.path),paths);
export function exactRetirementPaths(paths){
 return exactPilotPaths(paths)||samePaths(paths,distPaths);
}
function snapshotMatches(snapshot,manifest,missing){
 return snapshot&&sortedKeys(manifest).every(path=>Object.hasOwn(snapshot,path)&&snapshot[path]===(Object.hasOwn(missing,path)?null:manifest[path]));
}
export function verifyDistributionRetirement(e){
 if(!e||e.branch!=='feature/new-world-native-foundation'||e.archiveTree!==PILOT_ARCHIVE_TREE||
    e.pilotAncestor!==true||e.distAncestor!==true||
    !snapshotMatches(e.archive,distManifest,{})||!snapshotMatches(e.pilotApproved,PILOT_FILES,{})||
    !snapshotMatches(e.distApproved,distManifest,PILOT_FILES)||
    !snapshotMatches(e.current,distManifest,distManifest)||!onlyDeletes(e.cumulative,distPaths)||
    !Array.isArray(e.push)||!Array.isArray(e.pushPaths)||new Set(e.pushPaths).size!==e.pushPaths.length)return null;
 if(snapshotMatches(e.before,distManifest,PILOT_FILES)){
  // This expressly authorized atomic transition is bound to the exact
  // approved parent, and admits no unrelated modifications.
  if(e.base!==DIST_APPROVAL||e.singleParent!==true||!onlyDeletes(e.push,sortedKeys(DIST_FILES))||
     !samePaths(e.pushPaths,[...sortedKeys(DIST_FILES),...distCompanions]))return null;
 }else if(snapshotMatches(e.before,distManifest,distManifest)){
  if(e.push.length||e.pushPaths.some(p=>Object.hasOwn(distManifest,p)))return null;
 }else return null;
 return [...distPaths];
}
function readRetirementTree(git,ref,manifest){
 const result=Object.fromEntries(sortedKeys(manifest).map(p=>[p,null]));
 const raw=git(['ls-tree','-r','-z',ref,'--',...sortedKeys(manifest)]);
 if(raw!==''&&!raw.endsWith('\0'))throw Error('Malformed retirement tree');
 const seen=new Set();
 for(const row of raw.split('\0').filter(Boolean)){
  const m=/^100644 blob ([a-f0-9]{40})\t(.+)$/.exec(row);
  if(!m||!Object.hasOwn(result,m[2])||seen.has(m[2]))throw Error('Invalid retirement tree row');
  seen.add(m[2]);result[m[2]]=m[1];
 }
 return result;
}
export function inspectApprovedRetirement({git,ancestor,branch,head,base,pushPaths,baseline}){
 if(!sha(base)||!sha(head)||baseline!==PILOT_ARCHIVE)return null;
 const diff=from=>parseRetirementDiff(git(['diff','--no-renames','--diff-filter=DT','--name-status','-z',from,head,'--']));
 const cumulative=diff(baseline);
 if(onlyDeletes(cumulative,files))return inspectPilotRetirement({git,ancestor,branch,head,base,pushPaths,baseline});
 if(!onlyDeletes(cumulative,distPaths))return null;
 const parents=git(['show','-s','--format=%P',head]).trim().split(/\s+/);
 return verifyDistributionRetirement({branch,base,cumulative,push:diff(base),pushPaths,
  singleParent:parents.length===1&&parents[0]===base,
  archiveTree:git(['rev-parse',PILOT_ARCHIVE+'^{tree}']).trim(),
  archive:readRetirementTree(git,PILOT_ARCHIVE,distManifest),
  before:readRetirementTree(git,base,distManifest),current:readRetirementTree(git,head,distManifest),
  pilotAncestor:ancestor(PILOT_APPROVAL,base),distAncestor:ancestor(DIST_APPROVAL,base),
  pilotApproved:readRetirementTree(git,PILOT_APPROVAL,PILOT_FILES),
  distApproved:readRetirementTree(git,DIST_APPROVAL,distManifest)
 });
}
