# Intinya One · Handoff shared UI

16 Desember 2026 · Repo `intinyagroup/ui` · Baseline `716e542` · Snapshot sebelum rilis.

## Paket untuk Intinya One

Versi yang disiapkan untuk rilis ini adalah `@intinyagroup/tokens@0.3.0`, `@intinyagroup/ui@0.2.12`, `@intinyagroup/grid-core@0.3.0`, `@intinyagroup/data-table@0.3.0` dan `@intinyagroup/rich-text@0.2.0`. Verifikasi ketersediaan di registry sebelum memasang. Bagian berikut mencatat kondisi saat audit awal dan versi lama di consumer.

## Untuk mulai di chat berikutnya

> Baca `AGENTS.md` dan `docs/INTINYA_ONE_UI_HANDOFF.md` di repo ui, lalu periksa diff dan versi paket yang benar-benar dipakai consumer. Lanjutkan dari kontrak editor dan tabel di bawah. Uji tarball pada satu consumer sebelum memperluas migrasi. Pertahankan kompatibilitas HTML dan pisahkan schema Workspace dari Knowledge. Jangan publish atau mengubah data lama tanpa keputusan rilis dan migrasi.

**Keputusan utama.** Gunakan JSON Tiptap untuk membuka dan mengedit dokumen kembali. Sediakan HTML dan teks polos dari revisi yang sama. Gunakan `@intinyagroup/data-table` untuk grid TanStack Svelte, dan beri alias `SimpleTable` pada DataTable sederhana dari `@intinyagroup/ui` jika keduanya dipakai. Aktifkan tampilan Intinya One lewat token per aplikasi.

**Batas perubahan.** Yang sudah dikerjakan ada di repo ini, termasuk tes, Storybook stories dan [catatan rilis rich-text](../packages/rich-text/CHANGELOG.md) dan [data-table](../packages/data-table/CHANGELOG.md). Belum ada perubahan API, database, migrasi data, upgrade dependensi aplikasi atau deploy. Temuan consumer berasal dari pembacaan source lokal. Status pekerjaan mengikuti Beads.

## 1. Arsitektur dan pembagian folder

| Lokasi | Tanggung jawab | Aturan integrasi |
| --- | --- | --- |
| [tokens](../packages/tokens/src/base.css) | Warna semantik, font, radius, spacing dan tema | Aplikasi memuat CSS, font dan memilih tema. Hindari duplikasi palet per fitur. |
| [core](../packages/core/src/lib) → `@intinyagroup/ui` | Primitive Svelte, menu, input, tombol, tabel sederhana | Pertahankan API ringan. Gunakan subpath publik untuk impor komponen spesifik. |
| [grid-core](../packages/grid-core/src/lib) | Model TanStack v9, sorting, filter, tree, pagination, keyboard, clipboard, preferensi | Bagikan logika model ke adapter Svelte dan React. Isolasi akses DOM, browser dan storage dari perhitungan. |
| [data-table](../packages/data-table/src/lib) | DataTable Svelte, TreeGrid, QueryBuilder, toolbar dan interaksi | Menerjemahkan props, snippet dan event ke model. Kolom bisnis, izin aksi dan fetch berada di aplikasi. |
| [rich-text](../packages/rich-text/src/lib) | Tiptap, toolbar, serialisasi dan input gambar | Host menentukan profil schema, penyimpanan, upload dan navigasi. |
| [storybook](../packages/storybook/stories) | Contoh konsumsi API publik dan kondisi visual | Gunakan kasus nyata dengan data sintetis, termasuk layar sempit, data kosong dan akses baca saja. |

**Sudah diubah.** Helper pagination, keyboard, clipboard, persist dan utils yang berulang di `data-table/src/lib/table` dan `utils.ts` kini merujuk ke implementasi bersama. Jalur lama tetap menjadi re-export. Logika keyboard TypeScript lepas dari rune Svelte. Dependensi UI dan virtualizer yang tidak dipakai engine dibuang dari grid-core. Virtualizer tetap di adapter Svelte. Rich text memisahkan [dokumen](../packages/rich-text/src/lib/editor/document.ts), [ekstensi](../packages/rich-text/src/lib/editor/extensions.ts) dan [gambar](../packages/rich-text/src/lib/editor/images.ts). Komponen yang disentuh menggunakan subpath UI untuk mengurangi ketergantungan pada barrel besar.

**Arah pemecahan berikutnya.** `RichTextEditor.svelte` dan `DataTable.svelte` masih masing-masing lebih dari 1.400 baris. Ekstrak satu perilaku yang bisa dites dalam satu perubahan. Pertahankan public index dan consumer lama sampai uji kesetaraan selesai.

