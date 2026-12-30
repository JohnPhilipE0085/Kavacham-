from django.db import models
from django.contrib.auth.models import AbstractUser

# Create your models here.

class User(AbstractUser):
    username = models.CharField(
        max_length=150,
        unique=True,
        null=True,
        blank=True
    )
    email=models.EmailField(unique=True)
    phone_no=models.CharField(max_length=15,unique=True)
    is_google_account=models.BooleanField(default=False)
    google_sub = models.CharField(
    max_length=255,
    unique=True,
    null=True,
    blank=True
    )

    def __str__(self):
        return self.username


class UserProfile(models.Model):
    user=models.OneToOneField(User,on_delete=models.CASCADE,related_name="profile")
    rto=models.ForeignKey(
        "admin_page.RTO",
        on_delete=models.CASCADE,
        related_name="citizen_profiles",
    )

    def __str__(self):
        return self.user.username

class Vehicle(models.Model):
    user=models.ForeignKey(User,on_delete=models.CASCADE,related_name="vehicles")
    vehicle_no=models.TextField(max_length=20,unique=True)
    vehicle_model=models.TextField(max_length=100)

    def __str__(self):
        return self.vehicle_no


class BankDetails(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="bank_details"
    )
    account_number = models.CharField(max_length=18)
    ifsc_code = models.CharField(max_length=11)

    def __str__(self):
        return f"Bank details - {self.user.username}"


class SignupOTP(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="signup_otp"
    )

    otp_hash = models.CharField(max_length=255)
    expires_at = models.DateTimeField()
    attempts = models.PositiveIntegerField(default=0)

    verified_at = models.DateTimeField(
        null=True,
        blank=True
    )

    signup_token_hash = models.CharField(
        max_length=255,
        null=True,
        blank=True
    )

    signup_token_expires_at = models.DateTimeField(
        null=True,
        blank=True
    )

    consumed_at = models.DateTimeField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Signup OTP - {self.user.phone_no}"



class PasswordResetOTP(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="password_reset_otp"
    )

    otp_hash = models.CharField(max_length=255)
    expires_at = models.DateTimeField()

    attempts = models.PositiveIntegerField(default=0)
    verified_at = models.DateTimeField(null=True, blank=True)

    reset_token_hash = models.CharField(
        max_length=255,
        null=True,
        blank=True
    )
    reset_token_expires_at = models.DateTimeField(
        null=True,
        blank=True
    )

    consumed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Password reset OTP - {self.user.email}"