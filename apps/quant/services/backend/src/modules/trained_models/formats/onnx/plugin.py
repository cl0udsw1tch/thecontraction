from modules.trained_models.formats.interface import ModelFormatPlugin


def _problem(content: bytes) -> str | None:
    # An ONNX ModelProto is protobuf with no magic number, but serializers write its
    # first field, ir_version (field 1, a varint), first: tag byte 0x08.
    if not content.startswith(b"\x08"):
        return "isn't an ONNX model"
    return None


PLUGIN = ModelFormatPlugin(
    key="onnx", name="ONNX", extension=".onnx", runs_code=False, problem=_problem
)