- `rich-text/src/lib/editor/` menampung schema, serializer dan perintah. Di `components/` pisahkan toolbar, menu seleksi, slash menu dan dialog media. Satu pemilik lifecycle Editor mengatur mount, destroy dan focus.
- `data-table/src/lib/table/` menampung adapter state Svelte. Di `components/data-table/_components/` pisahkan toolbar, bulk actions, cards mobile dan viewport. Satukan jalur rendering baris biasa dengan virtual sebelum menambah opsi baru.
- `grid-core/src/lib/` mempertahankan model dan utilitas umum. Uji consumer React sebelum memindahkan ekspor atau mengubah generic. Hindari rename folder massal.
- Aplikasi menyimpan kolom, query key, session, ACL, uploader dan mapping DTO di fitur masing-masing. Shell, rail desktop, navigasi bawah, breadcrumb dan drawer layar penuh adalah komposisi host. Ekstrak ke paket bersama ketika kontrak navigasi antar-host sudah jelas.

## 2. Rich text · satu revisi, tiga representasi

Sebelumnya `onUpdate(html)` hanya menyediakan string. Sekarang [RichTextEditor](../packages/rich-text/src/lib/components/RichTextEditor.svelte) menerima `content` awal berupa HTML atau JSON Tiptap. `onUpdate(html)` masih menerima tepat satu string. Callback opsional `onDocumentChange` mengirim `{ json, html, text }` saat isi berubah. Memasang keduanya akan memanggil keduanya. Hubungkan autosave ke satu callback saja.

```svelte
<script lang="ts">
  import { RichTextEditor, type RichTextContent, type RichTextDocument }
    from "@intinyagroup/rich-text"
  let { documentId, initial, saveDraft }: {
    documentId: string
    initial: RichTextContent
    saveDraft: (id: string, snapshot: RichTextDocument) => void
  } = $props()
</script>

{#key documentId}
  <RichTextEditor content={initial} ariaLabel="Catatan proyek"
    onDocumentChange={(doc) => saveDraft(documentId, doc)} />
{/key}
```

`content` dibaca saat mount. Tunggu data siap sebelum mount. Saat ganti record, selesaikan atau batalkan autosave lama berdasarkan ID dan revision, lalu remount dengan key baru. Jangan mengubah key pada setiap input karena posisi kursor dan undo akan hilang. Untuk refresh dari luar pada ID yang sama, tangani konflik draft dulu.

| Representasi | Pemakaian | Konsekuensi untuk API aplikasi |
| --- | --- | --- |
| `json` | Dokumen Tiptap dengan root `type: "doc"`, node, marks, attrs | Sumber utama yang disarankan di PostgreSQL `jsonb`. Validasi schema dan attrs sesuai profil, versi schema dan revisi dokumen. |
| `html` | Preview, kompatibilitas lama dan kebutuhan render | Turunkan dari revisi yang sama. Bila disimpan sebagai cache, regenerasi atau sanitasi di backend sebelum dirender. |
| `text` | Ringkasan, pencarian dan notifikasi | Pemisah blok berupa newline. Pertahankan aturan ACL pada indeks. Teks kosong bisa berarti dokumen hanya berisi media. |

**Migrasi yang aman.** Bedakan JSON Tiptap dari envelope lama `{ html: "..." }`. Pakai parser sesuai format dan schema asal. Simpan salinan asal, lakukan dry run pada sampel, bandingkan isi, link, tabel, gambar dan marks setelah buka ulang. Bila ada node tak dikenal, tahan penulisan dan tampilkan versi baca saja agar isi tidak hilang. Host mengatur debounce, deteksi revisi usang dan retry idempoten. Perubahan kontrak API atau kolom mengikuti aturan repo aplikasi.

**Temuan antarmuka yang sudah ditangani.** Toolbar mendukung label aksesibel, status aktif dan ruang sentuh di layar sempit. Menu seleksi mengikuti mode dan akses edit. Mode `classic` menampilkan toolbar tetap, `bubble` mengutamakan seleksi, `none` menyembunyikan toolbar. Untuk baca saja gunakan `editable={false}`. Perubahan editable tidak memicu autosave. Perbaikan lain mencakup registrasi Link/Underline ganda, slash menu tanpa hasil, cakupan CSS Tiptap, benturan nama Image dengan API browser, helper data URL, paste/drop dan pelaporan kegagalan gambar melalui `onImageError`.

