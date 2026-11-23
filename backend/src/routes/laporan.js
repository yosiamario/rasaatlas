import { Router } from 'express'
import { query } from '../db.js'
import { mapLaporan } from '../mappers.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'

const router = Router()

/** Jenis laporan yang bisa dikirim pengguna. */
export const JENIS_LAPORAN = {
  tutup_permanen: { label: 'Tutup permanen', ikon: '🚫' },
  pindah: { label: 'Pindah alamat', ikon: '📦' },
  klaim_usaha: { label: 'Klaim usaha saya', ikon: '🏪' },
  menu_baru: { label: 'Menu/item baru', ikon: '📋' },
  info_lain: { label: 'Informasi lain', ikon: 'ℹ️' },
}
const JENIS_VALID = Object.keys(JENIS_LAPORAN)

/** Tindakan verifikasi yang bisa dipilih admin setelah mengecek fakta lapangan. */
export const TINDAKAN_VALID = [
  'tidak_ada_perubahan',
  'ditandai_tutup',
  'alamat_diperbarui',
  'menu_ditambahkan',
  'pemilik_diverifikasi',
]
const TINDAKAN_DEFAULT = {
  tutup_permanen: 'ditandai_tutup',
  pindah: 'alamat_diperbarui',
  klaim_usaha: 'pemilik_diverifikasi',
  menu_baru: 'menu_ditambahkan',
  info_lain: 'tidak_ada_perubahan',
}
const LABEL_TINDAKAN = {
  tidak_ada_perubahan: 'Tidak ada perubahan data',
  ditandai_tutup: 'Ditandai tutup permanen',
  alamat_diperbarui: 'Alamat/titik diperbarui',
  menu_ditambahkan: 'Menu ditambahkan',
  pemilik_diverifikasi: 'Pemilik usaha diverifikasi',
}

const LAPORAN_SELECT = `
  SELECT l.*,
    t.nama AS tempat_nama, t.slug AS tempat_slug, t.alamat AS tempat_alamat,
    t.status AS tempat_status, t.foto_url AS tempat_foto,
    u.nama AS pelapor_nama,
    a.nama AS verifikator_nama
  FROM laporan l
  JOIN tempat t ON t.id = l.tempat_id
  LEFT JOIN users u ON u.id = l.user_id
  LEFT JOIN users a ON a.id = l.verified_by
`

async function cariTempat(key) {
  const nilai = String(key ?? '').trim()
  if (!nilai) return null
  const result = /^\d+$/.test(nilai)
    ? await query('SELECT * FROM tempat WHERE id = $1', [Number(nilai)])
    : await query('SELECT * FROM tempat WHERE slug = $1', [nilai])
  return result.rows[0] || null
}

async function cariLaporan(id) {
  const nilai = Number(id)
  if (!Number.isInteger(nilai)) return null
  const { rows } = await query(`${LAPORAN_SELECT} WHERE l.id = $1`, [nilai])
  return rows[0] || null
}

function validasiLaporan(body) {
  const jenis = String(body?.jenis || '').trim()
  if (!JENIS_VALID.includes(jenis)) {
    return { error: 'Jenis laporan tidak valid.' }
  }

  const deskripsi = String(body?.deskripsi || '').trim()
  if (deskripsi.length < 10 || deskripsi.length > 1000) {
    return { error: 'Ceritakan detail laporan minimal 10 dan maksimal 1000 karakter.' }
  }

  const alamatBaru = String(body?.alamat_baru || '').trim()
  if (alamatBaru.length > 200) {
    return { error: 'Alamat baru maksimal 200 karakter.' }
  }
  if (jenis === 'pindah' && alamatBaru.length < 5) {
    return { error: 'Alamat baru wajib diisi minimal 5 karakter untuk laporan pindah.' }
  }

  const menuUsulan = String(body?.menu_usulan || '').trim()
  if (menuUsulan.length > 1000) {
    return { error: 'Daftar menu maksimal 1000 karakter.' }
  }
  if ((jenis === 'menu_baru' || jenis === 'klaim_usaha') && menuUsulan.length < 3) {
    return { error: 'Tuliskan menu/item yang ingin ditambahkan (minimal 3 karakter).' }
  }

  const buktiUrl = String(body?.bukti_url || '').trim()
  if (buktiUrl.length > 4_000_000) {
    return { error: 'Foto bukti terlalu besar.' }
  }
  if (
    buktiUrl &&
    !/^https?:\/\/\S+$/i.test(buktiUrl) &&
    !buktiUrl.startsWith('data:image/') &&
    !(buktiUrl.startsWith('/') && !buktiUrl.startsWith('//'))
  ) {
    return { error: 'Foto bukti harus berupa URL http(s), /uploads/..., atau data gambar.' }
  }

  const hasLat = body?.lat_baru !== undefined && body?.lat_baru !== null && String(body.lat_baru).trim() !== ''
  const hasLng = body?.lng_baru !== undefined && body?.lng_baru !== null && String(body.lng_baru).trim() !== ''
  if (hasLat !== hasLng) {
    return { error: 'Isi latitude dan longitude lokasi baru sekaligus, atau kosongkan keduanya.' }
  }

  let latBaru = null
  let lngBaru = null
  if (hasLat) {
    latBaru = Number(body.lat_baru)
    lngBaru = Number(body.lng_baru)
    if (!Number.isFinite(latBaru) || latBaru < -90 || latBaru > 90) {
      return { error: 'Latitude lokasi baru tidak valid.' }
    }
    if (!Number.isFinite(lngBaru) || lngBaru < -180 || lngBaru > 180) {
      return { error: 'Longitude lokasi baru tidak valid.' }
    }
  }

  return {
    value: { jenis, deskripsi, alamatBaru, menuUsulan, buktiUrl, latBaru, lngBaru },
  }
}

