from pydantic import BaseModel, ConfigDict, JsonValue


class EquationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    label: str
    latex: str


class AlgorithmRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    key: str
    name: str
    description: str
    version: str
    analyzable: bool
    equations: list[EquationRead]
    parameters_schema: dict[str, JsonValue]
    defaults: dict[str, JsonValue]
