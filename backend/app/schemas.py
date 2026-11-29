from datetime import datetime
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel,Field,ConfigDict
class CalculationInput(BaseModel):
    rate_unit: Literal['monthly', 'annual'] = 'monthly'
    period_unit: Literal['months', 'years'] = 'months'
    initial_capital:Decimal=Field(ge=0);monthly_contribution:Decimal=Field(ge=0);monthly_withdrawal:Decimal=Field(default=Decimal('0'),ge=0,max_digits=15,decimal_places=2);monthly_rate:Decimal=Field(ge=0);months:int=Field(ge=1,le=600)
class EvolutionRow(BaseModel):
    month:int;interest:Decimal;deposit:Decimal;withdrawal:Decimal=Decimal('0');balance:Decimal;invested:Decimal
class CalculationResult(BaseModel):
    total_invested:Decimal;total_interest:Decimal;monthly_withdrawal:Decimal=Decimal('0');total_withdrawn:Decimal=Decimal('0');withdrawal_shortfall:Decimal=Decimal('0');final_amount:Decimal;evolution:list[EvolutionRow]
class HistoryItem(BaseModel):
    model_config=ConfigDict(from_attributes=True)
    id:int;initial_capital:Decimal;monthly_contribution:Decimal;monthly_withdrawal:Decimal=Decimal('0');monthly_rate:Decimal;months:int;final_amount:Decimal;created_at:datetime
