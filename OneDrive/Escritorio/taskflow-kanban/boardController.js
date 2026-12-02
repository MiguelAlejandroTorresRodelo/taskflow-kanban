import { TaskService } from "./taskService.js";

let tareas = [];
let filtroTexto = "";
let filtroPrioridad = "Todas";

const statusBadge = document.getElementById("sync-status");
const setStatus = (online) => {
  statusBadge.textContent = online ? "● Sincronizado con Supabase Cloud" : "● Modo Offline (Caché LocalStorage)";
  statusBadge.className = `badge ${online ? "online" : "offline"}`;
};

function renderizar() {
  const estados = ["Por hacer", "En progreso", "Terminado"];
  estados.forEach(est => {
    const cont = document.getElementById(`list-${est}`);
    cont.innerHTML = "";
    const filtradas = tareas.filter(t =>
      t.estado === est &&
      (filtroPrioridad === "Todas" || t.prioridad === filtroPrioridad) &&
      t.titulo.toLowerCase().includes(filtroTexto)
    );
    document.getElementById(`count-${est}`).textContent = `(${filtradas.length})`;

    filtradas.forEach(t => {
      const card = document.createElement("div");
      card.className = `card ${t.prioridad}`;
      card.draggable = true;
      card.ondragstart = (e) => e.dataTransfer.setData("text/plain", t.id);

      const header = document.createElement("div");
      header.className = "card-header";
      const title = document.createElement("span");
      title.className = "card-title";
      title.textContent = t.titulo; // Sanitización XSS
      const tag = document.createElement("span");
      tag.className = `tag ${t.prioridad}`;
      tag.textContent = t.prioridad;
      header.append(title, tag);

      const desc = document.createElement("p");
      desc.className = "card-desc";
      desc.textContent = t.descripcion || "";

      const actions = document.createElement("div");
      actions.className = "card-actions";
      const sel = document.createElement("select");
      estados.forEach(op => {
        const opt = document.createElement("option");
        opt.value = op; opt.textContent = `Mover: ${op}`;
        if (op === t.estado) opt.selected = true;
        sel.appendChild(opt);
      });
      sel.onchange = () => mover(t.id, sel.value);

      const del = document.createElement("button");
      del.className = "btn-del";
      del.textContent = "Eliminar";
      del.onclick = async () => {
        if (confirm("¿Eliminar esta tarea?")) {
          const res = await TaskService.eliminarTarea(t.id, tareas);
          tareas = res.tareas; setStatus(res.online); renderizar();
        }
      };
      actions.append(sel, del);
      card.append(header, desc, actions);
      cont.appendChild(card);
    });
  });
}

async function mover(id, nuevoEstado) {
  tareas = tareas.map(t => (t.id === id ? { ...t, estado: nuevoEstado } : t));
  renderizar(); // Optimistic UI
  const res = await TaskService.actualizarEstado(id, nuevoEstado, tareas);
  tareas = res.tareas; setStatus(res.online);
}

document.querySelectorAll(".column").forEach(col => {
  col.ondragover = (e) => e.preventDefault();
  col.ondrop = (e) => {
    e.preventDefault();
    const id = Number(e.dataTransfer.getData("text/plain"));
    mover(id, col.dataset.estado);
  };
});

document.getElementById("task-form").onsubmit = async (e) => {
  e.preventDefault();
  const titulo = document.getElementById("task-title").value.trim();
  if (!titulo) return;
  const descripcion = document.getElementById("task-desc").value.trim();
  const prioridad = document.getElementById("task-priority").value;
  e.target.reset();
  const res = await TaskService.crearTarea({ titulo, descripcion, prioridad, estado: "Por hacer" }, tareas);
  tareas = res.tareas; setStatus(res.online); renderizar();
};

document.getElementById("search-input").oninput = (e) => {
  filtroTexto = e.target.value.toLowerCase();
  renderizar();
};
document.getElementById("filter-priority").onchange = (e) => {
  filtroPrioridad = e.target.value;
  renderizar();
};

(async () => {
  const res = await TaskService.obtenerTareas();
  tareas = res.tareas; setStatus(res.online); renderizar();
})();