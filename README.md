# AmoonLost'TheOrchids

Game platformer 2D berbasis HTML5 Canvas dan Vanilla JavaScript (ES Modules).

## Struktur repository

```text
AmoonLost-TheOrchids/
├── index.html
├── style.css
├── .nojekyll
├── .gitignore
├── README.md
└── src/
    ├── main.js
    ├── config.js
    ├── audio/
    │   └── soundEngine.js
    ├── input/
    │   └── inputManager.js
    ├── world/
    │   └── levelData.js
    ├── entities/
    │   ├── player.js
    │   └── enemy.js
    └── render/
        ├── renderer.js
        └── particles.js
```

## Cara memasukkan ke GitHub

1. Buat repository baru di GitHub.
2. Beri nama repository, misalnya `AmoonLost-TheOrchids`.
3. Pilih **Public** jika ingin GitHub Pages dapat diakses publik.
4. Jangan centang opsi untuk menambahkan README, `.gitignore`, atau license karena file-file itu sudah ada di folder ini.
5. Buka repository yang baru dibuat, pilih **Add file → Upload files**.
6. Buka ZIP ini di HP/komputer, masuk ke folder hasil ekstrak `AmoonLost-TheOrchids-GitHub`, lalu upload **isi foldernya** (bukan folder pembungkusnya).
7. Pastikan `index.html` terlihat langsung di halaman utama repository, sejajar dengan `style.css`, `README.md`, dan folder `src`.
8. Tekan **Commit changes**.

## Mengaktifkan GitHub Pages

1. Buka **Settings → Pages** pada repository.
2. Di bagian **Build and deployment**, pilih **Deploy from a branch**.
3. Pilih branch `main` dan folder `/(root)`.
4. Tekan **Save**, lalu tunggu proses publikasi selesai.
5. Alamat game akan muncul di bagian GitHub Pages pada halaman Settings → Pages.

## Kontrol

- Bergerak: A/D atau tombol panah, serta analog virtual di layar.
- Lompat: Space/W/↑ atau tombol LOMPAT.
- Jongkok: S/↓ atau tombol JONGKOK.
- Dash: Shift/K/X atau tombol DASH.
- Pukul: J/Z atau tombol PUKUL.

## Menjalankan di komputer

Jalankan server lokal dari folder repository:

```bash
python3 -m http.server 8080
```

Kemudian buka `http://localhost:8080`.

> Catatan: game menggunakan JavaScript ES Modules, jadi jalankan melalui server lokal atau GitHub Pages, bukan dengan membuka `index.html` langsung dari file manager.
