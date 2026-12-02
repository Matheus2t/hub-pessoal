from decimal import Decimal
import pytest
from fastapi.testclient import TestClient
from app.finance import FinanceInput, InvestmentGoalInput, PrivateLoanInput, compute, compute_investment_goal, compute_private_loan
from app.main import app, calculate
from app.schemas import CalculationInput

client = TestClient(app)

def data(**kwargs):
    return FinanceInput(**(dict(capital='1000', rate='1', periods=3) | kwargs))

def test_simple_independent_formula():
    result = compute('simple', data())
    assert result['final_amount'] == Decimal('1030.00')
    assert result['total_interest'] == 30
    assert sum(row['interest'] for row in result['evolution']) == 30

@pytest.mark.parametrize('kind,total,payments', [
    ('price', '1020.07', ['340.02', '340.02', '340.03']),
    ('sac', '1020.00', ['343.33', '340.00', '336.67']),
])
def test_loan_reference_and_accounting(kind, total, payments):
    result = compute(kind, data())
    assert result['total_paid'] == Decimal(total)
    assert [row['payment'] for row in result['schedule']] == list(map(Decimal, payments))
    assert sum(row['amortization'] for row in result['schedule']) == 1000
    assert result['schedule'][-1]['balance'] == 0

@pytest.mark.parametrize('kind', ['simple', 'price', 'sac'])
@pytest.mark.parametrize('capital,rate,periods', [('0.01', '0', 600), ('1000000000', '100', 600), ('1000', '0', 1)])
def test_extremes(kind, capital, rate, periods):
    result = compute(kind, data(capital=capital, rate=rate, periods=periods))
    if kind != 'simple':
        assert result['schedule'][-1]['balance'] == 0
        assert all(row['amortization'] >= 0 and row['balance'] >= 0 for row in result['schedule'])
        assert sum(row['payment'] for row in result['schedule']) == result['total_paid']

def test_annual_simple_proportional_and_compound_effective():
    assert compute('simple', data(rate=12, periods=1, period_unit='years', rate_unit='annual'))['final_amount'] == 1120
    annual = compute('price', data(rate='12.6825030131969720661201', periods=12, rate_unit='annual'))
    monthly = compute('price', data(rate=1, periods=12))
    assert annual['total_paid'] == monthly['total_paid']
    result = calculate(CalculationInput(initial_capital=1000, monthly_contribution=0, monthly_rate='12.6825030131969720661201', months=1, rate_unit='annual', period_unit='years'), None)
    assert result['final_amount'] == Decimal('1126.84')

@pytest.mark.parametrize('updates', [dict(capital=0), dict(rate=-1), dict(periods=0), dict(periods=601), dict(periods=51, period_unit='years'), dict(capital='NaN'), dict(capital='0.001'), dict(rate_unit='daily')])
def test_invalid_input(updates):
    response = client.post('/api/finance/price', json=dict(capital=1000, rate=1, periods=3) | updates)
    assert response.status_code == 422

@pytest.mark.parametrize('kind', ['simple', 'price', 'sac'])
def test_public_api_no_db(kind):
    response = client.post('/api/finance/' + kind, json=dict(capital=1000, rate=1, periods=3))
    assert response.status_code == 200

def test_private_loan_variable_monthly_contract_rates():
    result = compute_private_loan(PrivateLoanInput(capital='1000', periods=3, rates=['2', '3', '4']))
    assert result['final_amount'] == Decimal('1092.62')
    assert result['total_interest'] == Decimal('92.62')
    assert [row['interest'] for row in result['schedule']] == list(map(Decimal, ['20.00', '30.60', '42.02']))
    assert [row['balance'] for row in result['schedule']] == list(map(Decimal, ['1020.00', '1050.60', '1092.62']))

def test_private_loan_one_rate_repeats_for_every_month():
    result = compute_private_loan(PrivateLoanInput(capital='1000', periods=3, rates=['2']))
    assert result['final_amount'] == Decimal('1061.21')
    assert [row['rate'] for row in result['schedule']] == [Decimal('2')] * 3

def test_private_loan_public_api_and_schedule_validation():
    response = client.post('/api/finance/private-loan', json=dict(capital=1000, periods=3, rates=[2, 3, 4]))
    assert response.status_code == 200
    assert response.json()['final_amount'] == 1092.62
    invalid = client.post('/api/finance/private-loan', json=dict(capital=1000, periods=3, rates=[2, 3]))
    assert invalid.status_code == 422

@pytest.mark.parametrize('rates', [[], [-1], [101]])
def test_private_loan_rejects_invalid_rates(rates):
    response = client.post('/api/finance/private-loan', json=dict(capital=1000, periods=1, rates=rates))
    assert response.status_code == 422

def test_investment_goal_zero_return_rounds_up_to_reach_target():
    result = compute_investment_goal(InvestmentGoalInput(target_amount='100000', years=5))
    assert result['monthly_contribution'] == Decimal('1666.67')
    assert result['projected_amount'] >= result['target_amount']

def test_investment_goal_accounts_for_current_investment():
    result = compute_investment_goal(InvestmentGoalInput(target_amount='12000', current_amount='10000', years=1))
    assert result['monthly_contribution'] == Decimal('166.67')
    assert result['projected_amount'] >= Decimal('12000')

def test_investment_goal_return_reduces_required_monthly_contribution():
    without_return = compute_investment_goal(InvestmentGoalInput(target_amount='100000', years=10, annual_rate=0))
    with_return = compute_investment_goal(InvestmentGoalInput(target_amount='100000', years=10, annual_rate=10))
    assert with_return['monthly_contribution'] < without_return['monthly_contribution']
    assert with_return['projected_amount'] >= with_return['target_amount']

def test_investment_goal_reports_when_current_balance_is_enough():
    result = compute_investment_goal(InvestmentGoalInput(target_amount='12000', current_amount='10000', years=1, annual_rate=25))
    assert result['monthly_contribution'] == Decimal('0.00')
    assert result['reached_without_contributions'] is True

def test_investment_goal_reports_when_target_is_already_reached():
    result = compute_investment_goal(InvestmentGoalInput(target_amount='10000', current_amount='12000', years=1))
    assert result['monthly_contribution'] == Decimal('0.00')
    assert result['already_reached'] is True

def test_investment_goal_public_api_and_validation():
    response = client.post('/api/finance/investment-goal', json=dict(target_amount=100000, current_amount=0, years=5, annual_rate=0))
    assert response.status_code == 200
    assert response.json()['monthly_contribution'] == '1666.67'
    for invalid in [
        dict(target_amount=0, years=5),
        dict(target_amount=1000, current_amount=-1, years=5),
        dict(target_amount=1000, years=0),
        dict(target_amount=1000, years=51),
        dict(target_amount=1000, years=5, annual_rate=101),
    ]:
        assert client.post('/api/finance/investment-goal', json=invalid).status_code == 422
