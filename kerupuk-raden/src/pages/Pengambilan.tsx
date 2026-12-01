import { useEffect, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { Package, Truck, Wallet } from "lucide-react";
import { supabase } from "../lib/supabase";

type Kerupuk = {
  id: string;
  nama_kerupuk: string;
  stok_gudang: number;
  harga_jual: number;
};

type Sales = {
  id: string;
  nama_sales: string;
};

type Transaksi = {
  id: string;
  sales_id: string;
  tanggal_pengambilan: string;
  jumlah_keluar: number;
  harga_kulakan: number;
  total_nilai: number;
  catatan: string | null;
  status: string;
};

function tanggalHariIni() {
  const now = new Date();
  return `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function rupiah(nilai: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(nilai);
}

export default function Pengambilan() {
  const [kerupuk, setKerupuk] = useState<Kerupuk | null>(null);
  const [sales, setSales] = useState<Sales[]>([]);
  const [semuaSales, setSemuaSales] = useState<Sales[]>([]);
  const [riwayat, setRiwayat] = useState<Transaksi[]>([]);

  const [salesId, setSalesId] = useState("");
  const [tanggal, setTanggal] = useState(tanggalHariIni());
  const [jumlah, setJumlah] = useState("");
  const [catatan, setCatatan] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function ambilData() {
    setLoading(true);

    try {
      const [dataKerupuk, dataSales, dataRiwayat] =
        await Promise.all([
          supabase
            .from("kerupuk")
            .select("id, nama_kerupuk, stok_gudang, harga_jual")
            .ilike("nama_kerupuk", "kerupuk raden")
            .single(),

          supabase
            .from("sales")
            .select("id, nama_sales, status")
            .order("nama_sales", { ascending: true }),

          supabase
            .from("pengambilan")
            .select("*")
            .order("tanggal_pengambilan", { ascending: false })
            .order("created_at", { ascending: false }),
        ]);

      if (dataKerupuk.error) throw dataKerupuk.error;
      if (dataSales.error) throw dataSales.error;
      if (dataRiwayat.error) throw dataRiwayat.error;

      setKerupuk(dataKerupuk.data);
      setSemuaSales(dataSales.data ?? []);

      setSales(
        (dataSales.data ?? []).filter((item) => item.status)
      );

      setRiwayat(dataRiwayat.data ?? []);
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

  const jumlahAngka = Number(jumlah);
  const hargaKulakan = Number(kerupuk?.harga_jual ?? 0);

  const jumlahValid =
     /^\d+$/.test(jumlah) &&
    Number.isSafeInteger(jumlahAngka) && jumlahAngka > 0 &&
    jumlahAngka <= 2147483647;

  const totalNilai = jumlahValid ? jumlahAngka * hargaKulakan : 0;

  const stokCukup =
    kerupuk !== null &&
    jumlahValid &&
    jumlahAngka <= kerupuk.stok_gudang;

  async function simpanPengambilan(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setSuccess("");

    if (!salesId) {
      setError("Silakan pilih sales.");
      return;
    }

    if (!tanggal) {
      setError("Tanggal pengambilan wajib diisi.");
      return;
    }

    if (!jumlahValid) {
      setError("Jumlah pengambilan harus bilangan bulat positif.");
      return;
    }

    if (!kerupuk || !stokCukup) {
      setError("Stok gudang tidak mencukupi.");
      return;
    }

    const jumlahDikirim = jumlahAngka;
    setSaving(true);

    try {
      const { data: terbaru, error: cekError } = await supabase
        .from("kerupuk")
        .select("id, nama_kerupuk, stok_gudang, harga_jual")
        .eq("id", kerupuk.id)
        .single();

      if (cekError) throw cekError;
      setKerupuk(terbaru);

      if (jumlahDikirim > terbaru.stok_gudang) {
        setError(`Stok tidak mencukupi. Maksimal ${terbaru.stok_gudang} pcs.`);
        return;
      }

      if (!window.confirm(
        `Simpan pengambilan ${jumlahDikirim} pcs?\n` +
        `Harga saat ini: ${rupiah(terbaru.harga_jual)}/pcs.\n` +
        `Perkiraan total: ${rupiah(jumlahDikirim * terbaru.harga_jual)}`
      )) return;

      const { error: rpcError } = await supabase.rpc(
        "buat_pengambilan",
        {
          p_sales_id: salesId,
          p_tanggal: tanggal,
          p_jumlah: jumlahDikirim,
          p_catatan: catatan.trim() || null,
        }
      );

      if (rpcError) throw rpcError;

      setSalesId("");
      setTanggal(tanggalHariIni());
      setJumlah("");
      setCatatan("");

      setSuccess(
        "Pengambilan berhasil disimpan dan stok gudang telah dikurangi!"
      );

      await ambilData();
    } catch (err) {
      setError(
        "Gagal menyimpan pengambilan: " +
          ((err as { message?: string }).message ??
            "Terjadi kesalahan")
      );
    } finally {
      setSaving(false);
    }
  }

  function namaSales(id: string) {
    return (
      semuaSales.find((item) => item.id === id)?.nama_sales ??
      "Sales tidak ditemukan"
    );
  }

  function formatTanggal(value: string) {
    return new Date(value + "T00:00:00").toLocaleDateString(
      "id-ID",
      {
        day: "numeric",
        month: "long",
        year: "numeric",
      }
    );
  }

  function labelStatus(status: string) {
    if (status === "dibawa") return "Sedang Dibawa";
    if (status === "selesai") return "Selesai";
    if (status === "dibatalkan") return "Dibatalkan";
    return status;
  }

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>
        Pengambilan Kerupuk
      </h2>

      <p style={{ color: "#6b7d75" }}>
        Catat pengambilan kerupuk oleh sales dan kelola
        stok gudang secara otomatis.
      </p>

      {error && <p style={styles.error}>{error}</p>}
      {success && <p style={styles.success}>{success}</p>}

      {loading ? (
        <p>Memuat data pengambilan...</p>
      ) : (
        <>
          <div style={styles.summary}>
            <div style={styles.summaryCard}>
              <Package size={25} color="#176b4d" />
              <p style={styles.summaryLabel}>
                Stok Gudang
              </p>
              <h2 style={styles.summaryNumber}>
                {kerupuk
                  ? `${kerupuk.stok_gudang.toLocaleString("id-ID")} pcs`
                  : "-"}
              </h2>
            </div>

            <div style={styles.summaryCard}>
              <Wallet size={25} color="#176b4d" />
              <p style={styles.summaryLabel}>
                Harga Kulakan / pcs
              </p>
              <h2 style={styles.summaryNumber}>
                {kerupuk ? rupiah(hargaKulakan) : "-"}
              </h2>
            </div>

            <div style={styles.summaryCard}>
              <Truck size={25} color="#176b4d" />
              <p style={styles.summaryLabel}>
                Transaksi Sedang Dibawa
              </p>
              <h2 style={styles.summaryNumber}>
                {
                  riwayat.filter(
                    (item) => item.status === "dibawa"
                  ).length
                }
              </h2>
            </div>
          </div>

          <form
            onSubmit={simpanPengambilan}
            style={styles.form}
          >
            <h3 style={{ marginTop: 0 }}>
              Form Pengambilan Kerupuk
            </h3>

            <div style={styles.formGrid}>
              <label style={styles.label}>
                Nama Sales

                <select
                  value={salesId}
                  onChange={(e) => setSalesId(e.target.value)}
                  style={styles.input}
                  disabled={saving}
                  required
                >
                  <option value="">-- Pilih Sales --</option>

                  {sales.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nama_sales}
                    </option>
                  ))}
                </select>

                {sales.length === 0 && (
                  <small style={{ color: "#b42318" }}>
                    Belum ada sales aktif.
                  </small>
                )}
              </label>

              <label style={styles.label}>
                Tanggal Pengambilan

                <input
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  style={styles.input}
                  disabled={saving}
                  required
                />
              </label>

              <label style={styles.label}>
                Jumlah Pengambilan (pcs)

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  aria-invalid={jumlah !== "" && !stokCukup}
                  aria-describedby="validasi-jumlah"
                  value={jumlah}
                  onChange={(e) => setJumlah(e.target.value)}
                  placeholder="Masukkan jumlah kerupuk"
                  style={{ ...styles.input, borderColor: jumlah !== "" && !stokCukup ? "#b42318" : "#d7e2da" }}
                  disabled={saving}
                  required
                />
                <small id="validasi-jumlah" style={{ color: jumlah !== "" && !stokCukup ? "#b42318" : "#6b7d75" }}>
                  {jumlah !== "" && !jumlahValid
                    ? "Masukkan bilangan bulat positif tanpa titik atau koma."
                    : jumlah !== "" && !stokCukup
                    ? `Stok tidak mencukupi. Maksimal ${kerupuk?.stok_gudang ?? 0} pcs.`
                    : `Stok tersedia: ${kerupuk?.stok_gudang ?? 0} pcs.`}
                </small>
              </label>

              <label style={styles.label}>
                Harga Kulakan / pcs

                <input
                  type="text"
                  value={rupiah(hargaKulakan)}
                  readOnly
                  style={{
                    ...styles.input,
                    backgroundColor: "#e9eeea",
                  }}
                />
              </label>
            </div>

            <label style={styles.label}>
              Catatan (Opsional)

              <textarea
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Masukkan catatan pengambilan"
                rows={3}
                style={styles.input}
                disabled={saving}
              />
            </label>

            <div style={styles.calculation}>
              <div>
                <p style={styles.summaryLabel}>
                  Total Nilai Kerupuk Dibawa
                </p>
                <h2 style={styles.summaryNumber}>
                  {stokCukup ? rupiah(totalNilai) : "-"}
                </h2>
              </div>

              <div>
                <p style={styles.summaryLabel}>
                  Perkiraan Sisa Stok Gudang
                </p>
                <h2 style={styles.summaryNumber}>
                  {stokCukup && kerupuk
                    ? `${kerupuk.stok_gudang - jumlahAngka} pcs`
                    : "-"}
                </h2>
              </div>
            </div>

            <button
              type="submit"
              style={{
                ...styles.button,
                opacity:
                  saving || !stokCukup || !salesId || !tanggal ? 0.6 : 1,
              }}
              disabled={saving || !stokCukup || !salesId || !tanggal}
            >
              {saving
                ? "Menyimpan..."
                : "Simpan Pengambilan"}
            </button>
          </form>

          <h3>Riwayat Pengambilan Kerupuk</h3>

          <div style={{ overflowX: "auto" }}>
            <table style={styles.table}>
              <thead>
                <tr style={{ backgroundColor: "#e8f2ed" }}>
                  <th style={styles.cell}>No.</th>
                  <th style={styles.cell}>Tanggal</th>
                  <th style={styles.cell}>Nama Sales</th>
                  <th style={styles.cell}>Jumlah</th>
                  <th style={styles.cell}>Harga Kulakan</th>
                  <th style={styles.cell}>Total Nilai</th>
                  <th style={styles.cell}>Catatan</th>
                  <th style={styles.cell}>Status</th>
                </tr>
              </thead>

              <tbody>
                {riwayat.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      style={{
                        ...styles.cell,
                        textAlign: "center",
                      }}
                    >
                      Belum ada transaksi pengambilan.
                    </td>
                  </tr>
                ) : (
                  riwayat.map((item, index) => (
                    <tr key={item.id}>
                      <td style={styles.cell}>
                        {index + 1}
                      </td>

                      <td style={styles.cell}>
                        {formatTanggal(item.tanggal_pengambilan)}
                      </td>

                      <td style={styles.cell}>
                        {namaSales(item.sales_id)}
                      </td>

                      <td style={styles.cell}>
                        {item.jumlah_keluar} pcs
                      </td>

                      <td style={styles.cell}>
                        {rupiah(item.harga_kulakan)}
                      </td>

                      <td style={styles.cell}>
                        {rupiah(item.total_nilai)}
                      </td>

                      <td style={styles.cell}>
                        {item.catatan || "-"}
                      </td>

                      <td style={styles.cell}>
                        <span
                          style={{
                            ...styles.status,
                            backgroundColor:
                              item.status === "dibawa"
                                ? "#fff3d6"
                                : item.status === "selesai"
                                ? "#e6f4ea"
                                : "#fff0f0",
                            color:
                              item.status === "dibawa"
                                ? "#946200"
                                : item.status === "selesai"
                                ? "#176b4d"
                                : "#b42318",
                          }}
                        >
                          {labelStatus(item.status)}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  summary: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(180px, 1fr))",
    gap: 16,
    margin: "24px 0",
  },

  summaryCard: {
    padding: 20,
    backgroundColor: "#f5f9f6",
    border: "1px solid #dce9df",
    borderRadius: 12,
  },

  summaryLabel: {
    margin: "10px 0 0",
    color: "#6b7d75",
    fontSize: 14,
  },

  summaryNumber: {
    margin: "8px 0 0",
    color: "#176b4d",
    fontSize: 26,
  },

  form: {
    display: "flex",
    flexDirection: "column",
    gap: 18,
    padding: 24,
    backgroundColor: "#f5f9f6",
    border: "1px solid #dce9df",
    borderRadius: 12,
    marginBottom: 30,
  },

  formGrid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(220px, 1fr))",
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
    border: "1px solid #d7e2da",
    borderRadius: 8,
    backgroundColor: "#ffffff",
    color: "#173f35",
    fontSize: 14,
    fontFamily: "inherit",
  },

  calculation: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(200px, 1fr))",
    gap: 16,
    padding: 20,
    backgroundColor: "#e8f2ed",
    borderRadius: 10,
  },

  button: {
    padding: "13px 20px",
    backgroundColor: "#176b4d",
    color: "#ffffff",
    border: "none",
    borderRadius: 10,
    fontWeight: 600,
    cursor: "pointer",
    alignSelf: "flex-start",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    backgroundColor: "#ffffff",
  },

  cell: {
    padding: 14,
    textAlign: "left",
    borderBottom: "1px solid #eeeeee",
    fontSize: 14,
  },

  status: {
    display: "inline-block",
    padding: "6px 10px",
    borderRadius: 20,
    fontWeight: 600,
    fontSize: 12,
    whiteSpace: "nowrap",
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
