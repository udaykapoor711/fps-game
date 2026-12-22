# Credits

Voidline's own code is in this repository. The office people in `assets/people.glb` and `assets/people/` are Microsoft's
Rocketbox avatars, released under the MIT licence; its notice is kept in `assets/people/LICENSE-Rocketbox.md`. The other 3D
models in `assets/` are free assets released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (public
domain), so they can be used, changed and shared, also commercially, with no attribution required. We credit the authors anyway.

| File | What it is | Author and pack | Where it came from | Licence | Changes made |
|---|---|---|---|---|---|
| `assets/people.glb`, `assets/people/ch0-body.jpg` and the other pictures in `assets/people/` | The five office people: the Manager (navy suit, Business_Male_02), the Intern (white shirt, Business_Male_06), the IT tech (shirt, tie and jeans, Business_Male_07), the Director (dark red blazer and glasses, Business_Female_02) and the practice bots (grey waistcoat, Business_Male_04) | Microsoft, Microsoft Rocketbox Avatar Library | [microsoft/Microsoft-Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | MIT (copyright 2020 Microsoft, notice in `assets/people/LICENSE-Rocketbox.md`) | Converted from FBX into one file, their own animation left out; the main body bones renamed to the game's names; the pictures shrunk to 1024 pixels (512 for hair) and saved as JPEG or PNG. An armband and an ID badge in the player's colour are added in code. Your first-person arms are cut from your own character's body in code, with the fingers curled round the grip. |
| `assets/moves.glb` | The moves every person uses: idle, walk, jog, sprint, crouch, crouch walk, prone crawl, aim, rifle at rest and a fall | Quaternius, Universal Animation Library (free version) | [J-Ponzo/gltf-universal-animation-library](https://github.com/J-Ponzo/gltf-universal-animation-library), a glTF copy of the itch.io release | CC0 1.0 | Kept 10 animations and the skeleton, removed the mannequin body. The game copies each move onto the office people's skeleton when it loads. |
| `assets/rifle.glb` | The auto rifle | Pichuliru, CC0 Flat Guns West (Assault Rifle) | [OpenGameArt: CC0 Flat Guns West](https://opengameart.org/content/cc0-flat-guns-west), via [petroulacl/fps-asset-kit](https://github.com/petroulacl/fps-asset-kit) | CC0 1.0 | Rig and pictures removed, vertices joined and stored compactly. |
| `assets/sniper.glb` | The sniper rifle | Pichuliru, CC0 Flat Guns West (Sniper Rifle) | same as above | CC0 1.0 | As above; the scope is added in code. |
| `assets/arena.glb` | The office props: desk, computer screen, keyboard, mouse, desk chair, potted plant, archive box, bin and coffee machine | Kenney, Furniture Kit | [Touhid-HZ/shooter-asset-library](https://github.com/Touhid-HZ/shooter-asset-library) (CC0 repackaging, see its ATTRIBUTION.md; original at [kenney.nl](https://kenney.nl)) | CC0 1.0 | Nine pieces packed into one file; the desk and the desk chair simplified to fewer triangles; colours are set in code and each screen gets a desktop picture drawn in code. |

Everything else you see, such as the carpet, walls, windows and the city outside them, ceiling tiles, server racks and signs, is drawn in code.

Code libraries in `vendor/`: three.js r128 with its GLTFLoader and SkeletonUtils examples (MIT), PeerJS 1.5.4 (MIT).
