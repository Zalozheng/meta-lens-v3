import { useEffect, useState } from 'react';

let push: ((msg: string, kind?: 'ok' | 'err' | 'info') => void) | null = null;

export function toast(msg: string, kind: 'ok' | 'err' | 'info' = 'info') {
  push?.(msg, kind);
}

interface T {
  id: number;
  msg: string;
  kind: 'ok' | 'err' | 'info';
}

export default function Toaster() {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    let seq = 0;
    push = (msg, kind = 'info') => {
      const id = ++seq;
      setItems((xs) => [...xs, { id, msg, kind }]);
      setTimeout(() => setItems((xs) => xs.filter((t) => t.id !== id)), 2600);
    };
    return () => {
      push = null;
    };
  }, []);
  return (
    <div className="toaster">
      {items.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`}>
          {t.msg}
        </div>
      ))}
    </div>
  );
}
