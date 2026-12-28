"""Trading strategies, runnable by every backtester.

Uploaded verbatim into QuantConnect, so everything here (except ``registry.py``) stays
standard-library + numpy and Python 3.11-compatible. A strategy is a plugin: a
subpackage exposing ``PLUGIN: StrategyPlugin`` (see ``plugin.py``), found by
``discover_strategies()``; nothing central needs editing to add one.
"""

from .interface import Strategy, StrategyContext, StrategyParameters, Universe

__all__ = ["Strategy", "StrategyContext", "StrategyParameters", "Universe"]
