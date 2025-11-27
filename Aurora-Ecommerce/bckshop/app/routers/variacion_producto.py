from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from .. import crud, models, schemas
from ..database import get_db

router = APIRouter(
    prefix="/variaciones-producto",
    tags=["Variaciones de Producto"],
)

@router.post("/", response_model=schemas.VariacionProducto)
def create_variacion_producto(variacion: schemas.VariacionProductoCreate, db: Session = Depends(get_db)):
    return crud.create_variacion_producto(db=db, variacion=variacion)

@router.get("/", response_model=List[schemas.VariacionProducto])
def read_variaciones_producto(skip: int = 0, limit: int = 10, producto_id: int = None, db: Session = Depends(get_db)):
    variaciones = crud.get_variaciones_producto(db, skip=skip, limit=limit, producto_id=producto_id)
    return variaciones

@router.get("/{variacion_id}", response_model=schemas.VariacionProducto)
def read_variacion_producto(variacion_id: int, db: Session = Depends(get_db)):
    db_variacion = crud.get_variacion_producto(db, variacion_id=variacion_id)
    if db_variacion is None:
        raise HTTPException(status_code=404, detail="Variacion de producto no encontrada")
    return db_variacion

@router.put("/{variacion_id}", response_model=schemas.VariacionProducto)
def update_variacion_producto(variacion_id: int, variacion: schemas.VariacionProductoUpdate, db: Session = Depends(get_db)):
    db_variacion = crud.update_variacion_producto(db, variacion_id=variacion_id, variacion=variacion)
    if db_variacion is None:
        raise HTTPException(status_code=404, detail="Variacion de producto no encontrada")
    return db_variacion

@router.delete("/{variacion_id}", response_model=schemas.VariacionProducto)
def delete_variacion_producto(variacion_id: int, db: Session = Depends(get_db)):
    db_variacion = crud.delete_variacion_producto(db, variacion_id=variacion_id)
    if db_variacion is None:
        raise HTTPException(status_code=404, detail="Variacion de producto no encontrada")
    return db_variacion