**Batas yang perlu dipertahankan.** Mode toolbar mengatur tampilan. Pembatasan node membutuhkan profil schema tersendiri. Untuk Notes gunakan subset ringan. Untuk Knowledge pertahankan heading, tabel, task list, link dan aturan URL. Untuk gambar produksi, pasang `onImageUpload(file) => Promise<string>` di host dan gunakan referensi Media yang stabil serta berizin. Fallback data URL berisiko membesarkan dokumen. Jangan menyimpan signed URL sementara sebagai identitas file. ID sementara subpage berbasis waktu masih perlu diganti melalui callback pembuatan halaman oleh host sebelum dipakai untuk data permanen.


## 3. DataTable · dua API dengan nama yang mirip

| Kebutuhan | Impor | Kontrak |
| --- | --- | --- |
| Daftar sederhana | `import { DataTable as SimpleTable } from "@intinyagroup/ui"` | `DataTableColumnDef` milik core memiliki bentuk khusus. |
| Grid operasional Svelte | `import { DataTable, type DataTableColumnDef } from "@intinyagroup/data-table"` | Alias generik baru mengikat `coreFeatures` TanStack Table v9. `ColumnDef` mentah tetap diekspor. |
| Engine atau adapter lain | `@intinyagroup/grid-core` | Lockfile UI memakai `@tanstack/table-core` 9.2.4. Periksa versi yang benar-benar ter-resolve di tiap consumer. |

```svelte
<script lang="ts">
  import { DataTable, type DataTableColumnDef } from "@intinyagroup/data-table"
  type Item = { id: string, name: string, qty: number }
  let { rows }: { rows: Item[] } = $props()
  let selected = $state<string[]>([])
  const columns: DataTableColumnDef<Item>[] = [
    { accessorKey: "name", header: "Barang" },
    { accessorKey: "qty", header: "Jumlah" }
  ]
</script>

<DataTable data={rows} {columns} getRowId={(row) => row.id}
  selectable selectedIds={selected} onSelectionChange={(ids) => selected = ids}
  mobileCardView keyboardNav />
```

**Perubahan perilaku saat upgrade.** Sebelumnya `selectedIds` diabaikan. Sekarang prop itu membuat pilihan dikontrol parent. Array konstan `selectedIds={[]}` akan membuat semua pilihan kembali kosong. Perbarui dari `onSelectionChange` atau hilangkan prop untuk state internal. Berikan `getRowId` yang unik dan stabil, khususnya untuk pagination server. Fallback index bisa merujuk ke barang berbeda setelah halaman atau data berganti. Reset pilihan saat pindah tenant, akun atau konteks daftar.

**Kontrak server.** Dengan `serverSide`, kirim satu halaman di `data` dan total hasil filter di `rowCount`. Aktifkan pagination, sorting dan filtering manual sesuai kemampuan endpoint. TanStack Query di aplikasi mengatur fetch dan cache, sedangkan grid mengirim perubahan state. Sertakan scope akses, halaman, ukuran, sort dan filter pada query key. Validasi field yang boleh difilter dan disortir di backend.

| Input | Event | Perilaku host |
| --- | --- | --- |
| `externalPagination` | `onPaginationChange` | `pageIndex` mulai dari 0. Konversi ke format API di adapter. |
| `externalSorting` | `onSortingChange` | Array `{ id, desc }`. Kembali ke halaman awal saat urutan berubah. |
| `externalFilter` | `onFilterChange` | Ambil `globalFilter` dari detail yang sudah melalui debounce. |
| `externalColumnFilters` | `onColumnFilterChange` | Gabungkan `columnId` dan `filterValue`. Hapus filter saat nilai dikosongkan. |

**Perbaikan lokal.** Registrasi `sortFns` dan `filterFns`, normalisasi pagination, penanganan filter tanpa state usang, reorder memakai ID kolom, integrasi Ark dropdown, render detail dan virtualizer, props baris terpin dan biasa, keyboard serta clipboard. Membuka menu atau resize tidak lagi mengubah sort. Header mengumumkan urutan melalui `aria-sort`. Select all hanya mengubah pilihan pada halaman tampak dan mempertahankan pilihan dari halaman lain.

**Ekspor.** Export Selected memakai baris terpilih dalam data terfilter. Tombol dinonaktifkan bila sebagian pilihan tidak tersedia agar unduhan tidak diam-diam parsial. Ekspor biasa hanya mencakup data yang dimuat. Untuk semua hasil lintas halaman gunakan endpoint aplikasi dengan pemeriksaan izin per permintaan. Nilai HTML spreadsheet sudah di-escape. Format Excel lama masih menghasilkan HTML `.xls` meskipun callback bernama `xlsx`. Tetapkan kontrak format dan uji formula spreadsheet dari teks pengguna sebelum memakai ekspor untuk input tak tepercaya.

