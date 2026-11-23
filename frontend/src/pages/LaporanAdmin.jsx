import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  ListPlus,
  MapPin,
  MoveRight,
  ShieldAlert,
  Store,
} from 'lucide-react'
import { api, fotoUrl } from '../lib/api'
import { useApi } from '../hooks/useApi'
import { useAuth } from '../context/AuthContext'
import { tanggalPanjang } from '../lib/format'
import { EmptyState, ErrorState } from '../components/States'
import { SkeletonGrid } from '../components/Skeletons'

const JENIS = {
  tutup_permanen: { label: 'Tutup permanen', icon: Ban, tindakan: 'ditandai_tutup' },
  pindah: { label: 'Pindah alamat', icon: MoveRight, tindakan: 'alamat_diperbarui' },
  klaim_usaha: { label: 'Klaim usaha saya', icon: Store, tindakan: 'pemilik_diverifikasi' },
  menu_baru: { label: 'Menu/item baru', icon: ListPlus, tindakan: 'menu_ditambahkan' },
  info_lain: { label: 'Informasi lain', icon: Info, tindakan: 'tidak_ada_perubahan' },
}

const TINDAKAN = [
  { key: 'tidak_ada_perubahan', label: 'Sesuai fakta — tanpa perubahan data' },
  { key: 'ditandai_tutup', label: 'Tandai tempat sebagai tutup permanen' },
  { key: 'alamat_diperbarui', label: 'Perbarui alamat & titik lokasi' },
  { key: 'menu_ditambahkan', label: 'Tambahkan menu ke data tempat' },
  { key: 'pemilik_diverifikasi', label: 'Verifikasi pemilik + tambahkan menu' },
]

const TABS = [
  { key: 'pending', label: 'Perlu Diverifikasi' },
  { key: 'approved', label: 'Disetujui' },
  { key: 'rejected', label: 'Ditolak' },
  { key: 'all', label: 'Semua' },
]

