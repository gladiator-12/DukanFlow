import React, { useState, useEffect } from 'react';
import { X, Database, Copy, Check, Download, Code } from 'lucide-react';
import { Language } from '../types';
import { getTranslation } from '../i18n';

interface SchemaViewerModalProps {
  language: Language;
  onClose: () => void;
}

export const SchemaViewerModal: React.FC<SchemaViewerModalProps> = ({ language, onClose }) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const [schemaText, setSchemaText] = useState<string>('جاري تحضير ملف الداتابيز...');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/schema.sql')
      .then((res) => res.text())
      .then((text) => setSchemaText(text))
      .catch(() => setSchemaText('تعذر تحميل ملف schema.sql'));
  }, []);

  const handleCopy = () => {
    navigator.clipboard.writeText(schemaText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([schemaText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'schema.sql';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-[2rem] w-full max-w-4xl p-6 sm:p-8 shadow-2xl relative max-h-[85vh] flex flex-col">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">{t('schema_title')}</h3>
              <p className="text-xs text-slate-500 font-medium">MySQL / MariaDB Schema (Tables, Foreign Keys, Triggers & Sample Seeds)</p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={handleCopy}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 flex items-center gap-1.5 transition"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-indigo-600" />}
              <span>{copied ? t('copied') : t('copy_sql')}</span>
            </button>

            <button
              onClick={handleDownload}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/20 transition flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>{t('schema_download')}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Code View */}
        <div className="mt-4 flex-1 bg-slate-900 rounded-2xl p-5 overflow-auto border border-slate-800 font-mono text-xs text-indigo-300 leading-relaxed dir-ltr text-left shadow-inner">
          <pre>{schemaText}</pre>
        </div>

      </div>
    </div>
  );
};
