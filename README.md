# AmoonLost'TheOrchids — Major Update (Revised)

HTML5 Canvas platformer, Vanilla JavaScript ES modules.

## Revisi Terbaru
1. **Penghapusan Efek Visual Angin**: Seluruh garis dan efek angin saat dash maupun jump telah dihapus dari sistem animasi karakter. Partikel debu lari, dash, dan mendarat tetap dipertahankan.
2. **Rasio Layar 16:9 Responsif**: Menjaga proporsi aspek 16:9 tanpa distorsi pada perangkat mobile dengan mekanisme letterboxing/pillarboxing otomatis.
3. **Penyempurnaan Animasi Berjalan**: Koordinasi ayunan tangan dan kaki berlawanan fase, gerakan naik-turun badan (bobbing), serta transisi halus antar animasi (idle, walk, run, jump, land).
4. **Geometri Karakter Pixel Art**: Struktur tubuh lebih tegas dan geometris (kotak), detail bahu, lipatan/tekstur hoodie, lengan/tangan, kaki/sepatu proporsional, serta outline tegas.
5. **Penataan Ulang Kontrol Mobile**: Tombol aksi (Punch, Dash, Crouch, Jump) di kanan bawah, analog virtual kiri bawah diperbesar, jarak aman dari tepi layar (safe-area), serta pelacakan multi-touch `pointerId` tanpa konflik input.
6. **Sistem Kedalaman Karakter (Depth Scaling)**: Ukuran visual karakter berubah secara halus berdasarkan posisi vertikal tanpa mengubah kecepatan gerak atau collision.
7. **Sistem Bayangan & Pijakan**: Bayangan mengikuti posisi karakter tepat pada permukaan tanah atau platform terdekat, dengan ukuran dan transparansi proporsional terhadap depth scaling dan ketinggian.
