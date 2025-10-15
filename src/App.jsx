import { useEffect, useRef, useState } from "react";

/**
 * Pipe Dreams — Septic/Sewer Inspection App (v2.1 Branded)
 * Adds: Logo in header + blue/gold theme tuned to your mark.
 * Mobile‑first. Offline (localStorage). Print → PDF for reports.
 *
 * HOW TO USE
 * 1) In StackBlitz (Vite + React), replace src/App.jsx with this file's contents
 * 2) Ensure main.tsx imports './App.jsx'  3) Preview → add to Home Screen
 */

// ---------- Brand config ----------
const BRAND = {
  name: "Pipe Dreams Sewer & Drain, LLC",
  logo: "https://i.imgur.com/tiEX5W5.png", // direct image URL
  colors: {
    blue: "#1547A6", // royal blue
    blueDark: "#0E3376",
    gold: "#C79A2B", // rich gold
    goldDark: "#9D7A20",
    ink: "#0A0A0A",
    paper: "#FFFFFF",
    soft: "#F6F7FB", // light background sections
  },
};

// ---------- App state shape ----------
const EMPTY = {
  meta: { date: new Date().toISOString().slice(0, 10), inspector: "", company: BRAND.name },
  client: { name: "", phone: "", email: "", preferredContact: "phone" },
  property: { address: "", city: "", state: "VT", zip: "", owner: "", occupied: "Yes", weather: "", gps: "" },
  system: { type: "Septic Tank", tankMaterial: "Concrete", tankSizeGallons: "", lastPumped: "", accessLids: "Accessible" },
  checklist: {
    inletBaffle: "OK", outletBaffle: "OK", tankStructure: "OK", effluentFilter: "N/A",
    pumpChamber: "N/A", alarm: "N/A", distributionBox: "OK", laterals: "OK", leachField: "OK",
    evidenceOfBackup: "No", odors: "None", surfaceBreakout: "No", dyeTest: "Not Performed", flowTest: "Pass",
  },
  sewerCam: { performed: "Yes", lineLengthFt: "", cleanoutLocation: "", materials: "PVC", defects: [] },
  measurements: { sludgeDepthIn: "", scumDepthIn: "", liquidLevel: "Normal" },
  photos: [], // {dataUrl, caption}
  notes: "",
  recommendations: "",
  signature: { client: "", inspector: "" }, // dataURLs
};

const DEFECT_OPTIONS = ["Roots","Scale","Grease","Cracks","Offset Joint","Standing Water","Broken Pipe","Intrusion/Unknown"];
const TABS = ["client","property","system","checklist","sewerCam","measurements","photos","sign","notes","recommendations","library","summary"];

