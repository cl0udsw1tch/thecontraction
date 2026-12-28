"""Backtest runs and their results: the queue the API writes and the backtests service drains.

The API queues runs and reads them; workers claim queued runs (``SELECT … FOR UPDATE
SKIP LOCKED``) under a lease they keep renewing, so a crashed worker's run is claimed
again once its lease expires.
"""
