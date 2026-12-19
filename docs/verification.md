# Verification report

Evidence that `mafia verify` fully parses real samples for every
parsed format.  Generated on 2026-12-19 against a Steam 1.2 installation.

- **Parsed formats verified:** 45 / 45
- **Files verified with `mafia verify`:** 59 (59 OK, 0 failed)
- **Total bytes verified:** 11641501
- **Shared type library (no standalone file):** `ls3d`

Each file below was run through:

```bash
node tools/mafia.js verify <files> --json
```

A passing result means the file was identified by name and parsed by its
Kaitai spec with `consumed == size` (100% of bytes consumed) and no errors.
SHA-256 hashes are included for every sample; pinned samples also match
`fixtures/hashes.yaml`.  No game files are stored in this repository.

## Per-format summary

| Format | ID | Samples | OK | Coverage | Representative sample |
| --- | --- | ---: | ---: | ---: | --- |
| `4ds` | `mafia.pc.4ds` | 1 | 1 | 98% | `Unpacked/MISSIONS/00MENU/scene.4ds` (684752 B, 100.0%) |
| `5ds` | `mafia.pc.5ds` | 1 | 1 | 98% | `Unpacked/anims/!!!Dite001.5DS` (103467 B, 100.0%) |
| `6ds` | `mafia.pc.6ds` | 1 | 1 | 100% | `Unpacked/models/alfaS.6ds` (4233 B, 100.0%) |
| `cache_bin` | `mafia.pc.cache_bin` | 1 | 1 | 100% | `Unpacked/MISSIONS/MISE01/cache.bin` (852638 B, 100.0%) |
| `car_table` | `mafia.pc.car_table` | 3 | 3 | 100% | `MISSIONS/01.01-Pribytie/car_table.dat` (3856 B, 100.0%) |
| `carcyclopedia` | `mafia.pc.carcyclopedia` | 2 | 2 | 100% | `Unpacked/tables/carcyclopedia.def` (16600 B, 100.0%) |
| `carindex` | `mafia.pc.carindex` | 2 | 2 | 100% | `Unpacked/tables/carindex.def` (13612 B, 100.0%) |
| `championship` | `mafia.pc.championship` | 1 | 1 | 100% | `Unpacked/tables/championship.def` (1288 B, 100.0%) |
| `check_bin` | `mafia.pc.check_bin` | 1 | 1 | 100% | `MISSIONS/01.01-Pribytie/check.bin` (100030 B, 100.0%) |
| `chg` | `mafia.pc.chg` | 1 | 1 | 100% | `Unpacked/DIFF/dif01a.chg` (30621 B, 100.0%) |
| `circuits` | `mafia.pc.circuits` | 1 | 1 | 100% | `Unpacked/tables/circuits.def` (1496 B, 100.0%) |
| `clusters` | `mafia.pc.clusters` | 1 | 1 | 100% | `MISSIONS/01.01-Pribytie/clusters.seg` (34072 B, 100.0%) |
| `credits` | `mafia.pc.credits` | 1 | 1 | 100% | `Unpacked/tables/credits.def` (32760 B, 100.0%) |
| `dat` | `mafia.pc.dat` | 1 | 1 | 100% | `Unpacked/tables/DAT/00010130.dat` (248 B, 100.0%) |
| `dta` | `mafia.pc.dta` | 1 | 1 | 100% | `a9.dta` (336791 B, 100.0%) |
| `effects_bin` | `mafia.pc.effects_bin` | 1 | 1 | 100% | `MISSIONS/01.01-Pribytie/effects.bin` (80 B, 100.0%) |
| `effects_tbl` | `mafia.pc.effects_tbl` | 2 | 2 | 100% | `Unpacked/tables/effects.tbl` (72391 B, 100.0%) |
| `gmf` | `mafia.pc.gmf` | 3 | 3 | 100% | `Unpacked/tables/font0.gmf` (4124 B, 100.0%) |
| `ijoy_dll` | `mafia.pc.ijoy_dll` | 1 | 1 | 100% | `IJoy.dll` (65536 B, 100.0%) |
| `klz` | `mafia.pc.klz` | 1 | 1 | 100% | `MISSIONS/01.01-Pribytie/tree.klz` (1668388 B, 100.0%) |
| `lang_def` | `mafia.pc.lang_def` | 4 | 4 | 100% | `Unpacked/tables/lang_en.def` (568 B, 100.0%) |
| `load_def` | `mafia.pc.load_def` | 2 | 2 | 100% | `Unpacked/tables/load.def` (6732 B, 100.0%) |
| `ls3d` | `mafia.pc.ls3d` | — | — | 100% | shared type library; included by 9 templates, no standalone file |
| `ls3df_dll` | `mafia.pc.ls3df_dll` | 1 | 1 | 100% | `LS3DF.dll` (872448 B, 100.0%) |
| `materials_def` | `mafia.pc.materials_def` | 1 | 1 | 100% | `Unpacked/tables/materials.def` (17296 B, 100.0%) |
| `menu_def` | `mafia.pc.menu_def` | 1 | 1 | 100% | `Unpacked/tables/menu.def` (29124 B, 100.0%) |
| `mnu` | `mafia.pc.mnu` | 1 | 1 | 100% | `Unpacked/tables/MENU/bonus_car.mnu` (208 B, 100.0%) |
| `parnik_def` | `mafia.pc.parnik_def` | 1 | 1 | 100% | `Unpacked/tables/parnik.def` (680 B, 100.0%) |
| `particles_def` | `mafia.pc.particles_def` | 1 | 1 | 100% | `Unpacked/tables/particles.def` (3772 B, 100.0%) |
| `patch_bin` | `mafia.pc.patch_bin` | 4 | 4 | 100% | `Unpacked/PATCH/a1.bin` (16841 B, 100.0%) |
| `pe32` | `mafia.pc.pe32` | 1 | 1 | 100% | `Game.exe` (2355200 B, 100.0%) |
| `playerindex_def` | `mafia.pc.playerindex_def` | 1 | 1 | 100% | `Unpacked/tables/playerindex.def` (2376 B, 100.0%) |
| `playerpedia_def` | `mafia.pc.playerpedia_def` | 1 | 1 | 70% | `Unpacked/tables/playerpedia.def` (149184 B, 100.0%) |
| `predmety_def` | `mafia.pc.predmety_def` | 1 | 1 | 100% | `Unpacked/tables/predmety.def` (6580 B, 100.0%) |
| `rep` | `mafia.pc.rep` | 1 | 1 | 100% | `Unpacked/RECORDS/record00.rep` (36024 B, 100.0%) |
| `road_bin` | `mafia.pc.road_bin` | 1 | 1 | 100% | `MISSIONS/01.01-Pribytie/road.bin` (3052 B, 100.0%) |
| `rw_data_dll` | `mafia.pc.rw_data_dll` | 1 | 1 | 100% | `rw_data.dll` (65536 B, 100.0%) |
| `scene2` | `mafia.pc.scene2` | 1 | 1 | 95% | `MISSIONS/01.01-Pribytie/scene2.bin` (3005496 B, 100.0%) |
| `setup_exe` | `mafia.pc.setup_exe` | 1 | 1 | 100% | `Setup.exe` (98358 B, 100.0%) |
| `sounds_dat` | `mafia.pc.sounds_dat` | 1 | 1 | 100% | `Unpacked/tables/sounds.dat` (39760 B, 100.0%) |
| `textdb_xx_def` | `mafia.pc.textdb` | 1 | 1 | 100% | `tables/textdb_ru.def` (320722 B, 100.0%) |
| `tyres_bin` | `mafia.pc.tyres_bin` | 1 | 1 | 100% | `Unpacked/tables/tyres.bin` (14968 B, 100.0%) |
| `vehicles_bin` | `mafia.pc.vehicles_bin` | 1 | 1 | 95% | `Unpacked/tables/vehicles.bin` (455635 B, 100.0%) |
| `version_txt` | `mafia.pc.version_txt` | 1 | 1 | 100% | `Unpacked/tables/version.txt` (2 B, 100.0%) |
| `voices_def` | `mafia.pc.voices_def` | 1 | 1 | 100% | `Unpacked/tables/voices.def` (35096 B, 100.0%) |
| `zidle_tbl` | `mafia.pc.zidle_tbl` | 1 | 1 | 65% | `Unpacked/tables/zidle01.tbl` (101 B, 100.0%) |

