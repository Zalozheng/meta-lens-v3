import { useEffect, useState } from 'react';
import {
  type Provider,
  type Settings,
  DEFAULTS,
  loadSettings,
  saveSettings,
  defaultSettings,
} from '@/lib/settings';
import { chat } from '@/lib/llm';

export default function SettingsModal({ onClose }: { onClose: () => void }) {
  const [s, setS] = useState<Settings>(defaultSettings);
  const [loaded, setLoaded] = useState(false);
  const [test, setTest] = useState<{ state: 'idle' | 'run' | 'ok' | 'err'; msg?: string }>({
    state: 'idle',
  });

  useEffect(() => {
    loadSettings().then((v) => {
      setS(v);
      setLoaded(true);
    });
  }, []);

  const setProvider = (p: Provider) => {
    setS((cur) => ({
      ...cur,
      provider: p,
      apiBase: DEFAULTS[p].apiBase,
      model: cur.model && p === cur.provider ? cur.model : DEFAULTS[p].model,
    }));
  };

  const save = async () => {
    await saveSettings(s);
    onClose();
  };

  const runTest = async () => {
    setTest({ state: 'run' });
    try {
      const out = await chat(s, [
        { role: 'system', content: '用一个字回答“在”。' },
        { role: 'user', content: 'ping' },
      ]);
      setTest({ state: 'ok', msg: out.slice(0, 120) || '(空响应)' });
    } catch (e) {
      setTest({ state: 'err', msg: (e as Error).message });
    }
  };

  if (!loaded) return null;

  return (
    <div className="modal-mask" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-hdr">
          <b>模型设置</b>
          <button className="ibtn sm" onClick={onClose} title="关闭">
            ✕
          </button>
        </div>

        <div className="form">
          <label>
            <span>Provider</span>
            <div className="seg">
              {(['openai', 'anthropic', 'ollama'] as Provider[]).map((p) => (
                <button
                  key={p}
                  className={`seg-btn ${s.provider === p ? 'on' : ''}`}
                  onClick={() => setProvider(p)}
                >
                  {p}
                </button>
              ))}
            </div>
          </label>

          <label>
            <span>API Base</span>
            <input
              value={s.apiBase}
              onChange={(e) => setS({ ...s, apiBase: e.target.value })}
              placeholder={DEFAULTS[s.provider].apiBase}
            />
          </label>

          <label>
            <span>API Key {s.provider === 'ollama' && <em className="muted">(本地可留空)</em>}</span>
            <input
              type="password"
              value={s.apiKey}
              onChange={(e) => setS({ ...s, apiKey: e.target.value })}
              placeholder={s.provider === 'ollama' ? '通常留空' : 'sk-…'}
            />
          </label>

          <label>
            <span>Model</span>
            <input
              value={s.model}
              onChange={(e) => setS({ ...s, model: e.target.value })}
              placeholder={DEFAULTS[s.provider].model}
            />
          </label>

          <label>
            <span>Temperature · {s.temperature.toFixed(1)}</span>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.1}
              value={s.temperature}
              onChange={(e) => setS({ ...s, temperature: parseFloat(e.target.value) })}
            />
          </label>

          <label>
            <span>System Prompt</span>
            <textarea
              rows={3}
              value={s.systemPrompt}
              onChange={(e) => setS({ ...s, systemPrompt: e.target.value })}
            />
          </label>

          <div className="test-row">
            <button className="ibtn" onClick={runTest} disabled={test.state === 'run'}>
              {test.state === 'run' ? '测试中…' : '连接测试'}
            </button>
            {test.state === 'ok' && <span className="ok">✓ {test.msg}</span>}
            {test.state === 'err' && <span className="err">✗ {test.msg}</span>}
          </div>
        </div>

        <div className="modal-ftr">
          <button className="ibtn" onClick={onClose}>
            取消
          </button>
          <button className="ibtn primary" onClick={save}>
            保存
          </button>
        </div>
      </div>
    </div>
  );
}
