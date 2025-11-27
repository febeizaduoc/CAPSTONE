from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from .. import crud, schemas
from ..database import get_db

router = APIRouter(
    prefix="/sucursales",
    tags=["sucursales"],
    responses={404: {"description": "Not found"}},
)

@router.post("/", response_model=schemas.Sucursal)
def create_sucursal(sucursal: schemas.SucursalCreate, db: Session = Depends(get_db)):
    return crud.create_sucursal(db=db, sucursal=sucursal)

@router.get("/", response_model=List[schemas.Sucursal])
def read_sucursales(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    sucursales = crud.get_sucursales(db, skip=skip, limit=limit)
    return sucursales

@router.get("/{sucursal_id}", response_model=schemas.Sucursal)
def read_sucursal(sucursal_id: int, db: Session = Depends(get_db)):
    db_sucursal = crud.get_sucursal(db, sucursal_id=sucursal_id)
    if db_sucursal is None:
        raise HTTPException(status_code=404, detail="Sucursal not found")
    return db_sucursal

@router.put("/{sucursal_id}", response_model=schemas.Sucursal)
def update_sucursal(sucursal_id: int, sucursal: schemas.SucursalUpdate, db: Session = Depends(get_db)):
    db_sucursal = crud.update_sucursal(db, sucursal_id=sucursal_id, sucursal=sucursal)
    if db_sucursal is None:
        raise HTTPException(status_code=404, detail="Sucursal not found")
    return db_sucursal

@router.delete("/{sucursal_id}", response_model=schemas.Sucursal)
def delete_sucursal(sucursal_id: int, db: Session = Depends(get_db)):
    db_sucursal = crud.delete_sucursal(db, sucursal_id=sucursal_id)
    if db_sucursal is None:
        raise HTTPException(status_code=404, detail="Sucursal not found")
    return db_sucursal
