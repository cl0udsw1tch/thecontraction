from modules.trained_models.formats.interface import ModelFormatPlugin


def _problem(content: bytes) -> str | None:
    if not content.startswith(b"tree\nversion="):
        return "isn't a LightGBM text model"
    return None


PLUGIN = ModelFormatPlugin(
    key="lightgbm_text",
    name="LightGBM text",
    extension=".txt",
    runs_code=False,
    problem=_problem,
)
