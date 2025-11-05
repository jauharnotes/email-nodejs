require("dotenv").config();
const nodemailer = require("nodemailer");
const dns = require("dns").promises;

// Fungsi untuk resolve IP dari hostname
async function resolveHost(hostname) {
  try {
    const addresses = await dns.resolve4(hostname);
    if (addresses && addresses.length > 0) {
      return addresses[0];
    }
  } catch (error) {
    console.warn(`⚠️  Tidak bisa resolve IP untuk ${hostname}:`, error.message);
  }
  return null;
}

// Fungsi untuk resolve IP dari domain utama (bypass CNAME)
async function resolveDirectIP() {
  // Coba resolve dari domain utama idbrilian.com (bukan mail.idbrilian.com)
  // karena mail.idbrilian.com adalah CNAME ke idbrilian.com
  const mainDomain = "idbrilian.com";
  const ip = await resolveHost(mainDomain);
  if (ip) {
    console.log(`✓ IP dari ${mainDomain}: ${ip}`);
    return ip;
  }
  // Fallback: coba resolve mail.idbrilian.com langsung
  const mailHost = process.env.SMTP_HOST || "mail.idbrilian.com";
  return await resolveHost(mailHost);
}

// Fungsi untuk membuat transporter dengan konfigurasi yang sesuai
function createTransporter(
  portOverride = null,
  useIP = false,
  ipAddress = null
) {
  const port = portOverride
    ? parseInt(portOverride)
    : parseInt(process.env.SMTP_PORT || "465");
  const isSecure = port === 465;

  // Gunakan IP langsung jika tersedia, atau host dari env
  const host =
    useIP && ipAddress
      ? ipAddress
      : process.env.SMTP_HOST || "mail.idbrilian.com";

  const config = {
    host: host,
    port: port,
    secure: isSecure, // true untuk port 465 (SSL), false untuk port 587 (STARTTLS)
    auth: {
      user: process.env.SMTP_USER || "jauharuddin@idbrilian.com",
      pass: process.env.SMTP_PASS, // Password dari environment variable
    },
    // Konfigurasi timeout untuk mengatasi masalah koneksi
    connectionTimeout: 60000, // 60 detik
    greetingTimeout: 30000, // 30 detik
    socketTimeout: 60000, // 60 detik
    // Konfigurasi untuk Cloudflare/proxy
    pool: false, // Nonaktifkan connection pooling jika ada masalah dengan proxy
    tls: {
      // Tidak menolak sertifikat yang tidak valid (opsional, sesuaikan kebutuhan)
      // Jika menggunakan IP, sertifikat mungkin tidak match dengan hostname
      rejectUnauthorized: !useIP, // Allow jika menggunakan IP langsung
      // Servername untuk SNI (penting saat menggunakan IP)
      servername: useIP
        ? process.env.SMTP_HOST || "mail.idbrilian.com"
        : undefined,
    },
    // Opsi untuk direct connection (bypass proxy jika memungkinkan)
    requireTLS: !isSecure, // Hanya untuk STARTTLS (port 587)
    debug: process.env.DEBUG === "true", // Aktifkan debug mode
    logger: process.env.DEBUG === "true", // Log untuk debugging
  };

  if (!portOverride && !useIP) {
    console.log(`📧 Konfigurasi SMTP:`);
    console.log(`   Host: ${config.host}`);
    console.log(`   Port: ${config.port}`);
    console.log(
      `   Secure: ${config.secure} (${isSecure ? "SSL" : "STARTTLS"})`
    );
    console.log(`   User: ${config.auth.user}`);
  }

  return nodemailer.createTransport(config);
}

// Konfigurasi SMTP transporter
const transporter = createTransporter();

