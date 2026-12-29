# AmoonLost'TheOrchids — Revised v4 (2.5D Depth Lane + Wood Collision)

HTML5 Canvas platformer, Vanilla JavaScript ES modules.

## Pembaruan v4
- **Depth Lane Aktif untuk Platform `wood`**:
  - Setiap platform `wood` memiliki rentang kedalaman (`depthMin`, `depthMax`) atau jalur kedalaman aktif (`depthZ`).
  - Jika pemain berpijak pada `wood` lalu menggeser `depthZ` keluar dari batas `wood` (misalnya ke atas/jauh), pemain akan melepaskan pijakan `wood` tersebut dan jatuh ke tanah/platform di bawahnya.
  - Saat `depthZ` berada di depan/bawah (`arrowDown` / dekat) dan ada `wood` di atas kepala pada jalur kedalaman yang sama, `wood` tetap menjadi penghalang (ceiling/head-bump collision) sehingga lompatan pemain terblokir.
- **Visual Tanah & Latar Bawah**:
  - Pijakan tanah (`ground`) digambar naik mengikuti `depthOffsetY` dan diperpanjang ke bawah agar menutup sudut bawah background tanpa celah saat `depthZ` digeser ke atas (`arrowUp`).
- **Kontrol Keyboard & Analog**:
  - Mendukung `ArrowUp` / `ArrowDown` (atau analog kiri atas/bawah) untuk mengubah `depthZ` secara halus, tetap menjaga `Space` / `W` untuk lompat dan `S` untuk jongkok.
