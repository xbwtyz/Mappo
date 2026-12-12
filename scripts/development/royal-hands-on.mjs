import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {resolve,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {buildNativePreviewGraph} from './native-standalone.mjs';
export const HANDS_ON_BASELINE='7cfbed53d493a655af1598655b1c797726250843';
export const PLAYABILITY_BASELINE='ba173ca9367adc40ea7d26d5e6d0a473f4ae83d6';
export function buildHandsOnBaseline(){return buildFrozenBaseline(HANDS_ON_BASELINE,'d0588683fea4a1288431ae68a57ffd234d610cbabf7fb80c56d4d6334cf4241e');}
export function buildPlayabilityBaseline(){return buildFrozenBaseline(PLAYABILITY_BASELINE,'e5199ab7f154aa193eae5b4b2584a5fed66468275d1e0f8369b1de670ac5389e');}
export function buildRoyalLawBaseline(){return buildFrozenBaseline('af8920a29110a4662a720836c8121acea8505638','a9adf030185e70dfa4787d9e5d89ee6cd101c1f9159cc36ddb804354cd07dcce');}
export function buildWatersBaseline(){return buildFrozenBaseline('e2a15428b27275ffa5f27e5effe5e727da457bfb','d5ad48f7db4be38825ab3924858fb433d045b7d32a3e19e43895ac9b588aed7c');}
export function buildBridgesBaseline(){return buildFrozenBaseline('3f3e2857dbe57995c8d0a325ed9c2f9ac9eaa651','2e5c8555568880478677ef29003f5642440191d4fdeecb3d05a878b3fdcebea9');}
export function buildAutomaticBridgesBaseline(){return buildFrozenBaseline('019fa3d673d7f0a8f1fcd71cdccc7bf47b4366e0','388ef66b87283eb235875a18c7d5c0e52f7bc0708b46048efb65ec678135c053');}
export function buildBridgeApproachBaseline(){return buildFrozenBaseline('a206532c81afdc3711c97fe0f1cad009ed8b1a87','33626148be54d4110b237c2161a9e7ab1c5a49c9a2c00923916a8058bca5018f');}
export function buildBridgeStationBaseline(){return buildFrozenBaseline('0957f538839797060b43c06e67fc25359bb456ca','1848ac23deba0e5acfb34d2c624eae8f7e4f02600c000bbf84cc44af0dc0ff30');}
export function buildBridgeMoveRepairBaseline(){return buildFrozenBaseline('126a81d6a7aa7d302434f08b465608088ef406b4','6a252bac6699818348c627c6ab440f678972b1603aa9f42d58093e0251ba27f9');}
export function buildWaterMovementBaseline(){return buildFrozenBaseline('2f232cdb27c35835b6ea6b7d4100bfefceccdec3','8f023ba448101f87bf415cb844bd2782174f0c094b30883c68328fd70dbd01e8');}
async function buildFrozenBaseline(revision,expected,rendererReference=null){
 const root=resolve(fileURLToPath(new URL('../../src/native/',import.meta.url))),overlay=resolve(root,'engine'),repository=resolve(root,'../..'),gitArgs=['-c','safe.directory='+repository,'-C',repository],cache=new Map(),hash=x=>createHash('sha256').update(x).digest('hex'),source=p=>{if(!cache.has(p))cache.set(p,execFileSync('git',[...gitArgs,'show',revision+':src/native/'+p],{encoding:'utf8',maxBuffer:8*1024*1024}));return cache.get(p);};
 const m=JSON.parse(source('engine/manifest.json')),names=new Set(m.modules.map(x=>x.name));for(const row of m.modules)assert.equal(hash(source('engine/'+row.name)),row.sha256);
 const renderer=rendererReference?execFileSync('git',[...gitArgs,'show',rendererReference.source+':src/native/engine/preview-renderer.js'],{encoding:'utf8'}):null;if(rendererReference)assert.equal(hash(renderer),rendererReference.sha256);
 const html=await buildNativePreviewGraph(file=>dirname(file)===root&&names.has(basename(file))?resolve(overlay,basename(file)):file,file=>rendererReference&&file===resolve(overlay,'preview-renderer.js')?renderer:dirname(file)===overlay?source('engine/'+basename(file)):dirname(file)===root?source(basename(file)):readFile(file,'utf8'));assert.equal(hash(html),expected);return html;
}

export function buildDryBridgeBaseline(){return buildFrozenBaseline('a39ccb4c354ff8aa646ac18c3b45fcfacb8c8c27','c1c6ba81b33bd9e62f2f5aeb83d374e0c3732199dea9029c4be4ea17f15e5eeb');}

export function buildUsefulDiagnosticsBaseline(){return buildFrozenBaseline('9e021a53de1cc4a1626b31b3552fe9153b128180','261b61a49f400b25b1786309f8fa565a1c55b855d0a57205ed0b935da6ee3aba');}

export function buildGroupBridgeBaseline(){return buildFrozenBaseline('ccf9502133e6a4b39cc3036fd0a191cca7337ef4','8a40707701e9790dd420338009aab1d30744c6ea37c29f8cfc52d1153a1b4f62');}

export function buildSharedBridgeJoinBaseline(){return buildFrozenBaseline('6429dfba3aa217749ebd3c78c92674708b0dca50','518f3ca9d029c5b31d43fbae90908e7da8dfc4b09cee5c7da70901549b609743');}

export function buildStubFollowersBaseline(){return buildFrozenBaseline('7599777c13e0030170d4231e65995435e5f286b5','ccd8129ed852b3a5994f5696709eeb4d0cd910d3f34f6ec2e111d6741c21eb1c');}

export function buildMovedCrossingBaseline(){return buildFrozenBaseline('6990fca1ae18762e670a5b03b71f3cc5500ee975','f56aecc8f492825789fc6d2220224328761c57e4ae36f6ce62530e8fd724430c');}

export function buildBridgeWidgetsBaseline(){return buildFrozenBaseline('2e347bf4c448861003c039d9532c862c54fb5244','e6475891f6de427396b08c04b612d59d68820d9c556a68bc6174cd97aeadb0cd');}

export function buildBridgeMiddleBaseline(){return buildFrozenBaseline('5a7e73f5604e60aa0f1a22a6bf1714969eedaebe','ab0affb774d35b90a55cb6554334f23c28947c3d9057ae41253efbe14f15ab1e');}

export function buildWatersLifecycleBaseline(){return buildFrozenBaseline('bfe2a32b2248f41682323c1ee48c1f897166e375','0297e6d9ac015ebf7f40e75dfad33673ab857f24b68fe43f63956cb2c451194e');}

export function buildWetJunctionBaseline(){return buildFrozenBaseline('85dd7f7d101cdf73b5a7a74e07fe8be31b41e422','55f1e7e37027e985bf44fa473b04c1321357608531d9600ccca2a2248f9d4455');}

export function buildWatersTwoKBaseline(){return buildFrozenBaseline('b8f013c16b7280effd2c7fe9f69f84b5d1611dba','684b12362c1fb49a47d026a1508501ce59d2b0bb67a6785096d6e738dab32cc2');}

export function buildWaterUsabilityBaseline(){return buildFrozenBaseline('86bf8869a8a7c709ae424106be92afce738eb20b','ce17712330aa6b3f9605eb3d044568a862e42dd8abb7ab355dc03d0fcff90a49');}

export function buildDryCarrierBaseline(){return buildFrozenBaseline('3d5f49a66cb974aab54849fb446805ac8464a4c8','3472eae0bc44be1f1848abd94f4c9307d71485201282c5bd05f813c5ef2529a2');}

export function buildShortCarrierBaseline(){return buildFrozenBaseline('8505118aebc9e70c13bd16398fc748b1343840c0','6e675fc1f0a4313996254e6c877e762dc428150848209b11af3bddbf9fa53444');}

export function buildMultiBridgeBaseline(){return buildFrozenBaseline('a201d9d5ddfc14a41854a1521fb75f628a403be8','e983a48ae0c882ffc22404146260cfed0bb154de9f6a36e948e4e3bd97dd67b3');}

export function buildDryRouteTailBaseline(){return buildFrozenBaseline('7e0adb9ebbecf735c4273a85d6a5bd174959bbda','608daef84377e37921cae86c5ceba6d4ee181c140251a2082ff8563084c5f779');}

export function buildBridgeMatrixBaseline(){return buildFrozenBaseline('ebff0b5dbbcf5aa4b5f427cad42414e434cc10e6','b8a4d705e0a494e74daebf15b4595b51fd7b13ea7f17f45392b8e58bc510f249');}

export function buildRoyalAssetsBaseline(){return buildFrozenBaseline('ec9668722844d146d1c23c6c78c955cd7fb60127','ca8148fe7278282d2370f30223f5b9e506ee439ad6e06049554bdb022f23d053');}

export function buildStampWorkflowBaseline(){return buildFrozenBaseline('52788abbc24e8718ba947d3429c8743e819bbb18','3657bc6fad9359f99fcc29826031c914aa01bd0dc5dd199ca350de7f287e8c94');}

export function buildIndependentCreationBaseline(){return buildFrozenBaseline('494e196773075ca9ee27150d52c2fe366c115d8b','6c861fdf6555877c71c71a715f0c7c8f849fc01ff09e8b0dbc1a032bf0383485');}

export function buildAcrossKingdomsBaseline(){return buildFrozenBaseline('d463eef29e80e6a8e1a8561967be02e880d6f411','3c95180d350a4329c3219422284176ad1f27885103f86eff49efcdf7d26e5d13');}

export function buildCollectionManagementBaseline(){return buildFrozenBaseline('79620c49213858a3987ed9b2617910423ebb6e27','d4e8d74eb5ba4302f25a6f3cada1c9e3753d58ddb33769d901d1e2cabc8039f0');}

export function buildFunctionalStampsBaseline(){return buildFrozenBaseline('4aa577fb754e69c1fa5235bdb3dc6641eb1424b4','37155ac960493dc494c5d84785462506be091dcd307c1646d398d0e28fc2b5b6');}

export function buildEntranceStampsBaseline(){return buildFrozenBaseline('faf9483fd9bd593ff2ba79a244394c31878d5dce','5f79b88c6ecc2eea6c5a9f6ffc19343be8aa11662c6bbcc10901cfb0de8cac4f');}

export function buildStampPreviewControlsBaseline(){return buildFrozenBaseline('d7c02fdbadc59638fe34a684bce003b787ce4cc4','76506b20a1d32d0a462183cefb413ad32896c9f0c996ce5bf71ea426e4926bfc');}

export function buildStampFrontageBaseline(){return buildFrozenBaseline('3d5f4b933e7f111083d0a84c12eb5bfdc6838e42','b099ded4e67e2daac6e4032bb2d164c0a8c7115272568e644b19672552f06464');}

export function buildFunctionalAssetsExchangeBaseline(){return buildFrozenBaseline('ab3924da4db40dd2439c66030a20b338321338f8','5f2e90ee34f1d8fe2984b178da8a0251b1d47a1dcf233bc051157aa1a615932f');}

export function buildPaintedFootprintBaseline(){return buildFrozenBaseline('c8a2f9518fd16bfbb37d90dcf6402914596d0543','edcd61473b57db0441b0abc6ef4d50a0e4b107abadfc6b860d58c7c4b26a6707');}

// Qualified RI-01 plus live physical-footprint preview, frozen before RI-02.
export function buildArtistHandBaseline(){return buildFrozenBaseline('bab85d9f9287b00235a8db29fea85fb2f3b54b9b','562731afa2571b981bd856f2719efbb9399e902b673e7edf7870b2fcafc59952');}

// Qualified independent artwork alignment, frozen before illustrated stamps.
export function buildIllustratedCollectionBaseline(){return buildFrozenBaseline('4f9221efd4ba27b655746c7e87a11800ee8d8806','0fbc67d30438cf92ac7d76a461b53a839a893d03e02f4264cbb0206f3e8915aa');}

// Qualified illustrated stamps and shared artwork, frozen before portable packs.
export function buildPortableIllustratedBaseline(){return buildFrozenBaseline('152b24e37ce833219ac7562b4f0972dae498bb79','fc2c325d1e7653424254fd2f108f3a12227c76312826ec450acd70d0d16e515a');}

// RI-04 runtime and RI-05 infrastructure frozen before the Palette foundation.
export function buildPaletteFoundationBaseline(){return buildFrozenBaseline('9f820f55d3cf7d7b0e23deeef536154a690fd4d0','9ddf6bff892aed27e464369585a0a346c304f8e7ce98513ac2b312034e13dcfb');}

export function buildArtistsDeskBaseline(){return buildFrozenBaseline('927b5b1c025f3b70e6d689c6ce33517202f431b5','cb0b5d36bcc2bd81c16c71c2e6a715ee6274578ed76ad501359fc450fd324433');}

export function buildDistrictTapestryBaseline(){return buildFrozenBaseline('1664b0954124d9048af12aa8037383d802cc9685','85e8ea13ca6c965139ce915530711a044b97caaf10c71ec612a43c7882f75de9');}

export function buildPaintedGroundBaseline(){return buildFrozenBaseline('3c2075226c0c7e335ed6bb4d8518a1b86ee6d43c','3f915b9674c44c5226c79ff9d9ca6e0106a70cb4abd6f54e324a3fb80527178f');}

export function buildLivingBrushBaseline(){return buildFrozenBaseline('6fd4cb8c8289da2fc8c0e22ffbce3c9a209028dc','2099b9908db410b5b9616655276aa24d1ed9f741640e72f412a2ed35a0e05d28');}

export function buildDressedHighwaysBaseline(){return buildFrozenBaseline('8eaf0ee789ff03bf89c91c18ce499dc89115d871','784b7cd51af0e3fd1c158185fdafbbff35d6fbeec8113325abfa2b18976e61c9');}

export function buildPaintedWatersBaseline(){return buildFrozenBaseline('84e17090b9525d3e64cb5d117f504ffdfedc0ad6','59780fcebbb80449a977b7540defae14b51bb8068b282cdf4210cf4f811ef731');}

export function buildStyledKingdomsBaseline(){return buildFrozenBaseline('aab222f028eac8666efe259abaca72ee5224e953','c1d211fa121b2c8f251737281924c3d16baf68c2939e4aa433b867dbb2922537');}

// RP-08 artifact retained exactly; its first full run had a routing-test failure.
export function buildCreatorsHandbookBaseline(){return buildFrozenBaseline('72a924b821508db7c39fde9ad480f96177defecb','7ae437ee0abf2089f169d11fca7637dd476e0f69ea01a17031d299f5a5670f75');}

export function buildPackDefaultsBaseline(){return buildFrozenBaseline('86cda0ccfd0dca311c1cf52f1a5343c10013fcb8','53f2939393d4124dc2ed4dddf9b6a2c900423e2582693d1965be544696afed00');}

// Retain the pre-deformation whole-pack artifact even though its first full run failed.
export function buildBoundaryArtworkBaseline(){return buildFrozenBaseline('dd5acc5861200ed1ec19ebef97eb48c763f82d1e','9fd6b27ae6ee9406789f4f3e7ae92d916e922ce75fdebd3ffe1795de141fa351');}

// Preserve the final Palette and its immutable pre-repair render reference
// when later presentation batches change the current UI/composition graph.
export function buildRoyalPaletteBaseline(){return buildFrozenBaseline('02a16805c7dfce27d8b02be478974b7bf21a939d','19fefc4aee8c4effa492d006c0e68fe6223476f628c2182675482fb6dad7c884');}
export function buildRoyalPaletteReferenceBaseline(){return buildFrozenBaseline('2493d16126f29530fa44fead640d2d33c9b80fc4','a5c6fbd89204f581c2b24b4f04b45a673b0731b632bdd10b8f2a3a6032124bf2');}

export function buildRoyalCanvas02Baseline(){return buildFrozenBaseline('d60665a1b9a0b71433945249f47208152e52063a','399a3762a331d6999190b1c6c3c0826e157f090bb6d0ad373d262867d0616365');}
export function buildRoyalCanvas02ReferenceBaseline(){return buildFrozenBaseline('d60665a1b9a0b71433945249f47208152e52063a','4863e2e85d44df8b95eabffa38bf1a7f3f73bf887581ea6b6d4f549c60b12449',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}
export function buildRoyalCanvas03Baseline(){return buildFrozenBaseline('7f4318bc8a218c4fe7574070c6177e08be3a4b27','af41c9b6fbd056223937d791887ade7357212f418361cac1c1810773d4589deb');}
export function buildRoyalCanvas03ReferenceBaseline(){return buildFrozenBaseline('7f4318bc8a218c4fe7574070c6177e08be3a4b27','daa9f4dfec397a8a41a7a068b3e5317bd2af86de9f16fc906133ae127c97bbcb',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}

export function buildRoyalCanvas04Baseline(){return buildFrozenBaseline('5c79c95a44f42d869473ba849dbb382a0798d796','c19884a2f119330ac2d67ed45bf7629075688ccc7e3a80e299be77e7cab85184');}
export function buildRoyalCanvas04ReferenceBaseline(){return buildFrozenBaseline('5c79c95a44f42d869473ba849dbb382a0798d796','b74d815183fe3864747327f00fc669870caf6521260e9ed1b0832bd846491516',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}

export function buildRoyalCanvas06Baseline(){return buildFrozenBaseline('e29a436bbc17f7e9bb907a805da6d4eb69136a1a','d0582057c873e3ad072adaf2470bc279a62e05fce739e6c674ec4734c23b3bc4');}
export function buildRoyalCanvas06ReferenceBaseline(){return buildFrozenBaseline('e29a436bbc17f7e9bb907a805da6d4eb69136a1a','cb705371827c4939a5b1579048c8c5c8fa8ce50e7807a1b89c13e16d3fa84ab4',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}

export function buildRoyalCanvas07Baseline(){return buildFrozenBaseline('884ae0863f3d14cdadcb9622ee6aa3abd81c56c6','0c481cdf821fca73c9226e31690e44d49d612176e06aec94816bb8f0b267c409');}
export function buildRoyalCanvas07ReferenceBaseline(){return buildFrozenBaseline('884ae0863f3d14cdadcb9622ee6aa3abd81c56c6','36045ae6e7239c42c443771b1b7400433bce285e729a6ff1b2ea7129150e1162',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}

export function buildRoyalCanvas07PolygonBaseline(){return buildFrozenBaseline('b54c6a4de7331aa422f29972916caa765775521a','abb217840d7c9983665c3dc3587bd92f661bafb19aa570fbbc0fe18e6d026b4a');}
export function buildRoyalCanvas07PolygonReferenceBaseline(){return buildFrozenBaseline('b54c6a4de7331aa422f29972916caa765775521a','382d57057d0b945b1fdc67eaceb24c7ef3359c4b907185c838441fc699119af2',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}

export function buildRoyalCanvas07ControlsBaseline(){return buildFrozenBaseline('ec85357c7a770c1205ecebd1e4e690b1303c72d5','7779ae78e0e62943c299d03863cbdabe8faffc5440c63fb51ea382f35277bcbb');}
export function buildRoyalCanvas07ControlsReferenceBaseline(){return buildFrozenBaseline('ec85357c7a770c1205ecebd1e4e690b1303c72d5','03beffa11741aedefc1b81ded85a7b365bbb8fc66c41cc4f984211eb89a27ac3',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}

export function buildRoyalCanvas05Baseline(){return buildFrozenBaseline('43b00ff4cbfeb17abe0eb19dc24e3a0d25e580a2','0b2f39aa559801dab361d92e50e8af76303a349022240a8d97dcbce2e249c3ff');}
export function buildRoyalCanvas05ReferenceBaseline(){return buildFrozenBaseline('43b00ff4cbfeb17abe0eb19dc24e3a0d25e580a2','6b7d3cededce24766697acfba309e11b28d9d4c30aa1038f2e278468e63ca0e9',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}

export function buildRoyalCanvas08BBaseline(){return buildFrozenBaseline('25397b81d42310c09e6b621323075fbf2376fb69','480130062c8dc657f0f8def16377e54c902f7243efa0575af86b95f5c09529fa');}
export function buildRoyalCanvas08BReferenceBaseline(){return buildFrozenBaseline('25397b81d42310c09e6b621323075fbf2376fb69','c5d6a0b20833da67f742f05af572dea80a6cf2aae51a68f8e3ed00eac7558a50',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}

export function buildRoyalCanvas08CBaseline(){return buildFrozenBaseline('02d8f5a323736b08ebbe4e5d94afc7dd577fbe47','14680e753409e820fff01aa02e8738ae55bd33c8ec6f0af0ca1960ea010f844c');}
export function buildRoyalCanvas08CReferenceBaseline(){return buildFrozenBaseline('02d8f5a323736b08ebbe4e5d94afc7dd577fbe47','2d0d35697ecf32c7be059770a2e7c4dd0415dbf42162feb16c45f11583246299',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}

export function buildRoyalCanvas08DBaseline(){return buildFrozenBaseline('93acb4b389849ab9daa5f9ed384b194686e4a8dc','b7d60d6b03f02272a93ad85009da5c99b600c31c7f15886d3c88329bcc39d335');}
export function buildRoyalCanvas08DReferenceBaseline(){return buildFrozenBaseline('93acb4b389849ab9daa5f9ed384b194686e4a8dc','223f22876d85f04742c91a5ffda9f5701489fc13170640fdc7b33afed6d33bda',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}

export function buildRoyalCanvas08EBaseline(){return buildFrozenBaseline('6ab9b3dc21305edfe53206ef3c25bd1375b25d1f','df2242e23dbc01e8f62b79fed3889039f72aec6b729081d9ca36ffc47fe4d657');}
export function buildRoyalCanvas08EReferenceBaseline(){return buildFrozenBaseline('6ab9b3dc21305edfe53206ef3c25bd1375b25d1f','cefa6364c6ee5ffdc38e348f77dc2840f0423002e46450049ec3ed01c5e3379b',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}

export function buildRoyalCanvas09ABaseline(){return buildFrozenBaseline('57e5639dc438317d76bbf11d66b537001a57c475','aefc090ce9fd7b804ec01944b1ef12f01e4ac750122cf3c1c4a39a04e31da87b');}
export function buildRoyalCanvas09AReferenceBaseline(){return buildFrozenBaseline('57e5639dc438317d76bbf11d66b537001a57c475','a85edc207db2bd870450a13fee362109a2ce36470880cf7bd5e4b37228999423',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}

export function buildRoyalCanvas09B1Baseline(){return buildFrozenBaseline('c88a3f044803f41a78a2c934f05a1b4b3cbe45c9','6465f7b04082139fa8033b650f7c5fb1efc3605be9b95cb67bd1be8ad7edd598');}
export function buildRoyalCanvas09B1ReferenceBaseline(){return buildFrozenBaseline('c88a3f044803f41a78a2c934f05a1b4b3cbe45c9','dc8c08ff802306ddb44a2e66265024addac3351fba30c168b019fe1548ab0424',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}

export function buildRoyalCanvas09C1Baseline(){return buildFrozenBaseline('a4fecae3e884f0be29fda68a40ae79b54a806b17','4dfc9d163c37f5bf8b86b283c7c45f6115f0bbbfd82cd7c3fb0a35acd8b6d998');}
export function buildRoyalCanvas09C1ReferenceBaseline(){return buildFrozenBaseline('a4fecae3e884f0be29fda68a40ae79b54a806b17','f70548bb6ff99a3b0313eac43f827e6b6810a3e0ce2fe34502bcc17cd43fc433',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}
// Qualified09C2 predecessor, frozen independently of the maintained theme graph.
export function buildRoyalCanvas09C2Baseline(){return buildFrozenBaseline('507e830dde3d97c026767bad40f40d5ff7868a88','8313d8bff97f7e809b559b9b1cb8bc83a8061dbc99f8067a49388a54cfb0521e');}
export function buildRoyalCanvas09C2ReferenceBaseline(){return buildFrozenBaseline('507e830dde3d97c026767bad40f40d5ff7868a88','6d0f6f97b7d71622a4c10a38ec8589e03d94b4add8648bfdb28a6a388df39f1d',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}

export function buildRoyalCanvas09B2Baseline(){return buildFrozenBaseline('b8a57cd6585d94d306750584d087c6f60aade170','c15a0a0d21fb3f494db41120893be5e540773ef85dd4a4c4de48ce1eb7ddacfe');}
export function buildRoyalCanvas09B2ReferenceBaseline(){return buildFrozenBaseline('b8a57cd6585d94d306750584d087c6f60aade170','1df6ce538697ee6ea56906d7749831f861c4c62d45e6e2d97fec176810241531',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}

export function buildRoyalCanvas09B3Baseline(){return buildFrozenBaseline('48a3f1939fb78e4855a3af012ad06d71d775c685','8b8b4cbb8790e3d48cc025b0efbb2412795bd0eda2bbf5c5f7d00a8c2fab3fd9');}
export function buildRoyalCanvas09B3ReferenceBaseline(){return buildFrozenBaseline('48a3f1939fb78e4855a3af012ad06d71d775c685','23ef7137cde6ee2f6aa1406b89cbb02d09a98908aadf1b3e0a5f7fcab0993afe',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}
export function buildRoyalCanvas09B4Baseline(){return buildFrozenBaseline('f66633a87688cd44118b290007eebb845482a6e6','e3c7c454cdc5aac54c666af52dba2f2a82460b064837a638272e46482e81ab40');}
export function buildRoyalCanvas09B4ReferenceBaseline(){return buildFrozenBaseline('f66633a87688cd44118b290007eebb845482a6e6','7cd91a3432db7881e349f571d5940a2363e5cafab441e500c4f0bf31880bbe9c',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}
export function buildRoyalCanvas09C3ABaseline(){return buildFrozenBaseline('140d75657c3f3bff67e53f6ce03ada2ee9612a6c','8db766f7f32478bfbda28d5f1d5e324e2090dc5c588f422817266ceed94dc4e9');}
export function buildRoyalCanvas09C3AReferenceBaseline(){return buildFrozenBaseline('140d75657c3f3bff67e53f6ce03ada2ee9612a6c','6fc4a326d5b058e36178a2bd7f2b76e6aa1153073c69d421e53b816c723c7ca8',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}
export function buildRoyalStewardship01Baseline(){return buildFrozenBaseline('527852d5b8e61ab205cec0d4a61ca90448592311','9de981533178e7752e112219fb2bb92b94ea1d749407e57d3ad7c91b7852f7f5');}
export function buildRoyalStewardship01ReferenceBaseline(){return buildFrozenBaseline('527852d5b8e61ab205cec0d4a61ca90448592311','2c77557c29acfa1a9c752a5320bb6105b672ee005f42fc28e6db814664014596',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}
export function buildRoyalStewardship01ReopenBaseline(){return buildFrozenBaseline('e49e70b76d34927b493a446c301351546b08568b','affbf279d2959077d7bd6dbf9cc11439fcbedbc3eaf757915846b6b5368c194b');}
export function buildRoyalStewardship01ReopenReferenceBaseline(){return buildFrozenBaseline('e49e70b76d34927b493a446c301351546b08568b','b78f9fa750e413939a4480cdcc08a5b0395f1dfc680c59ad27dc8d8dee36ffb5',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}
export function buildRoyalStewardship02Baseline(){return buildFrozenBaseline('b734daf1a88b213380d4b82cfe5b9f4919250dd4','a47a4012e65b6af3dbc610ab25aeac2ed96588140d23ceae6e1fd5f3b02d8901');}
export function buildRoyalStewardship02ReferenceBaseline(){return buildFrozenBaseline('b734daf1a88b213380d4b82cfe5b9f4919250dd4','62fb37bc39459da8a526d80abac14b7d5e91c74e518d1952d27ca70002d2e5a5',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}
export function buildRoyalStewardship03Baseline(){return buildFrozenBaseline('ae7cb4bad6088cd2d3bf2e40f6ea72962a0b24d2','156c6ac6d029cdc57f5a22a3bba6d6d6dfdbb364d5b5a3b47b295b95a96505f5');}
export function buildRoyalStewardship03ReferenceBaseline(){return buildFrozenBaseline('ae7cb4bad6088cd2d3bf2e40f6ea72962a0b24d2','04da9e0a37abbbe67b1dd029ef2f79f8833cee2aeee7103838179085927ebc56',{source:'2493d16126f29530fa44fead640d2d33c9b80fc4',sha256:'8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b'});}
