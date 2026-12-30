from django.db import models

# Create your models here.
from django.db import models

# Create your models here.

from django.db import models


class RTO(models.Model):

    rto_code = models.CharField(
        max_length=10,
        unique=True
    )

    name = models.CharField(
        max_length=150
    )

    office_place = models.CharField(max_length=100)

    district = models.CharField(
        max_length=100
    )

    office_address = models.TextField()

    pincode = models.CharField(max_length=8)

    phone_no = models.CharField(
        max_length=15,
        blank=True,
        null=True
    )

    email = models.EmailField(
        blank=True,
        null=True
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["rto_code"]
        verbose_name = "RTO"
        verbose_name_plural = "RTO Offices"

    def __str__(self):
        return f"{self.rto_code} - {self.name}"
