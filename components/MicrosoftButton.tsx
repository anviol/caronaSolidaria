import { msEnabled } from "@/lib/microsoft";

export default function MicrosoftButton({ label = "Entrar com Microsoft" }: { label?: string }) {
  if (!msEnabled()) return null;
  return (
    <>
      <a href="/api/auth/microsoft" className="btn sec block" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 0 }}>
        <svg width="20" height="20" viewBox="0 0 21 21" aria-hidden="true"><rect x="1" y="1" width="9" height="9" fill="#f25022" /><rect x="11" y="1" width="9" height="9" fill="#7fba00" /><rect x="1" y="11" width="9" height="9" fill="#00a4ef" /><rect x="11" y="11" width="9" height="9" fill="#ffb900" /></svg>
        {label}
      </a>
      <p className="mut" style={{ textAlign: "center", margin: "8px 0 16px" }}>ou use e-mail e senha abaixo</p>
    </>
  );
}
