-- =====================================================================
-- PISYS · Cambios al modelo de datos para la segunda iteración (Oracle)
--  1. Documentos adjuntos (CV, certificados, pruebas, test psicológicos) guardados como BLOB
--  2. Solicitudes de CARGOS publicables, con título, descripción, ubicación y fecha de cierre
--  3. Requisitos por cargo ofertado
--  4. Origen del candidato (ingreso interno o postulación web)
-- Ajustar nombres de tablas/columnas a los de los scripts 01-03 si difieren.
-- =====================================================================

-- 1) Solicitud: pasa de "solicitud de evaluación" a "solicitud de cargos" publicable
ALTER TABLE solicitud ADD (
  titulo             VARCHAR2(150)  DEFAULT 'Sin título' NOT NULL,
  descripcion        VARCHAR2(4000),
  ubicacion          VARCHAR2(100),
  fecha_cierre       DATE,
  publicada          NUMBER(1)      DEFAULT 0 NOT NULL,
  fecha_publicacion  TIMESTAMP,
  CONSTRAINT ck_solicitud_publicada CHECK (publicada IN (0, 1))
);

-- 2) Detalle de solicitud (cargo ofertado): descripción propia
ALTER TABLE detalle_solicitud ADD (descripcion VARCHAR2(2000));

-- 3) Requisitos: un cargo ofertado tiene uno o más requisitos
CREATE SEQUENCE seq_requisito START WITH 1 INCREMENT BY 1;
CREATE TABLE requisito_cargo (
  id_requisito  NUMBER        DEFAULT seq_requisito.NEXTVAL PRIMARY KEY,
  id_detalle    NUMBER        NOT NULL,
  texto         VARCHAR2(300) NOT NULL,
  CONSTRAINT fk_requisito_detalle FOREIGN KEY (id_detalle) REFERENCES detalle_solicitud (id_detalle) ON DELETE CASCADE
);
CREATE INDEX ix_requisito_detalle ON requisito_cargo (id_detalle);

-- 4) Candidato: de dónde viene el registro
ALTER TABLE candidato ADD (
  origen VARCHAR2(30) DEFAULT 'Ingreso interno' NOT NULL,
  CONSTRAINT ck_candidato_origen CHECK (origen IN ('Ingreso interno', 'Postulación web'))
);

-- 5) Documentos adjuntos: pertenecen a un candidato O a una evaluación (nunca a ambos)
CREATE SEQUENCE seq_documento START WITH 1 INCREMENT BY 1;
CREATE TABLE documento (
  id_documento   NUMBER         DEFAULT seq_documento.NEXTVAL PRIMARY KEY,
  id_candidato   NUMBER,
  id_evaluacion  NUMBER,
  categoria      VARCHAR2(40)   NOT NULL,   -- Currículum, Test psicológico, Prueba técnica, ...
  nombre_archivo VARCHAR2(255)  NOT NULL,
  tipo_mime      VARCHAR2(100)  NOT NULL,   -- application/pdf, application/msword, ...docx
  tamano         NUMBER         NOT NULL,   -- bytes
  contenido      BLOB           NOT NULL,
  fecha_carga    TIMESTAMP      DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT fk_doc_candidato  FOREIGN KEY (id_candidato)  REFERENCES candidato (id_candidato)  ON DELETE CASCADE,
  CONSTRAINT fk_doc_evaluacion FOREIGN KEY (id_evaluacion) REFERENCES evaluacion (id_evaluacion) ON DELETE CASCADE,
  CONSTRAINT ck_doc_dueno CHECK (
    (id_candidato IS NOT NULL AND id_evaluacion IS NULL) OR
    (id_candidato IS NULL AND id_evaluacion IS NOT NULL)
  ),
  CONSTRAINT ck_doc_tamano CHECK (tamano > 0 AND tamano <= 1048576)   -- 1 MB, igual que el frontend
);
CREATE INDEX ix_doc_candidato  ON documento (id_candidato);
CREATE INDEX ix_doc_evaluacion ON documento (id_evaluacion);

-- Consulta usada por la ficha de postulación: datos del postulante + documentos
-- SELECT c.*, d.categoria, d.nombre_archivo, d.fecha_carga
--   FROM postulacion p
--   JOIN candidato c ON c.id_candidato = p.id_candidato
--   LEFT JOIN documento d ON d.id_candidato = c.id_candidato
--  WHERE p.id_postulacion = :id;
