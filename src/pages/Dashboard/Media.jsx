import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Upload, Trash2, Loader2, AlertCircle, Link as LinkIcon,
  FileText, Image as ImageIcon, Music, Archive, File as FileIcon,
} from 'lucide-react'
import { assetsAPI } from '../../lib/api'
import { useAuthStore } from '../../stores/authStore'
import { useToast } from '../../components/Toast'
import { LoadingState } from '../../components/ux'
import ConfirmModal from '../../components/ConfirmModal'
import { settingsError } from './settings-safety'
import { describeMime, formatBytes, MEDIA_KINDS } from '../../lib/media-kinds'

/**
 * Media // everything this workspace has uploaded.
 *
 * The library existed only inside the capture form builder, which meant files
 * were visible exactly where you were about to use one and nowhere else. There
 * was no answer to "what have I uploaded", no way to clear space without
 * starting to build a widget, and nothing that said which giveaway was handing
 * out which file.
 */

const KIND_ICONS = {
  image: ImageIcon,
  audio: Music,
  document: FileText,
  archive: Archive,
  other: FileIcon,
}

const KIND_LABELS = {
  image: 'Images',
  audio: 'Audio',
  document: 'Documents',
  archive: 'Archives',
  other: 'Other',
}

async function hashFile(file) {
  try {
    if (!globalThis.crypto?.subtle) return undefined
    const buf = await file.arrayBuffer()
    const digest = await crypto.subtle.digest('SHA-256', buf)
    return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('')
  } catch {
    return undefined
  }
}

export default function MediaPage() {
  const { workspaceId, email, role } = useAuthStore()
  return <WorkspaceMedia key={JSON.stringify([workspaceId, email, role])} workspaceId={workspaceId} role={role} />
}

