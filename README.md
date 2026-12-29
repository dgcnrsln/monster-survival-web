# Monster Survival

Tarayıcıda oynanan, gerçekçi 3B görüntülü, tepeden bakışlı hayatta kalma oyunu.

- **Çalıştırma:** klasörü bir web sunucusuyla açın (ör. `python -m http.server`) ve `index.html` adresine gidin. Dosyaya çift tıklanırsa 3B modeller yüklenemez, oyun 2B görüntüyle açılır.
- **Kontroller:** WASD hareket, fare nişan ve ateş, Shift hızlı koşma, Space atılma, R şarjör, 1–7 silah, Esc duraklat.
- **Görüntü:** Ayarlar'dan kalite (Otomatik / Düşük / Orta / Yüksek / Ultra) ve 3B açık/kapalı seçilir.

`js/` oyun mantığı ve 2B çizim, `gfx/` Three.js (WebGL2) çizim katmanı, `tools/` geliştirme araçları.
Yaratık modellerini yeniden üretmek için: `node tools/bake-creatures.mjs`

Kaynaklar: [CREDITS.md](CREDITS.md)
