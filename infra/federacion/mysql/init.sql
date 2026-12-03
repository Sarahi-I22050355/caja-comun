-- Caja Lácteos de la Laguna en MySQL (la base `lacteos` la crea la imagen con MYSQL_DATABASE).
-- Solo lo necesario para las consultas de la Parte 2: no se copian RFC, CLABE ni sueldos.
-- Las tablas las llena `cargar-federacion` desde MariaDB; no se escribe aquí a mano.
USE lacteos;

CREATE TABLE IF NOT EXISTS ahorrador (
    id               INT          NOT NULL PRIMARY KEY,
    caja_id          INT          NOT NULL,
    num_empleado     VARCHAR(20)  NOT NULL,
    nombre           VARCHAR(200) NOT NULL,
    apellidos        VARCHAR(200) NOT NULL,
    fecha_nacimiento DATE         NOT NULL,
    fecha_ingreso    DATE         NOT NULL,
    fecha_baja       DATE         NULL,
    estado           VARCHAR(20)  NOT NULL,
    departamento     VARCHAR(200) NOT NULL
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS movimiento (
    id           BIGINT        NOT NULL PRIMARY KEY,
    caja_id      INT           NOT NULL,
    ahorrador_id INT           NOT NULL,
    prestamo_id  INT           NULL,
    fecha        DATE          NOT NULL,
    tipo         VARCHAR(30)   NOT NULL,
    monto        DECIMAL(14,2) NOT NULL,
    KEY ix_movimiento_ahorrador_fecha (ahorrador_id, fecha)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS prestamo (
    id                 INT           NOT NULL PRIMARY KEY,
    folio              VARCHAR(20)   NOT NULL,
    caja_id            INT           NOT NULL,
    ahorrador_id       INT           NOT NULL,
    monto              DECIMAL(14,2) NOT NULL,
    plazo_quincenas    INT           NOT NULL,
    tasa_mensual       DECIMAL(5,2)  NOT NULL,
    estado             VARCHAR(20)   NOT NULL,
    fecha_solicitud    DATE          NOT NULL,
    fecha_autorizacion DATE          NULL
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS ciclo (
    id            INT           NOT NULL PRIMARY KEY,
    caja_id       INT           NOT NULL,
    anio          INT           NOT NULL,
    estado        VARCHAR(20)   NOT NULL,
    interes_total DECIMAL(14,2) NOT NULL
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS ciclo_distribucion (
    ciclo_id         INT           NOT NULL,
    ahorrador_id     INT           NOT NULL,
    interes_asignado DECIMAL(14,2) NOT NULL,
    ahorro_liquidado DECIMAL(14,2) NOT NULL,
    ahorro_retenido  DECIMAL(14,2) NOT NULL,
    PRIMARY KEY (ciclo_id, ahorrador_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
