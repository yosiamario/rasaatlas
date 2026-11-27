import { useRef, useState } from 'react'
import { Camera, Image as ImageIcon, Link as LinkIcon, Loader2, Plus, UploadCloud, X } from 'lucide-react'
import { fotoUrl } from '../lib/api'

async function kompres(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        const maks = 1200
        let w = img.width
        let h = img.height
        if (w > maks || h > maks) {
          const skala = maks / Math.max(w, h)
          w = Math.round(w * skala)
          h = Math.round(h * skala)
        }
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        canvas.getContext('2d').drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', 0.8))
      }
      img.onerror = reject
      img.src = e.target.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

/**
 * Uploader beberapa gambar (maks 6) untuk galeri tempat.
 */
export default function MultiImageUploader({ value = [], onChange, label = 'Galeri Foto', max = 6 }) {
  const inputRef = useRef(null)
  const [mode, setMode] = useState('upload')
  const [urlInput, setUrlInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const daftar = Array.isArray(value) ? value : []

  const tambah = (url) => {
    if (!url || daftar.includes(url)) return
    if (daftar.length >= max) {
      setError(`Maksimal ${max} foto.`)
      return
    }
    setError('')
    onChange([...daftar, url])
  }

  const pilihFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Hanya file gambar yang diperbolehkan.')
      return
    }
    setBusy(true)
    setError('')
    try {
      // Simpan gambar sebagai data URL langsung di database agar tidak hilang
      // saat file server di-restart atau di-deploy ke serverless.
      const dataUrl = await kompres(file)
      tambah(dataUrl)
    } catch (err) {
      setError(err.message || 'Gagal memproses foto.')
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const hapus = (index) => onChange(daftar.filter((_, i) => i !== index))

  return (
    <div className="multi-uploader">
      <div className="uploader-header">
        <label className="uploader-label">{label} (opsional, maks {max})</label>
        <div className="uploader-tabs">
          <button
            type="button"
            className={`uploader-tab${mode === 'upload' ? ' active' : ''}`}
            onClick={() => setMode('upload')}
          >
            <UploadCloud aria-hidden="true" /> Unggah
          </button>
          <button
            type="button"
            className={`uploader-tab${mode === 'url' ? ' active' : ''}`}
            onClick={() => setMode('url')}
          >
            <LinkIcon aria-hidden="true" /> URL
          </button>
        </div>
      </div>

      {mode === 'upload' ? (
        <button
          type="button"
          className="multi-upload-add"
          onClick={() => inputRef.current?.click()}
          disabled={busy || daftar.length >= max}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={pilihFile}
            style={{ display: 'none' }}
          />
          {busy ? (
            <><Loader2 className="spinner" aria-hidden="true" /> Mengunggah…</>
          ) : (
            <><Camera aria-hidden="true" /> Tambah foto ({daftar.length}/{max})</>
          )}
        </button>
      ) : (
        <div className="multi-url-row">
          <input
            type="url"
            className="input-field"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://... atau /images/..."
          />
          <button type="button" className="btn btn-soft btn-sm" onClick={() => { tambah(urlInput.trim()); setUrlInput('') }}>
            <Plus aria-hidden="true" /> Tambah
          </button>
        </div>
      )}

      {daftar.length > 0 && (
        <div className="multi-thumbs">
          {daftar.map((url, index) => (
            <div className="multi-thumb" key={`${url}-${index}`}>
              <img src={fotoUrl(url)} alt={`Foto ${index + 1}`} />
              <button
                type="button"
                onClick={() => hapus(index)}
                aria-label={`Hapus foto ${index + 1}`}
                title="Hapus foto"
              >
                <X aria-hidden="true" />
              </button>
              <span>{index + 1}</span>
            </div>
          ))}
        </div>
      )}

      {error && <p className="form-error" role="alert"><ImageIcon aria-hidden="true" /> {error}</p>}
    </div>
  )
}

