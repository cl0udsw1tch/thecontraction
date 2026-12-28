"""Iron condor strategy plugin: a rules-based options combo."""

from strategies.plugin import strategy_plugin

from .strategy import IronCondor

PLUGIN = strategy_plugin(IronCondor)
