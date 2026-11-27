-- ==========================================================================
-- RasaAtlas — Migrasi 004: Galeri foto, daftar menu, foto ulasan, dan arsip
-- ==========================================================================

-- Galeri foto tambahan pada tempat (disimpan sebagai array URL JSON)
ALTER TABLE tempat ADD COLUMN IF NOT EXISTS foto_tambahan TEXT NOT NULL DEFAULT '[]';

-- Foto opsional pada ulasan pengguna
ALTER TABLE ulasan ADD COLUMN IF NOT EXISTS foto_url TEXT NOT NULL DEFAULT '';
