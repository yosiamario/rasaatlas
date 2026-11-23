import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  Info,
  ListPlus,
  MapPin,
  MoveRight,
  Send,
  Store,
} from 'lucide-react'
import { api, fotoUrl } from '../lib/api'
import { useApi } from '../hooks/useApi'
import { ErrorState } from '../components/States'
import { SkeletonDetail } from '../components/Skeletons'
import ImageUploader from '../components/ImageUploader'
import LocationPicker from '../components/LocationPicker'

const JENIS = [
  {
    key: 'tutup_permanen',
    label: 'Tutup permanen',
    desc: 'Tempat sudah tutup dan tidak beroperasi lagi.',
    icon: Ban,
  },
  {
    key: 'pindah',
    label: 'Pindah alamat',
    desc: 'Usaha masih ada, tapi lokasinya berpindah.',
    icon: MoveRight,
  },
  {
    key: 'klaim_usaha',
    label: 'Ini usaha saya',
    desc: 'Saya pemilik usaha dan ingin mengelola datanya.',
    icon: Store,
  },
  {
    key: 'menu_baru',
    label: 'Ada menu/item baru',
    desc: 'Menambahkan menu atau dagangan yang belum tercatat.',
    icon: ListPlus,
  },
  {
    key: 'info_lain',
    label: 'Informasi lain',
    desc: 'Jam buka, harga, atau koreksi data lainnya.',
    icon: Info,
  },
]

