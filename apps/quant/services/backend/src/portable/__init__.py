"""Code uploaded into QuantConnect with every backtest: strategies, the inference math
they use, and option pricing.

Standard library + numpy only, Python 3.11, and no LEAN import: each backtester adapts
its runtime to ``StrategyContext``. ``strategies/registry.py`` is the one server-side
exception (pydantic); it is left out of the upload.
"""
