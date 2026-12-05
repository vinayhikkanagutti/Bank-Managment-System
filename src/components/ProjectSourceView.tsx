import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { bankApi } from '../lib/api';
import type { ProjectFile } from '../types/bank';

interface ProjectSourceViewProps {
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function ProjectSourceView({ onNotify }: ProjectSourceViewProps) {
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>('backend/main.c');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadFiles() {
      setLoading(true);
      try {
        const res = await bankApi.getProjectFiles();
        if (!active) return;
        setFiles(res.files);
      } catch (err) {
        if (!active) return;
        onNotify('error', err instanceof Error ? err.message : 'Failed to load source files.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadFiles();
    return () => {
      active = false;
    };
  }, [onNotify]);

  const activeFile = files.find((f) => f.relativePath === selectedPath) || files[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      onNotify('success', `Copied ${activeFile.relativePath} to clipboard.`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('error', 'Clipboard copy failed.');
    }
  };

  const handleDownload = (file: ProjectFile) => {
    const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = file.relativePath.split('/').pop() || 'file.txt';
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
          C Backend &amp; Windows VS Code Project Files
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Every API call in this dashboard is served live by the compiled C HTTP server in{' '}
          <span className="font-mono-tabular text-slate-900">Bank_Management_System/backend/</span>{' '}
          persisting to <span className="font-mono-tabular text-slate-900">data/*.csv</span>.
        </p>

        <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
          <div className="font-semibold text-[#0B1F3A]">Windows VS Code Compile Command (MinGW-w64)</div>
          <pre className="mt-2 overflow-x-auto font-mono-tabular text-xs text-slate-900">
            gcc -Wall -Wextra -std=c11 backend/main.c backend/account.c backend/banking.c -o backend/bank_server.exe -lws2_32
          </pre>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* File Tree */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 lg:col-span-4">
          <div className="mb-3 px-2 text-xs font-semibold text-slate-500">
            Bank_Management_System/
          </div>
          {loading ? (
            <div className="px-2 py-4 text-sm text-slate-500">Loading project tree...</div>
          ) : (
            <ul className="space-y-1">
              {files.map((file) => {
                const isSelected = activeFile?.relativePath === file.relativePath;
                return (
                  <li key={file.relativePath}>
                    <button
                      type="button"
                      onClick={() => setSelectedPath(file.relativePath)}
                      className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left font-mono-tabular text-xs transition-colors ${
                        isSelected
                          ? 'bg-blue-600 font-medium text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <FileCode2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{file.relativePath}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Code Viewer */}
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
            <span className="font-mono-tabular text-xs font-semibold text-[#0B1F3A]">
              {activeFile ? activeFile.path : 'Select a file'}
            </span>
            {activeFile && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 whitespace-nowrap hover:bg-slate-100"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload(activeFile)}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 whitespace-nowrap hover:bg-slate-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </button>
              </div>
            )}
          </div>
          <pre className="max-h-[540px] overflow-auto bg-[#081529] p-5 font-mono-tabular text-xs leading-relaxed text-slate-100">
            <code>{activeFile ? activeFile.content : ''}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
