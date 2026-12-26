import shutil
from dataclasses import dataclass

MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB

_PNG_MAGIC = b"\x89PNG\r\n\x1a\n"
_JPEG_MAGIC = b"\xff\xd8\xff"
_WEBP_RIFF = b"RIFF"
_WEBP_TAG = b"WEBP"


@dataclass
class OcrExtractionResult:
    available: bool
    provider: str
    extracted_text: str
    redacted_text: str
    pii_detected: list[str]
    limitations: list[str]


def verify_image_signature(data: bytes) -> tuple[bool, str | None]:
    """Verify image file signature (PNG, JPEG, WEBP) and enforce size limit."""
    if len(data) == 0:
        return False, "EMPTY_FILE"
    if len(data) > MAX_IMAGE_BYTES:
        return False, "FILE_TOO_LARGE"
    if data.startswith(_PNG_MAGIC):
        return True, "png"
    if data.startswith(_JPEG_MAGIC):
        return True, "jpeg"
    if data.startswith(_WEBP_RIFF) and len(data) >= 12 and data[8:12] == _WEBP_TAG:
        return True, "webp"
    return False, "UNSUPPORTED_IMAGE_SIGNATURE"


def is_tesseract_available() -> bool:
    return shutil.which("tesseract") is not None
