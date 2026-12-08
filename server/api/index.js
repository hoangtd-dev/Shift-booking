// Điểm vào khi deploy lên Vercel
import { createApp } from '../src/app.js';
import { readConfig } from '../src/config.js';
import { createStore } from '../src/store.js';

const config = readConfig();
export default createApp(config, createStore(config));