export default function App(){
  const [data, setData] = useState(() => { try{ return JSON.parse(localStorage.getItem("pd_inspection_v2")||"null") || EMPTY; }catch{ return EMPTY; } });
  const [tab, setTab] = useState("client");
  const [lib, setLib] = useState(() => { try{ return JSON.parse(localStorage.getItem("pd_inspections_lib")||"[]"); }catch{ return []; } });

  useEffect(()=>{ localStorage.setItem("pd_inspection_v2", JSON.stringify(data)); }, [data]);
  useEffect(()=>{ localStorage.setItem("pd_inspections_lib", JSON.stringify(lib)); }, [lib]);

  const update = (path, value) => setData(prev => setAt(prev, path, value));
  const addDefect = d => !data.sewerCam.defects.includes(d) && update("sewerCam.defects", [...data.sewerCam.defects, d]);
  const removeDefect = d => update("sewerCam.defects", data.sewerCam.defects.filter(x=>x!==d));

  const onAddPhotos = async (files) => {
    const arr = await Promise.all(Array.from(files).map(f => toDataURL(f)));
    update("photos", [...data.photos, ...arr.map(dataUrl => ({dataUrl, caption: ""}))]);
  };
  const removePhoto = (idx)=> update("photos", data.photos.filter((_,i)=>i!==idx));

  const saveToLibrary = () => { const id = Date.now(); setLib([{ id, title: titleOf(data), date: data.meta.date, address: data.property.address, data }, ...lib]); };
  const loadFromLibrary = (id) => { const item = lib.find(x=>x.id===id); if(item) setData(item.data); setTab("summary"); };
  const deleteFromLibrary = (id) => setLib(lib.filter(x=>x.id!==id));

  const composeEmail = () => {
    const subject = `Inspection Report — ${titleOf(data)}`;
    const body = encodeURIComponent(summaryText(data));
    window.location.href = `mailto:${data.client.email||""}?subject=${encodeURIComponent(subject)}&body=${body}`;
  };

  const exportJSON = () => download(JSON.stringify(data, null, 2), `inspection_${safe(data.property.address||"site")}.json`, "application/json");

  return (
    <div className="min-h-screen" style={{background: `linear-gradient(#f8fafc, #fff)`}}>
      {/* HEADER */}
      <header className="sticky top-0 z-40" style={{backdropFilter:'blur(6px)', background:'rgba(255,255,255,.9)', borderBottom:'1px solid rgba(0,0,0,.06)'}}>
        <div className="mx-auto" style={{maxWidth: 1120}}>
          <div className="flex h-14 items-center justify-between px-3">
            {/* left: logo + name */}
            <div className="flex items-center gap-2 shrink-0">
                <img 
                    src={BRAND.logo} 
                        alt="Pipe Dreams Logo" 
                            className="rounded" 
                                style={{height:'200px', width:'200px', objectFit:'contain'}} 
                                  />
                                    <div 
                                        className="font-bold leading-tight" 
                                            style={{
                                                  fontSize:'clamp(0.9rem, 2vw, 1.1rem)',
                                                        color:BRAND.colors.blueDark,
                                                              whiteSpace:'nowrap'
                                                                  }}
                                                                    >
                                                                        {BRAND.name}
                                                                          </div>
                                                                          </div>
            {/* right: tabs */}
            <div className="hidden gap-2 md:flex text-sm">
              {TABS.map(id => (
                <button key={id} onClick={()=>setTab(id)}
                  className="rounded-xl px-3 py-1"
                  style={{
                    background: tab===id? BRAND.colors.blue : 'rgba(0,0,0,.06)',
                    color: tab===id? '#fff' : '#111',
                    border: tab===id? `1px solid ${BRAND.colors.blueDark}` : '1px solid rgba(0,0,0,.08)'
                  }}>{cap(id)}</button>
              ))}
            </div>
            <button onClick={()=>setTab('summary')} className="md:hidden rounded-xl px-3 py-1" style={{background:BRAND.colors.blue, color:'#fff', border:`1px solid ${BRAND.colors.blueDark}`}}>Review</button>
          </div>
        </div>
      </header>

      <main className="mx-auto space-y-6 p-4 pb-28" style={{maxWidth:1120}}>
        {tab==="client" && (
          <Card title="Client & Job Info">
            <Field label="Date"><input type="date" value={data.meta.date} onChange={e=>update("meta.date", e.target.value)} className="i" /></Field>
            <Field label="Inspector"><input value={data.meta.inspector} onChange={e=>update("meta.inspector", e.target.value)} className="i" placeholder="Your name"/></Field>
            <Field label="Company"><input value={data.meta.company} onChange={e=>update("meta.company", e.target.value)} className="i"/></Field>
            <Field label="Client Name"><input value={data.client.name} onChange={e=>update("client.name", e.target.value)} className="i"/></Field>
            <Field label="Client Phone"><input value={data.client.phone} onChange={e=>update("client.phone", e.target.value)} className="i"/></Field>
            <Field label="Client Email"><input value={data.client.email} onChange={e=>update("client.email", e.target.value)} className="i"/></Field>
            <Field label="Preferred Contact"><select value={data.client.preferredContact} onChange={e=>update("client.preferredContact", e.target.value)} className="i"><option>phone</option><option>email</option><option>text</option></select></Field>
          </Card>
        )}

        {tab==="property" && (
          <Card title="Property">
            <Field label="Address"><input value={data.property.address} onChange={e=>update("property.address", e.target.value)} className="i" placeholder="123 Main St"/></Field>
            <Field label="City"><input value={data.property.city} onChange={e=>update("property.city", e.target.value)} className="i"/></Field>
            <Field label="State"><input value={data.property.state} onChange={e=>update("property.state", e.target.value)} className="i"/></Field>
            <Field label="ZIP"><input value={data.property.zip} onChange={e=>update("property.zip", e.target.value)} className="i"/></Field>
            <Field label="Owner"><input value={data.property.owner} onChange={e=>update("property.owner", e.target.value)} className="i"/></Field>
            <Field label="Occupied?"><select value={data.property.occupied} onChange={e=>update("property.occupied", e.target.value)} className="i"><option>Yes</option><option>No</option><option>Unknown</option></select></Field>
            <Field label="Weather"><input value={data.property.weather} onChange={e=>update("property.weather", e.target.value)} className="i" placeholder="Overcast, 55°F"/></Field>
            <Field label="GPS (optional)"><input value={data.property.gps} onChange={e=>update("property.gps", e.target.value)} className="i" placeholder="44.4759, -73.2121"/></Field>
          </Card>
        )}

        {tab==="system" && (
          <Card title="System Details">
            <Field label="System Type"><select value={data.system.type} onChange={e=>update("system.type", e.target.value)} className="i"><option>Septic Tank</option><option>Holding Tank</option><option>Aerobic</option><option>Municipal Sewer (service line)</option></select></Field>
            <Field label="Tank Material"><select value={data.system.tankMaterial} onChange={e=>update("system.tankMaterial", e.target.value)} className="i"><option>Concrete</option><option>Plastic/Poly</option><option>Fiberglass</option><option>Steel</option><option>Unknown</option></select></Field>
            <Field label="Tank Size (gal)"><input value={data.system.tankSizeGallons} onChange={e=>update("system.tankSizeGallons", e.target.value)} className="i"/></Field>
            <Field label="Last Pumped"><input value={data.system.lastPumped} onChange={e=>update("system.lastPumped", e.target.value)} className="i" placeholder="Approx. date"/></Field>
            <Field label="Access Lids"><select value={data.system.accessLids} onChange={e=>update("system.accessLids", e.target.value)} className="i"><option>Accessible</option><option>Buried/Shallow</option><option>Unknown</option></select></Field>
          </Card>
        )}

        {tab==="checklist" && (
          <Card title="Inspection Checklist">
            {Object.keys(data.checklist).map(k => (
              <Field key={k} label={labelize(k)}>
                <select value={data.checklist[k]} onChange={e=>update(`checklist.${k}`, e.target.value)} className="i">
                  {optionsFor(k).map(o=> <option key={o}>{o}</option>)}
                </select>
              </Field>
            ))}
          </Card>
        )}

        {tab==="sewerCam" && (
          <Card title="Sewer Camera">
            <Field label="Performed?"><select value={data.sewerCam.performed} onChange={e=>update("sewerCam.performed", e.target.value)} className="i"><option>Yes</option><option>No</option></select></Field>
            <Field label="Line Length (ft)"><input value={data.sewerCam.lineLengthFt} onChange={e=>update("sewerCam.lineLengthFt", e.target.value)} className="i"/></Field>
            <Field label="Cleanout Location"><input value={data.sewerCam.cleanoutLocation} onChange={e=>update("sewerCam.cleanoutLocation", e.target.value)} className="i" placeholder="Basement main, exterior front wall…"/></Field>
            <Field label="Pipe Materials"><input value={data.sewerCam.materials} onChange={e=>update("sewerCam.materials", e.target.value)} className="i" placeholder="PVC, CI, Orangeburg…"/></Field>
            <div className="md:col-span-2">
              <div className="mb-1 text-sm font-medium">Defects</div>
              <div className="flex flex-wrap gap-2">
                {DEFECT_OPTIONS.map(d => (
                  <button key={d} type="button" onClick={()=>addDefect(d)} className="chip">{d}</button>
                ))}
              </div>
              {data.sewerCam.defects.length>0 && (
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  {data.sewerCam.defects.map(d => (
                    <span key={d} className="chip selected">{d}<button onClick={()=>removeDefect(d)} className="chip-x">×</button></span>
                  ))}
                </div>
              )}
            </div>
          </Card>
        )}

        {tab==="measurements" && (
          <Card title="Measurements">
            <Field label="Sludge Depth (in)"><input value={data.measurements.sludgeDepthIn} onChange={e=>update("measurements.sludgeDepthIn", e.target.value)} className="i"/></Field>
            <Field label="Scum Depth (in)"><input value={data.measurements.scumDepthIn} onChange={e=>update("measurements.scumDepthIn", e.target.value)} className="i"/></Field>
            <Field label="Liquid Level"><select value={data.measurements.liquidLevel} onChange={e=>update("measurements.liquidLevel", e.target.value)} className="i"><option>Normal</option><option>High</option><option>Low</option></select></Field>
          </Card>
        )}

        {tab==="photos" && (
          <Card title="Photos">
            <div className="md:col-span-2 space-y-3">
              <input type="file" accept="image/*" capture="environment" multiple onChange={e=> onAddPhotos(e.target.files)} className="block text-sm" />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {data.photos.map((p,idx)=> (
                  <div key={idx} className="photoCard">
                    <img src={p.dataUrl} alt={`photo-${idx}`} className="aspect-[4/3] w-full rounded-lg object-cover" />
                    <input value={p.caption} onChange={e=>{ const next=[...data.photos]; next[idx]={...p, caption:e.target.value}; update("photos", next); }} placeholder="caption…" className="capInput" />
                    <button className="btn danger wfull" onClick={()=>removePhoto(idx)}>Remove</button>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        )}

        {tab==="sign" && (
          <Card title="Signatures">
            <div className="md:col-span-1">
              <SignaturePad label="Client Signature" value={data.signature.client} onChange={url=>update("signature.client", url)} />
            </div>
            <div className="md:col-span-1">
              <SignaturePad label="Inspector Signature" value={data.signature.inspector} onChange={url=>update("signature.inspector", url)} />
            </div>
          </Card>
        )}

        {tab==="notes" && (
          <Card title="Notes / Observations">
            <div className="md:col-span-2"><textarea rows={8} value={data.notes} onChange={e=>update("notes", e.target.value)} className="t" placeholder="Site layout, setbacks, repairs, safety notes, photos taken, etc."/></div>
          </Card>
        )}

        {tab==="recommendations" && (
          <Card title="Recommendations">
            <div className="md:col-span-2"><textarea rows={8} value={data.recommendations} onChange={e=>update("recommendations", e.target.value)} className="t" placeholder="E.g., pump within 1–3 months, repair outlet baffle, replace section at 46 ft, jet due to grease, annual filter service…"/></div>
          </Card>
        )}

        {tab==="library" && (
          <Card title="Saved Inspections (on this device)">
            <div className="md:col-span-2 space-y-2">
              {lib.length===0 && <div className="text-sm" style={{color:'#6b7280'}}>No saved inspections yet.</div>}
              {lib.map(item=> (
                <div key={item.id} className="libRow">
                  <div>
                    <div className="font-medium">{item.title}</div>
                    <div className="text-xs" style={{color:'#6b7280'}}>{item.date} • {item.address}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="btn" onClick={()=>loadFromLibrary(item.id)}>Open</button>
                    <button className="btn danger" onClick={()=>deleteFromLibrary(item.id)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {tab==="summary" && (
          <div className="space-y-4">
            <Report data={data} />
            <div className="flex flex-wrap gap-3">
              <button className="btn primary" onClick={()=>window.print()}>Print / Save PDF</button>
              <button className="btn" onClick={exportJSON}>Export JSON</button>
              <button className="btn" onClick={saveToLibrary}>Save to Library</button>
              <button className="btn" onClick={composeEmail}>Compose Email</button>
              <button className="btn danger" onClick={()=>{ localStorage.removeItem("pd_inspection_v2"); setData(EMPTY); }}>Reset Current</button>
            </div>
          </div>
        )}
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-30 p-3" style={{backdropFilter:'blur(6px)', background:'rgba(255,255,255,.9)', borderTop:'1px solid rgba(0,0,0,.06)'}}>
        <div className="mx-auto flex items-center justify-between gap-2 px-2" style={{maxWidth:1120}}>
          <div className="text-xs" style={{color:'#6b7280'}}>Auto-saved locally • Works offline</div>
          <div className="flex items-center gap-2">
            <button className="btn" onClick={()=>setTab("summary")}>Review</button>
            <button className="btn" onClick={()=>saveToLibrary()}>Quick Save</button>
          </div>
        </div>
      </footer>

      <style>{`
        :root{ --blue:${BRAND.colors.blue}; --blueDark:${BRAND.colors.blueDark}; --gold:${BRAND.colors.gold}; --goldDark:${BRAND.colors.goldDark}; }
        .i{width:100%;border:1px solid rgba(0,0,0,.12);padding:.55rem .75rem;border-radius:.75rem;background:#fff}
        .t{width:100%;border:1px solid rgba(0,0,0,.12);padding:.75rem;border-radius:1rem;background:#fff}
        .btn{border:1px solid rgba(0,0,0,.12);padding:.5rem .75rem;border-radius:.75rem;font-weight:600;background:#fff}
        .btn.primary{background:var(--blue);color:#fff;border-color:var(--blueDark)}
        .btn.danger{border-color:#fecaca;background:#fee2e2;color:#991b1b}
        .chip{background:rgba(0,0,0,.06);border:1px solid rgba(0,0,0,.08);border-radius:999px;padding:.25rem .5rem;font-size:.75rem}
        .chip.selected{background:rgba(21,71,166,.08);border-color:var(--blue);}
        .chip-x{margin-left:.25rem;border:1px solid rgba(0,0,0,.15);border-radius:.25rem;padding:0 .25rem}
        .photoCard{border:1px solid rgba(0,0,0,.1);border-radius:.75rem;padding:.5rem}
        .capInput{margin-top:.25rem;width:100%;border:1px solid rgba(0,0,0,.1);border-radius:.5rem;padding:.35rem .5rem;font-size:.8rem}
        .libRow{display:flex;align-items:center;justify-content:space-between;border:1px solid rgba(0,0,0,.1);border-radius:.75rem;padding:.65rem .75rem}
        @media (prefers-color-scheme: dark){ body{background:#000;color:#fff} .i,.t,.capInput{background:#0b0b0b;color:#fff;border-color:rgba(255,255,255,.15)} .btn{background:#0b0b0b;color:#fff} .photoCard{border-color:rgba(255,255,255,.15)} }
        @media print{ footer, header, .btn{ display:none !important } body{ background:#fff } }
        /* gold accent bullets */
        .goldDot::before{content:"";display:inline-block;width:.5rem;height:.5rem;border-radius:999px;background:var(--gold);margin-right:.5rem;vertical-align:middle}
      `}</style>
    </div>
  );
}

function Card({title, children}){ return <section className="rounded-2xl p-4 sm:p-6 shadow-sm" style={{background:'#fff', border:'1px solid rgba(0,0,0,.1)'}}><h3 className="text-lg font-semibold" style={{color:BRAND.colors.blueDark}}>{title}</h3><div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">{children}</div></section>; }
function Field({label, children}){ return <label className="block text-sm"><div className="mb-1 font-medium goldDot" style={{color:'#111'}}>{label}</div>{children}</label>; }

function Report({data}){
  return (
    <div className="prose max-w-none">
      <h2 className="text-2xl font-bold" style={{color:BRAND.colors.blueDark}}>Inspection Summary</h2>
      <p className="text-sm" style={{color:'#6b7280'}}>{data.meta.date} — {data.meta.inspector} ({data.meta.company})</p>
      <hr className="my-4"/>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div><h4 className="font-semibold" style={{color:BRAND.colors.blue}}>Client</h4><ul className="text-sm"><li>Name: {data.client.name}</li><li>Phone: {data.client.phone}</li><li>Email: {data.client.email}</li></ul></div>
        <div><h4 className="font-semibold" style={{color:BRAND.colors.blue}}>Property</h4><ul className="text-sm"><li>{data.property.address}, {data.property.city}, {data.property.state} {data.property.zip}</li><li>Owner: {data.property.owner} — Occupied: {data.property.occupied}</li><li>Weather: {data.property.weather} — GPS: {data.property.gps}</li></ul></div>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div><h4 className="font-semibold" style={{color:BRAND.colors.blue}}>System</h4><ul className="text-sm"><li>Type: {data.system.type}</li><li>Tank: {data.system.tankMaterial} — {data.system.tankSizeGallons} gal</li><li>Access: {data.system.accessLids}</li><li>Last Pumped: {data.system.lastPumped}</li></ul></div>
        <div><h4 className="font-semibold" style={{color:BRAND.colors.blue}}>Checklist</h4><ul className="text-sm">{Object.entries(data.checklist).map(([k,v])=> <li key={k}>{labelize(k)}: {String(v)}</li>)}</ul></div>
        <div><h4 className="font-semibold" style={{color:BRAND.colors.blue}}>Sewer Cam</h4><ul className="text-sm"><li>Performed: {data.sewerCam.performed}</li><li>Length: {data.sewerCam.lineLengthFt} ft</li><li>Cleanout: {data.sewerCam.cleanoutLocation}</li><li>Materials: {data.sewerCam.materials}</li><li>Defects: {data.sewerCam.defects.join(', ')||'None'}</li></ul></div>
      </div>
      {data.photos.length>0 && (
        <div className="mt-4"><h4 className="font-semibold" style={{color:BRAND.colors.blue}}>Photos</h4><div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">{data.photos.map((p,idx)=> (
          <figure key={idx}><img src={p.dataUrl} alt={`p-${idx}`} className="aspect-[4/3] w-full rounded-lg object-cover"/><figcaption className="text-xs" style={{color:'#6b7280'}}>{p.caption}</figcaption></figure>
        ))}</div></div>
      )}
      <div className="mt-4"><h4 className="font-semibold" style={{color:BRAND.colors.blue}}>Measurements</h4><p className="text-sm">Sludge: {data.measurements.sludgeDepthIn}" — Scum: {data.measurements.scumDepthIn}" — Liquid Level: {data.measurements.liquidLevel}</p></div>
      <div className="mt-4"><h4 className="font-semibold" style={{color:BRAND.colors.blue}}>Notes</h4><p className="whitespace-pre-wrap text-sm">{data.notes || "—"}</p></div>
      <div className="mt-4"><h4 className="font-semibold" style={{color:BRAND.colors.blue}}>Recommendations</h4><p className="whitespace-pre-wrap text-sm">{data.recommendations || "—"}</p></div>
      <div className="mt-4 grid grid-cols-2 gap-4">
        <div>
          <div className="text-sm font-semibold">Client Signature</div>
          {data.signature.client ? <img src={data.signature.client} alt="client sig" className="mt-1 h-20 rounded border"/> : <div className="mt-1 h-20 rounded border border-dashed text-xs grid place-items-center" style={{color:'#6b7280'}}>No signature</div>}
        </div>
        <div>
          <div className="text-sm font-semibold">Inspector Signature</div>
          {data.signature.inspector ? <img src={data.signature.inspector} alt="insp sig" className="mt-1 h-20 rounded border"/> : <div className="mt-1 h-20 rounded border border-dashed text-xs grid place-items-center" style={{color:'#6b7280'}}>No signature</div>}
        </div>
      </div>
    </div>
  );
}

function SignaturePad({label, value, onChange}){
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const clear = ()=>{ const c=canvasRef.current; const ctx=c.getContext('2d'); ctx.clearRect(0,0,c.width,c.height); onChange(""); };
  const save = ()=>{ const c=canvasRef.current; onChange(c.toDataURL('image/png')); };
  const start = (e)=>{ drawing.current=true; draw(e); };
  const end = ()=>{ drawing.current=false; };
  const draw = (e)=>{
    if(!drawing.current) return;
    const c=canvasRef.current; const rect=c.getBoundingClientRect(); const ctx=c.getContext('2d');
    const p = getPoint(e, rect);
    ctx.fillStyle = '#0a0a0a';
    ctx.beginPath(); ctx.arc(p.x, p.y, 1.6, 0, Math.PI*2); ctx.fill();
  };
  return (
    <div className="space-y-2">
      <div className="text-sm font-medium">{label}</div>
      <div className="rounded-lg" style={{border:'1px solid rgba(0,0,0,.12)', padding:8}}>
        <canvas ref={canvasRef} width={600} height={160}
          className="w-full touch-none"
          onMouseDown={start} onMouseMove={draw} onMouseUp={end} onMouseLeave={end}
          onTouchStart={start} onTouchMove={draw} onTouchEnd={end}
        />
      </div>
      <div className="flex gap-2">
        <button className="btn" onClick={clear}>Clear</button>
        <button className="btn" onClick={save}>Save Signature</button>
        {value && <span className="text-xs" style={{color:'#15803d'}}>Saved</span>}
      </div>
    </div>
  );
}

function getPoint(e, rect){ const t = e.touches && e.touches[0]; const x = (t ? t.clientX : e.clientX) - rect.left; const y = (t ? t.clientY : e.clientY) - rect.top; return { x: Math.max(0, Math.min(rect.width, x)), y: Math.max(0, Math.min(rect.height, y)) }; }
function labelize(k){ return k.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase()).replace(/Ok\b/,'OK').replace('line Length Ft','Line Length (ft)').replace('scum Depth In','Scum Depth (in)').replace('sludge Depth In','Sludge Depth (in)'); }
function optionsFor(key){ const base=["OK","Concern","N/A","Not Observed"], yesNo=["Yes","No","Unknown"]; switch(key){case"evidenceOfBackup":return yesNo;case"odors":return["None","Mild","Strong"];case"surfaceBreakout":return yesNo;case"dyeTest":return["Pass","Fail","Not Performed"];case"flowTest":return["Pass","Fail","Not Performed"];default:return base;} }
async function toDataURL(file){ return await new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(file); }); }
function setAt(obj, path, value){ const keys=path.split('.'); const next={...obj}; let cur=next; for(let i=0;i<keys.length-1;i++){ cur[keys[i]]={...cur[keys[i]]}; cur=cur[keys[i]]; } cur[keys.at(-1)] = value; return next; }
function download(text, name, type){ const blob=new Blob([text],{type}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); }
function titleOf(d){ return `${d.client.name||"Client"} — ${d.property.address||"Address"}`; }
function safe(s){ return s.replace(/\s+/g,'_').replace(/[^a-zA-Z0-9_\-]/g,''); }
function summaryText(d){
  return `Inspection Date: ${d.meta.date}\nInspector: ${d.meta.inspector} (${d.meta.company})\n\nClient: ${d.client.name}\nPhone: ${d.client.phone}\nEmail: ${d.client.email}\n\nProperty: ${d.property.address}, ${d.property.city}, ${d.property.state} ${d.property.zip}\nOwner: ${d.property.owner} | Occupied: ${d.property.occupied}\nWeather: ${d.property.weather} | GPS: ${d.property.gps}\n\nSystem: ${d.system.type}; Tank ${d.system.tankMaterial} ${d.system.tankSizeGallons} gal; Access ${d.system.accessLids}; Last pumped ${d.system.lastPumped}\n\nChecklist: ${Object.entries(d.checklist).map(([k,v])=>`${labelize(k)}=${v}`).join(', ')}\n\nSewer Cam: ${d.sewerCam.performed}; ${d.sewerCam.lineLengthFt} ft; Cleanout ${d.sewerCam.cleanoutLocation}; Materials ${d.sewerCam.materials}; Defects ${d.sewerCam.defects.join(', ')||'None'}\n\nMeasurements: sludge ${d.measurements.sludgeDepthIn}\"; scum ${d.measurements.scumDepthIn}\"; level ${d.measurements.liquidLevel}\n\nNotes:\n${d.notes||'-'}\n\nRecommendations:\n${d.recommendations||'-'}\n`; }
function cap(s){ return s[0].toUpperCase()+s.slice(1); }
