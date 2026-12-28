"""The paper account: our own simulated account, filling orders against the replayed
quotes (the same execution model as the backtests simulator). Paper trading jobs use it
unless they name another broker.
"""

from trading_engine.execution import ExecutionModel
from trading_engine.venue import SimulatedVenue
from trading_worker.modules.brokers.interface import BrokerContext, BrokerPlugin


def _paper(_: BrokerContext) -> SimulatedVenue:
    return SimulatedVenue(ExecutionModel())


PLUGIN = BrokerPlugin(key="paper", name="Paper account (simulated)", paper=_paper)
