import SettingsPanel from "@/app/SettingsPanel";
import CategoryManager from "@/app/admin/CategoryManager";

export default function AdminSettingsPage() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <h1>Settings</h1>
      <SettingsPanel />
      <div style={{ maxWidth: 720 }}>
        <CategoryManager />
      </div>
    </div>
  );
}
