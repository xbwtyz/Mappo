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
