from sqlalchemy.orm import Session
from . import models, schemas, security

# CRUD for Producto
def get_producto(db: Session, producto_id: int):
    return db.query(models.Producto).filter(models.Producto.id == producto_id).first()

def get_productos(db: Session, skip: int = 0, limit: int = 1000):
    return db.query(models.Producto).offset(skip).limit(limit).all()

def create_producto(db: Session, producto: schemas.ProductoCreate):
    db_producto = models.Producto(**producto.model_dump())
    db.add(db_producto)
    db.commit()
    db.refresh(db_producto)
    return db_producto

def update_producto(db: Session, producto_id: int, producto: schemas.ProductoUpdate):
    db_producto = get_producto(db, producto_id)
    if db_producto:
        update_data = producto.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_producto, key, value)
        db.commit()
        db.refresh(db_producto)
    return db_producto

def delete_producto(db: Session, producto_id: int):
    db_producto = get_producto(db, producto_id)
    if db_producto:
        db.delete(db_producto)
        db.commit()
    return db_producto

# CRUD for Categoria
def get_categoria(db: Session, categoria_id: int):
    return db.query(models.Categoria).filter(models.Categoria.id == categoria_id).first()

def get_categorias(db: Session, skip: int = 0, limit: int = 10):
    return db.query(models.Categoria).offset(skip).limit(limit).all()

def create_categoria(db: Session, categoria: schemas.CategoriaCreate):
    db_categoria = models.Categoria(**categoria.model_dump())
    db.add(db_categoria)
    db.commit()
    db.refresh(db_categoria)
    return db_categoria

# CRUD for Usuario

def get_user_by_email(db: Session, email: str):
    return db.query(models.Usuario).filter(models.Usuario.email == email).first()

def get_user(db: Session, user_id: int):
    return db.query(models.Usuario).filter(models.Usuario.id == user_id).first()

def get_usuarios(db: Session, skip: int = 0, limit: int = 1000):
    return db.query(models.Usuario).offset(skip).limit(limit).all()

def create_user(db: Session, user: schemas.UserCreate):
    hashed_password = security.get_password_hash(user.password)
    db_usuario = models.Usuario(
        nombre=user.nombre,
        email=user.email,
        password=hashed_password,
        rol_id=1  # Asignar rol de "Cliente" por defecto
    )
    db.add(db_usuario)
    db.commit()
    db.refresh(db_usuario)
    return db_usuario

# CRUD for Pedido
def get_pedido(db: Session, pedido_id: int):
    return db.query(models.Pedido).filter(models.Pedido.id == pedido_id).first()

def get_pedidos(db: Session, skip: int = 0, limit: int = 1000):
    return db.query(models.Pedido).offset(skip).limit(limit).all()

# CRUD for VariacionProducto
def get_variacion_producto(db: Session, variacion_id: int):
    return db.query(models.VariacionProducto).filter(models.VariacionProducto.id == variacion_id).first()

def get_variaciones_producto(db: Session, skip: int = 0, limit: int = 1000, producto_id: int = None):
    query = db.query(models.VariacionProducto)
    if producto_id:
        query = query.filter(models.VariacionProducto.producto_id == producto_id)
    return query.offset(skip).limit(limit).all()

def create_variacion_producto(db: Session, variacion: schemas.VariacionProductoCreate):
    db_variacion = models.VariacionProducto(**variacion.model_dump())
    db.add(db_variacion)
    db.commit()
    db.refresh(db_variacion)
    return db_variacion

def update_variacion_producto(db: Session, variacion_id: int, variacion: schemas.VariacionProductoUpdate):
    db_variacion = get_variacion_producto(db, variacion_id)
    if db_variacion:
        update_data = variacion.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_variacion, key, value)
        db.commit()
        db.refresh(db_variacion)
    return db_variacion

def delete_variacion_producto(db: Session, variacion_id: int):
    db_variacion = get_variacion_producto(db, variacion_id)
    if db_variacion:
        db.delete(db_variacion)
        db.commit()
    return db_variacion

# CRUD for InventarioSucursal
def get_inventario_sucursal(db: Session, inventario_id: int):
    return db.query(models.InventarioSucursal).filter(models.InventarioSucursal.id == inventario_id).first()

def get_inventarios_sucursal(db: Session, skip: int = 0, limit: int = 1000):
    return db.query(models.InventarioSucursal).offset(skip).limit(limit).all()

def create_inventario_sucursal(db: Session, inventario: schemas.InventarioSucursalCreate):
    db_inventario = models.InventarioSucursal(**inventario.model_dump())
    db.add(db_inventario)
    db.commit()
    db.refresh(db_inventario)
    return db_inventario

def update_inventario_sucursal(db: Session, inventario_id: int, inventario: schemas.InventarioSucursalUpdate):
    db_inventario = get_inventario_sucursal(db, inventario_id)
    if db_inventario:
        update_data = inventario.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_inventario, key, value)
        db.commit()
        db.refresh(db_inventario)
    return db_inventario

def delete_inventario_sucursal(db: Session, inventario_id: int):
    db_inventario = get_inventario_sucursal(db, inventario_id)
    if db_inventario:
        db.delete(db_inventario)
        db.commit()
    return db_inventario

# CRUD for Sucursal
def get_sucursal(db: Session, sucursal_id: int):
    return db.query(models.Sucursal).filter(models.Sucursal.id == sucursal_id).first()

def get_sucursales(db: Session, skip: int = 0, limit: int = 1000):
    return db.query(models.Sucursal).offset(skip).limit(limit).all()

def create_sucursal(db: Session, sucursal: schemas.SucursalCreate):
    db_sucursal = models.Sucursal(**sucursal.model_dump())
    db.add(db_sucursal)
    db.commit()
    db.refresh(db_sucursal)
    return db_sucursal

def update_sucursal(db: Session, sucursal_id: int, sucursal: schemas.SucursalUpdate):
    db_sucursal = get_sucursal(db, sucursal_id)
    if db_sucursal:
        update_data = sucursal.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_sucursal, key, value)
        db.commit()
        db.refresh(db_sucursal)
    return db_sucursal

def delete_sucursal(db: Session, sucursal_id: int):
    db_sucursal = get_sucursal(db, sucursal_id)
    if db_sucursal:
        db.delete(db_sucursal)
        db.commit()
    return db_sucursal
