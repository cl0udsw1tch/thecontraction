"""Manage the outside repositories we keep local clones of.

Usage: ``bayes-broker-repos {list,sync,add,pin}``. The tracked manifest
``subrepos/manifest.json`` pins each repository to a commit; the clones beside it are
git-excluded. ``sync`` clones what's missing and checks every clean clone out at its
pinned commit. ``add URL`` clones a repository (or adopts an existing clone of it) and
pins its head. ``pin KEY`` re-pins a repository to the commit its clone is at.
"""

import argparse

from bayes_broker.errors import AppError

from .manifest import SUBREPOS_ROOT
from .models import CloneStatus
from .service import SubRepoService


def _print(status: CloneStatus) -> None:
    head = status.head[:12] if status.head else "-" * 12
    print(f"{status.state:<8} {head}  {status.repo.key}  {status.repo.url}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Manage Bayes Broker's outside repositories.")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("list", help="each repository and the state of its clone")
    commands.add_parser("sync", help="clone missing repositories and check out pinned commits")
    add = commands.add_parser("add", help="clone a repository and pin its head")
    add.add_argument("url")
    add.add_argument("--key", help="kebab-case key and folder name (default: from the URL)")
    add.add_argument("--description")
    add.add_argument("--license", help="SPDX id; omit when the repository declares none")
    pin = commands.add_parser("pin", help="pin a repository to its clone's current commit")
    pin.add_argument("key")
    args = parser.parse_args()

    service = SubRepoService(SUBREPOS_ROOT)
    try:
        if args.command == "list":
            for status in service.status():
                _print(status)
        elif args.command == "sync":
            for status in service.sync():
                _print(status)
        elif args.command == "add":
            repo = service.add(args.url, args.key, args.description, args.license)
            print(f"added    {repo.commit[:12]}  {repo.key}  {repo.url}")
        else:
            repo = service.pin(args.key)
            print(f"pinned   {repo.commit[:12]}  {repo.key}")
    except AppError as error:
        parser.exit(1, f"{error}\n")
