# Credits

Voidline's own code is in this repository. The 3D models and the crate picture in `assets/` are free assets released under
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (public domain), so they can be used, changed and shared,
also commercially, with no attribution required. We credit the authors anyway.

| File | What it is | Author and pack | Where it came from | Licence | Changes made |
|---|---|---|---|---|---|
| `assets/trooper.glb` | The animated body used by every suit and the training drone, with idle, walk, jog, sprint, crouch, crouch walk, prone crawl, aim and death moves | Quaternius, Universal Animation Library (free version) | [J-Ponzo/gltf-universal-animation-library](https://github.com/J-Ponzo/gltf-universal-animation-library), a glTF copy of the itch.io release | CC0 1.0 | Kept 10 of the animations, removed unchanged keyframes, packed as one .glb. Suit armour, helmets and colours are added in code. |
| `assets/rifle.glb` | The auto rifle | Quaternius, 50 Low Poly Guns ("Ultimate Guns") | [Touhid-HZ/shooter-asset-library](https://github.com/Touhid-HZ/shooter-asset-library) (CC0 repackaging, see its ATTRIBUTION.md) | CC0 1.0 | Repainted gunmetal in code, glowing strip added. |
| `assets/sniper.glb` | The sniper rifle | Quaternius, 50 Low Poly Guns ("Ultimate Guns") | same as above | CC0 1.0 | Repainted in code, glowing strip added. |
| `assets/arena.glb` | The arena's wall panels (plain and window), the column pillar and two small crates | Quaternius, Modular Sci-Fi MegaKit | [Touhid-HZ/shooter-asset-library](https://github.com/Touhid-HZ/shooter-asset-library) | CC0 1.0 | Seven pieces packed into one file, the pillar simplified. Colours are set in code. Each piece is stretched to fill a wall, pillar or crate of the existing map. |
| `assets/arena.glb`, `assets/arena-crates.jpg` | The two large cargo crates used as shipping containers, and their paint | Quaternius, Sci-Fi Essentials Kit | same as above | CC0 1.0 | Paint picture shrunk to 256 px and kept as its own file, tinted three ways in code. |

Code libraries in `vendor/`: three.js r128 with its GLTFLoader and SkeletonUtils examples (MIT), PeerJS 1.5.4 (MIT).
