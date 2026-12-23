# Kare kod

Sınıf içi anlık soru uygulaması. Öğrenciler kendilerine özel kareli kartı havaya kaldırır, öğretmenin kamerası hepsini aynı anda okur. Kartın üstte duran kenarı (A, B, C, D) cevaptır.

## Özellikler

- Tek görüntüden toplu kart okuma (canlı kamera veya fotoğraf)
- Soru yazmadan cevap toplama ya da hazır soru setiyle ilerleme
- "Etkinliği bitir" denene kadar yeni soruyla devam
- Öğrenciye özel, PDF olarak yazdırılabilen kartlar (en çok 1000)
- Tek öğrenci için kart hazırlama, kaybolan karta yeni numara verme
- Öğrenci bazlı raporlar ve CSV çıktısı
- Yedek indirme ve yedekten geri yükleme
- İkinci cihaz için tahta ekranı

## Dosyalar

| Dosya | İçerik |
|---|---|
| `index.html` | Sayfa ve stiller |
| `app.js` | Sınıflar, sorular, canlı etkinlik, raporlar, kayıt |
| `detect.js` | Kart okuyucu (ArUco 5x5 deseni), Web Worker olarak çalışır |

## Çalıştırma

Derleme gerekmez. Klasörde bir sunucu açın:

```
python3 -m http.server 8000
```

Sonra `http://localhost:8000` adresine gidin. Tarayıcılar kamerayı yalnızca `localhost` veya `https` adreslerinde açar; telefondan kullanmak için dosyaların `https` üzerinden sunulması gerekir.

## Vercel'de yayınlama

Depoyu Vercel'e aktarın, Framework Preset olarak **Other** seçin. Derleme komutu ve ortam değişkeni gerekmez.

## Kayıtlar nerede durur?

- Claude'da açıldığında: sayfanın kendi veritabanında, cihazlar arasında ortak.
- Başka bir yerde açıldığında: yalnızca o tarayıcının yerel deposunda. Cihazlar arasında eşitlenmez, tahta ekranı da yalnızca aynı tarayıcıda çalışır.

Bu depoda öğrenci verisi yoktur. Öğrenci listelerini, rapor çıktılarını veya yedek dosyalarını buraya eklemeyin.
