# Changelog

## [0.4.11](https://github.com/kirana-style/primitives/compare/v0.4.10...v0.4.11) (2027-01-01)


### Bug fixes

* a toaster stays usable over an open modal popup ([#217](https://github.com/kirana-style/primitives/issues/217)) ([8e3c6ac](https://github.com/kirana-style/primitives/commit/8e3c6ac9fbb3e8e72a702d91c78ec6acd2a99e8c))
* a virtualized list keeps an arrow pressed before its row is drawn ([#218](https://github.com/kirana-style/primitives/issues/218)) ([772b128](https://github.com/kirana-style/primitives/commit/772b12846fc3bd0e8b9159f76ef4b8464a587409))


### Dependencies

* bump @sveltejs/package from 3.0.3 to 4.0.1 ([#220](https://github.com/kirana-style/primitives/issues/220)) ([3cf2b7a](https://github.com/kirana-style/primitives/commit/3cf2b7a07cbf98e0b91c05ffa7e04551c8308571))
* bump vue-tsc from 3.4.4 to 3.4.5 in the minor-and-patch group ([#219](https://github.com/kirana-style/primitives/issues/219)) ([4cdb24f](https://github.com/kirana-style/primitives/commit/4cdb24f7eda8faf098b8b54e93c90ea96c240f51))

## [0.4.10](https://github.com/kirana-style/primitives/compare/v0.4.9...v0.4.10) (2026-12-27)


### Features

* a message scroller's root takes labels, the viewport's name ([#210](https://github.com/kirana-style/primitives/pull/210)) ([a5aeff0](https://github.com/kirana-style/primitives/commit/a5aeff048da8392cee5f2f1c6d96ab4f7c16772e))


### Documentation

* an angular host's input named aria-label takes the caller's name ([#216](https://github.com/kirana-style/primitives/pull/216)) ([e48952e](https://github.com/kirana-style/primitives/commit/e48952ef3f8c9acac6052b3ac8d3a7c724fb8274))
* every maker and constant of the core says what it is ([#214](https://github.com/kirana-style/primitives/pull/214)) ([c5b54d4](https://github.com/kirana-style/primitives/commit/c5b54d453d6fcdd51a88fe435ecb163f649f2412))
* who names a part, in a template, a hosting directive and bind ([#211](https://github.com/kirana-style/primitives/pull/211)) ([56301fa](https://github.com/kirana-style/primitives/commit/56301fa7cb65448b2b613fdbf3c7d23055c4b5d7))


### Dependencies

* vite+ 1.12, whose formatter takes the svelte files ([#213](https://github.com/kirana-style/primitives/pull/213)) ([13d319b](https://github.com/kirana-style/primitives/commit/13d319bc7e3c8470ba8b479af80fa66ac12c8c70))

## [0.4.9](https://github.com/kirana-style/primitives/compare/v0.4.8...v0.4.9) (2026-12-26)


### Features

* carousel, color picker, grid, rating, sortable list take labels ([#203](https://github.com/kirana-style/primitives/pull/203)) ([204256b](https://github.com/kirana-style/primitives/commit/204256bd6aa6783b8456c4fd237ddb11d977b631))
* file upload, tags input, pagination and number field take labels ([#198](https://github.com/kirana-style/primitives/pull/198)) ([b544305](https://github.com/kirana-style/primitives/commit/b5443059017f906060b621d611c0d7f47352073b))


### Bug fixes

* a file's size is written with the locale's unit, as its number ([#208](https://github.com/kirana-style/primitives/pull/208)) ([0bde241](https://github.com/kirana-style/primitives/commit/0bde24136407c4a8dee14e5e1916e68d936cc757))
* a message scroller's content is the log, a jump keeps its padding ([#202](https://github.com/kirana-style/primitives/pull/202)) ([477b740](https://github.com/kirana-style/primitives/commit/477b740979597d237a96ea89f11aaf1d700f8d7f))
* a message scroller's turn rests at its peek, and holds for a reply ([#197](https://github.com/kirana-style/primitives/pull/197)) ([1a01ab6](https://github.com/kirana-style/primitives/commit/1a01ab66e27993544373b7f5da3a4b9dd084c018))
* a part's own role description wins over the library's ([#207](https://github.com/kirana-style/primitives/pull/207)) ([0d9fb82](https://github.com/kirana-style/primitives/commit/0d9fb8291b2918136e6b68090e42aa1a5869a29a))
* the agent bridge reads a number field by any role description ([#204](https://github.com/kirana-style/primitives/pull/204)) ([d0e77b2](https://github.com/kirana-style/primitives/commit/d0e77b20f530aec07330e1ebac2397de77e6c019))


### Performance

* a solid part looks its tag up once, not with each change of props ([#209](https://github.com/kirana-style/primitives/pull/209)) ([0743c8c](https://github.com/kirana-style/primitives/commit/0743c8cb3578c615421ee98fb2157b5a6a254885))


### Documentation

* svelte's held value, solid's stable render, a command's own input ([#199](https://github.com/kirana-style/primitives/pull/199)) ([f375c87](https://github.com/kirana-style/primitives/commit/f375c873f793478ae048e09c18d1e993bccc9ebb))
* the agent skill is an index and a reference per component family ([#200](https://github.com/kirana-style/primitives/pull/200)) ([505efac](https://github.com/kirana-style/primitives/commit/505efaca3081f2a371431c50798a865ab961f599))
* the core's llms.txt, and driving it without an adapter ([#205](https://github.com/kirana-style/primitives/pull/205)) ([2dd9cf2](https://github.com/kirana-style/primitives/commit/2dd9cf2cc284c247b0962ce6f758eb59dd10ca93))


### Dependencies

* vite+ 1.11.1, typescript 7.1, svelte 5.63 and node 24.24 ([#206](https://github.com/kirana-style/primitives/pull/206)) ([afa3ad1](https://github.com/kirana-style/primitives/commit/afa3ad1800d76af0448e641d684893daa2e9db66))

## [0.4.8](https://github.com/kirana-style/primitives/compare/v0.4.7...v0.4.8) (2026-12-23)


### Features

* a command menu takes a virtualizer for long lists ([#177](https://github.com/kirana-style/primitives/pull/177)) ([8edc853](https://github.com/kirana-style/primitives/commit/8edc853e78eb0880a2471adf34c9307b6f8ca504))
* angular draws a popup's content anew each time it opens ([#192](https://github.com/kirana-style/primitives/pull/192)) ([4c6cc0c](https://github.com/kirana-style/primitives/commit/4c6cc0c114064fee2588ed054c98ad894f4ebae1))
* the custom elements' lists take a virtualizer ([#187](https://github.com/kirana-style/primitives/pull/187)) ([7ba0b76](https://github.com/kirana-style/primitives/commit/7ba0b7638cdb76eebd916da27a0f3a46838ac166))


### Bug fixes

* a combobox over a collection highlights nothing after typing ([#178](https://github.com/kirana-style/primitives/pull/178)) ([115928e](https://github.com/kirana-style/primitives/commit/115928e5ed1ca047ab0420f67cd27a1feb0ab472))
* a combobox's input follows a value its caller sets ([#195](https://github.com/kirana-style/primitives/pull/195)) ([d557fa9](https://github.com/kirana-style/primitives/commit/d557fa9714b11acafa40675e66bf33c5099aaf1a))
* a custom element's list item follows a value its page changes ([#196](https://github.com/kirana-style/primitives/pull/196)) ([555c4d9](https://github.com/kirana-style/primitives/commit/555c4d9ecb56597e85a88aa719217857647258c4))
* a list brings its row fully into view in a popup that is scaling in ([#179](https://github.com/kirana-style/primitives/pull/179)) ([1571472](https://github.com/kirana-style/primitives/commit/15714729af61e9689386cf4725cb3392cdfaf2b4))
* a list item follows a value its page changes, on every adapter ([#188](https://github.com/kirana-style/primitives/pull/188)) ([88de48b](https://github.com/kirana-style/primitives/commit/88de48bd45700da472b495a6574941214b2a19bc))
* a select or combobox over a collection opens on its chosen row ([#180](https://github.com/kirana-style/primitives/pull/180)) ([36f3e19](https://github.com/kirana-style/primitives/commit/36f3e194263207cec80b9b28b56475bcebf8b77c))
* a select's scroll arrows step whole rows in a popup that is scaling in ([#186](https://github.com/kirana-style/primitives/pull/186)) ([4027ad4](https://github.com/kirana-style/primitives/commit/4027ad4be328217d0829b115931733b11a7d29a2))
* a Svelte root keeps the object it was given as its value ([#189](https://github.com/kirana-style/primitives/pull/189)) ([23b1e7e](https://github.com/kirana-style/primitives/commit/23b1e7e725367a89eccb21690a880f2fe8332554))
* a virtualized list follows a row whose place changes as its caller filters ([#181](https://github.com/kirana-style/primitives/pull/181)) ([9011674](https://github.com/kirana-style/primitives/commit/9011674bdf86e73b53e8b95a9c7fe2b0dc027cc6))
* a virtualized row's set size follows the collection it is in ([#194](https://github.com/kirana-style/primitives/pull/194)) ([6d60f99](https://github.com/kirana-style/primitives/commit/6d60f9998b33765d3e10ef83103cc8aee65d71ad))
* a Vue root keeps the object it was given as its value ([#191](https://github.com/kirana-style/primitives/pull/191)) ([3fac418](https://github.com/kirana-style/primitives/commit/3fac4187603bad5aa46e2556cb1a0e9518f9d4a6))
* autoHighlight keeps to the first row as the caller's list changes ([#185](https://github.com/kirana-style/primitives/pull/185)) ([06c28cc](https://github.com/kirana-style/primitives/commit/06c28cca3188baa3435fdbb76b64d5252c8d8d51))
* optional props accept undefined under exactOptionalPropertyTypes ([#190](https://github.com/kirana-style/primitives/pull/190)) ([d1615e5](https://github.com/kirana-style/primitives/commit/d1615e51dd1f7bfd742fb6493946688f951ddb0f))


### Documentation

* virtualized lists say what items do, and when popups are placed ([#176](https://github.com/kirana-style/primitives/pull/176)) ([4fdd2f5](https://github.com/kirana-style/primitives/commit/4fdd2f53502eae71013b76e8c23aeca7c291bcfe))


### Dependencies

* bump the minor-and-patch group across 1 directory with 20 updates ([#193](https://github.com/kirana-style/primitives/pull/193)) ([91d9b11](https://github.com/kirana-style/primitives/commit/91d9b1163b5fd6d764a52d3e5ed41d326e021796))

## [0.4.7](https://github.com/kirana-style/primitives/compare/v0.4.6...v0.4.7) (2026-12-19)


### Features

* a slider filled from an origin ([#172](https://github.com/kirana-style/primitives/pull/172)) ([bb9b701](https://github.com/kirana-style/primitives/commit/bb9b70188148182934df83d9da62d06bd61895ef))


### Bug fixes

* an agent leaves alone what a modal dialog hides, by its ref too ([#169](https://github.com/kirana-style/primitives/pull/169)) ([ca8d5e7](https://github.com/kirana-style/primitives/commit/ca8d5e79ff9aad256d38cf918c7f6100de557a23))
* an open popup is placed against a trigger drawn after it ([#174](https://github.com/kirana-style/primitives/pull/174)) ([57314a3](https://github.com/kirana-style/primitives/commit/57314a33680e111b4a34b9eeb119e1abb5bf425b))
* the agent bridge records a change made behind a modal dialog ([#167](https://github.com/kirana-style/primitives/pull/167)) ([386e01d](https://github.com/kirana-style/primitives/commit/386e01dbe4392cc4612b40ef8f4675a2ef83b503))


### Documentation

* the readmes link to the site's own domain ([#173](https://github.com/kirana-style/primitives/pull/173)) ([f50c99a](https://github.com/kirana-style/primitives/commit/f50c99a170a794cdeb34c8afddeebb66c0349fdc))


### Dependencies

* bump the minor-and-patch group with 18 updates ([#171](https://github.com/kirana-style/primitives/pull/171)) ([22e9b8d](https://github.com/kirana-style/primitives/commit/22e9b8d391023cc8cf6d51ac718d896b5b13a255))

## [0.4.6](https://github.com/kirana-style/primitives/compare/v0.4.5...v0.4.6) (2026-12-15)


### Bug fixes

* a context menu opens where base ui's does, at an edge too ([#162](https://github.com/kirana-style/primitives/pull/162)) ([5308132](https://github.com/kirana-style/primitives/commit/5308132ee5fdfac1969d14bf3a7e7c62d5462f56))
* a context menu takes its align offset at the pointer ([#158](https://github.com/kirana-style/primitives/pull/158)) ([9855903](https://github.com/kirana-style/primitives/commit/98559031956beb3d15cba96344d0c0c995c5de5d))
* a list and a menubar let go of the parts that have left them ([#166](https://github.com/kirana-style/primitives/pull/166)) ([604fb95](https://github.com/kirana-style/primitives/commit/604fb951b2feed4a96406bf43295bc03c657a6e2))
* a menubar is one stop for tab from the start ([#157](https://github.com/kirana-style/primitives/pull/157)) ([0c3c3f3](https://github.com/kirana-style/primitives/commit/0c3c3f3da7cbf3163335608a795b24cb1a89b8a6))
* a scroll area measures again when a picture in it loads ([#156](https://github.com/kirana-style/primitives/pull/156)) ([e01b3c1](https://github.com/kirana-style/primitives/commit/e01b3c1e8153a6e9bc237d6b95c5df6230bdc946))
* a toast's and a drawer's swipe variables are 0px at rest ([#155](https://github.com/kirana-style/primitives/pull/155)) ([d904a9a](https://github.com/kirana-style/primitives/commit/d904a9a80d8f62c6e3868691cf08543ebbe478c8))
* a toolbar and a toggle group are one stop for tab from the start ([#160](https://github.com/kirana-style/primitives/pull/160)) ([2eb3a7f](https://github.com/kirana-style/primitives/commit/2eb3a7f01ae7514d0b20acae099663dbcb10aa7c))
* an align offset counts from the end for a popup aligned to its end ([#163](https://github.com/kirana-style/primitives/pull/163)) ([493bcf6](https://github.com/kirana-style/primitives/commit/493bcf60934da62b279e1a45140cf8f5b4e18b9e))
* angular says when a dialog is given a drawer's inputs ([#165](https://github.com/kirana-style/primitives/pull/165)) ([019a8a0](https://github.com/kirana-style/primitives/commit/019a8a08f40fdd2f32ecd6243395a4b4205c0ca5))
* angular's combobox and select are typed by their items ([#161](https://github.com/kirana-style/primitives/pull/161)) ([885c4ca](https://github.com/kirana-style/primitives/commit/885c4ca9d91cae497cb141d06cc1584bccd5be58))
* angular's drawer, context menu and autocomplete can be hosted ([#153](https://github.com/kirana-style/primitives/pull/153)) ([cf07586](https://github.com/kirana-style/primitives/commit/cf07586bd54429844e863cba0da18a8aa17bfd31))
* what comes and goes takes its state as it is when it starts ([#154](https://github.com/kirana-style/primitives/pull/154)) ([6c6dd39](https://github.com/kirana-style/primitives/commit/6c6dd39ae18a2f1cdea1344f71573e26f851a49d))


### Documentation

* each package has its page on npm, and the readme is current ([#164](https://github.com/kirana-style/primitives/pull/164)) ([3c73beb](https://github.com/kirana-style/primitives/commit/3c73beb399199d9482155546eb973772e37c660a))

## [0.4.5](https://github.com/kirana-style/primitives/compare/v0.4.4...v0.4.5) (2026-12-14)


### Features

* a combobox and an autocomplete open from code, through actionsRef ([#149](https://github.com/kirana-style/primitives/pull/149)) ([f2b9467](https://github.com/kirana-style/primitives/commit/f2b94670b5bebe4d4f90cca8f67a9ee5a61ad923))
* a field and a form are checked from code, through actionsRef ([#148](https://github.com/kirana-style/primitives/pull/148)) ([0eebf2a](https://github.com/kirana-style/primitives/commit/0eebf2a486934ebfee8ebf472f080ca155b3c518))
* a menu and a context menu open from code, through actionsRef ([#145](https://github.com/kirana-style/primitives/pull/145)) ([37327c8](https://github.com/kirana-style/primitives/commit/37327c822c26da743fcf215ba5b3ed48c7cfd71a))
* a navigation menu opens an item from code, through actionsRef ([#147](https://github.com/kirana-style/primitives/pull/147)) ([efd2a54](https://github.com/kirana-style/primitives/commit/efd2a5492f546d22364760f02b4b8efa553c276c))
* a popover opens and closes from code, through actionsRef ([#144](https://github.com/kirana-style/primitives/pull/144)) ([efc07f3](https://github.com/kirana-style/primitives/commit/efc07f3ac6dfaa83ec2a2863f72df041f4f09513))
* a sortable list names its handles and says how to move an item ([#142](https://github.com/kirana-style/primitives/pull/142)) ([d8fb9a3](https://github.com/kirana-style/primitives/commit/d8fb9a307cc2541588774e8e55e3ead691c3b82d))
* a tooltip and a hover card open from code, through actionsRef ([#146](https://github.com/kirana-style/primitives/pull/146)) ([ba0d653](https://github.com/kirana-style/primitives/commit/ba0d653b11fb45d932eeac8ee421390a3aa76ebc))
* an agent reads which choices of a list cannot be chosen ([#139](https://github.com/kirana-style/primitives/pull/139)) ([7edb93b](https://github.com/kirana-style/primitives/commit/7edb93b5d72d63bc8b0429f7d9da50155b6d41c8))
* an autocomplete tells and takes the highlighted suggestion ([#141](https://github.com/kirana-style/primitives/pull/141)) ([18c7280](https://github.com/kirana-style/primitives/commit/18c728026221787b8bd0a04ec43c90eda3672296))
* the agent bridge reports a suggestion and an undo, and stops them ([#140](https://github.com/kirana-style/primitives/pull/140)) ([652ce75](https://github.com/kirana-style/primitives/commit/652ce75f6ec04282080f50ab4da4422336c5e18b))


### Bug fixes

* a list an agent opens to choose from closes when the step fails ([#137](https://github.com/kirana-style/primitives/pull/137)) ([56b8531](https://github.com/kirana-style/primitives/commit/56b85317ae2b950544f0982d65935802ed2fd3e1))
* a mouse drag draws no keyboard ring on a handle or a thumb ([#138](https://github.com/kirana-style/primitives/pull/138)) ([eedc9c3](https://github.com/kirana-style/primitives/commit/eedc9c361ec53e6c5e548e64cb14c0da632c934c))
* a tooltip or hover card you open stays until the pointer has come ([#150](https://github.com/kirana-style/primitives/pull/150)) ([4146401](https://github.com/kirana-style/primitives/commit/41464019ad35566da0c33fa257c1d5014aee1f6b))
* an agent's failed undo names the control by its label, not its ref ([#151](https://github.com/kirana-style/primitives/pull/151)) ([17e611c](https://github.com/kirana-style/primitives/commit/17e611cb9b48f8bf8b02956c5bfcd060cca81a97))
* an agent's step on a secret field is judged on what it holds ([#135](https://github.com/kirana-style/primitives/pull/135)) ([07bb039](https://github.com/kirana-style/primitives/commit/07bb0392118c78fbcea011784d2a0c438717af47))


### Documentation

* llms.txt lists the authoring services, and what a design draws ([#143](https://github.com/kirana-style/primitives/pull/143)) ([bc287e1](https://github.com/kirana-style/primitives/commit/bc287e14d5e4194d7676be40290be1b4510f0436))
* llms.txt says what each authoring service takes and gives ([#152](https://github.com/kirana-style/primitives/pull/152)) ([250111e](https://github.com/kirana-style/primitives/commit/250111ea404aad792255384057787ce3fbf35e5d))

## [0.4.4](https://github.com/kirana-style/primitives/compare/v0.4.3...v0.4.4) (2026-12-11)


### Features

* a calendar names its weekdays in two letters, as shadcn/ui does ([#125](https://github.com/kirana-style/primitives/pull/125)) ([c1176cb](https://github.com/kirana-style/primitives/commit/c1176cb7d013bc589694df085bc6003670e8dc45))
* a carousel says whether it can go back or on, looping included ([#126](https://github.com/kirana-style/primitives/pull/126)) ([d9b571b](https://github.com/kirana-style/primitives/commit/d9b571b76de4e1bdc6c2a8c67e45c82eec5218e2))
* a data grid moved cell by cell, its rows chosen and sorted ([#124](https://github.com/kirana-style/primitives/pull/124)) ([46cda43](https://github.com/kirana-style/primitives/commit/46cda43a8215a8d287ccf0ef4bc27bb952de2746))
* a month picker, the months in a grid to choose one or a range ([#129](https://github.com/kirana-style/primitives/pull/129)) ([1fba8c3](https://github.com/kirana-style/primitives/commit/1fba8c33e3ea065a743e6d58396fcd5a891bfa21))
* a segmented control, one choice of a few with a sliding indicator ([#122](https://github.com/kirana-style/primitives/pull/122)) ([963b20d](https://github.com/kirana-style/primitives/commit/963b20d85debe0aa17ed0535c301e950f9d3c378))
* a sortable list, its items reordered by dragging or by keys ([#123](https://github.com/kirana-style/primitives/pull/123)) ([836b6cc](https://github.com/kirana-style/primitives/commit/836b6ccbb83507de016317946ff2801a915229bf))
* a trigger menu, the @ and / list a text field opens at its caret ([#128](https://github.com/kirana-style/primitives/pull/128)) ([120901c](https://github.com/kirana-style/primitives/commit/120901cce75f9bebcc832eb56d5fdb1b5064361e))
* a year picker, a page of years in a grid to choose one or a range ([#130](https://github.com/kirana-style/primitives/pull/130)) ([f892ded](https://github.com/kirana-style/primitives/commit/f892ded083419e272917505056dfd3b333eab5a6))
* an actionsRef handle reads its component's state and follows it ([#127](https://github.com/kirana-style/primitives/pull/127)) ([4e4df3d](https://github.com/kirana-style/primitives/commit/4e4df3de3db55046d0085c3e67b4b945817e68ac))
* an agent's steps can go on past one that fails ([#132](https://github.com/kirana-style/primitives/pull/132)) ([2ff0539](https://github.com/kirana-style/primitives/commit/2ff053993d6b45290f98f85b96a8602fcbee773d))
* change callbacks name their reasons, in their types and as data ([#131](https://github.com/kirana-style/primitives/pull/131)) ([0bc5cd8](https://github.com/kirana-style/primitives/commit/0bc5cd8adfce127fe26a33a1fc01b8546acbcc86))
* combobox tells and takes the highlighted item, as command does ([#115](https://github.com/kirana-style/primitives/pull/115)) ([cf79b41](https://github.com/kirana-style/primitives/commit/cf79b4171af67b9d4aee5f2e9943985c03847dba))
* navigation menu keeps the pointer's way from a trigger to its popup ([#116](https://github.com/kirana-style/primitives/pull/116)) ([ac23b6f](https://github.com/kirana-style/primitives/commit/ac23b6fc62e6b48b534477b256ed1a499b4db884))
* the agent bridge reports each tool call and can stop it ([#120](https://github.com/kirana-style/primitives/pull/120)) ([e992709](https://github.com/kirana-style/primitives/commit/e9927092a7929128cd71d356169c16a664c764d6))
* the agent bridge's tools take a prefix and can be chosen ([#121](https://github.com/kirana-style/primitives/pull/121)) ([ddd294b](https://github.com/kirana-style/primitives/commit/ddd294b931d33c46526ab5695d4c08a67c5dd54f))


### Bug fixes

* an agent never reads a secret through a name that points into it ([#118](https://github.com/kirana-style/primitives/pull/118)) ([bdeab83](https://github.com/kirana-style/primitives/commit/bdeab83fa116fdee2ec2618d3dc3c43868dae39c))
* an agent's step that cannot take effect fails, never said done ([#119](https://github.com/kirana-style/primitives/pull/119)) ([090e587](https://github.com/kirana-style/primitives/commit/090e587d994c1e5f5174f151f92aa59a7b4da3fc))
* an agent's undo tells the policy which change it takes back ([#111](https://github.com/kirana-style/primitives/pull/111)) ([d3b4a6d](https://github.com/kirana-style/primitives/commit/d3b4a6d413a9590992354a10ebb01686634a2974))
* every component's change callbacks name their reasons ([#133](https://github.com/kirana-style/primitives/pull/133)) ([3d4b808](https://github.com/kirana-style/primitives/commit/3d4b808058522aa4a9f0caa2099e7994eeed5c88))
* navigation menu's popup stays open under the pointer and resizes ([#114](https://github.com/kirana-style/primitives/pull/114)) ([9889ebe](https://github.com/kirana-style/primitives/commit/9889ebe0db105f3658776cdba7557c7f4f757f3b))


### Dependencies

* bump the minor-and-patch group with 15 updates ([#117](https://github.com/kirana-style/primitives/pull/117)) ([b9c42be](https://github.com/kirana-style/primitives/commit/b9c42bef1a8ca5d67b3c9cccff49f91d245b3b46))
* vite+ 1.10.0 ([#134](https://github.com/kirana-style/primitives/pull/134)) ([92ded6a](https://github.com/kirana-style/primitives/commit/92ded6a62da0a5ea80bb81056488ffb6608f0c45))
* vite+ 1.9.0 ([#113](https://github.com/kirana-style/primitives/pull/113)) ([4b0f517](https://github.com/kirana-style/primitives/commit/4b0f517644b03eaf8371721583fbc00f34540b3b))

## [0.4.3](https://github.com/kirana-style/primitives/compare/v0.4.2...v0.4.3) (2026-12-02)


### Features

* a carousel takes its count, so a server draws its counter ([#105](https://github.com/kirana-style/primitives/pull/105)) ([07f9350](https://github.com/kirana-style/primitives/commit/07f9350ee3b9c1b7690e7ee1c832e53e8f6e11ce))
* a message scroller says what is in view; its jumps take options ([#106](https://github.com/kirana-style/primitives/pull/106)) ([bdf5ceb](https://github.com/kirana-style/primitives/commit/bdf5cebcd4df1fc39a6baed2de6b6b01614dd17e))


### Bug fixes

* a carousel steps slides snapped at the centre or the end ([#104](https://github.com/kirana-style/primitives/pull/104)) ([4f398be](https://github.com/kirana-style/primitives/commit/4f398be7783921244cf9b36550aa8abec28cea20))
* a controlled solid part draws its new value in the same frame ([#108](https://github.com/kirana-style/primitives/pull/108)) ([1db81ff](https://github.com/kirana-style/primitives/commit/1db81ff20215263c8cb63672408232d3f8d425ef))
* parts run a svelte attachment and a react ref's cleanup ([#107](https://github.com/kirana-style/primitives/pull/107)) ([86cd2d2](https://github.com/kirana-style/primitives/commit/86cd2d2fd5de15266c1e1d883d6f61e15fcc6055))
* solid parts read the prop that names their item without a warning ([#109](https://github.com/kirana-style/primitives/pull/109)) ([263b86d](https://github.com/kirana-style/primitives/commit/263b86d74f2d54008f87ffbc33d654da49c53751))


### Documentation

* how vue reaches a part's element, and what svelte's snippets get ([#103](https://github.com/kirana-style/primitives/pull/103)) ([c15660f](https://github.com/kirana-style/primitives/commit/c15660f35b10ae7578b5bc48fc41ec485ef51df8))


### Dependencies

* bump @analogjs/vite-plugin-angular from 2.9.7 to 3.0.0 ([#102](https://github.com/kirana-style/primitives/pull/102)) ([cc0523d](https://github.com/kirana-style/primitives/commit/cc0523d53c9ce75dc511ed243290dc9e9726649b))
* bump the minor-and-patch group with 11 updates ([#101](https://github.com/kirana-style/primitives/pull/101)) ([9a3625b](https://github.com/kirana-style/primitives/commit/9a3625bcfd450fd061fcfec770b21580877816c5))

## [0.4.2](https://github.com/kirana-style/primitives/compare/v0.4.1...v0.4.2) (2026-12-01)


### Features

* a carousel plays by itself and drags with a mouse ([#89](https://github.com/kirana-style/primitives/pull/89)) ([b5cd198](https://github.com/kirana-style/primitives/commit/b5cd198126db27f23474fe87054572d8dde9a9b7))
* a command item hears its own select; the highlight can be held ([#85](https://github.com/kirana-style/primitives/pull/85)) ([2935d36](https://github.com/kirana-style/primitives/commit/2935d36a93d8f6bd7ed38e533e6e8f5829f858dc))
* a message scroller anchors turns and scrolls to a message ([#90](https://github.com/kirana-style/primitives/pull/90)) ([6efe1bf](https://github.com/kirana-style/primitives/commit/6efe1bfe783203c9cf99a6d1a0e64d01295f0035))
* a toast says where it goes, and is swiped or flicked several ways ([#84](https://github.com/kirana-style/primitives/pull/84)) ([16128f6](https://github.com/kirana-style/primitives/commit/16128f6df54599dca7f6e13dd8aab84ca3928f53))
* resizable panels take pixel sizes, a layout by id, and collapse ([#87](https://github.com/kirana-style/primitives/pull/87)) ([1be8864](https://github.com/kirana-style/primitives/commit/1be8864550242e27e4471e0793cb02560ad30efa))


### Bug fixes

* a calendar custom element takes its calendar system as a property ([#93](https://github.com/kirana-style/primitives/pull/93)) ([9084752](https://github.com/kirana-style/primitives/commit/908475291e43b976e8bdd63766bfe03123297339))
* a disabled toolbar group disables its controls, and links say it ([#98](https://github.com/kirana-style/primitives/pull/98)) ([63237cf](https://github.com/kirana-style/primitives/commit/63237cf68ab9fff47dd936c855d9b46ba18f77e2))
* a group's toggle can refuse a press; one with no value is its own ([#96](https://github.com/kirana-style/primitives/pull/96)) ([8372cdd](https://github.com/kirana-style/primitives/commit/8372cddf56fe6a28423c7183898f7172afb73264))
* a part's disabled takes every value its element's disabled takes ([#83](https://github.com/kirana-style/primitives/pull/83)) ([7ea60b1](https://github.com/kirana-style/primitives/commit/7ea60b1c60a3b8208b14655bf7c6a4dbba2eb0af))
* a rating's items keep their own data-filled inside a field ([#92](https://github.com/kirana-style/primitives/pull/92)) ([9191e5b](https://github.com/kirana-style/primitives/commit/9191e5b1f9257ce6f6f1b8b9318ea6ed336536b7))
* a tags input keeps a paste whole when addOnPaste is false ([#94](https://github.com/kirana-style/primitives/pull/94)) ([0313a34](https://github.com/kirana-style/primitives/commit/0313a346f1fa43e9dcc0dd4708288729389ca998))
* letters typed quickly stay one word when the page is slow to draw ([#88](https://github.com/kirana-style/primitives/pull/88)) ([33cd351](https://github.com/kirana-style/primitives/commit/33cd35170e40524650713a5f527291e5775124d8))
* message scroller item values and button directions follow changes ([#95](https://github.com/kirana-style/primitives/pull/95)) ([46c5d69](https://github.com/kirana-style/primitives/commit/46c5d69dbff38171349279075ad7d7eb4c5f959f))
* the vocabulary names every state a part writes, and no other ([#97](https://github.com/kirana-style/primitives/pull/97)) ([5545c4d](https://github.com/kirana-style/primitives/commit/5545c4d0c354dd127bf607418f41c64260dd27b2))


### Documentation

* the library's name is kirana primitives ([#99](https://github.com/kirana-style/primitives/pull/99)) ([3474810](https://github.com/kirana-style/primitives/commit/34748109186f8abf30e582041aacbd69ecfcd82c))
* the reference says which callbacks can be refused ([#91](https://github.com/kirana-style/primitives/pull/91)) ([3bc899f](https://github.com/kirana-style/primitives/commit/3bc899f4372aba0764aef216395d2246dd3ea1fc))
* what faults() always allows, and which angular parts give state() ([#82](https://github.com/kirana-style/primitives/pull/82)) ([b50ac17](https://github.com/kirana-style/primitives/commit/b50ac17f2c3a1e8f5c66e478a25a713fea5f739b))

## [0.4.1](https://github.com/kirana-style/primitives/compare/v0.4.0...v0.4.1) (2026-11-25)


### Bug fixes

* a file upload works from its trigger alone, and what the first consumers found ([#79](https://github.com/kirana-style/primitives/pull/79)) ([7c8c4ab](https://github.com/kirana-style/primitives/commit/7c8c4abe280ce9fcb0f9b2e9c649b6660efe40fa))
* an input keeps its caller's id, progress writes its value, and a toggle is read once ([#81](https://github.com/kirana-style/primitives/pull/81)) ([1f08821](https://github.com/kirana-style/primitives/commit/1f088213c22644adf59df2943b4d414e2e8eea4e))

## [0.4.0](https://github.com/kirana-style/primitives/compare/v0.3.0...v0.4.0) (2026-11-25)


### ⚠ BREAKING CHANGES

* **solid:** the solid adapter on solid 2 ([#70](https://github.com/kirana-style/primitives/pull/70))
* a button drawn as a link stays a link: no button role, no keys ([#68](https://github.com/kirana-style/primitives/pull/68))
* an element keeps its own attributes and text where a part has none ([#63](https://github.com/kirana-style/primitives/pull/63))
* calendar copies drawn as chosen, and required to keep a day ([#62](https://github.com/kirana-style/primitives/pull/62))

### Features

* a primitive's element on svelte, optional item values, and hostInputs' rules ([#60](https://github.com/kirana-style/primitives/pull/60)) ([df5286e](https://github.com/kirana-style/primitives/commit/df5286e37b9ae40d9cbee3c0163539e9a23a3e72))
* base ui's prop names and the states it writes, on one ci build ([#78](https://github.com/kirana-style/primitives/pull/78)) ([a6c6020](https://github.com/kirana-style/primitives/commit/a6c6020ffa4a2dc2be505e6d69227354d25f534e))
* calendar copies drawn as chosen, and required to keep a day ([#62](https://github.com/kirana-style/primitives/pull/62)) ([da040c8](https://github.com/kirana-style/primitives/commit/da040c8562d4cd3ee9e05625941a2413e7d26b0f))
* **solid:** the solid adapter on solid 2 ([#70](https://github.com/kirana-style/primitives/pull/70)) ([fa80536](https://github.com/kirana-style/primitives/commit/fa80536e2fac79b7f3c49e7a3da1909fc9a8521c))
* ten components, and the agent bridge reads the kinds it lacked ([#74](https://github.com/kirana-style/primitives/pull/74)) ([7c9553c](https://github.com/kirana-style/primitives/commit/7c9553ccb8e2c4d1e765c9cdefb24ef152dd4722))
* the agent bridge says who changed what, and takes back by source ([#73](https://github.com/kirana-style/primitives/pull/73)) ([29533a8](https://github.com/kirana-style/primitives/commit/29533a887691449bdb059d8a99ee2c0a6c29a636))
* the gaps in the date, combobox, field and popup components ([#77](https://github.com/kirana-style/primitives/pull/77)) ([417014e](https://github.com/kirana-style/primitives/commit/417014efd0c30ba8cbaa91a5b2aa8d7f4eace16b))


### Bug fixes

* a button drawn as a link stays a link: no button role, no keys ([#68](https://github.com/kirana-style/primitives/pull/68)) ([3341659](https://github.com/kirana-style/primitives/commit/3341659199f30d09f80db749999f01bedcb12d3b))
* a calendar keeps its days, and focus, when its caller holds the value ([#58](https://github.com/kirana-style/primitives/pull/58)) ([50354ce](https://github.com/kirana-style/primitives/commit/50354cef64ea1b3e743cd2dd4d867f9a15e8a116))
* a hover popup unmounted while open no longer skips the next one's wait ([#59](https://github.com/kirana-style/primitives/pull/59)) ([b3eb8e5](https://github.com/kirana-style/primitives/commit/b3eb8e5fe407f683813afac6fabd44b2b3641b97))
* a part writes type="button" only on a button, and a caller's type wins ([#61](https://github.com/kirana-style/primitives/pull/61)) ([8598a75](https://github.com/kirana-style/primitives/commit/8598a75bab4bf3d97079ac3f0dd49d7e77014d96))
* a popup closes in a document with no web animations, as in jsdom ([#66](https://github.com/kirana-style/primitives/pull/66)) ([ca4e888](https://github.com/kirana-style/primitives/commit/ca4e8889dc579d75632f5a55c94b13fff2c21562))
* a select's list opened over its trigger holds the page's scroll ([#67](https://github.com/kirana-style/primitives/pull/67)) ([4277f61](https://github.com/kirana-style/primitives/commit/4277f61c0d50fe4f3f8d8f7a447e5410c3d53af4))
* an element keeps its own attributes and text where a part has none ([#63](https://github.com/kirana-style/primitives/pull/63)) ([73367e0](https://github.com/kirana-style/primitives/commit/73367e0bfe564ea02561281e88974cd07d5dbc51))
* the agent bridge and the names it reads, as a consumer found them ([#72](https://github.com/kirana-style/primitives/pull/72)) ([8dc7537](https://github.com/kirana-style/primitives/commit/8dc7537cefdf77628fea4ce50e63994d7756b8e2))
* the check after a release waits for each package's file ([#69](https://github.com/kirana-style/primitives/pull/69)) ([d274248](https://github.com/kirana-style/primitives/commit/d274248c7f09471ebd83a878434777953a90ccd3))


### Documentation

* the changelog in every package, and what the reference left out ([#57](https://github.com/kirana-style/primitives/pull/57)) ([c00cf0b](https://github.com/kirana-style/primitives/commit/c00cf0b22bb818dc11503e1d801d6cdd620c85e9))


### Dependencies

* bump the minor-and-patch group with 15 updates ([#76](https://github.com/kirana-style/primitives/pull/76)) ([77913b0](https://github.com/kirana-style/primitives/commit/77913b0aee5f2f477fd49917f061e0babd2f2b3b))

## [0.3.0](https://github.com/kirana-style/primitives/compare/v0.2.0...v0.3.0) (2026-11-20)


### ⚠ BREAKING CHANGES

* calendar modes, a design system's composition, and fixes from the port ([#56](https://github.com/kirana-style/primitives/pull/56))
* calendar modes, a design system's composition, and fixes from the port ([#55](https://github.com/kirana-style/primitives/pull/55))
* **angular:** the prefix is `kp`, so that a design system's own `kui…` names never meet the primitives': selectors and inputs `kui…` are `kp…` (`[kpDialog]`, `kpId`, `exportAs: "kpDialog"`), classes `Kui…` are `Kp…` (`KpDialog`), and tokens `KUI_…` are `KP_…` (`KP_FIELD`, `KP_DIRECTION`).
* **angular:** a calendar's `monthChanged` emits `{ month, details }` instead of the month alone: read `event.month`.
* an `id` given to `RadioGroup.Item` (`kpId` on Angular) goes on the item's native radio, where a `<label for>` finds it, instead of on the item's element.
* a command highlights the first item shown from the start, and again as the text changes: set `autoHighlight` to `false` for no highlight until a key or the pointer moves it.
* a placed popup leaves with its anchor once the anchor is scrolled out of view, instead of staying in view: set `sticky` on the `Positioner` to keep it there.

### Features

* calendar modes, a design system's composition, and fixes from the port ([#55](https://github.com/kirana-style/primitives/pull/55)) ([e2afd38](https://github.com/kirana-style/primitives/commit/e2afd38d6d024499cc28bdf4fe8a6aee4ae1dbd7))
* calendar modes, a design system's composition, and fixes from the port ([#56](https://github.com/kirana-style/primitives/pull/56)) ([bb560d7](https://github.com/kirana-style/primitives/commit/bb560d7dc182a82211f9e8fbb6754f3577c04d61))
* the parts and props base ui has and the primitives lacked ([#53](https://github.com/kirana-style/primitives/pull/53)) ([3d90131](https://github.com/kirana-style/primitives/commit/3d901312b5cd81555e7c278e5424e4dfc83b90cc))


### Dependencies

* bump the minor-and-patch group with 9 updates ([#51](https://github.com/kirana-style/primitives/pull/51)) ([43e1727](https://github.com/kirana-style/primitives/commit/43e17270b52f80479ef5fa869ef8a02813d04f19))

## [0.2.0](https://github.com/kirana-style/primitives/compare/v0.1.1...v0.2.0) (2026-11-18)


### ⚠ BREAKING CHANGES

* typed parts, composition, positioning and a complete llms.txt ([#49](https://github.com/kirana-style/primitives/pull/49))

### Features

* typed parts, composition, positioning and a complete llms.txt ([#49](https://github.com/kirana-style/primitives/pull/49)) ([25665bd](https://github.com/kirana-style/primitives/commit/25665bd197f0269386f15dc1231a0630475f5200))

## [0.1.1](https://github.com/kirana-style/primitives/compare/v0.1.0...v0.1.1) (2026-11-16)


### Features

* a select over its trigger, thumbs that stay inside, a toast's content part ([#40](https://github.com/kirana-style/primitives/pull/40)) ([885298b](https://github.com/kirana-style/primitives/commit/885298bff7a6ad46ffe66bb91d7b728a4d37ad53))
* a testing kit, a skill for agents, and a status for empty lists ([#44](https://github.com/kirana-style/primitives/pull/44)) ([87f2161](https://github.com/kirana-style/primitives/commit/87f216124b6ecad021264f6d765c61055be7fa8f))
* a typed date field, and what made each change ([#38](https://github.com/kirana-style/primitives/pull/38)) ([c9da2b2](https://github.com/kirana-style/primitives/commit/c9da2b2f6071650d3a82f2d3a2052911012cf9de))
* add 43 of the 48 components as custom elements, each compared with react ([#47](https://github.com/kirana-style/primitives/pull/47)) ([60b24e9](https://github.com/kirana-style/primitives/commit/60b24e998a0b40440a75701d0dfa2d9b8c48a758))
* an agent bridge, a portal container, snap lengths, and the first custom elements ([#45](https://github.com/kirana-style/primitives/pull/45)) ([9c31835](https://github.com/kirana-style/primitives/commit/9c3183524db9b5507e2709367545f1be0060ca25))
* an authoring api, llms.txt, groups in the combobox, text a server draws ([#43](https://github.com/kirana-style/primitives/pull/43)) ([d5aa530](https://github.com/kirana-style/primitives/commit/d5aa530aae5cd424c092613886b466e5be00f6d2))
* calendar on five adapters ([#37](https://github.com/kirana-style/primitives/pull/37)) ([ce061ba](https://github.com/kirana-style/primitives/commit/ce061ba3378667c14eb144e7efeb4f7a496540e1))
* combobox and listbox on five adapters, and the menu's open rows ([#27](https://github.com/kirana-style/primitives/pull/27)) ([4dbf850](https://github.com/kirana-style/primitives/commit/4dbf850a36cba5a46acf41ad90c59891d428ee98))
* context menu and menubar on five adapters ([#26](https://github.com/kirana-style/primitives/pull/26)) ([cb600d0](https://github.com/kirana-style/primitives/commit/cb600d01981b91e139251f777884da5b1eff51c0))
* custom elements that draw the same page, released; undo for the agent bridge ([#46](https://github.com/kirana-style/primitives/pull/46)) ([e91b73e](https://github.com/kirana-style/primitives/commit/e91b73ebe0535e0eee66cf872bfcf02e1d2f70f7))
* drawer and message scroller on five adapters ([#35](https://github.com/kirana-style/primitives/pull/35)) ([2d7915a](https://github.com/kirana-style/primitives/commit/2d7915ac436e321def8395c396cfd15aba4adbef))
* every component as a custom element, with lists drawn from a template ([#48](https://github.com/kirana-style/primitives/pull/48)) ([4cdd653](https://github.com/kirana-style/primitives/commit/4cdd653452cb648ee8706df0f0a6c5c0d033f6dc))
* form controls follow their form's reset, fieldset and form attribute ([#21](https://github.com/kirana-style/primitives/pull/21)) ([0b67501](https://github.com/kirana-style/primitives/commit/0b67501677c404f9dde69d8decc76e3126ff24de))
* input, label and command; a trigger's own delays; toaster.promise ([#39](https://github.com/kirana-style/primitives/pull/39)) ([abd5bfb](https://github.com/kirana-style/primitives/commit/abd5bfbaa47b2fb58bcaa9dcbef40d3edb12e41b))
* list navigation as a service, and the menu on five adapters ([#25](https://github.com/kirana-style/primitives/pull/25)) ([260c06b](https://github.com/kirana-style/primitives/commit/260c06b8e3cf74cf96eabe47bca24d8d5b586c48))
* navigation menu on five adapters ([#30](https://github.com/kirana-style/primitives/pull/30)) ([715844b](https://github.com/kirana-style/primitives/commit/715844bf36dac933ac5ad80e3449208e96db2284))
* number field, autocomplete, the select's scroll arrows, the drawer's nested names ([#41](https://github.com/kirana-style/primitives/pull/41)) ([71645d3](https://github.com/kirana-style/primitives/commit/71645d3bd89cf74b3b97e174d67576824ae2d7c6))
* one popup layer under dialog, popover, tooltip, hover card and select ([#24](https://github.com/kirana-style/primitives/pull/24)) ([2808998](https://github.com/kirana-style/primitives/commit/2808998de1589b6f534339c5f8b3b98f956861b5))
* one-time code input and resizable panels on five adapters ([#33](https://github.com/kirana-style/primitives/pull/33)) ([4c08657](https://github.com/kirana-style/primitives/commit/4c08657f853f523b9e95e781bb1a04ffc0069ac7))
* pagination, date picker, and groups in the select ([#42](https://github.com/kirana-style/primitives/pull/42)) ([d6a3e21](https://github.com/kirana-style/primitives/commit/d6a3e21768f0950353134856433704fa04918fbe))
* several values in a combobox, and a list that carries only what it uses ([#32](https://github.com/kirana-style/primitives/pull/32)) ([06c4a93](https://github.com/kirana-style/primitives/commit/06c4a9348c6e322331de7fc58b56ec3792e6ccab))
* snap points for the drawer ([#36](https://github.com/kirana-style/primitives/pull/36)) ([2e8e3a8](https://github.com/kirana-style/primitives/commit/2e8e3a82b2a480a5158c63f19a00e9b3fbb0cee2))
* toast, carousel, qr code and a text area that sizes itself ([#34](https://github.com/kirana-style/primitives/pull/34)) ([569f2c1](https://github.com/kirana-style/primitives/commit/569f2c1ae789228dd8756d7c6a63b918205fc2cf))
* toggle group, toolbar and scroll area on five adapters ([#29](https://github.com/kirana-style/primitives/pull/29)) ([79ca74d](https://github.com/kirana-style/primitives/commit/79ca74d66320d1960a78fd07d7285f8858cea773))
* virtualized lists, a command palette, and the combobox's and listbox's open rows ([#31](https://github.com/kirana-style/primitives/pull/31)) ([61c5a9a](https://github.com/kirana-style/primitives/commit/61c5a9af2b27c1957ee6ffb1627c26411bc4df48))


### Bug fixes

* react in strict mode, layers closing in any order, a row's hidden text ([#23](https://github.com/kirana-style/primitives/pull/23)) ([2d64afc](https://github.com/kirana-style/primitives/commit/2d64afc7005b863451fcf5f127595267a5f67fd7))

## 0.1.0 (2026-11-12)


### Features

* angular renders on a server and hydrates ([#12](https://github.com/kirana-style/primitives/pull/12)) ([3c02baa](https://github.com/kirana-style/primitives/commit/3c02baa76ad1095946e4510019211c4246ffd47f))
* button, toggle, separator, progress, meter, avatar and alert dialog ([#6](https://github.com/kirana-style/primitives/pull/6)) ([6abc0bf](https://github.com/kirana-style/primitives/commit/6abc0bfe11a228d9de01ce75c22ff696935075d6))
* checkbox, switch and radio group on all five adapters ([#3](https://github.com/kirana-style/primitives/pull/3)) ([ca53b65](https://github.com/kirana-style/primitives/commit/ca53b651091d1420084b9c20a547a65ec33cc31f))
* checkbox, switch, radio group, select and slider inside a field ([#9](https://github.com/kirana-style/primitives/pull/9)) ([60a3f8c](https://github.com/kirana-style/primitives/commit/60a3f8cf58daefa809dcf1f40550fb08a1b94b24))
* direction provider on all five adapters ([#10](https://github.com/kirana-style/primitives/pull/10)) ([6abf092](https://github.com/kirana-style/primitives/commit/6abf092b775110cdefb65c724ab7c7a940198be7))
* field, fieldset and form on all five adapters ([#8](https://github.com/kirana-style/primitives/pull/8)) ([5b7b17e](https://github.com/kirana-style/primitives/commit/5b7b17ee78faacc55f663ad3ea2630078fcc85ee))
* generated ids and an open popup across a server and a client ([#13](https://github.com/kirana-style/primitives/pull/13)) ([10ae52e](https://github.com/kirana-style/primitives/commit/10ae52ebf0cd13cd7c11d7bddef3bf60f52d2664))
* slider on all five adapters ([#7](https://github.com/kirana-style/primitives/pull/7)) ([4e1b61e](https://github.com/kirana-style/primitives/commit/4e1b61e9adf71b35d0e9db14239d0fa82f4f1d15))
* tabs and accordion on all five adapters, and arrow keys as a service ([#4](https://github.com/kirana-style/primitives/pull/4)) ([30fbe99](https://github.com/kirana-style/primitives/commit/30fbe9916a082db3af6496705e661d7bbe2592aa))
* the architecture spike, one core on react, svelte and angular ([7aab4a9](https://github.com/kirana-style/primitives/commit/7aab4a9d27d95362e0dc7f9aaabd5c9045d65e97))
* the vocabulary package, and pages rendered on a server and hydrated ([#2](https://github.com/kirana-style/primitives/pull/2)) ([f7110a3](https://github.com/kirana-style/primitives/commit/f7110a3ed38a193be68586de6ac42f6c9ae005ae))
* tooltip and hover card on all five adapters ([#5](https://github.com/kirana-style/primitives/pull/5)) ([e2315c7](https://github.com/kirana-style/primitives/commit/e2315c73631fb99d117e99ff28a23b3e9c49c49a))
* vue and solid adapters, composition, and firefox and webkit in conformance ([#1](https://github.com/kirana-style/primitives/pull/1)) ([84e10c7](https://github.com/kirana-style/primitives/commit/84e10c73e209db05c9b607455af9227a2cd69466))


### Bug fixes

* a positioned popup keeps its trigger's reading direction ([#11](https://github.com/kirana-style/primitives/pull/11)) ([1779a98](https://github.com/kirana-style/primitives/commit/1779a980bc7a355b0c77ad60bde5e9e25053f5e7))
* rehearse the release at the version the tarballs carry ([#19](https://github.com/kirana-style/primitives/pull/19)) ([ce2f2c3](https://github.com/kirana-style/primitives/commit/ce2f2c3db04a6af2d895e161376da030470842ed))
