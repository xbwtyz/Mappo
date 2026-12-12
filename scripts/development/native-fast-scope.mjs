// Only reviewed, single-purpose modules can use a focused browser journey.
// Keep the original Scout for broad edits and anything outside this list.
const profiles={
 controls:['preferences','tools','vertices','editor-commands'],
 water:['water'], stamps:['assets'], imagery:['imagery'],
 palette:['palette'], ground:['ground','ground-paint'],
 exchange:['style-exchange'], handbook:['creator-handbook'], scatter:['scatter','scatter-editor'],
 '08b':['appearance-editor','appearance-paint'], '08c':['artwork','artwork-editor'],
 '08d':['matching','matching-editor'], '08e':['artwork-import','artwork-importer'],
 '09a':['artwork-pack','artwork-pack-editor'], '09b1':['canvas-preset','canvas-preset-editor'],
 '09b2':['theme-editor'], '09b3':['scatter-preset-editor'],
 '09c1':['preset-updates-editor'], '09c2':['artwork-updates','artwork-updates-editor'],
 '09c3a':['theme-update-editor']
};
const reviewed=new Map(Object.entries(profiles).flatMap(([profile,files])=>
 files.map(file=>['src/native/preview-'+file+'.js',profile])));

export function fastBrowserScope(paths){
 const runtime=paths.filter(p=>p.startsWith('src/native/'));
 if(!runtime.length)return null;
 const selected=[...new Set(runtime.map(p=>reviewed.get(p)))];
 if(selected.includes(undefined)||selected.length>3)return {mode:'scout',profiles:[]};
 return {mode:'focused',profiles:selected.sort()};
}
