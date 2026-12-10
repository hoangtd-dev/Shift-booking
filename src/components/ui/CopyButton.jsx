import { useState } from 'react';
import IconButton from './IconButton.jsx';

// Bấm để chép `text`; đổi thành dấu tích trong 1,5 giây
export default function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      prompt('Copy the name:', text);
    }
  };
  return <IconButton icon={copied ? 'save' : 'copy'} label={copied ? 'Copied' : `Copy ${text}`} onClick={copy} />;
}