**Risiko tersisa.** Uji lazy loading TreeGrid karena deteksi bentuk pohon masih bergantung pada baris pertama dan loader memodifikasi node hasil flatten. Uji kombinasi virtual scroll, pin, grouping, edit, expand dan navigasi keyboard. Pisahkan preferensi tabel per akun, tenant, versi kolom dan halaman melalui `tableId`. Verifikasi pemulihan sort dan page size karena state yang disimpan lebih lengkap dari yang dimuat kembali.

## 4. Desain Intinya One

Tambahkan `@import "@intinyagroup/tokens/base.css"` ke CSS global sekali, lalu pasang `<html data-ui-theme="one">` agar portal menu mendapatkan tema yang sama. Host menyediakan Plus Jakarta Sans Variable dan menerapkan `font-family: var(--ui-font-sans)`. Pastikan Tailwind consumer memindai dist paket Svelte yang digunakan. Tema lama tetap tersedia. Gunakan tema `dark` yang ada untuk mode gelap.

- Latar putih, teks `#182d4e`, aksi utama `#205be5`, permukaan sekunder `#f6f8fc`, sukses `#047b78` dan radius `0.5rem`. Gunakan token semantik termasuk state fokus, border dan destructive.
- Desktop menempatkan pencarian dan aksi di dekat data, dengan toolbar ringkas, detail berhierarki dan breadcrumb dari host. Mobile memakai kartu bila kolom terlalu banyak, toolbar editor bisa digeser dan host dapat membuka detail layar penuh.
- Uji pada 360 px, zoom 200%, keyboard, reduced motion, RTL, label panjang dan menu di portal. Sertakan loading, error, empty, read-only dan izin terbatas. Sebagian label tabel masih Inggris. Sediakan kamus label per host sebelum mengganti bahasa default.
- Referensi untuk pengembangan selanjutnya ada di [story editor](../packages/storybook/stories/RichTextEditor.stories.ts) dan [story tabel](../packages/storybook/stories/EnterpriseDataTable.stories.ts). Tampilan aplikasi yang mem-pin versi lama belum berubah.


## 5. Peta consumer dan urutan adopsi

Path berikut relatif terhadap direktori induk repo `ui`. Angka menunjukkan deklarasi manifest lokal sebelum rilis. Periksa lockfile dan alias bundler saat implementasi.

| Consumer | Bukti dan dampak |
| --- | --- |
| `midory-platform/apps/workspace` dan `midory-workspace/apps/workspace` | Keduanya mem-pin UI 0.2.10, tokens 0.2.2, rich-text 0.1.2 dan data-table 0.2.1. Tentukan checkout aktif sebelum mengedit. Di platform, uji `src/lib/features/admin/components/UserTable.svelte` dan `OrgTable.svelte`. Alias `src/lib/types/table.ts` bisa digantikan dengan impor tipe dari paket tabel setelah diuji. |
| Knowledge lama di Workspace | `src/lib/features/knowledge/components/KnowledgeEditor.svelte` memuat editor secara lazy, memakai `onUpdate` dan draft dengan properti `html`. Pertahankan metadata draft lain dan uji restore versi lama. |
| Intinya One · Workspace | `midory-platform/apps/workspace/one/RichTextField.svelte` dan `noteEditor.ts` sudah memasangkan teks dengan JSON. Pertahankan `noteDoc` dan `detail` serta pemeriksaan dokumen. Profil catatan membatasi heading ke H2/H3 dan mengurangi node yang diizinkan. |
| Intinya One · Knowledge | `midory-platform/apps/knowledge/one/{Manuscript.svelte,documentEditor.ts,DocumentToolbar.svelte}` punya kontrak `body` dan `note`, validasi link HTTP(S), heading H1–H3, task list dan tabel. Buat fixture round trip dengan schema ini sebelum memakai editor bersama. |
| `selfietime-admin` | UI vendor `0.2.11.tgz`, tokens 0.2.2, data-table 0.2.1 dan rich-text 0.1.2. Periksa `src/lib/components/{AdminDataTable.svelte,LazyRichTextEditor.svelte}`, shim `src/lib/vendor/rich-text-ui.ts` dan alias subpath. Teruskan callback baru serta `ariaLabel` melalui wrapper sebelum melepas manipulasi DOM lama. |
| `ticketing` | UI ^0.2.9, data-table ^0.2.1, TanStack Table ^9.2.8. `src/lib/features/invoices/components/InvoiceTable.svelte` memakai `serverSide` dengan `rowCount={invoices.length}`. Periksa apakah array mencakup seluruh hasil. Jika hanya satu halaman, gunakan total dari API. Uji juga admin finance payments dan re-export `src/lib/components/ui/table/table-core.ts`. |
| `media/web` | UI 0.2.10 dan tokens 0.2.2. Kandidat awal untuk memvalidasi tema melalui shell, drawer, picker file dan portal menu. Pertahankan arsitektur penyimpanan di Media. |

