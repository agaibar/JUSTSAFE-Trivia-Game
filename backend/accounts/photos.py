"""
Profile photos: validated, then re-encoded before they are stored.

- Accepted: JPEG, PNG or WebP, up to 5 MB and 40 megapixels.
- Stored: a WebP of at most 512 × 512 px, oriented upright. Re-encoding drops every
  metadata block (EXIF: camera, date, GPS location) and anything hidden in the original.
"""

from io import BytesIO

from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from PIL import Image, ImageOps, UnidentifiedImageError

MAX_PHOTO_BYTES = 5 * 1024 * 1024
MAX_PHOTO_PIXELS = 40_000_000
ACCEPTED_FORMATS = {'JPEG', 'PNG', 'WEBP'}
STORED_SIZE = 512


def prepare_profile_photo(upload) -> ContentFile:
    if upload.size > MAX_PHOTO_BYTES:
        raise ValidationError('The photo must be 5 MB or smaller.')
    try:
        with Image.open(upload) as probe:
            image_format = probe.format
            width, height = probe.size
            probe.verify()
    except (UnidentifiedImageError, OSError, SyntaxError):
        raise ValidationError('Upload a JPEG, PNG or WebP image.')
    if image_format not in ACCEPTED_FORMATS:
        raise ValidationError('Upload a JPEG, PNG or WebP image.')
    if width * height > MAX_PHOTO_PIXELS:
        raise ValidationError('The photo is too large.')

    # verify() leaves the image unusable: open it again to convert it.
    upload.seek(0)
    with Image.open(upload) as original:
        image = ImageOps.exif_transpose(original)
        image = image.convert('RGBA' if 'A' in image.getbands() else 'RGB')
        image.thumbnail((STORED_SIZE, STORED_SIZE))
        output = BytesIO()
        image.save(output, format='WEBP', quality=85)
    return ContentFile(output.getvalue(), name='photo.webp')
