import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Edit3, LogIn, MessageSquare, Send, Star, Trash2, X } from 'lucide-react'
import { api, fotoUrl } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { inisial, tanggalPanjang } from '../lib/format'
import { queueOfflineAction } from '../lib/offlineQueue'
import ImageUploader from './ImageUploader'

export default function UlasanSection({ tempatId, ulasanList = [], onUlasanChange }) {
  const { user } = useAuth()
  const [editingId, setEditingId] = useState(null)
  const [rating, setRating] = useState(5)
  const [hoverRating, setHoverRating] = useState(0)
  const [komentar, setKomentar] = useState('')
  const [foto, setFoto] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const ulasanSaya = user ? ulasanList.find((u) => u.user_id === user.id) : null

  const resetForm = () => {
    setEditingId(null)
    setRating(5)
    setKomentar('')
    setFoto('')
    setError('')
    setFeedback('')
  }

  const mulaiEdit = (item) => {
    setEditingId(item.id)
    setRating(item.rating)
    setKomentar(item.komentar || '')
    setFoto(item.foto_url || '')
    setError('')
    setFeedback('')
    document.getElementById('ulasan-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const kirimUlasan = async (e) => {
    e.preventDefault()
    setError('')
    setFeedback('')

    if (rating < 1 || rating > 5) {
      setError('Silakan pilih rating 1–5 bintang.')
      return
    }

    const payload = { rating, komentar: komentar.trim(), foto_url: foto.trim() }
    setSubmitting(true)

    if (!navigator.onLine && !editingId) {
      queueOfflineAction({ type: 'create_ulasan', id_target: tempatId, payload })
      setFeedback('Ulasan disimpan secara offline dan akan disinkronkan saat terhubung kembali.')
      resetForm()
      setSubmitting(false)
      return
    }

    try {
      if (editingId) {
        await api.updateUlasan(tempatId, editingId, payload)
        setFeedback('Ulasan berhasil diperbarui, termasuk rating dan fotonya.')
      } else {
        await api.createUlasan(tempatId, payload)
        setFeedback('Terima kasih! Ulasan kamu berhasil dikirim.')
      }
      resetForm()
      onUlasanChange?.()
    } catch (err) {
      setError(err.message || 'Gagal menyimpan ulasan.')
    } finally {
      setSubmitting(false)
    }
  }

  const hapusUlasan = async (ulasanId) => {
    if (!window.confirm('Hapus ulasan ini?')) return
    try {
      await api.deleteUlasan(tempatId, ulasanId)
      if (editingId === ulasanId) resetForm()
      onUlasanChange?.()
    } catch (err) {
      alert(err.message || 'Gagal menghapus ulasan.')
    }
  }

  return (
    <section className="panel ulasan-section" aria-labelledby="ulasan-title">
      <div className="section-head" style={{ marginBottom: 14 }}>
        <div>
          <h2 id="ulasan-title" style={{ fontSize: 22, display: 'flex', alignItems: 'center', gap: 8 }}>
            <MessageSquare aria-hidden="true" style={{ width: 20, height: 20 }} />
            Ulasan Pengguna ({ulasanList.length})
          </h2>
          <p>Bagikan kesan rasa, pelayanan, atau rekomendasi menu terbaikmu.</p>
        </div>
      </div>

      {user ? (
        <form className="ulasan-form" onSubmit={kirimUlasan}>
          <div className="ulasan-form-head">
            <span className="avatar sm" aria-hidden="true">
              {inisial(user.nama)}
            </span>
            <div className="ulasan-user-info">
              <strong>{user.nama}</strong>
              <span>
                {editingId
                  ? 'Sedang mengedit ulasanmu:'
                  : ulasanSaya
                    ? 'Perbarui ulasanmu:'
                    : 'Beri penilaian tempat ini:'}
              </span>
            </div>

            <div className="star-rating-picker" role="radiogroup" aria-label="Pilih bintang rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  role="radio"
                  aria-checked={rating === star}
                  aria-label={`${star} bintang`}
                  className={`star-btn${(hoverRating || rating) >= star ? ' active' : ''}`}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                >
                  <Star aria-hidden="true" />
                </button>
              ))}
              <span className="star-rating-label">{rating} / 5</span>
            </div>
          </div>

          <div className="field" style={{ marginTop: 10 }}>
            <textarea
              value={komentar}
              onChange={(e) => setKomentar(e.target.value)}
              placeholder="Apa yang paling berkesan dari tempat ini? Menu rekomendasi, porsi, atau suasananya..."
              maxLength={500}
              rows={3}
            />
            <span className="hint">{komentar.length}/500 karakter (opsional)</span>
          </div>

          <div className="field" style={{ marginTop: 10 }}>
            <ImageUploader
              value={foto}
              onChange={setFoto}
              label="Foto di ulasan (opsional)"
            />
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}
          {feedback && <p className="form-success" role="status">{feedback}</p>}

          <div className="ulasan-form-actions">
            <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
              <Send aria-hidden="true" />
              {submitting ? 'Menyimpan…' : editingId ? 'Simpan Perubahan' : 'Kirim Ulasan'}
            </button>
            {editingId && (
              <button type="button" className="btn btn-soft btn-sm" onClick={resetForm}>
                <X aria-hidden="true" /> Batal edit
              </button>
            )}
          </div>
        </form>
      ) : (
        <div className="ulasan-login-box">
          <p>Masuk untuk menulis ulasan dan memberikan rating pada tempat ini.</p>
          <Link className="btn btn-soft btn-sm" to="/masuk">
            <LogIn aria-hidden="true" /> Masuk akun
          </Link>
        </div>
      )}

      {ulasanList.length === 0 ? (
        <div className="ulasan-empty">
          <Star aria-hidden="true" />
          <p>Belum ada ulasan dari pengguna. Jadilah yang pertama memberikan ulasan!</p>
        </div>
      ) : (
        <div className="ulasan-list">
          {ulasanList.map((item) => {
            const bisaKelola = user && (user.id === item.user_id || user.role === 'admin')
            return (
              <article className="ulasan-item" key={item.id}>
                <div className="ulasan-item-head">
                  <span className="avatar sm" aria-hidden="true">
                    {inisial(item.user_nama)}
                  </span>
                  <div>
                    <strong>{item.user_nama}</strong>
                    <div className="ulasan-meta-inline">
                      <span className="star-pills">
                        {Array.from({ length: item.rating }).map((_, i) => (
                          <Star key={i} aria-hidden="true" className="star-filled" />
                        ))}
                      </span>
                      <span className="bullet">·</span>
                      <time dateTime={item.dibuat_pada}>
                        {tanggalPanjang(item.dibuat_pada) || 'Baru saja'}
                      </time>
                      {item.foto_url && <span className="bullet">·</span>}
                      {item.foto_url && <span className="ulasan-foto-label">ada foto</span>}
                    </div>
                  </div>

                  {bisaKelola && (
                    <div className="ulasan-item-actions">
                      {user.id === item.user_id && (
                        <button
                          type="button"
                          className="btn-delete-ulasan edit"
                          onClick={() => mulaiEdit(item)}
                          title="Edit ulasan"
                          aria-label="Edit ulasan"
                        >
                          <Edit3 aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-delete-ulasan"
                        onClick={() => hapusUlasan(item.id)}
                        title="Hapus ulasan"
                        aria-label="Hapus ulasan"
                      >
                        <Trash2 aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

                {item.komentar && <p className="ulasan-text">{item.komentar}</p>}
                {item.foto_url && (
                  <img
                    className="ulasan-foto"
                    src={fotoUrl(item.foto_url)}
                    alt={`Foto ulasan ${item.user_nama}`}
                    loading="lazy"
                  />
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
