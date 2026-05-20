from fastapi import APIRouter, Depends, HTTPException, Body
from sqlmodel import Session
from uuid import UUID
from typing import List, Optional
from starlette.requests import Request

from app.api.deps import get_db, get_current_user
from app.core.middleware import PermissionGuard
from app.models.user import SysUser
from app.schemas.inventory import (
    ProductCreate, ProductRead, ProductUpdate, 
    StockAdjustment, StockReceive, StockMovementRead, DispenseRequest
)
from app.models.inventory import Product
from app.services.inventory_service import InventoryService

router = APIRouter()

@router.post("/products", response_model=ProductRead)
def create_product(
    request: Request,
    data: ProductCreate,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["inventory:products:manage"])),
    session: Session = Depends(get_db)
):
    service = InventoryService(session)
    return service.create_product(request.state.tenant_id, data)

@router.post("/stock/adjust", response_model=dict) # Return stock item
def adjust_stock(
    request: Request,
    data: StockAdjustment,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["inventory:stock:adjust"]))
):
    service = InventoryService(db)
    service.adjust_stock(request.state.tenant_id, current_user.id, data)
    return {"status": "success"}

@router.post("/pharmacy/dispense")
def dispense_prescription(
    request: Request,
    data: DispenseRequest,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["pharmacy:dispense"]))
):
    service = InventoryService(db)
    return service.dispense_prescription(request.state.tenant_id, current_user.id, data.prescription_id)

@router.get("/stock/alerts", response_model=List[ProductRead])
def get_alerts(
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["inventory:stock:view"]))
):
    service = InventoryService(db)
    return service.get_alerts(request.state.tenant_id)

@router.get("/products", response_model=List[ProductRead])
def list_products(
    request: Request,
    category: Optional[str] = None,
    search: Optional[str] = None,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["inventory:products:view"])),
    session: Session = Depends(get_db)
):
    service = InventoryService(session)
    return service.list_products(request.state.tenant_id, category, search)

@router.get("/products/{id}", response_model=ProductRead)
def get_product(
    id: UUID,
    request: Request,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["inventory:products:view"])),
    session: Session = Depends(get_db)
):
    service = InventoryService(session)
    return service.get_product(request.state.tenant_id, id)

@router.put("/products/{id}", response_model=ProductRead)
def update_product(
    id: UUID,
    request: Request,
    data: ProductUpdate,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["inventory:products:manage"])),
    session: Session = Depends(get_db)
):
    service = InventoryService(session)
    return service.update_product(request.state.tenant_id, id, data)

@router.get("/stock", response_model=List[dict])
def get_stock_levels(
    request: Request,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["inventory:stock:view"])),
    session: Session = Depends(get_db)
):
    service = InventoryService(session)
    return service.get_stock_levels(request.state.tenant_id)

@router.post("/stock/receive", response_model=dict)
def receive_stock(
    request: Request,
    data: StockReceive,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["inventory:stock:receive"])),
    session: Session = Depends(get_db)
):
    service = InventoryService(session)
    stock = service.receive_stock(request.state.tenant_id, current_user.id, data)
    return {"status": "received", "lot_id": str(stock.id), "quantity": stock.quantity}

@router.get("/stock/movements", response_model=List[StockMovementRead])
def get_stock_movements(
    request: Request,
    product_id: Optional[UUID] = None,
    limit: int = 100,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["inventory:stock:view"])),
    session: Session = Depends(get_db)
):
    service = InventoryService(session)
    return service.get_movements(request.state.tenant_id, product_id, limit)
