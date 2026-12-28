"""The paper account: our own simulated account, filling orders against the replayed
quotes (the same execution model as the backtests simulator). Paper deployments use it
unless they name another broker.
"""

from trading_engine.modules.brokers.interface import BrokerContext, BrokerPlugin
from trading_loop.execution import ExecutionModel
from trading_loop.venue import SimulatedVenue


def _paper(_: BrokerContext) -> SimulatedVenue:
    return SimulatedVenue(ExecutionModel())


PLUGIN = BrokerPlugin(key="paper", name="Paper account (simulated)", paper=_paper)