export default function LaporanAdmin() {
  const { user } = useAuth()
  const [tab, setTab] = useState('pending')
  const [actingId, setActingId] = useState(null)
  const [formPerKartu, setFormPerKartu] = useState({})
  const [pesan, setPesan] = useState('')

  const { data, loading, error, reload } = useApi(() => api.laporanAdmin({ status: tab }), [tab])
  const daftar = data?.data || []

  const setForm = (id, patch) =>
    setFormPerKartu((prev) => ({ ...prev, [id]: { ...(prev[id] || {}), ...patch } }))

  const proses = async (item, status) => {
    const form = formPerKartu[item.id] || {}
    const tindakan = form.tindakan || JENIS[item.jenis]?.tindakan || 'tidak_ada_perubahan'
    setActingId(item.id)
    setPesan('')
    try {
      const res = await api.verifikasiLaporan(item.id, {
        status,
        tindakan,
        catatan_admin: form.catatan_admin || '',
      })
      setPesan(res.message || 'Verifikasi berhasil disimpan.')
      reload()
    } catch (err) {
      setPesan(err.message || 'Gagal memproses laporan.')
    } finally {
      setActingId(null)
    }
  }

  if (user?.role !== 'admin') {
    return (
      <div className="page">
        <div className="container" style={{ maxWidth: 640 }}>
          <div className="state-block error">
            <div className="state-icon"><ShieldAlert aria-hidden="true" /></div>
            <h2>Akses Dibatasi</h2>
            <p>Halaman ini khusus untuk administrator RasaAtlas.</p>
            <Link to="/" className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>
              Kembali ke beranda
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 1000 }}>
        <Link className="back-link" to="/profil">
          <ArrowLeft aria-hidden="true" /> Kembali ke profil
        </Link>

        <div className="list-head" style={{ marginBottom: 20 }}>
          <div>
            <span className="eyebrow">Panel Pengelola</span>
            <h1 className="display" style={{ fontSize: 'clamp(32px, 5vw, 44px)', margin: '8px 0' }}>
              Verifikasi Laporan
            </h1>
            <p className="lede">
              Cocokkan setiap laporan dengan fakta lapangan, lalu pilih tindakan. Hasil
              verifikasi akan langsung diperbarui pada data tempat.
            </p>
          </div>
          <Link className="btn btn-soft btn-sm" to="/admin/moderasi">
            Moderasi tempat <ExternalLink aria-hidden="true" />
          </Link>
        </div>

        {pesan && (
          <div className="info-callout" role="status">
            <CheckCircle2 aria-hidden="true" /> <p>{pesan}</p>
          </div>
        )}

        <div className="filter-bar" style={{ marginBottom: 20 }}>
          <div className="chip-row" role="tablist" aria-label="Status verifikasi">
            {TABS.map((t) => (
              <button
                type="button"
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                className={`chip${tab === t.key ? ' active' : ''}`}
                onClick={() => { setPesan(''); setTab(t.key) }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <SkeletonGrid count={3} />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : daftar.length === 0 ? (
          <EmptyState
            title="Tidak ada laporan"
            description="Belum ada laporan pada kategori ini. Laporan baru dari pengguna akan muncul di sini."
          />
        ) : (
          <div className="laporan-list">
            {daftar.map((item) => {
              const jenis = JENIS[item.jenis] || JENIS.info_lain
              const JenisIcon = jenis.icon
              const form = formPerKartu[item.id] || {}
              const gmaps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                item.alamat_baru || `${item.tempat_nama}, ${item.tempat_alamat}, Semarang`,
              )}`

              return (
                <article className="laporan-card laporan-card-admin" key={item.id}>
                  <div className="laporan-card-head">
                    <span className="laporan-jenis">
                      <JenisIcon aria-hidden="true" /> {jenis.label}
                    </span>
                    <span className={`laporan-status ${item.status}`}>
                      {item.status === 'pending' && <Clock aria-hidden="true" />}
                      {item.status === 'approved' && <CheckCircle2 aria-hidden="true" />}
                      {item.status === 'rejected' && <Ban aria-hidden="true" />}
                      {item.status === 'pending' ? 'Menunggu verifikasi' : item.status === 'approved' ? 'Disetujui' : 'Ditolak'}
                    </span>
                  </div>

                  <div className="laporan-admin-top">
                    <img src={fotoUrl(item.tempat_foto)} alt="" />
                    <div>
                      <h2 className="laporan-tempat-nama">
                        <Link to={`/tempat/${item.tempat_slug}`}>{item.tempat_nama}</Link>
                      </h2>
                      <p className="muted">
                        <MapPin aria-hidden="true" /> {item.tempat_alamat || 'Alamat belum diisi'}
                      </p>
                      <span className="laporan-pelapor">
                        Dilaporkan oleh <strong>{item.pelapor_nama}</strong> ·{' '}
                        {tanggalPanjang(item.dibuat_pada) || 'baru saja'}
                      </span>
                      <div className="laporan-links">
                        <Link className="link-arrow" to={`/tempat/${item.tempat_slug}`}>
                          Lihat data tempat <ExternalLink aria-hidden="true" />
                        </Link>
                        <a className="link-arrow" href={gmaps} target="_blank" rel="noreferrer">
                          Cek lokasi di peta <ExternalLink aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>

                  <p className="laporan-desc">{item.deskripsi}</p>

                  {item.alamat_baru && (
                    <p className="laporan-detail-row">
                      <MoveRight aria-hidden="true" /> Alamat baru: <strong>{item.alamat_baru}</strong>
                      {item.lat_baru !== null && item.lng_baru !== null && (
                        <span className="muted"> ({item.lat_baru}, {item.lng_baru})</span>
                      )}
                    </p>
                  )}
                  {item.menu_usulan && (
                    <p className="laporan-detail-row">
                      <ListPlus aria-hidden="true" /> Menu/usulan: <strong>{item.menu_usulan}</strong>
                    </p>
                  )}

                  {item.bukti_url && (
                    <figure className="laporan-bukti">
                      <img src={fotoUrl(item.bukti_url)} alt="Foto bukti laporan" />
                      <figcaption>Foto bukti dari pelapor</figcaption>
                    </figure>
                  )}

                  {item.status === 'pending' ? (
                    <div className="laporan-verifikasi">
                      <div className="field">
                        <label htmlFor={`tindakan-${item.id}`}>Hasil pengecekan lapangan</label>
                        <select
                          id={`tindakan-${item.id}`}
                          value={form.tindakan || jenis.tindakan}
                          onChange={(e) => setForm(item.id, { tindakan: e.target.value })}
                        >
                          {TINDAKAN.map((t) => (
                            <option key={t.key} value={t.key}>{t.label}</option>
                          ))}
                        </select>
                        <span className="hint">
                          Pilih sesuai fakta yang kamu temukan — tidak harus sama dengan jenis laporan.
                        </span>
                      </div>
                      <div className="field">
                        <label htmlFor={`catatan-${item.id}`}>Catatan verifikasi (wajib untuk penolakan)</label>
                        <textarea
                          id={`catatan-${item.id}`}
                          rows={2}
                          maxLength={1000}
                          value={form.catatan_admin || ''}
                          onChange={(e) => setForm(item.id, { catatan_admin: e.target.value })}
                          placeholder="Contoh: Sudah dicek lokasi, warung memang tutup sejak Maret 2026."
                        />
                      </div>
                      <div className="laporan-verifikasi-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => proses(item, 'approved')}
                          disabled={actingId === item.id}
                        >
                          <Check aria-hidden="true" /> Setujui & terapkan
                        </button>
                        <button
                          type="button"
                          className="btn btn-soft btn-sm danger-text"
                          onClick={() => proses(item, 'rejected')}
                          disabled={actingId === item.id}
                        >
                          <Ban aria-hidden="true" /> Tolak
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="moderasi-note-box">
                      <strong>Hasil verifikasi:</strong>
                      <p>{item.catatan_admin || 'Tidak ada catatan.'}</p>
                      {item.tindakan && (
                        <small>
                          Tindakan: {TINDAKAN.find((t) => t.key === item.tindakan)?.label || item.tindakan}
                          {item.verifikator_nama ? ` — oleh ${item.verifikator_nama}` : ''}
                          {item.diverifikasi_pada ? `, ${tanggalPanjang(item.diverifikasi_pada)}` : ''}
                        </small>
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
