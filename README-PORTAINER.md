# Saatçi Dental — Çoklu Domain Platformu & SEO/GEO Motoru (Portainer Kurulum Rehberi)

Bu paket, `mustafasaatciadsp.com` yedeğindeki **724 canlı URL'yi** (100 kurumsal/tedavi/hekim sayfası + 624 dört dilli blog yazısı) ve **186 görseli** sıfır SEO kaybıyla ayağa kaldırmak, ayrıca günlük otomatik AI içerik üretimi ve arama/AI motorlarına indeksleme bildirimi yapmak üzere hazırlanmıştır.

---

## 1. Sunucu Portu
- **Dışarı açılan tek port:** **`5500`** (`APP_PORT=5500` -> konteyner `3000`).
- Tüm domainlerinizi (ana domain + aliaslar + gelecekte ekleyeceğiniz yeni domainler) Reverse Proxy (Nginx Proxy Manager / Cloudflare Tunnel / Caddy / Traefik) üzerinden **`http://SUNUCU_IP:5500`** adresine yönlendirmeniz yeterlidir.
- Uygulama gelen `Host` / `X-Forwarded-Host` başlığına göre ilgili domaini otomatik olarak ayırt eder.

---

## 2. Portainer Stack Kurulumu
1. Bu klasörü sunucuya veya özel bir Git deposuna yükleyin (`.xlsx` dosyası dahil).
2. Portainer arayüzünde **Stacks → Add stack** ekranına girin.
3. **Repository** (veya **Upload**) seçeneği ile `docker-compose.portainer.yml` dosyasını seçin.
4. **Environment variables** bölümüne aşağıdaki değişkenleri ekleyin:
   - `APP_PORT=5500`
   - `ADMIN_USERNAME=admin`
   - `ADMIN_PASSWORD=GucluBirSifre2026!`
   - `SESSION_SECRET=<uzun rastgele metin>`
   - `CRON_SECRET=<uzun rastgele metin>`
   - *(Opsiyonel)* `AI_PROVIDER=gemini` (veya `openai`)
   - *(Opsiyonel)* `AI_API_KEY=<Gemini veya OpenAI API anahtarınız>`
   - *(Opsiyonel)* `AI_MODEL=gemini-2.0-flash`
5. **Deploy the stack** butonuna tıklayın.

İlk açılışta `entrypoint.sh` otomatik olarak Excel yedeğini SQLite veritabanına aktarır ve 186 görseli `/app/data/media` kalıcı volume'una indirir.

> **Önemli:** İsterseniz mevcut yerel `data/` klasörünü (hazır veritabanı + indirilmiş 186 görsel) doğrudan Portainer'daki `saatci_data` volume'una kopyalayıp indirme süresini tamamen sıfırlayabilirsiniz.

---

## 3. Reverse Proxy (Çoklu Domain) Yönlendirmesi

**Nginx örneği:**
```nginx
server {
    listen 80;
    server_name www.mustafasaatciadsp.com mustafasaatciadsp.com;
    location / {
        proxy_pass http://127.0.0.1:5500;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```
Yeni bir domain eklemek için:
1. `/admin` panelinden **Yeni Domain Ekle** ile domaini oluşturun.
2. Nginx / Cloudflare Tunnel tarafında yeni domaini yine `http://127.0.0.1:5500` portuna yönlendirin.

---

## 4. Admin Paneli & Günlük SEO/GEO Motoru
- **Giriş adresi:** `https://www.mustafasaatciadsp.com/admin`
- **Varsayılan yerel giriş:** `admin` / `SaatciAdmin2026!` *(canlıda `ADMIN_PASSWORD` ile değiştirin)*

Panelden yapabilecekleriniz:
- **Günlük AI İçerik Motoru:** Her gün belirlediğiniz saatte (`Europe/Istanbul`) kuyruktaki sıradaki konuyu **TR, EN, DE ve AR** dillerinde üretir, tablo + SSS şeması + iç link + otorite kaynakları + AI kısa özet kutusu ile yayınlar.
- **Otomatik İndeksleme Gönderimleri:**
  - **IndexNow** (Bing, Yandex, Naver, ChatGPT Search/Copilot) — anahtar otomatik oluşturulur (`/{key}.txt`).
  - **Google Indexing API** — Google Cloud Service Account JSON'ını `/admin > Domain & AI/SEO Ayarları` kutusuna yapıştırmanız yeterlidir (Search Console'da servis hesabını *Owner* olarak ekleyin).
  - **WebSub Ping** (`https://pubsubhubbub.appspot.com/`).
  - **GEO / AI Arama Uç Noktaları:** `/llms.txt`, `/llms-full.txt`, `/api/geo/entity`, `/robots.txt` (GPTBot, OAI-SearchBot, PerplexityBot, ClaudeBot, Google-Extended açık), `/sitemap.xml` (4 dilli `hreflang` destekli), `/feed.xml` ve herhangi bir yazı/tedavinin sonuna `.md` ekleyerek temiz Markdown çıktısı.

---

## 5. DNS Geçişi Öncesi Kontrol Listesi
1. Tüm 724 URL'nin `200 OK` döndüğünü doğrulayın.
2. `https://www.mustafasaatciadsp.com/sitemap.xml` adresini Google Search Console ve Bing Webmaster Tools'a gönderin.
3. Cloudflare kullanıyorsanız SSL modunu `Full (Strict)` yapın.
4. DNS'i yeni sunucuya yönlendirin.