export default function LaporkanTempat() {
  const { id } = useParams()
  const { data, loading: loadingTempat, error: errorTempat } = useApi(
    () => api.tempatDetail(id),
    [id],
  )
  const tempat = data?.data

  const [form, setForm] = useState({
    jenis: '',
    deskripsi: '',
    alamat_baru: '',
    lat_baru: '',
    lng_baru: '',
    menu_usulan: '',
    bukti_url: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [berhasil, setBerhasil] = useState(null)

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  const submit = async (event) => {
    event.preventDefault()
    setError('')

    if (!form.jenis) {
      setError('Pilih jenis laporan terlebih dahulu.')
      return
    }
    if (form.deskripsi.trim().length < 10) {
      setError('Jelaskan laporan minimal 10 karakter agar mudah diverifikasi.')
      return
    }

    setSubmitting(true)
    try {
      const res = await api.createLaporan({
        tempat_id: tempat.id,
        jenis: form.jenis,
        deskripsi: form.deskripsi,
        alamat_baru: form.alamat_baru,
        lat_baru: form.lat_baru,
        lng_baru: form.lng_baru,
        menu_usulan: form.menu_usulan,
        bukti_url: form.bukti_url,
      })
      setBerhasil(res)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(err.message || 'Gagal mengirim laporan. Silakan coba lagi.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loadingTempat) {
    return (
      <div className="page">
        <div className="container">
          <SkeletonDetail />
        </div>
      </div>
    )
  }

  if (errorTempat || !tempat) {
    return (
      <div className="page">
        <div className="container" style={{ maxWidth: 720 }}>
          <ErrorState
            error={errorTempat || { message: 'Tempat tidak ditemukan.' }}
            title="Tempat tidak ditemukan"
          />
          <p style={{ textAlign: 'center', marginTop: 16 }}>
            <Link className="link-arrow" to="/tempat">
              Lihat semua tempat <ArrowRight aria-hidden="true" />
            </Link>
          </p>
        </div>
      </div>
    )
  }

  if (berhasil) {
    return (
      <div className="page">
        <div className="container" style={{ maxWidth: 720 }}>
          <div className="form-success" role="status">
            <CheckCircle2 aria-hidden="true" />
            <div>
              <h2>Laporan terkirim!</h2>
              <p>
                Terima kasih sudah membantu menjaga akurasi RasaAtlas. Pengelola akan memeriksa
                laporanmu dan mencocokkannya dengan fakta di lapangan.
              </p>
            </div>
          </div>
          <div className="success-actions">
            <Link className="btn btn-primary btn-sm" to="/laporan-saya">
              Lihat laporan saya <ArrowRight aria-hidden="true" />
            </Link>
            <Link className="btn btn-soft btn-sm" to={`/tempat/${tempat.slug || tempat.id}`}>
              Kembali ke detail tempat
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const butuhMenu = form.jenis === 'menu_baru' || form.jenis === 'klaim_usaha'
  const butuhLokasi = form.jenis === 'pindah'

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 860 }}>
        <Link className="back-link" to={`/tempat/${tempat.slug || tempat.id}`}>
          <ArrowLeft aria-hidden="true" /> Kembali ke detail tempat
        </Link>

        <div className="list-head" style={{ marginBottom: 22 }}>
          <div>
            <span className="eyebrow">Kontribusi Akurasi Data</span>
            <h1 className="display" style={{ fontSize: 'clamp(30px, 5vw, 42px)', margin: '8px 0' }}>
              Laporkan Tempat
            </h1>
            <p className="lede">
              Ada data yang sudah tidak sesuai? Bantu kami memperbarui atlas kuliner Semarang.
              Setiap laporan akan diverifikasi pengelola sebelum diterapkan.
            </p>
          </div>
        </div>

        <div className="lapor-tempat-ringkas">
          <img src={fotoUrl(tempat.foto_url)} alt="" />
          <div>
            <span className="badge">{tempat.kategori_ikon} {tempat.kategori}</span>
            <strong>{tempat.nama}</strong>
            <span className="muted">
              <MapPin aria-hidden="true" /> {tempat.alamat}
            </span>
          </div>
        </div>

        <form className="panel form" onSubmit={submit}>
          <div className="field">
            <label>1. Apa yang ingin kamu laporkan?</label>
            <div className="jenis-grid" role="radiogroup" aria-label="Jenis laporan">
              {JENIS.map(({ key, label, desc, icon: Icon }) => (
                <button
                  type="button"
                  key={key}
                  role="radio"
                  aria-checked={form.jenis === key}
                  className={`jenis-card${form.jenis === key ? ' selected' : ''}`}
                  onClick={() => update('jenis', key)}
                >
                  <span className="jenis-icon"><Icon aria-hidden="true" /></span>
                  <span className="jenis-teks">
                    <strong>{label}</strong>
                    <small>{desc}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="lapor-deskripsi">2. Ceritakan detailnya</label>
            <textarea
              id="lapor-deskripsi"
              rows={4}
              value={form.deskripsi}
              onChange={(e) => update('deskripsi', e.target.value)}
              placeholder="Contoh: Warung ini sudah tutup sejak Januari 2026 dan kini menjadi toko kelontong."
              maxLength={1000}
              required
            />
            <span className="hint">
              Sertakan kapan perubahan terjadi dan sumber informasimu agar mudah dicek.
              {form.deskripsi.length > 0 && ` (${form.deskripsi.length}/1000)`}
            </span>
          </div>

          {butuhLokasi && (
            <div className="field">
              <label htmlFor="lapor-alamat">Alamat baru</label>
              <input
                id="lapor-alamat"
                type="text"
                value={form.alamat_baru}
                onChange={(e) => update('alamat_baru', e.target.value)}
                placeholder="Contoh: Jl. Pandanaran No. 45, Semarang Tengah"
                maxLength={200}
                required
              />
              <span className="hint">
                Tandai juga titik lokasi barinya di peta ini (opsional, tapi sangat membantu).
              </span>
              <LocationPicker
                lat={form.lat_baru}
                lng={form.lng_baru}
                onChange={({ lat, lng }) => setForm((f) => ({ ...f, lat_baru: lat, lng_baru: lng }))}
              />
            </div>
          )}

          {butuhMenu && (
            <div className="field">
              <label htmlFor="lapor-menu">
                {form.jenis === 'klaim_usaha' ? 'Menu/item yang dikelola' : 'Menu/item baru'}
              </label>
              <textarea
                id="lapor-menu"
                rows={3}
                value={form.menu_usulan}
                onChange={(e) => update('menu_usulan', e.target.value)}
                placeholder="Contoh: Soto ayam, sate telur puyuh, es teh manis"
                maxLength={1000}
                required
              />
              <span className="hint">
                Pisahkan setiap menu dengan koma atau baris baru. Admin akan mencocokkan dengan
                menu yang benar-benar dijual di lapangan.
              </span>
            </div>
          )}

          {form.jenis === 'klaim_usaha' && (
            <div className="info-callout">
              <Info aria-hidden="true" />
              <p>
                Klaim kepemilikan akan aktif setelah admin memverifikasi langsung di lapangan.
                Setelah disetujui, akunmu bisa mengedit data tempat ini.
              </p>
            </div>
          )}

          <div className="field">
            <ImageUploader
              value={form.bukti_url}
              onChange={(url) => update('bukti_url', url)}
              label="3. Foto bukti (opsional)"
            />
            <span className="hint">
              Foto kondisi terkini, plang alamat baru, atau daftar menu membantu verifikasi.
            </span>
          </div>

          {error && (
            <p className="form-error" role="alert">
              <Info aria-hidden="true" /> {error}
            </p>
          )}

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Send aria-hidden="true" /> {submitting ? 'Mengirim…' : 'Kirim laporan'}
            </button>
            <Link className="btn btn-soft" to={`/tempat/${tempat.slug || tempat.id}`}>
              Batal
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}
