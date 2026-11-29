
import { Bell, UserCircle } from "lucide-react";

type HeaderProps = {
  title: string;
};

export default function Header({ title }: HeaderProps) {
  return (
    <header className="top-header">
      <div>
        <h1>{title}</h1>
        <p>Selamat datang di Sistem Informasi Kerupuk Raden</p>
      </div>

      <div className="header-actions">
        <button className="icon-button" aria-label="Notifikasi">
          <Bell size={20} />
        </button>

        <div className="admin-profile">
          <UserCircle size={34} />
          <div>
            <strong>Administrator</strong>
            <span>Admin</span>
          </div>
        </div>
      </div>
    </header>
  );
}
