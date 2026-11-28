# Nov Pax promo: archival sources

All clips come from the Internet Archive. I checked each item's `licenseurl` field through `archive.org/metadata/<identifier>` before using it. Timestamps are in the source file; "video" is where the clip appears in `nov-pax-promo.mp4`.

| Clip | Item identifier | Source file used | Source timestamps | Video | Licence field |
|---|---|---|---|---|---|
| Night skyline (slowed 1.75×) | [`Designfo1956`](https://archive.org/details/Designfo1956): *Design for Dreaming* (1956, MPO Productions, Prelinger Archives) | `Designfo1956.mpeg` (original MPEG-2 upload) | 0:03.9 – 0:05.3 | 0:00.0 – 0:02.4 | `http://creativecommons.org/licenses/publicdomain/` |
| Dreamer asleep | `Designfo1956` | same | 0:05.6 – 0:08.1 | 0:02.4 – 0:04.8 | same |
| Finger on a push-button panel | `Designfo1956` | same | 3:39.5 – 3:42.5 | 0:15.9 – 0:18.3 | same |
| Fireworks | `Designfo1956` | same | 6:35.0 – 6:38.0 | 0:53.1 – 0:56.1 | same |
| Farmer tips his hat | [`TexasFar1952`](https://archive.org/details/TexasFar1952): *[Amateur film: Texas Farm Family]* (c. 1952, Prelinger Archives) | `TexasFar1952.mp4` (640×480; sharper than the MPEG-2, which is 368×480 anamorphic) | 9:29.0 – 9:32.0 | 0:08.1 – 0:09.9 | `http://creativecommons.org/licenses/publicdomain/` |
| Music: *Charleston (Fox Trot)*, Golden Gate Orchestra (1925, Edison Diamond Disc) | [`charleston1925`](https://archive.org/details/charleston1925) (78rpm collection) | `charleston1925.flac` | 0:00 – 0:51.8, then 232.9 – 242.4 (the record's ending) | 0:00 – 0:52.5, then 0:53.1 – 1:02.7 | `http://creativecommons.org/licenses/publicdomain/` |

Not used: Great 78 Project (`georgeblood`) items such as *Ory's Creole Trombone* (1922) and *Juzbo Jazz* (1918) carry no licence or rights field, so I picked a 78 that does.

Processing: films were deinterlaced, cropped from 4:3 to 16:9 and given light grain and gate weave in ffmpeg. The music has a muzak low-pass, a phaser and a tape-stop edit in the "perfectly normal" bit. All other sounds are synthesized.

Inspiration for the finale: the "perfectly normal" corporate fake-out that melts into a hand-lettered trip, then a "Return to normalcy" button. This comes from psychoscript.com, read as an archived copy because a network security filter blocks the live site.
