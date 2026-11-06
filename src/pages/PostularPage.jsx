import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useData } from '../context/DataContext.jsx';
import { hoy } from '../data/seed.js';
import CamposPersona from '../components/CamposPersona.jsx';
import Mensaje from '../components/Mensaje.jsx';
import SubirArchivos from '../components/SubirArchivos.jsx';
import { CATEGORIAS_CANDIDATO } from '../services/documentos.js';
import { buscarPor, ofertaVigente } from '../services/selectores.js';

const VACIO = { nombre: '', apellido: '', telefono: '', email: '', direccion: '' };

// Formulario público: el candidato se postula por sus propios medios y adjunta su currículum
export default function PostularPage() {
  const { id } = useParams();
  const { datos, postularPublico, almacenamientoLleno } = useData();
  const [persona, setPersona] = useState(VACIO);
  const [archivos, setArchivos] = useState([]);
  const [acepta, setAcepta] = useState(false);
  const [errores, setErrores] = useState({});
  const [enviado, setEnviado] = useState(false);

  const detalle = buscarPor(datos.detalles, 'id_detalle', id);
  const solicitud = detalle && buscarPor(datos.solicitudes, 'id_solicitud', detalle.id_solicitud);

  if (!detalle || !ofertaVigente(solicitud, hoy())) {
    return (
      <div role="alert">
        <h1 className="h3">Oferta no disponible</h1>
        <p>Esta oferta no existe, ya no está publicada o cerró su plazo.</p>
        <Link to="/ofertas">Ver otras ofertas</Link>
      </div>
    );
  }
  const cargo = buscarPor(datos.cargos, 'id_cargo', detalle.id_cargo);

  if (enviado) {
    return (
      <div className="card"><div className="card-body">
        <h1 className="h3">¡Postulación enviada!</h1>
        <Mensaje>{`Recibimos tu postulación a ${cargo?.nombre_cargo}. Nuestro equipo revisará tu currículum y te contactará.`}</Mensaje>
        <Link to="/ofertas" className="btn btn-success">Volver a las ofertas</Link>
      </div></div>
    );
  }

  const enviar = (e) => {
    e.preventDefault();
    const r = postularPublico({ persona, id_detalle: detalle.id_detalle, archivos, acepta });
    if (!r.ok) { setErrores(r.errores ?? { oferta: r.error }); return; }
    setErrores({});
    setEnviado(true);
  };

  return (
    <>
      <p><Link to={`/ofertas/${detalle.id_detalle}`}>← Volver a la oferta</Link></p>
      <div className="card"><div className="card-body">
        <h1 className="h3">Postular a {cargo?.nombre_cargo}</h1>
        <p className="text-secondary">{solicitud.titulo}</p>
        <form onSubmit={enviar} noValidate>
          <Mensaje tipo="danger">{errores.oferta}</Mensaje>
          <CamposPersona valores={persona} onCambio={(c, v) => setPersona((p) => ({ ...p, [c]: v }))} errores={errores} />
          <SubirArchivos
            id="archivos"
            etiqueta="Adjunta tu currículum (obligatorio)"
            categorias={CATEGORIAS_CANDIDATO}
            archivos={archivos}
            onChange={setArchivos}
            error={errores.archivos}
          />
          <div className="form-check mb-3">
            <input id="acepta" type="checkbox" className={`form-check-input ${errores.acepta ? 'is-invalid' : ''}`} checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
            <label htmlFor="acepta" className="form-check-label">Autorizo el uso de mis datos para el proceso de selección.</label>
            {errores.acepta && <div className="invalid-feedback d-block">{errores.acepta}</div>}
          </div>
          {almacenamientoLleno && <Mensaje tipo="warning">El almacenamiento del navegador está lleno: los archivos pueden no conservarse.</Mensaje>}
          <button type="submit" className="btn btn-success">Enviar postulación</button>
        </form>
      </div></div>
    </>
  );
}
