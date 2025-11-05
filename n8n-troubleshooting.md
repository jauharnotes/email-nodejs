# Troubleshooting n8n SMTP Timeout

## Masalah: Script Test Berhasil, Tapi n8n Timeout

Jika `node test-smtp-connection.js` berhasil tapi n8n masih error "Timed out while connecting to server", ikuti langkah berikut:

## ✅ Checklist Perbaikan

### 1. Pastikan Node yang Benar

**Di n8n, gunakan:**
- ✅ **"Send Email"** node (untuk SMTP)
- ❌ BUKAN **"IMAP Email"** (untuk membaca email)

**Error stack trace menunjukkan `imap`?** Berarti Anda menggunakan node yang salah!

### 2. Konfigurasi yang HARUS Digunakan

**Gunakan IP langsung, bukan domain:**

```
Host: 103.229.73.110
Port: 465
SSL/TLS: Yes
User: jauharuddin@idbrilian.com
Password: hBg#oFH!Gllu
Allow Self-Signed Certificates: Yes ✅
```

### 3. Test dari Server n8n

Jika n8n self-hosted, test koneksi dari server tersebut:

```bash
# SSH ke server n8n
ssh user@your-n8n-server

# Test koneksi SMTP
telnet 103.229.73.110 465
# atau
nc -zv 103.229.73.110 465
```

**Jika gagal:**
- Firewall server n8n memblokir port 465/587
- Network path tidak bisa mencapai mail server

### 4. Alternatif Konfigurasi

**Jika port 465 timeout, coba port 587:**

```
Host: 103.229.73.110
Port: 587
SSL/TLS: No
User: jauharuddin@idbrilian.com
Password: hBg#oFH!Gllu
Allow Self-Signed Certificates: Yes ✅
```

### 5. Cek Firewall Server n8n

Jika n8n self-hosted:

```bash
# Cek iptables
sudo iptables -L -n | grep -E "465|587"

# Cek firewalld (CentOS/RHEL)
sudo firewall-cmd --list-all | grep -E "465|587"

# Cek ufw (Ubuntu)
sudo ufw status | grep -E "465|587"
```

**Jika port diblokir, buka port:**
```bash
# iptables
sudo iptables -A OUTPUT -p tcp --dport 465 -j ACCEPT
sudo iptables -A OUTPUT -p tcp --dport 587 -j ACCEPT

# firewalld
sudo firewall-cmd --permanent --add-port=465/tcp
sudo firewall-cmd --permanent --add-port=587/tcp
sudo firewall-cmd --reload

# ufw
sudo ufw allow 465/tcp
sudo ufw allow 587/tcp
```

### 6. Cek Network Path

Test dari server n8n ke mail server:

```bash
# Test koneksi TCP
timeout 10 bash -c "</dev/tcp/103.229.73.110/465" && echo "Port 465 is open" || echo "Port 465 is closed"

# Test dengan curl
curl -v telnet://103.229.73.110:465

# Test dengan openssl
openssl s_client -connect 103.229.73.110:465 -starttls smtp
```

### 7. Gunakan Custom SMTP Node (Advanced)

Jika masih gagal, pertimbangkan menggunakan **HTTP Request** node dengan custom SMTP API, atau gunakan **Code** node dengan nodemailer:

```javascript
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: '103.229.73.110',
  port: 465,
  secure: true,
  auth: {
    user: 'jauharuddin@idbrilian.com',
    pass: 'hBg#oFH!Gllu'
  },
  connectionTimeout: 60000,
  greetingTimeout: 30000,
  socketTimeout: 60000,
  tls: {
    rejectUnauthorized: false
  }
});

const info = await transporter.sendMail({
  from: 'jauharuddin@idbrilian.com',
  to: $input.item.json.email,
  subject: $input.item.json.subject,
  text: $input.item.json.body
});

return { json: { messageId: info.messageId } };
```

## 🔍 Debug Steps

1. ✅ Pastikan node "Send Email" (bukan IMAP)
2. ✅ Gunakan IP `103.229.73.110` langsung
3. ✅ Port 465 dengan SSL/TLS = Yes
4. ✅ Allow Self-Signed Certificates = Yes
5. ✅ Test dari server n8n: `telnet 103.229.73.110 465`
6. ✅ Cek firewall server n8n
7. ✅ Coba port 587 jika 465 gagal

## 📝 Konfigurasi Final yang Disarankan

```
Host: 103.229.73.110
Port: 465
SSL/TLS: Yes
User: jauharuddin@idbrilian.com
Password: hBg#oFH!Gllu
Allow Self-Signed Certificates: Yes ✅
```

Gunakan konfigurasi ini di n8n "Send Email" node.

