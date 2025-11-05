require("dotenv").config();
const nodemailer = require("nodemailer");
const dns = require("dns").promises;

// Fungsi untuk test koneksi SMTP
async function testSMTPConnection() {
  console.log("🔍 Testing SMTP Connection...\n");

  const configs = [
    {
      name: "Konfigurasi 1: Domain dengan Port 465 (SSL)",
      host: "mail.idbrilian.com",
      port: 465,
      secure: true,
    },
    {
      name: "Konfigurasi 2: IP Langsung dengan Port 465 (SSL)",
      host: "103.229.73.110",
      port: 465,
      secure: true,
      servername: "mail.idbrilian.com", // Untuk SNI
    },
    {
      name: "Konfigurasi 3: Domain dengan Port 587 (STARTTLS)",
      host: "mail.idbrilian.com",
      port: 587,
      secure: false,
      requireTLS: true,
    },
    {
      name: "Konfigurasi 4: IP Langsung dengan Port 587 (STARTTLS)",
      host: "103.229.73.110",
      port: 587,
      secure: false,
      requireTLS: true,
      servername: "mail.idbrilian.com",
    },
  ];

  for (const config of configs) {
    console.log(`\n📧 ${config.name}`);
    console.log(`   Host: ${config.host}`);
    console.log(`   Port: ${config.port}`);
    console.log(`   Secure: ${config.secure}`);

    try {
      const transporter = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: {
          user: process.env.SMTP_USER || "jauharuddin@idbrilian.com",
          pass: process.env.SMTP_PASS,
        },
        connectionTimeout: 10000, // 10 detik untuk test
        greetingTimeout: 5000,
        socketTimeout: 10000,
        tls: {
          rejectUnauthorized: false, // Allow self-signed certificates
          servername: config.servername,
        },
        requireTLS: config.requireTLS || false,
        pool: false,
      });

      console.log("   🔌 Mencoba koneksi...");
      await Promise.race([
        transporter.verify(),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Connection timeout")), 10000)
        ),
      ]);

      console.log("   ✅ KONEKSI BERHASIL! ✅");
      console.log(`   📝 Konfigurasi ini bisa digunakan di n8n:`);
      console.log(`      Host: ${config.host}`);
      console.log(`      Port: ${config.port}`);
      console.log(`      SSL/TLS: ${config.secure ? "Yes" : "No (STARTTLS)"}`);
      console.log(`      Allow Self-Signed Certificates: Yes`);

      // Test kirim email sederhana
      console.log("   📤 Testing kirim email...");
      const testMail = await transporter.sendMail({
        from: process.env.SMTP_USER || "jauharuddin@idbrilian.com",
        to: process.env.SMTP_USER || "jauharuddin@idbrilian.com",
        subject: "Test SMTP Connection",
        text: "Ini adalah email test dari script test-smtp-connection.js",
      });

      console.log("   ✅ EMAIL BERHASIL DIKIRIM!");
      console.log(`   Message ID: ${testMail.messageId}`);

      return {
        success: true,
        config: config,
      };
    } catch (error) {
      console.log(`   ❌ GAGAL: ${error.message}`);
      if (error.code) {
        console.log(`   Error Code: ${error.code}`);
      }
    }
  }

  console.log("\n❌ Semua konfigurasi gagal. Periksa:");
  console.log("   1. DNS record 'mail' di Cloudflare harus DNS only (grey cloud)");
  console.log("   2. Password email sudah benar");
  console.log("   3. Firewall tidak memblokir port 465/587");
  console.log("   4. Server mail sedang aktif");

  return { success: false };
}

// Resolve DNS untuk melihat IP
async function checkDNS() {
  console.log("\n🔍 Checking DNS Resolution...\n");
  try {
    const addresses = await dns.resolve4("mail.idbrilian.com");
    console.log(`✓ mail.idbrilian.com resolves to: ${addresses.join(", ")}`);
    
    const mainDomain = await dns.resolve4("idbrilian.com");
    console.log(`✓ idbrilian.com resolves to: ${mainDomain.join(", ")}`);
    
    if (addresses.includes("103.229.73.110") || mainDomain.includes("103.229.73.110")) {
      console.log("✓ IP server mail (103.229.73.110) ditemukan di DNS");
    } else {
      console.log("⚠️  IP server mail tidak ditemukan di DNS, mungkin diproxy oleh Cloudflare");
    }
  } catch (error) {
    console.log(`✗ DNS resolution error: ${error.message}`);
  }
}

// Main
(async () => {
  console.log("=".repeat(60));
  console.log("SMTP Connection Tester untuk n8n");
  console.log("=".repeat(60));

  await checkDNS();
  const result = await testSMTPConnection();

  if (result.success) {
    console.log("\n" + "=".repeat(60));
    console.log("✅ GUNAKAN KONFIGURASI INI DI N8N:");
    console.log("=".repeat(60));
    console.log(`Host: ${result.config.host}`);
    console.log(`Port: ${result.config.port}`);
    console.log(`SSL/TLS: ${result.config.secure ? "Yes" : "No"}`);
    console.log(`User: ${process.env.SMTP_USER || "jauharuddin@idbrilian.com"}`);
    console.log(`Password: [isi password Anda]`);
    console.log(`Allow Self-Signed Certificates: Yes`);
    console.log("=".repeat(60));
  }

  process.exit(result.success ? 0 : 1);
})();

