from django.core.exceptions import ValidationError
from django.utils import timezone

from accounts.countries import COUNTRY_CODES


def validate_country_code(value):
    if value and value not in COUNTRY_CODES:
        raise ValidationError('Enter a valid country.')


def validate_birth_year(value):
    if value is not None and value > timezone.now().year:
        raise ValidationError('The birth year cannot be in the future.')
