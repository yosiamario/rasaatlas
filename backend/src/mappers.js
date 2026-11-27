/**
 * Ubah baris PostgreSQL menjadi objek JSON yang rapi untuk frontend.
 * Semua field opsional diberi nilai default agar UI tidak pernah menampilkan
 * undefined.
 */
function parseFotoTambahan(nilai) {
  try {
    const parsed = typeof nilai === 'string' ? JSON.parse(nilai || '[]') : nilai
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string' && x) : []
  } catch {
    return []
  }
}

export function mapTempat(row) {
  if (!row) return null
  return {
    id: row.id,
    slug: row.slug,
    nama: row.nama || 'Tidak diketahui',
    kategori_id: row.kategori_id,
    kategori: row.kategori || 'Tidak diketahui',
    kategori_slug: row.kategori_slug || 'lainnya',
    kategori_ikon: row.kategori_ikon || '🍽️',
    alamat: row.alamat || 'Tidak diketahui',
    harga: Number(row.harga) || 0,
    rating: Number(row.rating) || 0,
    total_ulasan: Number(row.total_ulasan) || 0,
    deskripsi: row.deskripsi || 'Belum ada deskripsi.',
    foto_url: row.foto_url || '',
    lat: row.lat === null || row.lat === undefined ? null : Number(row.lat),
    lng: row.lng === null || row.lng === undefined ? null : Number(row.lng),
    jam_buka: row.jam_buka || 'Tidak diketahui',
    populer: row.populer === true || row.populer === 1 || row.populer === '1',
    osm_id: row.osm_id || null,
    sumber: row.sumber || 'kurasi',
    status: row.status || 'approved',
    catatan_moderasi: row.catatan_moderasi || '',
    menu: row.menu || '',
    foto_tambahan: parseFotoTambahan(row.foto_tambahan),
    dibuat_oleh: row.dibuat_oleh ?? null,
    kontributor: row.sumber === 'pengguna' ? row.kontributor || 'Pengguna RasaAtlas' : null,
    is_favorit: Boolean(row.is_favorit),
    dibuat_pada: row.created_at ? new Date(row.created_at).toISOString() : null,
  }
}

export function mapKategori(row) {
  if (!row) return null
  return {
    id: row.id,
    slug: row.slug,
    nama: row.nama || 'Tidak diketahui',
    ikon: row.ikon || '🍽️',
    deskripsi: row.deskripsi || '',
    jumlah_tempat: Number(row.jumlah_tempat) || 0,
    foto_sampel: row.foto_sampel || '',
  }
}

export function mapUser(row) {
  if (!row) return null
  return {
    id: row.id,
    nama: row.nama || 'Tidak diketahui',
    email: row.email,
    nim: row.nim || '',
    bio: row.bio || '',
    role: row.role || 'user',
    avatar_url: row.avatar_url || '',
    email_verified: Boolean(row.email_verified),
    dibuat_pada: row.created_at ? new Date(row.created_at).toISOString() : null,
  }
}

export function mapLaporan(row) {
  if (!row) return null
  return {
    id: row.id,
    tempat_id: row.tempat_id,
    tempat_nama: row.tempat_nama || 'Tidak diketahui',
    tempat_slug: row.tempat_slug || String(row.tempat_id),
    tempat_alamat: row.tempat_alamat || '',
    tempat_status: row.tempat_status || 'approved',
    tempat_foto: row.tempat_foto || '',
    user_id: row.user_id ?? null,
    pelapor_nama: row.pelapor_nama || 'Pengguna RasaAtlas',
    jenis: row.jenis || 'info_lain',
    deskripsi: row.deskripsi || '',
    alamat_baru: row.alamat_baru || '',
    lat_baru: row.lat_baru === null || row.lat_baru === undefined ? null : Number(row.lat_baru),
    lng_baru: row.lng_baru === null || row.lng_baru === undefined ? null : Number(row.lng_baru),
    menu_usulan: row.menu_usulan || '',
    bukti_url: row.bukti_url || '',
    status: row.status || 'pending',
    catatan_admin: row.catatan_admin || '',
    tindakan: row.tindakan || '',
    verified_by: row.verified_by ?? null,
    verifikator_nama: row.verifikator_nama || '',
    diverifikasi_pada: row.verified_at ? new Date(row.verified_at).toISOString() : null,
    dibuat_pada: row.created_at ? new Date(row.created_at).toISOString() : null,
  }
}

export function mapUlasan(row) {
  if (!row) return null
  return {
    id: row.id,
    tempat_id: row.tempat_id,
    user_id: row.user_id,
    user_nama: row.user_nama || 'Pengguna RasaAtlas',
    user_avatar: row.user_avatar || '',
    rating: Number(row.rating) || 5,
    komentar: row.komentar || '',
    foto_url: row.foto_url || '',
    dibuat_pada: row.created_at ? new Date(row.created_at).toISOString() : null,
    diperbarui_pada: row.updated_at ? new Date(row.updated_at).toISOString() : null,
  }
}
