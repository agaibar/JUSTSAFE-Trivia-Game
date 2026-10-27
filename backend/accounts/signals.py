from django.db.models.signals import post_delete
from django.dispatch import receiver

from accounts.models import Profile
from accounts.services import delete_file_after_commit


@receiver(post_delete, sender=Profile)
def delete_photo_file(sender, instance, **kwargs):
    """A deleted profile (directly or with its user) never leaves its photo behind."""
    if instance.photo:
        delete_file_after_commit(instance.photo.storage, instance.photo.name)
