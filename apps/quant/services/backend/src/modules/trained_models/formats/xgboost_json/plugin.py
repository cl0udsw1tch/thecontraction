import json

from modules.trained_models.formats.interface import ModelFormatPlugin


def _problem(content: bytes) -> str | None:
    try:
        model = json.loads(content)
    except (UnicodeDecodeError, json.JSONDecodeError):
        return "isn't JSON"
    if not isinstance(model, dict) or not {"learner", "version"} <= model.keys():
        return "isn't an XGBoost model (no learner and version)"
    return None


PLUGIN = ModelFormatPlugin(
    key="xgboost_json", name="XGBoost JSON", extension=".json", runs_code=False, problem=_problem
)
