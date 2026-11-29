
import {
  LayoutDashboard,
  Package,
  Users,
  ClipboardList,
  RotateCcw,
  FileText,
  LogOut,
} from "lucide-react";

export type PageName =
  | "Dashboard"
  | "Data Kerupuk"
  | "Data Sales"
  | "Pengambilan"
  | "Pengembalian"
  | "Laporan";

type SidebarProps = {
  onLogout: () => void;
  activePage: PageName;
  onNavigate: (page: PageName) => void;
};

const menuItems = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Data Kerupuk", icon: Package },
  { label: "Data Sales", icon: Users },
  { label: "Pengambilan", icon: ClipboardList },
  { label: "Pengembalian", icon: RotateCcw },
  { label: "Laporan", icon: FileText },
] satisfies { label: PageName; icon: typeof LayoutDashboard }[];

export default function Sidebar({
  onLogout,
  activePage,
  onNavigate,
}: SidebarProps) {
  return (
    <aside style={styles.sidebar}>
      <div style={styles.brand}>
        <div style={styles.logo}>KR</div>
        <div>
          <h2 style={styles.brandTitle}>Kerupuk Raden</h2>
          <p style={styles.brandSubtitle}>Sistem Informasi</p>
        </div>
      </div>

      <p style={styles.menuTitle}>MENU UTAMA</p>

      <nav>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.label;

          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.label)}
              style={{
                ...styles.menuItem,
                ...(isActive ? styles.activeMenu : {}),
              }}
            >
              <Icon size={19} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={onLogout}
        style={styles.logoutButton}
      >
        <LogOut size={19} />
        <span>Keluar</span>
      </button>
    </aside>
  );
}

const styles: Record<string, React.CSSProperties> = {
  sidebar: {
    width: "250px",
    minHeight: "100vh",
    backgroundColor: "#173f35",
    color: "#ffffff",
    padding: "25px 18px",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    marginBottom: "45px",
  },
  logo: {
    width: "43px",
    height: "43px",
    borderRadius: "12px",
    backgroundColor: "#e8b85c",
    color: "#173f35",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 800,
    fontSize: "17px",
  },
  brandTitle: {
    margin: 0,
    fontSize: "17px",
  },
  brandSubtitle: {
    margin: "4px 0 0",
    fontSize: "12px",
    color: "#c3d5ce",
  },
  menuTitle: {
    fontSize: "11px",
    letterSpacing: "1.5px",
    color: "#a9c1b7",
    marginBottom: "13px",
  },
  menuItem: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    gap: "13px",
    padding: "13px 14px",
    marginBottom: "7px",
    border: "none",
    borderRadius: "9px",
    backgroundColor: "transparent",
    color: "#e2eee8",
    fontSize: "14px",
    textAlign: "left",
    cursor: "pointer",
  },
  activeMenu: {
    backgroundColor: "#e8b85c",
    color: "#173f35",
    fontWeight: 700,
  },
  logoutButton: {
    display: "flex",
    alignItems: "center",
    gap: "13px",
    marginTop: "auto",
    padding: "13px 14px",
    border: "none",
    borderRadius: "9px",
    backgroundColor: "#245448",
    color: "#ffffff",
    cursor: "pointer",
    fontSize: "14px",
  },
};
