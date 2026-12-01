import { useEffect, useState } from "react";
import { Package, Users, Truck, Wallet, Clock, ClipboardList, ShoppingCart, RefreshCw } from "lucide-react";
import { supabase } from "../lib/supabase";

type Pickup = { id: string; sales_id: string; tanggal_pengambilan: string; jumlah_keluar: number; status: string; created_at: string };
type ReturnRow = { id: string; pengambilan_id: string; tanggal_pengembalian: string; jumlah_kembali: number; jumlah_terjual: number; total_setoran: number; created_at: string };
type Sales = { id: string; nama_sales: string; status: boolean; deleted_at: string | null };
const angka = (n: number) => n.toLocaleString("id-ID");
const rupiah = (n: number) => n.toLocaleString("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 2 });
function tanggal(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
const formatTanggal = (s: string) => s.split("-").reverse().join("/");
export default function Dashboard() {
  const [stok, setStok] = useState(0);
  const [sales, setSales] = useState<Sales[]>([]);
  const [pickups, setPickups] = useState<Pickup[]>([]);
  const [returns, setReturns] = useState<ReturnRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true); setError("");
      try {
        // Ambil seluruh halaman agar agregasi tidak terpotong batas API.
        async function all<T>(table: string, columns: string): Promise<T[]> {
          const rows: T[] = [];
          for (let start = 0; ; start += 500) {
            const { data, error } = await supabase.from(table).select(columns).order("id").range(start, start+499);
            if (error) throw error;
            rows.push(...((data ?? []) as unknown as T[]));
            if (!data || data.length < 500) return rows;  
          }
        }
        const [product, s, p, r] = await Promise.all([
          supabase.from("kerupuk").select("stok_gudang").ilike("nama_kerupuk", "kerupuk raden").single(),
          all<Sales>("sales", "id,nama_sales,status,deleted_at"),
          all<Pickup>("pengambilan", "id,sales_id,tanggal_pengambilan,jumlah_keluar,status,created_at"),
          all<ReturnRow>("pengembalian", "id,pengambilan_id,tanggal_pengembalian,jumlah_kembali,jumlah_terjual,total_setoran,created_at")
        ]);
        if (product.error) throw product.error;
        if (active) { setStok(Number(product.data.stok_gudang)); setSales(s); setPickups(p); setReturns(r); }
      } catch (e) { if (active) setError("Gagal memuat dashboard: " + ((e as {message?: string})?.message ?? "Terjadi kesalahan")); }
      finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [refresh]);
  const today = tanggal(new Date());
  const open = pickups.filter(p => p.status === "dibawa");
  const completed = new Set(pickups.filter(p => p.status === "selesai").map(p => p.id));
  const validReturns = returns.filter(r => completed.has(r.pengambilan_id));
  const todayReturns = validReturns.filter(r => r.tanggal_pengembalian === today);
  const stats = [
    { title: "Stok Gudang", value: angka(stok), unit: "pcs", icon: Package, color: "brown", note: "Stok tersedia di gudang" },
    { title: "Sales Aktif", value: angka(sales.filter(s => s.status && !s.deleted_at).length), unit: "orang", icon: Users, color: "green", note: "Sales aktif yang belum dihapus" },
    { title: "Kerupuk Dibawa Sales", value: angka(open.reduce((n,p) => n+Number(p.jumlah_keluar),0)), unit: "pcs", icon: Truck, color: "blue", note: "Jumlah awal transaksi belum selesai" },
    { title: "Transaksi Belum Selesai", value: angka(open.length), unit: "transaksi", icon: ClipboardList, color: "orange", note: "Menunggu pengembalian" },
    { title: "Kerupuk Terjual Hari Ini", value: angka(todayReturns.reduce((n,r) => n+Number(r.jumlah_terjual),0)), unit: "pcs", icon: ShoppingCart, color: "green", note: "Berdasarkan tanggal pengembalian" },
    { title: "Total Setoran Hari Ini", value: rupiah(todayReturns.reduce((n,r) => n+Number(r.total_setoran),0)), unit: "", icon: Wallet, color: "orange", note: "Setoran terhitung, bukan bukti pembayaran" },
  ];
  const days = Array.from({length:7}, (_,i) => { const d = new Date(); d.setDate(d.getDate()-6+i); const date = tanggal(d); return {date, total: validReturns.filter(r=>r.tanggal_pengembalian===date).reduce((n,r)=>n+Number(r.jumlah_terjual),0)}; });
  const max = Math.max(1,...days.map(d=>d.total));
  const names = new Map(sales.map(s=>[s.id,s.nama_sales]));
  const pickupMap = new Map(pickups.map(p=>[p.id,p]));
  const activities = [...pickups.filter(p=>p.status!=="dibatalkan").map(p=>({id:`p-${p.id}`,date:p.tanggal_pengambilan,created:p.created_at,name:names.get(p.sales_id)??"Sales tidak ditemukan",type:"Pengambilan",qty:p.jumlah_keluar})), ...validReturns.map(r=>({id:`r-${r.id}`,date:r.tanggal_pengembalian,created:r.created_at,name:names.get(pickupMap.get(r.pengambilan_id)?.sales_id??"")??"Sales tidak ditemukan",type:"Pengembalian",qty:r.jumlah_kembali}))].sort((a,b)=>b.date.localeCompare(a.date)||b.created.localeCompare(a.created)).slice(0,5);
  return <div className="dashboard-content" style={{display:"grid",gap:24,color:"#173f35"}}>
    <div className="welcome-card" style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:16,padding:24,borderRadius:14,background:"#176b4d",color:"white"}}><div><small>RINGKASAN USAHA</small><h2>Selamat Datang di Kerupuk Raden!</h2><p>Pantau persediaan, aktivitas sales, dan transaksi usaha dalam satu tempat.</p></div><Package size={55} style={{flexShrink:0}}/></div>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:12}}><div><h2 style={{margin:0}}>Ringkasan Dashboard</h2><p style={{margin:"6px 0"}}><Clock size={15}/> {formatTanggal(today)}</p></div><button type="button" disabled={loading} onClick={()=>setRefresh(n=>n+1)} style={{display:"flex",alignItems:"center",gap:8,padding:10,border:"1px solid #dce9df",borderRadius:8,background:"white",color:"#176b4d",cursor:"pointer"}}><RefreshCw size={16}/> Perbarui</button></div>
    {loading ? <p role="status">Memuat data dashboard...</p> : error ? <p role="alert" style={{color:"#b42318",background:"#fff0f0",padding:12,borderRadius:8}}>{error}</p> : <>
      <div className="statistics-grid" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%, 210px),1fr))",gap:16}}>{stats.map(item=>{const Icon=item.icon;return <div key={item.title} style={{padding:20,border:"1px solid #dce9df",borderRadius:12,background:"#f5f9f6",minWidth:0}}><Icon size={24} color="#176b4d"/><p>{item.title}</p><h3 style={{fontSize:26,margin:"8px 0",overflowWrap:"anywhere"}}>{item.value} <small style={{fontSize:13}}>{item.unit}</small></h3><small style={{color:"#6b7d75"}}>{item.note}</small></div>;})}</div>
      <section style={{border:"1px solid #dce9df",borderRadius:12,padding:20}}><h2 style={{marginTop:0}}>Grafik Penjualan 7 Hari Terakhir</h2><p style={{color:"#6b7d75"}}>Jumlah kerupuk terjual (pcs), berdasarkan tanggal pengembalian.</p><div style={{overflowX:"auto"}}><div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:8,minWidth:300}}>{days.map(d=><div key={d.date} style={{display:"grid",gap:6,textAlign:"center"}}><strong>{angka(d.total)}</strong><div style={{height:150,display:"flex",alignItems:"flex-end",justifyContent:"center",background:"#f5f9f6",borderRadius:6}}><div style={{width:"65%",height:`${d.total/max*100}%`,background:"#27815d",borderRadius:"5px 5px 0 0"}}/></div><small>{formatTanggal(d.date).slice(0,5)}</small></div>)}</div></div></section>
      <section style={{border:"1px solid #dce9df",borderRadius:12,padding:20}}><h2 style={{marginTop:0}}>Aktivitas Terbaru</h2><p style={{color:"#6b7d75"}}>Lima transaksi terbaru berdasarkan tanggal transaksi.</p>{activities.length===0?<p>Belum ada aktivitas transaksi.</p>:<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:14}}><thead><tr style={{background:"#e8f2ed"}}>{["Tanggal","Sales","Aktivitas","Jumlah"].map(h=><th key={h} style={{padding:12}}>{h}</th>)}</tr></thead><tbody>{activities.map(a=><tr key={a.id}>{[formatTanggal(a.date),a.name,a.type,`${angka(a.qty)} pcs`].map((v,i)=><td key={i} style={{padding:12,borderBottom:"1px solid #eee"}}>{v}</td>)}</tr>)}</tbody></table></div>}</section>
    </>}
  </div>;
}
