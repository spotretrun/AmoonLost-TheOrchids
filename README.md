# AmoonLost'TheOrchids — Major Update

HTML5 Canvas platformer, Vanilla JavaScript ES modules.

## Fitur update
- Double jump (satu lompatan tambahan di udara).
- Dash cooldown 3 detik.
- Hotbar 8 slot dan tas tambahan 32 slot.
- Inventory pause saat terbuka.
- Blaster fiktif: tahan dan arahkan analog kanan untuk menembakkan proyektil game.
- Balok sandbox tanpa batas: pilih balok di hotbar lalu tap lokasi pada canvas (atau tekan B); balok menjadi platform dan menghentikan proyektil.
- Zoom in/out dan reset zoom.
- Kamera mengikuti posisi horizontal player di tengah layar.

## Upload ke GitHub
Ganti isi repository dengan seluruh isi ZIP ini, atau unggah file yang berubah sesuai struktur:
- `index.html`
- `style.css`
- `src/main.js`
- `src/config.js`
- `src/entities/player.js`
- `src/render/renderer.js`

Pastikan `src/audio`, `src/input`, `src/world`, `src/entities`, dan `src/render` yang sudah ada tetap dipertahankan. GitHub Pages: Settings → Pages → Deploy from a branch → `main` → `/(root)`.

## Kontrol
- Gerak: A/D, panah, analog kiri.
- Lompat: Space/W atau tombol LOMPAT (tekan lagi saat di udara untuk double jump).
- Dash: Shift/K/X atau tombol DASH (cooldown 3 detik).
- Pukul: J/Z atau tombol PUKUL.
- Senjata: pilih 🔫 di hotbar lalu tahan analog kanan untuk bidik dan menembak otomatis.
- Balok: pilih 🧱 lalu tap lokasi di area game; keyboard B juga menempatkan balok di depan player.
- Tas: tombol 🎒; game pause sampai tas ditutup.
- Zoom: tombol +, −, dan 100%.


## Revisi sandbox & kontrol terbaru
- Penempatan balok dibatasi dalam radius sekitar 132 unit dari karakter.
- Balok memiliki collision samping dan dapat diinjak sebagai platform.
- Saat memasang balok, karakter menghadap lokasi pemasangan dan memainkan animasi tangan.
- Blaster fiktif ditampilkan pada karakter dengan recoil tangan saat menembak.
- Zoom dibatasi 85%–135%, dengan titik zoom di sekitar pusat kamera/karakter.
- Inventory lanjutan memperlambat simulasi game menjadi 16%, bukan menghentikannya.


## Revisi kontrol dan kamera
- Zoom menggunakan gesture pinch dua jari (100%–215%); zoom out tidak melewati 100%.
- Kamera mengikuti karakter pada pusat layar saat zoom.
- Balok buatan memiliki 3 tingkat ketahanan, dapat dihancurkan peluru atau punch, dan menampilkan retakan.
- Slot ketiga berisi tangan kosong; tombol PUNCH tetap tersedia.
- Dash diperpanjang dan afterimage/shadow dash tetap dipertahankan.
\n\n## Update: Block, player name, enemy collision, and punch direction\n- Block placement requires the full 48x48 block to fit inside an existing platform footprint.\n- The player nameplate `amoon` is rendered above the player and follows camera movement.\n- Enemies collide with placed Sandbox blocks and reverse direction at the wall.\n- Punch direction is captured from the aim analog and the arm/fist animation follows that direction.\n\n\n## Correction: Sandbox block placement\n- Blocks can now be placed in open air within the level bounds.\n- Placement is rejected only when the tile overlaps existing terrain/platform geometry, another placed block, or the player, or exceeds reach/world bounds.\n

## World and animation update
- Continuous 2,880px ground strip with no lethal gaps and pixel-art grass/soil texture.
- Goal moved to the end of the shorter route.
- Air-crouch ground slam with dust, enemy knockback, squash impact, and camera shake.
- Enhanced running bounce/jiggle and dash body rotation.
