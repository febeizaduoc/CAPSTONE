from pydantic import BaseModel, EmailStr
from typing import List, Optional
from datetime import datetime

# Esquema base para un usuario
class UserBase(BaseModel):
    email: EmailStr
    nombre: str

# Esquema para la creación de un usuario (recibe la contraseña)
class UserCreate(UserBase):
    password: str

# Esquema respuesta chatbot
class ChatBotRespuesta(BaseModel):
    respuesta: str
    codigo: int

class ChatBotPregunta(BaseModel):
    pregunta: str


# Esquema para leer un usuario (no expone la contraseña)
class User(UserBase):
    id: int
    rol_id: int

    class Config:
        from_attributes = True

# Esquema para la respuesta del token de login
class Token(BaseModel):
    access_token: str
    token_type: str

# Esquemas para Producto
class ProductoBase(BaseModel):
    nombre: str
    descripcion: Optional[str] = None
    precio_base: float
    categoria_id: Optional[int] = None

class ProductoCreate(ProductoBase):
    sku: str

class ProductoUpdate(ProductoBase):
    pass

class Producto(ProductoBase):
    id: int
    sku: str
    imagen_url: Optional[str] = None

    class Config:
        from_attributes = True

# Esquemas para Categoria
class CategoriaBase(BaseModel):
    nombre: str
    descripcion: Optional[str] = None

class CategoriaCreate(CategoriaBase):
    pass

class Categoria(CategoriaBase):
    id: int

    class Config:
        from_attributes = True

# Esquemas para Pedido
class PedidoBase(BaseModel):
    usuario_id: Optional[int] = None
    medio_pago_id: int
    estado: str
    monto_total: float

class PedidoCreate(PedidoBase):
    pass

class Pedido(PedidoBase):
    id: int
    fecha_creacion: datetime

    class Config:
        from_attributes = True

# Esquemas para VariacionProducto
class VariacionProductoBase(BaseModel):
    producto_id: int
    talla: str
    color: Optional[str] = None
    precio_extra: Optional[float] = 0.00

class VariacionProductoCreate(VariacionProductoBase):
    pass

class VariacionProductoUpdate(VariacionProductoBase):
    pass

class VariacionProducto(VariacionProductoBase):
    id: int

    class Config:
        from_attributes = True

# Esquemas para InventarioSucursal
class InventarioSucursalBase(BaseModel):
    sucursal_id: int
    producto_id: int
    variacion_id: Optional[int] = None
    stock: int

class InventarioSucursalCreate(InventarioSucursalBase):
    pass

class InventarioSucursalUpdate(InventarioSucursalBase):
    pass

class InventarioSucursal(InventarioSucursalBase):
    id: int

    class Config:
        from_attributes = True

# Esquemas para Sucursal
class SucursalBase(BaseModel):
    nombre: str
    direccion: str
    comuna_id: Optional[int] = None
    region_id: Optional[int] = None
    lat: Optional[float] = None
    long: Optional[float] = None
    horario_json: Optional[dict] = None
    telefono: Optional[str] = None

class SucursalCreate(SucursalBase):
    pass

class SucursalUpdate(SucursalBase):
    pass

class Sucursal(SucursalBase):
    id: int

    class Config:
        from_attributes = True

# Esquema para recibir items del carrito desde el frontend
class CartItem(BaseModel):
    id: int
    nombre: str
    quantity: int
    precio_base: float

