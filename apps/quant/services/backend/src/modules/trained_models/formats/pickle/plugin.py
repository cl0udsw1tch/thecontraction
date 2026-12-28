from modules.trained_models.formats.interface import ModelFormatPlugin
from modules.trained_models.formats.signatures import opens_pickle


def _problem(content: bytes) -> str | None:
    if not opens_pickle(content):
        return "isn't a pickle of protocol 2 or later"
    if not content.endswith(b"."):  # The STOP opcode.
        return "is a truncated pickle"
    return None


PLUGIN = ModelFormatPlugin(
    key="pickle", name="Pickle", extension=".pkl", runs_code=True, problem=_problem
)
