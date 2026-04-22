import { useState, useEffect, useMemo } from "react";

// ─── CONSTANTES ───────────────────────────────────────────────────────────────
const ESTUDIOS_BIBLICOS = [
  "Buscando a Dios","La Palabra de Dios","Discipulado",
  "La Venida del Reino","Pecado y Arrepentimiento",
  "Luz y Oscuridad","La Cruz","La Iglesia",
];

const GRUPOS_BASE = [
  { id:1, nombre:"Nova",        miembros:[] },
  { id:2, nombre:"Herederos",   miembros:[] },
  { id:3, nombre:"Marvel",      miembros:[] },
  { id:4, nombre:"Resplandor",  miembros:[] },
  { id:5, nombre:"Coronados",   miembros:[] },
  { id:6, nombre:"Peregrinos",  miembros:[] },
  { id:7, nombre:"Resilientes", miembros:[] },
  { id:8, nombre:"HopeLab",     miembros:[] },
];

const COLORES = ["#b5451b","#7c3aed","#1d6fa4","#1a7a4a","#b45309","#0e7490","#374151","#b45086"];

const RAZONES = [
  "Enfermedad","Trabajo","Viaje","Familia",
  "Sin aviso","Falta de convicción","Débil espiritualmente","Otra razón"
];

const RAZON_COLOR = {
  "Enfermedad":            { bg:"#fee2e2", color:"#991b1b" },
  "Trabajo":               { bg:"#fef3c7", color:"#92400e" },
  "Viaje":                 { bg:"#dbeafe", color:"#1e40af" },
  "Familia":               { bg:"#f3e8ff", color:"#6b21a8" },
  "Sin aviso":             { bg:"#f1f5f9", color:"#475569" },
  "Falta de convicción":   { bg:"#fff7ed", color:"#c2410c" },
  "Débil espiritualmente": { bg:"#fdf2f8", color:"#9d174d" },
  "Otra razón":            { bg:"#f0fdf4", color:"#166534" },
};

// Tipos de reunión por género
const TIPOS_REUNION = [
  { value:"todos",    label:"Todos",       icon:"👥", color:"#6366f1" },
  { value:"hombres",  label:"Solo Hombres",icon:"♂",  color:"#1d6fa4" },
  { value:"mujeres",  label:"Solo Mujeres",icon:"♀",  color:"#b45086" },
];

const STORAGE_KEY = "iglesia_v5";

function load() {
  try { const r = localStorage.getItem(STORAGE_KEY); return r ? JSON.parse(r) : null; } catch { return null; }
}
function save(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
}
function semanaActual() {
  const now = new Date(), y = now.getFullYear();
  const start = new Date(y, 0, 1);
  const w = Math.ceil(((now - start) / 86400000 + start.getDay() + 1) / 7);
  return `${y}-W${String(w).padStart(2,"0")}`;
}
function labelSemana(ws) {
  if (!ws) return "";
  const [y, w] = ws.split("-W");
  const jan1 = new Date(Number(y), 0, 1);
  const mon = new Date(jan1.getTime() + (Number(w)-1)*7*86400000);
  const sun = new Date(mon.getTime() + 6*86400000);
  const f = d => d.toLocaleDateString("es-MX",{day:"numeric",month:"short"});
  return `${f(mon)} – ${f(sun)}`;
}

// Filtra miembros según tipo de reunión
function filtrarPorTipo(miembros, tipo) {
  if (tipo === "todos") return miembros;
  if (tipo === "hombres") return miembros.filter(m => m.genero === "H");
  if (tipo === "mujeres") return miembros.filter(m => m.genero === "M");
  return miembros;
}

// ─── APP ──────────────────────────────────────────────────────────────────────
export default function App() {
  const stored = load();
  const [grupos,      setGrupos]      = useState(stored?.grupos      || GRUPOS_BASE);
  const [reuniones,   setReuniones]   = useState(stored?.reuniones   || {});
  const [estudiantes, setEstudiantes] = useState(stored?.estudiantes || {});
  const [semana,      setSemana]      = useState(semanaActual());
  const [modulo,      setModulo]      = useState("home");
  const [subview,     setSubview]     = useState(null);

  useEffect(() => { save({ grupos, reuniones, estudiantes }); }, [grupos, reuniones, estudiantes]);

  const reunionesSemana   = reuniones[semana]   || [];
  const estudiantesSemana = estudiantes[semana] || [];
  const setReunionesSemana   = lista => setReuniones(p   => ({ ...p, [semana]: lista }));
  const setEstudiantesSemana = lista => setEstudiantes(p => ({ ...p, [semana]: lista }));

  if (modulo === "asistencia") return (
    <ModuloAsistencia
      semana={semana} grupos={grupos} setGrupos={setGrupos}
      reuniones={reunionesSemana} setReuniones={setReunionesSemana}
      subview={subview} setSubview={setSubview}
      onBack={() => { setModulo("home"); setSubview(null); }}
    />
  );
  if (modulo === "estudios") return (
    <ModuloEstudios
      semana={semana} grupos={grupos}
      estudiantes={estudiantesSemana} setEstudiantes={setEstudiantesSemana}
      onBack={() => setModulo("home")}
    />
  );
  if (modulo === "analitica") return (
    <ModuloAnalitica
      grupos={grupos} reuniones={reuniones} estudiantes={estudiantes}
      onBack={() => setModulo("home")}
    />
  );

  return (
    <Home
      semana={semana} setSemana={setSemana}
      reuniones={reunionesSemana} estudiantes={estudiantesSemana} grupos={grupos}
      onAsistencia={() => setModulo("asistencia")}
      onEstudios={()   => setModulo("estudios")}
      onAnalitica={()  => setModulo("analitica")}
    />
  );
}

