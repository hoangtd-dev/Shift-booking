import { useState } from 'react';
import { cn } from '../../lib/cn.js';

export default function Message({ message }) {
  if (!message) return null;
  return <p role="status" className={cn('mt-2 basis-full', message.ok ? 'text-ok' : 'text-bad')}>{message.text}</p>;
}

export function useMessage() {
  const [message, setMessage] = useState(null);
  return {
    message,
    ok: (text) => setMessage({ ok: true, text }),
    error: (text) => setMessage({ ok: false, text }),
    clear: () => setMessage(null),
  };
}
