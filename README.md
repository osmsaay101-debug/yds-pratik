# YDS Pratik (Offline & Open-Source)

YDS (Yabancı Dil Bilgisi Seviye Tespit Sınavı) adayları için akademik kelime hazinesini kalıcı hale getiren, bağlaç/edat ve çeviri eleme refleksini geliştiren, **%100 çevrimdışı (offline-first)**, reklamsız ve açık kaynak uygulama.

## Hemen Kullan / Telefona Kur (Android, iPhone & Bilgisayar)

👉 **Canlı Uygulama (Tek Link — Tüm Cihazlar):** [https://osmsaay101-debug.github.io/yds-pratik/](https://osmsaay101-debug.github.io/yds-pratik/)

- **Android (Chrome):** Linki aç → sağ üst **⋮** menüsü → **Uygulamayı yükle / Ana ekrana ekle**.
- **iPhone (Safari):** Linki aç → alttaki **Paylaş** butonu → **Ana Ekrana Ekle**.
- **Bilgisayar:** Linki tarayıcıda açıp doğrudan kullanabilirsin.

*(Geliştiriciler için isteğe bağlı Android `.apk` derleme komutları aşağıdadır.)*

---

## Özellikler

- **İki Yönlü Dinamik Çengel Bulmaca (`TR → EN` ve `EN → TR`):**
  - 40/40/20 kümülatif tekrar motoru (**%40 Yeni**, **%40 Zayıf Halka**, **%20 Pekiştirme**).
  - `TR → EN` modunda 26 harfli İngilizce, `EN → TR` modunda 29 harfli Türkçe (`Ç, Ğ, I, İ, Ö, Ş, Ü`) sıfır gecikmeli özel sanal klavye.
- **YDS Pratik Modülleri:**
  - **Bağlaç & Edat Hız Testi:** 80 gerçekçi YDS sorusu (`Zıtlık`, `Sebep-Sonuç`, `Koşul`, `Ekleme`) + kategori filtresi + her soru sonrası 1 cümlelik dilbilgisi açıklaması.
  - **Çeviri Eleme Testi (4 Şıklı):** 50 YDS çeviri sorusu (**25 `EN → TR`** + **25 `TR → EN`**), kilit yapı vurgusu ve eleme ipucu.
  - **Eş Anlamlı Eşleştirme (Synonym Sprint):** 5x5 hızlı akademik eş anlamlı eşleştirme.
- **Kelime Havuzu & Bilgi Kartları (240 Benzersiz YDS Kelimesi):**
  - Aranabilir sözlük, ustalık filtreleri ve **`EN → TR` / `TR → EN` ön yüz seçimli** etkileşimli bilgi kartları.
- **Akademik Kağıt (Aydınlık) & Gece Çalışması (Karanlık) Temaları.**

---

## Yerel Kurulum ve Geliştirme

```bash
git clone https://github.com/osmsaay101-debug/yds-pratik.git
cd yds-pratik
npm install

# Telefonunda Expo Go ile başlat
npx expo start

# Web (tarayıcı) önizlemesi
npx expo start --web

# Birim testleri ve TypeScript strict kontrolü
npm test
npm run typecheck
```

---

## EAS Build ile Android `.apk` Alma

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build -p android --profile preview
```

---

## Açık Kaynak Katkı: Yeni Kelime Ekleme (Çift Kayıt Korumalı)

Yeni kelimeler `src/data/` altındaki JSON dosyalarına eklenir. Tekrar eden kelimeleri otomatik atlayan içe aktarma script'ini kullanabilirsiniz:

```bash
node scripts/import-vocab.mjs yeni_kelimeler.json advanced
```

Değişiklik sonrası `npm test` ve `npm run typecheck` çalıştırmanız yeterlidir.