// ─── HOME ─────────────────────────────────────────────────────────────────────
function Home({ semana, setSemana, reuniones, estudiantes, grupos, onAsistencia, onEstudios, onAnalitica }) {
  const totalFaltas = reuniones.reduce((a,r) =>
    a + Object.values(r.registros||{}).reduce((b,ms) => b + ms.filter(m=>!m.asistio).length, 0), 0);

  return (
    <div style={s.app}>
      <header style={s.header}>
        <div style={s.hInner}>
          <div style={s.brand}>
            <span style={s.brandIcon}>✦</span>
            <div>
              <div style={s.brandName}>Liderazgo</div>
              <div style={s.brandSub}>Panel de seguimiento</div>
            </div>
          </div>
          <div style={{textAlign:"right"}}>
            <div style={{color:"#9ca3af",fontSize:10,marginBottom:3}}>Semana activa</div>
            <input type="week" value={semana} onChange={e=>setSemana(e.target.value||semanaActual())} style={s.weekInput}/>
          </div>
        </div>
      </header>
      <main style={s.main}>
        <div style={s.weekBanner}>{labelSemana(semana)}</div>
        <div style={s.statsRow}>
          <div style={s.statPill}><span style={{color:"#f59e0b",fontWeight:"bold",fontSize:22}}>{reuniones.length}</span><span style={s.statLbl}>Reuniones</span></div>
          <div style={s.statDivider}/>
          <div style={s.statPill}><span style={{color:"#ef4444",fontWeight:"bold",fontSize:22}}>{totalFaltas}</span><span style={s.statLbl}>Ausencias</span></div>
          <div style={s.statDivider}/>
          <div style={s.statPill}><span style={{color:"#10b981",fontWeight:"bold",fontSize:22}}>{estudiantes.length}</span><span style={s.statLbl}>Estudiantes</span></div>
        </div>
        <div style={s.modulesGrid}>
          <button style={{...s.moduleCard, borderColor:"#f59e0b"}} onClick={onAsistencia}>
            <div style={{...s.moduleIcon, background:"#f59e0b22", color:"#f59e0b"}}>📋</div>
            <div style={s.moduleName}>Asistencia</div>
            <div style={s.moduleDesc}>Reuniones mixtas, solo hombres o solo mujeres</div>
            <div style={{...s.moduleAction, color:"#f59e0b"}}>Abrir →</div>
          </button>
          <button style={{...s.moduleCard, borderColor:"#10b981"}} onClick={onEstudios}>
            <div style={{...s.moduleIcon, background:"#10b98122", color:"#10b981"}}>📖</div>
            <div style={s.moduleName}>Estudios Bíblicos</div>
            <div style={s.moduleDesc}>Personas estudiando y en qué lección van</div>
            <div style={{...s.moduleAction, color:"#10b981"}}>Abrir →</div>
          </button>
          <button style={{...s.moduleCard, borderColor:"#6366f1", gridColumn:"1/-1"}} onClick={onAnalitica}>
            <div style={{display:"flex",alignItems:"center",gap:14}}>
              <div style={{...s.moduleIcon, background:"#6366f122", color:"#6366f1", marginBottom:0}}>📊</div>
              <div style={{textAlign:"left"}}>
                <div style={s.moduleName}>Analítica & Reportes</div>
                <div style={s.moduleDesc}>Tendencias, reincidentes, salud de grupos, estudios</div>
              </div>
              <div style={{...s.moduleAction, color:"#6366f1", marginLeft:"auto", marginTop:0}}>Abrir →</div>
            </div>
          </button>
        </div>
        {reuniones.length > 0 && (
          <div style={s.resumenBox}>
            <div style={s.resumenTitle}>Reuniones esta semana</div>
            {reuniones.map(r => {
              const total  = Object.values(r.registros||{}).reduce((a,b)=>a+b.length,0);
              const faltas = Object.values(r.registros||{}).reduce((a,b)=>a+b.filter(m=>!m.asistio).length,0);
              const tipo   = TIPOS_REUNION.find(t=>t.value===r.tipo)||TIPOS_REUNION[0];
              return (
                <div key={r.id} style={s.resumenRow}>
                  <span style={{fontSize:14}}>{tipo.icon}</span>
                  <span style={s.resumenNombre}>{r.nombre}</span>
                  <span style={s.resumenFecha}>{r.fecha}</span>
                  <span style={{...s.chip,background:"#fef3c7",color:"#92400e"}}>{total} reg.</span>
                  {faltas>0 && <span style={{...s.chip,background:"#fee2e2",color:"#991b1b"}}>{faltas} aus.</span>}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

// ─── MÓDULO ASISTENCIA ────────────────────────────────────────────────────────
function ModuloAsistencia({ semana, grupos, setGrupos, reuniones, setReuniones, subview, setSubview, onBack }) {
  const [activeReunion, setActiveReunion] = useState(null);
  const [activeGrupo,   setActiveGrupo]   = useState(null);
  const [showForm,      setShowForm]      = useState(false);
  const [formNombre,    setFormNombre]    = useState("");
  const [formFecha,     setFormFecha]     = useState(new Date().toISOString().slice(0,10));
  const [formTipo,      setFormTipo]      = useState("todos");

  function crearReunion() {
    if (!formNombre.trim()) return;
    const nueva = { id:Date.now(), nombre:formNombre.trim(), fecha:formFecha, tipo:formTipo, registros:{} };
    setReuniones([...reuniones, nueva]);
    setFormNombre(""); setFormTipo("todos"); setShowForm(false);
    setActiveReunion(nueva); setSubview("reunion");
  }

  function updateReunion(upd) { setReuniones(reuniones.map(r => r.id===upd.id ? upd : r)); }
  function eliminarReunion(id) { setReuniones(reuniones.filter(r=>r.id!==id)); if(activeReunion?.id===id){setSubview(null);setActiveReunion(null);} }

  if (subview==="grupo" && activeReunion && activeGrupo) {
    return (
      <CapturaGrupo
        reunion={activeReunion} grupo={activeGrupo} grupos={grupos} setGrupos={setGrupos}
        onSave={registros => {
          const upd = { ...activeReunion, registros:{ ...activeReunion.registros, [activeGrupo.id]:registros } };
          updateReunion(upd); setActiveReunion(upd); setSubview("reunion");
        }}
        onBack={() => setSubview("reunion")}
      />
    );
  }

  if (subview==="reunion" && activeReunion) {
    const reunion  = reuniones.find(r=>r.id===activeReunion.id) || activeReunion;
    const tipoInfo = TIPOS_REUNION.find(t=>t.value===reunion.tipo)||TIPOS_REUNION[0];
    const totalFaltas = Object.values(reunion.registros||{}).reduce((a,b)=>a+b.filter(m=>!m.asistio).length,0);

    return (
      <div style={s.app}>
        <header style={{...s.header,background: tipoInfo.color}}>
          <div style={s.hInner}>
            <button onClick={()=>setSubview(null)} style={s.backBtn}>← Volver</button>
            <div style={{textAlign:"center"}}>
              <div style={{color:"#fff",fontWeight:"bold",fontSize:15}}>{tipoInfo.icon} {reunion.nombre}</div>
              <div style={{color:"rgba(255,255,255,0.75)",fontSize:11}}>{reunion.fecha} · {tipoInfo.label}</div>
            </div>
            <div style={{width:60}}/>
          </div>
        </header>
        <main style={s.main}>
          {/* Indicador de tipo */}
          <div style={{...s.tipoBanner, background: tipoInfo.color+"18", border:`1px solid ${tipoInfo.color}44`, color: tipoInfo.color}}>
            {tipoInfo.icon} Esta reunión es de <strong>{tipoInfo.label}</strong> — solo se registra asistencia del género correspondiente
          </div>

          <div style={s.statsRow}>
            <div style={s.statPill}><span style={{color:"#f59e0b",fontWeight:"bold",fontSize:20}}>{Object.keys(reunion.registros||{}).length}/{grupos.length}</span><span style={s.statLbl}>Grupos</span></div>
            <div style={s.statDivider}/>
            <div style={s.statPill}><span style={{color:"#ef4444",fontWeight:"bold",fontSize:20}}>{totalFaltas}</span><span style={s.statLbl}>Ausencias</span></div>
          </div>

          {totalFaltas > 0 && (
            <div style={{...s.resumenBox,borderColor:"#fca5a5",marginBottom:14}}>
              <div style={{...s.resumenTitle,color:"#dc2626"}}>⚠ Ausencias registradas</div>
              {grupos.map(g => {
                const faltas = ((reunion.registros||{})[g.id]||[]).filter(m=>!m.asistio);
                if (!faltas.length) return null;
                return (
                  <div key={g.id} style={{marginBottom:8}}>
                    <div style={{fontWeight:"bold",fontSize:11,color:"#6b7280",marginBottom:4,textTransform:"uppercase",letterSpacing:0.5}}>{g.nombre}</div>
                    {faltas.map((m,i) => (
                      <div key={i} style={s.faltaRow}>
                        <span style={s.faltaNombre}>{m.miembro}</span>
                        {m.razon && <span style={{...s.chip,...(RAZON_COLOR[m.razon]||{bg:"#f3f4f6",color:"#374151"})}}>{m.razon}</span>}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          <div style={s.gruposGrid}>
            {grupos.map((g,idx) => {
              const miembrosFiltrados = filtrarPorTipo(g.miembros||[], reunion.tipo);
              const regs  = (reunion.registros||{})[g.id]||[];
              const pres  = regs.filter(m=>m.asistio).length;
              const falts = regs.filter(m=>!m.asistio).length;
              const color = COLORES[idx%COLORES.length];
              const sinMiembros = miembrosFiltrados.length === 0 && (g.miembros||[]).length > 0;
              return (
                <button key={g.id}
                  style={{...s.grupoCard,borderTop:`3px solid ${color}`, opacity: sinMiembros ? 0.5 : 1}}
                  onClick={()=>{ setActiveGrupo(g); setSubview("grupo"); }}>
                  <div style={{...s.grupoAvatar,background:color}}>{g.nombre[0]}</div>
                  <div style={{flex:1}}>
                    <div style={s.grupoNombre}>{g.nombre}</div>
                    {sinMiembros
                      ? <span style={{fontSize:10,color:"#9ca3af"}}>Sin {reunion.tipo === "hombres" ? "hombres" : "mujeres"} registrados</span>
                      : regs.length>0
                        ? <div style={s.badgeRow}>
                            <span style={{...s.chip,background:"#d1fae5",color:"#065f46"}}>✓ {pres}</span>
                            {falts>0 && <span style={{...s.chip,background:"#fee2e2",color:"#991b1b"}}>✗ {falts}</span>}
                          </div>
                        : <span style={{fontSize:11,color:"#9ca3af"}}>Sin captura</span>}
                  </div>
                  <span style={{color,fontSize:18}}>{regs.length>0?"✏":"+"}</span>
                </button>
              );
            })}
          </div>
        </main>
      </div>
    );
  }

  // Lista de reuniones
  return (
    <div style={s.app}>
      <header style={{...s.header,background:"#1c1917"}}>
        <div style={s.hInner}>
          <button onClick={onBack} style={s.backBtn}>← Inicio</button>
          <div style={{textAlign:"center"}}>
            <div style={{color:"#f59e0b",fontWeight:"bold",fontSize:15}}>📋 Asistencia</div>
            <div style={{color:"#a8a29e",fontSize:11}}>{labelSemana(semana)}</div>
          </div>
          <button onClick={()=>setShowForm(true)} style={s.addBtn}>+ Nueva</button>
        </div>
      </header>
      <main style={s.main}>
        {showForm && (
          <div style={s.formCard}>
            <div style={s.formTitle}>Nueva Reunión</div>
            <label style={s.label}>Nombre</label>
            <input placeholder="Ej: Célula, Culto, Oración..." value={formNombre}
              onChange={e=>setFormNombre(e.target.value)} onKeyDown={e=>e.key==="Enter"&&crearReunion()}
              style={{...s.input,width:"100%",boxSizing:"border-box",marginBottom:12}}/>

            <label style={s.label}>Tipo de reunión</label>
            <div style={s.tipoGrid}>
              {TIPOS_REUNION.map(t => (
                <button key={t.value} onClick={()=>setFormTipo(t.value)}
                  style={{...s.tipoBtn,
                    background: formTipo===t.value ? t.color : "#f3f4f6",
                    color:      formTipo===t.value ? "#fff"   : "#374151",
                    border:`2px solid ${formTipo===t.value ? t.color : "#e5e7eb"}`,
                    fontWeight: formTipo===t.value ? "bold" : "normal",
                  }}>
                  <span style={{fontSize:18}}>{t.icon}</span>
                  <span style={{fontSize:12}}>{t.label}</span>
                </button>
              ))}
            </div>

            <label style={s.label}>Fecha</label>
            <input type="date" value={formFecha} onChange={e=>setFormFecha(e.target.value)}
              style={{...s.input,width:"100%",boxSizing:"border-box",marginBottom:12}}/>

            <div style={{display:"flex",gap:8}}>
              <button onClick={crearReunion} style={s.btnGold}>Crear</button>
              <button onClick={()=>setShowForm(false)} style={s.btnGray}>Cancelar</button>
            </div>
          </div>
        )}

        {reuniones.length===0 && !showForm && (
          <div style={s.emptyState}>
            <div style={{fontSize:44,marginBottom:10}}>📋</div>
            <div style={{fontWeight:"bold",fontSize:15,marginBottom:6}}>Sin reuniones esta semana</div>
            <button onClick={()=>setShowForm(true)} style={s.btnGold}>+ Crear reunión</button>
          </div>
        )}

        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {reuniones.map(r => {
            const total  = Object.values(r.registros||{}).reduce((a,b)=>a+b.length,0);
            const faltas = Object.values(r.registros||{}).reduce((a,b)=>a+b.filter(m=>!m.asistio).length,0);
            const tipo   = TIPOS_REUNION.find(t=>t.value===r.tipo)||TIPOS_REUNION[0];
            return (
              <div key={r.id} style={s.reunionCard}>
                <button style={s.reunionMain} onClick={()=>{ setActiveReunion(r); setSubview("reunion"); }}>
                  <div style={{...s.reunionTipoDot, background:tipo.color}}>{tipo.icon}</div>
                  <div style={{flex:1}}>
                    <div style={s.reunionNombre}>{r.nombre}</div>
                    <div style={s.reunionFecha}>{r.fecha}</div>
                    <div style={s.badgeRow}>
                      <span style={{...s.chip,background:tipo.color+"22",color:tipo.color}}>{tipo.label}</span>
                      <span style={{...s.chip,background:"#fef3c7",color:"#92400e"}}>{Object.keys(r.registros||{}).length}/{grupos.length} grupos</span>
                      {faltas>0 && <span style={{...s.chip,background:"#fee2e2",color:"#991b1b"}}>{faltas} ausencias</span>}
                    </div>
                  </div>
                  <span style={{color:"#6b7280"}}>→</span>
                </button>
                <button onClick={()=>eliminarReunion(r.id)} style={s.deleteBtn}>🗑</button>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

// ─── CAPTURA GRUPO ────────────────────────────────────────────────────────────
function CapturaGrupo({ reunion, grupo, grupos, setGrupos, onSave, onBack }) {
  const tipoInfo   = TIPOS_REUNION.find(t=>t.value===reunion.tipo)||TIPOS_REUNION[0];
  const existing   = (reunion.registros||{})[grupo.id]||[];
  // miembros filtrados por género de la reunión
  const baseFiltrada = filtrarPorTipo(grupo.miembros||[], reunion.tipo);

  const buildInitial = () => {
    const map = {}; existing.forEach(r=>{ map[r.miembro]=r; });
    const rows = baseFiltrada.map(m => map[m.nombre||m]||{ miembro: m.nombre||m, asistio:true, razon:"" });
    existing.forEach(r=>{ if(!baseFiltrada.find(m=>(m.nombre||m)===r.miembro)) rows.push(r); });
    return rows;
  };

  const [registros,  setRegistros]  = useState(buildInitial);
  const [nuevoTmp,   setNuevoTmp]   = useState("");
  const [editBase,   setEditBase]   = useState(false);
  const [nuevoBase,  setNuevoBase]  = useState("");
  const [nuevoGenero,setNuevoGenero]= useState("H");
  const color = COLORES[grupos.findIndex(g=>g.id===grupo.id)%COLORES.length];

  const toggle   = i => setRegistros(p => p.map((r,j)=>j===i?{...r,asistio:!r.asistio,razon:r.asistio?r.razon:""}:r));
  const setRazon = (i,razon) => setRegistros(p => p.map((r,j)=>j===i?{...r,razon}:r));
  const remTmp   = i => setRegistros(p => p.filter((_,j)=>j!==i));

  function addTmp() {
    if(!nuevoTmp.trim()) return;
    setRegistros(p=>[...p,{miembro:nuevoTmp.trim(),asistio:true,razon:""}]);
    setNuevoTmp("");
  }
  function addBase() {
    if(!nuevoBase.trim()) return;
    const nuevoMiembro = { nombre: nuevoBase.trim(), genero: nuevoGenero };
    const upd = {...grupo, miembros:[...(grupo.miembros||[]), nuevoMiembro]};
    setGrupos(p=>p.map(g=>g.id===grupo.id?upd:g));
    // Solo agregar al registro si coincide con el tipo de reunión
    if (reunion.tipo === "todos" || (reunion.tipo === "hombres" && nuevoGenero === "H") || (reunion.tipo === "mujeres" && nuevoGenero === "M")) {
      setRegistros(p=>[...p,{miembro:nuevoBase.trim(),asistio:true,razon:""}]);
    }
    setNuevoBase("");
  }
  function remBase(nombre) {
    setGrupos(p=>p.map(g=>g.id===grupo.id?{...g,miembros:g.miembros.filter(m=>(m.nombre||m)!==nombre)}:g));
  }

  const presentes = registros.filter(r=>r.asistio).length;
  const faltas    = registros.filter(r=>!r.asistio).length;

  return (
    <div style={s.app}>
      <header style={{...s.header,background:color}}>
        <div style={s.hInner}>
          <button onClick={onBack} style={s.backBtn}>← Volver</button>
          <div style={{textAlign:"center"}}>
            <div style={{color:"#fff",fontWeight:"bold",fontSize:15}}>{grupo.nombre}</div>
            <div style={{color:"rgba(255,255,255,0.75)",fontSize:11}}>{tipoInfo.icon} {reunion.nombre} · {tipoInfo.label}</div>
          </div>
          <div style={{width:60}}/>
        </div>
      </header>
      <main style={s.main}>
        {/* Banner tipo reunión */}
        {reunion.tipo !== "todos" && (
          <div style={{...s.tipoBanner, background: tipoInfo.color+"18", border:`1px solid ${tipoInfo.color}44`, color: tipoInfo.color}}>
            {tipoInfo.icon} Mostrando solo <strong>{reunion.tipo === "hombres" ? "hombres" : "mujeres"}</strong> del grupo
          </div>
        )}

        <div style={s.statsRow}>
          <div style={s.statPill}><span style={{color:"#10b981",fontWeight:"bold",fontSize:22}}>{presentes}</span><span style={s.statLbl}>Presentes</span></div>
          <div style={s.statDivider}/>
          <div style={s.statPill}><span style={{color:"#ef4444",fontWeight:"bold",fontSize:22}}>{faltas}</span><span style={s.statLbl}>Ausentes</span></div>
          <div style={s.statDivider}/>
          <div style={s.statPill}><span style={{color:"#6b7280",fontWeight:"bold",fontSize:22}}>{registros.length}</span><span style={s.statLbl}>Total</span></div>
        </div>

        {registros.length === 0 && (
          <div style={{...s.emptyState, paddingTop:30}}>
            <div style={{fontSize:32,marginBottom:8}}>{tipoInfo.icon}</div>
            <div style={{fontSize:13,color:"#9ca3af"}}>No hay {reunion.tipo === "hombres" ? "hombres" : "mujeres"} en la lista base de este grupo aún.</div>
            <div style={{fontSize:12,color:"#bbb",marginTop:4}}>Agrégalos abajo o usa "Agregar solo para esta reunión".</div>
          </div>
        )}

        <div style={s.formCard}>
          {registros.map((reg,i) => (
            <div key={i} style={{...s.memberRow,borderLeft:`3px solid ${reg.asistio?"#10b981":"#ef4444"}`}}>
              <div style={s.memberTop}>
                <span style={s.memberNombre}>{reg.miembro}</span>
                <div style={{display:"flex",gap:6,alignItems:"center"}}>
                  {!baseFiltrada.find(m=>(m.nombre||m)===reg.miembro) &&
                    <button onClick={()=>remTmp(i)} style={s.iconBtn}>✕</button>}
                  <button onClick={()=>toggle(i)} style={{...s.toggleBtn,
                    background:reg.asistio?"#d1fae5":"#fee2e2",
                    color:reg.asistio?"#065f46":"#991b1b",
                    border:`1px solid ${reg.asistio?"#6ee7b7":"#fca5a5"}`}}>
                    {reg.asistio?"✓ Presente":"✗ Ausente"}
                  </button>
                </div>
              </div>
              {!reg.asistio && (
                <div style={s.razonRow}>
                  <span style={s.razonLbl}>Razón:</span>
                  <div style={s.razonBtns}>
                    {RAZONES.map(r => {
                      const rc  = RAZON_COLOR[r]||{bg:"#f3f4f6",color:"#374151"};
                      const sel = reg.razon===r;
                      return (
                        <button key={r} onClick={()=>setRazon(i,r)} style={{
                          ...s.razonBtn,
                          background: sel ? rc.color : "#f3f4f6",
                          color:      sel ? "#fff"   : "#374151",
                          border:`1px solid ${sel?rc.color:"#e5e7eb"}`,
                          fontWeight: sel?"bold":"normal",
                        }}>{r}</button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Agregar temporal */}
          <div style={{marginTop:12,paddingTop:12,borderTop:"1px dashed #e5e7eb"}}>
            <div style={{fontSize:12,color:"#9ca3af",marginBottom:6}}>Agregar solo para esta reunión:</div>
            <div style={{display:"flex",gap:6}}>
              <input placeholder="Nombre..." value={nuevoTmp} onChange={e=>setNuevoTmp(e.target.value)}
                onKeyDown={e=>e.key==="Enter"&&addTmp()} style={{...s.input,flex:1}}/>
              <button onClick={addTmp} style={s.btnSmall}>+ Agregar</button>
            </div>
          </div>

          {/* Editar lista base */}
          <div style={{marginTop:8}}>
            <button onClick={()=>setEditBase(!editBase)} style={s.linkBtn}>
              {editBase?"▲ Cerrar":"⚙ Editar lista base del grupo"}
            </button>
            {editBase && (
              <div style={{marginTop:8,background:"#f9fafb",borderRadius:8,padding:12}}>
                <div style={{fontSize:12,color:"#6b7280",marginBottom:8}}>Miembros permanentes (con género):</div>
                {(grupo.miembros||[]).map((m,i)=>{
                  const nombre  = m.nombre||m;
                  const genero  = m.genero||"?";
                  const gcol    = genero==="H"?"#1d6fa4":genero==="M"?"#b45086":"#9ca3af";
                  return (
                    <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"5px 0",borderBottom:"1px solid #f3f4f6",fontSize:13,gap:6}}>
                      <span style={{flex:1}}>{nombre}</span>
                      <span style={{...s.chip,background:gcol+"22",color:gcol,border:`1px solid ${gcol}55`}}>{genero==="H"?"♂ H":"♀ M"}</span>
                      <button onClick={()=>remBase(nombre)} style={s.iconBtn}>✕</button>
                    </div>
                  );
                })}
                <div style={{marginTop:10}}>
                  <div style={{fontSize:11,color:"#9ca3af",marginBottom:6}}>Agregar miembro permanente:</div>
                  <div style={{display:"flex",gap:6,alignItems:"center"}}>
                    <input placeholder="Nombre..." value={nuevoBase} onChange={e=>setNuevoBase(e.target.value)}
                      onKeyDown={e=>e.key==="Enter"&&addBase()} style={{...s.input,flex:2}}/>
                    <div style={{display:"flex",gap:4}}>
                      {["H","M"].map(g=>(
                        <button key={g} onClick={()=>setNuevoGenero(g)} style={{
                          ...s.generoBtn,
                          background: nuevoGenero===g ? (g==="H"?"#1d6fa4":"#b45086") : "#f3f4f6",
                          color:      nuevoGenero===g ? "#fff" : "#374151",
                          border:`1px solid ${nuevoGenero===g?(g==="H"?"#1d6fa4":"#b45086"):"#e5e7eb"}`,
                        }}>{g==="H"?"♂ H":"♀ M"}</button>
                      ))}
                    </div>
                    <button onClick={addBase} style={s.btnSmall}>+</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <button onClick={()=>onSave(registros)} style={{...s.btnGold,width:"100%",marginTop:12,padding:"13px",fontSize:15}}>
          💾 Guardar asistencia
        </button>
      </main>
    </div>
  );
}

// ─── MÓDULO ESTUDIOS ──────────────────────────────────────────────────────────
function ModuloEstudios({ semana, grupos, estudiantes, setEstudiantes, onBack }) {
  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({ nombre:"", estudio:ESTUDIOS_BIBLICOS[0], grupo:"", notas:"" });

  function openNew()  { setForm({nombre:"",estudio:ESTUDIOS_BIBLICOS[0],grupo:"",notas:""}); setEditando(null); setShowForm(true); }
  function openEdit(e){ setForm({...e}); setEditando(e.id); setShowForm(true); }
  function guardar()  {
    if(!form.nombre.trim()) return;
    if(editando) setEstudiantes(estudiantes.map(e=>e.id===editando?{...form,id:editando}:e));
    else         setEstudiantes([...estudiantes,{...form,id:Date.now()}]);
    setShowForm(false);
  }
  function eliminar(id){ setEstudiantes(estudiantes.filter(e=>e.id!==id)); }

  const porEstudio = ESTUDIOS_BIBLICOS.map(est=>({
    estudio:est, personas:estudiantes.filter(e=>e.estudio===est)
  })).filter(g=>g.personas.length>0);

  return (
    <div style={s.app}>
      <header style={{...s.header,background:"#064e3b"}}>
        <div style={s.hInner}>
          <button onClick={onBack} style={s.backBtn}>← Inicio</button>
          <div style={{textAlign:"center"}}>
            <div style={{color:"#6ee7b7",fontWeight:"bold",fontSize:15}}>📖 Estudios Bíblicos</div>
            <div style={{color:"rgba(255,255,255,0.6)",fontSize:11}}>{labelSemana(semana)}</div>
          </div>
          <button onClick={openNew} style={{...s.addBtn,background:"#10b981"}}>+ Nuevo</button>
        </div>
      </header>
      <main style={s.main}>
        <div style={s.statsRow}>
          <div style={s.statPill}><span style={{color:"#10b981",fontWeight:"bold",fontSize:22}}>{estudiantes.length}</span><span style={s.statLbl}>Estudiantes</span></div>
          <div style={s.statDivider}/>
          <div style={s.statPill}><span style={{color:"#10b981",fontWeight:"bold",fontSize:22}}>{porEstudio.length}</span><span style={s.statLbl}>Estudios activos</span></div>
        </div>

        {showForm && (
          <div style={s.formCard}>
            <div style={s.formTitle}>{editando?"Editar":"Nuevo estudiante"}</div>
            <label style={s.label}>Nombre</label>
            <input placeholder="Nombre completo..." value={form.nombre} onChange={e=>setForm(p=>({...p,nombre:e.target.value}))}
              style={{...s.input,width:"100%",boxSizing:"border-box",marginBottom:10}}/>
            <label style={s.label}>Estudio bíblico</label>
            <select value={form.estudio} onChange={e=>setForm(p=>({...p,estudio:e.target.value}))}
              style={{...s.input,width:"100%",boxSizing:"border-box",marginBottom:10}}>
              {ESTUDIOS_BIBLICOS.map(e=><option key={e}>{e}</option>)}
            </select>
            <label style={s.label}>Grupo que lo invitó</label>
            <select value={form.grupo} onChange={e=>setForm(p=>({...p,grupo:e.target.value}))}
              style={{...s.input,width:"100%",boxSizing:"border-box",marginBottom:10}}>
              <option value="">— Seleccionar —</option>
              {grupos.map(g=><option key={g.id} value={g.nombre}>{g.nombre}</option>)}
            </select>
            <label style={s.label}>Notas</label>
            <textarea placeholder="Observaciones..." value={form.notas} onChange={e=>setForm(p=>({...p,notas:e.target.value}))}
              style={{...s.textarea,width:"100%",boxSizing:"border-box",marginBottom:12}} rows={2}/>
            <div style={{display:"flex",gap:8}}>
              <button onClick={guardar} style={s.btnGreen}>💾 Guardar</button>
              <button onClick={()=>setShowForm(false)} style={s.btnGray}>Cancelar</button>
            </div>
          </div>
        )}

        {estudiantes.length===0 && !showForm && (
          <div style={s.emptyState}>
            <div style={{fontSize:44,marginBottom:10}}>📖</div>
            <div style={{fontWeight:"bold",fontSize:15,marginBottom:6}}>Sin estudiantes registrados</div>
            <button onClick={openNew} style={s.btnGreen}>+ Agregar estudiante</button>
          </div>
        )}

        {porEstudio.map(({estudio,personas})=>(
          <div key={estudio} style={s.estudioSection}>
            <div style={s.estudioHeader}>
              <span style={s.estudioNombre}>{estudio}</span>
              <span style={s.estudioBadge}>{personas.length}</span>
            </div>
            {personas.map(p=>(
              <div key={p.id} style={s.estudianteCard}>
                <div style={s.estAvatar}>{p.nombre[0]}</div>
                <div style={{flex:1}}>
                  <div style={s.estNombre}>{p.nombre}</div>
                  {p.grupo && <div style={s.estGrupo}>Invitado por: {p.grupo}</div>}
                  {p.notas && <div style={s.estNotas}>{p.notas}</div>}
                </div>
                <div style={{display:"flex",gap:4}}>
                  <button onClick={()=>openEdit(p)} style={s.iconBtn}>✏</button>
                  <button onClick={()=>eliminar(p.id)} style={{...s.iconBtn,color:"#ef4444"}}>🗑</button>
                </div>
              </div>
            ))}
          </div>
        ))}
      </main>
    </div>
  );
}

// ─── MÓDULO ANALÍTICA ─────────────────────────────────────────────────────────
function ModuloAnalitica({ grupos, reuniones, estudiantes, onBack }) {
  const [tab, setTab] = useState("asistencia");

  const stats = useMemo(() => {
    const semanas = Object.keys(reuniones).sort();
    const ausenciasPorPersona = {};
    const asistenciaPorGrupo  = {};
    const razonesCont         = {};
    const asistenciaSemanal   = {};
    const grupoProblemas      = {};

    semanas.forEach(sem => {
      const reus = reuniones[sem]||[];
      let semPres = 0, semAus = 0;
      reus.forEach(reu => {
        grupos.forEach(g => {
          const regs = (reu.registros||{})[g.id]||[];
          if(!asistenciaPorGrupo[g.id]) asistenciaPorGrupo[g.id]={presentes:0,ausentes:0,reuniones:0};
          if(regs.length>0) asistenciaPorGrupo[g.id].reuniones++;
          regs.forEach(m => {
            if(m.asistio) { asistenciaPorGrupo[g.id].presentes++; semPres++; }
            else {
              asistenciaPorGrupo[g.id].ausentes++; semAus++;
              const key = `${m.miembro}||${g.nombre}`;
              if(!ausenciasPorPersona[key]) ausenciasPorPersona[key]={count:0,razones:[],semanas:[],grupo:g.nombre};
              ausenciasPorPersona[key].count++;
              if(m.razon) ausenciasPorPersona[key].razones.push(m.razon);
              ausenciasPorPersona[key].semanas.push(sem);
              if(m.razon) razonesCont[m.razon]=(razonesCont[m.razon]||0)+1;
              const peso = ["Falta de convicción","Débil espiritualmente","Sin aviso"].includes(m.razon) ? 2 : 1;
              grupoProblemas[g.id]=(grupoProblemas[g.id]||0)+peso;
            }
          });
        });
      });
      if(semPres+semAus>0) asistenciaSemanal[sem]={presentes:semPres,ausentes:semAus};
    });

    const reincidentes = Object.entries(ausenciasPorPersona)
      .filter(([,v])=>v.count>1)
      .sort((a,b)=>b[1].count-a[1].count)
      .map(([k,v])=>({ nombre:k.split("||")[0], grupo:v.grupo, count:v.count, razones:v.razones, semanas:v.semanas }));

    const rankingGrupos = grupos.map(g => ({
      ...g,
      score:    grupoProblemas[g.id]||0,
      presentes:(asistenciaPorGrupo[g.id]||{}).presentes||0,
      ausentes: (asistenciaPorGrupo[g.id]||{}).ausentes||0,
      reuniones:(asistenciaPorGrupo[g.id]||{}).reuniones||0,
    })).sort((a,b)=>b.score-a.score);

    const todosEstudiantes = Object.values(estudiantes).flat();
    const estudiosCount = {};
    ESTUDIOS_BIBLICOS.forEach(e=>{ estudiosCount[e]=0; });
    todosEstudiantes.forEach(e=>{ estudiosCount[e.estudio]=(estudiosCount[e.estudio]||0)+1; });

    const estPorGrupo = {};
    grupos.forEach(g=>{ estPorGrupo[g.nombre]=0; });
    todosEstudiantes.forEach(e=>{ if(e.grupo) estPorGrupo[e.grupo]=(estPorGrupo[e.grupo]||0)+1; });

    const tendencia = semanas.map(sem => ({
      sem, label:labelSemana(sem).slice(0,6),
      presentes:(asistenciaSemanal[sem]||{}).presentes||0,
      ausentes: (asistenciaSemanal[sem]||{}).ausentes||0,
    })).filter(t=>t.presentes+t.ausentes>0);

    return { reincidentes, rankingGrupos, razonesCont, estudiosCount, estPorGrupo, tendencia, semanas };
  }, [grupos, reuniones, estudiantes]);

  const tabs = [
    { id:"asistencia",   icon:"📊", label:"Asistencia" },
    { id:"reincidentes", icon:"⚠",  label:"Reincidentes" },
    { id:"grupos",       icon:"🏆", label:"Grupos" },
    { id:"estudios",     icon:"📖", label:"Estudios" },
  ];

  return (
    <div style={s.app}>
      <header style={{...s.header,background:"#1e1b4b"}}>
        <div style={s.hInner}>
          <button onClick={onBack} style={s.backBtn}>← Inicio</button>
          <div style={{textAlign:"center"}}>
            <div style={{color:"#a5b4fc",fontWeight:"bold",fontSize:15}}>📊 Analítica</div>
            <div style={{color:"rgba(255,255,255,0.5)",fontSize:11}}>Todas las semanas</div>
          </div>
          <div style={{width:60}}/>
        </div>
      </header>
      <div style={s.tabBar}>
        {tabs.map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id)} style={{...s.tabBtn,
            borderBottom:`2px solid ${tab===t.id?"#6366f1":"transparent"}`,
            color:tab===t.id?"#6366f1":"#6b7280",
            fontWeight:tab===t.id?"bold":"normal"}}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>
      <main style={s.main}>
        {tab==="asistencia"   && <TabAsistencia   stats={stats}/>}
        {tab==="reincidentes" && <TabReincidentes stats={stats}/>}
        {tab==="grupos"       && <TabGrupos       stats={stats} grupos={grupos}/>}
        {tab==="estudios"     && <TabEstudios     stats={stats}/>}
      </main>
    </div>
  );
}

function TabAsistencia({ stats }) {
  const { tendencia, razonesCont } = stats;
  const totalPres = tendencia.reduce((a,t)=>a+t.presentes,0);
  const totalAus  = tendencia.reduce((a,t)=>a+t.ausentes,0);
  const pct       = totalPres+totalAus>0 ? Math.round(totalPres/(totalPres+totalAus)*100) : 0;
  const maxVal    = Math.max(...tendencia.map(t=>t.presentes+t.ausentes),1);
  const razonesOrden = Object.entries(razonesCont).sort((a,b)=>b[1]-a[1]);
  const totalRaz  = Object.values(razonesCont).reduce((a,b)=>a+b,0)||1;

  return (
    <div>
      <div style={s.statsRow}>
        <div style={s.statPill}><span style={{color:"#10b981",fontWeight:"bold",fontSize:24}}>{pct}%</span><span style={s.statLbl}>Asistencia global</span></div>
        <div style={s.statDivider}/>
        <div style={s.statPill}><span style={{color:"#10b981",fontWeight:"bold",fontSize:24}}>{totalPres}</span><span style={s.statLbl}>Presentes</span></div>
        <div style={s.statDivider}/>
        <div style={s.statPill}><span style={{color:"#ef4444",fontWeight:"bold",fontSize:24}}>{totalAus}</span><span style={s.statLbl}>Ausentes</span></div>
      </div>
      {tendencia.length===0 && <EmptyAnalytics text="Aún no hay datos de asistencia registrados"/>}
      {tendencia.length>0 && (
        <div style={s.chartCard}>
          <div style={s.chartTitle}>Asistencia por semana</div>
          <div style={s.barChart}>
            {tendencia.map((t,i)=>{
              const pPct = Math.round(t.presentes/maxVal*100);
              const aPct = Math.round(t.ausentes/maxVal*100);
              return (
                <div key={i} style={s.barGroup}>
                  <div style={{display:"flex",gap:2,alignItems:"flex-end",height:90}}>
                    <div style={{...s.bar,height:`${pPct}%`,background:"#10b981",minHeight:4}}/>
                    <div style={{...s.bar,height:`${aPct}%`,background:"#ef4444",minHeight:t.ausentes>0?4:0}}/>
                  </div>
                  <div style={s.barLabel}>{t.label}</div>
                  <div style={{fontSize:9,color:"#9ca3af"}}>{t.presentes+t.ausentes}</div>
                </div>
              );
            })}
          </div>
          <div style={s.legend}>
            <span style={s.legendDot("#10b981")}/><span style={{fontSize:11,color:"#6b7280"}}>Presentes</span>
            <span style={s.legendDot("#ef4444")}/><span style={{fontSize:11,color:"#6b7280"}}>Ausentes</span>
          </div>
        </div>
      )}
      {razonesOrden.length>0 && (
        <div style={s.chartCard}>
          <div style={s.chartTitle}>Razones de ausencia</div>
          {razonesOrden.map(([razon,cnt])=>{
            const pct = Math.round(cnt/totalRaz*100);
            const rc  = RAZON_COLOR[razon]||{bg:"#f3f4f6",color:"#374151"};
            return (
              <div key={razon} style={{marginBottom:10}}>
                <div style={{display:"flex",justifyContent:"space-between",fontSize:13,marginBottom:3}}>
                  <span style={{fontWeight:"bold"}}>{razon}</span>
                  <span style={{color:"#6b7280"}}>{cnt} ({pct}%)</span>
                </div>
                <div style={{height:8,background:"#f3f4f6",borderRadius:4,overflow:"hidden"}}>
                  <div style={{height:"100%",width:`${pct}%`,background:rc.color,borderRadius:4}}/>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TabReincidentes({ stats }) {
  const { reincidentes } = stats;
  if(reincidentes.length===0) return <EmptyAnalytics text="¡Bien! No hay personas con ausencias repetidas aún"/>;
  const maxCount = reincidentes[0].count;
  const alertas  = reincidentes.filter(r=>r.razones.some(rz=>["Falta de convicción","Débil espiritualmente"].includes(rz)));

  return (
    <div>
      {alertas.length>0 && (
        <div style={{...s.resumenBox,borderColor:"#fca5a5",marginBottom:14,background:"#fff5f5"}}>
          <div style={{...s.resumenTitle,color:"#dc2626"}}>🚨 Atención espiritual urgente</div>
          {alertas.map((r,i)=>(
            <div key={i} style={s.faltaRow}>
              <span style={s.faltaNombre}>{r.nombre}</span>
              <span style={{...s.chip,background:"#fdf2f8",color:"#9d174d"}}>{r.grupo}</span>
              <span style={{...s.chip,background:"#fee2e2",color:"#991b1b"}}>{r.count} ausencias</span>
            </div>
          ))}
        </div>
      )}
      <div style={s.chartCard}>
        <div style={s.chartTitle}>Personas con más ausencias</div>
        {reincidentes.slice(0,15).map((r,i)=>{
          const pct     = Math.round(r.count/maxCount*100);
          const tieneEsp = r.razones.some(rz=>["Falta de convicción","Débil espiritualmente"].includes(rz));
          return (
            <div key={i} style={{marginBottom:12}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:13,marginBottom:3}}>
                <div style={{display:"flex",alignItems:"center",gap:6}}>
                  {tieneEsp && <span>🔴</span>}
                  <span style={{fontWeight:"bold"}}>{r.nombre}</span>
                  <span style={{...s.chip,background:"#f3f4f6",color:"#6b7280",fontSize:10}}>{r.grupo}</span>
                </div>
                <span style={{color:"#ef4444",fontWeight:"bold"}}>{r.count}✗</span>
              </div>
              <div style={{height:6,background:"#f3f4f6",borderRadius:3,overflow:"hidden"}}>
                <div style={{height:"100%",width:`${pct}%`,background:tieneEsp?"#ec4899":"#f59e0b",borderRadius:3}}/>
              </div>
              {r.razones.length>0 && (
                <div style={{display:"flex",flexWrap:"wrap",gap:3,marginTop:4}}>
                  {[...new Set(r.razones)].map((rz,j)=>{
                    const rc=RAZON_COLOR[rz]||{bg:"#f3f4f6",color:"#374151"};
                    return <span key={j} style={{...s.chip,...rc,fontSize:10}}>{rz}</span>;
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TabGrupos({ stats, grupos }) {
  const { rankingGrupos } = stats;
  const conDatos = rankingGrupos.filter(g=>g.presentes+g.ausentes>0);
  if(conDatos.length===0) return <EmptyAnalytics text="Aún no hay datos suficientes por grupo"/>;
  const maxScore = Math.max(...rankingGrupos.map(g=>g.score),1);

  return (
    <div>
      <div style={s.chartCard}>
        <div style={s.chartTitle}>Salud de los grupos</div>
        {rankingGrupos.map((g,i)=>{
          const color  = COLORES[grupos.findIndex(x=>x.id===g.id)%COLORES.length];
          const pct    = Math.round(g.score/maxScore*100);
          const total  = g.presentes+g.ausentes;
          const pctAs  = total>0 ? Math.round(g.presentes/total*100) : 0;
          return (
            <div key={g.id} style={{marginBottom:14}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:13,marginBottom:4}}>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <div style={{width:10,height:10,borderRadius:"50%",background:color}}/>
                  <span style={{fontWeight:"bold"}}>{g.nombre}</span>
                </div>
                <div style={{display:"flex",gap:6}}>
                  <span style={{...s.chip,background:"#d1fae5",color:"#065f46"}}>{pctAs}% asist.</span>
                  {g.ausentes>0 && <span style={{...s.chip,background:"#fee2e2",color:"#991b1b"}}>{g.ausentes} aus.</span>}
                </div>
              </div>
              <div style={{height:7,background:"#f3f4f6",borderRadius:4,overflow:"hidden"}}>
                <div style={{height:"100%",width:`${pct}%`,background:color,borderRadius:4,opacity:0.85}}/>
              </div>
              <div style={{fontSize:10,color:"#9ca3af",marginTop:2}}>Score: {g.score} · {g.reuniones} reuniones</div>
            </div>
          );
        })}
      </div>
      <div style={s.chartCard}>
        <div style={s.chartTitle}>Presentes vs Ausentes</div>
        <div style={s.barChart}>
          {rankingGrupos.filter(g=>g.presentes+g.ausentes>0).map((g)=>{
            const color = COLORES[grupos.findIndex(x=>x.id===g.id)%COLORES.length];
            const maxV  = Math.max(...rankingGrupos.map(x=>x.presentes+x.ausentes),1);
            const pPct  = Math.round(g.presentes/maxV*100);
            const aPct  = Math.round(g.ausentes/maxV*100);
            return (
              <div key={g.id} style={s.barGroup}>
                <div style={{display:"flex",gap:2,alignItems:"flex-end",height:80}}>
                  <div style={{...s.bar,height:`${pPct}%`,background:color,minHeight:4,opacity:0.9}}/>
                  <div style={{...s.bar,height:`${aPct}%`,background:"#ef4444",minHeight:g.ausentes>0?4:0,opacity:0.8}}/>
                </div>
                <div style={{...s.barLabel,color}}>{g.nombre.slice(0,5)}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function TabEstudios({ stats }) {
  const { estudiosCount, estPorGrupo } = stats;
  const total    = Object.values(estudiosCount).reduce((a,b)=>a+b,0);
  const maxEst   = Math.max(...Object.values(estudiosCount),1);
  const maxGrupo = Math.max(...Object.values(estPorGrupo),1);
  if(total===0) return <EmptyAnalytics text="Aún no hay estudiantes bíblicos registrados"/>;

  return (
    <div>
      <div style={s.statsRow}>
        <div style={s.statPill}><span style={{color:"#10b981",fontWeight:"bold",fontSize:24}}>{total}</span><span style={s.statLbl}>Total estudiantes</span></div>
        <div style={s.statDivider}/>
        <div style={s.statPill}><span style={{color:"#10b981",fontWeight:"bold",fontSize:24}}>{Object.values(estudiosCount).filter(v=>v>0).length}</span><span style={s.statLbl}>Estudios en curso</span></div>
      </div>
      <div style={s.chartCard}>
        <div style={s.chartTitle}>Distribución por estudio bíblico</div>
        {ESTUDIOS_BIBLICOS.map((est,i)=>{
          const cnt   = estudiosCount[est]||0;
          const pct   = Math.round(cnt/maxEst*100);
          const color = COLORES[i%COLORES.length];
          return (
            <div key={est} style={{marginBottom:10}}>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:13,marginBottom:3}}>
                <span style={{fontWeight:"bold"}}>{est}</span>
                <span style={{color:cnt>0?color:"#9ca3af",fontWeight:"bold"}}>{cnt}</span>
              </div>
              <div style={{height:8,background:"#f3f4f6",borderRadius:4,overflow:"hidden"}}>
                <div style={{height:"100%",width:`${pct}%`,background:color,borderRadius:4}}/>
              </div>
            </div>
          );
        })}
      </div>
      <div style={s.chartCard}>
        <div style={s.chartTitle}>Estudiantes por grupo</div>
        <div style={s.barChart}>
          {Object.entries(estPorGrupo).map(([nombre,cnt],i)=>{
            const pct   = Math.round(cnt/maxGrupo*100);
            const color = COLORES[i%COLORES.length];
            return (
              <div key={nombre} style={s.barGroup}>
                <div style={{display:"flex",alignItems:"flex-end",height:80}}>
                  <div style={{...s.bar,height:`${pct}%`,background:color,minHeight:cnt>0?8:0}}/>
                </div>
                <div style={{...s.barLabel,color}}>{nombre.slice(0,5)}</div>
                <div style={{fontSize:10,color:"#9ca3af"}}>{cnt}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function EmptyAnalytics({ text }) {
  return (
    <div style={{...s.emptyState,paddingTop:60}}>
      <div style={{fontSize:40,marginBottom:10}}>📊</div>
      <div style={{color:"#6b7280",fontSize:14}}>{text}</div>
    </div>
  );
}

// ─── ESTILOS ──────────────────────────────────────────────────────────────────
const s = {
  app:         { minHeight:"100vh", background:"#f5f4f0", fontFamily:"'Palatino Linotype','Book Antiqua',Palatino,serif", color:"#1c1917" },
  header:      { background:"#1c1917", position:"sticky", top:0, zIndex:100, boxShadow:"0 2px 12px rgba(0,0,0,0.3)" },
  hInner:      { maxWidth:860, margin:"0 auto", padding:"11px 16px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:10 },
  brand:       { display:"flex", alignItems:"center", gap:10 },
  brandIcon:   { fontSize:24, color:"#f59e0b" },
  brandName:   { color:"#fff", fontWeight:"bold", fontSize:17 },
  brandSub:    { color:"#78716c", fontSize:11 },
  weekInput:   { background:"#292524", border:"1px solid #44403c", color:"#fff", borderRadius:6, padding:"5px 8px", fontSize:12 },
  main:        { maxWidth:860, margin:"0 auto", padding:"16px 14px" },
  weekBanner:  { textAlign:"center", fontSize:13, color:"#78716c", marginBottom:14, fontStyle:"italic" },
  statsRow:    { display:"flex", alignItems:"center", justifyContent:"center", background:"#fff", borderRadius:12, padding:"12px 20px", marginBottom:14, boxShadow:"0 1px 6px rgba(0,0,0,0.07)" },
  statPill:    { flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:2 },
  statLbl:     { fontSize:10, color:"#78716c" },
  statDivider: { width:1, height:36, background:"#e7e5e4", margin:"0 8px" },
  modulesGrid: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:14 },
  moduleCard:  { background:"#fff", border:"2px solid", borderRadius:14, padding:"16px 14px", cursor:"pointer", textAlign:"left", boxShadow:"0 2px 8px rgba(0,0,0,0.06)", display:"flex", flexDirection:"column", gap:5 },
  moduleIcon:  { width:38, height:38, borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, marginBottom:2 },
  moduleName:  { fontWeight:"bold", fontSize:14, color:"#1c1917" },
  moduleDesc:  { fontSize:11, color:"#78716c", lineHeight:1.5 },
  moduleAction:{ fontSize:12, fontWeight:"bold", marginTop:2 },
  resumenBox:  { background:"#fff", borderRadius:10, padding:"12px 14px", marginBottom:10, boxShadow:"0 1px 4px rgba(0,0,0,0.06)", border:"1px solid #e7e5e4" },
  resumenTitle:{ fontWeight:"bold", fontSize:13, color:"#44403c", marginBottom:8 },
  resumenRow:  { display:"flex", alignItems:"center", gap:6, padding:"4px 0", borderBottom:"1px solid #f5f5f4", fontSize:12, flexWrap:"wrap" },
  resumenNombre:{ fontWeight:"bold", flex:1, minWidth:80 },
  resumenFecha: { color:"#9ca3af", fontSize:10 },
  backBtn:     { background:"none", border:"none", color:"rgba(255,255,255,0.7)", cursor:"pointer", fontSize:13, padding:0 },
  addBtn:      { background:"#f59e0b", color:"#1c1917", border:"none", padding:"6px 12px", borderRadius:7, cursor:"pointer", fontWeight:"bold", fontSize:12 },
  tipoBanner:  { borderRadius:8, padding:"8px 12px", marginBottom:12, fontSize:12, textAlign:"center" },
  tipoGrid:    { display:"flex", gap:8, marginBottom:12 },
  tipoBtn:     { flex:1, padding:"10px 6px", borderRadius:10, cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:4, fontFamily:"inherit" },
  reunionCard: { background:"#fff", borderRadius:10, boxShadow:"0 1px 4px rgba(0,0,0,0.07)", display:"flex", overflow:"hidden" },
  reunionMain: { flex:1, display:"flex", alignItems:"center", gap:12, padding:"12px 14px", background:"none", border:"none", cursor:"pointer", textAlign:"left" },
  reunionTipoDot:{ width:36, height:36, borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, color:"#fff", flexShrink:0 },
  reunionNombre:{ fontWeight:"bold", fontSize:14 },
  reunionFecha: { fontSize:11, color:"#9ca3af", marginBottom:3 },
  deleteBtn:   { background:"#fff7f7", border:"none", borderLeft:"1px solid #fee2e2", padding:"0 14px", cursor:"pointer", fontSize:16, color:"#ef4444" },
  gruposGrid:  { display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 },
  grupoCard:   { background:"#fff", borderRadius:10, padding:"12px 10px", display:"flex", alignItems:"flex-start", gap:8, cursor:"pointer", border:"none", boxShadow:"0 1px 4px rgba(0,0,0,0.07)", textAlign:"left" },
  grupoAvatar: { width:34, height:34, borderRadius:"50%", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:"bold", fontSize:14, flexShrink:0 },
  grupoNombre: { fontWeight:"bold", fontSize:13, marginBottom:4 },
  badgeRow:    { display:"flex", flexWrap:"wrap", gap:4 },
  chip:        { fontSize:10, padding:"2px 7px", borderRadius:10, fontWeight:"bold" },
  memberRow:   { padding:"10px 10px 10px 12px", marginBottom:8, background:"#f9fafb", borderRadius:8 },
  memberTop:   { display:"flex", justifyContent:"space-between", alignItems:"center", gap:8 },
  memberNombre:{ fontWeight:"bold", fontSize:14, flex:1 },
  toggleBtn:   { padding:"5px 12px", borderRadius:20, fontWeight:"bold", fontSize:12, cursor:"pointer", whiteSpace:"nowrap" },
  razonRow:    { marginTop:8 },
  razonLbl:    { fontSize:11, color:"#6b7280", marginBottom:5, display:"block" },
  razonBtns:   { display:"flex", flexWrap:"wrap", gap:5 },
  razonBtn:    { padding:"3px 10px", borderRadius:20, fontSize:11, cursor:"pointer" },
  iconBtn:     { background:"none", border:"none", cursor:"pointer", fontSize:13, color:"#6b7280", padding:"2px 4px" },
  generoBtn:   { padding:"5px 10px", borderRadius:8, cursor:"pointer", fontWeight:"bold", fontSize:12, fontFamily:"inherit" },
  faltaRow:    { display:"flex", alignItems:"center", gap:6, padding:"3px 0", fontSize:12, flexWrap:"wrap" },
  faltaNombre: { fontWeight:"bold" },
  formCard:    { background:"#fff", borderRadius:12, padding:"16px 16px", marginBottom:14, boxShadow:"0 2px 8px rgba(0,0,0,0.08)" },
  formTitle:   { fontWeight:"bold", fontSize:15, marginBottom:14 },
  label:       { display:"block", fontSize:12, color:"#6b7280", marginBottom:4, fontWeight:"bold" },
  input:       { padding:"8px 10px", borderRadius:7, border:"1px solid #d1d5db", fontSize:14, fontFamily:"inherit", outline:"none" },
  textarea:    { padding:"8px 10px", borderRadius:7, border:"1px solid #d1d5db", fontSize:14, fontFamily:"inherit", outline:"none", resize:"vertical" },
  btnGold:     { background:"#f59e0b", color:"#1c1917", border:"none", padding:"9px 16px", borderRadius:8, cursor:"pointer", fontWeight:"bold", fontSize:14, fontFamily:"inherit" },
  btnGreen:    { background:"#10b981", color:"#fff", border:"none", padding:"9px 16px", borderRadius:8, cursor:"pointer", fontWeight:"bold", fontSize:14, fontFamily:"inherit" },
  btnGray:     { background:"#e5e7eb", color:"#374151", border:"none", padding:"9px 16px", borderRadius:8, cursor:"pointer", fontSize:14, fontFamily:"inherit" },
  btnSmall:    { background:"#1c1917", color:"#f59e0b", border:"none", padding:"7px 12px", borderRadius:7, cursor:"pointer", fontSize:13, fontWeight:"bold", fontFamily:"inherit", whiteSpace:"nowrap" },
  linkBtn:     { background:"none", border:"none", color:"#6b7280", fontSize:12, cursor:"pointer", padding:0, textDecoration:"underline" },
  emptyState:  { textAlign:"center", padding:"40px 20px", color:"#9ca3af" },
  tabBar:      { display:"flex", background:"#fff", borderBottom:"1px solid #e7e5e4", overflowX:"auto" },
  tabBtn:      { flex:1, padding:"11px 6px", background:"none", border:"none", cursor:"pointer", fontSize:12, whiteSpace:"nowrap", fontFamily:"inherit" },
  estudioSection:{ marginBottom:16 },
  estudioHeader: { display:"flex", alignItems:"center", justifyContent:"space-between", padding:"6px 0", borderBottom:"2px solid #d1fae5", marginBottom:8 },
  estudioNombre: { fontWeight:"bold", fontSize:14, color:"#065f46" },
  estudioBadge:  { background:"#d1fae5", color:"#065f46", padding:"2px 10px", borderRadius:10, fontWeight:"bold", fontSize:12 },
  estudianteCard:{ background:"#fff", borderRadius:10, padding:"10px 12px", marginBottom:6, display:"flex", alignItems:"flex-start", gap:10, boxShadow:"0 1px 3px rgba(0,0,0,0.06)" },
  estAvatar:     { width:32, height:32, borderRadius:"50%", background:"#d1fae5", color:"#065f46", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:"bold", fontSize:14, flexShrink:0 },
  estNombre:     { fontWeight:"bold", fontSize:14 },
  estGrupo:      { fontSize:11, color:"#6b7280", marginTop:2 },
  estNotas:      { fontSize:11, color:"#9ca3af", marginTop:3, fontStyle:"italic" },
  chartCard:     { background:"#fff", borderRadius:12, padding:"16px 14px", marginBottom:14, boxShadow:"0 1px 6px rgba(0,0,0,0.07)" },
  chartTitle:    { fontWeight:"bold", fontSize:14, marginBottom:14, color:"#1c1917" },
  barChart:      { display:"flex", alignItems:"flex-end", gap:6, overflowX:"auto", paddingBottom:4 },
  barGroup:      { display:"flex", flexDirection:"column", alignItems:"center", gap:2, minWidth:44 },
  bar:           { width:16, borderRadius:"3px 3px 0 0" },
  barLabel:      { fontSize:10, color:"#6b7280", textAlign:"center", maxWidth:50, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" },
  legend:        { display:"flex", alignItems:"center", gap:8, marginTop:10, justifyContent:"center" },
  legendDot:     color => ({ width:10, height:10, borderRadius:"50%", background:color, display:"inline-block", marginRight:3 }),
};
