/* Tạo auth-config.js (chỉ chứa mã băm) từ APP_USERNAME / APP_PASSWORD.
   Trên máy: điền .env rồi chạy  node build-auth.js
   Trên Vercel: đặt Environment Variables, vercel.json tự chạy file này khi deploy. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Biến môi trường được ưu tiên; không có thì đọc từ .env
const envPath = path.join(__dirname, '.env');
const file = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
const env = {};
for (const line of file.split(/\r?\n/)) {
  const m = line.trim().match(/^([A-Z_]+)\s*=\s*(.*)$/);
  if (m) env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
}

const username = process.env.APP_USERNAME || env.APP_USERNAME;
const password = process.env.APP_PASSWORD || env.APP_PASSWORD;
if (!username || !password) {
  console.error('Thiếu APP_USERNAME / APP_PASSWORD (trong .env hoặc Environment Variables).');
  process.exit(1);
}

const salt = crypto.randomBytes(16);
const iterations = 310000;
const hash = crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256');
const config = { username, salt: salt.toString('hex'), iterations, hash: hash.toString('hex') };

fs.writeFileSync(path.join(__dirname, 'auth-config.js'),
  `/* File tự tạo bởi build-auth.js, không sửa tay. */\nthis.AUTH_CONFIG = ${JSON.stringify(config)};\n`);
console.log('Đã tạo auth-config.js.');

// --dist: gom đúng các file của web vào dist/ để deploy
if (process.argv.includes('--dist')) {
  const dist = path.join(__dirname, 'dist');
  fs.mkdirSync(dist, { recursive: true });
  for (const name of ['index.html', 'style.css', 'logic.js', 'app.js', 'auth.js', 'auth-config.js', 'vendor']) {
    fs.cpSync(path.join(__dirname, name), path.join(dist, name), { recursive: true });
  }
  console.log('Đã tạo thư mục dist/.');
}
