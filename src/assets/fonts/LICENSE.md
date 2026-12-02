# Font licences

The fonts in this folder are byte-identical copies of the WOFF2 files that
Google Fonts serves, self-hosted so the site makes no request to Google. They
are licensed under the
[SIL Open Font License, Version 1.1](https://openfontlicense.org/open-font-license-official-text/)
(OFL 1.1). Each file also carries its copyright notice and licence URL in its
`name` table.

| File                        | Font                                    | Copyright                                                                                                                          | Source                                                                              |
| --------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `space-grotesk-latin.woff2` | Space Grotesk v22, Latin subset         | Copyright 2020 The Space Grotesk Project Authors ([floriankarsten/space-grotesk](https://github.com/floriankarsten/space-grotesk)) | `https://fonts.gstatic.com/s/spacegrotesk/v22/V8mDoQDjQSkFtoMM3T6r8E7mPbF4Cw.woff2` |
| `dm-mono-400-latin.woff2`   | DM Mono v16 Regular (400), Latin subset | Copyright 2020 The DM Mono Project Authors ([googlefonts/dm-mono](https://github.com/googlefonts/dm-mono))                         | `https://fonts.gstatic.com/s/dmmono/v16/aFTU7PB1QTsUX8KYthqQBA.woff2`               |

The `@font-face` rules for these files are in [`src/styles/fonts.css`](../../styles/fonts.css).

The full licence texts are next to the fonts: [`OFL-SpaceGrotesk.txt`](OFL-SpaceGrotesk.txt)
(from floriankarsten/space-grotesk) and [`OFL-DMMono.txt`](OFL-DMMono.txt) (from
google/fonts, `ofl/dmmono`).
