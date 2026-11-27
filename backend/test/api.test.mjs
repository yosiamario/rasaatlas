/**
 * Uji integrasi API RasaAtlas dengan database sungguhan.
 *
 * Jalankan dari folder backend:
 *   npm test
 *
 * DATABASE_URL dibaca dari environment atau backend/.env. Bila kosong, seluruh
 * pengujian dilewati. Setiap data uji dibersihkan lagi di akhir.
 */
import 'dotenv/config'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { after, before, describe, test } from 'node:test'
import app from '../src/app.js'
import { closePool, ensureSchema, pool, query } from '../src/db.js'
import { applyMigrations } from '../src/migrate.js'

const adaDatabase = Boolean(process.env.DATABASE_URL?.trim())
const akhiran = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const emailUji = `uji-${akhiran}@rasaatlas.test`
const namaUji = `Warung Uji ${akhiran}`

let server
let baseUrl
let token
let userId
let tempatId
let tempatSlug

async function panggil(path, { method = 'GET', body, bearer } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  const teks = await res.text()
  let json = null
  try {
    json = teks ? JSON.parse(teks) : null
  } catch {
    json = teks
  }

  return { status: res.status, body: json }
}

describe('RasaAtlas API', { skip: !adaDatabase && 'DATABASE_URL belum diset' }, () => {
  before(async () => {
    await ensureSchema()
    server = createServer(app)
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    baseUrl = `http://127.0.0.1:${server.address().port}`
  })

  after(async () => {
    if (tempatId) await query('DELETE FROM tempat WHERE dibuat_oleh = $1', [userId || -1])
    if (userId) await query('DELETE FROM users WHERE id = $1', [userId])
    if (server) await new Promise((resolve) => server.close(resolve))
    await closePool()
  })

  test('migrasi tercatat dan idempotent', async () => {
    const hasil = await applyMigrations((text, params) => pool.query(text, params))
    assert.deepEqual(hasil.applied, [], 'migrasi kedua tidak boleh menerapkan ulang')
    assert.ok(hasil.skipped.includes('001_init'))
  })

  test('GET /health mengembalikan status ok', async () => {
    const { status, body } = await panggil('/health')
    assert.equal(status, 200)
    assert.equal(body.status, 'ok')
    assert.equal(typeof body.tempat, 'number')
  })

  test('GET /tempat mengembalikan list dan meta', async () => {
    const { status, body } = await panggil('/tempat?limit=3')
    assert.equal(status, 200)
    assert.ok(Array.isArray(body.data))
    assert.ok(body.data.length <= 3)
    assert.equal(body.meta.limit, 3)
    assert.ok(body.meta.total >= body.data.length)
    assert.ok(body.data[0].slug)

    const detail = await panggil(`/tempat/${body.data[0].slug}`)
    assert.equal(detail.status, 200)
    assert.equal(detail.body.data.slug, body.data[0].slug)
    assert.ok(Array.isArray(detail.body.terkait))
  })

  test('GET /tempat/:id yang tidak ada menghasilkan 404', async () => {
    const { status, body } = await panggil('/tempat/tidak-ada-tempat-ini')
    assert.equal(status, 404)
    assert.equal(body.error.code, 'NOT_FOUND')
  })

  test('POST /tempat menolak pengguna yang belum masuk', async () => {
    const { status, body } = await panggil('/tempat', {
      method: 'POST',
      body: { nama: namaUji, alamat: 'Jl. Uji No. 1', kategori_id: 1, harga: 10000 },
    })
    assert.equal(status, 401)
    assert.equal(body.error.code, 'UNAUTHORIZED')
  })

  test('registrasi akun baru berhasil', async () => {
    const { status, body } = await panggil('/auth/register', {
      method: 'POST',
      body: { nama: 'Penguji RasaAtlas', email: emailUji, password: 'rahasia123', nim: '2401019999' },
    })
    assert.equal(status, 201)
    assert.equal(typeof body.token, 'string')
    assert.equal(body.user.email, emailUji)
    assert.equal(body.user.password_hash, undefined)

    token = body.token
    userId = body.user.id

    const ganda = await panggil('/auth/register', {
      method: 'POST',
      body: { nama: 'Penguji Lain', email: emailUji, password: 'rahasia123' },
    })
    assert.equal(ganda.status, 409)
    assert.equal(ganda.body.error.code, 'EMAIL_TAKEN')
  })

  test('login menolak password salah', async () => {
    const { status } = await panggil('/auth/login', {
      method: 'POST',
      body: { email: emailUji, password: 'salah-sekali' },
    })
    assert.equal(status, 401)
  })

  test('POST /tempat memvalidasi input', async () => {
    const namaPendek = await panggil('/tempat', {
      method: 'POST',
      bearer: token,
      body: { nama: 'A', alamat: 'Jl. Uji No. 1', kategori_id: 1, harga: 10000 },
    })
    assert.equal(namaPendek.status, 400)
    assert.equal(namaPendek.body.error.code, 'VALIDATION')

    const koordinatSetengah = await panggil('/tempat', {
      method: 'POST',
      bearer: token,
      body: {
        nama: namaUji,
        alamat: 'Jl. Uji No. 1',
        kategori_id: 1,
        harga: 10000,
        lat: -6.99,
      },
    })
    assert.equal(koordinatSetengah.status, 400)

    const kategoriSalah = await panggil('/tempat', {
      method: 'POST',
      bearer: token,
      body: { nama: namaUji, alamat: 'Jl. Uji No. 1', kategori_id: 999, harga: 10000 },
    })
    assert.equal(kategoriSalah.status, 400)
  })

  test('POST /tempat menyimpan tempat baru sebagai kontribusi pengguna', async () => {
    const { status, body } = await panggil('/tempat', {
      method: 'POST',
      bearer: token,
      body: {
        nama: namaUji,
        kategori_id: 1,
        alamat: 'Jl. Uji No. 1, Semarang Tengah',
        harga: 15000,
        jam_buka: '10.00-20.00',
        deskripsi: 'Tempat uji otomatis.',
        foto_url: '/images/tempat/nasi-ayam.jpg',
        lat: -6.982,
        lng: 110.409,
      },
    })

    assert.equal(status, 201)
    assert.equal(body.data.nama, namaUji)
    assert.equal(body.data.sumber, 'pengguna')
    assert.equal(body.data.dibuat_oleh, userId)
    assert.equal(body.data.kontributor, 'Penguji RasaAtlas')
    assert.equal(body.data.rating, 0)
    assert.equal(body.data.harga, 15000)
    assert.equal(body.data.lat, -6.982)
    assert.equal(body.data.lng, 110.409)
    assert.match(body.data.slug, /^warung-uji-/)

    tempatId = body.data.id
    tempatSlug = body.data.slug

    const detail = await panggil(`/tempat/${tempatSlug}`)
    assert.equal(detail.status, 200)
    assert.equal(detail.body.data.id, tempatId)

    const cari = await panggil(`/tempat?q=${encodeURIComponent(akhiran)}`, { bearer: token })
    assert.equal(cari.status, 200)
    assert.ok(cari.body.data.some((item) => item.id === tempatId), 'tempat baru muncul di pencarian')

    const daftarKontribusi = await panggil('/tempat?sort=terbaru&limit=5', { bearer: token })
    assert.ok(
      daftarKontribusi.body.data.some((item) => item.id === tempatId),
      'tempat baru muncul di urutan terbaru',
    )
  })

  test('nama yang sama mendapat slug unik', async () => {
    const { status, body } = await panggil('/tempat', {
      method: 'POST',
      bearer: token,
      body: {
        nama: namaUji,
        kategori_id: 1,
        alamat: 'Jl. Uji No. 2, Semarang Tengah',
        harga: 12000,
      },
    })

    assert.equal(status, 201)
    assert.notEqual(body.data.slug, tempatSlug)
    assert.equal(body.data.slug, `${tempatSlug}-2`)
  })

  test('PUT /auth/me memperbarui profil', async () => {
    const { status, body } = await panggil('/auth/me', {
      method: 'PUT',
      bearer: token,
      body: { nama: 'Penguji RasaAtlas', nim: '2401019999', bio: 'Suka kuliner Semarang.' },
    })
    assert.equal(status, 200)
    assert.equal(body.user.bio, 'Suka kuliner Semarang.')

    const me = await panggil('/auth/me', { bearer: token })
    assert.equal(me.status, 200)
    assert.equal(me.body.user.bio, 'Suka kuliner Semarang.')
  })

  test('GET /tempat/saya mengembalikan kontribusi pengguna', async () => {
    const { status, body } = await panggil('/tempat/saya', { bearer: token })
    assert.equal(status, 200)
    assert.ok(Array.isArray(body.data))
    assert.ok(body.data.some((t) => t.id === tempatId))
  })

  test('PUT /tempat/:id memperbarui data tempat sendiri', async () => {
    const { status, body } = await panggil(`/tempat/${tempatId}`, {
      method: 'PUT',
      bearer: token,
      body: {
        nama: `${namaUji} Diperbarui`,
        alamat: 'Jl. Uji No. 10, Semarang',
        kategori_id: 1,
        harga: 20000,
        deskripsi: 'Deskripsi diperbarui.',
      },
    })
    assert.equal(status, 200)
    assert.equal(body.data.nama, `${namaUji} Diperbarui`)
    assert.equal(body.data.harga, 20000)
  })

  test('POST dan GET /favorit mengelola bookmark tempat', async () => {
    const tambah = await panggil(`/favorit/${tempatId}`, {
      method: 'POST',
      bearer: token,
    })
    assert.equal(tambah.status, 201)

    const daftar = await panggil('/favorit', { bearer: token })
    assert.equal(daftar.status, 200)
    assert.ok(daftar.body.data.some((f) => f.id === tempatId))

    const hapus = await panggil(`/favorit/${tempatId}`, {
      method: 'DELETE',
      bearer: token,
    })
    assert.equal(hapus.status, 200)
  })

  test('POST dan GET /tempat/:id/ulasan mengelola ulasan & rating', async () => {
    const ulas = await panggil(`/tempat/${tempatId}/ulasan`, {
      method: 'POST',
      bearer: token,
      body: { rating: 5, komentar: 'Sangat lezat dan porsi banyak!' },
    })
    assert.equal(ulas.status, 201)
    assert.equal(ulas.body.data.rating, 5)

    const list = await panggil(`/tempat/${tempatId}/ulasan`)
    assert.equal(list.status, 200)
    assert.ok(list.body.data.length > 0)
    assert.equal(list.body.data[0].komentar, 'Sangat lezat dan porsi banyak!')
  })

  test('alur laporan: kirim, cegah duplikat, lalu verifikasi admin', async () => {
    const alamatBaru = 'Jl. Uji Pindah No. 9, Semarang Tengah'
    const lapor = await panggil('/laporan', {
      method: 'POST',
      bearer: token,
      body: {
        tempat_id: tempatId,
        jenis: 'pindah',
        deskripsi: 'Warung ini pindah ke Jl. Uji Pindah sejak bulan lalu.',
        alamat_baru: alamatBaru,
        lat_baru: -6.99,
        lng_baru: 110.42,
      },
    })
    assert.equal(lapor.status, 201)
    assert.equal(lapor.body.data.status, 'pending')
    assert.equal(lapor.body.data.jenis, 'pindah')
    const laporanId = lapor.body.data.id

    const duplikat = await panggil('/laporan', {
      method: 'POST',
      bearer: token,
      body: {
        tempat_id: tempatId,
        jenis: 'pindah',
        deskripsi: 'Laporan kedua untuk tempat dan jenis yang sama.',
        alamat_baru: alamatBaru,
      },
    })
    assert.equal(duplikat.status, 409)
    assert.equal(duplikat.body.error.code, 'DUPLICATE')

    const saya = await panggil('/laporan/saya', { bearer: token })
    assert.equal(saya.status, 200)
    assert.ok(saya.body.data.some((l) => l.id === laporanId))

    const ditolak = await panggil('/laporan', { bearer: token })
    assert.equal(ditolak.status, 403)

    // Angkat akun uji menjadi admin untuk menguji verifikasi.
    await query("UPDATE users SET role = 'admin' WHERE id = $1", [userId])
    const loginAdmin = await panggil('/auth/login', {
      method: 'POST',
      body: { email: emailUji, password: 'rahasia123' },
    })
    const adminToken = loginAdmin.body.token

    const antrean = await panggil('/laporan?status=pending', { bearer: adminToken })
    assert.equal(antrean.status, 200)
    assert.ok(antrean.body.data.some((l) => l.id === laporanId))

    const verifikasi = await panggil(`/laporan/${laporanId}/verifikasi`, {
      method: 'PATCH',
      bearer: adminToken,
      body: {
        status: 'approved',
        tindakan: 'alamat_diperbarui',
        catatan_admin: 'Sudah dicek di lapangan, alamat baru benar.',
      },
    })
    assert.equal(verifikasi.status, 200)
    assert.equal(verifikasi.body.data.status, 'approved')
    assert.equal(verifikasi.body.data.tindakan, 'alamat_diperbarui')

    const tempatUpdate = await panggil(`/tempat/${tempatId}`)
    assert.equal(tempatUpdate.body.data.alamat, alamatBaru)
    assert.equal(tempatUpdate.body.data.lat, -6.99)
    assert.equal(tempatUpdate.body.data.lng, 110.42)

    const riwayat = await panggil('/laporan/saya', { bearer: token })
    assert.equal(riwayat.body.data.find((l) => l.id === laporanId).status, 'approved')
  })

  test('nama lengkap dengan angka ditolak saat daftar dan saat ubah profil', async () => {
    const daftar = await panggil('/auth/register', {
      method: 'POST',
      body: { nama: 'Mario 123', email: `nama-${akhiran}@rasaatlas.test`, password: 'rahasia123' },
    })
    assert.equal(daftar.status, 400)
    assert.equal(daftar.body.error.code, 'VALIDATION')

    const ubah = await panggil('/auth/me', {
      method: 'PUT',
      bearer: token,
      body: { nama: 'Tes 456' },
    })
    assert.equal(ubah.status, 400)
  })

  test('tempat bisa menyimpan galeri foto dan daftar menu opsional', async () => {
    const menu = 'Soto ayam\nSate telur puyuh\nEs teh manis'
    const dataUrl =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg=='
    const galeri = ['/images/tempat/nasi-ayam.jpg', '/images/tempat/pizza.jpg', dataUrl]
    const update = await panggil(`/tempat/${tempatId}`, {
      method: 'PUT',
      bearer: token,
      body: {
        nama: `${namaUji} Galeri`,
        alamat: 'Jl. Uji No. 11, Semarang',
        kategori_id: 1,
        harga: 20000,
        menu,
        foto_tambahan: galeri,
      },
    })
    assert.equal(update.status, 200)
    assert.equal(update.body.data.menu, menu)
    assert.deepEqual(update.body.data.foto_tambahan, galeri)

    const detail = await panggil(`/tempat/${tempatId}`)
    assert.deepEqual(detail.body.data.foto_tambahan, galeri)
  })

  test('ulasan bisa diedit termasuk rating dan foto', async () => {
    const daftar = await panggil(`/tempat/${tempatId}/ulasan`)
    const ulasan = daftar.body.data[0]
    assert.ok(ulasan)

    const foto = '/images/tempat/pizza.jpg'
    const edit = await panggil(`/tempat/${tempatId}/ulasan/${ulasan.id}`, {
      method: 'PUT',
      bearer: token,
      body: { rating: 3, komentar: 'Sudah direvisi setelah dicoba lagi.', foto_url: foto },
    })
    assert.equal(edit.status, 200)
    assert.equal(edit.body.data.rating, 3)
    assert.equal(edit.body.data.foto_url, foto)

    const setelah = await panggil(`/tempat/${tempatId}/ulasan`)
    assert.equal(setelah.body.data[0].komentar, 'Sudah direvisi setelah dicoba lagi.')
  })

  test('tempat bisa diarsipkan lalu dipulihkan oleh pemiliknya', async () => {
    const arsip = await panggil(`/tempat/${tempatId}/arsip`, {
      method: 'PATCH',
      bearer: token,
      body: { arsip: true },
    })
    assert.equal(arsip.status, 200)
    assert.equal(arsip.body.data.status, 'arsip')

    const tersembunyi = await panggil(`/tempat?q=${encodeURIComponent(akhiran)}`)
    assert.ok(!tersembunyi.body.data.some((t) => t.id === tempatId), 'tempat arsip tidak tampil di katalog')

    const pulih = await panggil(`/tempat/${tempatId}/arsip`, {
      method: 'PATCH',
      bearer: token,
      body: { arsip: false },
    })
    assert.equal(pulih.status, 200)
    assert.equal(pulih.body.data.status, 'approved')
  })
})
