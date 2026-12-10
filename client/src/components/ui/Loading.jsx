import { useState } from 'react';

/* run(text, work): hiện vòng quay khi chạy `work`, giữ tối thiểu 0,4 giây để không chớp nháy. */
export function useLoading() {
  const [text, setText] = useState('');
  const run = async (label, work) => {
    setText(label);
    const minimum = new Promise((r) => setTimeout(r, 400));
    try {
      await new Promise((r) => setTimeout(r, 30)); // để trình duyệt kịp vẽ
      return await work();
    } finally {
      await minimum;
      setText('');
    }
  };
  const overlay = text && (
    <div role="status" className="fixed inset-0 z-100 flex flex-col items-center justify-center gap-3.5 bg-bg/75">
      <div className="size-10 animate-spin rounded-full border-3 border-line-strong border-t-brand" />
      <span>{text}</span>
    </div>
  );
  return { run, overlay };
}
