-- PostgreSQL Script para la base de datos de Tienda Aurora (ShopIA) - Versión con Categoría y CLP

-- ---------------------------------------
-- 1. Tablas de Geografía y Localización
-- ---------------------------------------

CREATE TABLE Region (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE Comuna (
    id SERIAL PRIMARY KEY,
    region_id INT NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    FOREIGN KEY (region_id) REFERENCES Region(id) ON DELETE NO ACTION
);

-- ---------------------------------------
-- 2. Tablas de Usuarios y Roles
-- ---------------------------------------

CREATE TABLE Rol_Usuario (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE -- Ej: Cliente, Administrador, Soporte
);

CREATE TABLE Usuario (
    id SERIAL PRIMARY KEY,
    rol_id INT NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL, -- Usado para autenticación y verificación de pedido [cite: 46]
    password VARCHAR(255),
    FOREIGN KEY (rol_id) REFERENCES Rol_Usuario(id) ON DELETE NO ACTION
);

-- ---------------------------------------
-- 3. Tablas de Catálogo (Productos y Categorías)
-- ---------------------------------------

CREATE TABLE Categoria (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    descripcion TEXT
);

CREATE TABLE Producto (
    id SERIAL PRIMARY KEY,
    sku VARCHAR(50) UNIQUE NOT NULL, -- SKU principal (ej: AUR-H123)
    nombre VARCHAR(255) NOT NULL,
    descripcion TEXT,
    categoria_id INT, -- Ahora con FK a la nueva tabla Categoria  -- Ajuste de precios para CLP: DECIMAL(12, 2) permite hasta 999.999.999,99 CLP
    precio_base DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    imagen_url VARCHAR(255),
    FOREIGN KEY (categoria_id) REFERENCES Categoria(id) ON DELETE SET NULL
);

CREATE TABLE VariacionProducto (
    id SERIAL PRIMARY KEY,
    producto_id INT NOT NULL,
    talla VARCHAR(10) NOT NULL,
    color VARCHAR(50),
    -- Ajuste de precios para CLP
    precio_extra DECIMAL(12, 2) DEFAULT 0.00,
    UNIQUE (producto_id, talla, color),
    FOREIGN KEY (producto_id) REFERENCES Producto(id) ON DELETE CASCADE
);

-- La tabla InventarioSucursal asocia el stock con Sucursal y Variacion/Producto
CREATE TABLE InventarioSucursal (
    id SERIAL PRIMARY KEY,
    sucursal_id INT NOT NULL, -- Asumimos que la tabla Sucursal existe
    producto_id INT NOT NULL,
    variacion_id INT, -- Opcional, si el stock es a nivel de Variación
    stock INT NOT NULL DEFAULT 0,
    UNIQUE (sucursal_id, variacion_id),
    FOREIGN KEY (producto_id) REFERENCES Producto(id) ON DELETE NO ACTION,
    FOREIGN KEY (variacion_id) REFERENCES VariacionProducto(id) ON DELETE NO ACTION
);

-- ---------------------------------------
-- 4. Tablas de Pedidos y Transacciones
-- ---------------------------------------

CREATE TABLE Medios_Pago (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE -- Ej: Transbank, Mercado Pago [cite: 64]
);

CREATE TABLE Pedido (
    id SERIAL PRIMARY KEY,
    usuario_id INT,
    medio_pago_id INT NOT NULL,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado VARCHAR(50) NOT NULL, -- Traza: creado → pagado → preparado → enviado → entregado [cite: 30]
    monto_total DECIMAL(12, 2) NOT NULL, -- Ajuste para CLP
    direccion_envio_json JSON,
    FOREIGN KEY (usuario_id) REFERENCES Usuario(id) ON DELETE SET NULL,
    FOREIGN KEY (medio_pago_id) REFERENCES Medios_Pago(id) ON DELETE NO ACTION
);

CREATE TABLE Detalle_Pedido (
    id SERIAL PRIMARY KEY,
    pedido_id INT NOT NULL,
    variacion_id INT NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(12, 2) NOT NULL, -- Ajuste para CLP
    FOREIGN KEY (pedido_id) REFERENCES Pedido(id) ON DELETE CASCADE,
    FOREIGN KEY (variacion_id) REFERENCES VariacionProducto(id) ON DELETE NO ACTION
);

CREATE TABLE Pago (
    id SERIAL PRIMARY KEY,
    pedido_id INT UNIQUE NOT NULL,
    medio_pago_id INT NOT NULL,
    id_transaccion_externa VARCHAR(100) UNIQUE,
    estado_pago VARCHAR(50) NOT NULL,
    monto DECIMAL(12, 2) NOT NULL, -- Ajuste para CLP
    fecha_pago TIMESTAMP NOT NULL,
    FOREIGN KEY (pedido_id) REFERENCES Pedido(id) ON DELETE CASCADE,
    FOREIGN KEY (medio_pago_id) REFERENCES Medios_Pago(id) ON DELETE NO ACTION
);

-- ---------------------------------------
-- 5. Tablas de Soporte (Tickets)
-- ---------------------------------------

CREATE TABLE Estado_Ticket (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE -- Ej: Abierto, En Proceso, Resuelto
);

CREATE TABLE Ticket (
    id SERIAL PRIMARY KEY,
    usuario_id INT,
    estado_id INT NOT NULL,
    resumen TEXT, -- Resumen de la conversación [cite: 31, 49]
    prioridad VARCHAR(20),
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES Usuario(id) ON DELETE SET NULL,
    FOREIGN KEY (estado_id) REFERENCES Estado_Ticket(id) ON DELETE NO ACTION
);

-- ---------------------------------------
-- 6. Tablas Adicionales del Caso (Para contexto completo)
-- ---------------------------------------

-- Tablas del caso base que interactúan con las nuevas: Sucursal, Oferta, Cupon, FAQ, Conversacion
CREATE TABLE Sucursal (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    direccion VARCHAR(255) NOT NULL,
    comuna_id INT,
    region_id INT,
    lat DECIMAL(10, 7),
    long DECIMAL(10, 7),
    horario_json JSON,
    telefono VARCHAR(20),
    FOREIGN KEY (comuna_id) REFERENCES Comuna(id) ON DELETE NO ACTION,
    FOREIGN KEY (region_id) REFERENCES Region(id) ON DELETE NO ACTION
);

CREATE TABLE Oferta (
    id SERIAL PRIMARY KEY,
    titulo VARCHAR(255) NOT NULL,
    descripcion TEXT,
    categoria_id INT, -- Relacionado a la nueva tabla Categoria
    descuento_pct DECIMAL(5, 2), -- Porcentaje de descuento
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    condiciones_md TEXT,
    FOREIGN KEY (categoria_id) REFERENCES Categoria(id) ON DELETE SET NULL
);

CREATE TABLE Cupon (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    descuento_pct DECIMAL(5, 2),
    min_compra DECIMAL(12, 2), -- Ajuste para CLP
    usos_max INT,
    usos_hechos INT DEFAULT 0,
    reglas_json JSON, -- Reglas complejas (ej. categorías excluidas) [cite: 54]
    vigente_bool BOOLEAN NOT NULL
);

CREATE TABLE FAQ (
    id SERIAL PRIMARY KEY,
    categoria VARCHAR(100),
    pregunta TEXT NOT NULL,
    respuesta_md TEXT NOT NULL,
    actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE Conversacion (
    id SERIAL PRIMARY KEY,
    usuario_id INT,
    mensajes_json JSON,
    motivo VARCHAR(100),
    csat INT, -- Customer Satisfaction (1-5) [cite: 32, 96]
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES Usuario(id) ON DELETE SET NULL
);

