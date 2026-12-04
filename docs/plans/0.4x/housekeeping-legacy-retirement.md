# Housekeeping — legacy retirement inventory and decision

Read with [Operation Housekeeping](operation-housekeeping.md), [retention policy](../../maintenance/BUILD_RETENTION_POLICY.md), [CI policy](../../contributing/ci-policy.md), and AGENTS.md. Candidate policy only, not authority to delete files.

## Exact source and evidence

Development baseline `3d2e37986669f22bcb62b1b2fd7311f7796b9402`; legacy main anchor `66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9`. Both recursive Git trees were complete (not truncated). Counts are tracked blobs, not unique Git object storage or savings.

| Group | Files | Identical at legacy anchor | Bytes at development tip |
| --- | ---: | ---: | ---: |
| dist | 130 | 130 | 143798616 |
| legacySource | 268 | 268 | 2178473 |
| legacyTests | 1168 | 1167 | 2354486 |
| research | 920 | 920 | 97640251 |
| fixtures | 152 | 152 | 12294894 |

The non-native-named Node test count includes shared tooling, so do not equate it to a list of obsolete tests. Matching an old blob establishes recoverability, not absence of active dependencies. Legacy archive source is available at [pinned main](https://github.com/xbwtyz/Mappo/tree/66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9); no archive branch has been created or moved.

## Blocking contracts and proposed retirement order

1. Existing build retention rules explicitly retain all tracked historical distributions, especially 3e6 and fixtures, and require individually reviewed retirement proposals. Existing main remains unchanged. Preserve the pinned legacy source, published releases, tags, legacy reference URLs and historical evidence. Do not rewrite history.
2. Full CI currently builds legacy root index.html and versioned dist pair on Node/browser/aggregate paths. Full inventory enumerates all tracked top-level Node tests. Legacy release workflow verifies version 0.3.0 and exact main CI; Pages depends on legacy index/dist parity. None is changed by this document.
3. Isolated native routing rejects deletion/type change and shared file changes. Do not expand it into a general bypass. A successor full native gate must be defined, qualified on the draft branch with explicit coverage accounting and exact-head offline/browser checks, independently reviewable and approved before retiring legacy sources/tests. Preserve legacy gate on existing main/archive.
4. First retirement batch proposal: candidate historical distribution blobs, excluding the active legacy 0.3.0 pair member and explicit 3e6 regression witness. Keep all 130 until owner approves the draft-only policy and filename-specific reference audit has established active vs archived links. No Pages or release change. References in historical documents must remain resolvable via pinned links; external URLs require specific review.
5. Next audit legacy source/test closure and research consumers; split active, shared, historical and archive-only fixtures. Keep NW01 historical calibration and shared CI tests until successor evidence is established. Preserve every retired test at the pinned legacy baseline or other verified archive; do not describe archived checks as executed native coverage. No broad deletion.
6. Final native package and full CI/publishing migration must be separately approved, qualified and reviewed before merge; all New World release gates remain.

## Distribution inventory (130 exact paths)

Each row lists current Git blob SHA and byte count. All are protected today; "candidate" means eligible for subsequent reference audit, not approved to remove. This is not a completed filename-specific reference audit.

| File | Git blob SHA | Bytes | Proposed review class |
| --- | --- | ---: | --- |
| `dist/mappo-0.1-dev.1.html` | `fa3b24870202f5350f73608d8b143a6699faeae7` | 28917 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.2.html` | `953b5f382104d5bfdfcc6034569196e412dad357` | 38339 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3a.html` | `30332331863a1564e29894862d0349b2019b84ad` | 49389 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3a1.html` | `731f36fffa21eda371cbfa1147f878ae241c9eff` | 59962 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3a2.html` | `ce8014962a9f52a44534ac47b79a3d75692b2174` | 73960 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3b.html` | `d753c318346d464cb4043adbe3ace8d5bc2bb916` | 93753 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3b1.html` | `db6470fd82625dca0cb5e976d63c53ea4ec20fa1` | 141335 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3c.html` | `a272aadf8ae4e2bf25176c59c2fea4e6f387087a` | 179839 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3d.html` | `97eae4a903681e37645c60e9af425b187c572b3b` | 223673 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3e.html` | `28a4b712ae3b3c335a551f237864959b7a5bd207` | 268289 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3e1.html` | `653a9b822bb1828782a0313bfec5cfbd082b0b01` | 280947 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3e2.html` | `bfbaa467066a92728747df5f21d672cf235570dc` | 297941 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3e3.html` | `c7a023f1ee04a8f663dece786f820563ff3958a3` | 307660 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3e4.html` | `a4103f48fb2946a21c51e298a8885692c1c9a111` | 312552 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3e5.html` | `7bc79e8760dc837db590b377aa71ba937928fe9a` | 331967 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3e6.html` | `5380ad721d105e894e6983a71b0e07a5c1d103e3` | 384035 | Regression witness; retain |
| `dist/mappo-0.1-dev.3fa.html` | `97a910d2916c4fd0129656b3938a2b6a70467ad3` | 491829 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3faa.html` | `d4fbd1ab44e0d267934d61b0ef3b8f1fc121dba3` | 501257 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3fb.html` | `c42bbc16c5e6a5d457ce3d42513d5a7792d3fa30` | 506005 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3fc.html` | `20ff5c19b8dfd16063bf81ebaeb386f580945ea3` | 521507 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3fd.html` | `5b14cd066df712b579dc607250820cce0852dc1a` | 521598 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3ga.html` | `4c68d82ea16e08c32c54e987d1c94070ab798678` | 528658 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3gb.html` | `ca727f76f884b4d677e115205188629a746c2e35` | 545388 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3gc.html` | `74b3c3545317fa19f687c314d509f573235af3db` | 560941 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3gd.html` | `070ffa9444fb83cd87dc04ce465146b3738d976b` | 569356 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3he.html` | `23df014786dd5ce5ac7a2aba59302f40da04847d` | 600647 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3ia.html` | `a9f07fe7b9fde03d7f3a5157b9f12f12a6a7e2ef` | 608883 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3ib.html` | `51a4ec66661c60cfa789a355641d853aadb23c94` | 617277 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3ic.html` | `3df9268a0f8b2c420256531ca054e26607410e1c` | 624951 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3id.html` | `d56ff72bf2b18ab0b02b2a6f672f9b7e9f84a6e1` | 632572 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.3ie.html` | `f02aa74c34fdf60f84a56ddfd6a42476160bd1ec` | 633218 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.4b.html` | `b70edb54efa2384f792ff83ec38dce3303f31dcb` | 650592 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.4c.html` | `2baefc45f5d36dbcd67a752bdb08009a2a465098` | 662935 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.4d.html` | `caab7f60aa36a7aff45b766370ec4bd06ddcbe8b` | 670751 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.4e.html` | `f28d75d208b787376e7cc134191c6a5740f12140` | 676891 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.4f.html` | `b4d0563596cd950994fa407bea05bd8bc7cf3de8` | 683909 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui1.html` | `cf7fdfed586784e232c23213b1431ff4664ac378` | 409289 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui2.html` | `c6fcf9b2a927c4b19a174699f279f725fa3d2cef` | 419627 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui3.html` | `08491d12b3f60a4a345a92750d3db25125806bfd` | 443778 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui4a.html` | `e2a45c82d7563f27d174eaf26a6e3257b984dd99` | 450914 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui4b.html` | `f714556868431c314e82e74a90f52304f16b6a7a` | 456489 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui4c.html` | `1c604a4d8b0f397a093dea554d9f5edac7a2deb1` | 456504 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui5a.html` | `0ec7a27adf6a91cba99e709b616f72db5a3db591` | 461490 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui5b.html` | `c3f1deb40ae0b80da59ed5dfcb291a0a157e3a91` | 465012 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui5c.html` | `8ea128d8be1fa00d09ba36adc6fff521d095fd48` | 466872 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui5d.html` | `822c752b6177ba678ba1ae5e1d9217827a471940` | 467300 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui6a.html` | `36ce502b3d05582db42705928185b5c79f9cf50b` | 469594 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui6b.html` | `8cd137fbc0ae3f7391d86e7111695e8047f0e785` | 471062 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui6c.html` | `9bf088b56e2431e64f555b773ba914ada1cb0813` | 474622 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui6d.html` | `65c11d52db1cafd764e297bf3947a3502a3c5de7` | 485522 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui7a.html` | `aa63b83a49ee06ceb6675eaa2751fd03bc82bb81` | 485522 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui7b.html` | `3d6278ea9241bced88ad8142c0a6aa80d985f30f` | 485522 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui7c.html` | `622b34b28f4fddbff001c4db164a92c431e13b4d` | 485810 | Archive candidate; audit references |
| `dist/mappo-0.1-dev.ui7d.html` | `12baf5b3ea1cc27c2d1780cea91c2c593fd23546` | 485810 | Archive candidate; audit references |
| `dist/mappo-0.1.0.html` | `5dcbe191c5d437f44c2c435872a0350a8cb66b3f` | 683894 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.a1.html` | `2299f974d7c1d6236c3f9ad52683a7b220ad13b1` | 695834 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.a2.html` | `1dec8b80f52760b6ebb5abd795fc3fd5a2084e44` | 721028 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.a3.html` | `52355b3c75f839f8ef7fb0aaa61154a1f4c052b0` | 768664 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.a4.html` | `f694fec5021ff943ef1b8c1ce2268007dd84f85d` | 802131 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.a5.html` | `c87c94cc7d10b032dec9e89bb77cecfe4b625bb3` | 811803 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.b1.html` | `6287335efb5085ff6467762525cfb0ae62b130b1` | 821837 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.b2.html` | `99a776b6bc0cae97b6ff1dcb5adce84d1709168b` | 833128 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.b3.html` | `1bfa234757bbbc3ed6cb20214c2e398276fc8a82` | 846437 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.b4.html` | `a713de34453465063abbf3bfc91a76350f72b301` | 862584 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.b5.html` | `fcb2f9bf83082bc6f853fd1a7668ff47351127de` | 862584 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.c1-roadfirst.html` | `8a2ca073c8417ccf8dfbc36b76130260516e7a64` | 874963 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.c2-reflow.html` | `eca76d8934725ff4ef221b670ded1acc2c3f78d8` | 891796 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.c3-adaptive.html` | `2d92931885c5586857b5c99a844465d3968c9271` | 922328 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.c3-buildings.html` | `e3a81cbe967da48df8cdc61de492e51a6565531b` | 898966 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.c3-topology.html` | `c1b8e76fe0f9381752370b026d31a1ce896f81da` | 921462 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.c4-shaping.html` | `84a9a70f4bca3c6607c60edafeb3f741d539fb04` | 937576 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.c5-buildings.html` | `6d973e6bf3c7ac24df66aa9266a4b38985291307` | 948984 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.c6-road-editor.html` | `6444ed93b0484946231d8dfb14180fd3f52554e5` | 951334 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.c7-finalization.html` | `6f6abe560d0dfb6b1d3ce1aaba9876f0ff4ad419` | 953712 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.c7-junctions.html` | `86ee9b94af9237e5b40aa44cd89f9b36e51bcdf5` | 953201 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.c7-p1.html` | `f84aaf3d48bc66bec0d6e32421618041487d3435` | 1361888 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.c7-p2.html` | `bf0bf2ce0b217675c9ee998b11c6e436b92ae1bf` | 1365043 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.c7-p4.html` | `8cd483113ed5546653afd4ff4f190da3b811a175` | 1395967 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.c7-p5.html` | `81520a61720b79df5b1f81bdfb6cd6c84e1280b0` | 1397301 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.c7-p6.html` | `b0b36dfc3cd0423b425f65fe520b566c3458df20` | 1399071 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.c7-p7.html` | `7ffd946e680894359882047929df335fab9941d7` | 1401591 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.d1.html` | `27f30c86b0e2f923435fae05330a4fb127bff1b2` | 1409607 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.d2.html` | `732b3c9d1cc7b64b390015dbde9d5c6ba9295533` | 1415712 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.d3.html` | `625c38acc6d71153cd09f3160dfe9e5dcb455acc` | 1427785 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.d4.html` | `fdd7d67c3c233438514c8b853e98924ae11ed201` | 1427785 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.e1.html` | `20bc975a122f4ca87c7e2dcfdb47e3e69f61fc20` | 1453006 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.e2.html` | `1860dc14cb7ede218bd717cacf96b47cf8deba19` | 1482745 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.e3.html` | `2016812a791f23380d8b68b274f47126dc6c5aee` | 1507893 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.e4.html` | `a392b332a561ccff6bb35b3ef14c3a92620c9fab` | 1516438 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.e5.html` | `d83f801a5f946c1dfa14f582fb743c1e084ec10b` | 1516367 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.f1.html` | `761312dc914e2703fe7624f03ec1b81618d07c4b` | 1516367 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.f2.html` | `ac8984793de4f5b258db159caf96c71ca8e89d3b` | 1543325 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.f3.html` | `05a57ccbbab3437a9b5a4c0816fe714c42f86115` | 1548862 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.f4.html` | `ed2a1a4a4a6008f2c50930763137d056a699ce29` | 1549316 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.g2.html` | `f6d6c2946f46dfb6f36f783776f226fe11bb120c` | 1555827 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.g2f.html` | `90abc8fd48c2fc8c2d237afefde1603454654168` | 1651874 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.g3a.html` | `162ed960cd56a1349c156e70aeb00bcbd205458b` | 1566898 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.g3b.html` | `c66ce6dcf473c613c188255d0f570dcc3fcc7254` | 1581596 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.g3b2.html` | `ccb543d1ee2e5502acac09f14b8b059553fd02ca` | 1591321 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.g3c.html` | `ba487e5f44bcb60d4706d9e1478fdb34ebd3d175` | 1612538 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.g3d.html` | `110345dcadc33a94acc9b211ee2b910b0305d627` | 1612982 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.g3e.html` | `9e829640c7432021dcadb1e48138944dd2165349` | 1637952 | Archive candidate; audit references |
| `dist/mappo-0.2-dev.g3g.html` | `836fa4088fc83a9e04c098c7bd51bfcef7f66809` | 1651908 | Archive candidate; audit references |
| `dist/mappo-0.2.0.html` | `b8e2feb51093afc055d7208e1faed85344d7a6fb` | 1651884 | Archive candidate; audit references |
| `dist/mappo-0.2.1-dev.html` | `eb8057b1ed2a38870164d466c1b3398e52560728` | 1664448 | Archive candidate; audit references |
| `dist/mappo-0.2.10-dev.html` | `f6be42b4a89260d3faba39b7b11639bc20166c3d` | 1859135 | Archive candidate; audit references |
| `dist/mappo-0.2.11-dev.html` | `560126caee4e291a333dd02ec15563f1786836ee` | 1885308 | Archive candidate; audit references |
| `dist/mappo-0.2.12-dev.html` | `929aaf4db5b7ae4e375760cd48b71636470d7df3` | 1893605 | Archive candidate; audit references |
| `dist/mappo-0.2.13-dev.html` | `5eb381a8579342baafa93be3f3f082faf65a3de9` | 1893608 | Archive candidate; audit references |
| `dist/mappo-0.2.14-dev.html` | `3ff47fa79a0a0f46591b0453c37fe603ed1eee36` | 1981925 | Archive candidate; audit references |
| `dist/mappo-0.2.15-dev.html` | `5cc9763df3d6ddf3474f49f9bc8080106c358ee4` | 2047361 | Archive candidate; audit references |
| `dist/mappo-0.2.16-dev.html` | `ddf11cba7f1e8a16787507be080835832d299923` | 2069430 | Archive candidate; audit references |
| `dist/mappo-0.2.17-dev.html` | `0932f35605c3ae68a9655b7d33577ac062ef359a` | 2103041 | Archive candidate; audit references |
| `dist/mappo-0.2.18-dev.html` | `a14275fd215c3631c72292486c7a0a4c78a3a048` | 2111660 | Archive candidate; audit references |
| `dist/mappo-0.2.19-dev.html` | `f4ad364e809f122c50b03e06ec99f3d24b605be2` | 2116229 | Archive candidate; audit references |
| `dist/mappo-0.2.2-dev.html` | `7854388fcdbe3d82c465d694272453d93b793a9d` | 1684952 | Archive candidate; audit references |
| `dist/mappo-0.2.20-dev.html` | `675dd8d294f17c5d747467680388814b961de70a` | 2126289 | Archive candidate; audit references |
| `dist/mappo-0.2.21-dev.html` | `2230fe1a7085c67f61d337e5e3e98570f8f08dec` | 2146555 | Archive candidate; audit references |
| `dist/mappo-0.2.22-dev.html` | `31608d49ec99ca38fe61caaa78370ff5042087af` | 2144531 | Archive candidate; audit references |
| `dist/mappo-0.2.23-dev.html` | `0c48062c5abdcfbf9b1316fa5cb75ffa51787b43` | 2194765 | Archive candidate; audit references |
| `dist/mappo-0.2.24-dev.html` | `51a596f6ba0b6af31b462024b3a3bd6b628f27d4` | 2438409 | Archive candidate; audit references |
| `dist/mappo-0.2.25-dev.html` | `e5d09e19cb9cb2c5d3a47decbb499dbeaca3a093` | 6031516 | Archive candidate; audit references |
| `dist/mappo-0.2.3-dev.html` | `412ec3d9e0adb38bc61c7dec6f988e90b14464e9` | 1714698 | Archive candidate; audit references |
| `dist/mappo-0.2.4-dev.html` | `73627e5be29cd55584d580b37b5c4aa8827ef18f` | 1737276 | Archive candidate; audit references |
| `dist/mappo-0.2.5-dev.html` | `a85b48f7fdf6767aa9ac477578476b055461e21d` | 1748918 | Archive candidate; audit references |
| `dist/mappo-0.2.6-dev.html` | `b4e51d9e5b7e386468f39082c4656a6f0c9f8bc4` | 1770736 | Archive candidate; audit references |
| `dist/mappo-0.2.7-dev.html` | `9f85560ce335c5753c484431226e9627420b414b` | 1795257 | Archive candidate; audit references |
| `dist/mappo-0.2.8-dev.html` | `d18bcb26cdf69bcea8bf8b5a9135efce5c80db31` | 1833294 | Archive candidate; audit references |
| `dist/mappo-0.2.9-dev.html` | `8abb9e66eeb22134ba026d172d0c9b3ed2905dab` | 1834907 | Archive candidate; audit references |
| `dist/mappo-0.3.0.html` | `766425807b0bd848d40d6f30a9b61bad29d80edd` | 6033206 | Active legacy pair; retain |

## Owner decision

Approve preparing a native-only development tip and successor native full gate, with legacy main and pinned archive retained? If approved, first qualify the successor gate without deleting tests, then present a bounded reference-audited retirement batch under an explicit retention amendment. Existing retention rules are unchanged until such approval. No merge, release, Pages, force push, tag or irreversible deletion requested.


### Approved archive and scope — 2026-12-02 Pacific

Owner explicitly approved the proposed archival approach and native-focused development tip. [Archive branch](https://github.com/xbwtyz/Mappo/tree/archive/mappo-0.3.0) created and independently verified at `66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9`, tree `15fe5eded449e8c59d25cdd9b3abfec64c856609`. Legacy main unchanged; do not move/delete archive. Branch protection is not yet configured/verified. This approval permits preparation of successor and reference-audited retirement batches under the retention amendment; does not authorize individual unreviewed deletions or full/Grand run, publication, merging, or Pages changes. See [successor qualification](housekeeping-native-gate.md).


## HK-05A — Royal Census (2026-12-02 Pacific)

Exact census head `6a0991dc8eb5fdb693083976abfaaaa43492c49d`, tree `2a4761e382d517419b2810880e2d4bca1966417b`; compared to verified archive ref at `66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9`, tree `15fe5eded449e8c59d25cdd9b3abfec64c856609`. Both GitHub recursive tree responses reported not truncated. Archive branch still unprotected. Counts are tracked blob paths and summed uncompressed blob sizes, not unique object counts, clone sizes or GitHub storage savings. Same path and same blob SHA is recoverability evidence, not proof of disuse.

| Disjoint path group | Files | Bytes | Identical at archive | Identical bytes |
| --- | ---: | ---: | ---: | ---: |
| Historical dist | 130 | 143798616 | 130 | 143798616 |
| Research evidence | 919 | 97621814 | 919 | 97621814 |
| Other research | 1 | 18437 | 1 | 18437 |
| Other docs | 396 | 17352618 | 287 | 14032565 |
| Native source | 63 | 825783 | 0 | 0 |
| Other source | 268 | 2178473 | 268 | 2178473 |
| Native-named top-level tests | 62 | 667970 | 0 | 0 |
| Other top-level .test.js | 1169 | 2375241 | 1167 | 2315365 |
| Fixtures | 152 | 12294894 | 152 | 12294894 |
| Other tests | 16 | 49364 | 16 | 49364 |
| Scripts | 391 | 3020396 | 378 | 2599459 |
| .github | 17 | 74773 | 12 | 46276 |
| Root files and styles | 7 | 6241952 | 5 | 6226743 |
| Total | 3591 | 286520331 | 3335 | 281182006 |

Native-named tests are a path group, not the active successor inventory; shared and calibration checks must be reconciled using the actual successor classification. Historical dist and research total 241438867 bytes (84.3% of tracked volume). The 128 dist paths other than the active 0.3.0 pair member and 3e6 regression witness total 137381375 bytes (47.9% of tracked volume); every candidate matches the archive at the same path and SHA. Existing exact 130-row table above remains applicable. These 128 are the first **reference-audit pool**, not a deletion list. Keep the published release versions in the initial review separately from development snapshots; do not assume Pages and external URLs remain valid after eventual merge. No changes to main, Pages, refs, tags, artifacts, runtime or tests.

HK-05B must establish exact filename references, including relative and generated paths, CI/build consumers and retention exceptions; identify historical URLs and preserve durable pinned links; review successor coverage and gate dependencies before any deletion. Propose a small explicit first batch with exact paths and hashes, keep/reason, consumers, restore method and known unresolved external links. No claim of a completed transitive reference audit or full successor equivalence. Research records and fixtures stay protected until their own consumer audit. No source/test retirement while full successor qualification and approval remain outstanding. No history rewrite.


## HK-05B1 hosted distribution reference results

Source `c919bb585125e1cbeed28783fabeb0ab2c0dac4b`; [exact hosted report (130 rows)](https://github.com/xbwtyz/Mappo/actions/runs/47039334183/job/144023576975). 85 matching tracked text paths, 36 generic leads. The original table above supplies exact candidate hashes. All 128 candidates matched archive; 123 had documentation/evidence references and no literal potential executable consumer (123134914 bytes); five had potential executable consumers (14246461 bytes) and are held pending review. Preserve existing 3e6 and 0.3.0 exclusions. Literal references in the inventory itself count as documentation; no inference of active use from this classification alone.

| Additional hold | Literal potential executable consumer |
|---|---|
| mappo-0.2.14-dev.html | scripts/courtyard-access-browser-qa.mjs |
| mappo-0.2.15-dev.html | scripts/building-components-browser-qa.mjs |
| mappo-0.2.16-dev.html | scripts/building-components-browser-qa.mjs |
| mappo-0.2.19-dev.html | scripts/inspector-a3-browser-qa.mjs |
| mappo-0.2.25-dev.html | tests/ci-archive.test.js; tests/ci-focused.test.js; tests/dev-opt-hosted-build.test.js |

Generic review leads (36): .github/PULL_REQUEST_TEMPLATE.md; .github/workflows/{ci-fast,ci-node-timing,ci,native-successor,pages,release,standalone-build}.yml; AGENTS.md; README.md; index.template.html; scripts/{build,building-components-browser-qa,ci-focused,courtyard-access-browser-qa,inspector-a3-browser-qa,road-impact-examples}.mjs; scripts/development/{checkpoint,hosted-build-transfer,manual-acceptance,native-browser-qa,native-browser-scout,native-group-api-tournament,native-standalone}.mjs; src/core/version.js; src/data/{migrations,project-format}.js; tests/{build,ci-archive,ci-focused,dev-opt-hosted-build,dev-opt-work-cycle,h1-release-policy,native-preview,phase7-control-inventory,schema11-runtime-adoption}.test.js. Need review of actual dynamic behavior, publishing contracts and historic link consequences. No retirement authorized. Do not count 123 as safe removals yet.


## HK-05B2 hosted research audit

Exact source `19fbf21aeb1087d37fb2cec1db2a918be57fa2f5`; [hosted report](https://github.com/xbwtyz/Mappo/actions/runs/47039797360/job/144025109699). All 920 match archive, including 919 JSON and one historical unqualified patch. Summary: 18 matching text paths and 62 generic leads. The connector returned 916 independently parseable row records of 920 emitted; summary accounts for 920 and all 11 potential executable consumers were retrieved. Do not use the incomplete extracted per-row data as deletion authority. Retrieve or regenerate complete durable manifest before a batch.

| Disposition | Files | Bytes |
|---|---:|---:|
| No detected literal reference | 844 | 92502913 |
| Documentation | 65 | 4368191 |
| Potential active consumer | 11 | 769147 |

Additional hold list (under docs/research/evidence/):

| Evidence basename | Potential consumer |
|---|---|
| holdout-adaptive-contact-46106985271-140861879521.json | scripts/development/research/ares-p5-holdout-plaza-experiment-lock.mjs |
| holdout-coupled-angular-46104471979-140854068133.json | scripts/development/research/ares-p5-holdout-eb-lock.mjs |
| holdout-multi-contact-46106722973-140861107149.json | scripts/development/research/ares-p5-holdout-combined-seeds.mjs |
| holdout-precision-contact-46106182826-140859416624.json | scripts/development/research/ares-p5-holdout-precision-audit-lock.mjs |
| holdout-reform-repair-46105648256-140857711740.json | scripts/development/research/ares-p5-holdout-combined-seeds.mjs |
| p4x-x7-connected-minimum-46079959187.json | tests/fixtures/ares-p4x-x7-minima.json |
| p7-deregulation-d01-46331906404-compact.json | tests/ci-ares-p7-qualification.test.js |
| p7-deregulation-d06-46338580342-summary.json | scripts/development/research/ares-p7-qualification.mjs |
| p7-royal-austerity-physical-route-46352673568-summary.json | scripts/development/research/ares-p7-qualification.mjs |
| p7-royal-austerity-reconstruction-first-46349584894-summary.json | scripts/development/research/ares-p7-qualification.mjs |
| p7-royal-austerity-source-reuse-46347358449-summary.json | scripts/development/research/ares-p7-qualification.mjs |

Generic leads include archival CI, ARES lock/register/qualification and visualization scripts, LARE comparison/acceptance scripts, CI test and fixture references. Exact list in hosted report. No-literal-reference does not prove absence of generated/dynamic path consumers. Historical documentation links, external references, active shared contracts and reversibility remain to be reviewed. Preserve all until explicit bounded retirement approval.


## Royal Reckoning — recovered complete historical research manifest

Source of literal reference observations: exact audit source `19fbf21aeb1087d37fb2cec1db2a918be57fa2f5`, [original hosted report](https://github.com/xbwtyz/Mappo/actions/runs/47039797360/job/144025109699), archive `66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9`. Reconstructed four records split across adjacent timestamped TAP log lines by joining only their immediate continuation and parsing the resulting JSON; 920/920 unique paths and 62/62 generic leads recovered, all three group counts and byte totals match the hosted summary. Independently reconciled every path, mode, byte count and blob SHA against complete nontruncated current tree `03b6b4728b72b16559489fbad67638b5c43a4de2` (head `24f97ac4bea2c23389a85b8fb50b2d927f891961`) and archive tree `15fe5eded449e8c59d25cdd9b3abfec64c856609`. No new expensive CI/audit run needed. All 920 research blobs match (97,640,251 bytes). The previous 916-record extraction limitation is resolved.

This is a durable **historical reference census**, not current-source or transitive dependency clearance. References were observed at the pinned audit source; future execution must recheck current source and dynamic consumers. N = no literal reference detected, D = documentation reference, H = potential active consumer (hold). Preserve all until explicitly authorized; unknown external links remain unresolved. Use pinned archive paths for historical retrieval. No deletion or permit activation, no production changes. No legacy test coverage equivalence claim.

| Historical disposition | Files | Bytes |
| --- | ---: | ---: |
| N | 844 | 92502913 |
| D | 65 | 4368191 |
| H | 11 | 769147 |
| Total | 920 | 97640251 |

### Exact research inventory (paths relative to docs/research/)

| Path | Archived/current blob SHA | Bytes | Disposition | Observed literal references at audit source |
| --- | --- | ---: | --- | --- |
| `drafts/p7-overlap-preparation-unqualified.patch` | `55e28405f8a6bd4b8cc2a8c383601128e6b5ec39` | 18437 | D | `docs/development/handoffs/royal-austerity-graph-record-handoff.md` (documentation) |
| `evidence/archive-ci-pilot-46082452709-140784338139.json` | `4c7ac508aa6c5734cba225e8ce27f8370166c947` | 2177 | N | — |
| `evidence/holdout-adaptive-contact-46106985271-140861879521.json` | `0a2571dec1e0f7b609aa6651940ef4db65512978` | 5006 | H | `scripts/development/research/ares-p5-holdout-plaza-experiment-lock.mjs` (potential-active-consumer) |
| `evidence/holdout-cluster-46101659701-140845325328.json` | `1322fd6fbae9bf2133dfadc520ba04a40994ed04` | 1962 | N | — |
| `evidence/holdout-cluster-46101659701-140845325360.json` | `f558420965d35cca74fb5bd0099375a1ad2315ae` | 3948 | N | — |
| `evidence/holdout-cluster-46101659701-140845325383.json` | `f6f39fe34d66062f0520c925c76494266b0cf905` | 2764 | N | — |
| `evidence/holdout-cluster-46101659701-140845325430.json` | `d6a94689d7463f9d8d6bff3b5a10240433ca9569` | 3615 | N | — |
| `evidence/holdout-cluster-46101659701-140845325433.json` | `ea173e086927d95b95772a0869026acdd92d715f` | 3709 | N | — |
| `evidence/holdout-cluster-46101659701-140845325443.json` | `203b457d32a530be0ba0368e48260a8415aea6de` | 3831 | N | — |
| `evidence/holdout-cluster-46101659701-140845325463.json` | `ea2657336c09c7cb62c8b939bcf034b30a82f84c` | 3797 | N | — |
| `evidence/holdout-cluster-46101659701-140845325468.json` | `ce299f7dabb46d20451fd36a6a9ad41a81cd8026` | 3866 | N | — |
| `evidence/holdout-combined-seeds-46102989917-140849471502.json` | `6e4b384f6794426e60b4f7bb5203f0246dd1cb2f` | 113 | N | — |
| `evidence/holdout-combined-seeds-46102989917-140849471516.json` | `c08816c9e331c26a785638d0bba583469aa40201` | 2992 | N | — |
| `evidence/holdout-combined-seeds-46102989917-140849471517.json` | `d5ee11b45526f4fff78371d6e808f54ef653ca8a` | 113 | N | — |
| `evidence/holdout-combined-seeds-46102989917-140849471528.json` | `903ba5ecf25e7899e37323c7bb10c93acac1e7ac` | 688 | N | — |
| `evidence/holdout-combined-seeds-46102989917-140849471536.json` | `12f0502718156e62d34e560c624ba148cda58ee0` | 1244 | N | — |
| `evidence/holdout-combined-seeds-46102989917-140849471539.json` | `fb64f631f73d3c2cc94a3505d6b984f6e2660032` | 113 | N | — |
| `evidence/holdout-combined-seeds-46102989917-140849471551.json` | `00be41e49a0996e0b23251982c33ff5ba9527a72` | 113 | N | — |
| `evidence/holdout-combined-seeds-46102989917-140849471565.json` | `817ed679e9b487a386cb5c9ef75d764605210aac` | 1884 | N | — |
| `evidence/holdout-constraints-46099461897-140838411129.json` | `7b79e86ceb5eb5402e20a3c4fc36e7f552f59c9c` | 42899 | N | — |
| `evidence/holdout-constraints-46099461897-140838411150.json` | `d4c2d8bbd1da46af2d68b1be5622ad7995f997e3` | 15871 | N | — |
| `evidence/holdout-constraints-46099461897-140838411151.json` | `388d243435698910ee14f6c9bad8e04852fe9672` | 20352 | N | — |
| `evidence/holdout-constraints-46099461897-140838411152.json` | `05bb13598827e322934880f78844403c85916f1c` | 18835 | N | — |
| `evidence/holdout-constraints-46099461897-140838411153.json` | `03da5a7fcbef204e6dfd7efc78ee4b27f07d3619` | 47186 | N | — |
| `evidence/holdout-constraints-46099461897-140838411154.json` | `0c8d9c171bcd4c409205843534c1cc8aa42b39fd` | 17679 | N | — |
| `evidence/holdout-constraints-46099461897-140838411165.json` | `d56b238dd35574dc1bd3be98e029e1fbc150d3da` | 45425 | N | — |
| `evidence/holdout-constraints-46099461897-140838411171.json` | `945f12a7cc67a6749b1f57a2513d128cd30f2815` | 14922 | N | — |
| `evidence/holdout-constraints-46099461897-140838411196.json` | `de538c96edeffd1bb54cc7e9ffe9a88313362eb5` | 42573 | N | — |
| `evidence/holdout-constraints-46099461897-140838411198.json` | `36c6cb746892a82049fd6672573c8fbdbd829e0b` | 12787 | N | — |
| `evidence/holdout-constraints-46099461897-140838411202.json` | `0a6b1a3fab4dc5c97453f438f4cfcf0c136b0044` | 48720 | N | — |
| `evidence/holdout-constraints-46099461897-140838411204.json` | `e484d598e401882a365f201a6a7cfbb701cb70fe` | 13504 | N | — |
| `evidence/holdout-constraints-46099461897-140838411217.json` | `d36186aefe375df8238fc4d4993ec4becfe95b89` | 26429 | N | — |
| `evidence/holdout-constraints-46099461897-140838411336.json` | `910d9953ab7b148c5d4b759dab8e853ba24a1aed` | 27335 | N | — |
| `evidence/holdout-constraints-46099461897-140838411365.json` | `75a1888dc22d093e75d23aa32d66b8d9d4030972` | 14613 | N | — |
| `evidence/holdout-constraints-46099461897-140838411437.json` | `c56fcb6ec402656d2683d9c6f6d8e3bbe3fbc15e` | 19194 | N | — |
| `evidence/holdout-coupled-angular-46104471979-140854068124.json` | `a4acaa96977baaaa8b3ff86b02dbfffa8af05163` | 4357 | N | — |
| `evidence/holdout-coupled-angular-46104471979-140854068127.json` | `45a659686d91cedb591b14dea346df228af61edc` | 3012 | N | — |
| `evidence/holdout-coupled-angular-46104471979-140854068129.json` | `787b66dc08109447784870974242277ef7e082d5` | 113 | N | — |
| `evidence/holdout-coupled-angular-46104471979-140854068133.json` | `57e6d52f5e97c9d266ae9b41d2c8ecb730a580eb` | 4366 | H | `scripts/development/research/ares-p5-holdout-eb-lock.mjs` (potential-active-consumer) |
| `evidence/holdout-coupled-angular-46104471979-140854068147.json` | `530c896aace791783140a8f49bcc8707ce3a6219` | 113 | N | — |
| `evidence/holdout-coupled-angular-46104471979-140854068150.json` | `36f2794d1487df0b7da8a4686a3a3577c18fd96b` | 113 | N | — |
| `evidence/holdout-coupled-angular-46104471979-140854068152.json` | `f6c168e54907f8f4674ed7081a7ec10d925fdcbb` | 1901 | N | — |
| `evidence/holdout-coupled-angular-46104471979-140854068199.json` | `3c76bdc0385642d88f51f3856e7ace6f62750565` | 113 | N | — |
| `evidence/holdout-cyclic-46103970615-140852546473.json` | `99380c651e414122a70b5a30b6c5bd04773223bc` | 6540 | N | — |
| `evidence/holdout-cyclic-46103970615-140852546475.json` | `14658f75761c7ed719597411fb497e9b3c8b0f04` | 113 | N | — |
| `evidence/holdout-cyclic-46103970615-140852546493.json` | `0b95dd8a06e9fc8c4841d190e96b18500f314776` | 113 | N | — |
| `evidence/holdout-cyclic-46103970615-140852546497.json` | `3f1308ba0aed5f58fbc93c80546ccb2fe0444a5c` | 1658 | N | — |
| `evidence/holdout-cyclic-46103970615-140852546500.json` | `0d110485f312133b39464128e15d4d3c0201ce42` | 4237 | N | — |
| `evidence/holdout-cyclic-46103970615-140852546538.json` | `1cc5789e235d430162aae6145b950e2ac4777bd1` | 113 | N | — |
| `evidence/holdout-cyclic-46103970615-140852546541.json` | `773963ef968e8ed6ecec6c1c4690a96525e491f7` | 5495 | N | — |
| `evidence/holdout-cyclic-46103970615-140852546547.json` | `9ec362efa8a575c0551b79be187985b8a3c74667` | 113 | N | — |
| `evidence/holdout-eb-46104849307-140855257657.json` | `ce0cd0a4388da9360c1503691f91635943451f62` | 23055 | N | — |
| `evidence/holdout-embedding-46105864030-140858401003.json` | `09b6292cee422b15c5ab27c3e713466c269ca7f2` | 94810 | N | — |
| `evidence/holdout-embedding-46105864030-140858401013.json` | `b8e2a0ae1cc7585c99871c646f6eed276815346b` | 113 | N | — |
| `evidence/holdout-embedding-46105864030-140858401031.json` | `6261e1c676d45a0d2d17a466baaa3adee7360b93` | 51660 | N | — |
| `evidence/holdout-embedding-46105864030-140858401054.json` | `7f6ef3cc2da83275a7216d52751ae4ccafdb52d3` | 11972 | N | — |
| `evidence/holdout-embedding-46105864030-140858401085.json` | `653f5bef87518d9b745d2afc8057d93dcf3c7666` | 113 | N | — |
| `evidence/holdout-embedding-46105864030-140858401122.json` | `205fc127ca0a1f8f4f082ea91ec5f8b7d4a133f9` | 20477 | N | — |
| `evidence/holdout-embedding-46105864030-140858401144.json` | `c7c8f74dfa39ede3bb75c51b4a88e89d098a3aea` | 113 | N | — |
| `evidence/holdout-embedding-46105864030-140858401147.json` | `0837296effb82127ef9b9ce5174090c8d9fa0d84` | 113 | N | — |
| `evidence/holdout-embedding-dependencies-46106182826-140859416553.json` | `dd5c57e18943be420d7211acbc398b9f550897ad` | 15569 | N | — |
| `evidence/holdout-embedding-dependencies-46106182826-140859416563.json` | `f7ca558f16e9ce38ff37d6e60adcb74420542e4a` | 113 | N | — |
| `evidence/holdout-embedding-dependencies-46106182826-140859416575.json` | `ff843327e840c5e1e0bd1490cc7d202a1d716498` | 25497 | N | — |
| `evidence/holdout-embedding-dependencies-46106182826-140859416584.json` | `91abf6e40392acfc62239cc36b361b25a24d0609` | 15544 | N | — |
| `evidence/holdout-embedding-dependencies-46106182826-140859416594.json` | `315325fcb7f45fb9c81aed35820ed48fad82477b` | 3163 | N | — |
| `evidence/holdout-embedding-dependencies-46106182826-140859416609.json` | `5a1b9b00c431f253fdf494119e766ad2e04a0748` | 113 | N | — |
| `evidence/holdout-embedding-dependencies-46106182826-140859416619.json` | `490dff7a6c1e4b14ec75d70d63ad1ee206e68e4b` | 113 | N | — |
| `evidence/holdout-embedding-dependencies-46106182826-140859416624.json` | `372fee73bdd3b0b5c1b342515e6f5a23387f0c1f` | 113 | N | — |
| `evidence/holdout-geometry-46098228359-140834563368.json` | `4769f3b1bfffe8734eee1dac48fdcb61033ce5fb` | 29548 | N | — |
| `evidence/holdout-geometry-46098228359-140834563392.json` | `93aca855d70b074cb9fa0c8dca31993182af5be1` | 29474 | N | — |
| `evidence/holdout-geometry-46098228359-140834563405.json` | `406b9b30aef44d57c312f9a784cabf603be1a037` | 19118 | N | — |
| `evidence/holdout-geometry-46098228359-140834563423.json` | `209604414c05c6cdf977c4384bafec49bb3acfdb` | 37301 | N | — |
| `evidence/holdout-geometry-46098228359-140834563424.json` | `d3575d6980656c82af39a3823b51faf9ebdedb9d` | 19221 | N | — |
| `evidence/holdout-geometry-46098228359-140834563433.json` | `899a67266d509b174937b9fe33c54b8f317a4a59` | 35336 | N | — |
| `evidence/holdout-geometry-46098228359-140834563438.json` | `62c88f42a6838610690987090799c7dc4a0ba37f` | 26103 | N | — |
| `evidence/holdout-geometry-46098228359-140834563443.json` | `f4d0f96bc17b494b6969578a821da9c2b2721964` | 29384 | N | — |
| `evidence/holdout-geometry-46098228359-140834563456.json` | `e99a4a752e1d04b4a746238e312dff68248cd010` | 34699 | N | — |
| `evidence/holdout-geometry-46098228359-140834563462.json` | `0b4bf16bca8c41c97103b2f43392f9ef15a01f5a` | 19686 | N | — |
| `evidence/holdout-geometry-46098228359-140834563465.json` | `cb54b04e2b75f5a0e8ee572492f965e6caf6d596` | 37256 | N | — |
| `evidence/holdout-geometry-46098228359-140834563472.json` | `21e557fbb65f7dd2d1bc86faaa421b2fceb400b2` | 36452 | N | — |
| `evidence/holdout-geometry-46098228359-140834563473.json` | `a2eddf709f18fc989d5ec13c3d11ff08aa1fd4b3` | 29871 | N | — |
| `evidence/holdout-geometry-46098228359-140834563481.json` | `b7843524ab4165681b54fbcf39f2a80df11cf662` | 25639 | N | — |
| `evidence/holdout-geometry-46098228359-140834563501.json` | `92abca61f0a92b7f62af668a7454097c30774471` | 27399 | N | — |
| `evidence/holdout-geometry-46098228359-140834563513.json` | `6d6262e711b435d806b120cd79bdbccd75606a96` | 36336 | N | — |
| `evidence/holdout-local-angular-46104206507-140853267618.json` | `cfc125873b29387ae572e8d9a6aa12721de94b54` | 1771 | N | — |
| `evidence/holdout-local-angular-46104206507-140853267634.json` | `93b4169de9ca15e483c712b3a43061010fcf07fb` | 2867 | N | — |
| `evidence/holdout-local-angular-46104206507-140853267650.json` | `cfcd854e4f094b985a7efcfeed5291bc3d1666c4` | 113 | N | — |
| `evidence/holdout-local-angular-46104206507-140853267660.json` | `bd7e7adac2a14363aea628da46ec4450c6c36643` | 113 | N | — |
| `evidence/holdout-local-angular-46104206507-140853267663.json` | `2cdc81ebd31484d5cd1f6f78a874cfed54c8f1f4` | 1757 | N | — |
| `evidence/holdout-local-angular-46104206507-140853267667.json` | `ae60674e3dfa58b7c1c157c10eab27b225250ebb` | 4068 | N | — |
| `evidence/holdout-local-angular-46104206507-140853267680.json` | `fed3f859035e29b9cb793577883ef460f9e6fd3f` | 113 | N | — |
| `evidence/holdout-local-angular-46104206507-140853267686.json` | `6d9349c33459f5996ff4e01d85f274a3bbbcaecd` | 113 | N | — |
| `evidence/holdout-multi-contact-46106722973-140861107149.json` | `ecf325c3fb7f8ed4d601b3d95e7d9a823c46d81f` | 4220 | H | `scripts/development/research/ares-p5-holdout-combined-seeds.mjs` (potential-active-consumer) |
| `evidence/holdout-plaza-46107302370-140862894658.json` | `b6c2857a08993906c9b3122fe06115c910f1c5d5` | 55289 | N | — |
| `evidence/holdout-plaza-46107302370-140862894664.json` | `ffe967da8e4a5b272a53d2b62fce986a276aa6f6` | 16014 | N | — |
| `evidence/holdout-plaza-46107302370-140862894670.json` | `6a49815cd4bccd894c0f26caf3f091fac2ac6a0b` | 29854 | N | — |
| `evidence/holdout-plaza-46107302370-140862894684.json` | `d4343c0b8bdfddf157dbe1b3689d13eef06cded1` | 59696 | N | — |
| `evidence/holdout-plaza-46107302370-140862894685.json` | `3635ff79f4e23808f103289ba4f9b06e2eeaa540` | 22019 | N | — |
| `evidence/holdout-plaza-46107302370-140862894688.json` | `6fe6052b459151ba40812751ef1f941ae16d5b6a` | 48439 | N | — |
| `evidence/holdout-plaza-46107302370-140862894692.json` | `d1e32a67b2ac2eed955056218b2f7035dc8bef8e` | 18506 | N | — |
| `evidence/holdout-plaza-46107302370-140862894699.json` | `85b540a86954f7ddba402409a6cf5d311cb975d4` | 57087 | N | — |
| `evidence/holdout-plaza-46107302370-140862894701.json` | `0999bf83cc19d01a1bd5dd07d27dfbf19ccfe0c9` | 27547 | N | — |
| `evidence/holdout-plaza-46107302370-140862894703.json` | `0ef9e9c7ce221ce4080eef125b30257c02d64a0e` | 23110 | N | — |
| `evidence/holdout-plaza-46107302370-140862894707.json` | `823f655f85c3f5b74c9a5732e11c439de021f77d` | 17127 | N | — |
| `evidence/holdout-plaza-46107302370-140862894716.json` | `238581c8dc6e982ce9e689384bd05716f9a279a0` | 17860 | N | — |
| `evidence/holdout-plaza-46107302370-140862894722.json` | `b8d58559f2f445a93c1528eb2e27c066da3553ec` | 19888 | N | — |
| `evidence/holdout-plaza-46107302370-140862894749.json` | `431ade1adb651dee6c3afe6c03d818bffb30b325` | 18109 | N | — |
| `evidence/holdout-plaza-46107302370-140862894756.json` | `99092b3a1d2c81971a7b4ff5969965e191743075` | 53724 | N | — |
| `evidence/holdout-plaza-46107302370-140862894842.json` | `192f30816d740179b0257311131e2da45eb0ca57` | 21555 | N | — |
| `evidence/holdout-plaza-coordinated-46109407191-140869422988.json` | `a164c2320befff2370fb7643f8e8caa24ff6db65` | 131665 | N | — |
| `evidence/holdout-plaza-diversified-46109683570-140870283592.json` | `a705a417ff473115d5c4498d12f88e663cd9d5f6` | 139563 | N | — |
| `evidence/holdout-plaza-experiment-46108263789-140865894906.json` | `64c916eb4369db120562189be8f886e57ac80ba9` | 5190 | N | — |
| `evidence/holdout-plaza-experiment-46108263789-140865894910.json` | `42bbcc3ddb2f9d9153cb839201c3fc2e2e23e75d` | 113 | N | — |
| `evidence/holdout-plaza-experiment-46108263789-140865894934.json` | `3fd9f13aa8e4e47c8f84fdb77e643195b0e337cd` | 26185 | N | — |
| `evidence/holdout-plaza-experiment-46108263789-140865894936.json` | `48a2a7a832c23ee9c2caee61255224aeb223ed85` | 8997 | N | — |
| `evidence/holdout-plaza-experiment-46108263789-140865894940.json` | `72288fe1c19dd7050ec4492d9a8a912db9a7cde4` | 4564 | N | — |
| `evidence/holdout-plaza-experiment-46108263789-140865894945.json` | `4219cec04f89168cf52cdc6b935a9cd9a2a46f1d` | 5280 | N | — |
| `evidence/holdout-plaza-experiment-46108263789-140865894960.json` | `77d70d646a2c30a146f2b3f711166cd58306a4a4` | 5993 | N | — |
| `evidence/holdout-plaza-experiment-46108263789-140865894964.json` | `faffc726c177dd2136cb92afd0b4ae9750de938e` | 7788 | N | — |
| `evidence/holdout-plaza-experiment-46108263789-140865894966.json` | `22ab19f8a3ced2b6ff352d6557538ad445748c94` | 4500 | N | — |
| `evidence/holdout-plaza-experiment-46108263789-140865894972.json` | `216cb2db37c4367b17259b22cfa64e4a966678e5` | 5056 | N | — |
| `evidence/holdout-plaza-experiment-46108263789-140865894975.json` | `1554f07920592e7c13397116862ec19ebfd131d2` | 10960 | N | — |
| `evidence/holdout-plaza-experiment-46108263789-140865894977.json` | `1244d1ace2dc0d8f3b0f6325252bc13093abbeb3` | 1374 | N | — |
| `evidence/holdout-plaza-experiment-46108263789-140865894984.json` | `1c5673707dea7888b9c66454e37d686da9e77be7` | 5809 | N | — |
| `evidence/holdout-plaza-experiment-46108263789-140865894987.json` | `ec73a41cee6d2e0678106a6bcd1cc7a39e7cd79d` | 9670 | N | — |
| `evidence/holdout-plaza-experiment-46108263789-140865894989.json` | `16c3a9671bb14c8130b0cd798e7f86f5680414cc` | 2552 | N | — |
| `evidence/holdout-plaza-experiment-46108263789-140865894996.json` | `ad9c8be410ce490806b414e00cfb6c05e5ee9e14` | 13244 | N | — |
| `evidence/holdout-plaza-recovery-structure-46108881890-140867778159.json` | `6cf08444ff16670e9fa532749239385b2fd25c6d` | 11402 | N | — |
| `evidence/holdout-plaza-recovery-structure-46108881890-140867778161.json` | `a6e3f55927b26e95c6cdf7e1e6727fed242e1957` | 11503 | N | — |
| `evidence/holdout-plaza-recovery-structure-46108881890-140867778173.json` | `69c58847066de76544e9d9d4e2385ac64a85b97b` | 7894 | N | — |
| `evidence/holdout-plaza-recovery-structure-46108881890-140867778174.json` | `5c2288698fd787370de7b546c89c9dcf9e1f3107` | 3625 | N | — |
| `evidence/holdout-plaza-recovery-structure-46108881890-140867778178.json` | `f3d552e1cf97662236b529560155bb210201818d` | 14569 | N | — |
| `evidence/holdout-plaza-recovery-structure-46108881890-140867778180.json` | `816d9b6882086ef5d3de01aa87974b9ef257d382` | 9798 | N | — |
| `evidence/holdout-plaza-recovery-structure-46108881890-140867778189.json` | `889882fb843af4c811bd9db7ac5c7d80bb9fbacc` | 6631 | N | — |
| `evidence/holdout-plaza-recovery-structure-46108881890-140867778191.json` | `20a6cdd7f51d85c9311c0e14d93176d3f102bf79` | 5234 | N | — |
| `evidence/holdout-plaza-recovery-structure-46108881890-140867778197.json` | `3a66275c829167c5d4b3b6a7690b8464d78f3c28` | 13261 | N | — |
| `evidence/holdout-plaza-recovery-structure-46108881890-140867778204.json` | `e74dcce2c0acfc6e95718a8732f5652f89e69b65` | 5946 | N | — |
| `evidence/holdout-plaza-recovery-structure-46108881890-140867778210.json` | `f24e21b008a1587c37930cfc0aec1d94363839a1` | 6196 | N | — |
| `evidence/holdout-plaza-recovery-structure-46108881890-140867778220.json` | `8a08a2b2e3498131a5dbb6081bda6c48370b10d0` | 5801 | N | — |
| `evidence/holdout-plaza-recovery-structure-46108881890-140867778247.json` | `787e188b6985b541c500ab4465d22d0265c25dda` | 1590 | N | — |
| `evidence/holdout-plaza-recovery-structure-46108881890-140867778269.json` | `9e2d74010525ae96b97abb6c89e918c005b34a8c` | 5699 | N | — |
| `evidence/holdout-plaza-residual-46109864136-140870850918.json` | `6d6d485c06bba1b3e9990b42f2977b61de76ae5c` | 105208 | N | — |
| `evidence/holdout-precision-audit-46106485849-140860354845.json` | `35dae3398cf25e14c8b2009bf18cb275c991fb18` | 21349 | N | — |
| `evidence/holdout-precision-contact-46106182826-140859416624.json` | `abbc2d65e95b3384da68897605d26a45f2836c00` | 9611 | H | `scripts/development/research/ares-p5-holdout-precision-audit-lock.mjs` (potential-active-consumer) |
| `evidence/holdout-reform-46105076686-140855972403.json` | `a40e4411f9e96c49c90cf0bab512b3915f4fc7a3` | 11977 | N | — |
| `evidence/holdout-reform-46105076686-140855972435.json` | `6aff10b8d219b9ebd38c8c12ed953861b7d73161` | 29023 | N | — |
| `evidence/holdout-reform-46105076686-140855972451.json` | `4d5a5c3dfb49feae266e4eb9c22c91babd8d1326` | 36061 | N | — |
| `evidence/holdout-reform-46105076686-140855972454.json` | `0893cc678ce950623be5bd3ae06a2b6fc3962de5` | 29342 | N | — |
| `evidence/holdout-reform-46105076686-140855972462.json` | `111092903253c300fe08d4b0290345ae0d1c23e4` | 10465 | N | — |
| `evidence/holdout-reform-46105076686-140855972463.json` | `159edf5ec71640e6d780dab2761d5af12cadb985` | 10483 | N | — |
| `evidence/holdout-reform-46105076686-140855972464.json` | `054adf04def21c3ffdcc23825928130a88c29642` | 37276 | N | — |
| `evidence/holdout-reform-46105076686-140855972471.json` | `7d668acf1df7bdb8ae5a9f672969805bef81c976` | 36048 | N | — |
| `evidence/holdout-reform-46105076686-140855972477.json` | `c131223b81ea490c912eb1662bfa1d6a070311a4` | 11973 | N | — |
| `evidence/holdout-reform-46105076686-140855972480.json` | `0d93eeadf44e8b29ea29d2b00f494588629bab2b` | 113 | N | — |
| `evidence/holdout-reform-46105076686-140855972483.json` | `9416d6b6a42b09a72392d55f3d028fa7062b6f38` | 113 | N | — |
| `evidence/holdout-reform-46105076686-140855972484.json` | `63ae42ee3dcf9e566320b8a2d70f9316c30a9d10` | 29019 | N | — |
| `evidence/holdout-reform-46105076686-140855972487.json` | `cf2b352c8d144500e2335de4bd4bcb2eadc8bcba` | 11301 | N | — |
| `evidence/holdout-reform-46105076686-140855972495.json` | `8615f76f9668ed702c3eb431c6ed0bef6f3c8f9d` | 113 | N | — |
| `evidence/holdout-reform-46105076686-140855972505.json` | `609d813f8ba2ec6d572895c6d191f234a893f9d8` | 11904 | N | — |
| `evidence/holdout-reform-46105076686-140855972511.json` | `19a0ce08a2ccfbea2a818a793c0e5e1c6fec9d38` | 113 | N | — |
| `evidence/holdout-reform-audit-46105326774-140856745272.json` | `73dff6fe353e58199198ac41f08abc8504f46574` | 2280 | N | — |
| `evidence/holdout-reform-repair-46105648256-140857711740.json` | `a082e6bf41e46350ba4ad478493d9c3b61a08bb7` | 20179 | H | `scripts/development/research/ares-p5-holdout-combined-seeds.mjs` (potential-active-consumer) |
| `evidence/holdout-reform-repair-46105648256-140857711749.json` | `2908ddc9df5d102ad687417468762b20de7f211a` | 113 | N | — |
| `evidence/holdout-reform-repair-46105648256-140857711757.json` | `2159d45868b9c35ea5e15b406d56a4d224e2dcaa` | 113 | N | — |
| `evidence/holdout-reform-repair-46105648256-140857711761.json` | `6c8bf7e287aa3071c793be28efec4666826556e1` | 4301 | N | — |
| `evidence/holdout-reform-repair-46105648256-140857711766.json` | `3c583b4f1091abfdbf2a5c69f0024a42d518ae53` | 9033 | N | — |
| `evidence/holdout-reform-repair-46105648256-140857711770.json` | `475e69ce544130cf5acae4d77ad95844dbae2f00` | 10299 | N | — |
| `evidence/holdout-reform-repair-46105648256-140857711771.json` | `530e705a797b89c18e49e50c26d3f2a86efee3d7` | 113 | N | — |
| `evidence/holdout-reform-repair-46105648256-140857711782.json` | `7d60e1f26563cf3fd9a1f0e3943e0cdc17d674f2` | 113 | N | — |
| `evidence/holdout-rotation-46103464314-140850938491.json` | `8f3a37cf7918dedd5c983abc70db020046c396c1` | 1798 | N | — |
| `evidence/holdout-rotation-46103464314-140850938494.json` | `cd5ea2e3079a834412e1e3e7c0fa158b8e980496` | 113 | N | — |
| `evidence/holdout-rotation-46103464314-140850938506.json` | `8c64d243ba0be408173ab37fac9002c20da68b28` | 5253 | N | — |
| `evidence/holdout-rotation-46103464314-140850938510.json` | `cd4f48ecd21f301951394c59c3ddd3670d228555` | 113 | N | — |
| `evidence/holdout-rotation-46103464314-140850938515.json` | `3359725e6fc226bb5f68c0e8746a87d3c507397c` | 5448 | N | — |
| `evidence/holdout-rotation-46103464314-140850938539.json` | `d9784a0c6abd6239f447c1b30b824d83d5dd4ca9` | 113 | N | — |
| `evidence/holdout-rotation-46103464314-140850938542.json` | `355dba1bdebbd98c7761e43bc2356db3957d659f` | 113 | N | — |
| `evidence/holdout-rotation-46103464314-140850938712.json` | `81879ebc6092a8559de60a11d804fc26c624ebae` | 3989 | N | — |
| `evidence/holdout-topology-46099035262-140837110633.json` | `3ad3eb3b8cc4f0ca8b4ce192f7857b9890acd768` | 53676 | N | — |
| `evidence/holdout-topology-46099035262-140837110641.json` | `d1845e401a77eb5733ecf538fc6c71982e08dec3` | 30242 | N | — |
| `evidence/holdout-topology-46099035262-140837110651.json` | `0f1d9bff510d277e05f94ddc0dc7f333cd7da301` | 106939 | N | — |
| `evidence/holdout-topology-46099035262-140837110653.json` | `dd96d36fc921b68d9940b641f8c96c7d60a082f2` | 98191 | N | — |
| `evidence/holdout-topology-46099035262-140837110657.json` | `e91095545d393225846d8eaeebdd79459df58797` | 101189 | N | — |
| `evidence/holdout-topology-46099035262-140837110664.json` | `39f4ca70b0f92d0b98d51f761fe4936c13948d53` | 32297 | N | — |
| `evidence/holdout-topology-46099035262-140837110675.json` | `b238259f8f17ddde9d8c39608647cec8b5b9aa5b` | 100937 | N | — |
| `evidence/holdout-topology-46099035262-140837110682.json` | `80ecf34b1f4241a27fa6d2a79942af8a510759a4` | 96871 | N | — |
| `evidence/holdout-topology-46099035262-140837110687.json` | `3a7b4bc4e3a944f4e6a5f18c12af9003548f818a` | 35938 | N | — |
| `evidence/holdout-topology-46099035262-140837110688.json` | `9c4606954869296ab6c99b589af3a77ca4a67bde` | 41116 | N | — |
| `evidence/holdout-topology-46099035262-140837110705.json` | `abc8d619928df04cb074cb38f2b2a1cea34fda7f` | 26027 | N | — |
| `evidence/holdout-topology-46099035262-140837110710.json` | `786fe9530a28b90aac196be267386bdc4b590513` | 28875 | N | — |
| `evidence/holdout-topology-46099035262-140837110715.json` | `1d155a52a5475b8269bcdb435e65e146d8c16bcb` | 56981 | N | — |
| `evidence/holdout-topology-46099035262-140837110738.json` | `8a39d737131671e4f7a66ffe1c747579f3527265` | 56710 | N | — |
| `evidence/holdout-topology-46099035262-140837110755.json` | `cf33c123a72cdb4fb8e55f4059741373a3cd2d9a` | 41134 | N | — |
| `evidence/holdout-topology-46099035262-140837110842.json` | `5c615894368a36cef52d3550eab7bd8e01acf694` | 37490 | N | — |
| `evidence/p4x-radial-46084869809-140792049302.json` | `c0545db76bd46571c0487891c14aed77e00c9373` | 1639 | N | — |
| `evidence/p4x-radial-46084869809-140792049304.json` | `6a3814b16ff234d9c6212fd34ee8eee695e1db3c` | 1599 | N | — |
| `evidence/p4x-radial-46084869809-140792049320.json` | `4e24eaa5d17ac523b9b241234ac05c6f566ce149` | 1648 | N | — |
| `evidence/p4x-radial-46084869809-140792049325.json` | `da3657d5ab47bbf6cf6f435a6103a7020526bd53` | 1597 | N | — |
| `evidence/p4x-radial-46084869809-140792049331.json` | `47ad40cd57d80633d29d9131289dad3d1de67962` | 1651 | N | — |
| `evidence/p4x-radial-46084869809-140792049338.json` | `6cc0e38785f30308c6554e8e47583ae24d47f287` | 1596 | N | — |
| `evidence/p4x-radial-46084869809-140792049351.json` | `a34ab5664f2ef902a45e31190a91e4df1ffa9b32` | 1655 | N | — |
| `evidence/p4x-radial-46084869809-140792049360.json` | `b6ed1885d9113165857d315c19c92421508e460e` | 1652 | N | — |
| `evidence/p4x-radial-diagnostic-46085241986-140793222477.json` | `e1e7c788f52a9fce33b60cd10e58adc884c1f85b` | 29280 | N | — |
| `evidence/p4x-radial-diagnostic-46085241986-140793222484.json` | `e82125b7fd03789c2427af5acfff3fe934f8b8f0` | 27870 | N | — |
| `evidence/p4x-radial-diagnostic-46085241986-140793222489.json` | `c8de5d8fc3da195f0866c50f7fb79e55cbdd29fe` | 33055 | N | — |
| `evidence/p4x-radial-diagnostic-46085241986-140793222491.json` | `6e67ec33aaf19f12afe8ac55a8f61492a948e337` | 84422 | N | — |
| `evidence/p4x-radial-diagnostic-46085241986-140793222494.json` | `12aa4272b6a4b492090e1cfc955654acba8f4d29` | 26671 | N | — |
| `evidence/p4x-radial-diagnostic-46085241986-140793222498.json` | `809e91614b5f258862e45b13a1b07fed2c7ec2e4` | 42644 | N | — |
| `evidence/p4x-radial-diagnostic-46085241986-140793222503.json` | `add38bce91c04475ceec6fbaadac1ddc77c1cd45` | 47868 | N | — |
| `evidence/p4x-radial-diagnostic-46085241986-140793222516.json` | `c9c0761617a09c2a8dde87c98351da9c310166eb` | 21928 | N | — |
| `evidence/p4x-radial-diagnostic-46085241986-140793222520.json` | `7e8c944ffbc275bf61c0aa6272b839bf8ad3cb5d` | 23976 | N | — |
| `evidence/p4x-radial-diagnostic-46085241986-140793222542.json` | `a4c30c46b70ce2a62c1fbddd669554000b1a419e` | 42550 | N | — |
| `evidence/p4x-radial-diagnostic-46085241986-140793222554.json` | `d58232ea5ea1719c9464a3254b431b9d96e9cf6c` | 81148 | N | — |
| `evidence/p4x-radial-diagnostic-46085241986-140793222558.json` | `2f9726f271431d794d45057cf02a801fda456056` | 20303 | N | — |
| `evidence/p4x-radial-diagnostic-46085241986-140793222559.json` | `c77b425b9a3517675206e6478794364993a05768` | 25394 | N | — |
| `evidence/p4x-radial-diagnostic-46085241986-140793222561.json` | `10a5f773024afe0c7abb08e129998604bd665210` | 50635 | N | — |
| `evidence/p4x-radial-diagnostic-46085241986-140793222590.json` | `e871e789492a850ce753b560e772896b56bb069c` | 74482 | N | — |
| `evidence/p4x-radial-diagnostic-46085241986-140793222594.json` | `ec8c8b3a11b577174da78b75b1f5cb5f0884ad3b` | 22226 | N | — |
| `evidence/p4x-residual-46085750197-140794917823.json` | `abc68cbce659117cd737d4b18ff994bee31d0197` | 1786 | N | — |
| `evidence/p4x-residual-46085750197-140794917843.json` | `77bc25b073e621a8876f109987caac09216d9b4e` | 1787 | N | — |
| `evidence/p4x-residual-46085750197-140794917846.json` | `ac74ecdd530e7fd46f065581f1d1c0c17229f124` | 1814 | N | — |
| `evidence/p4x-residual-46085750197-140794917850.json` | `247a402123c220a34fe0814ab1f8dad20a63ce22` | 1816 | N | — |
| `evidence/p4x-residual-46085750197-140794917861.json` | `3b57565d50b2967a14af3b6606369be5b037c20f` | 1821 | N | — |
| `evidence/p4x-residual-46085750197-140794917879.json` | `0a8685209e6a33f7531a4856cb05ec85565c07c5` | 1789 | N | — |
| `evidence/p4x-residual-46085750197-140794917880.json` | `a2f52e1f5a7751d8d8ae1f6a57829ebfc719b413` | 1815 | N | — |
| `evidence/p4x-residual-46085750197-140794917907.json` | `a2b523af1e24728bb0777d3d434f8d8eeae14077` | 1816 | N | — |
| `evidence/p4x-x34-46081610845-140781697373.json` | `885a9f7b8621f465043f68dd05c20c5ee318a139` | 7943 | N | — |
| `evidence/p4x-x34-46081610845-140781697388.json` | `917c9e58250307dedaa422ba5f34f175b80dcf93` | 10753 | N | — |
| `evidence/p4x-x34-46081610845-140781697393.json` | `93c25e25bfe7b20612b176539790cb7ef6a0e8f1` | 1031 | N | — |
| `evidence/p4x-x34-46081610845-140781697410.json` | `5162f11f9029918db2ef48931e078c35db0834bf` | 6262 | N | — |
| `evidence/p4x-x34-46081610845-140781697428.json` | `e2b77bbb41d9461095fd0816e644900bf43809d7` | 1039 | N | — |
| `evidence/p4x-x34-46081610845-140781697429.json` | `f62b0eb91734062be399c757b77f3dd61b81cd29` | 5762 | N | — |
| `evidence/p4x-x34-46081610845-140781697477.json` | `7f354103f02e3faf355c2e0d22997f03f2b2c8d2` | 4660 | N | — |
| `evidence/p4x-x34-46081610845-140781697478.json` | `0d6a73a4fc43c78cf9c333cce4ec05d7e67e5c78` | 6013 | N | — |
| `evidence/p4x-x34-46081610845-140781697482.json` | `0f770740d36fac10be387c90656b8bc3c431b256` | 6683 | N | — |
| `evidence/p4x-x34-46081610845-140781697499.json` | `6aa62a276ef357529773fb5f84a60f6393224e0d` | 6713 | N | — |
| `evidence/p4x-x34-46081610845-140781697516.json` | `5aafa8ecb0c23888e6208a87f3bde7cae0fbb467` | 6229 | N | — |
| `evidence/p4x-x34-46081610845-140781697526.json` | `8381691734f042ad07a630aed3407a5672300217` | 5973 | N | — |
| `evidence/p4x-x34-46081610845-140781697545.json` | `01ae4de5eb92ec5a22c6ddc3406e2eaa51d77513` | 9506 | N | — |
| `evidence/p4x-x34-46081610845-140781697615.json` | `18b7aabbd948ec085c868b070e847af2f08df71f` | 6699 | N | — |
| `evidence/p4x-x56-46082929001-140785903450.json` | `76bac0ac6626c393bb20bef7eec2d95b29cd41ba` | 6243 | N | — |
| `evidence/p4x-x56-46082929001-140785903453.json` | `ab3f0625e15f9f7617ff749871dcf9f1bfa6cd54` | 1416 | N | — |
| `evidence/p4x-x56-46082929001-140785903489.json` | `57a47ae7f64b6faad12b9c92321745e962f8361e` | 7879 | N | — |
| `evidence/p4x-x56-46082929001-140785903490.json` | `e8a7a62193430a199296e88d3d4f3305e92c4939` | 5749 | N | — |
| `evidence/p4x-x56-46082929001-140785903491.json` | `2a7dd2314373998a0ad7ec036dd6b76995de41c4` | 6202 | N | — |
| `evidence/p4x-x56-46082929001-140785903495.json` | `8bf0234ceff456a6be7beefb51fedf594cf28f18` | 6818 | N | — |
| `evidence/p4x-x56-46082929001-140785903502.json` | `bfa55d19758dd6e7352eadfaf0c6c6b7dae432cd` | 1416 | N | — |
| `evidence/p4x-x56-46082929001-140785903532.json` | `e580d2cc11ebec91af6c8b8f81e794ad2c99e301` | 1413 | N | — |
| `evidence/p4x-x7-connected-minimum-46079959187.json` | `0f8afa52bc6bc4d9ed30651c920d1d77edcd6b74` | 25206 | H | `docs/plans/0.3x/ares-p4x-constraint-directed-recovery.md` (documentation); `tests/fixtures/ares-p4x-x7-minima.json` (potential-active-consumer) |
| `evidence/p4x-x7-geometry-46084010041-140789354620.json` | `1fe75ce7b2ef6b7238547059c2fc7336691b64eb` | 6364 | N | — |
| `evidence/p4x-x7-geometry-46084010041-140789354631.json` | `3179ba88c83a893740fe0def83b2d99aa023ece9` | 9006 | N | — |
| `evidence/p4x-x7-geometry-46084010041-140789354640.json` | `debb0e9467ba4d8f74d370e98c6fd058a5e3677d` | 1504 | N | — |
| `evidence/p4x-x7-geometry-46084010041-140789354644.json` | `9b906debca56191765f78dc49d4b967a43d77e24` | 7397 | N | — |
| `evidence/p4x-x7-geometry-46084010041-140789354645.json` | `f7de437d3565a88e18cdbe30fe4ed9bf0aad8545` | 9465 | N | — |
| `evidence/p4x-x7-geometry-46084010041-140789354647.json` | `524b2891db4b9728cd1987843b12b6e0f96998af` | 1498 | N | — |
| `evidence/p4x-x7-geometry-46084010041-140789354648.json` | `fa346ef9258127e6014194fb3c1c18e72fe671f2` | 1503 | N | — |
| `evidence/p4x-x7-geometry-46084010041-140789354652.json` | `6dd6e9c8a7f073e95f78d19a523ac1ae8405bc8a` | 9877 | N | — |
| `evidence/p4x-x7-geometry-46084010041-140789354662.json` | `13159db09ae61cc70d6e885a495d10fbae169f56` | 9875 | N | — |
| `evidence/p4x-x7-geometry-46084010041-140789354665.json` | `6e3c547567c9e8f310160ad74759cb17f8acac7c` | 7400 | N | — |
| `evidence/p4x-x7-geometry-46084010041-140789354674.json` | `b6faaafb75a16784781e2d9b828d56a6cee0635b` | 9877 | N | — |
| `evidence/p4x-x7-geometry-46084010041-140789354679.json` | `38e3bff045d048265159a6367758aec887f6446c` | 7617 | N | — |
| `evidence/p4x-x7-geometry-46084010041-140789354681.json` | `a3957a8adcccc532e5f9a8a045b242f086fc2652` | 7414 | N | — |
| `evidence/p4x-x7-geometry-46084010041-140789354694.json` | `7260114dee926b910cfef611bfe63118ad823c18` | 6865 | N | — |
| `evidence/p4x-x7-geometry-46084010041-140789354701.json` | `60245e2fd93950f74a65a521fdf44b0139ca77f8` | 1497 | N | — |
| `evidence/p4x-x7-geometry-46084010041-140789354702.json` | `f24e0917e75ac5c0cd39f6ac0ee7764ea97a46d3` | 7403 | N | — |
| `evidence/p4x-x8-46086842919-140798384643.json` | `c7f0b2ce078fb04e6c279dcbf38baf7e5d5e2940` | 40470 | N | — |
| `evidence/p4x-x8-46086842919-140798384652.json` | `2a692cbc6b3444cb97e75a424ebe096856a7f4e0` | 22901 | N | — |
| `evidence/p4x-x8-46086842919-140798384661.json` | `4e7614208d06d1e0367e0ff4cfced40bdad53a4b` | 23408 | N | — |
| `evidence/p4x-x8-46086842919-140798384662.json` | `e1c186b43881a31c2989100dee52d067980ac418` | 15941 | N | — |
| `evidence/p4x-x8-46086842919-140798384664.json` | `e6aac411fcc63a6281e2460e23c258770fc51247` | 17102 | N | — |
| `evidence/p4x-x8-46086842919-140798384671.json` | `cec0c40a13a960a7b48d54f64e30301a7a88b661` | 32147 | N | — |
| `evidence/p4x-x8-46086842919-140798384678.json` | `809b73db0a0d604e83d7bbeeb35b3df9e4d0ffbf` | 16853 | N | — |
| `evidence/p4x-x8-46086842919-140798384696.json` | `3450e2cbf0328aa97c153014883bab1637235e22` | 27208 | N | — |
| `evidence/p4x-x8-46086842919-140798384699.json` | `9ab0c9de70a318cad66f3912143dd95739584506` | 25825 | N | — |
| `evidence/p4x-x8-46086842919-140798384704.json` | `f26da23dc96ef7b63e09331b302d6dcae17d3cc5` | 26170 | N | — |
| `evidence/p4x-x8-46086842919-140798384717.json` | `4cf37b940d759d77b3b6a0d15f0868c2e046c586` | 24550 | N | — |
| `evidence/p4x-x8-46086842919-140798384728.json` | `d281b7fdc1068496e0f86577ef08b3a0a132bfec` | 18944 | N | — |
| `evidence/p4x-x8-46086842919-140798384732.json` | `01ff5ca99eeb05b6ca60e5fb01eec6d416aaa20c` | 20327 | N | — |
| `evidence/p4x-x8-46086842919-140798384733.json` | `fb8a62f9dc04ce009c2b1ede9c5baa72ff5c9c4d` | 22861 | N | — |
| `evidence/p4x-x8-46086842919-140798384760.json` | `02fdd01adf43f4187810744ee9c3b212274a94b4` | 27810 | N | — |
| `evidence/p4x-x8-46086842919-140798384794.json` | `4f78b4840730de7e4fe94c8c56edd918965c9b76` | 4906 | N | — |
| `evidence/p5-ab-46088731614-140804463822.json` | `0b97ecdc40fa3d8e719beca24e660a62823609f8` | 6897 | D | `docs/plans/0.3x/ares-p5-topology-normalization.md` (documentation) |
| `evidence/p5-ab2-46089624742-140807320614.json` | `c096ceabe6d5ec5e9a39fb1955ab1bc22ab833e8` | 48172 | N | — |
| `evidence/p5-ab2-46089624742-140807320660.json` | `ec1b876ce11a21c84e08a9cb57d9f177f1f61fe8` | 8811 | N | — |
| `evidence/p5-c1-46089879780-140808174708.json` | `2db8444914318bd1fdf2b4b23132c837b993ea57` | 858 | D | `docs/plans/0.3x/ares-p5-topology-normalization.md` (documentation) |
| `evidence/p5-c1b-46090179953-140809094151.json` | `f74a48a6fa0ea37f16f61ffebf3c5316dfd671bb` | 14097 | D | `docs/plans/0.3x/ares-p5-topology-normalization.md` (documentation) |
| `evidence/p5-c2-46090458801-140809950065.json` | `e68c9902aeebce4c0fa21e0b096565277297baff` | 993 | D | `docs/plans/0.3x/ares-p5-topology-normalization.md` (documentation) |
| `evidence/p5-c2b-46090880309-140811304941.json` | `9b68d94e2737a33e636243de05e8d3b3f3b228e6` | 997 | D | `docs/plans/0.3x/ares-p5-topology-normalization.md` (documentation) |
| `evidence/p5-d1-46091838570-140814409603.json` | `36d15961f3ef59254f3233fbb2b593a97af17043` | 14606 | N | — |
| `evidence/p5-d1-46091838570-140814409619.json` | `e3b1fc6993597eff828549b044726fa9ee4f290e` | 78214 | N | — |
| `evidence/p5-d1-46091838570-140814409630.json` | `2d24c47faa4ac92c2e86fdcc8c275c7ade9f1b44` | 15544 | N | — |
| `evidence/p5-d1-46091838570-140814409631.json` | `c2f121f79165c2dc7263a66f82ea3888cb481a12` | 14928 | N | — |
| `evidence/p5-d1-46091838570-140814409653.json` | `8591ca1f0fc0084184cb2c78fb2278ba2f682bb2` | 123609 | N | — |
| `evidence/p5-d1-46091838570-140814409656.json` | `54be756a7c94d068e6f7c713a0afc57805bb537e` | 62224 | N | — |
| `evidence/p5-d1-46091838570-140814409662.json` | `860ddecf4a4734f43da4bb262c3fd21e0f4acdf2` | 98011 | N | — |
| `evidence/p5-d1-46091838570-140814409665.json` | `96f9b918814c3edb791ce18c17898dae7b7dcf9d` | 15477 | N | — |
| `evidence/p5-d2-46092439666-140816270090.json` | `0f45195872ce9951c9685e509cd3e1f50fa7add1` | 37790 | N | — |
| `evidence/p5-d2-46092439666-140816270105.json` | `60a270dd799ed6a4b89fbbbeae360231422e6f82` | 28379 | N | — |
| `evidence/p5-d2-46092439666-140816270140.json` | `61f5b97d1752c3221ac7b479856140c8d81698a2` | 34481 | N | — |
| `evidence/p5-d2-46092439666-140816270227.json` | `c7302aa60f6cdcc18e08bd48d888af6a09a82c41` | 28487 | N | — |
| `evidence/p5-d2b-46093113634-140818372306.json` | `5a308fac3158bd1b42d0fe29edcbdbe81e496488` | 48088 | N | — |
| `evidence/p5-d2b-46093113634-140818372376.json` | `274a617c1c67f5f603603ea0137abbc199dcdccc` | 43862 | N | — |
| `evidence/p5-d2b-46093113634-140818372396.json` | `79191540cb189e825191daade2f92d9b7a38351a` | 37776 | N | — |
| `evidence/p5-d2b-46093113634-140818372410.json` | `ea9a2eb97b69cd0a42ce9cd426de739692ad766b` | 40205 | N | — |
| `evidence/p5-d4-46093791514-140820553028.json` | `dd000ba12cb7db1bf1d1af105fb2619bccc230de` | 4117 | D | `docs/plans/0.3x/ares-p5-topology-normalization.md` (documentation) |
| `evidence/p5-d5-46094085787-140821426308.json` | `cfa46bfaa5a6dda567789249017ca409a7770426` | 3077 | N | — |
| `evidence/p5-d6-46094085787-140821426246.json` | `639a46bac607629fe181d615d23ad21994cd93c8` | 53856 | N | — |
| `evidence/p5-d6-46094085787-140821426280.json` | `c6f175e0c402bf42cc200bcad4ed95038b60c1a0` | 54827 | N | — |
| `evidence/p5-d6-46094085787-140821426310.json` | `1681c5ae23f41b1cc75559e676cc21fee7d1ddf8` | 64206 | N | — |
| `evidence/p5-d6-46094085787-140821426354.json` | `fd9c4b5053aa259223d517e5642b0469582e53d3` | 58558 | N | — |
| `evidence/p5-ef-merge-46094749200-140823546433.json` | `9967c1aa5a914f51fe0268e922db7e51b460677c` | 6116 | N | — |
| `evidence/p5-ef-split-46094749200-140823546502.json` | `c68c6903edcaa0f733e4c2a831a1113507154402` | 32276 | N | — |
| `evidence/p5-g1-46095260770-140825067413.json` | `3a09d63b779dbbbe5731e32985829b18f60b881d` | 35642 | D | `docs/plans/0.3x/ares-p5-topology-normalization.md` (documentation) |
| `evidence/p5-g2-46095635291-140826274280.json` | `21450b9c68540c5802a5bec318e22985e90d0ccf` | 27870 | D | `docs/plans/0.3x/ares-p5-topology-normalization.md` (documentation) |
| `evidence/p5-g2d-c-46095919854-140827174229.json` | `d2fe8b0016ac9020eadaae771a671e106c099a2a` | 60449 | D | `docs/plans/0.3x/ares-p5-topology-normalization.md` (documentation) |
| `evidence/p5-g2d-g-46095919854-140827174235.json` | `e85dd558cf763d4439f267d50a362784a47b0f58` | 40602 | D | `docs/plans/0.3x/ares-p5-topology-normalization.md` (documentation) |
| `evidence/p6-tournament-46187999003-141112239719.json` | `3bd3bcfde2c54d3c6e304f35ba44e8ed5a67c7d3` | 10156 | N | — |
| `evidence/p6-tournament-46187999003-141112239720.json` | `726a0a2f25415e24d206bdc580db9eb8c4505ae8` | 10374 | N | — |
| `evidence/p6-tournament-46187999003-141112239724.json` | `10efdee4178f9ec6ef4b07aa63f8cdb9aa615f43` | 10323 | N | — |
| `evidence/p6-tournament-46187999003-141112239730.json` | `86826dd7d793c5866e82dd47df813bd307e5fe90` | 10450 | N | — |
| `evidence/p6-tournament-46187999003-141112239734.json` | `05d0313d859265b29526f3bce23ff9ddbe0fbc19` | 5312 | N | — |
| `evidence/p6-tournament-46187999003-141112239762.json` | `a0d20be1ace12913b784061b4c9d02bb22697331` | 5630 | N | — |
| `evidence/p6-tournament-46187999003-141112239805.json` | `030b660a2f6491bbb639fa4360c1047b2f13e43f` | 10194 | N | — |
| `evidence/p6-tournament-46187999003-141112239807.json` | `b201717299abbf161956be6b2ae0fb1dd104c542` | 5715 | N | — |
| `evidence/p6-tournament-46187999003-141112239830.json` | `40b47457a88c6dd3f2deafeaab485ac0476dcdac` | 5033 | N | — |
| `evidence/p6-tournament-46187999003-141112239834.json` | `1b4916e54c4aef4dfab7d1bc2984a1410c020096` | 5029 | N | — |
| `evidence/p6-tournament-46187999003-141112239852.json` | `1ad7187d48bfbaa96f383f51bbd404d0ec06e8f9` | 5246 | N | — |
| `evidence/p6-tournament-46187999003-141112239853.json` | `cfe71c7305a496ababa191b63614a08439bbfefa` | 5110 | N | — |
| `evidence/p6-tournament-46187999003-141112239861.json` | `5d96dc54a25b5799f4bad5adf7bf87a1c28c9cc9` | 5111 | N | — |
| `evidence/p6-tournament-46187999003-141112239904.json` | `f2d664ee0bbc9cb9dae459dd39d69bfa86115db8` | 5042 | N | — |
| `evidence/p6-tournament-46187999003-141112239967.json` | `4f749397d1c270183950dc990132b14b74004dd0` | 5044 | N | — |
| `evidence/p7-adaptive-envelope-46225393640-linear.json` | `44201af9068209be54bf7ca892a53c18e1010745` | 1202144 | N | — |
| `evidence/p7-adaptive-envelope-46225393640-organic.json` | `3bc3e227dd4d9fbdd7985ae5202c7e4390e16c36` | 665844 | N | — |
| `evidence/p7-adaptive-envelope-46225393640-planned.json` | `c95376465e06bd7b8e2d98fe355c51cf4be35d2e` | 864209 | N | — |
| `evidence/p7-adaptive-envelope-46225393640-radial.json` | `4204b2cfe86c7f06b8aedc14cb0ac80af74f1083` | 434309 | N | — |
| `evidence/p7-adaptive-road-repair-46226914778-linear.json` | `4888da9567788245af91334785ed667c630c6edd` | 83504 | N | — |
| `evidence/p7-adaptive-road-repair-46226914778-organic.json` | `384fdc73953ccadea4fe97a883bf109b528fa372` | 59190 | N | — |
| `evidence/p7-adaptive-road-repair-46226914778-planned.json` | `3718451e885d058d055b0def2b35ada11e15a928` | 63259 | N | — |
| `evidence/p7-adaptive-road-repair-46226914778-radial.json` | `1e49ff8f99ee9124d70f5bec77d841d0af0a8fd9` | 39787 | N | — |
| `evidence/p7-ascension-batch-i-scout-46386349596-summary.json` | `2b60148566bf3354350082ba0feb25e355ac3f46` | 1197 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-batch-ii-finale-scout-46496708965-summary.json` | `7673dc8d943d82ce73a8e9d7d02198094ec2f585` | 1491 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-batch-ii-p4-vanguard-46495541622-summary.json` | `4c73ee42941df81ff4456888184b630b181ec463` | 1231 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-batch-ii-road-vanguard-46489998005-summary.json` | `523199e0c4119d418e24f417f1f97befa646c90c` | 1179 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-batch-ii-structural-vanguard-46491934768-summary.json` | `d2026aa1b368cb548e2fa5133db810422d408410` | 1496 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-batch-ii-tier-scout-46494184497-summary.json` | `d9cd711e2b7dae01de2b88e654a2f9d1e2b46140` | 967 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-batch-ii-utf8-scout-46389105724-summary.json` | `c4c437fe1e8004410995428d0436c69806dbe986` | 967 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-batch-ii-vanguard-46387506884-summary.json` | `0cb74e2a76edb157fbc218e58d64c409751f8634` | 1285 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-batch-ii-witness-scout-46493419081-summary.json` | `f6085e1667085b45f1bcb3784fb073b3b891c422` | 1084 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-d071-46376117090-summary.json` | `d18e0a563274830855a8ad51133144ad3da11ff5` | 1890 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-d072a-scout-46378525890-summary.json` | `9c89e6070c8bca8c0e36118dd537f680932b52a5` | 1324 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-d072b-scout-46379100967-summary.json` | `aeec1e3c4c0c12011340114d9d62f567c2adc55f` | 1141 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-d072c-scout-46379803035-summary.json` | `5a3c457d15f4cf6496c490b7f930fe5ba696715e` | 1113 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-d072d1-scout-46380515355-summary.json` | `7f5ff4cf49510177be40916d3192cd6ae9903eaa` | 1150 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-d072d2-scout-46381021832-summary.json` | `9b98b7fed87b60b4f4d4d36c5b8faf31d3f7d64d` | 1170 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-d072e1-scout-46381924146-summary.json` | `6b716c8b86b829021ca2d2df9fc004e2e15ada56` | 1190 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-d072e2-scout-46383513410-summary.json` | `30e170c13afb451264b693262c783fe504814b7d` | 1700 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-d072f1-scout-46384458228-summary.json` | `a26f22036aa49c2d370ba01c3c700f1916d2e5b9` | 1164 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-grand-finale-46523190917-summary.json` | `448ed7fafba444fbdc89ff12259bb68b2650d803` | 3223 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-ascension-royal-inspection-46522660887-summary.json` | `d7769d5f89d3a5edfce96b15cd6d934860a571f4` | 15581 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-border-broadening-46224336088-linear.json` | `d262d347adcd3707c44fab0b0c72c6cb6bec87f2` | 218508 | N | — |
| `evidence/p7-border-broadening-46224336088-organic.json` | `2000091b450a8aab019c28a17b2301450c45bf36` | 209867 | N | — |
| `evidence/p7-border-broadening-46224336088-planned.json` | `fd0647412a5ab1c0e26afe20f8e62076b617a4fd` | 161888 | N | — |
| `evidence/p7-border-broadening-46224336088-radial.json` | `80aff39831046d065f84919b892848bca8d7c956` | 119715 | N | — |
| `evidence/p7-boundary-anchor-relax-46222381063-linear.json` | `5b6c2f7c832ee06632f410471e84f5e73b2090fa` | 365808 | N | — |
| `evidence/p7-boundary-anchor-relax-46222381063-organic.json` | `7e86cd4070f86bf18e4eadf644045f9a62873cb4` | 185212 | N | — |
| `evidence/p7-boundary-anchor-relax-46222381063-planned.json` | `023bc8ebdd271ea4a0d5bf8b5a929f58674328b8` | 152443 | N | — |
| `evidence/p7-boundary-anchor-relax-46222381063-radial.json` | `74d2a6e527d4034eb1d4b18f45fe1c49b86e2b12` | 119714 | N | — |
| `evidence/p7-boundary-expansion-46217764510-linear.json` | `1761d66778d488652ed450fd7227abda86651d98` | 375387 | N | — |
| `evidence/p7-boundary-expansion-46217764510-organic.json` | `5e55672cfc5a663c8f2dd91b5a30d58f7239396b` | 257863 | N | — |
| `evidence/p7-boundary-expansion-46217764510-planned.json` | `50ceceb7301f15327c7ad1e703fe857caa36eeb4` | 276635 | N | — |
| `evidence/p7-boundary-expansion-46217764510-radial.json` | `09b19a10472cd3a23951ee3748154186b664d38e` | 150566 | N | — |
| `evidence/p7-boundary-fixed-46217372285-linear.json` | `e5cdb1e6c1edec747f90ad5195389bc24e5c686f` | 118644 | N | — |
| `evidence/p7-boundary-fixed-46217372285-organic.json` | `fdb104e8e487aca464c3b3b19e9c0e880a450496` | 90866 | N | — |
| `evidence/p7-boundary-fixed-46217372285-planned.json` | `b05c06fca8125d0d012c1a69084aae834e9d4aa3` | 83191 | N | — |
| `evidence/p7-boundary-fixed-46217372285-radial.json` | `1f3edcaf10d67134e0a9f995b736d3a3ed82d8f3` | 62041 | N | — |
| `evidence/p7-boundary-interior-46221309997-linear.json` | `18424460bda6e6b7f4ab7737a2c60d33f1772d4d` | 254307 | N | — |
| `evidence/p7-boundary-interior-46221309997-organic.json` | `77406858bd986b5d23abd23e3c3d7bb399d4fe95` | 114880 | N | — |
| `evidence/p7-boundary-interior-46221309997-planned.json` | `022042f9217ffd7af741f2f15c18f120a423aa6c` | 87431 | N | — |
| `evidence/p7-boundary-interior-46221309997-radial.json` | `231cad405183d415dfaeb9ae6a79f54f65f72978` | 82973 | N | — |
| `evidence/p7-boundary-interior-repair-46221541518-linear.json` | `35b86d9efaa6aa75edccb8637bdae84ab2bd02a4` | 258903 | N | — |
| `evidence/p7-boundary-interior-repair-46221541518-organic.json` | `e1d02aca0967519f99a2e86aec023d15517605ec` | 118703 | N | — |
| `evidence/p7-boundary-interior-repair-46221541518-planned.json` | `f2021070fa63844d6b5e06bc95efff8dacc9912b` | 90581 | N | — |
| `evidence/p7-boundary-interior-repair-46221541518-radial.json` | `195c65a4354b071646c468e160cb9922a3c9f0c9` | 90541 | N | — |
| `evidence/p7-boundary-loosey-goosey-46223135323-linear.json` | `146c58e3b2bd51ce38d6d0886e8fbe808db16386` | 273123 | N | — |
| `evidence/p7-boundary-loosey-goosey-46223135323-organic.json` | `7e1ee67b4e5615ade07f92403c88c30b0b894605` | 201963 | N | — |
| `evidence/p7-boundary-loosey-goosey-46223135323-planned.json` | `3fe3292c07c1d3986a8127bdcb77ccdedbd15cfa` | 193329 | N | — |
| `evidence/p7-boundary-loosey-goosey-46223135323-radial.json` | `4a0eb2236791d8a6697431c36dd0772f61ac5a91` | 134646 | N | — |
| `evidence/p7-boundary-perimeter-46218687732-linear.json` | `b5e0eb0e16bf3d53fc52b911137ff6b9705774ff` | 188348 | N | — |
| `evidence/p7-boundary-perimeter-46218687732-organic.json` | `ffb5f189e633a80357259ad3cead20e5e0964c55` | 172635 | N | — |
| `evidence/p7-boundary-perimeter-46218687732-planned.json` | `e2d4bd7904bac85ad62450bc751eb97f91b62529` | 224129 | N | — |
| `evidence/p7-boundary-perimeter-46218687732-radial.json` | `cae425b4fa0dab8c3ef388f9bf40298a2e0ef346` | 75039 | N | — |
| `evidence/p7-boundary-reclaim-46218274902-linear.json` | `2f50005c5ba85ca33b168d2061f0c216b2e279d8` | 297170 | N | — |
| `evidence/p7-boundary-reclaim-46218274902-organic.json` | `39c25cdc3f9a88d2829c2db1ef55680fa86f991e` | 233846 | N | — |
| `evidence/p7-boundary-reclaim-46218274902-planned.json` | `134649a400e6bf4df500c3763a676829a661e50c` | 221982 | N | — |
| `evidence/p7-boundary-reclaim-46218274902-radial.json` | `b993461fbf1977633276adffa04bffdf16f3a8af` | 142322 | N | — |
| `evidence/p7-boundary-reconnect-46220382852-linear.json` | `ec7a8af68e01f8a55d0fa51ba6868aced01c3d40` | 30631 | N | — |
| `evidence/p7-boundary-reconnect-46220382852-organic.json` | `0b1bc67863db108752b2fb8432a3a466e1f6805e` | 27177 | N | — |
| `evidence/p7-boundary-reconnect-46220382852-planned.json` | `283726ccdac33def726560067752df3a32f1ebee` | 22974 | N | — |
| `evidence/p7-boundary-reconnect-46220382852-radial.json` | `10bc8ca0cdc400c13284d5030f7f49285536969c` | 15750 | N | — |
| `evidence/p7-boundary-residual-46221864275-linear.json` | `9843f1bb36e4e2cd241160340e7b2c0dc856bc3e` | 364869 | N | — |
| `evidence/p7-boundary-residual-46221864275-organic.json` | `4fe28f65c326498febc4dabf5cb2585c41bd3478` | 184163 | N | — |
| `evidence/p7-boundary-residual-46221864275-planned.json` | `8a0fdafa4733d873a27bfbcba9ab7ce36fca70da` | 148278 | N | — |
| `evidence/p7-boundary-residual-46221864275-radial.json` | `04c5f0da40fbba9bb30af08dbc4843d89267f0ba` | 118401 | N | — |
| `evidence/p7-boundary-retention-46219162203-linear.json` | `09cb6f32010a7b98aa7cba425631c65944639d42` | 184213 | N | — |
| `evidence/p7-boundary-retention-46219162203-organic.json` | `eea7379b53ef1669b02f854dd041cc596ce63e89` | 151527 | N | — |
| `evidence/p7-boundary-retention-46219162203-planned.json` | `f8ac1532c8708b5c57c253042104f7e9fceb9a2c` | 160495 | N | — |
| `evidence/p7-boundary-retention-46219162203-radial.json` | `8a7932c7cb8a70191cb460abf36ba578cda02e1f` | 70806 | N | — |
| `evidence/p7-combined-frontage-46233016301-linear.json` | `779701478bbb5c098c5ae15fec2a73cc114d2fbf` | 1024901 | N | — |
| `evidence/p7-combined-frontage-46233016301-organic.json` | `3290f0c769aaa1af5d2478508ecd6e4186c46028` | 969959 | N | — |
| `evidence/p7-combined-frontage-46233016301-planned.json` | `f4014f3b9b0e377f15061b2ba9f4c2ca8ed5854a` | 500808 | N | — |
| `evidence/p7-combined-frontage-46233016301-radial.json` | `10b1c9ddb89706a9b044d1af4c58c0bdabe4ee82` | 809507 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-141512419909.json` | `18dad407f245bbadd278d9eef1a5f9a6de5f7996` | 116849 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-141512419913.json` | `08b025994c8f8bae107d56b6e9b816e96409f236` | 402717 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-141512419929.json` | `9990246c69c3d4e2f3bb302cf990cfc4f97efac1` | 383308 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-141512419937.json` | `f39eb12f469fd7134a31ec403e97c5653e47faa5` | 117468 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-141512419939.json` | `ae6fdc8ea030b6fc2f31478022353d7fe4cc22bb` | 162529 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-141512419942.json` | `834107ef205e4dd7b628d81068b27f129e507f7d` | 189754 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-141512419945.json` | `312a7a908ef792df529e24eb85226a0eae6f9aba` | 149516 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-141512419947.json` | `b3605c79b0c1f681557b65428e88eae057d8039c` | 345732 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-141512419959.json` | `0b78efd9835f1272fc60cc536933a77029595141` | 86759 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-141512419962.json` | `97fba896cfdbe499c68896623f03499b1a8d08c8` | 146530 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-141512419967.json` | `853aa40b1db02648a819546d6a24118c3edbe345` | 150967 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-141512419970.json` | `983528301788932e7c5d93a5a3a4b5e5b78a3986` | 152682 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-141512419972.json` | `471d2231ad6d0439fb6a755beb560f00e07331ab` | 279234 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-141512419985.json` | `7161ea0922ced2a0ad8847db9b8f5865ffd19a92` | 367962 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-141512419991.json` | `3f10707128b25997c06249c21aca944e7edd6378` | 248669 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-141512419999.json` | `a20d712bd1355af490135b2529b2701db6d3e26c` | 340863 | N | — |
| `evidence/p7-coordinated-demolition-46315808586-summary.json` | `623fe23cb879edaeb971d142268cc52f1a2e31ce` | 1650 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-141473718790.json` | `fe25c873058e5b03660323b8c8d3fb473d910857` | 778051 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-141473718820.json` | `12bd847eb1f29e1a9c586027978d3bfba281864f` | 529092 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-141473718824.json` | `52e67ecb7f8977db78fcd5d94fe4b79688a2700f` | 647888 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-141473718827.json` | `fa0c8df67a8f03fcf284b601af27ed1a5893dac1` | 119993 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-141473718828.json` | `bac6c44f63f7c8822d28dfcd7e6c23b378c5e8e0` | 240489 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-141473718832.json` | `bb7e5998f5f87d2e457e492cc2e2223cc1b8e89b` | 149955 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-141473718836.json` | `77ae92d13610cf80a45479423d98987b85ed895b` | 171809 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-141473718840.json` | `6b50044c7cea3121633ad76d0222c380bd7566e5` | 273773 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-141473718850.json` | `61f7c2f400aa1abd89c47e698300ac5fe02ad4d6` | 274582 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-141473718852.json` | `6538f0395c55b5220a852fb3e46858149ee0e657` | 636971 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-141473718856.json` | `30a60910373248491b22f43e9fdc8101e48728c6` | 874938 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-141473718857.json` | `1fd327e6374214347b9c5b30cfbb267d93e8e893` | 747980 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-141473718859.json` | `4b024f98a2cc6b055dce567009d08cd176f346dc` | 336598 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-141473718863.json` | `d7f4fcf518fa8b431de95295bdf284028b502abd` | 299083 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-141473718869.json` | `2fd6fa4e8c4da1e5a4bc48a133e8311d4f22b6b9` | 376650 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-141473718887.json` | `df3aee50449aff38aca32b749afbf9dc84715516` | 731260 | N | — |
| `evidence/p7-cul-de-sac-rematch-46303543242-summary.json` | `f3df56ddd9b0d633fd989e1a1c2ddd3ccedae210` | 4870 | N | — |
| `evidence/p7-deregulation-d01-46331906404-compact.json` | `ddb146a9e1bb0622639d54558e6506beddeee3b9` | 647733 | H | `docs/plans/0.3x/ares-project-deregulation.md` (documentation); `tests/ci-ares-p7-qualification.test.js` (potential-active-consumer) |
| `evidence/p7-deregulation-d02b-46333247166-summary.json` | `661162ff6b5612c123247250062bdc270dfcd908` | 5019 | D | `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-deregulation-d02c-46334408903-summary.json` | `837d7f7c36818adc624d346d193c7880ed72020a` | 4482 | D | `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-deregulation-d03-d04-46336344412-summary.json` | `48c58bc2f8391ac0bf0b56be42ad19b69690c896` | 4600 | D | `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-deregulation-d05-46337108354-summary.json` | `c868d6702d973ab302df591d96c0d7cbc7070dff` | 1787 | D | `docs/plans/0.3x/ares-project-deregulation.md` (documentation) |
| `evidence/p7-deregulation-d06-46338580342-summary.json` | `2a1e7ecfa581f87bd51b00a9f9fee4648f0c4f0e` | 8746 | H | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation); `scripts/development/research/ares-p7-qualification.mjs` (potential-active-consumer) |
| `evidence/p7-envelope-clearance-46226379273-linear.json` | `0ce15a9e6179c15f6fcd831a6edac461ee15f150` | 312274 | N | — |
| `evidence/p7-envelope-clearance-46226379273-organic.json` | `1cdc727a928c08ef37287c4eeca7dd35189bbe06` | 207964 | N | — |
| `evidence/p7-envelope-clearance-46226379273-planned.json` | `ac4dc8a6096177bec1f0c09b9f2214ccfc93a22a` | 217468 | N | — |
| `evidence/p7-envelope-clearance-46226379273-radial.json` | `5dac62532f610104d41e977d2743c6d088e5b186` | 124507 | N | — |
| `evidence/p7-frontage-continuity-46230584084-linear.json` | `c3b542e0bdaa44c2be7e91be798a93ea8bd28527` | 687498 | N | — |
| `evidence/p7-frontage-continuity-46230584084-organic.json` | `a8af9e964b709850737a8642b0634e2542648e52` | 1301536 | N | — |
| `evidence/p7-frontage-continuity-46230584084-planned.json` | `3f096b9d742c0ba43a786d8098a0f875032bbb20` | 565647 | N | — |
| `evidence/p7-frontage-continuity-46230584084-radial.json` | `06429e17efb471084666e29f46f4d3032893e602` | 771082 | N | — |
| `evidence/p7-grand-adaptation-demolition-46236750676.json` | `0e57ce9efd47587814fc59409eaf04f9bf3891dc` | 12853 | D | `docs/plans/0.3x/ares-p7-border-broadening.md` (documentation) |
| `evidence/p7-grand-cumulative-recovery-46236524582.json` | `bdced228f08a6fa5445a50d1c9a73c3418bfaeef` | 18656 | D | `docs/plans/0.3x/ares-p7-border-broadening.md` (documentation) |
| `evidence/p7-grand-p5-46239552114-141273085687.json` | `60639aedba280ca550df2934bde7cf2613b8098b` | 14337 | N | — |
| `evidence/p7-grand-p5-46239552114-141273085706.json` | `97d64166d46f8c7c57898f7dafe4db8f15434a6d` | 15066 | N | — |
| `evidence/p7-grand-p5-46239552114-141273085712.json` | `07be4769ad2bb5b718dd877e51fda5fe52e2296e` | 29408 | N | — |
| `evidence/p7-grand-p5-46239552114-141273085714.json` | `a78e98f5deabcb32aa9640b084fc7a3a0cdc0df2` | 14459 | N | — |
| `evidence/p7-grand-p5-46239552114-141273085716.json` | `fb10128fb906d27e92a211dc0888890e04b601d6` | 14405 | N | — |
| `evidence/p7-grand-p5-46239552114-141273085717.json` | `864f8f9e6922f3d727390e3ee179d33b85927389` | 29132 | N | — |
| `evidence/p7-grand-p5-46239552114-141273085733.json` | `592603c9391b8f99c52471c80a57d8c4552ceb60` | 29670 | N | — |
| `evidence/p7-grand-p5-46239552114-141273085739.json` | `712c5b463e8311c5e341bc4961e060aaa0416e01` | 14384 | N | — |
| `evidence/p7-grand-p5-46239552114-141273085741.json` | `4b98c6177fc5e03f9aa3d45340bf8e1c88d164e0` | 14846 | N | — |
| `evidence/p7-grand-p5-46239552114-141273085746.json` | `6efa190440a833c1304bef09f00363d0f850c64d` | 15001 | N | — |
| `evidence/p7-grand-p5-46239552114-141273085748.json` | `e4ff52ca6ed44ae6a9891c5895fa353e7560763f` | 14305 | N | — |
| `evidence/p7-grand-p5-46239552114-141273085754.json` | `8ee2e5b1acb7615a27116c13e3a7b0576a762c98` | 28590 | N | — |
| `evidence/p7-grand-p5-46239552114-141273085757.json` | `69cfcdfbf197431bee6227c828298f71d0e27274` | 15122 | N | — |
| `evidence/p7-grand-p5-46239552114-141273085766.json` | `1285fd512e7b5166ab7e3a2f952d7a542a7d08db` | 15156 | N | — |
| `evidence/p7-grand-p5-46239552114-141273085770.json` | `1e43286ed615d1f4ae2f21887e4ad088359c7421` | 15774 | N | — |
| `evidence/p7-grand-p5-46239552114-141273085832.json` | `f7f10b270ba677a20e210ebee94d622ec73862c1` | 16043 | N | — |
| `evidence/p7-grand-pathfindah-46237566095.json` | `2a1d1bb98aacd5c47ef6ba9dd8577432f45979b5` | 16292 | D | `docs/plans/0.3x/ares-p7-border-broadening.md` (documentation) |
| `evidence/p7-grand-rematch-46239076642-141271635642.json` | `de305c21f29afbc092545b7d35be4bf86efec605` | 20798 | N | — |
| `evidence/p7-grand-rematch-46239076642-141271635656.json` | `6ddeb7d6e21ab0322640923acd8a7f6be80ce88c` | 20282 | N | — |
| `evidence/p7-grand-rematch-46239076642-141271635663.json` | `705bd8d7c372841cafa06c2b1618edad487ac7b0` | 9943 | N | — |
| `evidence/p7-grand-rematch-46239076642-141271635673.json` | `64773277e7e6d103969a8b651081fd9e94ec0be4` | 10048 | N | — |
| `evidence/p7-grand-rematch-46239076642-141271635683.json` | `1fa49911a86b57732220daf3b5f88199cd3ab630` | 10475 | N | — |
| `evidence/p7-grand-rematch-46239076642-141271635688.json` | `00afabbf23009868555cf161627a0f65e5c632f3` | 10646 | N | — |
| `evidence/p7-grand-rematch-46239076642-141271635694.json` | `d3dae021f8e363de83d37c4d8c6d95c67b7240a3` | 10018 | N | — |
| `evidence/p7-grand-rematch-46239076642-141271635712.json` | `9ba0e7218ec55ce7bf982706b3baa52c228b23b6` | 11361 | N | — |
| `evidence/p7-grand-rematch-46239076642-141271635719.json` | `e9b62d6084b58840b2c73ca0c327e3a8bca680a2` | 9963 | N | — |
| `evidence/p7-grand-rematch-46239076642-141271635721.json` | `ebc0f0079d6e18f5ce09049b39aeddffe8d8f1e4` | 11110 | N | — |
| `evidence/p7-grand-rematch-46239076642-141271635725.json` | `d22369e2b3bb3f1408f461538dd8b89c037e70a5` | 19811 | N | — |
| `evidence/p7-grand-rematch-46239076642-141271635734.json` | `0ac62e9f2aa733a2caf84d004c0b01cd8f2591a8` | 20350 | N | — |
| `evidence/p7-grand-rematch-46239076642-141271635759.json` | `b9c868d4e590eda111167c043a6055bb0742dceb` | 10661 | N | — |
| `evidence/p7-grand-rematch-46239076642-141271635764.json` | `533ca027ad9abf2ae86a0b67861d8956b7475cc7` | 10702 | N | — |
| `evidence/p7-grand-rematch-46239076642-141271635809.json` | `3c4224055938b1049fab31d13612a7de202a4e33` | 10027 | N | — |
| `evidence/p7-grand-rematch-46239076642-141271635828.json` | `97e2da3a5f56f4c32e510622992c093d42cf29c2` | 10573 | N | — |
| `evidence/p7-grand-schema11-46238075885-141268501142.json` | `ca2e912bd3742a6cc4079425a859c1d815fae787` | 7726 | N | — |
| `evidence/p7-grand-schema11-46238075885-141268501144.json` | `fce8d0aaadf1f28a3311fba235bca1299b9d439b` | 14902 | N | — |
| `evidence/p7-grand-schema11-46238075885-141268501148.json` | `9c7852f519f976afcc05d6efa8b22ccdcdabf7d5` | 15000 | N | — |
| `evidence/p7-grand-schema11-46238075885-141268501150.json` | `3a92a43b05279614065032df5772c587127d7eb3` | 7622 | N | — |
| `evidence/p7-grand-schema11-46238075885-141268501152.json` | `0e2cbd66c6bd1697261f9dce8be9b7eca85c140c` | 15080 | N | — |
| `evidence/p7-grand-schema11-46238075885-141268501160.json` | `fdd403b3cdf4292c0ab2c954b61ad216e53b1540` | 7612 | N | — |
| `evidence/p7-grand-schema11-46238075885-141268501164.json` | `a3beee459d90d99ac67ae2507744fd7fdaf0f275` | 7709 | N | — |
| `evidence/p7-grand-schema11-46238075885-141268501172.json` | `e6f764db5896da52bd8e0dc6ea07da7b8c53fed6` | 15111 | N | — |
| `evidence/p7-grand-schema11-46238075885-141268501182.json` | `3b0e0d72a9f2d6cd401a313bd949303ad9bf833b` | 7742 | N | — |
| `evidence/p7-grand-schema11-46238075885-141268501184.json` | `fbb6efb8c3e08b63c8aa5c9aab9946c01a639fb3` | 7676 | N | — |
| `evidence/p7-grand-schema11-46238075885-141268501192.json` | `54c8805a7aee8a043d597d1644cb18ece4f6b9a5` | 7616 | N | — |
| `evidence/p7-grand-schema11-46238075885-141268501197.json` | `ba02f560a4d9aac29967b1a2e34972f0b024da37` | 7697 | N | — |
| `evidence/p7-grand-schema11-46238075885-141268501208.json` | `b816ac45ae707bd02790fbe8cf0d0015423ce427` | 7728 | N | — |
| `evidence/p7-grand-schema11-46238075885-141268501209.json` | `8d0854a0d3f84a6f3e2a8d1fb0dbb84950ea60f4` | 7538 | N | — |
| `evidence/p7-grand-schema11-46238075885-141268501215.json` | `398a507d34ff361956590c302caf684cd6c6b532` | 7677 | N | — |
| `evidence/p7-grand-schema11-46238075885-141268501221.json` | `700a16c19955aca29079d3ff1b8c6a733b6553f0` | 7835 | N | — |
| `evidence/p7-grand-schema11-46249230075-141303449327.json` | `b6b81eb5f2d917744f016056614639a1f5481b0d` | 24441 | N | — |
| `evidence/p7-grand-schema11-46249230075-141303449330.json` | `fe19f9f178ea054d3911232104c8a3d393600607` | 35166 | N | — |
| `evidence/p7-grand-schema11-46249230075-141303449335.json` | `aba9d08b84750fb0dc63422047c5552eeda4cb70` | 30728 | N | — |
| `evidence/p7-grand-schema11-46249230075-141303449343.json` | `12244a7e7b568d978b70e202ca2e2bca3c37958f` | 61660 | N | — |
| `evidence/p7-grand-schema11-46249230075-141303449375.json` | `0dc8c89cd1cf30cbdd2eb5074c6a7986f3820460` | 59994 | N | — |
| `evidence/p7-grand-schema11-46249230075-141303449377.json` | `b86a336dc6b2e899a6abf6cb7cb926925360bf97` | 22878 | N | — |
| `evidence/p7-grand-schema11-46249230075-141303449388.json` | `ff54dbe8619d80727bde279562b0c6577d4efd87` | 48849 | N | — |
| `evidence/p7-grand-schema11-46249230075-141303449389.json` | `43e3f574b42d384a7d566f8de8ec76b0354015cf` | 31412 | N | — |
| `evidence/p7-grand-schema11-46249230075-141303449390.json` | `cfd1b403341d7164db26fedd3e7ed307b66cbe28` | 31342 | N | — |
| `evidence/p7-grand-schema11-46249230075-141303449393.json` | `a86def91a1aa86f4f2a2986091275cb4de4de924` | 33019 | N | — |
| `evidence/p7-grand-schema11-46249230075-141303449397.json` | `0fbedae9141b5b7c52cf9e913a7adbbde1fec128` | 60409 | N | — |
| `evidence/p7-grand-schema11-46249230075-141303449398.json` | `e113ad0047b97a545978c12f689af0a47ab54bd6` | 27283 | N | — |
| `evidence/p7-grand-schema11-46249230075-141303449402.json` | `eb63fc3ee62e6eb10873c77e915ce8e4876cc52a` | 25891 | N | — |
| `evidence/p7-grand-schema11-46249230075-141303449405.json` | `ae2c78f41035fc0e1d48983fd9bcb52f09a82f06` | 29666 | N | — |
| `evidence/p7-grand-schema11-46249230075-141303449415.json` | `773445769380d631340e03077357d7a5e4ad8a0e` | 28036 | N | — |
| `evidence/p7-grand-schema11-46249230075-141303449604.json` | `a3c8c0f5493f73931313a1b62fad3baae9abf9b3` | 28614 | N | — |
| `evidence/p7-grand-schema11-46250008262-141305931884.json` | `2b1daf8b22d94212ad9c45adf07e53905ce2a751` | 65829 | N | — |
| `evidence/p7-grand-schema11-46250008262-141305931899.json` | `399814897a8a1a890ee32759a82b72a6e048bf8f` | 25460 | N | — |
| `evidence/p7-grand-schema11-46250008262-141305931906.json` | `5e219e67aa4443da6acf26d4bc2a6bcc47753d98` | 27735 | N | — |
| `evidence/p7-grand-schema11-46250008262-141305931910.json` | `19d98db496f7f47b7102683824156b23a25623ed` | 39747 | N | — |
| `evidence/p7-grand-schema11-46250008262-141305931917.json` | `3d86ef000b46a9d63f9a242a9113a6276fb2c449` | 29112 | N | — |
| `evidence/p7-grand-schema11-46250008262-141305931923.json` | `19af9dab59ecfae8bd8e3d674f35c624c8aa4cb2` | 32157 | N | — |
| `evidence/p7-grand-schema11-46250008262-141305931938.json` | `0f0eb455f01b20ed6ec75c29dacf7750d1ac28f6` | 33859 | N | — |
| `evidence/p7-grand-schema11-46250008262-141305931942.json` | `d75b82d5e002c57d3553ac2673476fd699822751` | 28163 | N | — |
| `evidence/p7-grand-schema11-46250008262-141305931943.json` | `8751f0b6c505bb331c2944566f079c9dbc2dfa2a` | 29526 | N | — |
| `evidence/p7-grand-schema11-46250008262-141305931948.json` | `983dc63568a2e47d9c48aa8a324d2fb8486aab14` | 36414 | N | — |
| `evidence/p7-grand-schema11-46250008262-141305931951.json` | `4848a9d7473963fa296c086294f791a7b5b24b7e` | 68056 | N | — |
| `evidence/p7-grand-schema11-46250008262-141305931952.json` | `656408609af2e7bd6d43699cf8f219ac19788161` | 52381 | N | — |
| `evidence/p7-grand-schema11-46250008262-141305931959.json` | `d5e64582ee1051bfdeed55ae868ebe31565e3f6b` | 24218 | N | — |
| `evidence/p7-grand-schema11-46250008262-141305931963.json` | `228fe652fd5c7784280c0d0693a094270025dc5e` | 65295 | N | — |
| `evidence/p7-grand-schema11-46250008262-141305931969.json` | `e2adf2666d83cb25cffe818836b5ad99db413a1c` | 35193 | N | — |
| `evidence/p7-grand-schema11-46250008262-141305931989.json` | `24f5a12299235109e6ae56b5f32ab52b50ac2b91` | 33165 | N | — |
| `evidence/p7-grand-schema11-46251214186-141309706942.json` | `a24096cd669e7bd4e3f0080b1f477e47eea3d709` | 229932 | N | — |
| `evidence/p7-grand-schema11-46251214186-141309706950.json` | `00c94c32c03c923afc1fdf2f155bc3983363bebc` | 199260 | N | — |
| `evidence/p7-grand-schema11-46251214186-141309706953.json` | `101e1d9cd7d7a36750e713820cc9bd75df3ae7a7` | 128319 | N | — |
| `evidence/p7-grand-schema11-46251214186-141309706954.json` | `192723080d83fdd548bb1759736c94abb205f1e0` | 204205 | N | — |
| `evidence/p7-grand-schema11-46251214186-141309706961.json` | `7d3e99df7e48bcadb01513b802f0778172d2d31a` | 253818 | N | — |
| `evidence/p7-grand-schema11-46251214186-141309706992.json` | `1cabbd6e99034c09cbd51ec290f0c80874acd181` | 29125 | N | — |
| `evidence/p7-grand-schema11-46251214186-141309707007.json` | `7232cb41904299336ac4b3c3069d657e311e1026` | 174819 | N | — |
| `evidence/p7-grand-schema11-46251214186-141309707014.json` | `8cfd582458caf784729b38af0c5cf06b95037120` | 43038 | N | — |
| `evidence/p7-grand-schema11-46251214186-141309707019.json` | `3f5ebf810aa91f218b65b77bc6ebb161ddbc4b12` | 99344 | N | — |
| `evidence/p7-grand-schema11-46251214186-141309707030.json` | `313e0275c7ba069af4603e669b31ee0badf7c6d0` | 35235 | N | — |
| `evidence/p7-grand-schema11-46251214186-141309707033.json` | `2346487358564f24f0f039cf8dfb34213722d127` | 72910 | N | — |
| `evidence/p7-grand-schema11-46251214186-141309707036.json` | `615225355a8ec71f7ccb603fc4e2af7f8fdd9d13` | 158671 | N | — |
| `evidence/p7-grand-schema11-46251214186-141309707053.json` | `8ffe98e84fe9ea8bbdfd333c6e97e4fe26d1d0e6` | 108061 | N | — |
| `evidence/p7-grand-schema11-46251214186-141309707055.json` | `80fae1708c5c097883e1e63794f4a14689e1cede` | 38149 | N | — |
| `evidence/p7-grand-schema11-46251214186-141309707059.json` | `bc24b8c115177b941fc713f56ae6022e609f56cc` | 322516 | N | — |
| `evidence/p7-grand-schema11-46251214186-141309707079.json` | `198db0d30de0fd013ea7360a563040366ede2650` | 28859 | N | — |
| `evidence/p7-grand-wrecking-ball-46240658098-shard-01.json` | `7159b94b3bb6c8de8d229e0104a11b11c175a4f0` | 32042 | N | — |
| `evidence/p7-grand-wrecking-ball-46240658098-shard-02.json` | `da7e0770528d2dc429adb22d7e87e618ed053dcf` | 33912 | N | — |
| `evidence/p7-grand-wrecking-ball-46240658098-shard-03.json` | `f7c042ff7e0f2ea4abefa9724ad05763c87d84e4` | 34175 | N | — |
| `evidence/p7-grand-wrecking-ball-46240658098-shard-04.json` | `c746240e9e3e9e8a29687906d67af2eb09fb6747` | 33449 | N | — |
| `evidence/p7-grand-wrecking-ball-46240658098-shard-05.json` | `b2ad8de68f178025f375c22cebc933cafaffa039` | 16086 | N | — |
| `evidence/p7-grand-wrecking-ball-46240658098-shard-06.json` | `3d268eafc37c3e66f785ba928f8582c1500374dd` | 16107 | N | — |
| `evidence/p7-grand-wrecking-ball-46240658098-shard-07.json` | `6845407f69d74cc08a1fff4ddfee9eee4468dc50` | 17745 | N | — |
| `evidence/p7-grand-wrecking-ball-46240658098-shard-08.json` | `2fbe807bdfce9b9201dee35dc5395d974b757431` | 17675 | N | — |
| `evidence/p7-grand-wrecking-ball-46240658098-shard-09.json` | `7fec0e6e297f51e48f6afdfa5b367021b07739e0` | 16039 | N | — |
| `evidence/p7-grand-wrecking-ball-46240658098-shard-10.json` | `a65d5550420ccd7f524988a3e0b55283f1167455` | 16549 | N | — |
| `evidence/p7-grand-wrecking-ball-46240658098-shard-11.json` | `104c71c0bb335b93be7b1693aee5dd02ffef0967` | 16008 | N | — |
| `evidence/p7-grand-wrecking-ball-46240658098-shard-12.json` | `881bffba5cd183a2c995cf75508e7d171f409204` | 17758 | N | — |
| `evidence/p7-grand-wrecking-ball-46240658098-shard-13.json` | `398dcb4a0b8a0146c85bdcc089f562d41f6627f3` | 17912 | N | — |
| `evidence/p7-grand-wrecking-ball-46240658098-shard-14.json` | `df161aa72e095afb1fe060dbb20f3bf277bf568a` | 19466 | N | — |
| `evidence/p7-grand-wrecking-ball-46240658098-shard-15.json` | `f4b3908e85e2f9b2418d7b95d1b99329a1c54f80` | 16825 | N | — |
| `evidence/p7-grand-wrecking-ball-46240658098-shard-16.json` | `e913218b5abe080680f403e5f6701d93a6ebd7ae` | 16162 | N | — |
| `evidence/p7-grand-wrecking-ball-46242232207-shard-01.json` | `f5e3a3fa79e00316e4ad50dca6c7d00531afbf3d` | 43820 | N | — |
| `evidence/p7-grand-wrecking-ball-46242232207-shard-02.json` | `0803451d579009c84c5b555a6a3825a553888e80` | 51537 | N | — |
| `evidence/p7-grand-wrecking-ball-46242232207-shard-03.json` | `fa24968106abee7e8aa464c16581b0f754ad565d` | 51656 | N | — |
| `evidence/p7-grand-wrecking-ball-46242232207-shard-04.json` | `c49c26b7b6776953d2aa9476dd86f29ae94f207b` | 51230 | N | — |
| `evidence/p7-grand-wrecking-ball-46242232207-shard-05.json` | `631352f11c3197eded587efec2e8472036d70ba4` | 22369 | N | — |
| `evidence/p7-grand-wrecking-ball-46242232207-shard-06.json` | `2cb6ba990cd0064dc02b4f3a85bbf255d4cc1ca6` | 28146 | N | — |
| `evidence/p7-grand-wrecking-ball-46242232207-shard-07.json` | `6e2ae73fa355bb2ee1e48f8fe10c60c0cb63e454` | 27278 | N | — |
| `evidence/p7-grand-wrecking-ball-46242232207-shard-08.json` | `f091b2f39db419ebf14ba2a1399cc9817d5217c4` | 23391 | N | — |
| `evidence/p7-grand-wrecking-ball-46242232207-shard-09.json` | `1811387b947ed686b620a76a84b0bdf9d2652fa2` | 26378 | N | — |
| `evidence/p7-grand-wrecking-ball-46242232207-shard-10.json` | `7939d7ec4e28b7de06cf2561ebdaa5486d65b8f2` | 26388 | N | — |
| `evidence/p7-grand-wrecking-ball-46242232207-shard-11.json` | `4610dafa4acad6fc7ec678201bf7d887e94ff85a` | 21092 | N | — |
| `evidence/p7-grand-wrecking-ball-46242232207-shard-12.json` | `6b3a5d0e8ceaa7194ad57cd70e203b8fd64fb1bd` | 24124 | N | — |
| `evidence/p7-grand-wrecking-ball-46242232207-shard-13.json` | `2fe764b57fa9dcdda53e2888a94c65086ee88443` | 24780 | N | — |
| `evidence/p7-grand-wrecking-ball-46242232207-shard-14.json` | `2327bd771d8cc1f1c594a732a7b917ddc1a36156` | 25914 | N | — |
| `evidence/p7-grand-wrecking-ball-46242232207-shard-15.json` | `8b722cb16827b9bf7ca72397725fb94c6e6a9756` | 24353 | N | — |
| `evidence/p7-grand-wrecking-ball-46242232207-shard-16.json` | `3d4b44c45c93eb5031d3dd8e662d83bf680fb92e` | 27247 | N | — |
| `evidence/p7-historical-envelope-46227844590-linear.json` | `600511cbdd4a9398448edea0360141d858cc582a` | 226279 | N | — |
| `evidence/p7-historical-envelope-46227844590-organic.json` | `4139ca15dfa08e6286ce1fd4acb20eb51b148dd9` | 213809 | N | — |
| `evidence/p7-historical-envelope-46227844590-planned.json` | `01c460e3b248dd4a0dcaa0a0a9f9fbcbebd34e17` | 145791 | N | — |
| `evidence/p7-historical-envelope-46227844590-radial.json` | `d8b60c5b7ff3433c95972de0afe0ebbc0ad879bd` | 168800 | N | — |
| `evidence/p7-land-liberation-46312629658-141502391357.json` | `4148b27c68392acaa4448c0b8413746c09fe03b0` | 91788 | N | — |
| `evidence/p7-land-liberation-46312629658-141502391365.json` | `067d1a9476204795a216d0f8d4401f7b2bcffe7c` | 111069 | N | — |
| `evidence/p7-land-liberation-46312629658-141502391371.json` | `5796d7f68e32e85012688d2c1d0430c0bdca61de` | 115544 | N | — |
| `evidence/p7-land-liberation-46312629658-141502391375.json` | `c2498b4c524a3ebc3a52206259c82d50158a41b4` | 124527 | N | — |
| `evidence/p7-land-liberation-46312629658-141502391397.json` | `8ee10b2b83bda31ca1feee06eaa6f34403a3e0a7` | 349058 | N | — |
| `evidence/p7-land-liberation-46312629658-141502391398.json` | `d752fd6f3985345af06c2514d4f9d0f7de0bf14e` | 355714 | N | — |
| `evidence/p7-land-liberation-46312629658-141502391413.json` | `c3909e5515e92b6710807319251ab48209799f61` | 241625 | N | — |
| `evidence/p7-land-liberation-46312629658-141502391419.json` | `af3c3b4e1082bc2ef3a664a928d35aaeb80692e1` | 131499 | N | — |
| `evidence/p7-land-liberation-46312629658-141502391432.json` | `0de7645dec5e8e8fd05d46283e62351be6caca98` | 378820 | N | — |
| `evidence/p7-land-liberation-46312629658-141502391433.json` | `1d4e87f927cad61c24c33bc69036eb4cb046ac6e` | 84615 | N | — |
| `evidence/p7-land-liberation-46312629658-141502391437.json` | `a73b91104d3cb0871a2ab3b703ffe8e86d5e633a` | 105058 | N | — |
| `evidence/p7-land-liberation-46312629658-141502391443.json` | `2f6f50f2f551756ed5183fd0ab389372891e3615` | 357077 | N | — |
| `evidence/p7-land-liberation-46312629658-141502391452.json` | `bf395ae9317fbfc312f8464822577162164ec706` | 126306 | N | — |
| `evidence/p7-land-liberation-46312629658-141502391462.json` | `c519e3701c7aa94c75f74cfd88248ad2eb579017` | 170463 | N | — |
| `evidence/p7-land-liberation-46312629658-141502391497.json` | `9c060e9fa1bd0e9b619259e3ec31ae4f6133dbfd` | 251626 | N | — |
| `evidence/p7-land-liberation-46312629658-141502391529.json` | `ea92206e08bc38d9001b04ce973b358c9b5b5560` | 259454 | N | — |
| `evidence/p7-land-liberation-46312629658-summary.json` | `2aa7ee7fe97bc26658388c218867e56373f12ca1` | 1737 | D | `docs/plans/0.3x/ares-p7-land-liberation.md` (documentation) |
| `evidence/p7-land-liberation-46313979464-141506570121.json` | `f75a594ae2cd2ec64ac78372a80998eb4cb5b3a6` | 152881 | N | — |
| `evidence/p7-land-liberation-46313979464-141506570129.json` | `0282f9ed9844ba337ee783c39cb6fad7a070dc15` | 333340 | N | — |
| `evidence/p7-land-liberation-46313979464-141506570139.json` | `19904acdebb904b783e7567e8785c07588074ee0` | 208403 | N | — |
| `evidence/p7-land-liberation-46313979464-141506570141.json` | `7f6a9994afea97e9402e62b873fb92e5d3d38cf0` | 83919 | N | — |
| `evidence/p7-land-liberation-46313979464-141506570150.json` | `0d242625df40524042b4bc2f30fb41006a99b5d7` | 320201 | N | — |
| `evidence/p7-land-liberation-46313979464-141506570163.json` | `238ee4b2e95971d11c4f68c3c5179612322cf38e` | 249728 | N | — |
| `evidence/p7-land-liberation-46313979464-141506570165.json` | `165bc331e2cee3c10c014f515a2d3ed597370f15` | 105870 | N | — |
| `evidence/p7-land-liberation-46313979464-141506570167.json` | `127a5205866cc76439ebe09d9b7def3a76010512` | 64195 | N | — |
| `evidence/p7-land-liberation-46313979464-141506570170.json` | `b7c30fc73cba1a1bf7ebc41de1693f5bdee5d287` | 126957 | N | — |
| `evidence/p7-land-liberation-46313979464-141506570174.json` | `18d8aa14095e4370f1000e27c56a735f07bd7777` | 341520 | N | — |
| `evidence/p7-land-liberation-46313979464-141506570180.json` | `330b307c996f510a5071a9d2c163c4bea22ab6b7` | 252952 | N | — |
| `evidence/p7-land-liberation-46313979464-141506570183.json` | `f082190a8a68e3cebc3eea1f35a2581e3a2e0f3d` | 125179 | N | — |
| `evidence/p7-land-liberation-46313979464-141506570188.json` | `279e8302e86107de120af3b6dfdd18ab226a3f70` | 129637 | N | — |
| `evidence/p7-land-liberation-46313979464-141506570199.json` | `7005f7e1720026fad4de0eead33e9f81ad8f22de` | 75042 | N | — |
| `evidence/p7-land-liberation-46313979464-141506570207.json` | `58ea6953448c05c6c4947e26026ffef826422e69` | 331078 | N | — |
| `evidence/p7-land-liberation-46313979464-141506570335.json` | `0bf2a8ccd9f9325642c1f60ad5214128570d8617` | 113911 | N | — |
| `evidence/p7-land-liberation-46313979464-summary.json` | `5ac2e5911da2d13ea78c6b3aaeffa4f99cf73436` | 2839 | D | `docs/plans/0.3x/ares-p7-land-liberation.md` (documentation) |
| `evidence/p7-new-lands-46228398211-linear.json` | `937f8d1cc90c1c316dfd6a4f9b76a9e0dc932102` | 2093038 | N | — |
| `evidence/p7-new-lands-46228398211-organic.json` | `3a60cdfa4d306f7139ae6b42a4be912208d40b28` | 2775394 | N | — |
| `evidence/p7-new-lands-46228398211-planned.json` | `0fb03788a168e558e6770f7cea2694913beca5a0` | 1445217 | N | — |
| `evidence/p7-new-lands-46228398211-radial.json` | `2352af40138656a6432a67b38c3f7bbb20abedf3` | 1250721 | N | — |
| `evidence/p7-optimized-frontage-46233632223-linear.json` | `ff42a03d34256804283a9e440f67c04b11142d1a` | 1037143 | N | — |
| `evidence/p7-optimized-frontage-46233632223-organic.json` | `9cb7d767c4871503405eadf92a9b1f68895f6f87` | 1028761 | N | — |
| `evidence/p7-optimized-frontage-46233632223-planned.json` | `89ef30ea131f1bc25880bdd943c40a03f244f459` | 558034 | N | — |
| `evidence/p7-optimized-frontage-46233632223-radial.json` | `d6a653f1400abcfb920da8943d4de8e35e9e17f6` | 811253 | N | — |
| `evidence/p7-road-liberation-46321194165-141529588488.json` | `2ba01ecf76535d98ef40521ad665714889dcd589` | 56092 | N | — |
| `evidence/p7-road-liberation-46321194165-141529588522.json` | `1be9b77b1fd34a28ffd0bc5abd88590b20e4c15a` | 57368 | N | — |
| `evidence/p7-road-liberation-46321194165-141529588525.json` | `20cda916cf4fbe131f7ec857f4e03adc9398a4ed` | 26150 | N | — |
| `evidence/p7-road-liberation-46321194165-141529588535.json` | `b5d81ee449653cdc7d963f0dd6ea940ca2384ce2` | 30482 | N | — |
| `evidence/p7-road-liberation-46321194165-141529588536.json` | `c356ee9179b87768368da7e166a609265162dd4e` | 24881 | N | — |
| `evidence/p7-road-liberation-46321194165-141529588574.json` | `74ed2dbb070c9ce5dbbe547e230653d84c6a1e4c` | 24619 | N | — |
| `evidence/p7-road-liberation-46321194165-141529588575.json` | `638ae2157fa21a4b4637e5b2e5fd5b6f900a7c85` | 33524 | N | — |
| `evidence/p7-road-liberation-46321194165-141529588579.json` | `3957289b4546467d1b421b51a06da3c91bf8cc3b` | 22096 | N | — |
| `evidence/p7-road-liberation-46321194165-141529588581.json` | `e95a702ab1df0143e6712f814d22cf3e7ad0a1b5` | 23262 | N | — |
| `evidence/p7-road-liberation-46321194165-141529588584.json` | `82c7a32e0740a09226aededa4065b93262607a62` | 55112 | N | — |
| `evidence/p7-road-liberation-46321194165-141529588593.json` | `e279faddc381d8e8f6847b84d0be677781c4b132` | 22960 | N | — |
| `evidence/p7-road-liberation-46321194165-141529588594.json` | `35d04b63378d5726371d545c1f97290c3e182e97` | 33453 | N | — |
| `evidence/p7-road-liberation-46321194165-141529588604.json` | `6e5cba24be17c701d4b862cd2141d1724364eb2e` | 34710 | N | — |
| `evidence/p7-road-liberation-46321194165-141529588607.json` | `ff9fb23df30bdf9009d09049cea90dadc62525cc` | 24753 | N | — |
| `evidence/p7-road-liberation-46321194165-141529588624.json` | `5631fe370bbb84e47d0e5e2cb77cc6fc35938089` | 52864 | N | — |
| `evidence/p7-road-liberation-46321194165-141529588663.json` | `31ae391092e78169301082faedf406bbb65f6df2` | 19892 | N | — |
| `evidence/p7-road-liberation-46321194165-summary.json` | `e58be67ebc4ba2c72334f779a7aa7dc08a65914e` | 1573 | N | — |
| `evidence/p7-roadkill-census-46207452494-linear.json` | `2338c003aa3a04e7ab11af6fbb5bbbe87ddf7da4` | 277577 | N | — |
| `evidence/p7-roadkill-census-46207452494-organic.json` | `2ebf3bafb2f3ad9985b68c906c86768a2443fe53` | 215819 | N | — |
| `evidence/p7-roadkill-census-46207452494-planned.json` | `0ebcea0bcdd9577b920f389b52d80907174b62e7` | 200234 | N | — |
| `evidence/p7-roadkill-census-46207452494-radial.json` | `2f931197339100016626aa78ddaf077095a310bf` | 396558 | N | — |
| `evidence/p7-roadkill-clearance-46214093291-linear.json` | `45138bc2e888bd63cde67338fd9c61f30a7f0c5e` | 171947 | N | — |
| `evidence/p7-roadkill-clearance-46214093291-organic.json` | `04207f4bab3003e1a5423734c04dff44ad087bd5` | 110908 | N | — |
| `evidence/p7-roadkill-clearance-46214093291-planned.json` | `a2c28fe49ac4f7e4692cb65a083b8bbecb14dfed` | 154260 | N | — |
| `evidence/p7-roadkill-clearance-46214093291-radial.json` | `7b2fe02541e09c33a617552147250f809ce9907d` | 499055 | N | — |
| `evidence/p7-roadkill-eligibility-46207850915-linear.json` | `3ec1e4abebab71547afc215bc6ec9743bfce2c28` | 222369 | N | — |
| `evidence/p7-roadkill-eligibility-46207850915-organic.json` | `83c26f32b16e2519ffb55bb9142fd51cdf2997a7` | 267836 | N | — |
| `evidence/p7-roadkill-eligibility-46207850915-planned.json` | `429385e0ff627fbcc5d987291f02858281ba60e0` | 205905 | N | — |
| `evidence/p7-roadkill-eligibility-46207850915-radial.json` | `628daa160ccfaaf2507e546d26c54998e99e129a` | 671457 | N | — |
| `evidence/p7-roadkill-groups-46209538230-linear.json` | `b59355c6d8ed748efd1e982e5f8a016cd3dd1e82` | 178427 | N | — |
| `evidence/p7-roadkill-groups-46209538230-organic.json` | `07415bc51092cd619096982310fa3ca40e24e2d9` | 79584 | N | — |
| `evidence/p7-roadkill-groups-46209538230-planned.json` | `d306b65dba599d25321da1b804f9db3ddbc33eb4` | 106500 | N | — |
| `evidence/p7-roadkill-groups-46209538230-radial.json` | `a89b80c91281b5d2f538b5a28cf2138bb9ed89e7` | 174998 | N | — |
| `evidence/p7-roadkill-independent-46208333859-linear.json` | `4c887055e16f41e9602b262609f6a53f5c7745e1` | 128797 | N | — |
| `evidence/p7-roadkill-independent-46208333859-organic.json` | `dd7826571948ab54b64fbc77ca4e68bac6ed24f4` | 152746 | N | — |
| `evidence/p7-roadkill-independent-46208333859-planned.json` | `209a1d98fff614b7dff574998c68a60c32872a65` | 120219 | N | — |
| `evidence/p7-roadkill-independent-46208333859-radial.json` | `281f589533eec7240c1e715b1a85e130c0efeea4` | 378774 | N | — |
| `evidence/p7-roadkill-network-46215625605-linear.json` | `ebc7443e8745bf0a297d7622cee8f55077d66c4f` | 29341 | N | — |
| `evidence/p7-roadkill-network-46215625605-organic.json` | `409aef365c31735d13ea4d231d9d4bb9c096d8f6` | 38468 | N | — |
| `evidence/p7-roadkill-network-46215625605-planned.json` | `f555ac4be5336a05ec6b90ba4474d072757a95e6` | 30693 | N | — |
| `evidence/p7-roadkill-network-46215625605-radial.json` | `745281396aca4d3aa0e8e8c168defc16d47cae39` | 178501 | N | — |
| `evidence/p7-roadkill-network-bridges-46216658356-linear.json` | `29d803fd10955261b3625bc5b21d3807f0412414` | 197462 | N | — |
| `evidence/p7-roadkill-network-bridges-46216658356-organic.json` | `edcbbb67cf88ec37c8ab4c3c0268dd69ecaf29c0` | 156142 | N | — |
| `evidence/p7-roadkill-network-bridges-46216658356-planned.json` | `b0b0e8693794d0c80a58679960106847844721f8` | 87967 | N | — |
| `evidence/p7-roadkill-network-bridges-46216658356-radial.json` | `6c469c73993b566483365be699feed860e25eb63` | 459936 | N | — |
| `evidence/p7-roadkill-network-refined-46216333384-linear.json` | `ff1c65cec404938b993f149364e7b0ea11aff0e8` | 44908 | N | — |
| `evidence/p7-roadkill-network-refined-46216333384-organic.json` | `4dfb798fb38f4d477278938daff05c6634515711` | 54693 | N | — |
| `evidence/p7-roadkill-network-refined-46216333384-planned.json` | `8ba79df8a1ae5105b16719657c068da18940dfa9` | 42856 | N | — |
| `evidence/p7-roadkill-network-refined-46216333384-radial.json` | `4d833dadd8223ffc4afee3edc817d7f2825eac3b` | 239038 | N | — |
| `evidence/p7-roadkill-single-46208814173-linear.json` | `e4f38c4987ac4da3512627f53bcaf8cf243e8506` | 31725 | N | — |
| `evidence/p7-roadkill-single-46208814173-organic.json` | `6613c3683fd9d50108316e814427a00ce3533f94` | 26002 | N | — |
| `evidence/p7-roadkill-single-46208814173-planned.json` | `75df76f9b383aaac108d625e170cf483f06f9faa` | 27667 | N | — |
| `evidence/p7-roadkill-single-46208814173-radial.json` | `d76ae9027cb7c385b4780970cf2e4886f0200548` | 130304 | N | — |
| `evidence/p7-royal-austerity-anchor-replay-46369748785-summary.json` | `802ee7e291cc9bd8273b7eb9c86bacc2d9fb7ecf` | 4269 | D | `docs/plans/0.3x/ares-royal-austerity.md` (documentation) |
| `evidence/p7-royal-austerity-boundary-memo-46356690062-summary.json` | `ca516b6a543db3419257681b3ea0e6c8eba18925` | 6805 | D | `docs/plans/0.3x/ares-royal-austerity.md` (documentation) |
| `evidence/p7-royal-austerity-district-preflight-46371950677-summary.json` | `48b81d37b6e8c88b1a05efa0f34ec1d8e1f9867b` | 3666 | D | `docs/plans/0.3x/ares-royal-austerity.md` (documentation) |
| `evidence/p7-royal-austerity-exact-preparation-46354783547-summary.json` | `cf2d256e0f726562fd5e69c5a31bcd31b336a208` | 5307 | D | `docs/plans/0.3x/ares-royal-austerity.md` (documentation) |
| `evidence/p7-royal-austerity-graph-record-46359063156-summary.json` | `f66d99621ebf8e08bd273ff1881b7db7917a2306` | 8516 | D | `docs/development/handoffs/royal-austerity-graph-record-handoff.md` (documentation); `docs/plans/0.3x/ares-royal-austerity.md` (documentation) |
| `evidence/p7-royal-austerity-overlap-rejected-46362679631-summary.json` | `25db9bf2d702a09a24a55b4bdb54af462b7463c3` | 2050 | D | `docs/plans/0.3x/ares-royal-austerity.md` (documentation) |
| `evidence/p7-royal-austerity-perimeter-prefix-46367134185-summary.json` | `300949b8fb61afc555003de317f9b9e7d34021d3` | 1938 | D | `docs/plans/0.3x/ares-royal-austerity.md` (documentation) |
| `evidence/p7-royal-austerity-physical-route-46352673568-summary.json` | `f7cc16605b957ba9b9afc72fa491557e5bd6d0de` | 18162 | H | `docs/plans/0.3x/ares-royal-austerity.md` (documentation); `scripts/development/research/ares-p7-qualification.mjs` (potential-active-consumer) |
| `evidence/p7-royal-austerity-ra01-46340912080-summary.json` | `a7a7cb2398b745826c09d11ae02297890f4cafde` | 30606 | D | `docs/development/handoffs/royal-austerity-graph-record-handoff.md` (documentation); `docs/plans/0.3x/ares-royal-austerity.md` (documentation) |
| `evidence/p7-royal-austerity-ra0203-46343302919-summary.json` | `16441886855d0f4ad1ec614871bf3e0c561e37f7` | 6666 | D | `docs/plans/0.3x/ares-royal-austerity.md` (documentation) |
| `evidence/p7-royal-austerity-ra0506-46345044618-summary.json` | `16bc6de3c8278c304cef8d9add80291621de858d` | 7853 | D | `docs/plans/0.3x/ares-royal-austerity.md` (documentation) |
| `evidence/p7-royal-austerity-reconstruction-first-46349584894-summary.json` | `7344c1dff66d1ce4ab84f05ebfd7a92d3da1a2a3` | 11579 | H | `docs/plans/0.3x/ares-royal-austerity.md` (documentation); `scripts/development/research/ares-p7-qualification.mjs` (potential-active-consumer) |
| `evidence/p7-royal-austerity-source-reuse-46347358449-summary.json` | `46f2b73507a3c94d4efcaa0ee0b7a9b6029412b4` | 14339 | H | `docs/plans/0.3x/ares-royal-austerity.md` (documentation); `scripts/development/research/ares-p7-qualification.mjs` (potential-active-consumer) |
| `evidence/p7-royal-austerity-structural-portfolio-46373659758-summary.json` | `50f53cf3cd7519fe61109f4c337280fc1981388b` | 3828 | D | `docs/development/checkpoints/ares-d07-paused-royal-austerity.json` (documentation); `docs/plans/0.3x/ares-project-deregulation.md` (documentation); `docs/plans/0.3x/ares-royal-austerity.md` (documentation) |
| `evidence/p7-royal-reconstruction-46322257267-141532913451.json` | `b3e5eca11b1fe7e1bdc32f112e76bf749f1d0f1c` | 34998 | N | — |
| `evidence/p7-royal-reconstruction-46322257267-141532913480.json` | `f21e9fb0515fc7df4e7bb041028e8e435f4a1b8c` | 24064 | N | — |
| `evidence/p7-royal-reconstruction-46322257267-141532913481.json` | `e4a6ee402093b872f84314bf9b8fed839ac0c91f` | 56000 | N | — |
| `evidence/p7-royal-reconstruction-46322257267-141532913482.json` | `b7ea9078bf8a9ee4c2ce4ff5cbc413a22df62631` | 57232 | N | — |
| `evidence/p7-royal-reconstruction-46322257267-141532913490.json` | `3a47cbf8b6b2d4533b928e91f5884529ea819f33` | 34664 | N | — |
| `evidence/p7-royal-reconstruction-46322257267-141532913493.json` | `63db2719909aa9e5f3150b1191c02340734fab26` | 26438 | N | — |
| `evidence/p7-royal-reconstruction-46322257267-141532913497.json` | `46c17ceb20cf284fcf14772e1998f54287b88069` | 22728 | N | — |
| `evidence/p7-royal-reconstruction-46322257267-141532913502.json` | `0683f6e3bcf1f08948ec949f18c13db672799b76` | 56248 | N | — |
| `evidence/p7-royal-reconstruction-46322257267-141532913503.json` | `db0506c23d3ad86d292b0e851232119d86f5af86` | 31762 | N | — |
| `evidence/p7-royal-reconstruction-46322257267-141532913523.json` | `f8774fdcc73d9c83e660462d6b988c3723f2fe21` | 20292 | N | — |
| `evidence/p7-royal-reconstruction-46322257267-141532913531.json` | `8fa835d852f96e45f285f1ac6da7531275a97bc0` | 24206 | N | — |
| `evidence/p7-royal-reconstruction-46322257267-141532913538.json` | `ff0eb528c9c8ced370072ef4f918f24b72b58b6b` | 58038 | N | — |
| `evidence/p7-royal-reconstruction-46322257267-141532913545.json` | `cbacc017f3ee376569f1ea194fcf47a292f9bcdb` | 26267 | N | — |
| `evidence/p7-royal-reconstruction-46322257267-141532913552.json` | `52f7b3c9e0da5504bb5a0c941e0da7e224a92768` | 25977 | N | — |
| `evidence/p7-royal-reconstruction-46322257267-141532913571.json` | `3bd6c1421a6c1bc9963ed7bc3abe094c807c9d9b` | 25009 | N | — |
| `evidence/p7-royal-reconstruction-46322257267-141532913702.json` | `15c500ef5120e3afdc845b0eb9cb61b86a07361c` | 33709 | N | — |
| `evidence/p7-royal-reconstruction-46322257267-summary.json` | `00b93a8088ac9aed2f518f3a709cc0b26e15b6ea` | 1706 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-141539147108.json` | `f934d6acf52f2fc7287cc010d50d62420cefb63c` | 32336 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-141539147120.json` | `d3cc272d841bf28a8a5731465515bd0880c83c68` | 63680 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-141539147128.json` | `637156f0b466efb5344e947061bc6d6318b239e0` | 58001 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-141539147132.json` | `cdd5aa32018b51e27fd025ef71dc2cc850b1d4c2` | 60133 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-141539147145.json` | `0b6640f4c549a880878cd9e297a7c47bd66e3fc4` | 28284 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-141539147151.json` | `557ac5ec80f2f76b45b1b2006d33cbc81b4aabfb` | 24675 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-141539147155.json` | `723a95adb8182655d833a2bad272802b0eadc431` | 61857 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-141539147167.json` | `0e7489ed2b999fe307fe58e2383172b491e282b3` | 34174 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-141539147171.json` | `e156057846d8bdd5cb1a9e4a4d1749a3119d1ece` | 23085 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-141539147178.json` | `76b239e103b62f4550bba4160be8d882c850a3b1` | 33678 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-141539147179.json` | `e58543414d7ef45fc57aa0c09b8315936aa8bdea` | 39776 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-141539147189.json` | `24003bf0a09d1e5c8b80f64c4677c84b673b47c4` | 26407 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-141539147208.json` | `bd50bc69ec54abc4a578913897e6b11c087e1c75` | 34967 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-141539147243.json` | `311a8905d47943034fbbd6bd2360aeab75eadd88` | 21745 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-141539147244.json` | `a77f96f15b7e06baf2460f40603ed4f7d0ab1f34` | 23253 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-141539147251.json` | `8b11dbf0a3f3e9690a1fd29c69c001e9f353735c` | 36881 | N | — |
| `evidence/p7-royal-reconstruction-46324186673-summary.json` | `26c504196bbc515020aa65ee0f44c01d25ebe523` | 2890 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-141542781289.json` | `922c8a55c45a93cbd2194462696e5c1ab100168d` | 64641 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-141542781339.json` | `67700f0f79944fcc2bb44ca29d30c668c6ce552f` | 68076 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-141542781340.json` | `f39352ed41287bffa00ec815ff27548290cdd9cc` | 62916 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-141542781354.json` | `9bc5f866c09d689d1bec8e1182b96f5c2b7f5c82` | 59968 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-141542781367.json` | `d59821afad4e1e6bd60091955fcb16bd6ade1d91` | 24517 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-141542781373.json` | `6cedfe64da13e28f7368b60e2fe5e97fa3167b7b` | 22310 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-141542781386.json` | `d04e8cf578b6c0d1e378eabe728514d45a9f31b3` | 41699 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-141542781405.json` | `7cee1c53256264b71a6cf4cfe8d145c68a6889de` | 36792 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-141542781420.json` | `faf6e414f9f96d0d7f055e96523e0f989112c6aa` | 38690 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-141542781430.json` | `ea985dfa744bb6f83d2d59a585d4a20f56137f4b` | 26349 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-141542781434.json` | `6299502faaccf3c6ee31ffbd25f7c4bf086cc7cd` | 23483 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-141542781435.json` | `25812fcb82e9f83fb5defc5b464e137a2880123e` | 36046 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-141542781437.json` | `ec32dd34f7b6e30a40439ea568476c22a48228f5` | 29936 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-141542781447.json` | `eb8db828fc78e6fe37dfe4fdafc5a6f9b0def663` | 34338 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-141542781448.json` | `966ffde213f20f78d62adf545e0e80ad3ea16963` | 28469 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-141542781494.json` | `7eb209db8555e820696e208fd507bad306416775` | 36819 | N | — |
| `evidence/p7-royal-reconstruction-46325337770-summary.json` | `f6560d5d9ed4fda890c90bc1cc5e70fb5e93bfd0` | 3414 | N | — |
| `evidence/p7-royal-reconstruction-46326989315-compact.json` | `7406f7e46bf5fe33e1bdf0bc00edd457271576f2` | 655370 | D | `docs/plans/0.3x/ares-p7-land-liberation.md` (documentation) |
| `evidence/p7-royal-reconstruction-46328595930-compact.json` | `bbddcdd39145019ee46d33d4f0d63339d89992a3` | 665228 | D | `docs/plans/0.3x/ares-p7-land-liberation.md` (documentation) |
| `evidence/p7-royal-reconstruction-46329442927-compact.json` | `d39ca3d3415ee4e0c8f0315609111c23f7bfe32c` | 657193 | D | `docs/plans/0.3x/ares-p7-land-liberation.md` (documentation) |
| `evidence/p7-royal-reconstruction-46330442752-compact.json` | `9c3d0d188ba11ca2fed8bc941cf941dbfba0e890` | 643683 | D | `docs/plans/0.3x/ares-p7-land-liberation.md` (documentation) |
| `evidence/p7-royal-reconstruction-46331218345-compact.json` | `bdfb729b10524fe115c79932d4377b9be7ba5b90` | 643590 | D | `docs/plans/0.3x/ares-p7-land-liberation.md` (documentation) |
| `evidence/p7-royal-rematch-46206476668-linear.json` | `439d015a2cc1ad0647c2ab093f54f2a5371d1819` | 82828 | D | `docs/plans/0.3x/ares-p7-unified-recovery.md` (documentation) |
| `evidence/p7-royal-rematch-46206476668-organic.json` | `fed96f30b5fd2c4e0500b22d5be6f8cbd0d860cd` | 179820 | D | `docs/plans/0.3x/ares-p7-unified-recovery.md` (documentation) |
| `evidence/p7-royal-rematch-46206476668-planned.json` | `5d09b5958a1801d6946e8f521a0c58e3d7fca973` | 185450 | D | `docs/plans/0.3x/ares-p7-unified-recovery.md` (documentation) |
| `evidence/p7-royal-rematch-46206476668-radial.json` | `949f0364a5abbc573befda18db48deabc046835c` | 53354 | D | `docs/plans/0.3x/ares-p7-unified-recovery.md` (documentation) |
| `evidence/p7-royal-treasury-46252022165-141312213108.json` | `6fbe693081ab1ec46487a35ac2eb66ca22e97f6a` | 37382 | N | — |
| `evidence/p7-royal-treasury-46252022165-141312213112.json` | `98a5e8ba5b8d6c4e7619ca18d0d3661f50a4568e` | 46068 | N | — |
| `evidence/p7-royal-treasury-46252022165-141312213121.json` | `d45e5f7035ba32831a1b736145732419e7e6da38` | 15417 | N | — |
| `evidence/p7-royal-treasury-46252022165-141312213130.json` | `0a5c95b9eddb18f377669a73f590d3e305381f3f` | 18128 | N | — |
| `evidence/p7-royal-treasury-46252022165-141312213140.json` | `2c4a6a810fdece9647300fa57f9defea5472933d` | 55751 | N | — |
| `evidence/p7-royal-treasury-46252022165-141312213143.json` | `9ec2ca0ee67fe63e84baf15ccd26bde286b12e23` | 21493 | N | — |
| `evidence/p7-royal-treasury-46252022165-141312213145.json` | `1b8302b441c2b72b45b82619b01c2b9f9d69c6a4` | 44325 | N | — |
| `evidence/p7-royal-treasury-46252022165-141312213165.json` | `a0179f799438617a71f01b61e96d1538642dffe8` | 15419 | N | — |
| `evidence/p7-royal-treasury-46252022165-141312213169.json` | `b891c78baf27ad806fa112f48dc0f14e4cac2d64` | 27730 | N | — |
| `evidence/p7-royal-treasury-46252022165-141312213173.json` | `39b5ea2b5646e03a01b2017275bce0f45b616877` | 20752 | N | — |
| `evidence/p7-royal-treasury-46252022165-141312213179.json` | `0171d23488e0d2896cd5b7b7cb7f59542637378a` | 19000 | N | — |
| `evidence/p7-royal-treasury-46252022165-141312213190.json` | `423d683d13a3532b61f0b6831618d62f48743d77` | 30530 | N | — |
| `evidence/p7-royal-treasury-46252022165-141312213194.json` | `425a613f30cfcd866d5e6a813baf825529f10da5` | 60697 | N | — |
| `evidence/p7-royal-treasury-46252022165-141312213214.json` | `c42653661011b308eeaf60b11218b769d16369e6` | 66825 | N | — |
| `evidence/p7-royal-treasury-46252022165-141312213224.json` | `5a056fbfe62e99109bc66430cbc2a94121a9318a` | 33033 | N | — |
| `evidence/p7-royal-treasury-46252022165-141312213244.json` | `b9945d75db89958543c613dce823c4a43d168e8b` | 18159 | N | — |
| `evidence/p7-terminal-adaptation-46231965201-linear.json` | `183c44bc18eafa7d0886ad6fc1d5e8d2b9ac68a4` | 440660 | N | — |
| `evidence/p7-terminal-adaptation-46231965201-organic.json` | `8361180944b59a1d42a6c85fc3af7add489639e5` | 1003402 | N | — |
| `evidence/p7-terminal-adaptation-46231965201-planned.json` | `a1b887bf0ebfb6dd38bf797252af15dafdfa55c3` | 614343 | N | — |
| `evidence/p7-terminal-adaptation-46231965201-radial.json` | `6ab51ffeabaa99f85cbf4801200f110c649b5c38` | 486728 | N | — |
| `evidence/p7-terminal-building-adaptation-46232360093-linear.json` | `4e4024494d9481aa288c963fa735ae13bf0332cd` | 82733 | N | — |
| `evidence/p7-terminal-building-adaptation-46232360093-organic.json` | `aa7ec0d392298dfe742755ac17d905118af8f850` | 131978 | N | — |
| `evidence/p7-terminal-building-adaptation-46232360093-planned.json` | `b0494480db912b327062977bf890ae695c453cb7` | 73191 | N | — |
| `evidence/p7-terminal-building-adaptation-46232360093-radial.json` | `ba10f4bf79a0f825c13ca70a4f73ce6c4fd03d4e` | 83838 | N | — |
| `evidence/p7-terminal-frontage-46231069541-linear.json` | `d7d010302a56521c2fd51742ff4c9fbe8bbfbc59` | 510549 | N | — |
| `evidence/p7-terminal-frontage-46231069541-organic.json` | `de2f2a72ac2f5031bbd80adf6dd2650e8f370cdf` | 1222593 | N | — |
| `evidence/p7-terminal-frontage-46231069541-planned.json` | `28232d661adb42aa4c3d4ec281550bc304c008e8` | 274930 | N | — |
| `evidence/p7-terminal-frontage-46231069541-radial.json` | `4516ae8caf47a89146b0610dd79967cc4aa98890` | 708110 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-141494960634.json` | `a51ec8105fe9afdc9173c3e64ba26f0275df0292` | 120177 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-141494960643.json` | `777ede2a98d6e8ae5274fa6eaaf10d5146c04bea` | 301651 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-141494960645.json` | `d19cb826573877d1d02a8d0a19e6779ecb52fa98` | 303772 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-141494960648.json` | `4de7d91225ea969ce195fbeed2d492421c101eab` | 101409 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-141494960672.json` | `09c698ddc32765599fab31b66406f4bd54f9cca4` | 125178 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-141494960681.json` | `59732381cd3b36680d7c05c9b43ae2ef96f91207` | 146357 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-141494960684.json` | `328149f39b46f03f49ae3df84345375c694f5a69` | 120805 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-141494960686.json` | `bb3be39cd924404d80fe190a0c4e680875643c93` | 59284 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-141494960687.json` | `7fff24e63dd4d624302351790ac4aa7477803dee` | 316531 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-141494960689.json` | `19e3e1479dffdc07189dfc3518138b78d045ad88` | 68617 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-141494960698.json` | `df8f19a427f2add82679f6bb3dd6e7c68479d495` | 314991 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-141494960703.json` | `8e5ac02d3a8b410d814e21840b7ac5b762865458` | 238752 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-141494960724.json` | `6806476d01b1fa7c061f3858ad2a8193e01bf7fe` | 243097 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-141494960754.json` | `dcf8ea4c7beeb15b33453c355ef9755dd7c01edd` | 79014 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-141494960830.json` | `a21f87d55e1f2277505e07a8d8d8a01dc848214b` | 201848 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-141494960910.json` | `6bccbcc0387e55d98f62c91ab656c2231bb25baf` | 108835 | N | — |
| `evidence/p7-treasury-efficiency-46310268350-summary.json` | `fb8c39e0e6676f26febe3af136c7c81c4dffee1f` | 4788 | N | — |
| `evidence/p7-treasury-reform-46309472905-141492418883.json` | `a23ff708842f9d6f38908310e32145ab5e5e4f95` | 100905 | N | — |
| `evidence/p7-treasury-reform-46309472905-141492418905.json` | `3b2869138efee753d77af5e9614e9beab3e1d7e9` | 242087 | N | — |
| `evidence/p7-treasury-reform-46309472905-141492418907.json` | `1add407f2cb3299b06b5c620e876303cf4b36bec` | 145849 | N | — |
| `evidence/p7-treasury-reform-46309472905-141492418913.json` | `44744fb50b4689f3fe6bf6f0a590776355622589` | 300698 | N | — |
| `evidence/p7-treasury-reform-46309472905-141492418919.json` | `c7e87dd5f0ecf0a003aaacd252ffc7e7e0c31b2f` | 235803 | N | — |
| `evidence/p7-treasury-reform-46309472905-141492418936.json` | `d071c354ad1d70011f315925a205944d88df23e7` | 314470 | N | — |
| `evidence/p7-treasury-reform-46309472905-141492418947.json` | `baa2d75fe08ad7d087fc54d8bbe2a399e3715c2e` | 119674 | N | — |
| `evidence/p7-treasury-reform-46309472905-141492418959.json` | `c4730536abc97b7c4cca1615ef282f007a32cfb2` | 120293 | N | — |
| `evidence/p7-treasury-reform-46309472905-141492418961.json` | `61803ad96f87a1f9cd0c816117b8063c57663e73` | 315514 | N | — |
| `evidence/p7-treasury-reform-46309472905-141492419002.json` | `fb47dc07f39cc16af95cc7cedc8768ba9f25433c` | 301086 | N | — |
| `evidence/p7-treasury-reform-46309472905-141492419044.json` | `cd26a3fdd6c124d01905c1df54ec251756ce92c2` | 68106 | N | — |
| `evidence/p7-treasury-reform-46309472905-141492419046.json` | `d6196b5f032f0c73463ff98e32388b828f636427` | 201339 | N | — |
| `evidence/p7-treasury-reform-46309472905-141492419070.json` | `cdf862a90889fef7339cb188e3c10dcf4a042626` | 124676 | N | — |
| `evidence/p7-treasury-reform-46309472905-141492419072.json` | `8020b7689378c04de9430912fdf652662284dc44` | 78514 | N | — |
| `evidence/p7-treasury-reform-46309472905-141492419083.json` | `7627c2918361dd90d5b0d24abe477cf9d0532d8f` | 58781 | N | — |
| `evidence/p7-treasury-reform-46309472905-141492419104.json` | `650717d54e12f8aabe0c27d864bc90bb398b86ac` | 108332 | N | — |
| `evidence/p7-treasury-reform-46309472905-summary.json` | `d99cc2763fcc15d43c1b41f5b6739c478008d5d5` | 4501 | N | — |
| `evidence/p7-treasury-rematch-46252979653-141315246358.json` | `2c6d7a00b26b5765316018dd998c6ca9c5f24400` | 13278 | N | — |
| `evidence/p7-treasury-rematch-46252979653-141315246366.json` | `e5f86236724ecd4ca6432250606c1db0d83dddd7` | 12235 | N | — |
| `evidence/p7-treasury-rematch-46252979653-141315246373.json` | `b1f0cbdb2b6a3cecadfffa3b2f476fc4dfdb03d6` | 10028 | N | — |
| `evidence/p7-treasury-rematch-46252979653-141315246396.json` | `8d15745fa7d66354522ce869688865eac57e6998` | 5099 | N | — |
| `evidence/p7-treasury-rematch-46252979653-141315246400.json` | `dc527a5a2702c723a8296fea540958f35ff8b4fb` | 5062 | N | — |
| `evidence/p7-treasury-rematch-46252979653-141315246406.json` | `5d924c74a6880e1cb8c1fe9c9f6ebbdcf5eec42d` | 5063 | N | — |
| `evidence/p7-treasury-rematch-46252979653-141315246408.json` | `8ef9be0899b629764429e7bcbcfaf29ad01a9e42` | 13651 | N | — |
| `evidence/p7-treasury-rematch-46252979653-141315246409.json` | `b8a0b6a3c99ec46904eb7db7a6ffe1cd4c0407f1` | 5128 | N | — |
| `evidence/p7-treasury-rematch-46252979653-141315246410.json` | `4e31baf18438dbcfdba71b393c4bd53ec8425a27` | 6206 | N | — |
| `evidence/p7-treasury-rematch-46252979653-141315246421.json` | `36d0daae2c607f7d7936f39613fd6a84ade0ae68` | 5141 | N | — |
| `evidence/p7-treasury-rematch-46252979653-141315246433.json` | `5b7c7431a4eab4b85676cfb4aec5be06190342e2` | 7175 | N | — |
| `evidence/p7-treasury-rematch-46252979653-141315246440.json` | `1c322d4638da781ab44f4b32b2cb7cdff814288f` | 5304 | N | — |
| `evidence/p7-treasury-rematch-46252979653-141315246449.json` | `308e0ac14664014ac711bc593cad3599744a3ffc` | 5269 | N | — |
| `evidence/p7-treasury-rematch-46252979653-141315246459.json` | `dd8a40063f7f04821f2e2988e6d556c5d01e5c38` | 5140 | N | — |
| `evidence/p7-treasury-rematch-46252979653-141315246464.json` | `348d9c5b65739afc2c5966e04c6b9b71a64831be` | 5237 | N | — |
| `evidence/p7-treasury-rematch-46252979653-141315246499.json` | `088838e189c996511198fd541ba6f500273352a0` | 5638 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-141518088265.json` | `1541c449bc5b21ef5bb6de3018541fda45713a3e` | 348202 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-141518088286.json` | `4270ff380c0d07583f10571ee0756ec8a02ee61a` | 192064 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-141518088287.json` | `7ba11d4e5059aa3cdb1853ac0fbeecdcc8fe6ad8` | 119142 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-141518088294.json` | `17d09341c55803e9b564ca198a20025441b39e56` | 154990 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-141518088296.json` | `28f6a318bb09e60f9c5d1099ecf719b7872bac9b` | 89067 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-141518088303.json` | `11858368ba01c54eefa56182e4fab49dd1efdd33` | 343333 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-141518088310.json` | `58ea1dcb25e74c06ab5eae6ef8053ca94ab03120` | 284174 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-141518088315.json` | `8514b4b8c81c0051cdf0f5262576273bccb22a91` | 251139 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-141518088319.json` | `aa5e67532a94ebf68407ca5066cf9bd314c8db9e` | 372740 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-141518088335.json` | `3372149fbcc3b7cb2ffe4054e0f3ccbc2fcaf1e9` | 388086 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-141518088336.json` | `b90ab08db83b040cb09f504bc8efb925bcb02518` | 153437 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-141518088337.json` | `0ae51a92950719b74449a251dc3e0b09aa11b71f` | 119776 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-141518088346.json` | `d3a7b975fc9fd27b295c9ca463f1775a5f81b7a0` | 196302 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-141518088348.json` | `5ba7d5d76c76b0f6c27f6193764563148ae6dd73` | 151805 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-141518088352.json` | `cda812a39fc0ade6c1c68802a31a8b7b8193b8c2` | 433445 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-141518088359.json` | `b010f154db1e288febccb8c17a5368661d56a9bb` | 148819 | N | — |
| `evidence/p7-treasury-stabilization-46317582662-summary.json` | `c8b9c51019ec325d78d21c2e2e8764ac029619a9` | 1381 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-141523755250.json` | `033c961bb415e8099eb6377e665d5a6598183c18` | 119768 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-141523755265.json` | `d22a5f167816975b1645f400300037afface1eea` | 119092 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-141523755271.json` | `7da32120f504e6d38bac3eec4c9be17051b940e4` | 348192 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-141523755273.json` | `61669cae2c7d496d29ca02aed35d3bf3b8dc7d24` | 388068 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-141523755280.json` | `66e7dce286d75fd95c39f73a4b6cacaaf02a720e` | 160717 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-141523755295.json` | `88c877d3e4f96c4ce3a7c66bd7c4acf86ec19f7d` | 192034 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-141523755302.json` | `a70a48fc69f95a6307e74f153b2b439845a2905c` | 148777 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-141523755303.json` | `351ae87e25e2fcc198b0b855f8863a7664281246` | 284154 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-141523755307.json` | `384bedd8996a05ce46ebfb8bbb1ceee0c7bb6f21` | 89059 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-141523755308.json` | `d5c679ec2ee88dfbe7193df0286e698314681f9f` | 154982 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-141523755310.json` | `d7abc602c1b501bb09b7fbf27ed2ae8af833934f` | 372722 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-141523755315.json` | `d6d6b7a99271b15fdce8f73b15eeac9281ee1b8a` | 343323 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-141523755317.json` | `0a9169c0b730e94a36a0a360c6001a208cc6cf51` | 251129 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-141523755321.json` | `7ff5ee1b2147d618a196c90087c276cb358e8e87` | 153427 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-141523755334.json` | `d1035359495d338eea8fd8204af288b8a5d88d5e` | 151789 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-141523755336.json` | `f863c78a0776c770915e192918b8d44da46627d5` | 433353 | N | — |
| `evidence/p7-treasury-stabilization-46319376301-summary.json` | `1691e2b86c560a18a2595b611775aa3767375a32` | 1380 | N | — |
| `evidence/p7-unification-46230178522-linear.json` | `e57f6ee3feb76b59611382398c1b6f2e2a9dd917` | 386043 | N | — |
| `evidence/p7-unification-46230178522-organic.json` | `78c2fb0781bbc44d5bc236e7d0649d87ae09b3e8` | 388609 | N | — |
| `evidence/p7-unification-46230178522-planned.json` | `610e2fdb7d61123f92443c9df188f9a445e3cfe5` | 58813 | N | — |
| `evidence/p7-unification-46230178522-radial.json` | `2b0fd11bd23dd166ddf17950758dc30045f6bf65` | 76905 | N | — |
| `evidence/p7-urban-renewal-46229374140-linear.json` | `67e95731b7e72f53171c6aab602a406049b61b9a` | 783727 | N | — |
| `evidence/p7-urban-renewal-46229374140-organic.json` | `579e255c558fd720036481951eedd57972125bc3` | 740030 | N | — |
| `evidence/p7-urban-renewal-46229374140-planned.json` | `a62436d4bf4450b0aa96ed62bcb31e30b61a5762` | 355876 | N | — |
| `evidence/p7-urban-renewal-46229374140-radial.json` | `fb6ac3f4b01d463b7a2ca809d39109a55891e27d` | 570413 | N | — |
| `evidence/p7-virtual-topology-46224939372-linear.json` | `9ec9c01573377ebc9b9022edd90a0161a5502640` | 516369 | N | — |
| `evidence/p7-virtual-topology-46224939372-organic.json` | `586359893ab9b15688707597631e4378da9931b8` | 432757 | N | — |
| `evidence/p7-virtual-topology-46224939372-planned.json` | `a3797ce55036954f0836d6b898d9a2bb77437466` | 346689 | N | — |
| `evidence/p7-virtual-topology-46224939372-radial.json` | `b2bff8bb49d8147b1e010bc25208873b59c7f774` | 237369 | N | — |
| `evidence/rc-atlas-full-46212583465.json` | `ca438a35d7a8ac5f4e13af0213248d3940a6ce0f` | 60133 | D | `docs/plans/0.3x/royal-cartographer.md` (documentation) |
| `evidence/rc-atlas-interactive-46212033389.json` | `c3a2b34bf439026ee17a479110392cf2baa61d86` | 9088 | D | `docs/plans/0.3x/royal-cartographer.md` (documentation) |
| `evidence/rc-atlas-pilot-46211105758.json` | `db63355306ceda4f70a04225f8a47b28d2b52657` | 8897 | D | `docs/plans/0.3x/royal-cartographer.md` (documentation) |
| `evidence/rc-atlas-qualified-46212933840.json` | `402857342b3805328917812c84a86ef1e11a3563` | 60629 | D | `docs/plans/0.3x/royal-cartographer.md` (documentation) |
| `evidence/rc-clearance-atlas-qualified-46214460126.json` | `14389f5d898a63519e05474b0c8af7783b2a5b36` | 60657 | D | `docs/plans/0.3x/ares-p7-roadkill.md` (documentation) |
| `evidence/tournament-recovery-46110819768-140873788951.json` | `889f2bac570f64bd069f3c4233d406b6799a1b46` | 18252 | N | — |
| `evidence/tournament-recovery-46110819768-140873788957.json` | `ca56a61fa215ff1c956072effae9731de6f85409` | 33475 | N | — |
| `evidence/tournament-recovery-46110819768-140873788960.json` | `9ba6cdeefd5d155edf12970802eb5c4fa2390b34` | 66057 | N | — |
| `evidence/tournament-recovery-46110819768-140873788972.json` | `50badc7a3a606094ec66ac92449806072f338cb3` | 32914 | N | — |
| `evidence/tournament-recovery-46110819768-140873788974.json` | `14d02740801ac974396947bc3f12530187058ed0` | 33369 | N | — |
| `evidence/tournament-recovery-46110819768-140873788976.json` | `7f3d4f5e25589db195d5bdd14a977082385c59e1` | 17951 | N | — |
| `evidence/tournament-recovery-46110819768-140873788983.json` | `8f1a6c165f2d8e2745d4997b21e44aebda250b85` | 15420 | N | — |
| `evidence/tournament-recovery-46110819768-140873788998.json` | `b22ea9431107c254e3b2035286a2034696645a6a` | 37942 | N | — |
| `evidence/tournament-recovery-46110819768-140873788999.json` | `cc522308687a84c3cc1611e7a77b4d0d80578e94` | 23363 | N | — |
| `evidence/tournament-recovery-46110819768-140873789005.json` | `9ac111017ebd856884c185608e33674ed63d8c8f` | 21324 | N | — |
| `evidence/tournament-recovery-46110819768-140873789010.json` | `fcd284836da0fdbb70fb32e8f1ee5e90ce6c9e37` | 5237 | N | — |
| `evidence/tournament-recovery-46110819768-140873789017.json` | `6779d95eae85c38400c53eee73a6f3bc2d5d7adc` | 35854 | N | — |
| `evidence/tournament-recovery-46110819768-140873789021.json` | `5f374d2add7c1989f3fc7bca2f6be50f00121245` | 84977 | N | — |
| `evidence/tournament-recovery-46110819768-140873789033.json` | `7b87c9f5dc2dca6e6523da56ea675b03253e006d` | 5860 | N | — |
| `evidence/tournament-recovery-46110819768-140873789081.json` | `cfc39caa3f8889a92b82ff6523eef500faf66428` | 11921 | N | — |
| `evidence/tournament-rematch-46110054733-140871460835.json` | `64dab0cb7c075adecfb9004b0baf4cb695ee0291` | 20237 | N | — |
| `evidence/tournament-rematch-46110054733-140871460846.json` | `a9b24697127fc50965714b438c1446ab57d8a39c` | 44234 | N | — |
| `evidence/tournament-rematch-46110054733-140871460847.json` | `39de335442249f82f8f657a78dd21ff7312954ab` | 27568 | N | — |
| `evidence/tournament-rematch-46110054733-140871460857.json` | `21872a7b2880ad8a635872dce647351685ed827e` | 45414 | N | — |
| `evidence/tournament-rematch-46110054733-140871460865.json` | `cbebf73f31e984469290fd0c124b623cbc69cc51` | 15705 | N | — |
| `evidence/tournament-rematch-46110054733-140871460873.json` | `76ca83cf7f868bac292686718e877693f53055cf` | 76992 | N | — |
| `evidence/tournament-rematch-46110054733-140871460879.json` | `3a7f8829dcac012f1f49506f785970165e41f04a` | 16290 | N | — |
| `evidence/tournament-rematch-46110054733-140871460902.json` | `a2410b1fc3dc491504c252483936d403a7c3c2b5` | 1442 | N | — |
| `evidence/tournament-rematch-46110054733-140871460927.json` | `6b2e8e6a08399b6e91d80f75a90365131022b138` | 30816 | N | — |
| `evidence/tournament-rematch-46110054733-140871460931.json` | `17fc0784563d258b4fe20ed36a807457f0212745` | 3845 | N | — |
| `evidence/tournament-rematch-46110054733-140871460942.json` | `81d5bf380a5967bed916a519ea96a99419df8a17` | 2693 | N | — |
| `evidence/tournament-rematch-46110054733-140871460972.json` | `12bd54be55e1534204dfbf8420784a3721f93207` | 2442 | N | — |
| `evidence/tournament-rematch-46110054733-140871460990.json` | `8ef99a397c38528ff21e4eb94e2695d78dfeb146` | 44464 | N | — |
| `evidence/tournament-rematch-46110054733-140871460995.json` | `703f870788f56bf03368eb2ac0efbb98787d3e99` | 32802 | N | — |

### Generic/dynamic reference review queue (62 leads, not resolved by literal scan)

- `scripts/ci-archive.mjs`
- `scripts/development/research/ares-p5-holdout-cluster-diagnostics.mjs`
- `scripts/development/research/ares-p5-holdout-combined-seeds.mjs`
- `scripts/development/research/ares-p5-holdout-constraint-diagnostics.mjs`
- `scripts/development/research/ares-p5-holdout-eb-lock.mjs`
- `scripts/development/research/ares-p5-holdout-embedding-dependencies.mjs`
- `scripts/development/research/ares-p5-holdout-embedding-diagnostics.mjs`
- `scripts/development/research/ares-p5-holdout-plaza-diagnostics.mjs`
- `scripts/development/research/ares-p5-holdout-plaza-experiment-lock.mjs`
- `scripts/development/research/ares-p5-holdout-precision-audit-lock.mjs`
- `scripts/development/research/ares-p5-holdout-reform-audit-lock.mjs`
- `scripts/development/research/ares-p6-ownership-observe.mjs`
- `scripts/development/research/ares-p7-border-broadening-clearance.mjs`
- `scripts/development/research/ares-p7-border-broadening-combined-frontage-register.mjs`
- `scripts/development/research/ares-p7-border-broadening-envelope.mjs`
- `scripts/development/research/ares-p7-border-broadening-frontage-continuity-register.mjs`
- `scripts/development/research/ares-p7-border-broadening-historical.mjs`
- `scripts/development/research/ares-p7-border-broadening-new-lands.mjs`
- `scripts/development/research/ares-p7-border-broadening-optimized-frontage-register.mjs`
- `scripts/development/research/ares-p7-border-broadening-road-repair.mjs`
- `scripts/development/research/ares-p7-border-broadening-terminal-adaptation-register.mjs`
- `scripts/development/research/ares-p7-border-broadening-terminal-building-adaptation-register.mjs`
- `scripts/development/research/ares-p7-border-broadening-terminal-frontage-register.mjs`
- `scripts/development/research/ares-p7-border-broadening-topology.mjs`
- `scripts/development/research/ares-p7-border-broadening-unification-register.mjs`
- `scripts/development/research/ares-p7-border-broadening-urban-renewal-register.mjs`
- `scripts/development/research/ares-p7-border-broadening-whole-land-pilot-register.mjs`
- `scripts/development/research/ares-p7-boundary-admission.mjs`
- `scripts/development/research/ares-p7-boundary-anchor-relax.mjs`
- `scripts/development/research/ares-p7-boundary-expansion.mjs`
- `scripts/development/research/ares-p7-boundary-interior-repair.mjs`
- `scripts/development/research/ares-p7-boundary-interior.mjs`
- `scripts/development/research/ares-p7-boundary-perimeter.mjs`
- `scripts/development/research/ares-p7-boundary-reclaim.mjs`
- `scripts/development/research/ares-p7-boundary-reconnect.mjs`
- `scripts/development/research/ares-p7-boundary-residual.mjs`
- `scripts/development/research/ares-p7-boundary-retention.mjs`
- `scripts/development/research/ares-p7-loosey-goosey-register.mjs`
- `scripts/development/research/ares-p7-qualification.mjs`
- `scripts/development/research/ares-p7-roadkill-census.mjs`
- `scripts/development/research/ares-p7-roadkill-clearance-register.mjs`
- `scripts/development/research/ares-p7-roadkill-clearance.mjs`
- `scripts/development/research/ares-p7-roadkill-eligibility-register.mjs`
- `scripts/development/research/ares-p7-roadkill-groups-register.mjs`
- `scripts/development/research/ares-p7-roadkill-groups.mjs`
- `scripts/development/research/ares-p7-roadkill-independent-register.mjs`
- `scripts/development/research/ares-p7-roadkill-network-bridges-register.mjs`
- `scripts/development/research/ares-p7-roadkill-network-bridges.mjs`
- `scripts/development/research/ares-p7-roadkill-network-refined-register.mjs`
- `scripts/development/research/ares-p7-roadkill-network-refined.mjs`
- `scripts/development/research/ares-p7-roadkill-network-register.mjs`
- `scripts/development/research/ares-p7-roadkill-network.mjs`
- `scripts/development/research/ares-p7-roadkill-single-register.mjs`
- `scripts/development/research/ares-p7-tournament-lock.mjs`
- `scripts/development/research/visualization/roadkill-replay.mjs`
- `scripts/lare-compare.mjs`
- `scripts/lare-demolition-acceptance.mjs`
- `scripts/lare-preservation-acceptance.mjs`
- `tests/ci-archive.test.js`
- `tests/ci-ares-p7-qualification.test.js`
- `tests/ci-focused.test.js`
- `tests/fixtures/ares-p4x-x7-minima.json`

Next: review dynamic leads and active consumer dependencies against current candidate; reconcile legacy test assertions before legacy source/test retirement. First five-file historical distribution pilot remains separately gated by explicit owner authorization and exact permit preconditions. This manifest is not the permit.


## Royal Reckoning — dynamic research consumer first pass

Exact inspected head `72f354d7534c7189d8429e9b59a9316a080aab81`; preceding complete-manifest checkpoint passed [Fast Checks 47044620728](https://github.com/xbwtyz/Mappo/actions/runs/47044620728), [Sentinel 47044620714](https://github.com/xbwtyz/Mappo/actions/runs/47044620714), and [draft CI 47044625875](https://github.com/xbwtyz/Mappo/actions/runs/47044625875). All 62 enumerated original generic leads were opened at this head and their research path references inspected. 55 contain evidence reads (including one shared test); seven other leads are listed below. This is a source-level direct-consumer screening, not transitive call graph or exhaustive dynamic runtime proof.

| Consumer group | Leads | Observed contract |
| --- | ---: | --- |
| P5 holdout diagnostics/locks and P6 ownership | 11 | Computed holdout/constraint/geometry/topology/embedding/reform/cluster/rotation/plaza and tournament-recovery paths; preserve matched run families and all literal H holds |
| P7 border broadening | 15 | Historical boundary, topology/envelope/clearance, frontage and terminal registers read prior campaign outputs |
| P7 boundary and early roadkill | 15 | Boundary family reads by kind/run/morphology; prior fixed, reclaim, expansion, perimeter, royal-rematch and roadkill inputs |
| P7 remaining roadkill | 10 | Reads single/groups/eligibility/independent/clearance/network/refined evidence |
| P7 qualification, tournament lock, roadkill replay, shared ci-ares-p7-qualification test | 4 | Exact qualification evidence (H), computed P6/P7 tournament inputs, groups and clearance atlas replay |
| Other leads | 7 | See below |

Other seven: scripts/ci-archive.mjs validates archive evidence paths and changed evidence content; retain policy and do not infer a retirement exemption. tests/ci-archive.test.js and tests/ci-focused.test.js use synthetic path/selection examples, retain routing coverage. scripts/lare-compare.mjs, scripts/lare-demolition-acceptance.mjs and scripts/lare-preservation-acceptance.mjs read docs/plans/0.2x/milestones/b1r-research/evidence/ outside this manifest; do not retire those dependencies. tests/fixtures/ares-p4x-x7-minima.json names the X7 evidence file; preserve its H hold until fixture consumers are traced.

### Conservative hold overlay

Keep every H record plus every research evidence basename beginning with any prefix below. Prefixes deliberately overhold entire observed run families (especially boundary and roadkill), rather than pretending all variable combinations are known. This is an additional screening hold, not a new automated deletion rule. It can be narrowed only by tracing exact arguments and retained caller closure.

- `holdout-constraints-46099461897-`
- `holdout-cluster-46101659701-`
- `holdout-cyclic-46103970615-`
- `holdout-local-angular-46104206507-`
- `holdout-rotation-46103464314-`
- `holdout-reform-46105076686-`
- `holdout-reform-repair-46105648256-`
- `holdout-topology-46099035262-`
- `holdout-geometry-46098228359-`
- `holdout-embedding-46105864030-`
- `holdout-plaza-46107302370-`
- `tournament-recovery-46110819768-`
- `p6-tournament-46187999003-`
- `p7-grand-schema11-46238075885-`
- `p7-boundary-`
- `p7-virtual-topology-46224939372-`
- `p7-adaptive-envelope-46225393640-`
- `p7-envelope-clearance-46226379273-`
- `p7-border-broadening-46224336088-`
- `p7-terminal-building-adaptation-46232360093-`
- `p7-unification-46230178522-`
- `p7-historical-envelope-46227844590-`
- `p7-terminal-frontage-46231069541-`
- `p7-terminal-adaptation-46231965201-`
- `p7-combined-frontage-46233016301-`
- `p7-frontage-continuity-46230584084-`
- `p7-new-lands-46228398211-`
- `p7-optimized-frontage-46233632223-`
- `p7-roadkill-`
- `p7-royal-rematch-46206476668-`

Applied to the complete 920-row manifest, this conservative overlay holds **320 paths (49729310 bytes)**, including 305 formerly N, 4 D, 11 H. Remaining **600 paths (47910941 bytes)** are only candidates for further review, NOT proven unused or authorized deletions. Historical observation source remains the earlier pinned audit; check current-source literals, newer consumers and external URLs before exact batch approval. Shared legacy gate and archive replay consumers remain protected. No active source, tests, workflows, permit or runtime changed. The output-only five-file distribution pilot is independent of these unresolved research/legacy semantic dispositions: full native qualification is recorded; present exact pilot for explicit owner authorization and independently verify permit preconditions before any destructive commit. No automatic broad retirement.
