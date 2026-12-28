"""Trading jobs: a strategy trading through a broker account, paper or live.

The API records and stops them; the trading worker claims them through
``database.queue`` and runs them. A paper trading job replays a data source's held
option chains over a date window as a batch; a live one trades real-time data until
it's stopped.
"""
