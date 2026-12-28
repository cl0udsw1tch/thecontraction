"""What stands between a live trading job and the account: limits on what it may send, a
loss limit that halts it, and a kill switch the operator can throw.

Limits are the operator's, set on the live worker (environment), not by whoever queues
a job: a job can't raise them.
"""
