import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  Info,
  ListPlus,
  MoveRight,
  Store,
} from 'lucide-react'
import { api } from '../lib/api'
import { useApi } from '../hooks/useApi'
import { tanggalPanjang } from '../lib/format'
import { EmptyState, ErrorState } from '../components/States'
import { SkeletonGrid } from '../components/Skeletons'

const JENIS = {
  tutup_permanen: { label: 'Tutup permanen', icon: Ban },
  pindah: { label: 'Pindah alamat', icon: MoveRight },
  klaim_usaha: { label: 'Klaim usaha saya', icon: Store },
  menu_baru: { label: 'Menu/item baru', icon: ListPlus },
  info_lain: { label: 'Informasi lain', icon: Info },
}

const STATUS = {
  pending: { label: 'Menunggu verifikasi', kelas: 'pending', icon: Clock },
  approved: { label: 'Diverifikasi', kelas: 'approved', icon: CheckCircle2 },
  rejected: { label: 'Ditolak', kelas: 'rejected', icon: Ban },
}

const TABS = [
  { key: 'all', label: 'Semua' },
  { key: 'pending', label: 'Menunggu' },
  { key: 'approved', label: 'Diverifikasi' },
  { key: 'rejected', label: 'Ditolak' },
]

export default function LaporanSaya() {
  const [tab, setTab] = useState('all')
  const { data, loading, error, reload } = useApi(() => api.laporanSaya({ status: tab }), [tab])
  const daftar = data?.data || []

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 900 }}>
        <Link className="back-link" to="/profil">
          <ArrowLeft aria-hidden="true" /> Kembali ke profil
        </Link>

        <div className="list-head" style={{ marginBottom: 20 }}>
          <div>
            <span className="eyebrow">Riwayat Kontribusi</span>
            <h1 className="display" style={{ fontSize: 'clamp(32px, 5vw, 44px)', margin: '8px 0' }}>
              Laporan Saya
            </h1>
            <p className="lede">
              Pantau status laporan yang kamu kirim. Hasil verifikasi pengelola akan langsung
              diterapkan ke data tempat.
            </p>
          </div>
          <Link className="btn btn-primary btn-sm" to="/tempat">
            Laporkan tempat lain <ArrowRight aria-hidden="true" />
          </Link>
        </div>

        <div className="filter-bar" style={{ marginBottom: 20 }}>
          <div className="chip-row" role="tablist" aria-label="Status laporan">
            {TABS.map((t) => (
              <button
                type="button"
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                className={`chip${tab === t.key ? ' active' : ''}`}
                onClick={() => setTab(t.key)}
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
            title="Belum ada laporan"
            description="Kamu belum mengirim laporan untuk kategori ini. Bantu perbarui data kuliner di sekitarmu!"
          />
        ) : (
          <div className="laporan-list">
            {daftar.map((item) => {
              const jenis = JENIS[item.jenis] || JENIS.info_lain
              const status = STATUS[item.status] || STATUS.pending
              const JenisIcon = jenis.icon
              const StatusIcon = status.icon
              return (
                <article className="laporan-card" key={item.id}>
                  <div className="laporan-card-head">
                    <span className="laporan-jenis">
                      <JenisIcon aria-hidden="true" /> {jenis.label}
                    </span>
                    <span className={`laporan-status ${status.kelas}`}>
                      <StatusIcon aria-hidden="true" /> {status.label}
                    </span>
                  </div>

                  <h2 className="laporan-tempat-nama">
                    <Link to={`/tempat/${item.tempat_slug}`}>{item.tempat_nama}</Link>
                  </h2>
                  <p className="laporan-desc">{item.deskripsi}</p>

                  {item.alamat_baru && (
                    <p className="laporan-detail-row">
                      <MoveRight aria-hidden="true" /> Alamat baru: {item.alamat_baru}
                    </p>
                  )}
                  {item.menu_usulan && (
                    <p className="laporan-detail-row">
                      <ListPlus aria-hidden="true" /> Menu: {item.menu_usulan}
                    </p>
                  )}

                  {item.catatan_admin && (
                    <div className="moderasi-note-box">
                      <strong>Catatan pengelola:</strong>
                      <p>{item.catatan_admin}</p>
                      {item.tindakan && <small>Tindakan: {item.tindakan.replaceAll('_', ' ')}</small>}
                    </div>
                  )}

                  <div className="laporan-card-foot">
                    <span>Dikirim {tanggalPanjang(item.dibuat_pada) || 'baru saja'}</span>
                    <Link className="link-arrow" to={`/tempat/${item.tempat_slug}`}>
                      Lihat tempat <ArrowRight aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
