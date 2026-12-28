"""Iron condor strategy plugin: a rules-based options combo."""

from portable.strategies.plugin import strategy_plugin

from .strategy import IronCondor

PLUGIN = strategy_plugin(IronCondor)
