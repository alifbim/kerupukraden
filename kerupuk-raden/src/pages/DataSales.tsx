import { useEffect, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { Pencil, UserPlus, UserCheck, UserX, Trash2 } from "lucide-react";
import { supabase } from "../lib/supabase";

type Sales = {
  id: string;
  nama_sales: string;
  no_hp: string | null;
  alamat: string | null;
  status: boolean;
};

export default function DataSales() {
  const [sales, setSales] = useState<Sales[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [editId, setEditId] = useState<string | null>(null);

  const [nama, setNama] = useState("");
  const [noHp, setNoHp] = useState("");
  const [alamat, setAlamat] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function ambilSales() {
    setLoading(true);

    const { data, error: fetchError } = await supabase
      .from("sales")
      .select("id, nama_sales, no_hp, alamat, status")
      .is("deleted_at", null)
      .order("nama_sales", { ascending: true });

    if (fetchError) {
      setError("Gagal mengambil data sales: " + fetchError.message);
    } else {
      setSales(data ?? []);
    }

    setLoading(false);
  }

  useEffect(() => {
    void ambilSales();
  }, []);

  function resetForm() {
    setNama("");
    setNoHp("");
    setAlamat("");
    setEditId(null);
    setShowForm(false);
  }

  function bukaTambah() {
    resetForm();
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function bukaEdit(item: Sales) {
    setEditId(item.id);
    setNama(item.nama_sales);
    setNoHp(item.no_hp ?? "");
    setAlamat(item.alamat ?? "");
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  async function simpanSales(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setSuccess("");

    if (!nama.trim()) {
      setError("Nama sales wajib diisi.");
      return;
    }

    setSaving(true);

    const dataSales = {
      nama_sales: nama.trim(),
      no_hp: noHp.trim() || null,
      alamat: alamat.trim() || null,
    };

    try {
      if (editId) {
        const { error: updateError } = await supabase
          .from("sales")
          .update({
            ...dataSales,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editId)
          .select("id")
          .single();

        if (updateError) throw updateError;

        setSuccess("Data sales berhasil diperbarui!");
      } else {
        const { error: insertError } = await supabase
          .from("sales")
          .insert({
            ...dataSales,
            status: true,
          });

        if (insertError) throw insertError;

        setSuccess("Sales berhasil ditambahkan!");
      }

      resetForm();
      await ambilSales();
    } catch (err) {
      setError(
        "Gagal menyimpan data: " +
          (err instanceof Error
            ? err.message
            : (err as { message?: string })?.message ?? "Terjadi kesalahan")
      );
    } finally {
      setSaving(false);
    }
  }

  async function ubahStatus(item: Sales) {
    if (saving) return;

    const statusBaru = !item.status;

    const konfirmasi = window.confirm(
      `Apakah kamu yakin ingin ${
        statusBaru ? "mengaktifkan" : "menonaktifkan"
      } sales ${item.nama_sales}?`
    );

    if (!konfirmasi) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { error: updateError } = await supabase
        .from("sales")
        .update({
          status: statusBaru,
          updated_at: new Date().toISOString(),
        })
        .eq("id", item.id)
        .select("id")
        .single();

      if (updateError) throw updateError;

      setSuccess(
        `Sales berhasil ${
          statusBaru ? "diaktifkan" : "dinonaktifkan"
        }!`
      );

      await ambilSales();
    } catch (err) {
      setError(
        "Gagal mengubah status: " +
          (err instanceof Error
            ? err.message
            : (err as { message?: string })?.message ?? "Terjadi kesalahan")
      );
    } finally {
      setSaving(false);
    }
  }

  async function hapusSales(item: Sales) {
    if (saving || showForm) return;
    if (item.status) {
      setSuccess("");
      setError("Nonaktifkan sales terlebih dahulu sebelum menghapus.");
      return;
    }

    const konfirmasi = window.confirm(
      `Apakah kamu yakin ingin menghapus sales ${item.nama_sales}? Sales akan dihapus dari daftar, tetapi riwayat transaksi tetap tersimpan.`
    );
    if (!konfirmasi) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { error: deleteError } = await supabase.rpc("hapus_sales", {
        p_sales_id: item.id,
      });
      if (deleteError) throw deleteError;
      setSuccess("Data sales berhasil dihapus!");
      await ambilSales();
    } catch (err) {
      setError(
        "Gagal menghapus sales: " +
          (err instanceof Error
            ? err.message
            : (err as { message?: string })?.message ?? "Terjadi kesalahan")
      );
    } finally {
      setSaving(false);
    }
  }

  const totalAktif = sales.filter((item) => item.status).length;
  const totalNonaktif = sales.filter((item) => !item.status).length;

  return (
    <div>
      <div style={styles.header}>
        <div>
          <h2 style={{ margin: "0 0 8px" }}>Daftar Sales</h2>
          <p style={{ margin: 0, color: "#6b7d75" }}>
            Kelola data sales Kerupuk Raden.
          </p>
        </div>

        <button
          type="button"
          style={styles.button}
          onClick={bukaTambah}
          disabled={saving}
        >
          <UserPlus size={18} />
          Tambah Sales
        </button>
      </div>

      <div style={styles.summary}>
        <div style={styles.summaryCard}>
          <p style={styles.summaryLabel}>Total Sales</p>
          <h2 style={styles.summaryNumber}>{sales.length}</h2>
        </div>

        <div style={styles.summaryCard}>
          <p style={styles.summaryLabel}>Sales Aktif</p>
          <h2 style={styles.summaryNumber}>{totalAktif}</h2>
        </div>

        <div style={styles.summaryCard}>
          <p style={styles.summaryLabel}>Sales Nonaktif</p>
          <h2 style={{ ...styles.summaryNumber, color: "#b42318" }}>
            {totalNonaktif}
          </h2>
        </div>
      </div>

      {error && <p style={styles.error}>{error}</p>}
      {success && <p style={styles.success}>{success}</p>}

      {showForm && (
        <form onSubmit={simpanSales} style={styles.form}>
          <h3 style={{ marginTop: 0 }}>
            {editId ? "Edit Data Sales" : "Tambah Sales Baru"}
          </h3>

          <label style={styles.label}>
            Nama Sales
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Masukkan nama sales"
              maxLength={100}
              required
              disabled={saving}
              style={styles.input}
            />
          </label>

          <label style={styles.label}>
            Nomor HP
            <input
              type="tel"
              value={noHp}
              onChange={(e) => setNoHp(e.target.value)}
              placeholder="Contoh: 081234567890"
              maxLength={20}
              disabled={saving}
              style={styles.input}
            />
          </label>

          <label style={styles.label}>
            Alamat
            <textarea
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              placeholder="Masukkan alamat sales"
              rows={3}
              disabled={saving}
              style={styles.input}
            />
          </label>

          <div style={styles.actions}>
            <button
              type="submit"
              disabled={saving}
              style={styles.button}
            >
              {saving
                ? "Menyimpan..."
                : editId
                ? "Simpan Perubahan"
                : "Simpan Sales"}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={resetForm}
              style={styles.cancelButton}
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p>Memuat data sales...</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={styles.table}>
            <thead>
              <tr style={{ backgroundColor: "#e8f2ed" }}>
                <th style={styles.cell}>No.</th>
                <th style={styles.cell}>Nama Sales</th>
                <th style={styles.cell}>Nomor HP</th>
                <th style={styles.cell}>Alamat</th>
                <th style={styles.cell}>Status</th>
                <th style={styles.cell}>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {sales.length === 0 ? (
                <tr>
                  <td colSpan={6} style={styles.cell}>
                    Belum ada data sales.
                  </td>
                </tr>
              ) : (
                sales.map((item, index) => (
                  <tr key={item.id}>
                    <td style={styles.cell}>{index + 1}</td>

                    <td style={styles.cell}>
                      <strong>{item.nama_sales}</strong>
                    </td>

                    <td style={styles.cell}>{item.no_hp || "-"}</td>

                    <td style={styles.cell}>{item.alamat || "-"}</td>

                    <td style={styles.cell}>
                      <span
                        style={{
                          ...styles.status,
                          backgroundColor: item.status
                            ? "#e6f4ea"
                            : "#fff0f0",
                          color: item.status
                            ? "#176b4d"
                            : "#b42318",
                        }}
                      >
                        {item.status ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>

                    <td style={styles.cell}>
                      <div style={styles.actions}>
                        <button
                          type="button"
                          onClick={() => bukaEdit(item)}
                          disabled={saving}
                          style={styles.editButton}
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => ubahStatus(item)}
                          disabled={saving || showForm}
                          style={{
                            ...styles.statusButton,
                            backgroundColor: item.status
                              ? "#fff0f0"
                              : "#e6f4ea",
                            color: item.status
                              ? "#b42318"
                              : "#176b4d",
                          }}
                        >
                          {item.status ? (
                            <UserX size={15} />
                          ) : (
                            <UserCheck size={15} />
                          )}

                          {item.status
                            ? "Nonaktifkan"
                            : "Aktifkan"}
                        </button>

                        <button
                          type="button"
                          onClick={() => hapusSales(item)}
                          disabled={saving || showForm || item.status}
                          title={item.status ? "Nonaktifkan sales terlebih dahulu" : "Hapus sales"}
                          style={styles.deleteButton}
                        >
                          <Trash2 size={15} />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 16,
    marginBottom: 24,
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

  summary: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: 16,
    marginBottom: 24,
  },

  summaryCard: {
    backgroundColor: "#f5f9f6",
    border: "1px solid #dce9df",
    borderRadius: 12,
    padding: 20,
  },

  summaryLabel: {
    margin: 0,
    color: "#6b7d75",
    fontSize: 14,
  },

  summaryNumber: {
    margin: "10px 0 0",
    color: "#176b4d",
    fontSize: 30,
  },

  form: {
    display: "flex",
    flexDirection: "column",
    gap: 16,
    padding: 24,
    marginBottom: 24,
    backgroundColor: "#f5f9f6",
    border: "1px solid #dce9df",
    borderRadius: 12,
  },

  label: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
    fontSize: 14,
    fontWeight: 600,
  },

  input: {
    padding: 12,
    borderRadius: 8,
    border: "1px solid #d7e2da",
    backgroundColor: "#ffffff",
    color: "#173f35",
    fontSize: 14,
    fontFamily: "inherit",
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
    padding: "6px 12px",
    borderRadius: 20,
    fontWeight: 600,
    fontSize: 12,
  },

  actions: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },

  editButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "8px 12px",
    backgroundColor: "#fff3d6",
    color: "#946200",
    border: "none",
    borderRadius: 8,
    fontWeight: 600,
    cursor: "pointer",
  },

  statusButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "8px 12px",
    border: "none",
    borderRadius: 8,
    fontWeight: 600,
    cursor: "pointer",
  },

  deleteButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "8px 12px",
    backgroundColor: "#fee2e2",
    color: "#b42318",
    border: "none",
    borderRadius: 8,
    fontWeight: 600,
    cursor: "pointer",
  },

  cancelButton: {
    padding: "12px 18px",
    backgroundColor: "#e5e7eb",
    color: "#374151",
    border: "none",
    borderRadius: 10,
    fontWeight: 600,
    cursor: "pointer",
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
