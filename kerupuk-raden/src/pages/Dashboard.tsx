
import {
  Package,
  Users,
  Truck,
  Wallet,
  ArrowUpRight,
  Clock,
} from "lucide-react";

const statistics = [
  {
    title: "Total Stok Kerupuk",
    value: "0",
    unit: "pcs",
    icon: Package,
    color: "brown",
    note: "Stok tersedia di gudang",
  },
  {
    title: "Total Sales Aktif",
    value: "0",
    unit: "orang",
    icon: Users,
    color: "green",
    note: "Sales terdaftar",
  },
  {
    title: "Pengambilan Hari Ini",
    value: "0",
    unit: "transaksi",
    icon: Truck,
    color: "blue",
    note: "Kerupuk keluar gudang",
  },
  {
    title: "Setoran Hari Ini",
    value: "Rp0",
    unit: "",
    icon: Wallet,
    color: "orange",
    note: "Uang yang diterima",
  },
];

export default function Dashboard() {
  return (
    <div className="dashboard-content">
      <div className="welcome-card">
        <div>
          <span>RINGKASAN USAHA</span>
          <h2>Selamat Datang di Kerupuk Raden!</h2>
          <p>
            Pantau persediaan, aktivitas sales, dan
            transaksi usaha dalam satu tempat.
          </p>
        </div>
        <div className="welcome-icon">
          <Package size={55} />
        </div>
      </div>

      <div className="section-heading">
        <div>
          <h2>Ringkasan Dashboard</h2>
          <p>Informasi umum aktivitas usaha</p>
        </div>
        <span className="today-label">
          <Clock size={15} />
          Hari ini
        </span>
      </div>

      <div className="statistics-grid">
        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <div className="stat-card" key={item.title}>
              <div className={`stat-icon ${item.color}`}>
                <Icon size={23} />
              </div>

              <p>{item.title}</p>

              <div className="stat-value">
                <h3>{item.value}</h3>
                <span>{item.unit}</span>
              </div>

              <small>{item.note}</small>
            </div>
          );
        })}
      </div>

      <div className="activity-card">
        <div className="activity-heading">
          <div>
            <h2>Aktivitas Terbaru</h2>
            <p>Riwayat transaksi usaha</p>
          </div>
          <ArrowUpRight size={20} />
        </div>

        <div className="empty-activity">
          <PackageOpenIcon />
          <h3>Belum Ada Aktivitas</h3>
          <p>
            Transaksi pengambilan dan pengembalian
            akan muncul di sini.
          </p>
        </div>
      </div>
    </div>
  );
}

function PackageOpenIcon() {
  return <Package size={38} />;
}
