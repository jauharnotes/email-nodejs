# Konfigurasi SMTP untuk n8n

## ⚠️ Masalah: "Timed out while connecting to server"

Jika Anda mendapatkan error timeout di n8n meskipun script test berhasil, berikut solusinya:

### Root Cause:
- n8n mungkin memiliki timeout default yang lebih pendek
- n8n mungkin menggunakan library/koneksi yang berbeda
- Network path dari server n8n ke mail server mungkin berbeda

## Solusi Step-by-Step

### Step 1: Pastikan Menggunakan Node Email yang Benar

Di n8n, pastikan Anda menggunakan **"Send Email"** node, BUKAN **"IMAP Email"** atau node lain.

**Node yang benar:**
- ✅ **Send Email** (SMTP)
- ❌ **IMAP Email** (ini untuk membaca email, bukan kirim)

### Step 2: Gunakan IP Langsung (RECOMMENDED untuk n8n)

Karena n8n mungkin memiliki masalah dengan DNS resolution, gunakan IP langsung:

**Konfigurasi di n8n:**
```
Host: 103.229.73.110
Port: 465
SSL/TLS: Yes
User: jauharuddin@idbrilian.com
Password: hBg#oFH!Gllu
Allow Self-Signed Certificates: Yes ✅
```

### Step 3: Alternatif dengan Port 587

Jika port 465 masih timeout, coba port 587:

```
Host: 103.229.73.110
Port: 587
SSL/TLS: No
User: jauharuddin@idbrilian.com
Password: hBg#oFH!Gllu
Allow Self-Signed Certificates: Yes ✅
```

### Step 4: Cek Network dari Server n8n

Jika n8n berjalan di server yang berbeda, pastikan:

1. **Port 465/587 tidak diblokir oleh firewall:**
   ```bash
   # Test dari server n8n
   telnet 103.229.73.110 465
   # atau
   nc -zv 103.229.73.110 465
   ```

2. **DNS resolution bekerja:**
   ```bash
   nslookup mail.idbrilian.com
   dig mail.idbrilian.com
   ```

### Step 5: Konfigurasi Advanced (jika ada opsi)

Jika n8n memiliki opsi advanced untuk timeout, set:
- Connection Timeout: 60 detik
- Socket Timeout: 60 detik
- Greeting Timeout: 30 detik

## Masalah yang Sering Terjadi

Error "Couldn't connect with these settings" atau "Timed out while connecting" di n8n biasanya disebabkan oleh:
1. ✅ **PALING UMUM**: Menggunakan node yang salah (IMAP bukan SMTP)
2. DNS record `mail.idbrilian.com` masih diproxy di Cloudflare
3. Timeout koneksi (n8n timeout lebih pendek)
4. Masalah sertifikat SSL/TLS
5. Port yang diblokir oleh firewall server n8n
6. Network path yang berbeda dari server n8n

## Solusi

### Opsi 1: Gunakan IP Langsung (RECOMMENDED)

Karena DNS `mail.idbrilian.com` mungkin masih diproxy di Cloudflare, gunakan IP langsung:

**Konfigurasi di n8n:**
```
Host: 103.229.73.110
Port: 465
SSL/TLS: Yes
User: jauharuddin@idbrilian.com
Password: [password Anda]
Allow Self-Signed Certificates: Yes ✅
```

**Atau dengan STARTTLS:**
```
Host: 103.229.73.110
Port: 587
SSL/TLS: No (akan menggunakan STARTTLS)
User: jauharuddin@idbrilian.com
Password: [password Anda]
Allow Self-Signed Certificates: Yes ✅
```

### Opsi 2: Fix DNS di Cloudflare

1. Login ke Cloudflare Dashboard
2. Pilih domain `idbrilian.com`
3. Buka tab "DNS"
4. Edit record `mail` (CNAME)
5. Ubah menjadi A record:
   - Type: **A**
   - Name: `mail`
   - Content: `103.229.73.110`
   - Proxy: **DNS only** (grey cloud) ⚠️
6. Tunggu beberapa menit untuk propagasi DNS
7. Gunakan konfigurasi normal:
   ```
   Host: mail.idbrilian.com
   Port: 465
   SSL/TLS: Yes
   ```

## Test Koneksi SMTP

Sebelum menggunakan di n8n, test koneksi terlebih dahulu:

```bash
node test-smtp-connection.js
```

