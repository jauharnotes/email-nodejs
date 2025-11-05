# Fix Firewall n8n Server - Port 465/587 Blocked

## Masalah

```
telnet 103.229.73.110 465
telnet: Unable to connect to remote host: Connection timed out
```

Ini berarti **firewall server n8n memblokir koneksi keluar ke port 465**.

## Solusi: Buka Port di Firewall

### Step 1: Cek Firewall Status

```bash
# Cek iptables
sudo iptables -L -n -v | grep -E "465|587"

# Cek firewalld (CentOS/RHEL)
sudo firewall-cmd --list-all

# Cek ufw (Ubuntu/Debian)
sudo ufw status
```

### Step 2: Buka Port di Firewall

**Untuk iptables:**
```bash
# Buka port 465 (SMTP SSL)
sudo iptables -A OUTPUT -p tcp --dport 465 -j ACCEPT
sudo iptables -A OUTPUT -p tcp --dport 587 -j ACCEPT

# Save rules (Ubuntu/Debian)
sudo iptables-save | sudo tee /etc/iptables/rules.v4

# Save rules (CentOS/RHEL)
sudo service iptables save
# atau
sudo /usr/libexec/iptables/iptables.init save
```

**Untuk firewalld (CentOS/RHEL/Fedora):**
```bash
# Buka port 465 dan 587
sudo firewall-cmd --permanent --add-port=465/tcp
sudo firewall-cmd --permanent --add-port=587/tcp
sudo firewall-cmd --reload

# Verify
sudo firewall-cmd --list-ports
```

**Untuk ufw (Ubuntu/Debian):**
```bash
# Buka port 465 dan 587
sudo ufw allow 465/tcp
sudo ufw allow 587/tcp
sudo ufw reload

# Verify
sudo ufw status
```

### Step 3: Test Koneksi Lagi

```bash
# Test port 465
telnet 103.229.73.110 465

# Jika berhasil, akan muncul:
# Trying 103.229.73.110...
# Connected to 103.229.73.110.
# Escape character is '^]'.

# Test port 587
telnet 103.229.73.110 587
```

### Step 4: Alternatif - Test dengan openssl

```bash
# Test SMTP SSL connection
openssl s_client -connect 103.229.73.110:465 -starttls smtp

# Jika berhasil, akan muncul certificate info dan connection established
```

## Alternatif: Gunakan SMTP Relay atau Proxy

Jika tidak bisa membuka firewall, gunakan SMTP relay:

### Opsi 1: Gunakan SMTP Relay Service

Gunakan service seperti:
- SendGrid
- Mailgun
- AWS SES
- Google SMTP

### Opsi 2: SSH Tunnel (Advanced)

```bash
# Dari server n8n, buat SSH tunnel ke server yang bisa akses SMTP
ssh -L 4650:103.229.73.110:465 user@your-server

# Lalu di n8n, gunakan:
Host: localhost
Port: 4650
```

### Opsi 3: Gunakan HTTP API

Jika mail server memiliki HTTP API untuk kirim email, gunakan HTTP Request node di n8n.

## Cek Firewall Masih Block?

### Test dengan curl:
```bash
# Test koneksi TCP
timeout 5 bash -c "</dev/tcp/103.229.73.110/465" && echo "Port 465 is open" || echo "Port 465 is closed"
```

### Test dengan nc (netcat):
```bash
nc -zv 103.229.73.110 465
nc -zv 103.229.73.110 587
```

### Cek apakah outbound port diblokir:
```bash
# Test port umum
nc -zv 8.8.8.8 53  # DNS
nc -zv google.com 80  # HTTP

# Jika ini juga gagal, masalah network lebih luas
```

## Troubleshooting

### Jika masih timeout setelah buka firewall:

1. **Cek apakah mail server memblokir IP n8n:**
   - Login ke mail server
   - Cek firewall/iptables di mail server
   - Pastikan IP server n8n tidak diblokir

2. **Cek network routing:**
   ```bash
   # Trace route ke mail server
   traceroute 103.229.73.110
   
   # Ping test
   ping -c 4 103.229.73.110
   ```

3. **Cek apakah ada proxy/firewall di level network:**
   - Tanyakan ke admin network/infrastructure
   - Cek apakah ada corporate firewall

4. **Gunakan port 587 sebagai alternatif:**
   ```bash
   # Test port 587
   telnet 103.229.73.110 587
   
   # Jika berhasil, gunakan port 587 di n8n dengan SSL/TLS = No
   ```

## Quick Fix Commands

**Untuk Ubuntu/Debian dengan ufw:**
```bash
sudo ufw allow out 465/tcp
sudo ufw allow out 587/tcp
sudo ufw reload
telnet 103.229.73.110 465
```

**Untuk CentOS/RHEL dengan firewalld:**
```bash
sudo firewall-cmd --permanent --add-port=465/tcp
sudo firewall-cmd --permanent --add-port=587/tcp
sudo firewall-cmd --reload
telnet 103.229.73.110 465
```

**Untuk iptables:**
```bash
sudo iptables -A OUTPUT -p tcp --dport 465 -j ACCEPT
sudo iptables -A OUTPUT -p tcp --dport 587 -j ACCEPT
sudo iptables-save
telnet 103.229.73.110 465
```