// Fungsi untuk mengirim email dengan retry dan fallback port
async function sendEmail(
  to,
  subject,
  text,
  html = null,
  retryPort = null,
  useIP = false,
  ipAddress = null
) {
  try {
    // Buat transporter baru jika retry dengan port alternatif atau IP
    const transporterToUse =
      retryPort || useIP
        ? createTransporter(retryPort, useIP, ipAddress)
        : transporter;

    if (useIP && ipAddress) {
      console.log(`🌐 Menggunakan IP langsung: ${ipAddress} (bypass DNS)`);
    }

    if (retryPort) {
      const port = parseInt(retryPort);
      console.log(
        `🔄 Mencoba dengan port alternatif: ${port} (${
          port === 465 ? "SSL" : "STARTTLS"
        })`
      );
    }

    console.log("🔌 Mencoba koneksi ke server SMTP...");

    // Verifikasi koneksi SMTP dengan timeout
    await Promise.race([
      transporterToUse.verify(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Verification timeout")), 30000)
      ),
    ]);
    console.log("✓ Server SMTP siap untuk mengirim email");

    // Konfigurasi email
    const mailOptions = {
      from: process.env.SMTP_USER || "jauharuddin@idbrilian.com",
      to: to,
      subject: subject,
      text: text,
      html: html || text.replace(/\n/g, "<br>"), // Convert newline to <br> jika html tidak disediakan
    };

    console.log("📤 Mengirim email...");
    // Kirim email dengan timeout
    const info = await Promise.race([
      transporterToUse.sendMail(mailOptions),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Send timeout")), 60000)
      ),
    ]);

    console.log("✓ Email berhasil dikirim!");
    console.log("Message ID:", info.messageId);
    console.log("Response:", info.response);

    return {
      success: true,
      messageId: info.messageId,
      response: info.response,
    };
  } catch (error) {
    console.error("✗ Error saat mengirim email:", error.message);

    // Jika error timeout dan belum coba IP langsung, coba resolve IP dan gunakan IP
    if (
      (error.message.includes("ETIMEDOUT") ||
        error.message.includes("timeout") ||
        error.message.includes("ECONNREFUSED")) &&
      !useIP &&
      !retryPort
    ) {
      console.log(
        "\n⚠️  Koneksi gagal, mencoba resolve IP dari domain utama dan gunakan IP langsung..."
      );
      // Resolve IP dari domain utama (idbrilian.com) karena mail.idbrilian.com adalah CNAME
      const ip = await resolveDirectIP();

      if (ip) {
        console.log(`✓ IP ditemukan: ${ip}`);
        console.log(
          "🔄 Mencoba koneksi menggunakan IP langsung (bypass DNS/Cloudflare proxy)..."
        );
        return sendEmail(to, subject, text, html, null, true, ip);
      } else {
        console.log(
          "⚠️  Tidak bisa resolve IP, mencoba port alternatif 587..."
        );
        return sendEmail(to, subject, text, html, "587", false, null);
      }
    }

    // Jika error timeout dan belum coba port alternatif, coba port 587 (STARTTLS)
    if (
      (error.message.includes("ETIMEDOUT") ||
        error.message.includes("timeout") ||
        error.message.includes("ECONNREFUSED")) &&
      !retryPort &&
      useIP
    ) {
      console.log(
        "\n⚠️  Koneksi dengan IP gagal, mencoba dengan port alternatif 587 (STARTTLS)..."
      );
      return sendEmail(to, subject, text, html, "587", useIP, ipAddress);
    }

    return {
      success: false,
      error: error.message,
      stack: process.env.DEBUG === "true" ? error.stack : undefined,
    };
  }
}

// Contoh penggunaan
if (require.main === module) {
  // Contoh 1: Kirim email sederhana (text)
  const emailTo = process.argv[2] || "recipient@example.com";
  const emailSubject = process.argv[3] || "Test Email dari Node.js";
  const emailText =
    process.argv[4] ||
    "Ini adalah email test dari aplikasi Node.js menggunakan SMTP.";

  sendEmail(emailTo, emailSubject, emailText)
    .then((result) => {
      if (result.success) {
        console.log("\n✓ Email berhasil dikirim!");
        process.exit(0);
      } else {
        console.error("\n✗ Gagal mengirim email:", result.error);
        process.exit(1);
      }
    })
    .catch((error) => {
      console.error("\n✗ Error:", error);
      process.exit(1);
    });
}

// Export fungsi untuk digunakan di file lain
module.exports = { sendEmail, transporter };
