"""Backtest jobs and their results: the queue the API writes and the backtest workers drain.

The API queues runs and reads them; backtest workers claim them through
``database.queue`` (a lease they keep renewing, so a crashed worker's run is claimed
again once its lease expires).
"""
