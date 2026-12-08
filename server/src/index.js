import http from 'node:http';
import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createStore } from './store.js';

try { process.loadEnvFile(new URL('../.env', import.meta.url).pathname); } catch { /* dùng biến môi trường sẵn có */ }

const config = readConfig();
const port = Number(process.env.PORT) || 4000;
http.createServer(createApp(config, createStore(config))).listen(port, () => console.log(`Server chạy ở cổng ${port}`));
