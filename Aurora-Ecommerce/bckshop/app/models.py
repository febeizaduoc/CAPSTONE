from sqlalchemy import (
     Column, Integer, String, ForeignKey, DECIMAL, TIMESTAMP, TEXT, JSON,
     Boolean, Date, DateTime
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .database import Base


class Region(Base):
    __tablename__ = "region"
    id = Column(Integer, primary_key=True, autoincrement=True)
    nombre = Column(String(100), nullable=False, unique=True)
    comunas = relationship("Comuna", back_populates="region")

class Comuna(Base):
    __tablename__ = "comuna"
    id = Column(Integer, primary_key=True, autoincrement=True)
    region_id = Column(Integer, ForeignKey("region.id", ondelete="NO ACTION"), nullable=False)
    nombre = Column(String(100), nullable=False)
    region = relationship("Region", back_populates="comunas")

class RolUsuario(Base):
    __tablename__ = "rol_usuario"
    id = Column(Integer, primary_key=True, autoincrement=True)
    nombre = Column(String(50), nullable=False, unique=True)
    usuarios = relationship("Usuario", back_populates="rol")

class Usuario(Base):
    __tablename__ = "usuario"
    id = Column(Integer, primary_key=True, autoincrement=True)
    rol_id = Column(Integer, ForeignKey("rol_usuario.id", ondelete="NO ACTION"), nullable=False)
    nombre = Column(String(100), nullable=False)
    email = Column(String(100), nullable=False, unique=True)
    password = Column(String(255), nullable=False)
    rol = relationship("RolUsuario", back_populates="usuarios")
    pedidos = relationship("Pedido", back_populates="usuario")
    tickets = relationship("Ticket", back_populates="usuario")
    conversaciones = relationship("Conversacion", back_populates="usuario")

class Categoria(Base):
    __tablename__ = "categoria"
    id = Column(Integer, primary_key=True, autoincrement=True)
    nombre = Column(String(100), nullable=False, unique=True)
    descripcion = Column(TEXT)
    productos = relationship("Producto", back_populates="categoria")
    ofertas = relationship("Oferta", back_populates="categoria")

class Producto(Base):
    __tablename__ = "producto"
    id = Column(Integer, primary_key=True, autoincrement=True)
    sku = Column(String(50), nullable=False, unique=True)
    nombre = Column(String(255), nullable=False)
    descripcion = Column(TEXT)
    categoria_id = Column(Integer, ForeignKey("categoria.id", ondelete="SET NULL"))
    precio_base = Column(DECIMAL(12, 2), nullable=False, default=0.00)
    imagen_url = Column(String(255))
    categoria = relationship("Categoria", back_populates="productos")
    variaciones = relationship("VariacionProducto", back_populates="producto", cascade="all, delete-orphan")
    inventario = relationship("InventarioSucursal", back_populates="producto")

class VariacionProducto(Base):
    __tablename__ = "variacionproducto"
    id = Column(Integer, primary_key=True, autoincrement=True)
    producto_id = Column(Integer, ForeignKey("producto.id", ondelete="CASCADE"), nullable=False)
    talla = Column(String(10), nullable=False)
    color = Column(String(50))
    precio_extra = Column(DECIMAL(12, 2), default=0.00)
    producto = relationship("Producto", back_populates="variaciones")
    detalles_pedido = relationship("DetallePedido", back_populates="variacion")
    inventario = relationship("InventarioSucursal", back_populates="variacion")

class InventarioSucursal(Base):
    __tablename__ = "inventariosucursal"
    id = Column(Integer, primary_key=True, autoincrement=True)
    sucursal_id = Column(Integer, ForeignKey("sucursal.id", ondelete="NO ACTION"), nullable=False)
    producto_id = Column(Integer, ForeignKey("producto.id", ondelete="NO ACTION"), nullable=False)
    variacion_id = Column(Integer, ForeignKey("variacionproducto.id", ondelete="NO ACTION"))
    stock = Column(Integer, nullable=False, default=0)
    sucursal = relationship("Sucursal", back_populates="inventario")
    producto = relationship("Producto", back_populates="inventario")
    variacion = relationship("VariacionProducto", back_populates="inventario")

class MediosPago(Base):
    __tablename__ = "medios_pago"
    id = Column(Integer, primary_key=True, autoincrement=True)
    nombre = Column(String(50), nullable=False, unique=True)
    pedidos = relationship("Pedido", back_populates="medio_pago")
    pagos = relationship("Pago", back_populates="medio_pago")

class Pedido(Base):
    __tablename__ = "pedido"
    id = Column(Integer, primary_key=True, autoincrement=True)
    usuario_id = Column(Integer, ForeignKey("usuario.id", ondelete="SET NULL"))
    medio_pago_id = Column(Integer, ForeignKey("medios_pago.id", ondelete="NO ACTION"), nullable=False)
    fecha_creacion = Column(DateTime, nullable=False, server_default=func.now())
    estado = Column(String(50), nullable=False)
    monto_total = Column(DECIMAL(12, 2), nullable=False)
    direccion_envio_json = Column(JSON)
    usuario = relationship("Usuario", back_populates="pedidos")
    medio_pago = relationship("MediosPago", back_populates="pedidos")
    detalles = relationship("DetallePedido", back_populates="pedido", cascade="all, delete-orphan")
    pago = relationship("Pago", back_populates="pedido", uselist=False, cascade="all, delete-orphan")

class DetallePedido(Base):
    __tablename__ = "detalle_pedido"
    id = Column(Integer, primary_key=True, autoincrement=True)
    pedido_id = Column(Integer, ForeignKey("pedido.id", ondelete="CASCADE"), nullable=False)
    variacion_id = Column(Integer, ForeignKey("variacionproducto.id", ondelete="NO ACTION"), nullable=False)
    cantidad = Column(Integer, nullable=False)
    precio_unitario = Column(DECIMAL(12, 2), nullable=False)
    pedido = relationship("Pedido", back_populates="detalles")
    variacion = relationship("VariacionProducto", back_populates="detalles_pedido")

class Pago(Base):
    __tablename__ = "pago"
    id = Column(Integer, primary_key=True, autoincrement=True)
    pedido_id = Column(Integer, ForeignKey("pedido.id", ondelete="CASCADE"), nullable=False, unique=True)
    medio_pago_id = Column(Integer, ForeignKey("medios_pago.id", ondelete="NO ACTION"), nullable=False)
    id_transaccion_externa = Column(String(100), unique=True)
    estado_pago = Column(String(50), nullable=False)
    monto = Column(DECIMAL(12, 2), nullable=False)
    fecha_pago = Column(DateTime, nullable=False)
    pedido = relationship("Pedido", back_populates="pago")
    medio_pago = relationship("MediosPago", back_populates="pagos")

class EstadoTicket(Base):
    __tablename__ = "estado_ticket"
    id = Column(Integer, primary_key=True, autoincrement=True)
    nombre = Column(String(50), nullable=False, unique=True)
    tickets = relationship("Ticket", back_populates="estado")

class Ticket(Base):
    __tablename__ = "ticket"
    id = Column(Integer, primary_key=True, autoincrement=True)
    usuario_id = Column(Integer, ForeignKey("usuario.id", ondelete="SET NULL"))
    estado_id = Column(Integer, ForeignKey("estado_ticket.id", ondelete="NO ACTION"), nullable=False)
    resumen = Column(TEXT)
    prioridad = Column(String(20))
    creado_en = Column(DateTime, nullable=False, server_default=func.now())
    usuario = relationship("Usuario", back_populates="tickets")
    estado = relationship("EstadoTicket", back_populates="tickets")

class Sucursal(Base):
    __tablename__ = "sucursal"
    id = Column(Integer, primary_key=True, autoincrement=True)
    nombre = Column(String(100), nullable=False)
    direccion = Column(String(255), nullable=False)
    comuna_id = Column(Integer, ForeignKey("comuna.id", ondelete="NO ACTION"))
    region_id = Column(Integer, ForeignKey("region.id", ondelete="NO ACTION"))
    lat = Column(DECIMAL(10, 7))
    long = Column(DECIMAL(10, 7))
    horario_json = Column(JSON)
    telefono = Column(String(20))
    inventario = relationship("InventarioSucursal", back_populates="sucursal")

class Oferta(Base):
    __tablename__ = "oferta"
    id = Column(Integer, primary_key=True, autoincrement=True)
    titulo = Column(String(255), nullable=False)
    descripcion = Column(TEXT)
    categoria_id = Column(Integer, ForeignKey("categoria.id", ondelete="SET NULL"))
    descuento_pct = Column(DECIMAL(5, 2))
    fecha_inicio = Column(DateTime, nullable=False)
    fecha_fin = Column(DateTime, nullable=False)
    condiciones_md = Column(TEXT)
    categoria = relationship("Categoria", back_populates="ofertas")

class Cupon(Base):
    __tablename__ = "cupon"
    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(50), nullable=False, unique=True)
    descuento_pct = Column(DECIMAL(5, 2))
    min_compra = Column(DECIMAL(12, 2))
    usos_max = Column(Integer)
    usos_hechos = Column(Integer, default=0)
    reglas_json = Column(JSON)
    vigente_bool = Column(Boolean, nullable=False)

class FAQ(Base):
    __tablename__ = "faq"
    id = Column(Integer, primary_key=True, autoincrement=True)
    categoria = Column(String(100))
    pregunta = Column(TEXT, nullable=False)
    respuesta_md = Column(TEXT, nullable=False)
    actualizado_en = Column(DateTime, nullable=False, server_default=func.now())

class Conversacion(Base):
    __tablename__ = "conversacion"
    id = Column(Integer, primary_key=True, autoincrement=True)
    usuario_id = Column(Integer, ForeignKey("usuario.id", ondelete="SET NULL"))
    mensajes_json = Column(JSON)
    motivo = Column(String(100))
    csat = Column(Integer)
    creado_en = Column(DateTime, nullable=False, server_default=func.now())
    usuario = relationship("Usuario", back_populates="conversaciones")