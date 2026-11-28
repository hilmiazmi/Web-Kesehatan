/**
 * Nilai atribut yang aman saat hidrasi.
 *
 * Server mengirim HTML dengan tombol/field dalam keadaan awal. Render klien
 * pertama harus persis sama, walaupun state klien sudah berubah dari sumber
 * lain sebelum hidrasi selesai. Setelah hidrasi, nilai asli boleh dipakai.
 *
 * Ini dipakai untuk atribut boolean yang keadaan awalnya "dinonaktifkan",
 * misalnya tiga `<select>` pada widget pencarian dokter.
 */
export function disabledSaatHidrasi(sudahHidrasi: boolean, nilaiAkhir: boolean): boolean {
  return sudahHidrasi ? nilaiAkhir : true;
}
