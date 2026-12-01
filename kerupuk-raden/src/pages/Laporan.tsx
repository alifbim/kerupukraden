import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { supabase } from '../lib/supabase';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { FileText, Download } from 'lucide-react';

type Sales = { id: string; nama_sales: string };
type Ambil = { id: string; sales_id: string; jumlah_keluar: number; harga_kulakan: number; tanggal_pengambilan: string; status: string };
type Kembali = { id: string; pengambilan_id: string; tanggal_pengembalian: string; jumlah_kembali: number; jumlah_terjual: number; total_setoran: number };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const rp = (n: number) => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:2}).format(n);
const headers = ['Tanggal ambil','Tanggal kembali','Sales','Ambil (pcs)','Kembali (pcs)','Terjual (pcs)','Harga kulakan','Total setoran'];
const field: CSSProperties = { padding: 10, border: '1px solid #d7e2da', borderRadius: 8, width:'100%', boxSizing:'border-box', background:'#fff', color:'#173f35' };
const button: CSSProperties = { border:0, borderRadius:8, padding:'10px 14px', background:'#176b4d', color:'white', cursor:'pointer', display:'inline-flex', alignItems:'center', gap:8 };
// Fetch every page rather than silently stopping at Supabase's default row limit.
async function allRows<T>(table: string, columns: string): Promise<T[]> {
  const rows: T[] = [];
  for (let start=0;;start+=500) {
    const {data,error} = await supabase.from(table).select(columns).order('id').range(start,start+499);
    if(error) throw error;
    const batch = (data ?? []) as unknown as T[];
    rows.push(...batch);
    if(batch.length<500) return rows;
  }
}  
export default function Laporan() {
  const [sales,setSales]=useState<Sales[]>([]);
  const [ambil,setAmbil]=useState<Ambil[]>([]);
  const [kembali,setKembali]=useState<Kembali[]>([]);
  const [mode,setMode]=useState('bulanan');
  const [day,setDay]=useState(today);
  const [month,setMonth]=useState(today().slice(0,7));
  const [start,setStart]=useState(today);
  const [end,setEnd]=useState(today);
  const [salesId,setSalesId]=useState('');
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [exportError,setExportError]=useState('');
  const [exporting,setExporting]=useState(false);
  useEffect(()=>{let active=true; Promise.all([
    allRows<Sales>('sales','id,nama_sales'),
    allRows<Ambil>('pengambilan','id,sales_id,jumlah_keluar,harga_kulakan,tanggal_pengambilan,status'),
    allRows<Kembali>('pengembalian','id,pengambilan_id,tanggal_pengembalian,jumlah_kembali,jumlah_terjual,total_setoran')
  ]).then(([s,a,k])=>{if(active){setSales(s);setAmbil(a);setKembali(k);}}).catch(e=>{if(active)setError(e.message || 'Gagal memuat laporan');}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[]);
  const valid=mode==='harian'?!!day:mode==='bulanan'?!!month:!!start&&!!end&&start<=end;
  const period=mode==='harian'?day:mode==='bulanan'?month:`${start} s.d. ${end}`;
  const salesName=sales.find(s=>s.id===salesId)?.nama_sales ?? 'Semua Sales';
  const map=new Map(ambil.map(a=>[a.id,a]));
  const names=new Map(sales.map(s=>[s.id,s.nama_sales]));
  const rows=kembali.flatMap(k=>{const a=map.get(k.pengambilan_id);if(!a||a.status!=='selesai'||(salesId&&a.sales_id!==salesId)||!valid)return [];
    const d=k.tanggal_pengembalian;
    if(!(mode==='harian'?d===day:mode==='bulanan'?d.slice(0,7)===month:d>=start&&d<=end))return [];
    return [{id:k.id, cells:[a.tanggal_pengambilan,d,names.get(a.sales_id)??'Sales tidak ditemukan',Number(a.jumlah_keluar),Number(k.jumlah_kembali),Number(k.jumlah_terjual),Number(a.harga_kulakan),Number(k.total_setoran)] as [string,string,string,number,number,number,number,number]}];
  }).sort((a,b)=>a.cells[1].localeCompare(b.cells[1]));
  const totals=rows.reduce((t,r)=>[t[0]+r.cells[3],t[1]+r.cells[4],t[2]+r.cells[5],t[3]+r.cells[7]],[0,0,0,0]);
  const totalRow=['','', 'TOTAL',totals[0],totals[1],totals[2],'',totals[3]];
  const formatted=rows.map(r=>r.cells.map((v,i)=>i>=6?rp(Number(v)):String(v)));
  const footer=['','','TOTAL',String(totals[0]),String(totals[1]),String(totals[2]),'',rp(totals[3])];
  const disabled=loading||!!error||!valid||!rows.length||exporting;
  function pdf(){try{setExportError('');const doc=new jsPDF({orientation:'landscape'});doc.setFontSize(17);doc.text('Laporan Penjualan Kerupuk Raden',14,16);doc.setFontSize(10);doc.text(`Periode: ${period} | Sales: ${salesName}`,14,24);doc.text('Acuan: tanggal pengembalian, transaksi selesai.',14,30);autoTable(doc,{startY:36,head:[headers],body:formatted,foot:[footer],showFoot:'lastPage',headStyles:{fillColor:[23,107,77]},footStyles:{fillColor:[23,107,77]},styles:{fontSize:9}});doc.save(`Laporan-Kerupuk-${period}.pdf`);}catch(e){setExportError(e instanceof Error?e.message:'Gagal membuat PDF');}}
  async function excel(){setExporting(true);setExportError('');try{const wb=new ExcelJS.Workbook();const ws=wb.addWorksheet('Laporan');ws.mergeCells('A1:H1');ws.getCell('A1').value='Laporan Penjualan Kerupuk Raden';ws.getCell('A1').font={bold:true,size:16};ws.addRow([`Periode: ${period}`]);ws.addRow([`Sales: ${salesName}`]);ws.addRow(['Acuan: tanggal pengembalian, transaksi selesai']);const head=ws.addRow(headers);head.font={bold:true,color:{argb:'FFFFFFFF'}};head.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF176B4D'}};rows.forEach(r=>ws.addRow(r.cells));ws.addRow(totalRow).font={bold:true};[18,18,28,15,15,15,20,22].forEach((w,i)=>{ws.getColumn(i+1).width=w;});ws.getColumn(7).numFmt='"Rp" #,##0.00';ws.getColumn(8).numFmt='"Rp" #,##0.00';const buffer=await wb.xlsx.writeBuffer();const bytes=new Uint8Array(buffer);const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));const a=document.createElement('a');a.href=url;a.download=`Laporan-Kerupuk-${period}.xlsx`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setExportError(e instanceof Error?e.message:'Gagal membuat Excel');}finally{setExporting(false);}}
  return <section style={{color:'#173f35'}}>
    <h2 style={{marginTop:0}}>Laporan Penjualan Kerupuk</h2><p>Rekap transaksi selesai berdasarkan tanggal pengembalian.</p>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:16,margin:'24px 0'}}>
      <label>Periode<select style={field} value={mode} onChange={e=>setMode(e.target.value)}><option value="harian">Harian</option><option value="bulanan">Bulanan</option><option value="rentang">Rentang tanggal</option></select></label>
      {mode==='harian'?<label>Tanggal<input style={field} type="date" value={day} onChange={e=>setDay(e.target.value)}/></label>:mode==='bulanan'?<label>Bulan dan tahun<input style={field} type="month" value={month} onChange={e=>setMonth(e.target.value)}/></label>:<><label>Tanggal awal<input style={field} type="date" value={start} onChange={e=>setStart(e.target.value)}/></label><label>Tanggal akhir<input style={field} type="date" value={end} onChange={e=>setEnd(e.target.value)}/></label></>}
      <label>Sales<select style={field} value={salesId} onChange={e=>setSalesId(e.target.value)}><option value="">Semua Sales</option>{[...sales].sort((a,b)=>a.nama_sales.localeCompare(b.nama_sales)).map(s=><option key={s.id} value={s.id}>{s.nama_sales}</option>)}</select></label>
    </div>
    {loading?<p>Memuat laporan...</p>:error?<p role="alert" style={{color:'#b42318'}}>{error}</p>:!valid?<p role="alert">Periksa periode tanggal laporan.</p>:<>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:16}}>{['Total Pengambilan','Total Pengembalian','Total Terjual','Total Setoran'].map((label,i)=><div key={label} style={{background:'#f2f7f3',border:'1px solid #dce9df',borderRadius:14,padding:20}}><p>{label}</p><strong style={{fontSize:24,color:'#176b4d'}}>{i===3?rp(totals[i]):`${totals[i].toLocaleString('id-ID')} pcs`}</strong></div>)}</div>
      <p style={{fontSize:13}}>Total pengambilan hanya mencakup transaksi yang selesai dalam periode laporan. Total setoran adalah nilai hasil perhitungan, bukan bukti penerimaan uang.</p>
      <div style={{display:'flex',flexWrap:'wrap',gap:10,margin:'24px 0'}}><button style={{...button,opacity:disabled?.5:1}} disabled={disabled} onClick={()=>pdf()}><FileText size={18}/> Download PDF</button><button style={{...button,opacity:disabled?.5:1}} disabled={disabled} onClick={excel}><Download size={18}/> {exporting?'Memproses...':'Download Excel'}</button></div>
      {exportError&&<p role="alert" style={{color:'#b42318'}}>{exportError}</p>}
      <h3>Detail Laporan</h3><div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:14}}><thead><tr>{headers.map(h=><th key={h} style={{background:'#176b4d',color:'white',padding:12,textAlign:'left'}}>{h}</th>)}</tr></thead><tbody>{rows.length?rows.map((r,i)=><tr key={r.id}>{formatted[i].map((v,j)=><td key={j} style={{padding:12,borderBottom:'1px solid #dce9df',whiteSpace:'nowrap'}}>{v}</td>)}</tr>):<tr><td colSpan={8} style={{padding:20,textAlign:'center'}}>Tidak ada transaksi selesai pada periode ini.</td></tr>}</tbody>{rows.length>0&&<tfoot><tr>{footer.map((v,i)=><th key={i} style={{padding:12,textAlign:'left',background:'#e4f1e9'}}>{v}</th>)}</tr></tfoot>}</table></div>
    </>}
  </section>;
}