`ls3d` is a shared 010 Editor type library rather than a file format; its
types are exercised by all nine templates that include `ls3d.bt`.

## Verified samples

| # | Format | Path | Size | SHA-256 | Parsed | Fixture | Status |
| ---: | --- | --- | ---: | --- | ---: | --- | --- |
| 1 | `dat` | `Unpacked/tables/DAT/00010130.dat` | 248 | `e77933302513803da58ae20c5ab298c078753b701b647ea60a238b45b5e66276` | 100.0% | pinned | OK |
| 2 | `car_table` | `MISSIONS/01.01-Pribytie/car_table.dat` | 3856 | `6beafdedb98c1a1938884f2219a3ca6adbde02f3420863e58e6d5415f5db4d59` | 100.0% | pinned | OK |
| 3 | `carcyclopedia` | `Unpacked/tables/carcyclopedia.def` | 16600 | `ac35f20d2f966947fff96adb0ee18f7273a942f3328d077c911331dabfd61fc8` | 100.0% | pinned | OK |
| 4 | `carcyclopedia` | `Unpacked/tables/carcyclopedia.ver` | 16932 | `8af9b013b3b3fe654d1395cab1fe28a3871412e466724c8df84da0429a5ac8e4` | 100.0% | pinned | OK |
| 5 | `carindex` | `Unpacked/tables/carindex.def` | 13612 | `b5782120765a14a18d1ef90a331e84d04a78e0efd759d48e8b45aa84bc246388` | 100.0% | pinned | OK |
| 6 | `carindex` | `Unpacked/tables/carindex.ver` | 13944 | `e9ad5f72a27c8a3641dc10765e8b53c2b4dbc140ff8083ec12ea919e2bfcce26` | 100.0% | pinned | OK |
| 7 | `gmf` | `Unpacked/tables/font0.gmf` | 4124 | `80496cb4c3d2a3f316921230746b4207df8075745d9df7fbc836c0a7bcc48458` | 100.0% | pinned | OK |
| 8 | `gmf` | `Unpacked/tables/font0_lat.gmf` | 4124 | `bc84adb98b31400cafb9b2b7eb430dbbd83bc862e4f1f531c96b64711e028613` | 100.0% | pinned | OK |
| 9 | `gmf` | `Unpacked/tables/font0_cyr.gmf` | 4124 | `498efad2d2924c5942a4f2413c7a654fdfd3bad6ba3face6b2ffb90a081c2430` | 100.0% | pinned | OK |
| 10 | `circuits` | `Unpacked/tables/circuits.def` | 1496 | `9a1b5cfcbc9be33c5c5bb0139e18455571ed42644546c659830b04d2a8d4a859` | 100.0% | pinned | OK |
| 11 | `championship` | `Unpacked/tables/championship.def` | 1288 | `edef2a247631e659c99d512f603c1bc41d8d70cbd1e78a59d58cb0c96106e701` | 100.0% | pinned | OK |
| 12 | `credits` | `Unpacked/tables/credits.def` | 32760 | `1de9545edb158be896dadc2756ec5f9f4fc80f27ee761b08fbdbf76c8f06c29f` | 100.0% | — | OK |
| 13 | `lang_def` | `Unpacked/tables/lang_en.def` | 568 | `4fed92e65c896273836956e8e3eaad45eb503752e762f12d30bf1af186d88311` | 100.0% | pinned | OK |
| 14 | `lang_def` | `Unpacked/tables/lang_cz.def` | 568 | `ace9e0b76587d8034afb5386833dfa24a65d62444090644ccc4b3b25d12e9b7c` | 100.0% | pinned | OK |
| 15 | `lang_def` | `Unpacked/tables/lang_de.def` | 568 | `fc5082ea58f5cdae84d4305bc0db63a723c953bb87c62f387c6803d4c3c6aa1c` | 100.0% | pinned | OK |
| 16 | `lang_def` | `Unpacked/tables/lang_ru.def` | 568 | `ea73b1fa76e3b12b32a30128bb477d7153c7aee6b5302a1a42cdd3490128793b` | 100.0% | pinned | OK |
| 17 | `effects_tbl` | `Unpacked/tables/effects.tbl` | 72391 | `8174cca99c2e5aca3da5dd660e7f4a33bb1bc628387c948416c2c24880ceef6d` | 100.0% | pinned | OK |
| 18 | `effects_tbl` | `Unpacked/tables/EFFECTS.TXT` | 1759 | `afffbdad494d50ff227bd47e39fa5381243aef6cde5dd590d634a0c2f252d997` | 100.0% | pinned | OK |
| 19 | `load_def` | `Unpacked/tables/load.def` | 6732 | `57afc90b4e608db2583d6a80d0c3861864d6c5a1f8d760c6c250df1101dbbe33` | 100.0% | pinned | OK |
| 20 | `load_def` | `Unpacked/tables/load.ver` | 6800 | `ebca5adad3245ebcc4876f4ae2ed095ec16769db3602900a812ed0049b14bc30` | 100.0% | pinned | OK |
| 21 | `materials_def` | `Unpacked/tables/materials.def` | 17296 | `b0daf0411ff01015d9be22ecf7f4ea3da1a4175d4cdd61214cf8e92587736183` | 100.0% | pinned | OK |
| 22 | `parnik_def` | `Unpacked/tables/parnik.def` | 680 | `8197e9c28c4383f1e77b1f6a372cd7b8b1ac416e96733d969959014b57f46bf2` | 100.0% | pinned | OK |
| 23 | `particles_def` | `Unpacked/tables/particles.def` | 3772 | `8fec3d98ae5ab801b98bfd4b73212511a90f89575b024c344326770aa9ca1a64` | 100.0% | pinned | OK |
| 24 | `playerindex_def` | `Unpacked/tables/playerindex.def` | 2376 | `3e3ea50bfc3980c3d4a39287184bf2de21fff8e4879140bd784993c61def2bfb` | 100.0% | pinned | OK |
| 25 | `playerpedia_def` | `Unpacked/tables/playerpedia.def` | 149184 | `792ed17ca68501051c02af8f6f871425264a76defc775753e839a53081b7f147` | 100.0% | pinned | OK |
| 26 | `predmety_def` | `Unpacked/tables/predmety.def` | 6580 | `29cba6ee58f1a5ddeef7e33a685fab69eed109fdae7be2b7906cb2e9f8092ca5` | 100.0% | pinned | OK |
| 27 | `sounds_dat` | `Unpacked/tables/sounds.dat` | 39760 | `564fb326d86b0007eb976dde9cdcae1dc6ab8422a61cc911776d86e6d53cfd07` | 100.0% | pinned | OK |
| 28 | `tyres_bin` | `Unpacked/tables/tyres.bin` | 14968 | `2b3af5fe90d9f5d6d0bbf3e6157c676f4356e865fae914aade3bf830ae01b1f6` | 100.0% | pinned | OK |
| 29 | `car_table` | `Unpacked/tables/tyres.dat` | 244 | `5fb40bf44831e57e9c5179c1c565f12bbb347db808ba352a4827f163ef0ddfd3` | 100.0% | pinned | OK |
| 30 | `vehicles_bin` | `Unpacked/tables/vehicles.bin` | 455635 | `33ef49e22031f53f606bcbdd33d10362122e8db263a5749fa02f0e4e1b21139d` | 100.0% | pinned | OK |
| 31 | `car_table` | `Unpacked/tables/vehicles.dat` | 3856 | `6beafdedb98c1a1938884f2219a3ca6adbde02f3420863e58e6d5415f5db4d59` | 100.0% | pinned | OK |
| 32 | `version_txt` | `Unpacked/tables/version.txt` | 2 | `ed5ad332c106043712705210b4f3d1179e49c5cf426520c74cb8ec48b22b1961` | 100.0% | pinned | OK |
| 33 | `voices_def` | `Unpacked/tables/voices.def` | 35096 | `04d237e75a82d64ec34962715bcef0e891504b162223c8b21e9363ce055eeea9` | 100.0% | pinned | OK |
| 34 | `zidle_tbl` | `Unpacked/tables/zidle01.tbl` | 101 | `c688c07a01399afa157589d237cf104b932d19898640add20435f4ba3b0ea270` | 100.0% | pinned | OK |
| 35 | `patch_bin` | `Unpacked/PATCH/a1.bin` | 16841 | `76141b76c5e0ead359261fafb63ce7bebb36580840a7090135b251b971464cbc` | 100.0% | pinned | OK |
| 36 | `patch_bin` | `Unpacked/PATCH/a2.bin` | 4607 | `284c172b17932959577311762df0bed4cccc671b14434b57b29a7585520f379e` | 100.0% | pinned | OK |
| 37 | `patch_bin` | `Unpacked/PATCH/a3.bin` | 8040 | `1a1ffb9d3454bba7c03e5b240bdce80adc0774539bf5758753fdc0272e38b438` | 100.0% | pinned | OK |
| 38 | `patch_bin` | `Unpacked/PATCH/a4.bin` | 12625 | `8f389324e38333bc3daf4be32945f362ffd3eee36b996881e235f60b79cce217` | 100.0% | pinned | OK |
| 39 | `scene2` | `MISSIONS/01.01-Pribytie/scene2.bin` | 3005496 | `f4127902898a1b59478708615dc85b1f081b2f87a8bf10a5d211e786d740b5f6` | 100.0% | pinned | OK |
| 40 | `cache_bin` | `Unpacked/MISSIONS/MISE01/cache.bin` | 852638 | `02bba73a4983c8162bcff08a1ee036bdfb028ca340f1393de48fccf0e136fa53` | 100.0% | pinned | OK |
| 41 | `textdb_xx_def` | `tables/textdb_ru.def` | 320722 | `cad8610df13c79af9409fb6aaccf006926f9daa60ec86574a7f40d364e311ef8` | 100.0% | pinned | OK |
| 42 | `effects_bin` | `MISSIONS/01.01-Pribytie/effects.bin` | 80 | `8974c34578bdb3f12f6f0495580b7e351141d06bfc1ded45f36689277e3dca98` | 100.0% | pinned | OK |
| 43 | `road_bin` | `MISSIONS/01.01-Pribytie/road.bin` | 3052 | `d60de866b1a651c18b262ea07447b71b1d8bdb7b41fd613eed77325ce8b94648` | 100.0% | pinned | OK |
| 44 | `check_bin` | `MISSIONS/01.01-Pribytie/check.bin` | 100030 | `9cfaf24efd9663fd0fdf35e67a815eb4fdce229b2a04766bdc1e2a2460465176` | 100.0% | pinned | OK |
| 45 | `clusters` | `MISSIONS/01.01-Pribytie/clusters.seg` | 34072 | `b9e96ff9e622c524bfaa375a318cfbe4330815e3157105eea211862f4181fb87` | 100.0% | pinned | OK |
| 46 | `menu_def` | `Unpacked/tables/menu.def` | 29124 | `3c64d4817da8f7759b002a0707c0152983bea32de5e9c88e688f543c18a132db` | 100.0% | pinned | OK |
| 47 | `mnu` | `Unpacked/tables/MENU/bonus_car.mnu` | 208 | `56805b7a133070e268df98e1f78151d89d4fdba42e389dff34a284abe84e9848` | 100.0% | pinned | OK |
| 48 | `4ds` | `Unpacked/MISSIONS/00MENU/scene.4ds` | 684752 | `0c72b885ac8194536e75b658dc0e3a263f1f5a5747b84df8e682cee1954641c6` | 100.0% | pinned | OK |
| 49 | `5ds` | `Unpacked/anims/!!!Dite001.5DS` | 103467 | `b715bdc6bc654b18f3426b29723a9e2c001c04b759d7409b1697cb8310852028` | 100.0% | pinned | OK |
| 50 | `6ds` | `Unpacked/models/alfaS.6ds` | 4233 | `a7bbd7eacae6658d573facce6e47f07779bb721af26f602752f0717e8089dbb2` | 100.0% | pinned | OK |
| 51 | `chg` | `Unpacked/DIFF/dif01a.chg` | 30621 | `e14f334dbae6741a9c805e6f15c8cd5c9f9a6905803771681ac611d0e59a3b8a` | 100.0% | pinned | OK |
| 52 | `klz` | `MISSIONS/01.01-Pribytie/tree.klz` | 1668388 | `2c2ab2d3f8f8f6bf6bda9931c0c94732dffed882372a0b84309d1de7acc7cfdf` | 100.0% | pinned | OK |
| 53 | `rep` | `Unpacked/RECORDS/record00.rep` | 36024 | `1fe765f37e2f3af8c3895dcbc8793f3f3a4a6405e7f6a9480fbe34be5e3fcb41` | 100.0% | pinned | OK |
| 54 | `ijoy_dll` | `IJoy.dll` | 65536 | `4e7441a927ccc7e7609c11ff6f829bf236c98360e392201611b348300a31fc2d` | 100.0% | pinned | OK |
| 55 | `ls3df_dll` | `LS3DF.dll` | 872448 | `e211c85009440d6c032f2074d79184f074a9a046574648745c2594b4cef178a6` | 100.0% | pinned | OK |
| 56 | `rw_data_dll` | `rw_data.dll` | 65536 | `30783f20cdd5175dc106970492b39f6509d9b5a176d0f0fa171f0e7534eb1b5d` | 100.0% | pinned | OK |
| 57 | `setup_exe` | `Setup.exe` | 98358 | `63520cd5c00fd6f19a0f04c9ad2057b7d66183d2c16f5788417df87d61663332` | 100.0% | pinned | OK |
| 58 | `pe32` | `Game.exe` | 2355200 | `6287210d25b4113f9b0eb83305c924987fe937bd36c40f1eeb4826c8059c32ed` | 100.0% | pinned | OK |
| 59 | `dta` | `a9.dta` | 336791 | `47008e8d6d08abb83b2225a459c4cea35ad96e6d29d42db1714f12d7b6721c46` | 100.0% | — | OK |

## Full sample suite

The full installation scan uses the same strict `consumed == size` rule:

```bash
node tools/test_samples.js --dir <Mafia data root> --all
```

Result: **4612 files parsed, 0 failures** (all files consumed to EOF).
See [Sample report](sample-report.md) for the per-format counts.
