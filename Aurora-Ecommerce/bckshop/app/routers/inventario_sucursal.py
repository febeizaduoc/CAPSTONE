from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from .. import crud, models, schemas
from ..database import get_db

router = APIRouter(
    prefix="/inventario-sucursal",
    tags=["Inventario de Sucursal"],
)

@router.post("/", response_model=schemas.InventarioSucursal)
def create_inventario_sucursal(inventario: schemas.InventarioSucursalCreate, db: Session = Depends(get_db)):
    return crud.create_inventario_sucursal(db=db, inventario=inventario)

@router.get("/", response_model=List[schemas.InventarioSucursal])
def read_inventarios_sucursal(skip: int = 0, limit: int = 1000, db: Session = Depends(get_db)):
    inventarios = crud.get_inventarios_sucursal(db, skip=skip, limit=limit)
    return inventarios

@router.get("/{inventario_id}", response_model=schemas.InventarioSucursal)
def read_inventario_sucursal(inventario_id: int, db: Session = Depends(get_db)):
    db_inventario = crud.get_inventario_sucursal(db, inventario_id=inventario_id)
    if db_inventario is None:
        raise HTTPException(status_code=404, detail="Inventario de sucursal no encontrado")
    return db_inventario

@router.put("/{inventario_id}", response_model=schemas.InventarioSucursal)
def update_inventario_sucursal(inventario_id: int, inventario: schemas.InventarioSucursalUpdate, db: Session = Depends(get_db)):
    db_inventario = crud.update_inventario_sucursal(db, inventario_id=inventario_id, inventario=inventario)
    if db_inventario is None:
        raise HTTPException(status_code=44, detail="Inventario de sucursal no encontrado")
    return db_inventario

@router.delete("/{inventario_id}", response_model=schemas.InventarioSucursal)
def delete_inventario_sucursal(inventario_id: int, db: Session = Depends(get_db)):
    db_inventario = crud.delete_inventario_sucursal(db, inventario_id=inventario_id)
    if db_inventario is None:
        raise HTTPException(status_code=404, detail="Inventario de sucursal no encontrado")
    return db_inventario
