from django.db import models

# Create your models here.
from django.db import models
from django.conf import settings

from admin_page.models import RTO


class OfficerProfile(models.Model):

    STATUS_CHOICES = [
        ("active", "Active"),
        ("inactive", "Inactive"),
        ("suspended", "Suspended"),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="officer_profile"
    )

    officer_id = models.CharField(
        max_length=30,
        unique=True
    )

    designation = models.CharField(
        max_length=100
    )

    rto = models.ForeignKey(
        RTO,
        on_delete=models.PROTECT,
        related_name="officers"
    )

    station = models.CharField(
        max_length=150
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="active"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.officer_id} - {self.user.get_full_name()}"