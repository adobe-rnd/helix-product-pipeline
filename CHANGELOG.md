## [2.16.5](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.16.4...v2.16.5) (2026-12-16)


### Bug Fixes

* **metadata:** format computed social images with EDS parameters ([7aa8497](https://github.com/adobe-rnd/helix-product-pipeline/commit/7aa849766fe33a2ae27eb87610ca13f36c847f8c))

## [2.16.4](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.16.3...v2.16.4) (2026-12-15)


### Bug Fixes

* answer rejected path info with 400 Illegal path ([505e836](https://github.com/adobe-rnd/helix-product-pipeline/commit/505e836422ac4ef89139d90caa300531fe62bc98))
* choose the storage key by pipe type, not by path suffix ([dcc9533](https://github.com/adobe-rnd/helix-product-pipeline/commit/dcc95333d0a81c1cc5a566fed11baa8569759719))
* log rejected request paths and answer an unparsed site root with 404 ([3fe2e33](https://github.com/adobe-rnd/helix-product-pipeline/commit/3fe2e3343bd016c72878a746443658e90d218337))
* read the root index and feed without a double slash in the key ([f82af16](https://github.com/adobe-rnd/helix-product-pipeline/commit/f82af16139cca2f1b31d5a41c88e360ae1d248e4))
* validate product and index paths before reading from storage ([cc0910f](https://github.com/adobe-rnd/helix-product-pipeline/commit/cc0910f64806d3a609b7dae18cd04ebdbbae08bf))

## [2.16.3](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.16.2...v2.16.3) (2026-12-11)


### Bug Fixes

* **deps:** publish pipeline under Adobe scope ([60eb100](https://github.com/adobe-rnd/helix-product-pipeline/commit/60eb10020b5bae7eb48f5e0838644a2e47990419))
* **deps:** use @adobe/helix-commerce-shared ([8614861](https://github.com/adobe-rnd/helix-product-pipeline/commit/861486168d8edd211d59246e2e3f53e762092254))

## [2.16.2](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.16.1...v2.16.2) (2026-12-07)


### Bug Fixes

* **ci:** enable npm trusted publishing ([059e860](https://github.com/adobe-rnd/helix-product-pipeline/commit/059e860d6061393e8d5bf8367c03a4ba359d7713))

## [2.16.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.16.0...v2.16.1) (2026-10-30)


### Bug Fixes

* fail index, sitemap and merchant feed rendering before the response starts ([468fdac](https://github.com/adobe-rnd/helix-product-pipeline/commit/468fdac3595eaa4d90fbdf276153d418fd0e935c))


### Performance Improvements

* stream index, sitemap and merchant feed bodies as UTF-8 chunks ([43e9c5d](https://github.com/adobe-rnd/helix-product-pipeline/commit/43e9c5d31a6c70fe42b406135aa1dd1383bc96bb))

# [2.16.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.15.1...v2.16.0) (2026-10-28)


### Bug Fixes

* dedupe head meta tags, prefer authored over PB-generated ([#86](https://github.com/adobe-rnd/helix-product-pipeline/issues/86)) ([5e54f9b](https://github.com/adobe-rnd/helix-product-pipeline/commit/5e54f9bf53c6751b5bef50e7b59ee347f697b0f4))
* recognize titles aem.live generated from paragraphs and blocks ([b229680](https://github.com/adobe-rnd/helix-product-pipeline/commit/b229680e27edf7803fcdec8bb31db3997169c090))
* resolve meta description precedence between authored and Product Bus ([#86](https://github.com/adobe-rnd/helix-product-pipeline/issues/86)) ([ca0b1e2](https://github.com/adobe-rnd/helix-product-pipeline/commit/ca0b1e2d77577b57211c6980d9d53e1b025ec2ac))


### Features

* prefer explicitly authored titles over Product Bus titles ([3467183](https://github.com/adobe-rnd/helix-product-pipeline/commit/3467183701839cf016a870be1ee323f33e97b995))

## [2.15.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.15.0...v2.15.1) (2026-10-06)


### Bug Fixes

* identify aem.live subrequests with user-agent adobe/helix-product-pipeline ([#101](https://github.com/adobe-rnd/helix-product-pipeline/issues/101)) ([9803782](https://github.com/adobe-rnd/helix-product-pipeline/commit/9803782c5aa98632c9bb884b73120f730e74d650))

# [2.15.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.14.1...v2.15.0) (2026-09-29)


### Features

* **meta:** support dedicated product social images ([27e4744](https://github.com/adobe-rnd/helix-product-pipeline/commit/27e47446cef1aeb734ba6590db07ae30620f1f3a))

## [2.14.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.14.0...v2.14.1) (2026-09-28)


### Bug Fixes

* **price-rules:** match index entries on path key, not data.path ([#97](https://github.com/adobe-rnd/helix-product-pipeline/issues/97)) ([106394d](https://github.com/adobe-rnd/helix-product-pipeline/commit/106394df46039b8ac02b06c07f7cc5ed61dd5a02))

# [2.14.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.13.0...v2.14.0) (2026-09-03)


### Features

* **merchant-feed:** apply catalog price rules and tag for price-rule purge ([#95](https://github.com/adobe-rnd/helix-product-pipeline/issues/95)) ([b7e1c63](https://github.com/adobe-rnd/helix-product-pipeline/commit/b7e1c633b30a06d4db3e23c3dc859cb8c17cae30))

# [2.13.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.12.0...v2.13.0) (2026-09-02)


### Features

* **price-rules:** honor enabled flag when applying catalog price rules ([#94](https://github.com/adobe-rnd/helix-product-pipeline/issues/94)) ([06079d5](https://github.com/adobe-rnd/helix-product-pipeline/commit/06079d51dcd8cace958dca4fa34b680cc27d5653))

# [2.12.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.11.0...v2.12.0) (2026-09-02)


### Features

* **merchant-feed:** serialize sale_price, availability_date and additional images ([#90](https://github.com/adobe-rnd/helix-product-pipeline/issues/90)) ([e11331f](https://github.com/adobe-rnd/helix-product-pipeline/commit/e11331fb021e4e94f2240ddd3c4d74e83aaddb85)), closes [adobe-rnd/helix-product-indexer#41](https://github.com/adobe-rnd/helix-product-indexer/issues/41)

# [2.11.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.10.2...v2.11.0) (2026-08-21)


### Bug Fixes

* **jsonld:** omit aggregateRating when ratingValue is outside its scale ([83c629d](https://github.com/adobe-rnd/helix-product-pipeline/commit/83c629d450dc6278e25bc2796024233f110ee349))


### Features

* render aggregateRating in product JSON-LD ([c3e0f9f](https://github.com/adobe-rnd/helix-product-pipeline/commit/c3e0f9f528fd1ce9a0f6ed9dabc33ef6cf7bccc3))

## [2.10.2](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.10.1...v2.10.2) (2026-08-19)


### Bug Fixes

* **jsonld:** add [@id](https://github.com/id) (canonical URL) to Product schema ([e484c4f](https://github.com/adobe-rnd/helix-product-pipeline/commit/e484c4f87a27fcda42198d3aa7cbbf057f065075)), closes [#91](https://github.com/adobe-rnd/helix-product-pipeline/issues/91)

## [2.10.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.10.0...v2.10.1) (2026-07-10)


### Bug Fixes

* rewrite media bus image URLs in edge content fallback ([#89](https://github.com/adobe-rnd/helix-product-pipeline/issues/89)) ([5aafb36](https://github.com/adobe-rnd/helix-product-pipeline/commit/5aafb3605acc1c0339b8d94305e444b9cc7d0536)), closes [#88](https://github.com/adobe-rnd/helix-product-pipeline/issues/88)

# [2.10.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.9.1...v2.10.0) (2026-05-29)


### Features

* render `weight` and `shippingDetails` in product JSON-LD ([893adf9](https://github.com/adobe-rnd/helix-product-pipeline/commit/893adf95722996bd73c0c47fb0beff5387906bac))

## [2.9.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.9.0...v2.9.1) (2026-05-25)


### Bug Fixes

* add conditional catalog rules ([#84](https://github.com/adobe-rnd/helix-product-pipeline/issues/84)) ([b6f0c03](https://github.com/adobe-rnd/helix-product-pipeline/commit/b6f0c036c621df081cd3e985b87b7ace304553b2))

# [2.9.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.8.3...v2.9.0) (2026-05-08)


### Features

* add price-rules overrides ([#83](https://github.com/adobe-rnd/helix-product-pipeline/issues/83)) ([cbf9bd6](https://github.com/adobe-rnd/helix-product-pipeline/commit/cbf9bd613155176121f6148f1788d0b922192962))

## [2.8.3](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.8.2...v2.8.3) (2026-04-15)


### Bug Fixes

* add cache key headers to index and sitemap responses ([#82](https://github.com/adobe-rnd/helix-product-pipeline/issues/82)) ([bce6e51](https://github.com/adobe-rnd/helix-product-pipeline/commit/bce6e510c1fd55b1c3d7f57b91edd1111e7d8f22))

## [2.8.2](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.8.1...v2.8.2) (2026-03-30)


### Bug Fixes

* use label instead of alt for image tags ([9c01bc8](https://github.com/adobe-rnd/helix-product-pipeline/commit/9c01bc8b5f9b9412301cf10c0751ac49996fab6f))

## [2.8.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.8.0...v2.8.1) (2026-03-26)


### Bug Fixes

* do not spread product jsonldExtensions into simple product Offer ([#80](https://github.com/adobe-rnd/helix-product-pipeline/issues/80)) ([5b82e81](https://github.com/adobe-rnd/helix-product-pipeline/commit/5b82e81be53af51d633692a5254fff4ffe570099))

# [2.8.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.7.1...v2.8.0) (2026-03-26)


### Features

* merge jsonldExtensions (if provided) into auto-generated JSON-LD ([#77](https://github.com/adobe-rnd/helix-product-pipeline/issues/77)) ([11de183](https://github.com/adobe-rnd/helix-product-pipeline/commit/11de183d319c6661eed513c414e57dc79bba2fcb))

## [2.7.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.7.0...v2.7.1) (2026-03-26)


### Bug Fixes

* pass push invalidation headers ([55db009](https://github.com/adobe-rnd/helix-product-pipeline/commit/55db0091aae720616e8fbd0b01f096f58ae7de1a))

# [2.7.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.6.0...v2.7.0) (2026-03-25)


### Bug Fixes

* comments ([806773b](https://github.com/adobe-rnd/helix-product-pipeline/commit/806773bc55e7c63485c503003a69476f574a97f1))
* update types ([36cc7b5](https://github.com/adobe-rnd/helix-product-pipeline/commit/36cc7b5f4e47beb1ee0fe701c1fc430139fa453e))


### Features

* fall back to edge content when Product Bus returns 404 ([1091e29](https://github.com/adobe-rnd/helix-product-pipeline/commit/1091e29bba4044c062a1ef95c18b9fafe13551d4))

# [2.6.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.5.2...v2.6.0) (2026-03-17)


### Features

* honour redirects from edge ([a21fcd8](https://github.com/adobe-rnd/helix-product-pipeline/commit/a21fcd8118be35aa461037434f62f92d3efdac15))

## [2.5.2](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.5.1...v2.5.2) (2026-03-17)


### Bug Fixes

* remove internal from json response ([81d7495](https://github.com/adobe-rnd/helix-product-pipeline/commit/81d7495fc308c593b74fd0eb038484bd3353d457))

## [2.5.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.5.0...v2.5.1) (2026-03-12)


### Bug Fixes

* allow sheet or include params ([f510104](https://github.com/adobe-rnd/helix-product-pipeline/commit/f510104a4f8431e0ff2cde8cb0041b56fe55ec39))
* allow sheet=all ([f319028](https://github.com/adobe-rnd/helix-product-pipeline/commit/f3190283077d73a6556d81d7f05a2816a37bea87))

# [2.5.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.4.0...v2.5.0) (2026-03-11)


### Bug Fixes

* remove hreflang ignored prefix ([5f3de79](https://github.com/adobe-rnd/helix-product-pipeline/commit/5f3de79cad5299bf5c4855df191bc1a8819c0ffa))


### Features

* hreflang in metadata support ([b240da6](https://github.com/adobe-rnd/helix-product-pipeline/commit/b240da6fb731d2c4912f284704ddb84f44b46316))

# [2.4.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.3.0...v2.4.0) (2026-03-09)


### Features

* append optional image filenames in HTML and JSON pipeline output ([#72](https://github.com/adobe-rnd/helix-product-pipeline/issues/72)) ([c87e79c](https://github.com/adobe-rnd/helix-product-pipeline/commit/c87e79c9d74cf045135fd3b8049e7c31e1c9e175))

# [2.3.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.2.0...v2.3.0) (2026-02-12)


### Features

* add limit/offset pagination and deterministic sort to product index ([#71](https://github.com/adobe-rnd/helix-product-pipeline/issues/71)) ([28499dd](https://github.com/adobe-rnd/helix-product-pipeline/commit/28499dd2140c830ed46ecec03bad4cee1fdd1ba5))

# [2.2.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.1.0...v2.2.0) (2026-02-04)


### Features

* Remove media pipe and move to helix-product-pipeline-worker ([645d2f5](https://github.com/adobe-rnd/helix-product-pipeline/commit/645d2f5850f0b4f5abfe25e6330c68e31508d812))

# [2.1.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.0.2...v2.1.0) (2026-02-03)


### Bug Fixes

* support metadata from edge ([8a9c032](https://github.com/adobe-rnd/helix-product-pipeline/commit/8a9c032f2b5e55449a4677e4ce6f4adb62d9c9a2))
* update tests ([f0cb051](https://github.com/adobe-rnd/helix-product-pipeline/commit/f0cb051da917b2b5c3d56e460f2c9b9284da9a0c))


### Features

* extract metadata from authored edge content and optimize cache keys ([0be7f2b](https://github.com/adobe-rnd/helix-product-pipeline/commit/0be7f2b90424216f3a29d8fd536ac19407281947))

## [2.0.2](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.0.1...v2.0.2) (2026-01-29)


### Bug Fixes

* allow generated jsonld to be overridden ([47f0e92](https://github.com/adobe-rnd/helix-product-pipeline/commit/47f0e9230c6c2d47588ff4815addbecc8d3b4379))

## [2.0.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v2.0.0...v2.0.1) (2026-01-29)


### Bug Fixes

* assume authorization header value includes `token` ([20886f8](https://github.com/adobe-rnd/helix-product-pipeline/commit/20886f8224e4ca7a946eb2d927d6f625ec3fe3dc))
* pass authorization headers to edge ([8640b6d](https://github.com/adobe-rnd/helix-product-pipeline/commit/8640b6d5ce22e31dd3701fd8197eef70efc780ae))
* respect site authentication ([28a05ce](https://github.com/adobe-rnd/helix-product-pipeline/commit/28a05ce23e084035b8b4459f8ed37790798520c7))
* return 401 body ([5bad55b](https://github.com/adobe-rnd/helix-product-pipeline/commit/5bad55b8a09bc6d538ae1e6787e6f413a9f5613a))

# [2.0.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.9.3...v2.0.0) (2026-01-26)


* Merge pull request [#66](https://github.com/adobe-rnd/helix-product-pipeline/issues/66) from adobe-rnd/next ([1ce201c](https://github.com/adobe-rnd/helix-product-pipeline/commit/1ce201c8a6cedacc88b9d2435d1a047d9a70ee7a))


### Bug Fixes

* cleanup comments ([77b26fb](https://github.com/adobe-rnd/helix-product-pipeline/commit/77b26fb31dbae401e5e232a86f9131553ef72fda))
* cleanup init ([09d2809](https://github.com/adobe-rnd/helix-product-pipeline/commit/09d28098ab0a10bd0d71da2ffe2bf0eb4ba6d78a))
* exports ([175d808](https://github.com/adobe-rnd/helix-product-pipeline/commit/175d808f5ae33f0d1f03a5e6c0d9b9388c59ea3e))
* increase coverage ([5c10e79](https://github.com/adobe-rnd/helix-product-pipeline/commit/5c10e7953a23d1db014f97a3981d337d5e0a8f70))
* lower codecov requirements ([363c2d1](https://github.com/adobe-rnd/helix-product-pipeline/commit/363c2d1b26160df01de7755ad745037654465928))
* lower coverage ([61fd59e](https://github.com/adobe-rnd/helix-product-pipeline/commit/61fd59e88fdfc554f8118eb85bc26b309c660e63))
* media loading ([5d1eb8a](https://github.com/adobe-rnd/helix-product-pipeline/commit/5d1eb8ab3f45bd9c2c0f3f7d63faa7cbb009fadc))
* more cleanup ([0a9cf49](https://github.com/adobe-rnd/helix-product-pipeline/commit/0a9cf49b96c065bf346f2b1b0769d9d36deb738c))
* refactor index, sitemap and feed loading ([0fa5df5](https://github.com/adobe-rnd/helix-product-pipeline/commit/0fa5df515263232b5737951c0d46270546fd4d76))
* remove authored-images.html ([9a3c12c](https://github.com/adobe-rnd/helix-product-pipeline/commit/9a3c12ced4cf56ed5de32593bdb578a1dafff99f))
* render both description and authored content ([16e1b21](https://github.com/adobe-rnd/helix-product-pipeline/commit/16e1b2107f3c22a8f40e51214f8b112b8e36fdfb))
* restore coverage requirements ([b850788](https://github.com/adobe-rnd/helix-product-pipeline/commit/b850788cea56037ef48977c813358d539a1e82b2))
* Rewrite image URLs in authored content with /content-images ([6465051](https://github.com/adobe-rnd/helix-product-pipeline/commit/64650513f2109253b9bbdfd55498911e59566180))
* types cleanup, add authored content key to 404 ([9029d3e](https://github.com/adobe-rnd/helix-product-pipeline/commit/9029d3e93af7046bdbe6dcd1a0c1aa6f62b5706f))
* update README.md ([e68aa71](https://github.com/adobe-rnd/helix-product-pipeline/commit/e68aa7176f5db35786f284b37b5af901e120a2c8))
* update regex ([cc9d04b](https://github.com/adobe-rnd/helix-product-pipeline/commit/cc9d04bc58b228276760fa5c89abcf123c631f26))
* use org over owner ([6e5fc58](https://github.com/adobe-rnd/helix-product-pipeline/commit/6e5fc5801c7aba58d6280dbba7f3c5c455febb22))


### Features

* path based storage, disable index, sitemap and feed ([fbbdf1f](https://github.com/adobe-rnd/helix-product-pipeline/commit/fbbdf1f8e7fbf7c3f97af7d08048c070ad058d04))


### BREAKING CHANGES

* New storage model

# [1.10.0-next.8](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.10.0-next.7...v1.10.0-next.8) (2026-01-20)


### Bug Fixes

* render both description and authored content ([16e1b21](https://github.com/adobe-rnd/helix-product-pipeline/commit/16e1b2107f3c22a8f40e51214f8b112b8e36fdfb))

# [1.10.0-next.7](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.10.0-next.6...v1.10.0-next.7) (2026-01-20)


### Bug Fixes

* increase coverage ([5c10e79](https://github.com/adobe-rnd/helix-product-pipeline/commit/5c10e7953a23d1db014f97a3981d337d5e0a8f70))
* refactor index, sitemap and feed loading ([0fa5df5](https://github.com/adobe-rnd/helix-product-pipeline/commit/0fa5df515263232b5737951c0d46270546fd4d76))
* restore coverage requirements ([b850788](https://github.com/adobe-rnd/helix-product-pipeline/commit/b850788cea56037ef48977c813358d539a1e82b2))

# [1.10.0-next.6](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.10.0-next.5...v1.10.0-next.6) (2026-01-09)


### Bug Fixes

* cleanup comments ([77b26fb](https://github.com/adobe-rnd/helix-product-pipeline/commit/77b26fb31dbae401e5e232a86f9131553ef72fda))
* remove authored-images.html ([9a3c12c](https://github.com/adobe-rnd/helix-product-pipeline/commit/9a3c12ced4cf56ed5de32593bdb578a1dafff99f))
* Rewrite image URLs in authored content with /content-images ([6465051](https://github.com/adobe-rnd/helix-product-pipeline/commit/64650513f2109253b9bbdfd55498911e59566180))
* update regex ([cc9d04b](https://github.com/adobe-rnd/helix-product-pipeline/commit/cc9d04bc58b228276760fa5c89abcf123c631f26))

# [1.10.0-next.5](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.10.0-next.4...v1.10.0-next.5) (2025-12-17)


### Bug Fixes

* media loading ([5d1eb8a](https://github.com/adobe-rnd/helix-product-pipeline/commit/5d1eb8ab3f45bd9c2c0f3f7d63faa7cbb009fadc))

# [1.10.0-next.4](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.10.0-next.3...v1.10.0-next.4) (2025-12-17)


### Bug Fixes

* use org over owner ([6e5fc58](https://github.com/adobe-rnd/helix-product-pipeline/commit/6e5fc5801c7aba58d6280dbba7f3c5c455febb22))

# [1.10.0-next.3](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.10.0-next.2...v1.10.0-next.3) (2025-12-15)


### Bug Fixes

* exports ([175d808](https://github.com/adobe-rnd/helix-product-pipeline/commit/175d808f5ae33f0d1f03a5e6c0d9b9388c59ea3e))

# [1.10.0-next.2](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.10.0-next.1...v1.10.0-next.2) (2025-12-15)


### Bug Fixes

* update README.md ([e68aa71](https://github.com/adobe-rnd/helix-product-pipeline/commit/e68aa7176f5db35786f284b37b5af901e120a2c8))

# [1.10.0-next.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.9.3...v1.10.0-next.1) (2025-12-15)


### Bug Fixes

* cleanup init ([09d2809](https://github.com/adobe-rnd/helix-product-pipeline/commit/09d28098ab0a10bd0d71da2ffe2bf0eb4ba6d78a))
* lower codecov requirements ([363c2d1](https://github.com/adobe-rnd/helix-product-pipeline/commit/363c2d1b26160df01de7755ad745037654465928))
* lower coverage ([61fd59e](https://github.com/adobe-rnd/helix-product-pipeline/commit/61fd59e88fdfc554f8118eb85bc26b309c660e63))
* more cleanup ([0a9cf49](https://github.com/adobe-rnd/helix-product-pipeline/commit/0a9cf49b96c065bf346f2b1b0769d9d36deb738c))
* types cleanup, add authored content key to 404 ([9029d3e](https://github.com/adobe-rnd/helix-product-pipeline/commit/9029d3e93af7046bdbe6dcd1a0c1aa6f62b5706f))


### Features

* path based storage, disable index, sitemap and feed ([fbbdf1f](https://github.com/adobe-rnd/helix-product-pipeline/commit/fbbdf1f8e7fbf7c3f97af7d08048c070ad058d04))

## [1.9.3](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.9.2...v1.9.3) (2025-11-25)


### Bug Fixes

* sale price comparison ([d40958c](https://github.com/adobe-rnd/helix-product-pipeline/commit/d40958cac463cbca8fa906ca6bab6123057bbb61))

## [1.9.2](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.9.1...v1.9.2) (2025-11-17)


### Bug Fixes

* repoless support ([7e6d643](https://github.com/adobe-rnd/helix-product-pipeline/commit/7e6d643bc14bf744d695cea8c5bd7febaf72f237))

## [1.9.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.9.0...v1.9.1) (2025-11-14)


### Bug Fixes

* handle products without urls ([25d54b3](https://github.com/adobe-rnd/helix-product-pipeline/commit/25d54b395ba3965abde48c0fbd0c1d6a1fdb914f))
* tests ([39a58a7](https://github.com/adobe-rnd/helix-product-pipeline/commit/39a58a705beca516ee99dc130ea305dda90e0e74))

# [1.9.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.8.3...v1.9.0) (2025-11-13)


### Features

* sitemap ([609f0a8](https://github.com/adobe-rnd/helix-product-pipeline/commit/609f0a8b75fb22978a7eb4daa3f00fc8dea40aa6))

## [1.8.3](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.8.2...v1.8.3) (2025-11-07)


### Bug Fixes

* html pipeline lib update ([85b0835](https://github.com/adobe-rnd/helix-product-pipeline/commit/85b0835568e53d0e6a6163098f6f8508100b43a8))
* no type checking tests ([2ef75cd](https://github.com/adobe-rnd/helix-product-pipeline/commit/2ef75cd427115b96edc0c7e829c4026c3ad92958))
* types work ([d985ba5](https://github.com/adobe-rnd/helix-product-pipeline/commit/d985ba5e3e049032f0994554287061b9818e8766))

## [1.8.2](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.8.1...v1.8.2) (2025-11-05)


### Bug Fixes

* remove special handling for next pipeline ([2250862](https://github.com/adobe-rnd/helix-product-pipeline/commit/2250862f5dfc02a0ffca27f1fce7bd3ad6a9f200))

## [1.8.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.8.0...v1.8.1) (2025-10-31)


### Bug Fixes

* set authored content cache key ([0c910d2](https://github.com/adobe-rnd/helix-product-pipeline/commit/0c910d2410b5cafd2307084848b58d0c174768e3))

# [1.8.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.7.2...v1.8.0) (2025-10-30)


### Features

* index filters ([e9663fe](https://github.com/adobe-rnd/helix-product-pipeline/commit/e9663fe17c8b3d189325f5f6e631d21cfd3d55ed))

## [1.7.2](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.7.1...v1.7.2) (2025-10-22)


### Bug Fixes

* cache control for media requests ([992c218](https://github.com/adobe-rnd/helix-product-pipeline/commit/992c2182d0dd65bc38eb0278e8f11a44294ee858))

## [1.7.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.7.0...v1.7.1) (2025-10-22)


### Bug Fixes

* render options as data attributes ([3911d12](https://github.com/adobe-rnd/helix-product-pipeline/commit/3911d12fdf97bd22f156e1c9595c56a9ecd8ac2c))

# [1.7.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.6.7...v1.7.0) (2025-10-22)


### Bug Fixes

* rename last mod record label ([070d4d8](https://github.com/adobe-rnd/helix-product-pipeline/commit/070d4d8d60323f865354520c6472c173658b4a47))
* switch from beta to next ([9835bfa](https://github.com/adobe-rnd/helix-product-pipeline/commit/9835bfa74e979038a63465220ac4ea466e2bf0dd))


### Features

* load fragments from edge ([ec66675](https://github.com/adobe-rnd/helix-product-pipeline/commit/ec66675470a40286e5cbc95d177c01686bb70cfe))

## [1.6.7](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.6.6...v1.6.7) (2025-10-21)


### Bug Fixes

* include unslugged skus ([167eff6](https://github.com/adobe-rnd/helix-product-pipeline/commit/167eff61e3971442c7a847e43f4b584578d20918))

## [1.6.6](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.6.5...v1.6.6) (2025-10-15)


### Bug Fixes

* remove console statement ([f2bf29a](https://github.com/adobe-rnd/helix-product-pipeline/commit/f2bf29ad79721d2eae4e02db22f03ba421da6e0a))
* support absolute image urls ([d3ef454](https://github.com/adobe-rnd/helix-product-pipeline/commit/d3ef454ec749039fd32e6c78fd6b2ddc11da8eb8))

## [1.6.5](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.6.4...v1.6.5) (2025-10-02)


### Bug Fixes

* update cache tag keys ([f70ea34](https://github.com/adobe-rnd/helix-product-pipeline/commit/f70ea344c91603f886ed4a42a0bb6c6ceb356885))

## [1.6.4](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.6.3...v1.6.4) (2025-08-27)


### Bug Fixes

* use shared lib ([70ad185](https://github.com/adobe-rnd/helix-product-pipeline/commit/70ad185f0a21518d3364d42bc031794666556258))

## [1.6.3](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.6.2...v1.6.3) (2025-08-19)


### Bug Fixes

* symantic release ([8a93948](https://github.com/adobe-rnd/helix-product-pipeline/commit/8a939480e2c7bb94fb29ec8da4182498925948f4))

## [1.6.2](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.6.1...v1.6.2) (2025-08-18)


### Bug Fixes

* gtin support in jsonld ([f574db5](https://github.com/adobe-rnd/helix-product-pipeline/commit/f574db583c6fbb73bca5807881e3c2d826c5477e))

## [1.6.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.6.0...v1.6.1) (2025-08-12)


### Bug Fixes

* allow prodhost without protocol, fix formatting ([bac3c36](https://github.com/adobe-rnd/helix-product-pipeline/commit/bac3c36918cebca822f8f8dc25870cef12c3cb86))

# [1.6.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.5.2...v1.6.0) (2025-08-12)


### Bug Fixes

* tweaks and sync ([a3af706](https://github.com/adobe-rnd/helix-product-pipeline/commit/a3af7069ccd7d7d08ecbf25998b75db576b72e03))


### Features

* add merchant feed ([3730391](https://github.com/adobe-rnd/helix-product-pipeline/commit/3730391dc01c8cfced9c5f2dfdbd7bb60d7d4103))

## [1.5.2](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.5.1...v1.5.2) (2025-08-12)


### Bug Fixes

* resolve index if sku is `index` ([cffa4e1](https://github.com/adobe-rnd/helix-product-pipeline/commit/cffa4e139801b311a0d436073aa962777973bc89))

## [1.5.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.5.0...v1.5.1) (2025-08-01)


### Bug Fixes

* tweak toSpreadsheet logic ([b33770c](https://github.com/adobe-rnd/helix-product-pipeline/commit/b33770cc6b8c37d5004c7b7b751fe4583179bdb8))

# [1.5.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.4.1...v1.5.0) (2025-07-31)


### Features

* add index pipe ([f4c0d0b](https://github.com/adobe-rnd/helix-product-pipeline/commit/f4c0d0b40e9b3c92a5b46c0a8f8cb9ccb32d88df))

## [1.4.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.4.0...v1.4.1) (2025-07-15)


### Bug Fixes

* price specification support, test coverage ([a110c3d](https://github.com/adobe-rnd/helix-product-pipeline/commit/a110c3d9fdf248534fa64b922299ff2c5289fb9c))

# [1.4.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.3.5...v1.4.0) (2025-07-11)


### Bug Fixes

* coverage ([16a9506](https://github.com/adobe-rnd/helix-product-pipeline/commit/16a9506925b15d0e009534be75e3fc7a2b609458))
* increase minimum coverage ([a182d03](https://github.com/adobe-rnd/helix-product-pipeline/commit/a182d036e085e2bf4f1bba254f9133dae28d2280))
* update tests, add more coverage ([6de67b4](https://github.com/adobe-rnd/helix-product-pipeline/commit/6de67b4532e34af1ed744de8cb613fd658cb1644))
* version ([a98e50c](https://github.com/adobe-rnd/helix-product-pipeline/commit/a98e50c8446d160a115be0016d414adc12ea6dfa))


### Features

* render variant pricing ([b21166a](https://github.com/adobe-rnd/helix-product-pipeline/commit/b21166a685eea7572515d4882dcb31798a1f5051))

## [1.3.5](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.3.4...v1.3.5) (2025-07-08)


### Bug Fixes

* add product surrogate keys, more tests ([2706596](https://github.com/adobe-rnd/helix-product-pipeline/commit/2706596520a500bfec5c08c7cb6d19a5fd72055a))

## [1.3.4](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.3.3...v1.3.4) (2025-07-07)


### Bug Fixes

* ignore mocked error ([5ab1d82](https://github.com/adobe-rnd/helix-product-pipeline/commit/5ab1d8222c56a5e6df6a7b491016285396bf0479))
* image props support, strip html from fallback description ([f07830f](https://github.com/adobe-rnd/helix-product-pipeline/commit/f07830f78a6e8409014fa53333e370819f105eb1))

## [1.3.3](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.3.2...v1.3.3) (2025-07-02)


### Bug Fixes

* improve test coverage ([30eb8a1](https://github.com/adobe-rnd/helix-product-pipeline/commit/30eb8a1a49d460359c1a4ce36028f629bdb94abf))

## [1.3.2](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.3.1...v1.3.2) (2025-06-25)


### Bug Fixes

* add CDN cache headers and remove default robots ([98efe51](https://github.com/adobe-rnd/helix-product-pipeline/commit/98efe51cd7c995b7ac5985f0a5197fdd4a98d84a))

## [1.3.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.3.0...v1.3.1) (2025-06-23)


### Bug Fixes

* send x-surrogate-key header ([7db959d](https://github.com/adobe-rnd/helix-product-pipeline/commit/7db959d3197f913a99a46430a64b04e08e98ce93))

# [1.3.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.2.8...v1.3.0) (2025-06-21)


### Features

* support 404s fetch ([12c7e2f](https://github.com/adobe-rnd/helix-product-pipeline/commit/12c7e2ffa507c8794fd34cd6d34ad8c0a3e3a282))

## [1.2.8](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.2.7...v1.2.8) (2025-06-19)


### Bug Fixes

* remove custom strings from metadata ([7ff2918](https://github.com/adobe-rnd/helix-product-pipeline/commit/7ff2918a8f8f7259abd11e300aec411cf25e93dd))

## [1.2.7](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.2.6...v1.2.7) (2025-06-12)


### Bug Fixes

* override path ([e39cb8f](https://github.com/adobe-rnd/helix-product-pipeline/commit/e39cb8f5c9943bd22f3a4fd91391b557b73c6e1c))

## [1.2.6](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.2.5...v1.2.6) (2025-06-12)


### Bug Fixes

* path to images ([71769bc](https://github.com/adobe-rnd/helix-product-pipeline/commit/71769bc13fd7c325d58f413862a62998ec35ec05))

## [1.2.5](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.2.4...v1.2.5) (2025-06-12)


### Bug Fixes

* make image urls in json ld absolute ([1a09580](https://github.com/adobe-rnd/helix-product-pipeline/commit/1a09580e5a996879ce22b2e571b1ec7985f75f7b))

## [1.2.4](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.2.3...v1.2.4) (2025-06-09)


### Bug Fixes

* include videos and uids ([08d1c00](https://github.com/adobe-rnd/helix-product-pipeline/commit/08d1c00d0b95e32a6439515646f488446e54cb5a))
* trigger release ([6064771](https://github.com/adobe-rnd/helix-product-pipeline/commit/6064771e63967e2b3a3aceedeb72f13d3aa4d161))
* update workflow ([8e36e8f](https://github.com/adobe-rnd/helix-product-pipeline/commit/8e36e8f023cd82bb2cda3ba16981df232a1d1fce))

## [1.2.3](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.2.2...v1.2.3) (2025-06-04)


### Bug Fixes

* string pricing and noindex ([1e5094a](https://github.com/adobe-rnd/helix-product-pipeline/commit/1e5094a99fd8a6840e39cd7cd189ca81daeb0039))

## [1.2.2](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.2.1...v1.2.2) (2025-06-02)


### Bug Fixes

* format json ([0322d2d](https://github.com/adobe-rnd/helix-product-pipeline/commit/0322d2da7507e1ea65352e8ed81ef1d3d8eb1113))

## [1.2.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.2.0...v1.2.1) (2025-05-31)


### Bug Fixes

* always render at least one offer ([141b29d](https://github.com/adobe-rnd/helix-product-pipeline/commit/141b29d6c2426cc6ca65f0d4b872bc9a7e00cc18))

# [1.2.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.1.0...v1.2.0) (2025-05-23)


### Features

* slug sku, specifications and metadata ([b363c1e](https://github.com/adobe-rnd/helix-product-pipeline/commit/b363c1e31146557aa9aae791943927a4a8ed4764))

# [1.1.0](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.0.6...v1.1.0) (2025-05-19)


### Features

* add jsonld step ([94a9f11](https://github.com/adobe-rnd/helix-product-pipeline/commit/94a9f117809251093fea7d7b437e431ccae93b25))

## [1.0.6](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.0.5...v1.0.6) (2025-05-18)


### Bug Fixes

* wrap picture tags in p ([894fdf9](https://github.com/adobe-rnd/helix-product-pipeline/commit/894fdf98ea1012203cf64562e95af4eac723abe3))

## [1.0.5](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.0.4...v1.0.5) (2025-05-18)


### Bug Fixes

* wrap main content in div ([271c570](https://github.com/adobe-rnd/helix-product-pipeline/commit/271c57005687ef34310df34f17511059424f25fa))

## [1.0.4](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.0.3...v1.0.4) (2025-05-18)


### Bug Fixes

* remove storeCode and storeViewCode from media fetch ([a82058b](https://github.com/adobe-rnd/helix-product-pipeline/commit/a82058bcba93718e59822d9d408dd6f7c4bbe479))

## [1.0.3](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.0.2...v1.0.3) (2025-05-18)


### Bug Fixes

* initial media pipe, use fragment for fromHtml ([988633c](https://github.com/adobe-rnd/helix-product-pipeline/commit/988633cebd9cd249d9ede817e2ea82427dec1cbf))
* temporarily remove nyc coverage ([aac7eff](https://github.com/adobe-rnd/helix-product-pipeline/commit/aac7effd31ff9960995827c533edab072ad7dee0))

## [1.0.2](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.0.1...v1.0.2) (2025-05-17)


### Bug Fixes

* cleanup ([9a088c4](https://github.com/adobe-rnd/helix-product-pipeline/commit/9a088c40d3dca30762713519663a6e4fcfea3af4))
* no coverage check ([49e4e9b](https://github.com/adobe-rnd/helix-product-pipeline/commit/49e4e9bb0b0773ab36906a7d1389fcaf1210a850))
* update bucket id, json pipe error ([50501b8](https://github.com/adobe-rnd/helix-product-pipeline/commit/50501b87052a7722b600e1a0f7f64a23c117680f))

## [1.0.1](https://github.com/adobe-rnd/helix-product-pipeline/compare/v1.0.0...v1.0.1) (2025-05-16)


### Bug Fixes

* make npm package public ([d1def9e](https://github.com/adobe-rnd/helix-product-pipeline/commit/d1def9ed903f40609a0dcfa7df7bf8b197892452))

# 1.0.0 (2025-05-16)


### Bug Fixes

* temporarily lower coverage expectations ([cdca4b0](https://github.com/adobe-rnd/helix-product-pipeline/commit/cdca4b03c02fa6ab07317d8f6eca09c2f10d1fc2))


### Features

* product html and json rendering ([8298de9](https://github.com/adobe-rnd/helix-product-pipeline/commit/8298de97cea486f0f9f2cda9535b434f5c0de260))
