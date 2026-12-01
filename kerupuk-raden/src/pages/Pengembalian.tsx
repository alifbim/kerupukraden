import { useEffect, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { Truck, Wallet } from "lucide-react";
import { supabase } from "../lib/supabase";

type Pengambilan = { id: string; sales_id: string; tanggal_pengambilan: string; jumlah_keluar: number; harga_kulakan: number; status: string };
type Sales = { id: string; nama_sales: string };
type Riwayat = { id: string; pengambilan_id: string; tanggal_pengembalian: string; jumlah_kembali: number; jumlah_terjual: number; total_setoran: number; catatan: string | null };
function hariIni() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
function rupiah(n: number) { return new Intl.NumberFormat("id-ID", {style:"currency",currency:"IDR",maximumFractionDigits:2,minimumFractionDigits:0}).format(n); }
function tanggalLokal(s: string) { return new Date(s+"T00:00:00").toLocaleDateString("id-ID"); }
function pesan(e: unknown) { return (e as {message?:string})?.message ?? "Terjadi kesalahan"; }

export default function Pengembalian() {
  const [pengambilan,setPengambilan] = useState<Pengambilan[]>([]);
  const [sales,setSales] = useState<Sales[]>([]);
  const [riwayat,setRiwayat] = useState<Riwayat[]>([]);
  const [id,setId] = useState("");
  const [tanggal,setTanggal] = useState(hariIni);
  const [jumlah,setJumlah] = useState("");
  const [catatan,setCatatan] = useState("");
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const [success,setSuccess] = useState("");
  const [siap,setSiap] = useState(false);
  async function ambilData() {
    setLoading(true); setSiap(false);
    try {
      const [p,s,r] = await Promise.all([
        supabase.from("pengambilan").select("id,sales_id,tanggal_pengambilan,jumlah_keluar,harga_kulakan,status").order("tanggal_pengambilan",{ascending:false}).order("created_at",{ascending:false}),
        supabase.from("sales").select("id,nama_sales"),
        supabase.from("pengembalian").select("*").order("tanggal_pengembalian",{ascending:false}).order("created_at",{ascending:false})
      ]);
      if(p.error) throw p.error; if(s.error) throw s.error; if(r.error) throw r.error;
      setPengambilan(p.data ?? []); setSales(s.data ?? []); setRiwayat(r.data ?? []); setSiap(true);
    } catch(e) { setError("Gagal memuat data: "+pesan(e)); } finally { setLoading(false); }
  }
  useEffect(()=>{ void ambilData(); },[]);
  const aktif = pengambilan.filter(p=>p.status==="dibawa");
  const pilihan = aktif.find(p=>p.id===id);
  const n = Number(jumlah);
  const valid = !!pilihan && /^\d+$/.test(jumlah) && Number.isSafeInteger(n) && n>=0 && n<=pilihan.jumlah_keluar;
  const tanggalValid = !!pilihan && !!tanggal && tanggal>=pilihan.tanggal_pengambilan;
  const terjual = valid && pilihan ? pilihan.jumlah_keluar-n : 0;
  const setoran = valid && pilihan ? terjual*Number(pilihan.harga_kulakan) : 0;
  const nama = (sid:string) => sales.find(s=>s.id===sid)?.nama_sales ?? "Sales tidak ditemukan";
  const bolehSimpan = siap && !loading && !saving && valid && tanggalValid;
  async function simpan(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); if(saving) return;
    setError(""); setSuccess("");
    if(!bolehSimpan || !pilihan) { setError("Periksa transaksi, tanggal, dan jumlah pengembalian."); return; }
    if(!window.confirm(`Selesaikan transaksi ${nama(pilihan.sales_id)}?\nKembali: ${n} pcs\nTerjual: ${terjual} pcs\nSetoran seharusnya: ${rupiah(setoran)}\nPastikan setoran sudah sesuai sebelum melanjutkan.`)) return;
    setSaving(true);
    try {
      const {error:rpcError} = await supabase.rpc("buat_pengembalian",{p_pengambilan_id:pilihan.id,p_tanggal:tanggal,p_jumlah_kembali:n,p_catatan:catatan.trim()||null});
      if(rpcError) throw rpcError;
      setId(""); setJumlah(""); setTanggal(hariIni()); setCatatan("");
      setSuccess("Pengembalian berhasil disimpan. Stok diperbarui dan transaksi selesai.");
      await ambilData();
    } catch(e) { setError("Gagal menyimpan pengembalian: "+pesan(e)); } finally { setSaving(false); }
  }
  return <div>
    <h2 style={{marginTop:0}}>Pengembalian Kerupuk</h2>
    <p style={{color:"#6b7d75"}}>Kelola pengembalian kerupuk dan hitung setoran sales secara otomatis.</p>
    {error && <p role="alert" style={styles.error}>{error}</p>}
    {success && <p role="status" style={styles.success}>{success}</p>}
    {loading ? <p>Memuat data pengembalian...</p> : !siap ? <button style={styles.button} onClick={()=>{setError("");void ambilData();}}>Muat Ulang</button> : <>
      <div style={styles.grid}>
        <div style={styles.card}><Truck color="#176b4d"/><p>Transaksi Sedang Dibawa</p><h2 style={styles.number}>{aktif.length}</h2></div>
      </div>
      <form style={styles.form} onSubmit={simpan}>
        <h3 style={{margin:0}}>Form Pengembalian Kerupuk</h3>
        <label style={styles.label}>Pilih Transaksi Pengambilan
          <select style={styles.input} value={id} disabled={saving} required onChange={e=>{setId(e.target.value);setJumlah("");setError("");setSuccess("");}}>
            <option value="">-- Pilih Transaksi --</option>
            {aktif.map(p=><option key={p.id} value={p.id}>{nama(p.sales_id)} | {tanggalLokal(p.tanggal_pengambilan)} | {p.jumlah_keluar} pcs | {p.id.slice(0,8)}</option>)}
          </select>
        </label>
        {!aktif.length && <p>Belum ada transaksi yang sedang dibawa.</p>}
        {pilihan && <>
          <div style={styles.grid}>
            <label style={styles.label}>Jumlah Pengambilan<input style={styles.input} readOnly value={`${pilihan.jumlah_keluar} pcs`}/></label>
            <label style={styles.label}>Harga Kulakan Awal<input style={styles.input} readOnly value={rupiah(pilihan.harga_kulakan)}/></label>
            <label style={styles.label}>Tanggal Pengembalian<input style={styles.input} type="date" min={pilihan.tanggal_pengambilan} value={tanggal} onChange={e=>setTanggal(e.target.value)} disabled={saving} required/>{!tanggalValid && <small style={{color:"#b42318"}}>Tanggal tidak boleh sebelum pengambilan.</small>}</label>
            <label style={styles.label}>Jumlah Dikembalikan (pcs)<input style={styles.input} type="text" inputMode="numeric" value={jumlah} onChange={e=>setJumlah(e.target.value)} disabled={saving} required placeholder="Masukkan jumlah, termasuk 0"/>{jumlah!==""&&!valid&&<small style={{color:"#b42318"}}>Masukkan bilangan bulat 0 sampai {pilihan.jumlah_keluar} pcs.</small>}</label>
          </div>
          <label style={styles.label}>Catatan (Opsional)<textarea style={styles.input} rows={3} value={catatan} onChange={e=>setCatatan(e.target.value)} disabled={saving}/></label>
          <div style={{...styles.grid,background:"#e8f2ed",padding:16,borderRadius:10}}>
            <div>Jumlah Terjual<h2 style={styles.number}>{valid?`${terjual} pcs`:"-"}</h2></div>
            <div>Stok Masuk Gudang<h2 style={styles.number}>{valid?`${n} pcs`:"-"}</h2></div>
            <div><Wallet size={20}/> Total Setoran<h2 style={styles.number}>{valid?rupiah(setoran):"-"}</h2></div>
          </div>
          <small>Setoran dihitung otomatis berdasarkan harga saat pengambilan. Pastikan uang yang diterima sesuai sebelum menyimpan.</small>
        </>}
        <button type="submit" disabled={!bolehSimpan} style={{...styles.button,opacity:bolehSimpan?1:0.5,alignSelf:"flex-start"}}>{saving?"Menyimpan...":"Simpan Pengembalian"}</button>
      </form>
      <h3>Riwayat Pengembalian Kerupuk</h3>
      <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:"#e8f2ed"}}>{["No.","Tanggal Kembali","Nama Sales","Tanggal Ambil","Jumlah Ambil","Kembali","Terjual","Harga Awal","Total Setoran","Catatan"].map(h=><th key={h} style={styles.cell}>{h}</th>)}</tr></thead><tbody>
        {!riwayat.length?<tr><td colSpan={10} style={styles.cell}>Belum ada riwayat pengembalian.</td></tr>:riwayat.map((r,i)=>{const p=pengambilan.find(x=>x.id===r.pengambilan_id);return <tr key={r.id}>{[i+1,tanggalLokal(r.tanggal_pengembalian),p?nama(p.sales_id):"-",p?tanggalLokal(p.tanggal_pengambilan):"-",p?`${p.jumlah_keluar} pcs`:"-",`${r.jumlah_kembali} pcs`,`${r.jumlah_terjual} pcs`,p?rupiah(p.harga_kulakan):"-",rupiah(r.total_setoran),r.catatan||"-"].map((v,j)=><td key={j} style={styles.cell}>{v}</td>)}</tr>;})}
      </tbody></table></div>
    </>}
  </div>;
}
const styles:Record<string,CSSProperties>={
  grid:{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:16},
  card:{padding:20,background:"#f5f9f6",border:"1px solid #dce9df",borderRadius:12,marginBottom:20},
  number:{color:"#176b4d",margin:"8px 0",fontSize:26},
  form:{display:"flex",flexDirection:"column",gap:18,padding:24,background:"#f5f9f6",border:"1px solid #dce9df",borderRadius:12,marginBottom:30},
  label:{display:"flex",flexDirection:"column",gap:8,fontSize:14,fontWeight:600},
  input:{width:"100%",boxSizing:"border-box",padding:12,border:"1px solid #d7e2da",borderRadius:8,background:"#fff",color:"#173f35",fontSize:14,fontFamily:"inherit"},
  button:{padding:"13px 20px",background:"#176b4d",color:"#fff",border:0,borderRadius:10,fontWeight:600,cursor:"pointer"},
  cell:{padding:12,textAlign:"left",borderBottom:"1px solid #eee",fontSize:14},
  error:{padding:12,background:"#fff0f0",color:"#b42318",borderRadius:8},
  success:{padding:12,background:"#e6f4ea",color:"#176b4d",borderRadius:8}
};
