"""Database-independent financial calculations; see docs/finance.md."""
from decimal import Decimal, ROUND_CEILING, localcontext
from typing import Annotated, Literal
from fastapi import APIRouter
from pydantic import BaseModel, Field
from .calculator import money

router = APIRouter(prefix='/api/finance')

class FinanceInput(BaseModel):
    capital: Decimal = Field(gt=0, le=1_000_000_000, max_digits=12, decimal_places=2)
    rate: Decimal = Field(ge=0, le=100)
    periods: int = Field(ge=1, le=600)
    monthly_withdrawal: Decimal = Field(default=Decimal('0'), ge=0, le=1_000_000_000, max_digits=12, decimal_places=2)
    period_unit: Literal['months', 'years'] = 'months'
    rate_unit: Literal['monthly', 'annual'] = 'monthly'

PrivateLoanRate = Annotated[Decimal, Field(ge=0, le=100)]

class PrivateLoanInput(BaseModel):
    capital: Decimal = Field(gt=0, le=1_000_000_000, max_digits=12, decimal_places=2)
    periods: int = Field(ge=1, le=600)
    rates: list[PrivateLoanRate] = Field(min_length=1, max_length=600)

class InvestmentGoalInput(BaseModel):
    target_amount: Decimal = Field(gt=0, le=1_000_000_000, max_digits=12, decimal_places=2)
    current_amount: Decimal = Field(default=Decimal('0'), ge=0, le=1_000_000_000, max_digits=12, decimal_places=2)
    years: int = Field(ge=1, le=50)
    annual_rate: Decimal = Field(default=Decimal('0'), ge=0, le=100)

def normalized(data: FinanceInput, simple=False):
    n = data.periods * (12 if data.period_unit == 'years' else 1)
    if n > 600:
        from fastapi import HTTPException
        raise HTTPException(422, 'O prazo máximo é de 600 meses (50 anos).')
    rate = data.rate / 100
    if data.rate_unit == 'annual':
        rate = rate / 12 if simple else (1 + rate) ** (Decimal(1) / 12) - 1
    return n, rate

def compute(kind: str, data: FinanceInput):
    with localcontext() as ctx:
        ctx.prec = 40
        n, rate = normalized(data, kind == 'simple')
        capital = money(data.capital)
        rows = []
        if kind == 'simple':
            principal = capital
            accrued_interest = Decimal('0.00')
            gross_interest = Decimal('0.00')
            raw_interest = Decimal(0)
            total_withdrawn = Decimal('0.00')
            withdrawal_shortfall = Decimal('0.00')
            for month in range(1, n + 1):
                raw_interest += principal * rate
                next_gross_interest = money(raw_interest)
                interest = money(next_gross_interest-gross_interest)
                gross_interest = next_gross_interest
                accrued_interest = money(accrued_interest+interest)
                balance = money(principal+accrued_interest)
                withdrawal = money(min(data.monthly_withdrawal, balance))
                withdrawal_shortfall = money(withdrawal_shortfall+data.monthly_withdrawal-withdrawal)
                from_interest = min(withdrawal, accrued_interest)
                accrued_interest = money(accrued_interest-from_interest)
                principal = money(principal-(withdrawal-from_interest))
                total_withdrawn = money(total_withdrawn+withdrawal)
                rows.append(dict(month=month, interest=interest, deposit=Decimal(0), withdrawal=withdrawal, invested=capital, balance=money(principal+accrued_interest)))
            return dict(final_amount=money(principal+accrued_interest), total_invested=capital, total_interest=gross_interest, monthly_withdrawal=data.monthly_withdrawal, total_withdrawn=total_withdrawn, withdrawal_shortfall=withdrawal_shortfall, evolution=rows)
        if data.monthly_withdrawal:
            from fastapi import HTTPException
            raise HTTPException(422, 'Retiradas mensais estão disponíveis apenas em juros simples.')
        payment = money(capital / n if rate == 0 else capital * rate / (1 - (1 + rate) ** -n))
        balance = capital
        total_interest = Decimal(0)
        for month in range(1, n + 1):
            interest = money(balance * rate)
            amortization = money(capital / n) if kind == 'sac' else payment - interest
            amortization = balance if month == n else min(balance, amortization)
            balance = money(balance - amortization)
            total_interest += interest
            rows.append(dict(month=month, payment=money(amortization+interest), amortization=amortization, interest=interest, balance=balance))
        return dict(total_paid=money(capital+total_interest), total_interest=money(total_interest), first_payment=rows[0]['payment'], last_payment=rows[-1]['payment'], schedule=rows)

def compute_private_loan(data: PrivateLoanInput):
    if len(data.rates) not in (1, data.periods):
        from fastapi import HTTPException
        raise HTTPException(422, 'Informe uma taxa mensal ou uma taxa para cada mês do contrato.')
    with localcontext() as ctx:
        # Até 100% ao mês por 600 meses ainda cabe com folga ao arredondar em centavos.
        ctx.prec = 220
        balance = money(data.capital)
        total_interest = Decimal('0.00')
        rows = []
        for month in range(1, data.periods + 1):
            rate = data.rates[0] if len(data.rates) == 1 else data.rates[month - 1]
            interest = money(balance * rate / Decimal(100))
            balance = money(balance + interest)
            total_interest = money(total_interest + interest)
            rows.append(dict(month=month, rate=rate, interest=interest, balance=balance))
        return dict(capital=money(data.capital), periods=data.periods, final_amount=balance,
                    total_interest=total_interest, schedule=rows)

@router.post('/private-loan')
def private_loan(data: PrivateLoanInput):
    return compute_private_loan(data)

def compute_investment_goal(data: InvestmentGoalInput):
    with localcontext() as ctx:
        ctx.prec = 80
        months = data.years * 12
        target = money(data.target_amount)
        current = money(data.current_amount)
        monthly_rate = (Decimal(1) + data.annual_rate / Decimal(100)) ** (Decimal(1) / Decimal(12)) - Decimal(1)

        def projected_balance(monthly_contribution: Decimal):
            balance = current
            for _ in range(months):
                interest = money(balance * monthly_rate)
                balance = money(balance + interest + monthly_contribution)
            return balance

        current_future_amount = projected_balance(Decimal('0.00'))
        already_reached = current >= target
        reached_without_contributions = current_future_amount >= target
        if reached_without_contributions:
            contribution = Decimal('0.00')
        else:
            # With non-negative returns, target/months is a sufficient upper bound.
            low_cents = 0
            high_cents = int((target * 100 / Decimal(months)).to_integral_value(rounding=ROUND_CEILING))
            while low_cents < high_cents:
                middle_cents = (low_cents + high_cents) // 2
                monthly = Decimal(middle_cents) / Decimal(100)
                if projected_balance(monthly) >= target:
                    high_cents = middle_cents
                else:
                    low_cents = middle_cents + 1
            contribution = Decimal(low_cents) / Decimal(100)

        return dict(
            target_amount=target,
            current_amount=current,
            years=data.years,
            annual_rate=data.annual_rate,
            monthly_contribution=contribution,
            projected_amount=projected_balance(contribution),
            already_reached=already_reached,
            reached_without_contributions=reached_without_contributions,
        )

@router.post('/investment-goal')
def investment_goal(data: InvestmentGoalInput):
    return compute_investment_goal(data)

@router.post('/{kind}')
def finance(kind: Literal['simple', 'price', 'sac'], data: FinanceInput):
    return compute(kind, data)
