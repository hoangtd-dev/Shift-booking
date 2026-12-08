/* Đọc APP_USERNAME / APP_PASSWORD trong .env và tạo auth-config.js (chỉ chứa mã băm).
   Chạy lại mỗi khi đổi .env:  node build-auth.js */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
  console.error('Chưa có file .env. Chép .env.example thành .env rồi điền tài khoản.');
  process.exit(1);
}

const env = {};
for (const line of fs.readFileSync(envPath, 'utf8').replace(/^﻿/, '').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
  if (m) env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
}

const { APP_USERNAME: username, APP_PASSWORD: password } = env;
if (!username || !password) {
  console.error('.env cần có APP_USERNAME và APP_PASSWORD.');
  process.exit(1);
}

const salt = crypto.randomBytes(16);
const iterations = 310000;
const hash = crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256');
const config = { username, salt: salt.toString('hex'), iterations, hash: hash.toString('hex') };

fs.writeFileSync(path.join(__dirname, 'auth-config.js'),
  `/* File tự tạo bởi build-auth.js, không sửa tay. */\nthis.AUTH_CONFIG = ${JSON.stringify(config)};\n`);
console.log('Đã tạo auth-config.js. Tải lại trang để đăng nhập.');
