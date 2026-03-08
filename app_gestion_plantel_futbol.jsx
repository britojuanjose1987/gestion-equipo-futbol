import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

// ==============================
// SUPABASE
// ==============================

const supabaseUrl = "https://fzqacxcfipzqydodzwol.supabase.co";
const supabaseKey = "sb_publishable_QA9Qxp7AtvgjTKIlzNnaMQ_sE6Sp4Ak";

const supabase = createClient(supabaseUrl, supabaseKey);

// ==============================
// TYPES
// ==============================

type Posicion = "ARQ" | "DEF" | "MED" | "DEL";

interface Player {
  id: number;
  nombre: string;
  posicion: Posicion;
}

interface Match {
  id: number;
  torneo: string;
  anio: number;
  rival: string;
  local: boolean;
  golesFavor: number;
  golesContra: number;
  llegadasFavor: number;
  llegadasContra: number;
  penalesFavor: number;
  penalesContra: number;
  cerrado: boolean;
}

interface Training {
  id: number;
  fecha: string;
}

interface Lesion {
  id: number;
  jugadorId: number;
  tipo: string;
  fecha: string;
  causa: string;
  recuperacionEstimada: number;
  recuperacionReal?: number;
}

// ==============================
// APP 3.0
// ==============================

export default function App() {

  const [tab, setTab] = useState<"dashboard"|"players"|"matches"|"trainings"|"lesiones">("dashboard");

  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [lesiones, setLesiones] = useState<Lesion[]>([]);

  const [nuevoJugador, setNuevoJugador] = useState("");
  const [nuevaPosicion, setNuevaPosicion] = useState<Posicion>("MED");

  // ==============================
  // LOAD DATA
  // ==============================

  const cargarJugadores = async () => {
    const { data } = await supabase.from("players").select("*").order("nombre");
    if (data) setPlayers(data);
  };

  const cargarPartidos = async () => {
    const { data } = await supabase.from("matches").select("*").order("id", { ascending:false });
    if (data) setMatches(data);
  };

  const cargarEntrenamientos = async () => {
    const { data } = await supabase.from("trainings").select("*").order("fecha", { ascending:false });
    if (data) setTrainings(data);
  };

  const cargarLesiones = async () => {
    const { data } = await supabase.from("injuries").select("*");
    if (data) setLesiones(data);
  };

  useEffect(()=>{
    cargarJugadores();
    cargarPartidos();
    cargarEntrenamientos();
    cargarLesiones();
  },[]);

  // ==============================
  // DASHBOARD STATS
  // ==============================

  const stats = useMemo(()=>{

    const jugados = matches.filter(m=>m.cerrado).length;

    const gf = matches.reduce((a,m)=>a+m.golesFavor,0);
    const gc = matches.reduce((a,m)=>a+m.golesContra,0);

    const ganados = matches.filter(m=>m.golesFavor>m.golesContra).length;

    const perdidos = matches.filter(m=>m.golesContra>m.golesFavor).length;

    const empatados = matches.filter(m=>m.golesFavor===m.golesContra).length;

    return {
      jugados,
      gf,
      gc,
      ganados,
      perdidos,
      empatados
    }

  },[matches]);

  // ==============================
  // PLAYERS
  // ==============================

  const agregarJugador = async () => {

    if (!nuevoJugador.trim()) return;

    const { data } = await supabase
      .from("players")
      .insert([{ nombre:nuevoJugador, posicion:nuevaPosicion }])
      .select();

    if (data) setPlayers([...players, data[0]]);

    setNuevoJugador("");
  };

  // ==============================
  // MATCHES
  // ==============================

  const crearPartido = async () => {

    const nuevo = {
      torneo:"",
      anio:new Date().getFullYear(),
      rival:"",
      local:true,
      golesFavor:0,
      golesContra:0,
      llegadasFavor:0,
      llegadasContra:0,
      penalesFavor:0,
      penalesContra:0,
      cerrado:false
    };

    const { data } = await supabase
      .from("matches")
      .insert([nuevo])
      .select();

    if(data) setMatches([...matches,data[0]]);

  };

  const actualizarPartido = async (id:number,campo:keyof Match,valor:any) => {

    const { data } = await supabase
      .from("matches")
      .update({ [campo]:valor })
      .eq("id",id)
      .select();

    if(data){
      setMatches(matches.map(m=>m.id===id ? data[0] : m));
    }

  };

  // ==============================
  // TRAININGS
  // ==============================

  const crearEntrenamiento = async () => {

    const fecha = new Date().toISOString();

    const { data } = await supabase
      .from("trainings")
      .insert([{fecha}])
      .select();

    if(data) setTrainings([...trainings,data[0]]);

  };

  // ==============================
  // LESIONES
  // ==============================

  const crearLesion = async (jugadorId:number) => {

    const nueva = {
      jugadorId,
      tipo:"",
      fecha:new Date().toISOString(),
      causa:"",
      recuperacionEstimada:0
    };

    const { data } = await supabase
      .from("injuries")
      .insert([nueva])
      .select();

    if(data) setLesiones([...lesiones,data[0]]);

  };

  // ==============================
  // UI
  // ==============================

  return (

    <div style={{padding:20,fontFamily:"sans-serif"}}>

      <h1>Software Gestión Equipo 3.0</h1>

      <div style={{display:"flex",gap:10,marginBottom:20}}>

        <button onClick={()=>setTab("dashboard")}>Dashboard</button>
        <button onClick={()=>setTab("players")}>Plantel</button>
        <button onClick={()=>setTab("matches")}>Partidos</button>
        <button onClick={()=>setTab("trainings")}>Entrenamientos</button>
        <button onClick={()=>setTab("lesiones")}>Lesiones</button>

      </div>

      {tab==="dashboard" && (

        <div>

          <h2>Resumen del Equipo</h2>

          <p>Jugadores: {players.length}</p>
          <p>Partidos jugados: {stats.jugados}</p>
          <p>Ganados: {stats.ganados}</p>
          <p>Empatados: {stats.empatados}</p>
          <p>Perdidos: {stats.perdidos}</p>
          <p>Goles a favor: {stats.gf}</p>
          <p>Goles en contra: {stats.gc}</p>

        </div>

      )}

      {tab==="players" && (

        <div>

          <h2>Plantel</h2>

          <input
            value={nuevoJugador}
            onChange={(e)=>setNuevoJugador(e.target.value)}
            placeholder="Nombre jugador"
          />

          <select
            value={nuevaPosicion}
            onChange={(e)=>setNuevaPosicion(e.target.value as Posicion)}
          >
            <option value="ARQ">ARQ</option>
            <option value="DEF">DEF</option>
            <option value="MED">MED</option>
            <option value="DEL">DEL</option>
          </select>

          <button onClick={agregarJugador}>Agregar</button>

          <ul>
            {players.map(p => (
              <li key={p.id}>{p.nombre} - {p.posicion}</li>
            ))}
          </ul>

        </div>

      )}

      {tab==="matches" && (

        <div>

          <h2>Partidos</h2>

          <button onClick={crearPartido}>Crear partido</button>

          {matches.map(m => (

            <div key={m.id} style={{border:"1px solid #ccc",padding:10,marginTop:10}}>

              <div>
                <label>Torneo </label>
                <input
                  value={m.torneo || ""}
                  onChange={(e)=>actualizarPartido(m.id,"torneo",e.target.value)}
                />
              </div>

              <div>
                <label>Año </label>
                <input
                  type="number"
                  value={m.anio}
                  onChange={(e)=>actualizarPartido(m.id,"anio",Number(e.target.value))}
                />
              </div>

              <div>
                <label>Rival </label>
                <input
                  value={m.rival || ""}
                  onChange={(e)=>actualizarPartido(m.id,"rival",e.target.value)}
                />
              </div>

              <div>
                <label>Condición </label>
                <select
                  value={m.local ? "Local" : "Visitante"}
                  onChange={(e)=>actualizarPartido(m.id,"local",e.target.value === "Local")}
                >
                  <option value="Local">Local</option>
                  <option value="Visitante">Visitante</option>
                </select>
              </div>

              <div style={{display:"grid",gridTemplateColumns:"repeat(2,120px)",gap:6,marginTop:6}}>
                <input
                  type="number"
                  placeholder="GF"
                  value={m.golesFavor}
                  onChange={(e)=>actualizarPartido(m.id,"golesFavor",Number(e.target.value))}
                />
                <input
                  type="number"
                  placeholder="GC"
                  value={m.golesContra}
                  onChange={(e)=>actualizarPartido(m.id,"golesContra",Number(e.target.value))}
                />
                <input
                  type="number"
                  placeholder="Llegadas +"
                  value={m.llegadasFavor}
                  onChange={(e)=>actualizarPartido(m.id,"llegadasFavor",Number(e.target.value))}
                />
                <input
                  type="number"
                  placeholder="Llegadas -"
                  value={m.llegadasContra}
                  onChange={(e)=>actualizarPartido(m.id,"llegadasContra",Number(e.target.value))}
                />
                <input
                  type="number"
                  placeholder="Penales +"
                  value={m.penalesFavor}
                  onChange={(e)=>actualizarPartido(m.id,"penalesFavor",Number(e.target.value))}
                />
                <input
                  type="number"
                  placeholder="Penales -"
                  value={m.penalesContra}
                  onChange={(e)=>actualizarPartido(m.id,"penalesContra",Number(e.target.value))}
                />
              </div>

            </div>

          ))}

        </div>

      )}

      {tab==="trainings" && (

        <div>

          <h2>Entrenamientos</h2>

          <button onClick={crearEntrenamiento}>Crear entrenamiento</button>

          <ul>
            {trainings.map(t=>(
              <li key={t.id}>{t.fecha}</li>
            ))}
          </ul>

        </div>

      )}

      {tab==="lesiones" && (

        <div>

          <h2>Lesiones</h2>

          <ul>
            {lesiones.map(l=>(
              <li key={l.id}>Jugador {l.jugadorId}</li>
            ))}
          </ul>

        </div>

      )}

    </div>

  );
}