**Urutan yang disarankan.** Mulai dari tema di Media dan satu tabel admin Workspace dengan ID stabil. Sesudah itu validasi wrapper Selfietime dan pagination Ticketing. Migrasikan editor lewat profil dan adapter per format dengan fixture data lama. Hindari penggantian global semua editor. Kriteria adopsi adalah data tidak hilang setelah save dan reload, pilihan tetap menunjuk entitas yang benar setelah sort dan pindah halaman, serta tidak ada perbedaan hak akses atau perilaku keyboard yang merugikan.

## 6. Verifikasi, rilis dan rollback

Dari root repo gunakan Corepack dengan pnpm sesuai `packageManager`. Build root berfokus pada tokens dan core, dan `ui:quality` memeriksa API core. Jalankan pemeriksaan paket secara eksplisit juga.

```bash
corepack pnpm install --frozen-lockfile
corepack pnpm -r --filter @intinyagroup/data-table... --filter @intinyagroup/rich-text... build
for action in check test
do
  corepack pnpm -r --filter @intinyagroup/grid-core --filter @intinyagroup/data-table --filter @intinyagroup/rich-text "$action" || exit 1
done
corepack pnpm ui:quality
git diff --check
```

**Bukti lokal.** Instalasi terfilter dengan frozen lockfile, build, type check dan 53 tes lulus (28 grid-core, 22 data-table, 3 rich-text). ESLint file TS/Svelte yang berubah dan quality gate core lulus. Script check tiga paket kini menjalankan pemeriksaan nyata. Paket dapat dibungkus lokal dengan `pnpm pack` untuk tokens, grid-core, data-table dan rich-text. Versi tarball masih mengikuti manifest sebelum changeset diterapkan.

- [Tes editor](../packages/rich-text/src/lib/editor/document.test.ts) meliputi kompatibilitas HTML, buka ulang JSON, callout, clear, mode baca dan pembacaan file.
- [Tes seleksi](../packages/data-table/src/lib/table/selection.test.ts) mencakup halaman server, pinned row, parent-controlled selection, menu kolom dan CSV parsial. [Tes engine](../packages/grid-core/src/lib/table-core.test.ts) menguji sort dan filter.
- Chrome pada fixture lokal yang mengimpor hasil build memperlihatkan bold dari bubble menu di JSON dan HTML dengan teks polos yang selaras. Membuka menu kolom mempertahankan urutan. Sort menurun menampilkan Monitor lebih dahulu, menghapus pilihan Monitor menyisakan Lampu saja di CSV. Tampilan 360 px dan dark RTL dicek secara visual, tanpa overflow horizontal halaman pada sampel tersebut.
- Belum diuji pada aplikasi consumer, build penuh Storybook, adapter React, semua kombinasi grid atau migrasi backend. Ada peringatan deprecation Vite/Vitest pada tooling pengujian. `grid-core` masih mendeklarasikan peer Svelte. `rich-text` sekarang memakai `cn` dari `@intinyagroup/ui/utils` sehingga lepas dari dependensi grid.

**Rilis.** Gunakan [panduan changeset](CHANGESET_GUIDE.md) dan [checklist rilis](RELEASE_CHECKLIST.md). Uji tarball bersama dependensi workspace yang sesuai di consumer terisolasi. Periksa duplikasi Svelte/Tiptap/TanStack, resolusi subpath, SSR, hydration dan CSS hasil build produksi. Pastikan catatan rilis menjelaskan perubahan `selectedIds`, cakupan ekspor dan cara memilih sumber autosave. Rilis dan deploy tetap keputusan terpisah.

**Rollback.** Untuk tema, kembalikan atribut sebelumnya. Untuk paket, pulihkan pin atau tarball, wrapper dan lockfile versi sebelumnya sebagai satu kesatuan. Pertahankan jalur baca HTML dan salinan draft asal selama periode transisi. Jangan menimpa JSON baru dengan hasil konversi lewat editor lama yang hanya memahami sebagian node.

**Pelacakan.** Di tracker lokal lintas repo, pekerjaan ini tercatat sebagai `platform-ap2`. Validasi rilis memakai `platform-8jk`, profil editor `platform-tm2` dan pemisahan komponen serta perilaku grid `platform-1or`.