Script ini akan:
- ✅ Test berbagai konfigurasi (domain/IP, port 465/587)
- ✅ Menunjukkan konfigurasi mana yang berhasil
- ✅ Test kirim email
- ✅ Memberikan konfigurasi yang tepat untuk n8n

## Konfigurasi Lengkap untuk n8n

### ⚡ KONFIGURASI YANG DISARANKAN (IP Langsung):

**Gunakan ini jika script test berhasil tapi n8n timeout:**

| Field | Value |
|-------|-------|
| **Host** | `103.229.73.110` ⚠️ **Gunakan IP, bukan domain** |
| **Port** | `465` |
| **SSL/TLS** | `Yes` |
| **User** | `jauharuddin@idbrilian.com` |
| **Password** | `hBg#oFH!Gllu` |
| **Allow Self-Signed Certificates** | `Yes` ✅ **PENTING!** |

### Alternatif 1 (STARTTLS dengan IP):

| Field | Value |
|-------|-------|
| **Host** | `103.229.73.110` |
| **Port** | `587` |
| **SSL/TLS** | `No` |
| **User** | `jauharuddin@idbrilian.com` |
| **Password** | `hBg#oFH!Gllu` |
| **Allow Self-Signed Certificates** | `Yes` ✅ |

### Alternatif 2 (Domain jika DNS sudah fixed):

| Field | Value |
|-------|-------|
| **Host** | `mail.idbrilian.com` |
| **Port** | `465` |
| **SSL/TLS** | `Yes` |
| **User** | `jauharuddin@idbrilian.com` |
| **Password** | `hBg#oFH!Gllu` |
| **Allow Self-Signed Certificates** | `Yes` ✅ |

## Troubleshooting Detail

### Error: "Timed out while connecting to server"

**Jika script test berhasil tapi n8n timeout:**

1. **✅ PASTIKAN NODE YANG BENAR:**
   - Gunakan **"Send Email"** node
   - BUKAN **"IMAP Email"** atau node lain
   - Check di n8n: Node yang digunakan harus untuk SMTP

2. **✅ GUNAKAN IP LANGSUNG:**
   ```bash
   Host: 103.229.73.110  # Bukan mail.idbrilian.com
   ```

3. **✅ Test dari server n8n:**
   ```bash
   # SSH ke server n8n
   telnet 103.229.73.110 465
   # atau
   nc -zv 103.229.73.110 465
   ```
   Jika gagal, berarti firewall server n8n memblokir port.

4. **✅ Pastikan password benar:**
   - Password: `hBg#oFH!Gllu`
   - Password case-sensitive
   - Tidak ada spasi di awal/akhir

5. **✅ Coba port alternatif:**
   - Port 465 dengan SSL/TLS = Yes
   - Port 587 dengan SSL/TLS = No

6. **✅ Aktifkan "Allow Self-Signed Certificates":**
   - Ini CRITICAL untuk koneksi berhasil

7. **✅ Cek network dari server n8n:**
   ```bash
   # Test DNS resolution dari server n8n
   nslookup mail.idbrilian.com
   dig mail.idbrilian.com
   
   # Test koneksi
   curl -v telnet://103.229.73.110:465
   ```

8. **✅ Jika n8n self-hosted, cek firewall:**
   ```bash
   # Cek iptables/firewalld
   sudo iptables -L -n | grep 465
   sudo firewall-cmd --list-all
   ```

### Error: "Couldn't connect with these settings"

1. **Test dengan script test:**
   ```bash
   node test-smtp-connection.js
   ```

2. **Gunakan IP langsung** daripada domain

3. **Cek apakah IP bisa diakses dari server n8n**

4. **Pastikan password benar** - Password case-sensitive

5. **Coba port alternatif:**
   - Jika port 465 gagal, coba 587 dengan SSL/TLS = No

6. **Aktifkan "Allow Self-Signed Certificates"** - Ini penting!

7. **Cek firewall/network:**
   - Pastikan port 465/587 tidak diblokir
   - Jika menggunakan VPN, coba disable

## Catatan Penting

- ✅ **Gunakan IP langsung** (`103.229.73.110`) untuk menghindari masalah DNS Cloudflare
- ✅ **Aktifkan "Allow Self-Signed Certificates"** di n8n
- ✅ **Port 465** menggunakan SSL/TLS langsung
- ✅ **Port 587** menggunakan STARTTLS (SSL/TLS = No)

