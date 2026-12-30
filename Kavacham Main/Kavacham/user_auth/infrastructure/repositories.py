from django.contrib.auth import authenticate
from django.conf import settings
from django.contrib.auth import get_user_model

from google.oauth2 import id_token
from google.auth.transport import requests
from user_auth.domain.exceptions import UnregisteredVehicleOwnerError
from user_auth.application.interfaces import AuthenticationRepository
from django.core.mail import send_mail
from user_auth.models import User, SignupOTP,BankDetails




class DjangoAuthenticationRepository(AuthenticationRepository):
    def authenticate(self, username:str, password:str):

        user=authenticate(
            username=username,
            password=password
        )

        return user


User=get_user_model()   

class GoogleAuthenticationRepository:
    def authenticate_google(self,token):
        google_user=id_token.verify_oauth2_token(
            token,
            requests.Request(),
            settings.GOOGLE_CLIENT_ID
        )

        if not google_user.get("email_verified"):
            raise ValueError("Google email is not varified")

        email = google_user["email"].lower()
        google_sub=google_user["sub"]

        user=User.objects.filter(
            google_sub=google_sub
        ).first()

        if user:
            return user


        user=User.objects.filter(
            email__iexact=email
        ).first()

        if user is None:
            raise UnregisteredVehicleOwnerError("You don't owned a registered vehicle try with other email or phone no.")

        if user.google_sub and user.google_sub!=google_sub:
            raise ValueError("this account is linked to another Google Account")

        user.google_sub=google_sub
        user.is_google_account=True

        user.save(update_fields=["google_sub","is_google_account"])

        return user



class SignupRepository:

    def get_user_by_phone(self, phone_no):
        """
        Find the preloaded MVD user using phone number.
        """
        return User.objects.filter(
            phone_no=phone_no
        ).first()

    def save_otp(self, user, otp_hash, expires_at):
        """
        Create or update the OTP record for a user.
        """
        otp_record, created = SignupOTP.objects.update_or_create(
            user=user,
            defaults={
                "otp_hash": otp_hash,
                "expires_at": expires_at,
                "attempts": 0,
                "verified_at": None,
                "signup_token_hash": None,
                "signup_token_expires_at": None,
                "consumed_at": None,
            }
        )

        return otp_record

    def send_otp_email(self, user, otp):
        """
        Send OTP to the email stored in the MVD database.
        """

        subject = "Kavacham - Email Verification OTP"

        message = f"""
        Hello {user.first_name},

        Your OTP for Kavacham account registration is:

        {otp}

        This OTP is valid for 5 minutes.

        If you did not request this OTP, please ignore this email.

        Regards,
        Kavacham Team
        """

        return send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )

    def get_otp_record(self, phone_no):
        """
        Retrieve OTP record using registered phone number.
        """
        return SignupOTP.objects.select_related("user").filter(
            user__phone_no=phone_no
        ).first()

    def save_otp_record(self, otp_record):
        """
        Save changes to an existing OTP record.
        """
        otp_record.save()

    def get_signup_record_for_update(self, phone_no):
        return SignupOTP.objects.select_for_update().select_related("user").filter(user__phone_no=phone_no).first()


    def username_exists(self, username):
        return User.objects.filter(username=username).exists()


    def save_user(self, user):
        user.save()


    def save_bank_details(self, user, account_number, ifsc_code):
        BankDetails.objects.update_or_create(
            user=user,
            defaults={
                "account_number": account_number,
                "ifsc_code": ifsc_code,
            }
        )


from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction

from user_auth.models import User, PasswordResetOTP


class PasswordResetRepository:

    def get_user_by_email(self, email):
        return User.objects.filter(email__iexact=email).first()

    def save_otp(self, user, otp_hash, expires_at):
        return PasswordResetOTP.objects.update_or_create(
            user=user,
            defaults={
                "otp_hash": otp_hash,
                "expires_at": expires_at,
                "attempts": 0,
                "verified_at": None,
                "reset_token_hash": None,
                "reset_token_expires_at": None,
                "consumed_at": None,
            }
        )[0]

    def send_otp_email(self, user, otp):
        subject = "Kavacham - Password Reset OTP"

        message = f"""
            Hello {user.first_name},

            Your OTP for resetting your Kavacham password is:

            {otp}

            This OTP is valid for 5 minutes.

            If you did not request a password reset, please ignore this email.

            Regards,
            Kavacham Team
            """

        return send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )

    def get_otp_record(self, email):
        return PasswordResetOTP.objects.select_related("user").filter(
            user__email__iexact=email
        ).first()

    def get_otp_record_for_update(self, email):
        return PasswordResetOTP.objects.select_for_update().select_related(
            "user"
        ).filter(
            user__email__iexact=email
        ).first()

    def save_otp_record(self, record):
        record.save()

    def save_user(self, user):
        user.save(update_fields=["password"])




from user_auth.models import User, UserProfile, Vehicle, BankDetails


class CitizenProfileRepository:

    def get_profile(self, user_id):
        user = User.objects.filter(id=user_id).first()

        if user is None:
            return None

        profile = UserProfile.objects.filter(user=user).select_related(
            "rto"
        ).first()

        vehicles = Vehicle.objects.filter(user=user)

        bank_details = BankDetails.objects.filter(user=user).first()

        return {
            "user": user,
            "profile": profile,
            "vehicles": vehicles,
            "bank_details": bank_details,
        }
