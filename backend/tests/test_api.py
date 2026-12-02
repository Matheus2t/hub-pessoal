from decimal import Decimal

import pytest
from fastapi import HTTPException
from fastapi import Response
from pydantic import SecretStr
from sqlalchemy.exc import SQLAlchemyError

from app import main
from app.schemas import CalculationInput


class FakeDatabase:
    def __init__(self, failure=None):
        self.failure = failure
        self.added = []

    def add(self, item):
        self.added.append(item)

    def commit(self):
        if self.failure:
            raise self.failure

    def rollback(self):
        pass


def input_data():
    return CalculationInput(initial_capital=Decimal('1000'), monthly_contribution=Decimal('100'), monthly_rate=Decimal('0'), months=3)


def test_calculation_returns_without_persistence():
    result = main.calculate(input_data(), None)
    assert result['final_amount'] == Decimal('1300.00')


def test_calculation_persists_when_database_is_available():
    db = FakeDatabase()
    result = main.calculate(input_data(), db)
    assert result['final_amount'] == Decimal('1300.00')
    assert len(db.added) == 1


def test_database_failure_is_not_hidden_when_persistence_is_enabled():
    db = FakeDatabase(SQLAlchemyError('database unavailable'))
    with pytest.raises(HTTPException) as error:
        main.calculate(input_data(), db)
    assert error.value.status_code == 503


def test_public_history_is_disabled_without_authentication(monkeypatch):
    monkeypatch.setattr(main.settings, 'public_history_enabled', False)
    with pytest.raises(HTTPException) as error:
        main.history()
    assert error.value.status_code == 404


def test_learn_auth_config_returns_only_public_supabase_credentials(monkeypatch):
    monkeypatch.setattr(main.settings, 'mind_cloud_enabled', True)
    monkeypatch.setattr(main.settings, 'mind_supabase_url', 'https://example.supabase.co')
    monkeypatch.setattr(main.settings, 'mind_supabase_publishable_key', SecretStr('sb_publishable_example'))
    response = Response()

    result = main.learn_auth_config(response)

    assert result == {'url': 'https://example.supabase.co', 'publishableKey': 'sb_publishable_example'}
    assert response.headers['Cache-Control'] == 'no-store'


def test_learn_auth_config_is_unavailable_without_supabase_settings(monkeypatch):
    monkeypatch.setattr(main.settings, 'mind_cloud_enabled', True)
    monkeypatch.setattr(main.settings, 'mind_supabase_url', None)
    monkeypatch.setattr(main.settings, 'mind_supabase_publishable_key', None)

    with pytest.raises(HTTPException) as error:
        main.learn_auth_config(Response())

    assert error.value.status_code == 503


def test_learn_auth_config_stays_disabled_when_cloud_auth_is_off(monkeypatch):
    monkeypatch.setattr(main.settings, 'mind_cloud_enabled', False)
    monkeypatch.setattr(main.settings, 'mind_supabase_url', 'https://example.supabase.co')
    monkeypatch.setattr(main.settings, 'mind_supabase_publishable_key', SecretStr('sb_publishable_example'))

    with pytest.raises(HTTPException) as error:
        main.learn_auth_config(Response())

    assert error.value.status_code == 503