function WorkspaceMedia({ workspaceId, role }) {
  const canEdit = role === 'owner' || role === 'editor'
  const writeLock = useRef(false)
  const mounted = useRef(false)
  const xhrRef = useRef(null)
  const toast = useToast()

  const [assets, setAssets] = useState([])
  const [usage, setUsage] = useState({ used: 0, quota: 0 })
  const [egress, setEgress] = useState({ used: 0, quota: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [search, setSearch] = useState('')
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [deletingId, setDeletingId] = useState(null)
  const [kindFilter, setKindFilter] = useState(null)
  const inputRef = useRef(null)

  useEffect(() => {
    document.title = 'Media | Veloce'
    mounted.current = true
    return () => { mounted.current = false; xhrRef.current?.abort() }
  }, [])

  const load = useCallback(async () => {
    if (!workspaceId) { setLoading(false); return }
    setLoading(true)
    setLoadFailed(false)
    try {
      const { data } = await assetsAPI.list(workspaceId)
      const payload = data?.data ?? data ?? {}
      if (!Array.isArray(payload.assets)) throw new Error('Incomplete media response')
      setAssets(payload.assets)
      setUsage({ used: payload.used_bytes ?? 0, quota: payload.quota_bytes ?? 0 })
      setEgress({
        used: payload.estimated_egress_bytes ?? 0,
        quota: payload.egress_quota_bytes ?? 0,
      })
      setError(null)
    } catch (err) {
      console.error('Failed to load media:', err)
      setLoadFailed(true)
      setError('Could not load your media. Retry before making changes.')
    } finally {
      setLoading(false)
    }
  }, [workspaceId])

  useEffect(() => { load() }, [load])

  async function handleFile(file) {
    if (!file || !workspaceId || !canEdit || loading || loadFailed || writeLock.current) return
    if (file.size <= 0 || file.size > 10 * 1024 * 1024) {
      toast.addToast('Choose a nonempty file up to 10 MB.', 'error')
      if (inputRef.current) inputRef.current.value = ''
      return
    }
    writeLock.current = true
    setError(null)
    setUploading(true)
    setProgress(0)
    try {
      const { data: authData } = await assetsAPI.uploadUrl(workspaceId, {
        filename: file.name,
        mime: file.type || 'application/octet-stream',
        bytes: file.size,
      })
      const auth = authData?.data ?? authData
      if (!mounted.current) return
      if (!auth?.signed_url || !auth?.storage_path) throw new Error('Upload authorization was incomplete.')

      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhrRef.current = xhr
        xhr.timeout = 120000
        xhr.open('PUT', auth.signed_url, true)
        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
        xhr.upload.onprogress = e => {
          if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100))
        }
        xhr.onload = () => (xhr.status >= 200 && xhr.status < 300
          ? resolve()
          : reject(new Error(xhr.status === 400 ? 'Storage rejected that file type.' : `Upload failed (${xhr.status}).`)))
        xhr.onerror = () => reject(new Error('Could not reach file storage.'))
        xhr.onabort = () => reject(new Error('Upload canceled.'))
        xhr.ontimeout = () => reject(new Error('Upload timed out.'))
        xhr.send(file)
      })

      const sha256 = await hashFile(file)
      if (!mounted.current) return
      const { data: createData } = await assetsAPI.create(workspaceId, {
        storage_path: auth.storage_path,
        filename: file.name,
        sha256,
      })
      const created = (createData?.data ?? createData)?.asset
      if (!created?.id) throw new Error('The file was uploaded but registration could not be confirmed. Refresh before retrying.')
      if (mounted.current) {
        toast.addToast(`Uploaded ${created.filename}`, 'success')
        await load()
      }
    } catch (err) {
      if (!mounted.current) return
      const msg = settingsError(err, 'Upload failed.')
      setError(msg)
      toast.addToast(msg, 'error')
    } finally {
      xhrRef.current = null
      writeLock.current = false
      setUploading(false)
      setProgress(0)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function handleDelete(asset) {
    if (!asset || !workspaceId || !canEdit || loading || loadFailed || writeLock.current || asset.used_by?.length) return
    writeLock.current = true
    setConfirmDelete(null)
    setDeletingId(asset.id)
    try {
      await assetsAPI.remove(workspaceId, asset.id)
      if (mounted.current) {
        toast.addToast(`Deleted ${asset.filename}`, 'success')
        await load()
      }
    } catch (err) {
      // A 409 means a giveaway still hands this out, which is the guard doing
      // its job rather than a failure - so the reason is shown, not flattened.
      if (mounted.current) toast.addToast(settingsError(err, 'Could not delete that file.'), 'error')
    } finally {
      writeLock.current = false
      setDeletingId(null)
    }
  }

  async function copyLink(asset) {
    try {
      await navigator.clipboard.writeText(asset.public_url)
      toast.addToast('Link copied', 'success')
    } catch {
      toast.addToast('Could not copy the link', 'error')
    }
  }

  const counts = assets.reduce((acc, a) => {
    const { kind } = describeMime(a.mime)
    acc[kind] = (acc[kind] ?? 0) + 1
    return acc
  }, {})

  const visible = assets.filter(a => (!kindFilter || describeMime(a.mime).kind === kindFilter) && String(a.filename).toLowerCase().includes(search.trim().toLowerCase()))
  const pct = usage.quota ? Math.min(100, Math.round((usage.used / usage.quota) * 100)) : 0
  const egressPct = egress.quota ? Math.min(100, Math.round((egress.used / egress.quota) * 100)) : 0
  const totalClaims = assets.reduce((sum, a) => sum + (a.claims ?? 0), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brutal-muted mb-2">Content</p>
          <h1 className="font-heading text-4xl tracking-tight">Media Library</h1>
          <p className="text-xs font-bold uppercase tracking-wider text-brutal-muted mt-1">
            Manage files shared through capture forms.
          </p>
        </div>

        <div>
          <input
            ref={inputRef}
            type="file"
            id="media-upload"
            className="sr-only"
            disabled={!canEdit || loading || loadFailed || uploading || Boolean(deletingId)}
            onChange={e => handleFile(e.target.files?.[0])}
            /*
              The same set the bucket enforces. Narrowing the picker is a
              courtesy, not the control: storage rejects anything else with a
              400 regardless of what the file dialog offered.
            */
            accept=".pdf,.png,.jpg,.jpeg,.gif,.webp,.epub,.zip,.docx,.mp3,.txt,.csv"
          />
          <label
            htmlFor="media-upload"
            className={`inline-flex items-center gap-2 px-4 py-2.5 border-3 border-brutal-fg bg-brutal-green text-white text-xs font-bold uppercase tracking-wider transition ${
              uploading ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:shadow-brutal'
            }`}
          >
            {uploading
              ? <><Loader2 size={14} className="animate-spin" /> Uploading {progress}%</>
              : <><Upload size={14} /> Upload a file</>}
          </label>
        </div>
      </div>

      {/*
        Two meters, because they answer different questions and only one of them
        can take the site down.

        Storage is "how much room is left" and is enforced at upload. Bandwidth
        is what giveaway downloads spend, it is shared with the database that
        serves the app, and nothing here can enforce it - a subscriber clicking a
        link is not something the library gets to refuse. Showing it is the whole
        point: it is the only warning that arrives before the platform starts
        answering 402.
      */}
      {!loading && !loadFailed && <div className="grid gap-3 sm:grid-cols-2">
        <div className="border border-neutral-200 bg-white p-4">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider mb-2">
            <span>Storage</span>
            <span className={pct >= 90 ? 'text-brutal-red' : 'text-brutal-muted'}>
              {assets.length} {assets.length === 1 ? 'file' : 'files'}
            </span>
          </div>
          <p className="font-heading text-2xl leading-none mb-2">
            {formatBytes(usage.used)} <span className="text-sm text-brutal-muted">of {formatBytes(usage.quota)}</span>
          </p>
          <div className="h-2.5 border-2 border-brutal-fg bg-brutal-bg">
            <div
              className={`h-full transition-all ${pct >= 90 ? 'bg-brutal-red' : 'bg-brutal-green'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-brutal-muted mt-2">
            Up to 10 MB per file
          </p>
        </div>

        <div className="border border-neutral-200 bg-white p-4">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider mb-2">
            <span>Estimated bandwidth this month</span>
            <span className={egressPct >= 80 ? 'text-brutal-red' : 'text-brutal-muted'}>
              {totalClaims.toLocaleString()} {totalClaims === 1 ? 'claim' : 'claims'}
            </span>
          </div>
          <p className="font-heading text-2xl leading-none mb-2">
            {/*
              "Up to", because this is claims multiplied by file size: an upper
              bound rather than a measurement. Repeat downloads can come from
              CDN cache and a recorded click is not a finished download.
            */}
            <span className="text-sm text-brutal-muted">up to </span>
            {formatBytes(egress.used)}
            <span className="text-sm text-brutal-muted"> of {formatBytes(egress.quota)}</span>
          </p>
          <div className="h-2.5 border-2 border-brutal-fg bg-brutal-bg">
            <div
              className={`h-full transition-all ${egressPct >= 80 ? 'bg-brutal-red' : 'bg-brutal-green'}`}
              style={{ width: `${egressPct}%` }}
            />
          </div>
          <p className={`text-[10px] font-bold uppercase tracking-wider mt-2 ${egressPct >= 80 ? 'text-brutal-red' : 'text-brutal-muted'}`}>
            {egressPct >= 80
              ? 'Close to the monthly limit - link large files elsewhere'
              : 'Shared with the rest of Veloce'}
          </p>
        </div>
      </div>}

      <p className="text-[10px] font-bold uppercase tracking-wider text-brutal-muted">
        PDF, images, audio, epub, zip, Word, text or CSV
      </p>

      {uploading && (
        <div className="h-1.5 border-2 border-brutal-fg bg-brutal-bg">
          <div className="h-full bg-brutal-green transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}

      {error && (
        <p className="text-xs font-bold text-brutal-red flex items-start gap-1.5">
          <AlertCircle size={14} className="shrink-0 mt-0.5" /><span>{error}</span>
        </p>
      )}

      <p className="text-xs text-brutal-muted">Uploaded files can be accessed by anyone with the link. Do not upload private or sensitive documents.</p>
      {!canEdit && <p className="text-sm text-brutal-muted">Your role allows viewing files, not uploading or deleting them.</p>}
      {/* Kind filter */}
      {!loading && !loadFailed && assets.length > 0 && (
        <div className="space-y-3">
          <input type="search" aria-label="Search files" placeholder="Search files by name" value={search} onChange={e => setSearch(e.target.value)} className="w-full sm:max-w-sm border border-neutral-300 bg-white px-3 py-2 text-sm" />
          <div className="flex flex-wrap gap-2">
          <button
            aria-pressed={kindFilter === null}
            onClick={() => setKindFilter(null)}
            className={`px-3 py-1.5 border-2 text-[10px] font-bold uppercase tracking-wider transition ${
              kindFilter === null ? 'border-brutal-fg bg-brutal-yellow' : 'border-brutal-fg/30 text-brutal-muted hover:border-brutal-fg'
            }`}
          >
            All {assets.length}
          </button>
          {MEDIA_KINDS.filter(k => counts[k]).map(kind => (
            <button
              key={kind}
              aria-pressed={kindFilter === kind}
              onClick={() => setKindFilter(kind === kindFilter ? null : kind)}
              className={`px-3 py-1.5 border-2 text-[10px] font-bold uppercase tracking-wider transition ${
                kindFilter === kind ? 'border-brutal-fg bg-brutal-yellow' : 'border-brutal-fg/30 text-brutal-muted hover:border-brutal-fg'
              }`}
            >
              {KIND_LABELS[kind]} {counts[kind]}
            </button>
          ))}
          </div>
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading media" />
      ) : loadFailed ? (
        <div role="alert" className="border border-neutral-200 bg-white p-6">
          <p>Media could not be loaded.</p>
          <button type="button" onClick={load} className="mt-3 underline">Retry</button>
        </div>
      ) : !workspaceId ? (
        <p className="text-sm text-brutal-muted">Select a workspace to view its media.</p>
      ) : assets.length === 0 ? (
        <div className="border border-neutral-200 bg-white p-10 text-center">
          <Upload size={28} className="mx-auto text-brutal-muted mb-3" />
          <p className="font-heading text-xl uppercase">Nothing uploaded yet</p>
          <p className="text-xs text-brutal-muted mt-2 max-w-md mx-auto">
            Upload the file you want to hand out in exchange for an email address.
            You can pick it when you build a capture form.
          </p>
        </div>
      ) : visible.length === 0 ? (
        <div className="border border-neutral-200 bg-white p-6 text-sm">No matching files. <button type="button" className="underline" onClick={() => { setSearch(''); setKindFilter(null) }}>Clear filters</button></div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map(asset => {
            const { kind, label } = describeMime(asset.mime)
            const Icon = KIND_ICONS[kind] ?? FileIcon
            const usedBy = asset.used_by ?? []
            return (
              <div key={asset.id} className="border border-neutral-200 bg-white flex flex-col">
                {/*
                  Images preview themselves; everything else gets its type as a
                  badge. A grid of identical file icons is a list with extra
                  steps, and the thumbnail is free - the bucket is public so no
                  signing round trip is needed to show it.
                */}
                <div className="border-b border-neutral-200 h-40 flex items-center justify-center bg-brutal-bg overflow-hidden">
                  {kind === 'image' ? (
                    <img src={asset.public_url} alt={asset.filename} className="max-h-full max-w-full object-contain" loading="lazy" />
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 text-brutal-muted">
                      <Icon size={28} />
                      <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
                    </div>
                  )}
                </div>

                <div className="p-3 flex-1 flex flex-col gap-2">
                  <p className="text-xs font-bold break-words" title={asset.filename}>{asset.filename}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brutal-muted">
                    {label} · {formatBytes(asset.bytes)}
                    {asset.claims > 0 && ` · ${asset.claims.toLocaleString()} claimed`}
                  </p>

                  {usedBy.length > 0 && (
                    <p className="text-[10px] font-bold uppercase tracking-wider text-brutal-green">
                      Given away by {usedBy.map(w => w.name).join(', ')}
                    </p>
                  )}

                  <div className="flex gap-2 mt-auto pt-1">
                    <button
                      onClick={() => copyLink(asset)}
                      className="flex-1 px-2 py-1.5 border-2 border-brutal-fg text-[10px] font-bold uppercase tracking-wider hover:bg-brutal-yellow/20 transition flex items-center justify-center gap-1"
                    >
                      <LinkIcon size={11} /> Copy link
                    </button>
                    <button
                      onClick={() => setConfirmDelete(asset)}
                      disabled={!canEdit || uploading || Boolean(deletingId) || usedBy.length > 0}
                      title={usedBy.length > 0 ? 'A capture form still gives this away' : 'Delete this file'}
                      aria-label={`Delete ${asset.filename}`}
                      className="px-2 py-1.5 border-2 border-brutal-fg text-brutal-red hover:bg-brutal-red/10 disabled:opacity-30 disabled:cursor-not-allowed transition"
                    >
                      {deletingId === asset.id ? <Loader2 size={11} className="animate-spin" /> : <Trash2 size={11} />}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
      <ConfirmModal open={Boolean(confirmDelete)} title="Delete file?" message={confirmDelete ? `Delete ${confirmDelete.filename}? Existing public links may stop working.` : ''} confirmLabel="Delete file" danger onConfirm={() => handleDelete(confirmDelete)} onCancel={() => setConfirmDelete(null)} />
    </div>
  )
}
