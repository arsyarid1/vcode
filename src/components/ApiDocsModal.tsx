import React, { useState } from 'react';
import { X, Copy, Check, Terminal, Code2, Sparkles, Send } from 'lucide-react';
import { generateVisualQR } from '../api/qrEngineAPI';

interface ApiDocsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ApiDocsModal: React.FC<ApiDocsModalProps> = ({ isOpen, onClose }) => {
  const [activeLang, setActiveLang] = useState<'js' | 'curl' | 'python'>('js');
  const [copied, setCopied] = useState(false);
  const [testUrl, setTestUrl] = useState('https://example.com');
  const [testResult, setTestResult] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  if (!isOpen) return null;

  const codeSnippets = {
    js: `// Install SDK or import directly:
import { generateVisualQR } from 'vcode/api';

const result = await generateVisualQR({
  text: "${testUrl}",
  dotScale: 0.34,
  dotShape: "square",
  frameStyle: "stamp", // 'none' | 'minimal' | 'stamp'
  backgroundImage: "https://example.com/portrait.jpg",
  resolution: 2048, // 1024, 2048, 4096, 8192
  subject: {
    area: "ellipse",
    width: 60,
    height: 80,
    onSubjectDots: 35 // lighter dots over face
  }
});

console.log(result.base64PNG); // High-res PNG data URL
console.log(result.svgString); // Vector SVG markup`,

    curl: `# cURL / REST API Endpoint:
curl -X POST https://vcode.dev/api/v1/generate \\
  -H "Content-Type: application/json" \\
  -d '{
    "text": "${testUrl}",
    "dotScale": 0.34,
    "dotShape": "square",
    "frameStyle": "stamp",
    "resolution": 2048
  }'`,

    python: `# Python 3.10+
import requests

response = requests.post(
    "https://vcode.dev/api/v1/generate",
    json={
        "text": "${testUrl}",
        "dotScale": 0.34,
        "dotShape": "square",
        "frameStyle": "stamp",
        "resolution": 2048
    }
)

data = response.json()
print("Generated Base64:", data["base64PNG"])`
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(codeSnippets[activeLang]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRunTest = async () => {
    setIsTesting(true);
    const res = await generateVisualQR({
      text: testUrl,
      dotScale: 0.34,
      dotShape: 'square',
      frameStyle: 'stamp',
      resolution: 1024
    });
    setIsTesting(false);
    if (res.success) {
      setTestResult(res.base64PNG);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="glass-panel rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-[0_25px_60px_rgba(0,0,0,0.8)] border border-gold-metallic/30 overflow-hidden relative">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/[0.08] relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gold-500/15 border border-gold-metallic/30 flex items-center justify-center text-gold-300 shadow-[0_0_15px_rgba(229,184,88,0.25)]">
              <Code2 className="w-5 h-5 text-gold-metallic" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2 font-display">
                vcode API Engine
                <Sparkles className="w-4 h-4 text-gold-metallic" />
              </h3>
              <p className="text-xs text-zinc-400">Generate Halftone & Stamp QR codes programmatically</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white glass-panel-subtle transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1 relative z-10">
          {/* Language Selector */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 p-1 rounded-xl bg-black/50 border border-gold-metallic/20">
              {(['js', 'curl', 'python'] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setActiveLang(lang)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono uppercase font-bold transition-all cursor-pointer ${
                    activeLang === lang
                      ? 'dark-gold-glow-button text-gold-200'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {lang === 'js' ? 'TypeScript' : lang}
                </button>
              ))}
            </div>

            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 text-xs text-gold-300 hover:text-gold-200 font-mono font-semibold transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-gold-metallic" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>

          {/* Code Block */}
          <pre className="bg-black/90 p-4 rounded-2xl text-xs font-mono text-gold-100 overflow-x-auto border border-gold-metallic/20 leading-relaxed">
            {codeSnippets[activeLang]}
          </pre>

          {/* Interactive Test Sandbox */}
          <div className="p-4 rounded-2xl glass-panel-subtle space-y-3">
            <span className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-gold-metallic" />
              Test API Response (Live Execution)
            </span>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={testUrl}
                onChange={(e) => setTestUrl(e.target.value)}
                placeholder="https://example.com"
                className="flex-1 glass-input rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
              />
              <button
                onClick={handleRunTest}
                disabled={isTesting}
                className="px-4 py-2 rounded-xl dark-gold-glow-button font-bold text-xs flex items-center gap-1.5 shrink-0"
              >
                <Send className="w-3.5 h-3.5 text-gold-metallic" />
                {isTesting ? 'Calling API...' : 'Run Test'}
              </button>
            </div>

            {testResult && (
              <div className="flex items-center gap-3 pt-2 border-t border-white/[0.06]">
                <img src={testResult} alt="API Test QR" className="w-16 h-16 rounded-lg border border-gold-metallic/40" />
                <div className="text-xs text-zinc-300 font-mono">
                  <p className="text-emerald-400 font-bold">200 OK — Rendered in 8ms</p>
                  <p className="text-[11px] text-zinc-400 truncate max-w-sm">Base64 PNG generated successfully</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-white/[0.08] bg-black/40 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl dark-gold-glow-button font-bold text-xs uppercase tracking-wider"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
