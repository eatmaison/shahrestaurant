"use client";

import { useEffect, useState } from "react";
import { FaImage, FaPen } from "react-icons/fa6";
import { WorkspaceDialog } from "../components/WorkspaceDialog";
import { AdminThumbnail } from "./AdminThumbnail";
import { processImageFile } from "./adminImage";
import styles from "./admin.module.css";

type Item = { id: string; name: string; category: string; price: number | null; image: string | null };
const endpoint = "/api/admin/shah-togo";
type Catalog = { state: "loading" | "ready" | "error"; products: Item[] };
type Editor = { item: Item; image: string | null; changed: boolean };

export default function ShahToGoCatalog({ nl, search }: { nl: boolean; search: string }) {
  const [catalog, setCatalog] = useState<Catalog>({ state: "loading", products: [] });
  const [retry, setRetry] = useState(0);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const money = new Intl.NumberFormat(nl ? "nl-NL" : "en-IE", { style: "currency", currency: "EUR" });
  useEffect(() => {
    const request = new AbortController();
    fetch(endpoint, { signal: request.signal, cache: "no-store" }).then(async res => {
      if (!res.ok) throw new Error();
      const { products } = await res.json();
      setCatalog({ state: "ready", products });
    }).catch(() => {
      if (!request.signal.aborted) setCatalog({ state: "error", products: [] });
    });
    return () => request.abort();
  }, [retry]);
  const query = search.trim().toLowerCase();
  const matches = catalog.products.filter(item => `${item.name} ${item.category} ${item.price ?? ""}`.toLowerCase().includes(query));

  async function save() {
    if (!editor || busy || !editor.changed) return;
    setError(""); setBusy(true);
    try {
      const res = await fetch(endpoint, { method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editor.item.id, image: editor.image }) });
      if (!res.ok) throw new Error();
      const { product } = await res.json() as { product: Item };
      setCatalog(prev => ({ ...prev, products: prev.products.map(item => item.id === product.id ? product : item) }));
      setEditor(null);
    } catch { setError(nl ? "Foto niet opgeslagen. Probeer opnieuw." : "Photo wasn’t saved. Try again."); }
    finally { setBusy(false); }
  }

  return <section className={`${styles.panel} my-4`} aria-labelledby="shah-togo-title">
    <div className={styles.panelHeader}><div>
      <h3 id="shah-togo-title">{nl ? "Shah To Go: nieuwe menukaart" : "Shah To Go: new menu"}</h3>
      <p className={styles.muted}>{nl ? "Foto’s hier worden gebruikt op Shah To Go. Bestaande producten staan hieronder." : "Photos here are used on Shah To Go. Existing products are listed below."}</p>
    </div>{catalog.state === "ready" && <span className={styles.badge}>{catalog.products.length}</span>}</div>
    {catalog.state === "loading" && <p role="status">{nl ? "Menukaart laden…" : "Loading menu…"}</p>}
    {catalog.state === "error" && <div role="alert">
      {nl ? "Menukaart niet beschikbaar." : "Menu unavailable."}{" "}
      <button type="button" className={styles.button} onClick={() => {setCatalog({ state: "loading", products: [] }); setRetry(n => n + 1);}}>{nl ? "Opnieuw proberen" : "Retry"}</button>
    </div>}
    {catalog.state === "ready" && (matches.length ? [...new Set(matches.map(item => item.category))].map(category => <div key={category} className="mb-4">
      <h4 className={styles.gold}>{category}</h4>
      <ul className={styles.rows}>{matches.filter(item => item.category === category).map(item => <li key={item.id} className="flex items-center gap-2 py-2">
        <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg" aria-hidden="true">
          {item.image ? <AdminThumbnail key={item.image} src={item.image} alt="" sizes="40px" /> : <FaImage />}
        </span>
        <span className="min-w-0 flex-1 break-words"><strong>{item.name}</strong><br />
          {item.price === null ? (nl ? "Prijs nog niet bepaald" : "Price pending") : money.format(item.price)}</span>
        <button type="button" className={styles.button} aria-label={`${nl ? "Bewerk foto" : "Edit photo"}: ${item.name}`}
          onClick={() => { setError(""); setEditor({ item, image: item.image, changed: false }); }}><FaPen aria-hidden="true" />{nl ? "Foto" : "Photo"}</button>
      </li>)}</ul>
    </div>) : <p>{nl ? "Geen producten gevonden." : "No products found."}</p>)}
    {editor && <WorkspaceDialog titleId="to-go-photo-title" onClose={() => { if (!busy) setEditor(null); }}>
      <div className={styles.panel} aria-busy={busy}>
        <h3 id="to-go-photo-title">{editor.item.name}</h3>
        {editor.image && <div className="relative my-3 h-40 w-full overflow-hidden rounded-xl"><AdminThumbnail key={editor.image} src={editor.image} alt={editor.item.name} sizes="400px" /></div>}
        <label className="block my-4">{nl ? "Kies een foto" : "Choose a photo"}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="block max-w-full" disabled={busy}
            onChange={async event => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (!file) return;
              setError(""); setBusy(true);
              try {
                const image = await processImageFile(file);
                setEditor(prev => prev && { ...prev, image, changed: true });
              } catch { setError(nl ? "Deze foto kan niet worden geopend." : "Could not open this photo."); }
              finally { setBusy(false); }
            }} />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="flex flex-wrap gap-2">
          {editor.image && <button type="button" className={styles.button} disabled={busy}
            onClick={() => setEditor({ ...editor, image: null, changed: editor.item.image !== null })}>{nl ? "Foto verwijderen" : "Remove photo"}</button>}
          <button type="button" className={styles.button} disabled={busy} onClick={() => setEditor(null)}>{nl ? "Annuleren" : "Cancel"}</button>
          <button type="button" className={styles.button} disabled={busy || !editor.changed} onClick={() => void save()}>{nl ? "Opslaan" : "Save"}</button>
        </div>
      </div>
    </WorkspaceDialog>}
  </section>;
}
