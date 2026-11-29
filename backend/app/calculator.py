from decimal import Decimal, ROUND_HALF_UP
CENT=Decimal('0.01')
def money(value:Decimal)->Decimal:return value.quantize(CENT,rounding=ROUND_HALF_UP)
def calculate_compound(initial_capital:Decimal,monthly_contribution:Decimal,monthly_rate:Decimal,months:int,monthly_withdrawal:Decimal=Decimal('0')):
    balance=money(initial_capital);invested=money(initial_capital);evolution=[];rate=monthly_rate/Decimal('100')
    total_interest=Decimal('0.00');total_withdrawn=Decimal('0.00');withdrawal_shortfall=Decimal('0.00')
    for month in range(1,months+1):
        interest=money(balance*rate);balance=money(balance+interest+monthly_contribution);invested=money(invested+monthly_contribution)
        withdrawal=money(min(monthly_withdrawal,balance))
        withdrawal_shortfall=money(withdrawal_shortfall+monthly_withdrawal-withdrawal)
        balance=money(balance-withdrawal)
        total_interest=money(total_interest+interest);total_withdrawn=money(total_withdrawn+withdrawal)
        evolution.append({'month':month,'interest':interest,'deposit':monthly_contribution,'withdrawal':withdrawal,'balance':balance,'invested':invested})
    return {'total_invested':invested,'total_interest':total_interest,'monthly_withdrawal':monthly_withdrawal,'total_withdrawn':total_withdrawn,'withdrawal_shortfall':withdrawal_shortfall,'final_amount':balance,'evolution':evolution}
