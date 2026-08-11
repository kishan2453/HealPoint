import { useEffect, useState } from "react";

export default function LogoutConfirmation() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const handler = (event) => {
      const button = event.target.closest(".dp-logout, .doctor-logout");
      if (!button) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      setOpen(true);
    };
    document.addEventListener("click", handler, true);
    return () => document.removeEventListener("click", handler, true);
  }, []);
  if (!open) return null;
  return <div className="portal-logout-backdrop" role="presentation" onMouseDown={() => setOpen(false)}><div className="portal-logout-dialog" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><div className="portal-logout-icon">?</div><h3>Are you sure you want to logout?</h3><p>Your Doctor Portal session will be closed.</p><div className="portal-logout-actions"><button type="button" onClick={() => setOpen(false)}>Cancel</button><button type="button" className="confirm" onClick={() => { localStorage.removeItem("doctorApp"); window.location.href = "/login"; }}>Yes, Logout</button></div></div></div>;
}
