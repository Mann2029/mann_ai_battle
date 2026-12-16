from io import BytesIO
from uuid import uuid4
from PIL import Image, UnidentifiedImageError
from fastapi import HTTPException
from app.core.config import settings

Image.MAX_IMAGE_PIXELS = 20_000_000


def save_upload(upload, images_only=False):
    data = upload.file.read(settings.max_upload_size_mb * 1024 * 1024 + 1)
    if len(data) > settings.max_upload_size_mb * 1024 * 1024:
        raise HTTPException(413, "File too large")
    try:
        with Image.open(BytesIO(data)) as img:
            if img.format not in {"JPEG", "PNG", "WEBP"}:
                raise HTTPException(415, "Unsupported image format")
            if img.width * img.height > 20_000_000 or min(img.size) < 1:
                raise HTTPException(415, "Invalid image dimensions")
            img.load()
            img = img.convert("RGB")
            img.thumbnail((1920, 1920))
            output = BytesIO()
            img.save(output, format="JPEG", quality=85)
            data = output.getvalue()
            ext = ".jpg"
            mime = "image/jpeg"
    except (
        UnidentifiedImageError,
        OSError,
        Image.DecompressionBombError,
        Image.DecompressionBombWarning,
    ):
        if images_only or not data.startswith(b"%PDF-") or b"%%EOF" not in data[-1024:]:
            raise HTTPException(415, "Valid JPEG, PNG, WebP or PDF required") from None
        if any(
            x in data
            for x in [
                b"/JavaScript",
                b"/JS",
                b"/Launch",
                b"/EmbeddedFile",
                b"/OpenAction",
            ]
        ):
            raise HTTPException(415, "Active PDF content rejected")
        ext = ".pdf"
        mime = "application/pdf"
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    name = uuid4().hex + ext
    path = settings.upload_dir / name
    path.write_bytes(data)
    return name, mime, len(data)
