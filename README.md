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
