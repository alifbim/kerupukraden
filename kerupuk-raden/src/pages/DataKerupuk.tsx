import { useEffect, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { Package, Wallet, Pencil, Plus, ArrowLeft, History } from "lucide-react";
import { supabase } from "../lib/supabase";

type Kerupuk = {
  id: string;
  nama_kerupuk: string;
  harga_jual: number;
  stok_gudang: number;
  satuan: string;
};

type RiwayatStok = {
  id: string;
  tanggal: string;
  jumlah: number;
  catatan: string | null;
  created_at: string;
};

type RiwayatHarga = {
  id: string;
  harga_lama: number;
  harga_baru: number;
  catatan: string | null;
  created_at: string;
};

function tanggalHariIni() {
  const now = new Date();

  return `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

function rupiah(nilai: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(nilai);
}

function formatTanggal(value: string) {
  return new Date(
    value.length === 10 ? value + "T00:00:00" : value
  ).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function DataKerupuk() {
  const [kerupuk, setKerupuk] = useState<Kerupuk | null>(null);

  const [riwayatStok, setRiwayatStok] = useState<
    RiwayatStok[]
  >([]);

  const [riwayatHarga, setRiwayatHarga] = useState<
    RiwayatHarga[]
  >([]);

  const [jumlah, setJumlah] = useState("");
  const [tanggal, setTanggal] = useState(tanggalHariIni());
  const [catatan, setCatatan] = useState("");

  const [mode, setMode] = useState<"utama" | "stok" | "harga" | "riwayatStok" | "riwayatHarga">("utama");
  const [hargaBaru, setHargaBaru] = useState("");
  const [catatanHarga, setCatatanHarga] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function ambilData() {
    setLoading(true);

    try {
      const hasilKerupuk = await supabase
        .from("kerupuk")
        .select("id, nama_kerupuk, harga_jual, stok_gudang, satuan")
        .ilike("nama_kerupuk", "kerupuk raden")
        .single();

      if (hasilKerupuk.error) throw hasilKerupuk.error;

      const produk = hasilKerupuk.data;

      const [hasilStok, hasilHarga] = await Promise.all([
        supabase
          .from("riwayat_stok")
          .select("id, tanggal, jumlah, catatan, created_at")
          .eq("kerupuk_id", produk.id)
          .order("tanggal", { ascending: false })
          .order("created_at", { ascending: false }),

        supabase
          .from("riwayat_harga")
          .select("id, harga_lama, harga_baru, catatan, created_at")
          .eq("kerupuk_id", produk.id)
          .order("created_at", { ascending: false }),
      ]);

      if (hasilStok.error) throw hasilStok.error;
      if (hasilHarga.error) throw hasilHarga.error;

      setKerupuk(produk);
      setRiwayatStok(hasilStok.data ?? []);
      setRiwayatHarga(hasilHarga.data ?? []);
    } catch (err) {
      setKerupuk(null);

      setError(
        "Gagal mengambil data: " +
          ((err as { message?: string }).message ??
            "Terjadi kesalahan")
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void ambilData();
  }, []);

  const jumlahAngkaInput = Number(jumlah);
  const jumlahValid = /^\d+$/.test(jumlah.trim()) &&
    Number.isSafeInteger(jumlahAngkaInput) && jumlahAngkaInput > 0 &&
    jumlahAngkaInput <= 2147483647 - (kerupuk?.stok_gudang ?? 0);
  const hargaAngkaInput = Number(hargaBaru);
  const hargaValid = /^\d+(\.\d{1,2})?$/.test(hargaBaru.trim()) &&
    Number.isFinite(hargaAngkaInput) && hargaAngkaInput > 0 &&
    hargaAngkaInput <= 9999999999.99;

  function kembali() {
    setMode("utama");
    setError("");
    setJumlah("");
    setTanggal(tanggalHariIni());
    setCatatan("");
    setHargaBaru("");
    setCatatanHarga("");
  }

  function bukaFormStok() {
    kembali();
    setSuccess("");
    setMode("stok");
  }

  async function tambahStok(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving || !kerupuk) return;

    setError("");
    setSuccess("");

    const jumlahAngka = Number(jumlah);

    if (!jumlahValid) {
      setError("Jumlah stok harus bilangan bulat positif dan tidak melebihi kapasitas angka database.");
      return;
    }

    if (!tanggal) {
      setError("Tanggal wajib diisi.");
      return;
    }

    setSaving(true);

    try {
      const { error: rpcError } = await supabase.rpc(
        "tambah_stok_kerupuk",
        {
          p_jumlah: jumlahAngka,
          p_tanggal: tanggal,
          p_catatan: catatan.trim() || null,
        }
      );

      if (rpcError) throw rpcError;

      setJumlah("");
      setTanggal(tanggalHariIni());
      setCatatan("");

      setMode("utama");
      setSuccess("Stok kerupuk berhasil ditambahkan!");

      await ambilData();
    } catch (err) {
      setError(
        "Gagal menambahkan stok: " +
          ((err as { message?: string }).message ??
            "Terjadi kesalahan")
      );
    } finally {
      setSaving(false);
    }
  }

  function bukaFormHarga() {
    if (!kerupuk) return;

    setHargaBaru(String(kerupuk.harga_jual));
    setCatatanHarga("");
    setError("");
    setSuccess("");
    setMode("harga");
  }

  async function ubahHarga(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving || !kerupuk) return;

    setError("");
    setSuccess("");

    const hargaAngka = Number(hargaBaru);

    if (
      !Number.isFinite(hargaAngka) ||
      hargaAngka <= 0 ||
      hargaAngka > 9999999999.99 ||
      !/^\d+(\.\d{1,2})?$/.test(hargaBaru.trim())
    ) {
      setError("Masukkan harga kulakan yang valid.");
      return;
    }

    if (hargaAngka === Number(kerupuk.harga_jual)) {
      setError("Harga baru sama dengan harga sebelumnya.");
      return;
    }

    const konfirmasi = window.confirm(
      `Ubah harga kulakan dari ${rupiah(
        kerupuk.harga_jual
      )} menjadi ${rupiah(hargaAngka)}?\n\n` +
        "Harga baru hanya berlaku untuk pengambilan baru. " +
        "Transaksi sebelumnya tetap menggunakan harga lama."
    );

    if (!konfirmasi) return;

    setSaving(true);

    try {
      const { error: rpcError } = await supabase.rpc(
        "ubah_harga_kulakan",
        {
          p_harga_baru: hargaAngka,
          p_catatan: catatanHarga.trim() || null,
        }
      );

      if (rpcError) throw rpcError;

      setMode("utama");
      setHargaBaru("");
      setCatatanHarga("");

      setSuccess(
        "Harga kulakan berhasil diperbarui! " +
          "Pengambilan baru akan menggunakan harga terbaru."
      );

      await ambilData();
    } catch (err) {
      setError(
        "Gagal mengubah harga: " +
          ((err as { message?: string }).message ??
            "Terjadi kesalahan")
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p>Memuat data kerupuk...</p>;
  }

  if (!kerupuk) {
    return (
      <div>
        <p style={styles.error}>
          {error || "Data Kerupuk Raden tidak ditemukan."}
        </p>

        <button style={styles.button} onClick={ambilData}>
          Muat Ulang
        </button>
      </div>
    );
  }

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Data Kerupuk Raden</h2>

      <p style={{ color: "#6b7d75" }}>
        Kelola stok gudang dan harga kulakan Kerupuk Raden.
      </p>

      {error && <p style={styles.error}>{error}</p>}
      {success && <p style={styles.success}>{success}</p>}

      {mode !== "utama" && (
        <button type="button" style={{ ...styles.cancelButton, marginBottom: 18 }}
          onClick={kembali} disabled={saving}>
          <ArrowLeft size={16} /> Kembali
        </button>
      )}
      {mode === "utama" && (<>
      {/* Ringkasan stok dan harga */}
      <div style={styles.summary}>
        <div style={styles.summaryCard}>
          <Package size={28} color="#176b4d" />

          <p style={styles.summaryLabel}>Stok Gudang</p>

          <h2 style={styles.summaryNumber}>
            {kerupuk.stok_gudang.toLocaleString("id-ID")}{" "}
            {kerupuk.satuan}
          </h2>
          <button type="button" style={{ ...styles.button, marginTop: 16 }}
            onClick={bukaFormStok} disabled={saving}>
            <Plus size={16} /> Tambah Stok
          </button>
        </div>

        <div style={styles.summaryCard}>
          <Wallet size={28} color="#176b4d" />

          <p style={styles.summaryLabel}>
            Harga Kulakan / {kerupuk.satuan}
          </p>

          <h2 style={styles.summaryNumber}>
            {rupiah(kerupuk.harga_jual)}
          </h2>

          <button
            type="button"
            style={{
              ...styles.button,
              marginTop: 16,
            }}
            onClick={bukaFormHarga}
            disabled={saving}
          >
            <Pencil size={16} />
            Ubah Harga Kulakan
          </button>
        </div>
      </div>

      <div style={styles.actions}>
        <button type="button" style={styles.cancelButton} onClick={() => { setError(""); setSuccess(""); setMode("riwayatStok"); }}><History size={16} /> Riwayat Penambahan Stok</button>
        <button type="button" style={styles.cancelButton} onClick={() => { setError(""); setSuccess(""); setMode("riwayatHarga"); }}><History size={16} /> Riwayat Perubahan Harga</button>
      </div>
      </>)}
      {/* Form perubahan harga */}
      {mode === "harga" && (
        <form onSubmit={ubahHarga} style={styles.form}>
          <h3 style={{ marginTop: 0 }}>
            Ubah Harga Kulakan
          </h3>

          <div style={styles.formGrid}>
            <label style={styles.label}>
              Harga Kulakan Saat Ini

              <input
                type="text"
                value={rupiah(kerupuk.harga_jual)}
                readOnly
                style={{
                  ...styles.input,
                  backgroundColor: "#e9eeea",
                }}
              />
            </label>

            <label style={styles.label}>
              Harga Kulakan Baru (Rp)

              <input
                type="text"
                inputMode="decimal"
                value={hargaBaru}
                onChange={(e) => setHargaBaru(e.target.value)}
                placeholder="Contoh: 4500"
                style={styles.input}
                disabled={saving}
                required
              />
            </label>
          </div>

          <label style={styles.label}>
            Catatan Perubahan Harga (Opsional)

            <textarea
              value={catatanHarga}
              onChange={(e) => setCatatanHarga(e.target.value)}
              placeholder="Contoh: Kenaikan biaya produksi"
              rows={3}
              style={styles.input}
              disabled={saving}
            />
          </label>

          {hargaBaru !== "" && !hargaValid && <p style={styles.error}>Masukkan harga positif tanpa pemisah ribuan. Gunakan titik untuk desimal, maksimal dua angka.</p>}
          <div style={styles.info}>
            Perubahan harga berlaku untuk seluruh sales pada
            pengambilan baru. Transaksi pengambilan sebelumnya
            tetap menggunakan harga lama.
          </div>

          <div style={styles.actions}>
            <button
              type="submit"
              style={styles.button}
              disabled={saving || !hargaValid || hargaAngkaInput === Number(kerupuk.harga_jual)}
            >
              {saving ? "Menyimpan..." : "Simpan Harga"}
            </button>

            <button
              type="button"
              style={styles.cancelButton}
              onClick={kembali}
              disabled={saving}
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {/* Form penambahan stok */}
      {mode === "stok" && (
      <form onSubmit={tambahStok} style={styles.form}>
        <h3 style={{ marginTop: 0 }}>Tambah Stok Kerupuk</h3>

        <div style={styles.formGrid}>
          <label style={styles.label}>
            Jumlah Stok Masuk ({kerupuk.satuan})

            <input
              type="text"
              inputMode="numeric"
              value={jumlah}
              onChange={(e) => setJumlah(e.target.value)}
              placeholder="Masukkan jumlah stok"
              style={styles.input}
              disabled={saving}
              required
            />
          </label>

          <label style={styles.label}>
            Tanggal Penambahan

            <input
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              style={styles.input}
              disabled={saving}
              required
            />
          </label>
        </div>

        <label style={styles.label}>
          Catatan (Opsional)

          <textarea
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="Masukkan catatan penambahan stok"
            rows={3}
            style={styles.input}
            disabled={saving}
          />
        </label>

        {jumlah !== "" && !jumlahValid && <p style={styles.error}>Masukkan jumlah bulat positif dalam batas kapasitas database.</p>}
        {jumlahValid && <p style={styles.info}>Perkiraan stok setelah penambahan: {(kerupuk.stok_gudang + jumlahAngkaInput).toLocaleString("id-ID")} {kerupuk.satuan}</p>}
        <button
          type="submit"
          style={{
            ...styles.button,
            alignSelf: "flex-start",
          }}
          disabled={saving || !jumlahValid || !tanggal}
        >
          <Plus size={18} />

          {saving ? "Menyimpan..." : "Tambah Stok"}
        </button>
      </form>
      )}

      {mode === "riwayatStok" && (<>
      {/* Riwayat penambahan stok */}
      <h3>Riwayat Penambahan Stok</h3>

      <div style={styles.tableWrapper}>
        <table style={styles.table}>
          <thead>
            <tr style={styles.tableHeader}>
              <th style={styles.cell}>No.</th>
              <th style={styles.cell}>Tanggal</th>
              <th style={styles.cell}>Jumlah Masuk</th>
              <th style={styles.cell}>Catatan</th>
            </tr>
          </thead>

          <tbody>
            {riwayatStok.length === 0 ? (
              <tr>
                <td colSpan={4} style={styles.emptyCell}>
                  Belum ada riwayat penambahan stok.
                </td>
              </tr>
            ) : (
              riwayatStok.map((item, index) => (
                <tr key={item.id}>
                  <td style={styles.cell}>{index + 1}</td>

                  <td style={styles.cell}>
                    {formatTanggal(item.tanggal)}
                  </td>

                  <td style={styles.cell}>
                    <strong style={{ color: "#176b4d" }}>
                      +{item.jumlah} {kerupuk.satuan}
                    </strong>
                  </td>

                  <td style={styles.cell}>
                    {item.catatan || "-"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      </>)}
      {mode === "riwayatHarga" && (<>
      {/* Riwayat perubahan harga */}
      <h3>Riwayat Perubahan Harga Kulakan</h3>

      <div style={styles.tableWrapper}>
        <table style={styles.table}>
          <thead>
            <tr style={styles.tableHeader}>
              <th style={styles.cell}>No.</th>
              <th style={styles.cell}>Tanggal</th>
              <th style={styles.cell}>Harga Lama</th>
              <th style={styles.cell}>Harga Baru</th>
              <th style={styles.cell}>Perubahan</th>
              <th style={styles.cell}>Catatan</th>
            </tr>
          </thead>

          <tbody>
            {riwayatHarga.length === 0 ? (
              <tr>
                <td colSpan={6} style={styles.emptyCell}>
                  Belum ada riwayat perubahan harga.
                </td>
              </tr>
            ) : (
              riwayatHarga.map((item, index) => {
                const selisih =
                  Number(item.harga_baru) -
                  Number(item.harga_lama);

                return (
                  <tr key={item.id}>
                    <td style={styles.cell}>{index + 1}</td>

                    <td style={styles.cell}>
                      {formatTanggal(item.created_at)}
                    </td>

                    <td style={styles.cell}>
                      {rupiah(item.harga_lama)}
                    </td>

                    <td style={styles.cell}>
                      <strong>{rupiah(item.harga_baru)}</strong>
                    </td>

                    <td style={styles.cell}>
                      <span
                        style={{
                          color:
                            selisih > 0 ? "#b45309" : "#176b4d",
                          fontWeight: 600,
                        }}
                      >
                        {selisih > 0 ? "+" : "-"}
                        {rupiah(Math.abs(selisih))}
                      </span>
                    </td>

                    <td style={styles.cell}>
                      {item.catatan || "-"}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      </>)}
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  summary: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 18,
    margin: "24px 0",
  },

  summaryCard: {
    padding: 24,
    backgroundColor: "#f5f9f6",
    border: "1px solid #dce9df",
    borderRadius: 12,
  },

  summaryLabel: {
    margin: "12px 0 0",
    color: "#6b7d75",
    fontSize: 14,
  },

  summaryNumber: {
    margin: "10px 0 0",
    color: "#176b4d",
    fontSize: 32,
  },

  form: {
    display: "flex",
    flexDirection: "column",
    gap: 18,
    padding: 24,
    backgroundColor: "#f5f9f6",
    border: "1px solid #dce9df",
    borderRadius: 12,
    marginBottom: 28,
  },

  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: 18,
  },

  label: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
    fontSize: 14,
    fontWeight: 600,
  },

  input: {
    width: "100%",
    padding: 12,
    borderRadius: 8,
    border: "1px solid #d7e2da",
    backgroundColor: "#ffffff",
    color: "#173f35",
    fontSize: 14,
    fontFamily: "inherit",
  },

  button: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: "12px 18px",
    backgroundColor: "#176b4d",
    color: "#ffffff",
    border: "none",
    borderRadius: 10,
    fontWeight: 600,
    cursor: "pointer",
  },

  cancelButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    padding: "12px 18px",
    backgroundColor: "#e5e7eb",
    color: "#374151",
    border: "none",
    borderRadius: 10,
    fontWeight: 600,
    cursor: "pointer",
  },

  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: 10,
  },

  info: {
    padding: 14,
    backgroundColor: "#fff3d6",
    color: "#946200",
    borderRadius: 8,
    fontSize: 14,
    lineHeight: 1.6,
  },

  tableWrapper: {
    overflowX: "auto",
    marginBottom: 30,
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    backgroundColor: "#ffffff",
  },

  tableHeader: {
    backgroundColor: "#e8f2ed",
  },

  cell: {
    padding: 14,
    textAlign: "left",
    borderBottom: "1px solid #eeeeee",
    fontSize: 14,
  },

  emptyCell: {
    padding: 20,
    textAlign: "center",
    color: "#6b7d75",
    fontSize: 14,
  },

  error: {
    padding: 12,
    backgroundColor: "#fff0f0",
    color: "#b42318",
    borderRadius: 8,
  },

  success: {
    padding: 12,
    backgroundColor: "#e6f4ea",
    color: "#176b4d",
    borderRadius: 8,
  },
};