/**
 * GET /laporan/saya — semua laporan yang dikirim user yang sedang masuk.
 */
router.get('/saya', requireAuth, async (req, res) => {
  const status = String(req.query.status || '').trim()
  const params = [req.user.id]
  let where = 'WHERE l.user_id = $1'
  if (status && status !== 'all') {
    params.push(status)
    where += ` AND l.status = $${params.length}`
  }

  const { rows } = await query(`${LAPORAN_SELECT} ${where} ORDER BY l.created_at DESC`, params)
  res.json({ data: rows.map(mapLaporan) })
})

/**
 * GET /laporan — daftar seluruh laporan untuk admin.
 * Filter: ?status=pending|approved|rejected|all&jenis=...&tempat_id=...&q=...
 */
router.get('/', requireAuth, requireAdmin, async (req, res) => {
  const where = []
  const params = []
  const push = (clause, value) => {
    params.push(value)
    where.push(clause.replace('$P', `$${params.length}`))
  }

  const status = String(req.query.status || 'pending').trim()
  if (status && status !== 'all') push('l.status = $P', status)

  const jenis = String(req.query.jenis || '').trim()
  if (jenis && JENIS_VALID.includes(jenis)) push('l.jenis = $P', jenis)

  const tempatId = String(req.query.tempat_id || '').trim()
  if (/^\d+$/.test(tempatId)) push('l.tempat_id = $P', Number(tempatId))

  const q = String(req.query.q || '').trim()
  if (q) {
    push('(t.nama ILIKE $P OR l.deskripsi ILIKE $P OR u.nama ILIKE $P)', `%${q}%`)
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''
  const { rows } = await query(
    `${LAPORAN_SELECT} ${whereSql} ORDER BY l.created_at DESC`,
    params,
  )
  res.json({ data: rows.map(mapLaporan) })
})

/**
 * GET /laporan/:id — detail satu laporan (pemilik laporan atau admin).
 */
router.get('/:id', requireAuth, async (req, res) => {
  const row = await cariLaporan(req.params.id)
  if (!row) {
    return res.status(404).json({
      error: { message: 'Laporan tidak ditemukan.', code: 'NOT_FOUND' },
    })
  }

  if (req.user.role !== 'admin' && row.user_id !== req.user.id) {
    return res.status(403).json({
      error: { message: 'Anda tidak memiliki akses ke laporan ini.', code: 'FORBIDDEN' },
    })
  }

  return res.json({ data: mapLaporan(row) })
})

/**
 * POST /laporan — kirim laporan tempat baru (wajib login).
 */
router.post('/', requireAuth, async (req, res) => {
  const tempat = await cariTempat(req.body?.tempat_id)
  if (!tempat) {
    return res.status(400).json({
      error: { message: 'Tempat yang dilaporkan tidak ditemukan.', code: 'VALIDATION' },
    })
  }

  const hasil = validasiLaporan(req.body)
  if (hasil.error) {
    return res.status(400).json({ error: { message: hasil.error, code: 'VALIDATION' } })
  }
  const { jenis, deskripsi, alamatBaru, menuUsulan, buktiUrl, latBaru, lngBaru } = hasil.value

  // Cegah laporan ganda yang masih menunggu untuk tempat & jenis yang sama.
  const duplikat = await query(
    `SELECT id FROM laporan
     WHERE tempat_id = $1 AND user_id = $2 AND jenis = $3 AND status = 'pending'`,
    [tempat.id, req.user.id, jenis],
  )
  if (duplikat.rows[0]) {
    return res.status(409).json({
      error: {
        message: 'Kamu sudah memiliki laporan yang masih menunggu untuk tempat dan jenis ini.',
        code: 'DUPLICATE',
      },
    })
  }

  const { rows } = await query(
    `INSERT INTO laporan
       (tempat_id, user_id, jenis, deskripsi, alamat_baru, lat_baru, lng_baru, menu_usulan, bukti_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id`,
    [tempat.id, req.user.id, jenis, deskripsi, alamatBaru, latBaru, lngBaru, menuUsulan, buktiUrl],
  )

  const lengkap = await cariLaporan(rows[0].id)
  return res.status(201).json({
    message: 'Laporan berhasil dikirim. Terima kasih! Pengelola akan memeriksanya.',
    data: mapLaporan(lengkap),
  })
})

/**
 * PATCH /laporan/:id/verifikasi — admin mencocokkan laporan dengan fakta lapangan,
 * lalu memilih tindakan. Tindakan yang dipilih diterapkan ke data tempat.
 */
router.patch('/:id/verifikasi', requireAuth, requireAdmin, async (req, res) => {
  const laporan = await cariLaporan(req.params.id)
  if (!laporan) {
    return res.status(404).json({
      error: { message: 'Laporan tidak ditemukan.', code: 'NOT_FOUND' },
    })
  }

  const status = String(req.body?.status || '').trim().toLowerCase()
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({
      error: { message: "Status harus 'approved' atau 'rejected'.", code: 'VALIDATION' },
    })
  }

  const catatanAdmin = String(req.body?.catatan_admin || '').trim()
  if (catatanAdmin.length > 1000) {
    return res.status(400).json({
      error: { message: 'Catatan verifikasi maksimal 1000 karakter.', code: 'VALIDATION' },
    })
  }
  if (status === 'rejected' && catatanAdmin.length < 5) {
    return res.status(400).json({
      error: { message: 'Berikan alasan penolakan (minimal 5 karakter).', code: 'VALIDATION' },
    })
  }

  const tindakan = String(req.body?.tindakan || '').trim() || TINDAKAN_DEFAULT[laporan.jenis] || 'tidak_ada_perubahan'
  if (!TINDAKAN_VALID.includes(tindakan)) {
    return res.status(400).json({
      error: { message: 'Tindakan verifikasi tidak dikenal.', code: 'VALIDATION' },
    })
  }

  // Terapkan hasil pengecekan lapangan ke tabel tempat.
  if (status === 'approved' && tindakan !== 'tidak_ada_perubahan') {
    const tempat = (
      await query('SELECT menu FROM tempat WHERE id = $1', [laporan.tempat_id])
    ).rows[0]

    const perubahan = {}
    const gabungMenu = (menuLama, menuBaru) =>
      menuBaru ? [menuLama, menuBaru].filter(Boolean).join('\n') : menuLama

    if (tindakan === 'ditandai_tutup') {
      perubahan.status = 'tutup'
    } else if (tindakan === 'alamat_diperbarui') {
      if (!laporan.alamat_baru) {
        return res.status(400).json({
          error: { message: 'Laporan ini tidak menyertakan alamat baru.', code: 'VALIDATION' },
        })
      }
      perubahan.alamat = laporan.alamat_baru
      if (laporan.lat_baru !== null && laporan.lng_baru !== null) {
        perubahan.lat = laporan.lat_baru
        perubahan.lng = laporan.lng_baru
      }
    } else if (tindakan === 'menu_ditambahkan' || tindakan === 'pemilik_diverifikasi') {
      if (laporan.menu_usulan) {
        perubahan.menu = gabungMenu(tempat?.menu, laporan.menu_usulan)
      }
      if (tindakan === 'pemilik_diverifikasi') {
        if (!laporan.user_id) {
          return res.status(400).json({
            error: { message: 'Akun pelapor sudah tidak ada, klaim tidak bisa diverifikasi.', code: 'VALIDATION' },
          })
        }
        perubahan.dibuat_oleh = laporan.user_id
        perubahan.sumber = 'pengguna'
      }
    }

    const kolomDiperbolehkan = [
      'status', 'alamat', 'lat', 'lng', 'menu', 'dibuat_oleh', 'sumber', 'catatan_moderasi',
    ]
    const entries = Object.entries(perubahan)
    if (entries.some(([kolom]) => !kolomDiperbolehkan.includes(kolom))) {
      return res.status(500).json({
        error: { message: 'Kolom perubahan tidak dikenal.', code: 'INTERNAL_ERROR' },
      })
    }

    const catatanRingkas =
      `[${LABEL_TINDAKAN[tindakan]}] ${JENIS_LAPORAN[laporan.jenis]?.label || 'Laporan'}: ` +
      `${laporan.deskripsi.slice(0, 120)}${catatanAdmin ? ` — Catatan admin: ${catatanAdmin.slice(0, 180)}` : ''}`
    perubahan.catatan_moderasi = catatanRingkas.slice(0, 900)

    const sets = Object.keys(perubahan).map((kolom, i) => `${kolom} = $${i + 1}`)
    const values = Object.values(perubahan)
    values.push(laporan.tempat_id)
    await query(
      `UPDATE tempat SET ${sets.join(', ')} WHERE id = $${values.length}`,
      values,
    )
  }

  const { rows } = await query(
    `UPDATE laporan
     SET status = $1, catatan_admin = $2, tindakan = $3, verified_by = $4, verified_at = now()
     WHERE id = $5
     RETURNING *`,
    [status, catatanAdmin, tindakan, req.user.id, laporan.id],
  )

  const final = await cariLaporan(rows[0].id)
  return res.json({
    message:
      status === 'approved'
        ? `Laporan disetujui. Tindakan "${LABEL_TINDAKAN[tindakan]}" sudah diterapkan ke data tempat.`
        : 'Laporan ditolak.',
    data: mapLaporan(final),
  })
})

export default router
