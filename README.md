# Aplikasi Kirim Email dengan SMTP

Aplikasi Node.js untuk mengirim email menggunakan SMTP dengan konfigurasi SSL/TLS.

## Konfigurasi SMTP

- **Host**: mail.idbrilian.com
- **Port**: 465 (SSL/TLS)
- **Username**: jauharuddin@idbrilian.com
- **Authentication**: Required

## Instalasi

1. Install dependencies:
```bash
npm install
```

2. Buat file `.env` berdasarkan `.env.example`:
```bash
cp .env.example .env
```

3. Edit file `.env` dan masukkan password email Anda:
```
SMTP_HOST=mail.idbrilian.com
SMTP_PORT=465
SMTP_USER=jauharuddin@idbrilian.com
SMTP_PASS=your_password_here
```

## Cara Penggunaan

### 1. Menggunakan Command Line

```bash
node index.js <email_tujuan> <subject> <pesan>
```

Contoh:
```bash
node index.js recipient@example.com "Test Email" "Ini adalah pesan test"
```

### 2. Menggunakan sebagai Module

```javascript
const { sendEmail } = require('./index');

// Kirim email teks sederhana
sendEmail(
  'recipient@example.com',
  'Subject Email',
  'Isi pesan email'
).then(result => {
  if (result.success) {
    console.log('Email berhasil dikirim!');
  }
});

// Kirim email dengan HTML
sendEmail(
  'recipient@example.com',
  'Subject Email',
  'Plain text version',
  '<h1>HTML Version</h1><p>Ini adalah email dengan HTML</p>'
);
```

## Fitur

- ✅ Konfigurasi SSL/TLS untuk port 465
- ✅ Auto-retry dengan port alternatif (587/STARTTLS) jika port 465 gagal
- ✅ Auto-resolve IP dan gunakan IP langsung untuk bypass DNS/Cloudflare
- ✅ Timeout configuration untuk mengatasi masalah koneksi
- ✅ Konfigurasi khusus untuk Cloudflare/proxy
- ✅ Logging detail untuk debugging
- ✅ Support HTML email

## Troubleshooting

### Error: ETIMEDOUT / Connection Timeout

Jika Anda mendapatkan error `ETIMEDOUT` atau `connect ETIMEDOUT`, kemungkinan:

1. **Cloudflare/Proxy memblokir koneksi**: Aplikasi akan otomatis mencoba port alternatif 587 (STARTTLS) jika port 465 gagal.

2. **Coba port alternatif secara manual**: Edit file `.env` dan ubah port ke 587:
   ```
   SMTP_PORT=587
   ```

3. **Aktifkan debug mode**: Tambahkan `DEBUG=true` di file `.env` untuk melihat detail koneksi:
   ```
   DEBUG=true
   ```

4. **Periksa firewall/network**: Pastikan port 465 atau 587 tidak diblokir oleh firewall.

### ⚠️ PENTING: Konfigurasi DNS di Cloudflare

**Jika domain email Anda menggunakan Cloudflare, DNS record untuk mail server HARUS menggunakan DNS-only (grey cloud), BUKAN proxy!**

Cloudflare **TIDAK BISA** memproses koneksi SMTP (port 465, 587) karena bukan protokol HTTP/HTTPS. Jika DNS record diproxy (orange cloud), koneksi akan timeout.

#### Masalah dengan CNAME Record

Jika Anda menggunakan **CNAME** untuk `mail.idbrilian.com` yang mengarah ke `idbrilian.com`, dan keduanya diproxy di Cloudflare, koneksi SMTP akan gagal.

**Solusi di Cloudflare:**

1. **Login ke Cloudflare Dashboard**
2. **Pilih domain Anda** (idbrilian.com)
3. **Buka tab "DNS"**
4. **Cari record `mail`** (CNAME ke `idbrilian.com`)
5. **Hapus atau edit record tersebut**:
   - **Opsi 1 (Recommended)**: Ubah CNAME menjadi **A record** langsung:
     ```
     Type: A
     Name: mail
     Content: 103.229.73.110  (IP server mail dari cPanel)
     Proxy: DNS only (grey cloud) ⚠️ PENTING!
     TTL: Auto
     ```
   - **Opsi 2**: Jika tetap ingin pakai CNAME, pastikan **Proxy status = DNS only (grey cloud)**
     ```
     Type: CNAME
     Name: mail
     Content: idbrilian.com
     Proxy: DNS only (grey cloud) ⚠️ PENTING!
     ```
     **DAN** pastikan record `idbrilian.com` juga **DNS only**, bukan proxied!

#### Cara Mengatur DNS di Cloudflare:

1. **Login ke Cloudflare Dashboard**
2. **Pilih domain Anda** (idbrilian.com)
3. **Buka tab "DNS"**
4. **Cari record untuk mail server** (`mail`)
5. **Klik Edit** pada record tersebut
6. **Ubah menjadi A record** (jika masih CNAME):
   - Type: **A** (bukan CNAME)
   - Name: `mail`
   - Content: `103.229.73.110` (IP dari cPanel)
   - Proxy status: **DNS only** (grey cloud) ⚠️
7. **Klik Save**

#### Contoh Konfigurasi DNS yang Benar:

**Untuk idbrilian.com (dari konfigurasi Anda):**
```
Type: A
Name: mail
Content: 103.229.73.110
Proxy: DNS only (grey cloud) ⚠️ PENTING!
TTL: Auto
```

**Atau jika tetap pakai CNAME:**
```
Type: CNAME
Name: mail
Content: idbrilian.com
Proxy: DNS only (grey cloud) ⚠️ PENTING!
```
**DAN pastikan record `idbrilian.com` juga DNS only!**

#### Fitur Auto-Fallback

Aplikasi ini memiliki fitur auto-fallback yang akan:

1. ✅ Mencoba koneksi dengan domain normal
2. ✅ Jika timeout, otomatis resolve IP dari domain
3. ✅ Mencoba koneksi menggunakan IP langsung (bypass DNS/Cloudflare)
4. ✅ Jika masih gagal, mencoba port alternatif 587 (STARTTLS)

Jadi meskipun DNS diproxy, aplikasi akan mencoba menggunakan IP langsung secara otomatis.

#### Jika Masih Bermasalah:

1. **Gunakan IP langsung di `.env`**: Jika Anda tahu IP server mail, gunakan langsung:
   ```
   SMTP_HOST=123.456.789.012
   ```

2. **Pastikan DNS record adalah DNS-only (grey cloud)** di Cloudflare

3. **Cek dengan command**:
   ```bash
   nslookup mail.idbrilian.com
   # atau
   dig mail.idbrilian.com
   ```
   Pastikan hasilnya mengembalikan IP server, bukan IP Cloudflare.

4. **Aktifkan debug mode** untuk melihat detail koneksi:
   ```
   DEBUG=true
   ```

### Port yang Didukung

- **Port 465**: SSL/TLS (secure: true) - Recommended untuk koneksi langsung
- **Port 587**: STARTTLS (secure: false, requireTLS: true) - Alternatif jika Cloudflare memblokir 465

## Catatan

- Pastikan password email Anda sudah diisi di file `.env`
- File `.env` tidak akan di-commit ke repository (terdaftar di `.gitignore`)
- Aplikasi ini menggunakan nodemailer untuk mengirim email
- Jika terjadi timeout, aplikasi akan otomatis mencoba port alternatif 587

