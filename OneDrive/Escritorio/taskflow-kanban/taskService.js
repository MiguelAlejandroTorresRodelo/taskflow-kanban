const SUPABASE_URL = "https://buaodlhpxtrlygjwjkba.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ1YW9kbGhweHRybHlnandqa2JhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMzc3OTksImV4cCI6MjExMTgxMzc5OX0.hiQbxlml1Vrmy2h1TyI-eYqAckXF12MqkMseK9ObCAs";

const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const STORAGE_KEY = "taskflow_tareas";

export const TaskService = {
  async obtenerTareas() {
    try {
      const { data, error } = await supabase.from("tareas").select("*").order("id", { ascending: true });
      if (error) throw error;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return { tareas: data, online: true };
    } catch {
      const local = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
      return { tareas: local, online: false };
    }
  },

  async crearTarea(nueva, actuales) {
    const temp = { id: Date.now(), ...nueva };
    const actualizadas = [...actuales, temp];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(actualizadas));
    try {
      const { data, error } = await supabase.from("tareas").insert([nueva]).select();
      if (error) throw error;
      const sincronizadas = actualizadas.map(t => (t.id === temp.id ? data[0] : t));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sincronizadas));
      return { tareas: sincronizadas, online: true };
    } catch {
      return { tareas: actualizadas, online: false };
    }
  },

  async actualizarEstado(id, nuevoEstado, actuales) {
    const actualizadas = actuales.map(t => (t.id === id ? { ...t, estado: nuevoEstado } : t));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(actualizadas));
    try {
      const { error } = await supabase.from("tareas").update({ estado: nuevoEstado }).eq("id", id);
      if (error) throw error;
      return { tareas: actualizadas, online: true };
    } catch {
      return { tareas: actualizadas, online: false };
    }
  },

  async eliminarTarea(id, actuales) {
    const actualizadas = actuales.filter(t => t.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(actualizadas));
    try {
      const { error } = await supabase.from("tareas").delete().eq("id", id);
      if (error) throw error;
      return { tareas: actualizadas, online: true };
    } catch {
      return { tareas: actualizadas, online: false };
    }
  }
};