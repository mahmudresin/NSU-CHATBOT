"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  Upload,
  Link2,
  Trash2,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Database,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  adminGetStatus,
  adminGetDocuments,
  adminIngestUrl,
  adminUploadDocument,
  adminDeleteDocument,
  adminReindexDocument,
} from "@/lib/api";
import { useAppStore } from "@/lib/store";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { Document } from "@/types";
import Link from "next/link";

const CATEGORIES = ["general", "academic", "policy", "calendar", "admissions", "fees", "facilities", "faq"];

export function AdminPanel() {
  const { adminKey, setAdminKey } = useAppStore();
  const [inputKey, setInputKey] = useState("");
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    if (adminKey) setInputKey(adminKey);
  }, [adminKey]);
  const [status, setStatus] = useState<Record<string, unknown> | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [urlCategory, setUrlCategory] = useState("general");
  const [urlTitle, setUrlTitle] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadCategory, setUploadCategory] = useState("general");
  const [ingesting, setIngesting] = useState(false);

  const authenticate = async () => {
    try {
      setLoading(true);
      const st = await adminGetStatus(inputKey);
      setAdminKey(inputKey);
      setStatus(st as Record<string, unknown>);
      setAuthenticated(true);
      await loadDocuments(inputKey);
    } catch {
      toast({ title: "Authentication failed", description: "Invalid admin key.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const loadDocuments = async (key = adminKey) => {
    try {
      const docs = await adminGetDocuments(key);
      setDocuments(docs);
    } catch {
      toast({ title: "Failed to load documents", variant: "destructive" });
    }
  };

  const handleIngestUrl = async () => {
    if (!urlInput.trim()) return;
    setIngesting(true);
    try {
      const result = await adminIngestUrl(adminKey, urlInput.trim(), urlCategory, urlTitle || undefined);
      toast({ title: `✅ Ingested: ${result.title}`, description: `${result.chunk_count} chunks indexed.` });
      setUrlInput("");
      setUrlTitle("");
      await loadDocuments();
    } catch (e: unknown) {
      toast({ title: "Ingestion failed", description: (e as Error).message, variant: "destructive" });
    } finally {
      setIngesting(false);
    }
  };

  const handleUpload = async () => {
    if (!uploadFile) return;
    setIngesting(true);
    try {
      const result = await adminUploadDocument(adminKey, uploadFile, uploadCategory);
      toast({ title: `✅ Uploaded: ${result.title}`, description: `${result.chunk_count} chunks indexed.` });
      setUploadFile(null);
      await loadDocuments();
    } catch (e: unknown) {
      toast({ title: "Upload failed", description: (e as Error).message, variant: "destructive" });
    } finally {
      setIngesting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this document and all its embeddings?")) return;
    try {
      await adminDeleteDocument(adminKey, id);
      setDocuments((docs) => docs.filter((d) => d.id !== id));
      toast({ title: "Document deleted" });
    } catch {
      toast({ title: "Delete failed", variant: "destructive" });
    }
  };

  const handleReindex = async (id: number) => {
    setIngesting(true);
    try {
      const res = await adminReindexDocument(adminKey, id);
      if (res.status === "indexed") {
        toast({ title: "Document re-indexed", description: `Version ${res.version} (${res.chunk_count} chunks)` });
      } else {
        toast({ title: "Re-index failed", description: res.error_message || "Unknown error", variant: "destructive" });
      }
      await loadDocuments();
    } catch (e: unknown) {
      toast({ title: "Re-index failed", description: (e as Error).message, variant: "destructive" });
    } finally {
      setIngesting(false);
    }
  };

  const statusColor = (s: string) => {
    if (s === "indexed") return "text-green-600 dark:text-green-400";
    if (s === "failed") return "text-red-500";
    return "text-amber-500";
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="relative w-28 h-28 rounded-2xl bg-white p-2 shadow-sm border border-border">
                <Image src="/brand/nsu-logo.png" alt="NSU Logo" fill className="object-contain p-1" />
              </div>
            </div>
            <h1 className="text-2xl font-semibold">NSU AI Admin</h1>
            <p className="text-muted-foreground text-sm mt-1">Knowledge Base Management</p>
          </div>

          <div className="bg-card border border-border rounded-xl p-6 shadow-soft">
            <div className="flex items-center gap-2 mb-4 text-sm text-muted-foreground">
              <ShieldCheck size={16} />
              Enter your admin API key
            </div>
            <input
              type="password"
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && authenticate()}
              placeholder="Admin API key..."
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm outline-none focus:border-primary transition-colors mb-3"
            />
            <button
              onClick={authenticate}
              disabled={loading || !inputKey.trim()}
              className="w-full py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 size={15} className="animate-spin" /> : <ShieldCheck size={15} />}
              {loading ? "Authenticating..." : "Sign In"}
            </button>
            <p className="text-xs text-muted-foreground mt-3 text-center">
              Set ADMIN_API_KEY in backend .env
            </p>
          </div>

          <div className="text-center mt-4 flex items-center justify-center gap-4">
            <Link href="/" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1">
              <ArrowLeft size={13} /> Landing Page
            </Link>
            <Link href="/chat" className="text-sm text-accent hover:underline">
              Open Chat →
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  const st = status as Record<string, unknown> | null;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background/90 backdrop-blur-sm px-3.5 sm:px-6 py-3 sm:py-4 flex flex-wrap items-center gap-2.5 sm:gap-4">
        <div className="relative w-11 h-11 sm:w-14 sm:h-14 rounded-xl bg-white p-1 border border-border flex-shrink-0">
          <Image src="/brand/nsu-logo.png" alt="NSU" fill className="object-contain p-0.5" />
        </div>
        <div className="min-w-0">
          <h1 className="font-semibold text-sm">NSU AI Admin</h1>
          <p className="text-xs text-muted-foreground">Knowledge Management</p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2.5 sm:gap-3">
          <div className={cn("flex items-center gap-1.5 text-xs max-w-[140px] sm:max-w-none truncate", st?.ollama_connected ? "text-green-600" : "text-red-500")}>
            {st?.ollama_connected ? <Wifi size={13} className="flex-shrink-0" /> : <WifiOff size={13} className="flex-shrink-0" />}
            <span className="truncate">{st?.ollama_connected ? `${st.model}` : "AI Offline"}</span>
          </div>
          <Link href="/chat" className="text-xs text-accent hover:underline">
            Chat
          </Link>
          <Link href="/" className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
            <ArrowLeft size={12} /> Home
          </Link>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 space-y-6 sm:space-y-8">
        {st?.ollama_error ? (
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3 flex items-center gap-3 text-sm text-amber-800 dark:text-amber-300">
            <AlertCircle size={16} className="flex-shrink-0" />
            <span>{String(st.ollama_error)}</span>
          </div>
        ) : null}

        {/* Status Cards */}
        {st && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Total Docs", value: st.total_documents },
              { label: "Indexed", value: st.indexed },
              { label: "Pending", value: st.pending },
              { label: "Failed", value: st.failed },
            ].map((card) => (
              <div key={card.label} className="bg-card border border-border rounded-xl p-4 text-center shadow-card">
                <div className="text-2xl font-semibold">{String(card.value ?? 0)}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{card.label}</div>
              </div>
            ))}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          {/* Ingest URL */}
          <div className="bg-card border border-border rounded-xl p-5 shadow-card">
            <h2 className="font-medium text-sm mb-4 flex items-center gap-2">
              <Link2 size={15} className="text-primary" /> Ingest from URL
            </h2>
            <div className="space-y-3">
              <input
                type="url"
                placeholder="https://www.northsouth.edu/..."
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm outline-none focus:border-primary transition-colors"
              />
              <input
                placeholder="Document title (optional)"
                value={urlTitle}
                onChange={(e) => setUrlTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm outline-none focus:border-primary transition-colors"
              />
              <select
                value={urlCategory}
                onChange={(e) => setUrlCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm outline-none focus:border-primary transition-colors"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <button
                onClick={handleIngestUrl}
                disabled={ingesting || !urlInput.trim()}
                className="w-full py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
              >
                {ingesting ? <Loader2 size={14} className="animate-spin" /> : <Link2 size={14} />}
                {ingesting ? "Ingesting..." : "Ingest URL"}
              </button>
            </div>
          </div>

          {/* Upload File */}
          <div className="bg-card border border-border rounded-xl p-5 shadow-card">
            <h2 className="font-medium text-sm mb-4 flex items-center gap-2">
              <Upload size={15} className="text-primary" /> Upload Document
            </h2>
            <div className="space-y-3">
              <div
                className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary/40 transition-colors"
                onClick={() => document.getElementById("file-input")?.click()}
              >
                <input
                  id="file-input"
                  type="file"
                  className="hidden"
                  accept=".pdf,.docx,.txt,.html,.htm"
                  onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                />
                {uploadFile ? (
                  <div>
                    <CheckCircle size={20} className="text-green-500 mx-auto mb-1" />
                    <div className="text-sm font-medium">{uploadFile.name}</div>
                    <div className="text-xs text-muted-foreground">{(uploadFile.size / 1024).toFixed(0)} KB</div>
                  </div>
                ) : (
                  <div>
                    <Upload size={20} className="text-muted-foreground mx-auto mb-1" />
                    <div className="text-sm text-muted-foreground">PDF, DOCX, TXT, HTML</div>
                    <div className="text-xs text-muted-foreground">Max 20MB</div>
                  </div>
                )}
              </div>
              <select
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm outline-none focus:border-primary transition-colors"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <button
                onClick={handleUpload}
                disabled={ingesting || !uploadFile}
                className="w-full py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
              >
                {ingesting ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                {ingesting ? "Uploading..." : "Upload & Index"}
              </button>
            </div>
          </div>
        </div>

        {/* Documents Table */}
        <div className="bg-card border border-border rounded-xl shadow-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="font-medium text-sm flex items-center gap-2">
              <Database size={15} className="text-primary" /> Knowledge Documents ({documents.length})
            </h2>
            <button
              onClick={() => loadDocuments()}
              className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              title="Refresh"
            >
              <RefreshCw size={14} />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Title</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Category</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Chunks</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Status</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {documents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center text-muted-foreground py-8 text-sm">
                      No documents indexed yet. Add a URL or upload a file above.
                    </td>
                  </tr>
                ) : (
                  documents.map((doc) => (
                    <tr key={doc.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-medium text-xs max-w-[220px] truncate">{doc.title}</div>
                        {doc.source_url && (
                          <a
                            href={doc.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] text-primary hover:underline truncate block max-w-[220px]"
                          >
                            {doc.source_url}
                          </a>
                        )}
                        {doc.error_message && (
                          <div className="text-[10px] text-red-500 mt-0.5 truncate max-w-[220px]">{doc.error_message}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{doc.category}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{doc.chunk_count}</td>
                      <td className="px-4 py-3">
                        <span className={cn("text-xs font-medium", statusColor(doc.status || "pending"))}>
                          {doc.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleReindex(doc.id)}
                            disabled={ingesting}
                            className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors disabled:opacity-40"
                            title="Re-index document"
                          >
                            <RefreshCw size={13} />
                          </button>
                          <button
                            onClick={() => handleDelete(doc.id)}
                            className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                            title="Delete document"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
